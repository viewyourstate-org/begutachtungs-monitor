/**
 * The sheets of `/datenlage` (04.12.2026): „Entwürfe von Bund und Ländern",
 * „Entwürfe der EU" and „Anliegen", drawn by one component from
 * `shared/utils/datenlageSheet.ts`. The guard over every cell's text is
 * `tests/datenlage.test.ts` („one text per cell, on every sheet"); this
 * file holds the sheets' shape, the brief's rulings on single cells, the
 * page's anchors, the figures' places and the rows' links.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DATENLAGE_CHECKED_ON, DATENLAGE_MATRIX_DE, DATENLAGE_OVERVIEW_FORMER_IDS, DATENLAGE_ROW_GAPS, DATENLAGE_SOURCES, DATENLAGE_STEPS } from '../shared/utils/datenlage'
import { datenlageCellLabel, datenlageCellMark, datenlageCellMonitor, type DatenlageMark } from '../shared/utils/datenlageCell'
import { DATENLAGE_ROW_FIGURES } from '../shared/utils/datenlageFigures'
import { DATENLAGE_ANLIEGEN_CELLS, DATENLAGE_ANLIEGEN_DE, DATENLAGE_ANLIEGEN_SHEET, DATENLAGE_ANLIEGEN_WIEN } from '../shared/utils/datenlageAnliegen'
import { DATENLAGE_EU_CELLS, DATENLAGE_EU_DE, DATENLAGE_EU_SHEET, DATENLAGE_EU_SUMMARY } from '../shared/utils/datenlageEu'
import { DATENLAGE_ECI_LINK, DATENSCHUTZ_HOSTING_LINK, datenlageAnliegenLinks, datenlageTextParts } from '../shared/utils/datenlageLinks'
import {
  DATENLAGE_DRAFT_SHEET,
  DATENLAGE_SHEETS,
  DATENLAGE_ANLIEGEN_CHECKED_ON,
  DATENLAGE_SHEETS_CHECKED_ON,
  datenlageSheetAnchors,
  datenlageSheetByMark,
  datenlageSheetFiguresAt,
  datenlageSheetJointFiguresAt,
  datenlageSheetKey,
  datenlageSheetLegend,
  datenlageSheetRowFiguresAt,
  datenlageSheetRows,
  datenlageSheetsOpenFromQuery,
} from '../shared/utils/datenlageSheet'
import { EU_MEMBER_STATE_NAME_DE } from '../shared/utils/eu'
import { splitGap } from '../shared/utils/gaps'
import { LAND_CODES, LAND_NAME } from '../shared/utils/laender'
import { LEVELS } from '../shared/utils/levels'
import { EU_COUNTRY_PATH } from '../shared/utils/levelPaths'
import { EU_ECI_LIST_DE } from '../app/utils/euEciList'
import { EU_BUERGERINITIATIVEN_HREF, WEG_MATRICES } from '../app/utils/wege'

const page = readFileSync(new URL('../app/pages/datenlage.vue', import.meta.url), 'utf8')
const component = (name: string) => readFileSync(new URL(`../app/components/data/${name}.vue`, import.meta.url), 'utf8')
/** The sheet's markup: the matrix and the parts it composes. */
const matrix = ['DatenlageMatrix', 'DatenlageLegend', 'DatenlageStepPanel', 'DatenlageRowPanel'].map(component).join('\n')
const rowPanel = component('DatenlageRowPanel')
const cell = (row: string, step: string) => DATENLAGE_ANLIEGEN_CELLS[row]![step as 'liste']!

/** Every object in a tree with the given `id` (the rows of `/wege`'s matrices). */
function findById(tree: unknown, id: string): Record<string, unknown>[] {
  if (Array.isArray(tree)) return tree.flatMap((x) => findById(x, id))
  if (tree && typeof tree === 'object') {
    const o = tree as Record<string, unknown>
    return [...(o.id === id ? [o] : []), ...Object.values(o).flatMap((v) => findById(v, id))]
  }
  return []
}

describe('the Anliegen an den Bund: from which period the monitor lists them', () => {
  // Since 12.12.2026 the Petitionen and Bürgerinitiativen reach back to XX,
  // the Volksbegehren still to XXII: each row says its own period.
  it('says each row’s own first period, and why the XIX. is not listed', () => {
    const petition = 'ab der XX. Gesetzgebungsperiode; in der XIX. enden die Verläufe des Parlaments beim Ausschuss'
    expect(cell('petition', 'liste')).toEqual({ source: 'published', monitor: 'part', text: petition })
    expect(cell('buergerinitiative', 'liste')).toEqual({ source: 'published', monitor: 'part', text: petition })
    expect(cell('volksbegehren', 'liste')).toEqual({ source: 'published', monitor: 'part', text: 'ab der XXII. Gesetzgebungsperiode' })
    expect(cell('volksbegehren', 'verlauf').text).toBe('vor der XXII. Gesetzgebungsperiode oft nur das Einlangen')
  })
})

