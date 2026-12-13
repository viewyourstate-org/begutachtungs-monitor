import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { colourTguDated, colourTguLines, colourTguReading, documentForm, formMarker, lawNamed } from '../server/utils/laender/landTguColour'
import type { ColourRun, ColourTguPage, Hue } from '../server/utils/laender/landTguColourPages'
import type { ColourLine, InkChar, InkLine } from '../server/utils/laender/landTguColourLines'
import { tguUnits, withDocumentMarks, withHeadings, type TguParagraph } from '../server/utils/laender/landTgu'
import { diffLawUnits } from '../server/utils/diff/lawDiff'

/*
 * Synthetic pages in the geometry of Vorarlberg's Kunsttext (03.12.2026):
 * portrait, 595 wide, the text from x 85, § headings centred (x 287), every
 * glyph 5 pt wide at a font size of 10. A piece carries a hue and a rule: a
 * rule 1.1 pt under its baseline underlines it, one 2.3 pt above strikes it.
 */
const LEFT = 85
const CENTRE = 287

interface Piece { s: string; hue?: Hue; rule?: 'under' | 'strike' }

function line(x: number, y: number, ...pieces: (string | Piece)[]): { runs: ColourRun[]; rules: ColourTguPage['rules'] } {
  const runs: ColourRun[] = []
  const rules: ColourTguPage['rules'] = []
  let at = x
  for (const p of pieces.map((q) => (typeof q === 'string' ? { s: q } : q))) {
    const w = p.s.length * 5
    runs.push({ s: p.s, x: at, y, w, h: 10, colour: [...p.s].map(() => p.hue ?? null), widths: [...p.s].map((c) => (c === ' ' ? -1 : 500)) })
    if (p.rule === 'under') rules.push([at, y - 1.3, at + w, y - 0.9])
    if (p.rule === 'strike') rules.push([at, y + 2.1, at + w, y + 2.5])
    at += w
  }
  return { runs, rules }
}

function page(...lines: { runs: ColourRun[]; rules: ColourTguPage['rules'] }[]): ColourTguPage {
  return { width: 595, runs: lines.flatMap((l) => l.runs), rules: lines.flatMap((l) => l.rules) }
}

/** Vorarlberg's marks: red underlined, blue struck. */
const ins = (s: string): Piece => ({ s, hue: 'red', rule: 'under' })
const del = (s: string): Piece => ({ s, hue: 'blue', rule: 'strike' })
/** The Steiermark's newer form: red without a rule. */
const bare = (s: string, hue: Hue = 'red'): Piece => ({ s, hue })

/** A body of plain lines, so that the document's text sets its left edge. */
const body = (y: number, n = 3) => Array.from({ length: n }, (_, k) => line(LEFT, y - 12 * k, 'Die Behörde hat den Antrag ohne unnötigen Aufschub zu prüfen und zu entscheiden,'))

const byNumber = (ps: readonly TguParagraph[], n: string) => ps.filter((p) => p.number === n)

/** A character as the line builder hands it to a marker: 5 pt wide, under the given share of rule. */
const ch = (hue: Hue | null | undefined, under = 0, strike = 0): InkChar => ({ c: 'x', hue, span: [0, 5], under: under * 5, strike: strike * 5 })
const inkLine = (...chars: InkChar[]): InkLine => ({ chars, x0: LEFT, x1: LEFT + 5 * chars.length, y: 400, size: 10, page: 1 })
const many = (n: number, c: InkChar) => Array.from({ length: n }, () => c)