describe('the sheets of the page', () => {
  it('draws three, in the page\'s order, each row with a cell for every step in a phase', () => {
    expect(DATENLAGE_SHEETS).toEqual([DATENLAGE_DRAFT_SHEET, DATENLAGE_EU_SHEET, DATENLAGE_ANLIEGEN_SHEET])
    for (const sheet of DATENLAGE_SHEETS) {
      const keys = sheet.steps.map((s) => s.key)
      expect(sheet.phases.flatMap((p) => p.steps), sheet.id).toEqual(keys)
      for (const row of datenlageSheetRows(sheet)) expect(Object.keys(row.cells).sort(), `${sheet.id}/${row.key}`).toEqual([...keys].sort())
    }
  })

  it('gives „Entwürfe der EU" one row under the bar „EU", eight steps in three phases, the last „Gemeldet"', () => {
    expect(DATENLAGE_EU_SHEET.groups.map((g) => [g.label, g.rows.map((r) => r.rowName)])).toEqual([['EU', ['Kommission und EUR-Lex']]])
    expect(DATENLAGE_EU_SHEET.phases.map((p) => [p.label, p.steps.length])).toEqual([['Bei der Kommission', 3], ['Der Beschluss', 3], ['Die Umsetzung', 2]])
    expect(DATENLAGE_EU_SHEET.steps.map((s) => s.label)).toEqual(['Vorhaben', 'Rückmeldungen', 'Vorschlag', 'Verfahren', 'Texte', 'Amtsblatt', 'Umsetzungsfrist', 'Gemeldet'])
    expect(DATENLAGE_EU_SHEET.steps.at(-1)!.question).toContain(EU_MEMBER_STATE_NAME_DE)
    expect(DATENLAGE_EU_SHEET.steps.map((s) => s.label)).not.toContain('Umsetzung')
  })

  it('gives „Anliegen" the bars EU, Bund and Länder, fourteen rows named as /wege names them, seven steps in three phases', () => {
    expect(DATENLAGE_ANLIEGEN_SHEET.groups.map((g) => g.label)).toEqual(['EU', 'Bund', 'Länder'])
    expect(DATENLAGE_ANLIEGEN_SHEET.groups.map((g) => g.rows.map((r) => r.key))).toEqual([
      ['eci', 'ep-petition'], ['petition', 'buergerinitiative', 'volksbegehren', 'petition-bundesrat'], LAND_CODES.filter((l) => l !== 'w'),
    ])
    expect(new Set(DATENLAGE_ANLIEGEN_SHEET.groups.map((g) => g.key)).size).toBe(DATENLAGE_ANLIEGEN_SHEET.groups.length)
    const wegeNames = { eci: 'eu-buergerinitiative', buergerinitiative: 'anliegen-buergerinitiative', volksbegehren: 'anliegen-volksbegehren', 'petition-bundesrat': 'anliegen-petition-bundesrat' } as const
    for (const [key, wegeId] of Object.entries(wegeNames)) {
      const row = datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET).find((r) => r.key === key)!
      expect(findById(WEG_MATRICES, wegeId)[0]!.label, key).toBe(row.name)
    }
    // In this table alone the Petition names its addressee (04.12.2026); /wege keeps „Petition".
    const petition = datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET).find((r) => r.key === 'petition')!
    expect([petition.name, petition.rowName, petition.id]).toEqual(['Petition an den Nationalrat', 'Petition an den Nationalrat', 'anliegen-petition-nationalrat'])
    expect(findById(WEG_MATRICES, 'anliegen-petition')[0]!.label).toBe('Petition')
    expect(datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET).find((r) => r.key === 'petition-bundesrat')!.id).toBe('anliegen-petition-bundesrat')
    for (const key of ['buergerinitiative', 'volksbegehren', 'petition-bundesrat']) {
      const summary = datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET).find((r) => r.key === key)!.summary
      expect(summary, key).toMatch(/Quellen wie bei der Petition an den Nationalrat[.;]/)
    }
    for (const land of LAND_CODES.filter((l) => l !== 'w')) expect(datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET).find((r) => r.key === land)!.name).toBe(LAND_NAME[land])
    expect(DATENLAGE_ANLIEGEN_SHEET.phases.map((p) => [p.label, p.steps.length])).toEqual([['Das Anliegen', 3], ['Die Behandlung', 3], ['Danach', 1]])
    expect(DATENLAGE_ANLIEGEN_SHEET.steps.map((s) => s.label)).toEqual(['Liste', 'Eingebracht von', 'Unterstützungen', 'Verlauf', 'Stellungnahmen', 'Erledigung', 'Folge'])
    // A head is its name, with at most soft hyphens.
    for (const sheet of DATENLAGE_SHEETS) for (const step of sheet.steps) expect(step.head.replaceAll('\u00AD', '')).toBe(step.label)
  })

  it('leaves /wege\'s levels as they were: the EU is a bar of /datenlage, no level', () => {
    expect(LEVELS).toEqual(['bund', 'land'])
  })
})

describe('the credit lines of the two new sheets (a first reader\'s test, 04.12.2026)', () => {
  it('puts the overview\'s line under „Entwürfe der EU" and „Anliegen", with the day their cells were held against code and memos', () => {
    expect(DATENLAGE_SHEETS_CHECKED_ON).toBe('2026-12-03')
    // „Anliegen" carries the day Salzburg's row was held against the law: never older than its words.
    expect(DATENLAGE_ANLIEGEN_CHECKED_ON).toBe('2026-12-04')
    // The drafts' table carries the day of the last reading of its cells, the „Erhebung" of datenlage-pruefung.md.
    expect(DATENLAGE_CHECKED_ON).toBe('2026-12-14')
    const lines = page.match(/<SectionCredits :sources="\[\]" :marked="false" own="Zusammenfassung" :as-of="formatDateDe\(DATENLAGE_(SHEETS|ANLIEGEN)_CHECKED_ON\)" \/>/g) ?? []
    expect(lines).toHaveLength(2)
    expect(lines[0]).toContain('DATENLAGE_SHEETS_CHECKED_ON')
    expect(lines[1]).toContain('DATENLAGE_ANLIEGEN_CHECKED_ON')
    // Under „Anliegen" after the paragraph about the Länder.
    expect(page.indexOf('DATENLAGE_ANLIEGEN_DE.note')).toBeLessThan(page.lastIndexOf('DATENLAGE_ANLIEGEN_CHECKED_ON'))
  })
})

describe('the anchors of the page', () => {
  const all = [
    ...DATENLAGE_SHEETS.flatMap(datenlageSheetAnchors),
    ...DATENLAGE_SHEETS.map((s) => s.id).flatMap((id) => [id, `${id}-heading`]),
    DATENLAGE_EU_DE.formerId,
    ...DATENLAGE_OVERVIEW_FORMER_IDS,
  ]

  it('are unique across the three sheets, the sections and the old anchors, so `?quelle=` and `?schritt=` open one thing', () => {
    const doubled = all.filter((id, i) => all.indexOf(id) !== i)
    expect(doubled).toEqual([])
  })

  it('keep neither `#erschlossen` nor `#verschwindet`: both were never deployed, and /ueber opens the step „Kundmachung" since (04.12.2026, `tests/datenlageLinks.test.ts`)', () => {
    expect(all).not.toContain('erschlossen')
    expect(all).not.toContain('verschwindet')
    expect(page).toContain(':former-id="DATENLAGE_OVERVIEW_FORMER_IDS"')
  })

  it('keep the drafts\' matrix\'s ids', () => {
    for (const id of ['tirol', 'bund', 'frist', 'eu-bezug', 'textgegenueberstellung', 'angaben', 'schritte', 'phase-entwurf']) expect(datenlageSheetAnchors(DATENLAGE_DRAFT_SHEET)).toContain(id)
  })

  it('prefix the new sheets\' ids', () => {
    for (const id of datenlageSheetAnchors(DATENLAGE_EU_SHEET)) expect(id).toMatch(/^eu-/)
    for (const id of datenlageSheetAnchors(DATENLAGE_ANLIEGEN_SHEET)) expect(id).toMatch(/^anliegen-/)
  })

  it('answer the old anchors: `#eu` lands on „Entwürfe der EU", `#anliegen` on the Anliegen', () => {
    expect(DATENLAGE_EU_DE.id).toBe('eu-gesetzgebung')
    // 04.12.2026 (maintainer): each table named by what it follows, the two drafts' tables as a pair; the anchors stay.
    expect([DATENLAGE_MATRIX_DE.heading, DATENLAGE_EU_DE.heading, DATENLAGE_ANLIEGEN_DE.heading]).toEqual(['Entwürfe von Bund und Ländern', 'Entwürfe der EU', 'Anliegen'])
    expect(DATENLAGE_EU_DE.formerId).toBe('eu')
    expect(DATENLAGE_ANLIEGEN_DE.id).toBe('anliegen')
    expect(page).toContain(':id="DATENLAGE_EU_DE.id" :heading="DATENLAGE_EU_DE.heading" :former-id="DATENLAGE_EU_DE.formerId"')
    expect(page).toContain(':id="DATENLAGE_ANLIEGEN_DE.id" :heading="DATENLAGE_ANLIEGEN_DE.heading"')
  })

  it('open one row or step on the page, of any sheet; the row wins; an unknown value opens nothing', () => {
    const open = (q: Record<string, unknown>) => datenlageSheetsOpenFromQuery(q, DATENLAGE_SHEETS)
    expect(open({ quelle: 'tirol' })).toEqual({ source: 'tirol', step: null })
    expect(open({ quelle: 'anliegen-tirol' })).toEqual({ source: 'anliegen-tirol', step: null })
    expect(open({ quelle: 'eu-kommission-eur-lex', schritt: 'frist' })).toEqual({ source: 'eu-kommission-eur-lex', step: null })
    expect(open({ schritt: 'anliegen-eingebracht-von' })).toEqual({ source: null, step: 'anliegen-eingebracht-von' })
    expect(open({ schritt: 'eu-gemeldet' })).toEqual({ source: null, step: 'eu-gemeldet' })
    expect(open({ quelle: 'quatsch', schritt: 'eu-texte' })).toEqual({ source: null, step: 'eu-texte' })
    expect(open({ quelle: 'petition' })).toEqual({ source: null, step: null }) // a key, not an anchor
    expect(open({ quelle: 'anliegen-petition' })).toEqual({ source: null, step: null }) // the row's id until 04.12.2026, never deployed
    expect(open({ quelle: 'anliegen-petition-nationalrat' })).toEqual({ source: 'anliegen-petition-nationalrat', step: null })
  })
})

describe('the legend and the fold of each sheet', () => {
  /** A sheet's count per mark. */
  const counts = (sheet: typeof DATENLAGE_EU_SHEET) => {
    const n: Partial<Record<DatenlageMark, number>> = {}
    for (const row of datenlageSheetRows(sheet)) for (const c of Object.values(row.cells)) n[datenlageCellMark(c)] = (n[datenlageCellMark(c)] ?? 0) + 1
    return n
  }

  it('counts each sheet\'s marks as decided (04.12.2026)', () => {
    // „Abstimmung" (05.12.2026): three „veröffentlicht", five not read, two „für Programme
    // gesperrt" (Kärnten, Tirol). Steiermark's Frist: not read since its interface leaves it
    // out (07.12.2026).
    // Tirol's texts read whole since the Landtag's decided text is (12.12.2026): one „publishedPart" became „published".
    // The EU relation read whole in Kärnten, Tirol and Niederösterreich (13.12.2026): the act from
    // the prose's own sentence and Niederösterreich's law text, three „publishedPart" became „published".
    // Vorarlberg's Textgegenüberstellung read since 13.12.2026: one „publishedNone" became „published".
    // The re-check of 14.12.2026: Steiermark's Frist read whole (its interface delivers it), one
    // „publishedNone" became „published"; Oberösterreich's archive (its Verordnungsentwürfe since
    // 2017), one „published" became „publishedPart"; Niederösterreich's Weg and Kundmachung (the
    // Landtag names Vorlage and Gesetzblatt, the Land no tie to the draft), two „none" became
    // „partialNone"; the Bund's vote (the committee's vote on an Abänderungsantrag, unread),
    // one „published" became „publishedPart".
    // The rule of 14.12.2026 (ui.md): a proven gap makes „teilweise" — the Textgegenüberstellung
    // of Oberösterreich, Tirol and the Bund, three „published" became „partial"; the Bund's Frist
    // (one record of 4.627 without either date), a fourth.
    // The Steiermark's files that bundle Stellungnahmen are counted, not opened (15.12.2026): one
    // „published" became „publishedPart". Its Textgegenüberstellung, missing on an amending draft
    // of 2026 (15.12.2026): one „publishedNone" became „partialNone".
    // The Tiroler Landtag does not let programs read its Landtagsevidenz (15.12.2026): Weg and
    // Texte „published" and the Textgegenüberstellung „partial" became „closed", Stellungnahmen
    // and EU-Bezug „published" became „partial", the Kundmachung „partial" became „derived".
    // Steiermark through its Landtag (16. and 17.12.2026): Weg „partialNone" became „derived"
    // (the Vorlage carries the Begutachtung's Geschäftszahl), Texte „partialNone" became
    // „published" (Vorlage and Beschluss carry the law text in Word, read). Its vote, read from the
    // Beschluss's head (17.12.2026): one „publishedNone" became „published".
    // Kärnten's drafts are not read since 24.12.2026 (robots.txt and Impressum): eight cells of its
    // host became „closed" (three „published", three „partial", a „derived", a „publishedPart"), and
    // the Kundmachung, which its pages do not name and the monitor no longer matches, „none".
    expect(counts(DATENLAGE_DRAFT_SHEET)).toEqual({ published: 31, partial: 22, none: 14, publishedNone: 10, derived: 6, publishedPart: 4, partialNone: 10, closed: 13 })
    // 11.12.2026: a limit by the monitor's own rule reads whole, a gap of the source moves to
    // the fill; „liest einen Teil“ and „liest es nicht“ name only work not done yet.
    expect(counts(DATENLAGE_EU_SHEET)).toEqual({ published: 3, partial: 3, publishedPart: 1, publishedNone: 1 })
    // 49 „nicht erhoben“ until the measurement of 04.12.2026 (petitionen-laender-und-eu.md, section 4),
    // 30 after its morning, none after its afternoon: what a source shuts programs away from is
    // „für Programme gesperrt“, the rest read in full. The Steiermark's three cells of its
    // document system are no block but an outage, and Kärnten publishes no support (maintainer).
    // A Volksbegehren's Unterstützung moved from „liest es nicht" to „teilweise" on 08.12.2026:
    // the monitor reads its total from the Beilage. „Wer einbringt" of a Petition in either
    // chamber read whole the same day (the member by name and Klub): two „publishedPart" became „published".
    // 11.12.2026: the three names of private persons read whole, the rule in their words; whom
    // a committee asked stays a part (review, 12.12.2026: organisations are not told apart yet).
    expect(counts(DATENLAGE_ANLIEGEN_SHEET)).toEqual({ published: 20, partial: 4, partialNone: 13, none: 17, publishedPart: 6, publishedNone: 9, closed: 29 })
  })

  it('draws a legend of a fill line and a frame line under their leads, and the dot alone, each with what the sheet uses (04.12.2026)', () => {
    const legend = (sheet: typeof DATENLAGE_EU_SHEET) => datenlageSheetLegend(sheet).map((l) => [l.lead, l.entries.map((e) => [e.mark, e.label])])
    expect(legend(DATENLAGE_DRAFT_SHEET)).toEqual([
      // Both kinds of white since Kärnten's „Abstimmung" is shut by its robots.txt (05.12.2026).
      ['Füllung (Quelle)', [['published', 'veröffentlicht'], ['partial', 'teilweise veröffentlicht'], ['none', 'nicht veröffentlicht oder für Programme gesperrt'], ['derived', 'nicht veröffentlicht, vom Monitor selbst zugeordnet']]],
      ['Rahmen (Monitor)', [['published', 'liest, was es gibt'], ['publishedPart', 'liest einen Teil davon'], ['publishedNone', 'liest es nicht']]],
    ])
    expect(legend(DATENLAGE_EU_SHEET)).toEqual([
      ['Füllung (Quelle)', [['published', 'veröffentlicht'], ['partial', 'teilweise veröffentlicht']]],
      ['Rahmen (Monitor)', [['published', 'liest, was es gibt'], ['publishedPart', 'liest einen Teil davon'], ['publishedNone', 'liest es nicht']]],
    ])
    // Both kinds of white: one entry, named by both.
    expect(legend(DATENLAGE_ANLIEGEN_SHEET)).toEqual([
      ['Füllung (Quelle)', [['published', 'veröffentlicht'], ['partial', 'teilweise veröffentlicht'], ['none', 'nicht veröffentlicht oder für Programme gesperrt']]],
      ['Rahmen (Monitor)', [['published', 'liest, was es gibt'], ['publishedPart', 'liest einen Teil davon'], ['publishedNone', 'liest es nicht']]],
    ])
    // A sheet with only one kind of white names it alone.
    const onlyClosed = { groups: [{ key: 'x', label: 'x', rows: [{ ...datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET)[1]!, cells: { a: { source: 'closed' as const } } }] }] }
    expect(datenlageSheetLegend(onlyClosed)[0]!.entries.map((e) => e.label)).toEqual(['für Programme gesperrt'])
  })

  it('gives no cell of a Land\'s row in the Anliegen an answer that says the monitor reads it: it reads no Land\'s petitions (04.12.2026)', () => {
    const lands = DATENLAGE_ANLIEGEN_SHEET.groups.filter((g) => g.label === 'Länder').flatMap((g) => g.rows)
    expect(lands.map((r) => r.key).sort()).toEqual(LAND_CODES.filter((l) => l !== 'w').sort())
    for (const row of lands) {
      for (const [step, c] of Object.entries(row.cells)) {
        expect(datenlageCellMonitor(c) ?? 'none', `${row.key}/${step}`).toBe('none')
        expect(c.source === 'none' && c.derived, `${row.key}/${step}`).toBeFalsy()
      }
    }
    expect(DATENLAGE_ANLIEGEN_DE.note).toMatch(/der Monitor liest die Petitionen keines Landes\.$/)
  })

  it('says in the bar „Länder" what its rows are, and in its note what the table leaves out and why; no other bar gets either (04.12.2026)', () => {
    const lands = DATENLAGE_ANLIEGEN_SHEET.groups.filter((g) => g.label === 'Länder')
    expect(lands.map((g) => [g.of, g.note])).toEqual([
      ['Petition an den Landtag', 'Nicht im Monitor: Volksbegehren und andere Instrumente der Länder. Kein gelesenes Landtagsregister führt sie als eigene Art, und die meisten Länder veröffentlichen sie im Amtsblatt des Landes oder an der Amtstafel. Volksbefragungen sind selten (fünf im Landesgesetzblatt).'],
    ])
    // A gap sentence, since 04.12.2026 (volksrechte-laender.md): its lead word says whose gap it is.
    expect(splitGap(lands[0]!.note)?.kind).toBe('outOfScope')
    for (const sheet of DATENLAGE_SHEETS) {
      for (const g of sheet.groups) if (!lands.includes(g)) expect([g.of, g.note], `${sheet.id}/${g.key}`).toEqual([undefined, undefined])
    }
    expect(DATENLAGE_ANLIEGEN_DE.note).toBe('Die Angaben zu den Ländern stammen aus einer Durchsicht ihrer Quellen am 15.11.2026, ergänzt am 04.12.2026; der Monitor liest die Petitionen keines Landes.')
  })

  it('gives Wien a row without marks and no second bar (04.12.2026): a sentence and a gap sentence in place of its cells, in no count, opening nothing', () => {
    const land = DATENLAGE_ANLIEGEN_SHEET.groups.find((g) => g.key === 'land')!
    expect(land.absent).toEqual([{
      key: 'w',
      id: 'anliegen-wien',
      rowName: 'Wien',
      text: 'Das Wiener Landesrecht regelt keine Petition an den Landtag.',
      gap: 'Nicht im Monitor: die Wiener Petition an den Gemeinderat.',
    }])
    expect(DATENLAGE_ANLIEGEN_WIEN).toEqual({ text: land.absent![0]!.text, gap: land.absent![0]!.gap })
    expect(splitGap(DATENLAGE_ANLIEGEN_WIEN.gap)?.kind).toBe('outOfScope')
    for (const sheet of DATENLAGE_SHEETS) for (const g of sheet.groups) if (g !== land) expect(g.absent, `${sheet.id}/${g.key}`).toBeUndefined()
    // A row with cells it is not: the sheet's counts do not see it.
    expect(datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET).map((r) => r.key)).not.toContain('w')
    expect(DATENLAGE_ANLIEGEN_CELLS).not.toHaveProperty('w')
    expect(DATENLAGE_ANLIEGEN_SHEET.groups.map((g) => g.key)).toEqual(['eu', 'bund', 'land'])
    expect(datenlageSheetsOpenFromQuery({ quelle: 'anliegen-wien' }, DATENLAGE_SHEETS)).toEqual({ source: null, step: null })
    expect(datenlageSheetAnchors(DATENLAGE_ANLIEGEN_SHEET)).toContain('anliegen-wien')
    expect(datenlageSheetAnchors(DATENLAGE_ANLIEGEN_SHEET)).toContain('anliegen-wien-zeile')
    for (const row of datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET)) expect(row.rowName, row.key).toBe(row.name)
  })

  it('explains only what a sheet uses', () => {
    const used = (s: typeof DATENLAGE_EU_SHEET) => datenlageSheetKey(s).map((g) => [g.key, g.entries.map((e) => e.key)])
    // The drafts' sheet has no cell „nicht erhoben“ since 04.12.2026: „Abstimmung" was surveyed
    // in every Land before it came (05.12.2026), and brought the first „für Programme
    // gesperrt", Kärnten's.
    expect(used(DATENLAGE_DRAFT_SHEET)).toEqual([['fill', ['published', 'partial', 'none', 'closed', 'derived']], ['frame', ['readAll', 'readPart', 'readNone']]])
    expect(used(DATENLAGE_EU_SHEET)).toEqual([['fill', ['published', 'partial']], ['frame', ['readAll', 'readPart', 'readNone']]])
    // Nor has „Anliegen“ since the afternoon of 04.12.2026.
    expect(used(DATENLAGE_ANLIEGEN_SHEET)).toEqual([['fill', ['published', 'partial', 'none', 'closed']], ['frame', ['readAll', 'readPart', 'readNone']]])
  })

  it('groups an opened step over every row of its sheet by mark, in the decided order, losing none', () => {
    for (const sheet of DATENLAGE_SHEETS) {
      for (const step of sheet.steps) {
        const groups = datenlageSheetByMark(sheet, step.key)
        const keys = groups.flatMap((g) => g.entries.map((e) => e.row.key))
        expect(keys.sort()).toEqual(datenlageSheetRows(sheet).map((r) => r.key).sort())
        for (const g of groups) for (const e of g.entries) expect(datenlageCellLabel(e.cell)).toBe(g.label)
      }
    }
    expect(datenlageSheetByMark(DATENLAGE_DRAFT_SHEET, 'tgu').map((g) => g.label)).toEqual([
      // „veröffentlicht, der Monitor liest einen Teil davon" was Kärnten's alone until 24.12.2026.
      'veröffentlicht', 'teilweise veröffentlicht', 'teilweise veröffentlicht, der Monitor liest es nicht', 'für Programme gesperrt',
    ])
  })
})