describe('documentForm: the form decided once per document', () => {
  it('reads Vorarlberg’s form as ruled, red adding and blue deleting', () => {
    expect(documentForm([inkLine(...many(40, ch('red', 1)), ...many(30, ch('blue', 0, 1)))])).toEqual({ kind: 'ruled', ins: 'red', del: 'blue' })
  })

  it('reads the Steiermark’s newer form as colour only: red without a rule, blue struck', () => {
    expect(documentForm([inkLine(...many(40, ch('red')), ...many(30, ch('blue', 0, 1)))])).toEqual({ kind: 'colourOnly', ins: 'red', del: 'blue' })
  })

  it('keeps the colour-only form where a few red characters stand underlined (Baugesetznovelle 2027: 257 of 27,997)', () => {
    expect(documentForm([inkLine(...many(100, ch('red')), ch('red', 1), ...many(30, ch('blue', 0, 1)))]).kind).toBe('colourOnly')
  })

  it('knows no form where neither holds, so that every coloured character is unsure', () => {
    const form = documentForm([inkLine(...many(20, ch('red', 1)), ...many(30, ch('red')), ...many(10, ch('blue', 0, 1)))])
    expect(form.kind).toBe('unknown')
    expect(formMarker(form)(ch('red', 1)).unsure).toBe(true)
  })

  it('reads a document that sets both sides in red, with their rules (Steiermark 2017)', () => {
    expect(documentForm([inkLine(...many(40, ch('red', 1)), ...many(30, ch('red', 0, 1)))])).toEqual({ kind: 'ruled', ins: 'red', del: 'red' })
  })

  it('never takes another draft’s hue for this draft’s, however often it is struck', () => {
    // Four pages of Betreiberpflichten (34773103): the green of the other draft is struck more often than this draft's blue — and stands without a rule more often still.
    const form = documentForm([inkLine(...many(40, ch('red', 1)), ...many(10, ch('blue', 0, 1)), ...many(30, ch('green', 0, 1)), ...many(40, ch('green')))])
    expect(form).toEqual({ kind: 'ruled', ins: 'red', del: 'blue' })
    expect(formMarker(form)(ch('green', 0, 1)).foreign).toBe(true)
  })
})

describe('formMarker: the colour as the second witness', () => {
  const ruled = formMarker({ kind: 'ruled', ins: 'red', del: 'blue' })
  const colourOnly = formMarker({ kind: 'colourOnly', ins: 'red', del: 'blue' })

  it('reads the hue’s side where the rule of that side touches the character', () => {
    expect(ruled(ch('red', 1))).toMatchObject({ ins: true, del: false, unsure: false })
    expect(ruled(ch('blue', 0, 1))).toMatchObject({ ins: false, del: true, unsure: false })
    // Where a deletion meets an addition the width estimate puts a red „§" 0.61 under the strike and 0.39 under the underline (34773103).
    expect(ruled(ch('red', 0.39, 0.61))).toMatchObject({ ins: true, unsure: false })
    expect(ruled(ch('red', 0.02))).toMatchObject({ ins: true, unsure: false })
  })

  it('takes a mark without its side’s rule as unsure', () => {
    expect(ruled(ch('red')).unsure).toBe(true)
    expect(ruled(ch('red', 0, 1)).unsure).toBe(true)
    expect(ruled(ch('blue', 1)).unsure).toBe(true)
  })

  it('reads an uncoloured character under most of a rule, and one of unknown colour, as unsure', () => {
    expect(ruled(ch(null, 0.9)).unsure).toBe(true)
    expect(ruled(ch(null, 0.3)).unsure).toBe(false)
    expect(ruled(ch(undefined)).unsure).toBe(true)
  })

  it('reads only in the colour-only form a red character without a rule as an addition', () => {
    expect(colourOnly(ch('red'))).toMatchObject({ ins: true, unsure: false })
    expect(colourOnly(ch('blue', 0, 1))).toMatchObject({ del: true, unsure: false })
    expect(colourOnly(ch('blue')).unsure).toBe(true)
  })

  it('marks a third colour as foreign, never as a change of this draft', () => {
    expect(ruled(ch('green'))).toMatchObject({ ins: false, del: false, foreign: true })
  })
})

describe('colourTguReading: Vorarlberg’s Kunsttext', () => {
  it('names the law by the lines over its „LGBl.Nr." list and reads its §§ in one column', () => {
    const p = page(
      line(193, 760, 'Textgegenüberstellung (Kunsttext)'),
      line(242, 745, 'Entwurf – Stand: 6.11.2026'),
      line(276, 700, 'Baugesetz'),
      line(LEFT, 685, 'LGBl.Nr. 52/2001, 23/2003, 27/2005,'),
      line(LEFT, 674, '12/2014, 17/2014'),
      line(CENTRE, 640, '§ 1*)'),
      line(263, 628, 'Geltungsbereich'),
      line(105, 610, '(1) Die Frist beträgt ', del('zehn'), ins('vierzehn'), ' Tage.'),
      ...body(598),
      line(LEFT, 560, '*) Fassung LGBl.Nr. 44/2007, 11/2014'),
      line(CENTRE, 540, '§ 22*)'),
      line(105, 525, '(1) Pläne sind zu unterfertigen.'),
      ...body(513),
      line(459, 67, 'Seite 1 von 16'),
    )
    const reading = colourTguReading([p], [])
    const [one] = byNumber(reading.paragraphs, '1')
    expect(one).toMatchObject({ law: 'Baugesetz', changed: true })
    expect(one!.old.join(' ')).toContain('Die Frist beträgt zehn Tage.')
    expect(one!.neu.join(' ')).toContain('Die Frist beträgt vierzehn Tage.')
    // The note under § 1 is RIS's „Fassung", not the law's text; the page's foot is no text either.
    expect(one!.old.join(' ')).not.toMatch(/Fassung|Seite/)
    // „§ 22*)" opens § 22: until 03.12.2026 it ran into the § above it.
    expect(byNumber(reading.paragraphs, '22')).toHaveLength(1)
    expect(colourTguDated([p])).toBe('2026-11-06')
  })

  it('reads „§ 4950", 49 struck and 50 underlined, as § 50 that comes from § 49', () => {
    const p = page(line(276, 700, 'Baugesetz'), line(LEFT, 685, 'LGBl.Nr. 52/2001'), line(CENTRE - 5, 640, '§ ', del('49'), ins('50')), line(263, 628, 'Nachträgliche Aufträge'), ...body(610))
    const [fifty] = colourTguReading([p], []).paragraphs
    expect(fifty).toMatchObject({ number: '50', from: '49', law: 'Baugesetz' })
  })

  it('withholds a § with a third colour in it, with its own reason, and reads its neighbours', () => {
    const p = page(
      line(276, 700, 'Baugesetz'),
      line(LEFT, 685, 'LGBl.Nr. 52/2001'),
      line(CENTRE, 640, '§ 2'),
      line(105, 625, '(1) Die Behörde ', ins('hat'), del('kann'), ' zu prüfen.'),
      line(LEFT, 613, 'Sie entscheidet ', { s: 'ohne Verhandlung', hue: 'green' }, '.'),
      ...body(601, 8),
      line(CENTRE, 500, '§ 3'),
      line(105, 485, '(1) Die Frist beträgt ', del('zehn'), ins('vierzehn'), ' Tage.'),
      ...body(473, 8),
    )
    const reading = colourTguReading([p], [])
    expect(byNumber(reading.paragraphs, '2')).toEqual([expect.objectContaining({ unread: true, because: 'foreign', old: [], neu: [] })])
    expect(byNumber(reading.paragraphs, '3')[0]).toMatchObject({ changed: true })
    expect(byNumber(reading.paragraphs, '3')[0]!.unread).toBeUndefined()
  })

  it('withholds a § under a division heading the draft changes where another draft’s colour stands in that heading', () => {
    const p = page(
      line(276, 700, 'Baugesetz'),
      line(LEFT, 685, 'LGBl.Nr. 52/2001'),
      line(250, 655, '3. ', del('Abschnitt'), ins('Unterabschnitt')),
      line(230, 643, 'Pflichten der ', { s: 'Betreiber', hue: 'green' }),
      line(CENTRE, 620, '§ 7'),
      line(105, 605, '(1) Die Behörde ', ins('hat'), del('kann'), ' zu prüfen.'),
      ...body(593, 8),
    )
    expect(byNumber(colourTguReading([p], []).paragraphs, '7')).toEqual([expect.objectContaining({ unread: true, because: 'foreign' })])
  })

  it('keeps the lines of a page set wholly below the text’s size: no last line of text for them to stand under as footnotes', () => {
    const small = (l: { runs: ColourRun[]; rules: ColourTguPage['rules'] }) => ({ ...l, runs: l.runs.map((r) => ({ ...r, h: 9 })) })
    const one = page(line(276, 700, 'Baugesetz'), line(LEFT, 685, 'LGBl.Nr. 52/2001'), line(CENTRE, 640, '§ 3'), line(105, 625, '(1) Die Frist beträgt ', del('zehn'), ins('vierzehn'), ' Tage.'), ...body(613, 8))
    const two = page(small(line(105, 700, '(2) Die Gebühr beträgt nach der Tabelle zwölf Euro.')), small(line(105, 688, '(3) Die Gebühr ist binnen eines Monats zu entrichten.')))
    const [three] = colourTguReading([one, two], []).paragraphs
    expect(three!.old.join(' ')).toContain('binnen eines Monats')
  })

  it('names each law of a package under its Artikel, by the short title in brackets and without its abbreviation', () => {
    const lines = [
      ['Artikel I', 277], ['Gesetz', 282], ['über die Bezüge der Mitglieder des Landtages und der', 109], ['Bürgermeister', 263], ['(Bezügegesetz 1998)', 251],
      ['LGBl.Nr. LGBl.Nr. 3/1998, 46/1999,', LEFT], ['32/2010, 70/2010', LEFT], ['§ 3', 291], ['(1) Die Bezüge sind auszuzahlen.', 105],
      ['Artikel VI', 275], ['Landesverwaltungsgerichtsgesetz, LVwG-G', 200], ['LGBl.Nr. 19/2013', LEFT], ['§ 27', 291], ['(1) Text.', 105],
    ].map(([raw, x]): ColourLine => ({ raw: raw as string, old: raw as string, neu: raw as string, marked: false, unsure: false, foreign: false, x0: x as number, x1: 510, page: 1 }))
    expect(lawNamed(lines, LEFT).filter((l) => l.law !== undefined).map((l) => l.law)).toEqual(['Bezügegesetz 1998', 'Landesverwaltungsgerichtsgesetz'])
  })

  it('takes no law text for a law’s name: a „LGBl.Nr." line inside a § names nothing', () => {
    const lines = [['§ 3', 291], ['(1) Es gilt das Baugesetz in der Fassung', 105], ['LGBl.Nr. 52/2001.', LEFT]]
      .map(([raw, x]): ColourLine => ({ raw: raw as string, old: raw as string, neu: raw as string, marked: false, unsure: false, foreign: false, x0: x as number, x1: 510, page: 1 }))
    expect(lawNamed(lines, LEFT).some((l) => l.law !== undefined)).toBe(false)
  })

  it('leaves out the footnotes under Word’s separator, also where they are set in the text’s own size', () => {
    // The Dienstrecht package (34986492): „1 Die beabsichtigten Änderungen …" at 10 pt, as its text, under a rule 144 pt wide.
    const p = page(
      line(276, 700, 'Bezügegesetz 1998'),
      line(LEFT, 685, 'LGBl.Nr. 3/1998'),
      line(CENTRE, 640, '§ 13'),
      line(105, 625, '(1) Das Land hat einen Anrechnungsbetrag zu leisten.'),
      ...body(613),
      line(LEFT, 87, 'Die beabsichtigten Änderungen sind im Korrekturmodus ersichtlich gemacht.'),
    )
    p.rules.push([LEFT, 101.6, LEFT + 144, 102.2])
    const [thirteen] = colourTguReading([p], []).paragraphs
    expect(thirteen!.old.join(' ')).not.toContain('Korrekturmodus')
    // The same rule under a line of text is its underline, not a separator.
    const q = page(line(276, 700, 'Baugesetz'), line(LEFT, 685, 'LGBl.Nr. 52/2001'), line(CENTRE, 640, '§ 2'), line(LEFT, 625, ins('Neuer Satz in der Zeile, unterstrichen.')), ...body(613))
    q.rules.push([LEFT, 623.7, LEFT + 144, 624.1])
    expect(colourTguReading([q], []).paragraphs[0]!.neu.join(' ')).toContain('Neuer Satz')
  })

  it('reads „[…]" alone on its line as the „…" of a § printed with omissions', () => {
    const p = page(line(276, 700, 'Baugesetz'), line(LEFT, 685, 'LGBl.Nr. 52/2001'), line(CENTRE, 640, '§ 3'), line(105, 625, '[…]'), line(105, 613, '(2) Die Frist beträgt ', del('zehn'), ins('vierzehn'), ' Tage.'), ...body(601))
    expect(colourTguReading([p], []).paragraphs[0]!.old[0]).toBe('…')
  })

  it('reads nothing from pages without their drawing', () => {
    expect(colourTguReading([{ items: [], width: 595 } as never], []).paragraphs).toEqual([])
  })
})