describe('the cells of „Entwürfe der EU" (brief, 03.12.2026)', () => {
  it('reads as ruled', () => {
    const marks = Object.fromEntries(Object.entries(DATENLAGE_EU_CELLS).map(([k, c]) => [k, datenlageCellMark(c)]))
    expect(marks).toEqual({
      vorhaben: 'partial', rueckmeldungen: 'published', vorschlag: 'publishedPart', verfahren: 'published',
      texte: 'publishedNone', amtsblatt: 'published', umsetzungsfrist: 'partial', gemeldet: 'partial',
    } satisfies Record<string, DatenlageMark>)
    // The old line „Der Text einer Rückmeldung" lives in the cell; no note under the table.
    expect(DATENLAGE_EU_CELLS.rueckmeldungen.text).toMatch(/den Text einer Rückmeldung/)
    expect(DATENLAGE_EU_CELLS.gemeldet.text).toMatch(/bestätigt die Kommission in diesen Daten nicht$/)
    expect(DATENLAGE_EU_SUMMARY).toContain(EU_MEMBER_STATE_NAME_DE)
  })

  it('moves the Bürgerinitiative to the Anliegen: the EU\'s summary names none', () => {
    expect(DATENLAGE_EU_SUMMARY).not.toMatch(/Bürgerinitiative/)
  })
})

describe('the cells of „Anliegen" (brief, 03.12.2026)', () => {
  const texts = [
    ...Object.values(DATENLAGE_ANLIEGEN_CELLS).flatMap((cells) => Object.values(cells).map((c) => c.text ?? '')),
    ...Object.values(DATENLAGE_EU_CELLS).map((c) => c.text ?? ''),
    ...[DATENLAGE_ANLIEGEN_SHEET, DATENLAGE_EU_SHEET].flatMap((s) => datenlageSheetRows(s).map((r) => r.summary)),
    ...[DATENLAGE_ANLIEGEN_SHEET, DATENLAGE_EU_SHEET].flatMap((s) => s.groups.flatMap((g) => (g.absent ?? []).flatMap((r) => [r.text, r.gap ?? '']))),
    DATENLAGE_ANLIEGEN_DE.note,
  ]

  it('states no licence or reuse, and promises nothing', () => {
    for (const t of texts) expect(t).not.toMatch(/weiterverwend|Weiterverwendung|Lizenz|Quellenangabe|CC BY|künftig|demnächst|geplant|bald|wird .* (?:lesen|folgen|zeigen)/i)
  })

  it('carries no gap in a cell „veröffentlicht" read whole', () => {
    for (const [row, cells] of Object.entries(DATENLAGE_ANLIEGEN_CELLS)) {
      for (const [step, c] of Object.entries(cells)) if (datenlageCellMark(c) === 'published') expect(c.text ?? '', `${row}/${step}`).not.toMatch(/nicht|kein|fehlt|oft|nur /)
    }
  })

  it('rules single cells as the brief does', () => {
    const mark = (row: string, step: string) => datenlageCellMark(cell(row, step))
    expect(mark('petition', 'verlauf')).toBe('partial')
    expect(mark('buergerinitiative', 'verlauf')).toBe('partial')
    // Since 08.12.2026 the member who handed it in by name and Klub (until then the Klub alone).
    expect(cell('petition', 'wer')).toEqual({ source: 'published', monitor: 'all', text: 'das Mitglied mit Namen und Klub' })
    expect(cell('petition-bundesrat', 'wer')).toEqual(cell('petition', 'wer'))
    for (const row of ['petition', 'buergerinitiative']) {
      expect(mark(row, 'stellungnahmen')).toBe('publishedPart')
      expect(cell(row, 'stellungnahmen').text).toMatch(/^wen der Ausschuss um eine gebeten hat, nur als Zahl; .*Personen/)
    }
    for (const row of ['petition', 'buergerinitiative', 'volksbegehren']) expect(cell(row, 'erledigung')).toEqual({ source: 'published', monitor: 'all' })
    expect(cell('eci', 'unterstuetzung')).toEqual({ source: 'published', monitor: 'all', text: `insgesamt und aus ${EU_MEMBER_STATE_NAME_DE}` })
    // The total from the Beilage, the days at the Innenministerium (08.12.2026; „liest es nicht" until then).
    expect(mark('volksbegehren', 'unterstuetzung')).toBe('publishedPart')
    expect(cell('volksbegehren', 'unterstuetzung').text).toMatch(/^die Summe der gültigen Eintragungen aus der Beilage des Nationalrats; .*Bundesministerium für Inneres; im Nationalrat ist keine Unterstützung möglich$/)
    expect(cell('volksbegehren', 'unterstuetzung').text).not.toMatch(/Schnittstelle/)
    // A private person is left out by rule, so read whole, the rule in the words (11.12.2026).
    for (const row of ['eci', 'buergerinitiative', 'volksbegehren']) {
      expect(mark(row, 'wer'), row).toBe('published')
      expect(cell(row, 'wer').text, row).toMatch(/; Privatpersonen nennt der Monitor nie$/)
    }
    // Measured on 04.12.2026: no number in law, no field on the page; the words say so, lest
    // „nicht veröffentlicht“ read as a number withheld.
    expect(cell('ooe', 'unterstuetzung')).toEqual({ source: 'none', text: 'eine Zahl sieht das Landesrecht nicht vor, und die Seite einer Petition hat kein Feld dafür' })
    // A blocked cell is never „nicht erhoben“ (maintainer, 04.12.2026).
    expect(mark('stmk', 'liste')).toBe('closed')
    expect(mark('ktn', 'liste')).toBe('none')
    expect(cell('ktn', 'verlauf')).toEqual({ source: 'closed', text: 'das PDF einer Sitzung nennt die Zuweisung an einen Ausschuss' })
    // Read in full on 04.12.2026: the hearing on 44 of the 53 pages since 2017.
    expect(cell('vbg', 'verlauf')).toEqual({ source: 'partial', monitor: 'none', text: 'die Seite einer Petition nennt den Tag des Einlangens, seit 2017 meist auch den der Anhörung des erweiterten Präsidiums; keinen Status' })
    const folge = Object.fromEntries(LAND_CODES.filter((l) => l !== 'w').map((l) => [l, mark(l, 'folge')]))
    expect(folge).toEqual({ bgld: 'none', ktn: 'closed', noe: 'none', ooe: 'partialNone', sbg: 'closed', stmk: 'partialNone', t: 'closed', vbg: 'none' })
    // Kärnten's Landtag puts no petition in print: no support published, robots.txt or not (maintainer, 04.12.2026).
    expect(cell('ktn', 'unterstuetzung')).toEqual({ source: 'none', text: 'Petitionen werden „weder verlesen noch in Druck gelegt“' })
    for (const [row, cells] of Object.entries(DATENLAGE_ANLIEGEN_CELLS)) for (const [step, c] of Object.entries(cells)) expect(c.source, `${row}/${step}`).not.toBe('unknown')
  })

  it('says of Salzburg what the Land\'s „Liste aller Petitionen" carries, every cell „für Programme gesperrt" while its robots.txt fails (04.12.2026)', () => {
    // The list was read once, from a saved copy: date, title, electronic supports, status. The
    // portal and the Landtag's register share a host whose robots.txt answered 503 three times.
    expect(DATENLAGE_ANLIEGEN_CELLS.sbg).toEqual({
      liste: { source: 'closed', text: 'eine „Liste aller Petitionen“ auf der Internetseite des Landes, mit Datum, Titel und Status' },
      wer: { source: 'closed', text: 'die Liste nennt es nicht; die Seite einer Petition steht auf demselben Portal' },
      unterstuetzung: { source: 'closed', text: 'die Liste nennt die Zahl der elektronischen Unterstützungen' },
      verlauf: { source: 'closed', text: 'die Liste nennt nur einen Status; die Seite einer Petition steht auf demselben Portal' },
      stellungnahmen: { source: 'closed', text: 'das Landtags-Geschäftsordnungsgesetz sieht keine vor' },
      erledigung: { source: 'closed', text: 'die Liste nennt „Offen“ oder „Erledigt“; der Ausschuss berichtet dem Landtag in einer Beilage, die das Register des Landtags führt' },
      folge: { source: 'closed', text: 'die Liste hat kein Feld dafür' },
    })
    expect(datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET).find((r) => r.key === 'sbg')!.summary).toBe('Nicht im Monitor: Petitionen an den Landtag. Das Register des Landtags hat keinen Typ für sie; das Land führt sie auf seiner Internetseite in einer „Liste aller Petitionen“. Beide liegen auf einem Server, dessen robots.txt am 04.12.2026 nur mit Fehlern antwortete; bis sie antwortet, gelten sie als für Programme gesperrt.')
    // No cell and no summary carries a date of the duty to publish: „seit 1. Juli 2025" was
    // the day of the paragraph's current wording, not of the duty (in force since 04.04.2015).
    for (const row of datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET)) {
      expect(`${row.summary} ${Object.values(row.cells).map((c) => c.text ?? '').join(' ')}`, row.key).not.toMatch(/1\. Juli 2025/)
    }
    // The sentence under the table names the day these two rows were added to.
    expect(DATENLAGE_ANLIEGEN_DE.note).toBe('Die Angaben zu den Ländern stammen aus einer Durchsicht ihrer Quellen am 15.11.2026, ergänzt am 04.12.2026; der Monitor liest die Petitionen keines Landes.')
  })

  it('opens each Land\'s summary with the gap sentence Wien\'s row carries, whose gap it is (maintainer, 04.12.2026)', () => {
    const lands = datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET).filter((r) => (LAND_CODES as readonly string[]).includes(r.key))
    expect(lands.map((r) => r.key)).toEqual(LAND_CODES.filter((l) => l !== 'w'))
    for (const row of lands) {
      expect(row.summary.startsWith('Nicht im Monitor: Petitionen an den Landtag. '), row.key).toBe(true)
      expect(splitGap(row.summary)?.kind, row.key).toBe('outOfScope')
    }
    expect(splitGap(DATENLAGE_ANLIEGEN_WIEN.gap)?.kind).toBe('outOfScope')
  })

  it('splits what was „nicht im Monitor" three ways (04.12.2026): a source that shuts programs out, a rule of the monitor, a row that left', () => {
    const ep = DATENLAGE_ANLIEGEN_CELLS['ep-petition']!
    expect(Object.entries(ep).filter(([, c]) => c.source === 'closed').map(([k]) => k)).toEqual(['liste', 'wer', 'unterstuetzung', 'verlauf', 'stellungnahmen', 'erledigung', 'folge'])
    // The tail „; das Portal weist Programme ab" is the label's now.
    for (const [k, c] of Object.entries(ep)) expect(c.text ?? '', k).not.toMatch(/weist Programme ab/)
    expect(cell('t', 'liste')).toEqual({ source: 'closed', text: 'die Landtagsevidenz führt eine Petitionsübersicht; der Landtag lässt Programme sie nicht lesen' })
    expect(datenlageCellLabel(cell('t', 'liste'))).toBe('für Programme gesperrt')
    const closed = Object.entries(DATENLAGE_ANLIEGEN_CELLS).flatMap(([row, cells]) => Object.entries(cells).filter(([, c]) => c.source === 'closed').map(([step]) => `${row}/${step}`))
    // What the monitor may not read is not „veröffentlicht“ for it, and a blocked cell is never
    // „nicht erhoben“ (maintainer, 04.12.2026): the EU Parliament's portal, Kärnten but its
    // support, Salzburg, the Steiermark's petition platform, and Tirol, every cell.
    expect(closed).toHaveLength(29)
    expect(closed.filter((c) => c.startsWith('t/'))).toEqual(['t/liste', 't/wer', 't/unterstuetzung', 't/verlauf', 't/stellungnahmen', 't/erledigung', 't/folge'])
    expect(closed.filter((c) => c.startsWith('stmk/'))).toEqual(['stmk/liste', 'stmk/wer', 'stmk/unterstuetzung'])
  })

  it('says of the Steiermark\'s document system that it is gerade nicht abrufbar, as the drafts\' row does, and no block (maintainer, 04.12.2026)', () => {
    const stmk = datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET).find((r) => r.key === 'stmk')!
    expect(stmk.gap).toBe('Gerade nicht abrufbar: das Dokumentensystem des Landtags, seit 25.11.2026. Was es zu Petitionen führt, ist deshalb nicht gelesen.')
    expect(splitGap(stmk.gap)?.kind).toBe('unavailable')
    expect(stmk.summary).not.toMatch(/weist Programme ab|Dokumentensystem/)
    for (const step of ['stellungnahmen', 'erledigung', 'folge']) expect(datenlageCellMark(cell('stmk', step)), step).toBe('partialNone')
  })

  it('uses no state „entfällt": no cell needs one', () => {
    for (const sheet of DATENLAGE_SHEETS) for (const row of datenlageSheetRows(sheet)) for (const c of Object.values(row.cells)) expect(c.source as string).not.toBe('notApplicable')
  })
})