describe('the document’s own marks, from the page to the compared unit', () => {
  it('shows a § as the document marks it, where the word diff would align it otherwise, with the changed division heading it opens with', () => {
    // As Landesbedienstetengesetz § 57: the document moves words the word diff would keep.
    const p = page(
      line(276, 700, 'Baugesetz'),
      line(LEFT, 685, 'LGBl.Nr. 52/2001'),
      line(250, 655, '3. ', del('Abschnitt'), ins('Unterabschnitt')),
      line(CENTRE, 620, '§ 57'),
      line(105, 605, '(1) Die Meldung ist ', del('einer Woche'), ' binnen ', ins('einer Woche'), ' zu erstatten.'),
      ...body(593, 8),
    )
    const paragraphs = colourTguReading([p], []).paragraphs
    const { from, to } = tguUnits(paragraphs)
    const diffed = diffLawUnits(from, to)
    const [unit] = withHeadings(withDocumentMarks(diffed, paragraphs), paragraphs)
    // The two changes and the words between them, from where the § text opens.
    const around = (segments: readonly { type: string; text: string }[] | null | undefined) => (segments ?? []).slice(3, 7)
    expect(around(unit!.segments)).toEqual([
      { type: 'equal', text: '(1) Die Meldung ist' },
      { type: 'removed', text: 'einer Woche' },
      { type: 'equal', text: 'binnen' },
      { type: 'inserted', text: 'einer Woche' },
    ])
    // The word diff alone keeps „einer Woche" and moves „binnen": the test tells the two apart.
    expect(around(diffed[0]!.segments)).not.toEqual(around(unit!.segments))
    expect(unit!.leadingDivision).toBe('3. Unterabschnitt')
  })
})