describe('the figures of the two tables', () => {
  it('stands the 354 and 122 at „Erledigung", Petition and Bürgerinitiative together: a line of its own in the opened step, under both rows in an opened row', () => {
    const [joint] = datenlageSheetJointFiguresAt(DATENLAGE_ANLIEGEN_SHEET, 'erledigung')
    expect(joint!.text).toMatch(/354 .* 122 /)
    expect(joint!.joint).toBe('Petition an den Nationalrat und Parlamentarische Bürgerinitiative')
    for (const row of ['petition', 'buergerinitiative']) {
      expect(datenlageSheetFiguresAt(DATENLAGE_ANLIEGEN_SHEET, row, 'erledigung')).toEqual([joint])
      expect(datenlageSheetRowFiguresAt(DATENLAGE_ANLIEGEN_SHEET, row, 'erledigung')).toEqual([])
    }
  })

  it('stands the 42 Bundesrat petitions at their „Verlauf", the EU\'s three at „Vorhaben" (two samples) and „Umsetzungsfrist"', () => {
    expect(datenlageSheetRowFiguresAt(DATENLAGE_ANLIEGEN_SHEET, 'petition-bundesrat', 'verlauf').map((f) => f.population)).toEqual(['42 Petitionen an den Bundesrat, die letzte vom April 2024'])
    expect(datenlageSheetRowFiguresAt(DATENLAGE_EU_SHEET, 'eu', 'vorhaben').map((f) => f.population)).toEqual(['36 Vorschläge der Kommission ab 2017, eine Stichprobe', '15 Vorschläge der Kommission aus der Zeit vor 2017, eine Stichprobe'])
    expect(datenlageSheetRowFiguresAt(DATENLAGE_EU_SHEET, 'eu', 'umsetzungsfrist').map((f) => f.population)).toEqual(['168 Richtlinien mit Umsetzungsdatum'])
    expect(DATENLAGE_ANLIEGEN_SHEET.figures).toHaveLength(2)
    expect(DATENLAGE_EU_SHEET.figures).toHaveLength(3)
  })
})