describe('colourTguReading: the Steiermark’s form (not switched on)', () => {
  it('skips the table of contents, whose entries already carry the draft’s marks', () => {
    const p = page(
      line(259, 700, 'Inhaltsverzeichnis'),
      line(124, 688, '§ 1 Eigener Wirkungsbereich der Gemeinden'),
      line(119, 676, bare('§ 2a'), ' ', bare('Gemeindekooperationen')),
      line(119, 664, del('§ 11'), ' ', del('Einfriedungen')),
      line(CENTRE, 620, '§ 1'),
      line(260, 608, 'Eigener Wirkungsbereich'),
      line(105, 590, '(1) Die Gemeinde ', bare('hat'), del('kann'), ' zu entscheiden.'),
      ...body(578, 6),
    )
    const reading = colourTguReading([p], ['Steiermärkisches Baugesetz'])
    expect(reading.paragraphs.map((q) => q.number)).toEqual(['1'])
    expect(reading.paragraphs[0]).toMatchObject({ law: 'Steiermärkisches Baugesetz', changed: true })
    expect(reading.paragraphs[0]!.neu.join(' ')).toContain('Die Gemeinde hat zu entscheiden.')
  })

  it('ends the contents at the next Artikel of a package, so that its §§ are filed under that Artikel’s law', () => {
    const p = page(
      line(277, 720, 'Artikel I'),
      line(200, 708, 'Änderung des Baugesetzes'),
      line(259, 690, 'Inhaltsverzeichnis'),
      line(119, 678, bare('§ 2a'), ' ', bare('Gemeindekooperationen')),
      line(277, 650, 'Artikel II'),
      line(200, 638, 'Änderung des Raumordnungsgesetzes'),
      line(CENTRE, 620, '§ 4'),
      line(105, 605, '(1) Die Gemeinde ', bare('hat'), del('kann'), ' zu entscheiden.'),
      ...body(593, 6),
    )
    expect(colourTguReading([p], ['Baugesetz', 'Raumordnungsgesetz']).paragraphs.map((q) => [q.law, q.number])).toEqual([['Raumordnungsgesetz', '4']])
  })

  it('reads „[§§ 6 bis 13 unverändert]" and „§§ 29 bis 30 unverändert" as left out: they close the § above and are no §', () => {
    const p = page(
      line(CENTRE, 700, '§ 5'),
      line(105, 685, '(1) Die Frist beträgt ', del('zehn'), bare('vierzehn'), ' Tage.'),
      ...body(673, 6),
      line(LEFT, 590, '[§§ 6 bis 13 unverändert]'),
      line(CENTRE, 570, '§ 14'),
      line(105, 555, '(1) Die Behörde ', bare('hat'), del('kann'), ' zu prüfen.'),
      ...body(543, 6),
      line(LEFT, 460, '§§ 29 bis 30 unverändert'),
    )
    const reading = colourTguReading([p], [])
    expect(reading.paragraphs.map((q) => q.number)).toEqual(['5', '14'])
    for (const q of reading.paragraphs) expect([...q.old, ...q.neu].join(' ')).not.toContain('unverändert')
    // Left out is never „entfallen": no § is read with its text in force and none new.
    expect(reading.paragraphs.filter((q) => q.old.length && !q.neu.length)).toEqual([])
  })
})

/*
 * Real pages, frozen (03.12.2026): `colourTguPages` output of the saved
 * documents of the survey of 24.11.2026, coordinates rounded to two
 * decimals, each run's hues one letter per character (r g b o, „." for none;
 * `tests/fixtures/README.md`). Pages chosen for the cases above; a document
 * cut to some of its pages is read as one, so a § at a cut runs on into the
 * next page kept — the tests ask nothing of those.
 */
const LETTER: Record<string, Hue | null> = { r: 'red', g: 'green', b: 'blue', o: 'other', '.': null }
function fixture(name: string): ColourTguPage[] {
  const raw = JSON.parse(readFileSync(fileURLToPath(new URL(`./fixtures/laender/tgu-colour-${name}.json`, import.meta.url)), 'utf8')) as { pages: { width: number; rules: ColourTguPage['rules']; runs: [string, number, number, number, number, string | null, number[] | null][] }[] }
  return raw.pages.map((p) => ({
    width: p.width,
    rules: p.rules,
    runs: p.runs.map(([s, x, y, w, h, colour, widths]) => ({ s, x, y, w, h, colour: colour === null ? null : [...colour].map((l) => LETTER[l] ?? null), widths })),
  }))
}

describe('real pages: Vorarlberg', () => {
  it('Baugesetz (34853902): ruled form, the law named, „§ 22*)" and „§ 48a 49" / „§ 4950" read, furniture left out', () => {
    const pages = fixture('vbg-34853902')
    expect(colourTguLines(pages).form).toEqual({ kind: 'ruled', ins: 'red', del: 'blue' })
    const ps = colourTguReading(pages, []).paragraphs
    expect(new Set(ps.map((p) => p.law))).toEqual(new Set(['Baugesetz']))
    expect(byNumber(ps, '22')[0]).toMatchObject({ changed: false })
    expect(byNumber(ps, '22')[0]!.old[0]).toMatch(/^Unterfertigung der Pläne/)
    expect(byNumber(ps, '49')[0]).toMatchObject({ from: '48a', changed: true })
    expect(byNumber(ps, '50')[0]).toMatchObject({ from: '49', changed: true })
    const text = ps.flatMap((p) => [...p.old, ...p.neu]).join(' ')
    expect(text).not.toMatch(/Korrekturmodus|Seite \d+ von|Fassung LGBl|Naturschutz-Deregulierungsgesetz/)
  })

  it('Betreiberpflichten (34773103): both laws named under their Artikel; §§ with the other draft’s green withheld as foreign', () => {
    const pages = fixture('vbg-34773103')
    expect(colourTguLines(pages).form).toEqual({ kind: 'ruled', ins: 'red', del: 'blue' })
    const ps = colourTguReading(pages, []).paragraphs
    expect([...new Set(ps.map((p) => p.law))]).toEqual(['Gesetz über Betreiberpflichten zum Schutz der Umwelt', 'Landes-Luftreinhaltegesetz'])
    const law1 = ps.filter((p) => p.law === 'Gesetz über Betreiberpflichten zum Schutz der Umwelt')
    expect(byNumber(law1, '2')[0]).toMatchObject({ unread: true, because: 'foreign' })
    expect(byNumber(law1, '22')[0]).toMatchObject({ unread: true, because: 'foreign' })
    expect(byNumber(law1, '1')[0]).toMatchObject({ changed: false })
  })

  it('Vergabenachprüfungsgesetz (34682067): §§ 21 to 23 renumbered as §§ 20 to 22', () => {
    const ps = colourTguReading(fixture('vbg-34682067'), []).paragraphs
    expect(ps.map((p) => `${p.from}>${p.number}`)).toEqual(['21>20', '22>21', '23>22'])
  })
})