describe('the links at the end of an opened row', () => {
  it('leads a Bund kind to its list on /anliegen, by the href /wege gives its row', () => {
    for (const kind of ['petition', 'buergerinitiative', 'volksbegehren', 'petition-bundesrat']) {
      const wege = findById(WEG_MATRICES, `anliegen-${kind}`)[0]!
      expect(datenlageAnliegenLinks(kind).map((l) => l.href), kind).toEqual([wege.href])
    }
    expect(datenlageAnliegenLinks('petition')[0]!.label).toBe('Petitionen')
  })

  it('leads the European Citizens\' Initiative to the EU\'s Anliegen page, named by its list\'s heading', () => {
    expect(datenlageAnliegenLinks('eci')).toEqual([DATENLAGE_ECI_LINK])
    expect(DATENLAGE_ECI_LINK.href).toBe(EU_BUERGERINITIATIVEN_HREF)
    expect(DATENLAGE_ECI_LINK.label).toBe(EU_ECI_LIST_DE.heading)
  })

  it('gives the Länder and the EP petition no link, and the EU row its page and its section of /quellen', () => {
    for (const key of ['ep-petition', ...LAND_CODES.filter((l) => l !== 'w')]) expect(datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET).find((r) => r.key === key)!.links, key).toEqual([])
    expect(DATENLAGE_EU_SHEET.groups[0]!.rows[0]!.links.map((l) => l.href)).toEqual([EU_COUNTRY_PATH, '/quellen#eu'])
  })
})