describe('real pages: Steiermark', () => {
  it('Baugesetznovelle 2027: colour only; the contents skipped, § 2a read where it stands as a §', () => {
    const pages = fixture('stmk-baugesetznovelle-2027')
    expect(colourTguLines(pages).form).toEqual({ kind: 'colourOnly', ins: 'red', del: 'blue' })
    const ps = colourTguReading(pages, []).paragraphs
    expect(ps.map((p) => p.number)).toEqual(['2', '2a', '3'])
    expect(byNumber(ps, '2a')[0]!.old).toEqual([])
    expect(byNumber(ps, '2a')[0]!.neu.join(' ')).not.toContain('Eigener Wirkungsbereich')
  })

  it('16b38f95: „[§§ 6 bis 13 unverändert]" leaves those §§ out, and none is read as „entfallen"', () => {
    const ps = colourTguReading(fixture('stmk-18-16b38f95'), []).paragraphs
    for (const n of ['6', '7', '8', '9', '10', '11', '12', '13']) expect(byNumber(ps, n)).toEqual([])
    expect(ps.filter((p) => p.old.length && !p.neu.length)).toEqual([])
    for (const p of ps) expect([...p.old, ...p.neu].join(' ')).not.toContain('unverändert]')
  })

  it('0119bf7f: „§§ 1 bis 3", „§§ 29 bis 30 unverändert" — only the §§ printed are read', () => {
    const pages = fixture('stmk-17-0119bf7f')
    expect(colourTguLines(pages).form).toEqual({ kind: 'colourOnly', ins: 'red', del: 'blue' })
    const ps = colourTguReading(pages, []).paragraphs
    expect(ps.map((p) => p.number)).toEqual(['4', '27', '28', '31', '34', '44a'])
    expect(ps.filter((p) => p.old.length && !p.neu.length)).toEqual([])
  })
})