describe('the two tables folded into the first (04.12.2026)', () => {
  it('leaves the page three tables in a row: no section between them', () => {
    expect(page).not.toMatch(/DatenlageTable|countTables|datenlageErschlossen|datenlageVerschwindet/)
    expect(page.match(/<DatenlageMatrix/g)).toHaveLength(3)
  })

  it('says in the opened steps „Archiv" and „Frist" whether the monitor keeps what disappears, and in no other', () => {
    const kept = Object.fromEntries(DATENLAGE_STEPS.filter((s) => s.keptByMonitor).map((s) => [s.key, s.keptByMonitor]))
    expect(kept).toEqual({
      // 05.12.2026: „Archiv" links where the rest of what the copy leaves out stands.
      archive: {
        before: 'Was in Niederösterreich, Tirol, Vorarlberg und Wien wieder verschwindet, zeigt der Monitor danach nicht mehr. Seit 02.11.2026 legt sein Server täglich eine Kopie der Listen der Länder ab, samt Dokumenten, die diese Listen nennen. Die Listen Niederösterreichs und der Tiroler Gesetzesentwürfe nennen keine, und Vorarlbergs Dokumente nimmt die Kopie nicht auf, weil die Seite des Landes sie vom Abruf durch Programme ausschließt. Was die Kopie sonst auslässt, steht in der ',
        link: { label: 'Datenschutzerklärung', href: '/datenschutz#hosting' },
        // 15.12.2026: the sentence on Tirol's draft pages went with the reading of the Landtagsevidenz.
        after: '. Die Seiten des Monitors lesen daraus nicht.',
      },
      frist: 'Das Ende der Frist, das Salzburg nach dem Abschluss der Begutachtung nicht mehr nennt, zeigt der Monitor dann auch nicht mehr. Für Entwürfe, deren Begutachtung am 02.11.2026 oder später lief, steht es in der täglichen Kopie der Listen auf seinem Server; die Seiten des Monitors lesen daraus nicht.',
    })
    expect(DATENLAGE_DRAFT_SHEET.steps.find((s) => s.key === 'archive')!.keptByMonitor).toBe(kept.archive)
    expect(kept.archive).toMatchObject({ link: DATENSCHUTZ_HOSTING_LINK })
  })

  it('names in each such sentence only Länder whose cell at that step is not „veröffentlicht" read whole', () => {
    for (const step of DATENLAGE_STEPS.filter((s) => s.keptByMonitor)) {
      const { before, link, after } = datenlageTextParts(step.keptByMonitor!)
      const words = `${before}${link?.label ?? ''}${after}`
      const named = DATENLAGE_SOURCES.filter((s) => s.key !== 'bund' && words.includes(s.name))
      expect(named.length, step.key).toBeGreaterThan(0)
      for (const source of named) expect(datenlageCellMark(source.cells[step.key]), `${step.key} · ${source.name}`).not.toBe('published')
    }
  })

  it('stands the Bund\'s join under its row\'s summary, and in no opened step', () => {
    const bund = DATENLAGE_DRAFT_SHEET.groups.flatMap((g) => g.rows).find((r) => r.key === 'bund')!
    expect(bund.figures).toEqual(DATENLAGE_ROW_FIGURES.bund)
    for (const step of DATENLAGE_DRAFT_SHEET.steps) {
      for (const f of datenlageSheetFiguresAt(DATENLAGE_DRAFT_SHEET, 'bund', step.key)) expect(f.text, step.key).not.toContain('Datensatz im RIS')
    }
    for (const row of datenlageSheetRows(DATENLAGE_DRAFT_SHEET)) if (row.key !== 'bund') expect(row.figures, row.key).toBeUndefined()
  })

  it('changes the cells as decided: Tirol\'s Kundmachung and Kärnten\'s Frist; Oberösterreich\'s Kundmachung keeps its words', () => {
    const cellOf = (key: string, step: 'kundmachung' | 'frist') => DATENLAGE_SOURCES.find((s) => s.key === key)!.cells[step]
    // 15.12.2026: the Landtag's naming is shut to programs; what stays is the monitor's title search, its hatch.
    expect(cellOf('t', 'kundmachung')).toEqual({ source: 'none', derived: true, text: 'für Gesetze nennt es nur die Landtagsevidenz, die der Landtag Programme nicht lesen lässt, für Verordnungen niemand; der Monitor sucht es über den Titel' })
    expect(cellOf('ooe', 'kundmachung')).toEqual({ source: 'partial', monitor: 'all', text: 'für Gesetze vom Landtag genannt, für Verordnungen nicht' })
    // 14.12.2026: the archive of 2021 names the end of the Frist; since 24.12.2026 none of it is read.
    expect(cellOf('ktn', 'frist')).toEqual({ source: 'closed', text: 'bei Gesetzesentwürfen nur, solange die Begutachtung läuft, und im Archiv von 2021; bei Verordnungen teils nur „vier Wochen ab Zustellung“' })
  })
})

describe('a row\'s gap sentence (the Steiermark, 04.12.2026)', () => {
  it('went from the drafts\' row when the monitor read the Steiermark again (07.12.2026)', () => {
    expect(datenlageSheetRows(DATENLAGE_DRAFT_SHEET).find((r) => r.key === 'stmk')!.gap).toBeUndefined()
    expect(DATENLAGE_SOURCES.find((s) => s.key === 'stmk')!.gap).toBeUndefined()
  })

  it('stands on no other row of any sheet', () => {
    expect(Object.keys(DATENLAGE_ROW_GAPS)).toEqual([])
    for (const sheet of DATENLAGE_SHEETS) {
      for (const row of datenlageSheetRows(sheet)) if (row.key !== 'stmk') expect(row.gap, `${sheet.id} · ${row.key}`).toBeUndefined()
    }
  })

  it('renders in the opened row with GapNote, between the summary and the row\'s counts', () => {
    const summary = rowPanel.indexOf('<p>{{ source.summary }}</p>')
    const gap = rowPanel.indexOf('<GapNote v-if="source.gap" :text="source.gap"')
    const figures = rowPanel.indexOf('<DatenlageFigureNote v-if="source.figures"')
    expect(summary).toBeGreaterThan(-1)
    expect(gap).toBeGreaterThan(summary)
    expect(figures).toBeGreaterThan(gap)
    expect(rowPanel.indexOf('<div v-for="phase in phases"', summary)).toBeGreaterThan(gap)
  })
})

describe('the matrix\'s marks and focus (04.12.2026)', () => {
  const mark = readFileSync(new URL('../app/components/data/DatenlageMark.vue', import.meta.url), 'utf8')
  const theme = readFileSync(new URL('../app/assets/css/theme.css', import.meta.url), 'utf8')

  it('lays the opened step\'s ground on its head alone, and a row\'s hover over its whole line (WCAG 1.4.11)', () => {
    // On the sheet's white the grey of a partial mark has 3.61:1, 3.26:1 under a row's hover, 2.76:1 under a band with the hover on top.
    expect(matrix).toContain("openStep === step.id ? BAND_HEAD : 'bg-surface'")
    expect(matrix).not.toMatch(/openStep === step\.id && BAND\b/)
    expect(matrix).toContain("'relative hover:bg-hover @[44rem]:static @[44rem]:table-row'")
    expect(matrix).not.toMatch(/scope="row"\n\s+:class="\[si > 0 && 'border-t border-hairline', '[^']*hover:bg-hover/)
  })

  it('draws the band and the mid grey from theme tokens, not arbitrary values', () => {
    // The three inputs of the grey's 3:1: at 9 % ink the hover ground alone takes it below.
    expect(theme).toContain('--color-hover: color-mix(in srgb, var(--color-ink) 5%, transparent);')
    expect(theme).toContain('--color-selected-on-surface: color-mix(in srgb, var(--color-ink) 8%, var(--color-surface));')
    expect(theme).toContain('--color-fill-mid: #88877f;')
    expect(matrix).toContain("const BAND_HEAD = 'bg-selected-on-surface'")
    expect(matrix).not.toContain('color-mix(')
    expect(mark).toContain("grey: 'fill-fill-mid'")
    expect(mark).not.toContain('#88877f]')
  })

  it('keeps a focused link clear of the sticky head, and makes no landmark of a fold\'s or a phase\'s group', () => {
    // The row's link and every link or fold of an opened panel scroll by the head's measured height.
    expect(matrix).toMatch(/:class="\[DATENLAGE_ROW_SCROLL, 'flex min-h-target w-full/)
    expect(matrix.match(/:class="\[DATENLAGE_FOCUS_SCROLL, /g)).toHaveLength(2)
    expect(matrix).not.toMatch(/<section\b/)
  })
})
