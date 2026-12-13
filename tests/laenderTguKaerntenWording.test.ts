import { describe, expect, it } from 'vitest'
import { bodyText } from '../server/utils/lawtext/konsTree'
import { composeWording, standingTree, type WordingLine } from '../server/utils/laender/landTguKaerntenWording'

/**
 * Kärnten's left column as the reader hands it on (13.12.2026): one line per
 * visual line, `x0` its start. Margin 85; an Absatz starts 20 in, a Ziffer
 * about 24 in with its lines back at the margin or hanging 34 in, a Litera
 * nested deeper.
 */
const M = 85
const line = (indent: number, text: string): WordingLine => ({ text, x0: M + indent })
const absatzAt = (l: WordingLine) => /^\(\d+[a-z]*\)\s/.test(l.text) && l.x0 - M >= 10 && l.x0 - M <= 32
const tree = (body: WordingLine[]) => standingTree('5', 'Begriffe', body, absatzAt, M)
const compose = (body: WordingLine[], heads: (string | [string, string[]])[]) =>
  composeWording('5', ['Begriffe'], body, heads.map((h) => (typeof h === 'string' ? { head: h, payload: [] } : { head: h[0], payload: h[1].map((t) => line(20, t)) })), absatzAt, M)

/** § 5 with two Absätze, the second a list with a hanging indent and a Schlussteil. */
const HANGING = [
  line(20, '(1) Dieses Gesetz gilt für Betriebe im Land und für'),
  line(0, 'deren Anlagen.'),
  line(20, '(2) Ausgenommen sind:'),
  line(24, '1. Betriebe des Bundes, die am'),
  line(34, '2. Juli 2020 bestanden haben;'),
  line(24, '2. Betriebe der Gemeinden;'),
  line(24, '3. Betriebe der Kirchen.'),
  line(0, 'Die Ausnahmen gelten nicht für Anlagen.'),
]

describe('standingTree', () => {
  it('reads Absätze, a list by its numbering and a Schlussteil behind a hanging list, and keeps a wrapped date as text', () => {
    const t = tree(HANGING)!
    expect(t.children.map((c) => c.marker)).toEqual(['(1)', '(2)'])
    const abs2 = t.children[1]!
    expect(abs2.children.map((c) => [c.level, c.id])).toEqual([['z', '1'], ['z', '2'], ['z', '3'], ['schluss', 'schluss']])
    expect(abs2.children[0]!.text).toBe('Betriebe des Bundes, die am 2. Juli 2020 bestanden haben;')
    expect(bodyText(t).split('\n')).toEqual([
      '(1) Dieses Gesetz gilt für Betriebe im Land und für deren Anlagen.',
      '(2) Ausgenommen sind:',
      '1. Betriebe des Bundes, die am 2. Juli 2020 bestanden haben;',
      '2. Betriebe der Gemeinden;',
      '3. Betriebe der Kirchen.',
      'Die Ausnahmen gelten nicht für Anlagen.',
    ])
  })

  it('opens a list without a colon where it is set in, and nests Ziffern inside a Litera as printed (K-GBG § 4, K-TAG § 5)', () => {
    const t = tree([
      line(20, '(1) Erfordernisse sind'),
      line(24, 'a) für Bedienstete jedoch:'),
      line(35, '1. die Staatsbürgerschaft,'),
      line(35, '2. die Eignung,'),
      line(24, 'b) für Lehrlinge die Eignung.'),
    ])!
    const abs = t.children[0]!
    expect(abs.children.map((c) => [c.level, c.id, c.children.map((z) => z.id).join(' ')])).toEqual([['lit', 'a', '1 2'], ['lit', 'b', '']])
  })

  it('takes „(6)" off the Absatz indent for the next Absatz after a sentence\'s end (2193/2019, § 27 K-BSFG)', () => {
    const t = tree([line(20, '(5) Der fünfte Absatz.'), line(2, '(6) Der sechste, eingerückt wie Text.')])!
    expect(t.children.map((c) => c.id)).toEqual(['5', '6'])
  })

  it('reads no tree where an Absatz runs on into the line before („sind.(4) Die", 1003/2021, § 77 K-GBWO)', () => {
    expect(tree([line(20, '(3) Anzuschließen sind die Wahlkarten.(4) Die'), line(0, 'Niederschrift ist zu unterfertigen.')])).toBeNull()
  })

  it('marks the last Ziffer of a list without a hanging indent unsure, whatever a Litera inside it sets', () => {
    // The Literae of Z 1 hang; the Ziffern come back to the margin, so „Bezeichnung tragen." may be Z 2's or the Schlussteil.
    const body = [
      line(20, '(1) Ausgenommen sind:'),
      line(24, '1. Betriebe, und zwar'),
      line(34, 'a) des Bundes, die vor dem'),
      line(40, 'Jahr bestanden;'),
      line(34, 'b) der Länder;'),
      line(24, '2. Betriebe der Kirchen, die eine sehr lange'),
      line(0, 'Bezeichnung tragen.'),
    ]
    expect(compose(body, [['§ 5 Abs. 1 Z 2 lautet:', ['„2. Betriebe der Orden.“']]])).toEqual({ refused: 'Ende der Aufzählung nicht abgrenzbar' })
  })

  it('reads no tree where a marker after a clause\'s end is no unit of the list', () => {
    expect(tree([line(20, '(1) Ausgenommen sind:'), line(24, '1. Betriebe des Bundes;'), line(24, '3. Betriebe der Kirchen.')])).toBeNull()
  })
})

describe('composeWording', () => {
  it('carries out a word replaced, a Ziffer replaced and a sentence added, with the engine', () => {
    const r = compose(HANGING, [
      'In § 5 Abs. 1 wird das Wort „Betriebe“ durch das Wort „Unternehmen“ ersetzt.',
      ['§ 5 Abs. 2 Z 2 lautet:', ['„2. Betriebe der Gemeindeverbände;“']],
      ['Dem § 5 Abs. 1 wird folgender Satz angefügt:', ['„Es gilt auch für Vereine.“']],
    ])
    expect(r).toEqual({
      neu: [
        'Begriffe',
        '(1) Dieses Gesetz gilt für Unternehmen im Land und für deren Anlagen. Es gilt auch für Vereine.',
        '(2) Ausgenommen sind:',
        '1. Betriebe des Bundes, die am 2. Juli 2020 bestanden haben;',
        '2. Betriebe der Gemeindeverbände;',
        '3. Betriebe der Kirchen.',
        'Die Ausnahmen gelten nicht für Anlagen.',
      ],
      body: [
        '(1) Dieses Gesetz gilt für Unternehmen im Land und für deren Anlagen. Es gilt auch für Vereine.',
        '(2) Ausgenommen sind:',
        '1. Betriebe des Bundes, die am 2. Juli 2020 bestanden haben;',
        '2. Betriebe der Gemeindeverbände;',
        '3. Betriebe der Kirchen.',
        'Die Ausnahmen gelten nicht für Anlagen.',
      ],
    })
  })

  it('refuses a phrase that is not there, or stands twice where the instruction points', () => {
    expect(compose(HANGING, ['In § 5 Abs. 1 wird das Wort „Vereine“ durch das Wort „Verbände“ ersetzt.'])).toHaveProperty('refused')
    expect(compose(HANGING, ['In § 5 wird das Wort „Anlagen“ durch das Wort „Werke“ ersetzt.'])).toHaveProperty('refused')
  })

  it('refuses a line the grammar reads only in part: a clause with no verb of its own lost', () => {
    // „der Punkt gesetzt" is no clause the grammar reads: two operations for three verbs.
    expect(compose(HANGING, ['In § 5 Abs. 1 entfällt das Wort „Land“; das Wort „Anlagen“ wird durch „Werke“ ersetzt und der Punkt gesetzt.'])).toEqual({ refused: expect.stringMatching(/^Anweisung nur zum Teil gelesen/) })
  })

  it('refuses the lines the guards were written for, now in the grammar itself: a comma set beside an insertion (38532/2024, § 89), a numbered Litera (1248/2020, § 18)', () => {
    const body = [line(20, '(1) Es ist am Hegeringschießen (Abs. 2) teilzunehmen.')]
    const clause = compose(body, ['In § 5 Abs. 1 wird nach dem Wort „teilzunehmen“ ein Beistrich gesetzt und vor dem Punkt die Wortfolge „oder sich zu entschuldigen“ eingefügt.'])
    expect(clause).toEqual({ refused: expect.stringMatching(/^Anweisung nicht gelesen/) })
    // Read as named, the Litera 7 the standing § lacks is refused by the engine, not replaced as the whole Absatz.
    const place = compose(HANGING, [['§ 5 Abs. 2 lit. 7 lautet:', ['„7. Betriebe der Länder;“']]])
    expect(place).toEqual({ refused: expect.stringMatching(/^Anweisung nicht ausführbar: Nicht im geltenden Text/) })
  })

  it('reads a range of sentences as the run it names (1739/2019, § 28 Klagenfurter Stadtrecht)', () => {
    const body = [line(20, '(1) Erster Satz. Zweiter Satz. Dritter Satz. Vierter Satz. Fünfter Satz.')]
    expect(compose(body, ['§ 5 Abs. 1 dritter bis fünfter Satz entfallen.'])).toEqual({ neu: ['Begriffe', '(1) Erster Satz. Zweiter Satz.'], body: ['(1) Erster Satz. Zweiter Satz.'] })
  })

  it('replaces a range of sentences „durch folgende Sätze" as a whole (1739/2019, §§ 28 and 45 K-AGO)', () => {
    const body = [line(20, '(1) Erster Satz. Zweiter Satz. Dritter Satz. Vierter Satz. Fünfter Satz.')]
    // Read as „vierter Satz", the second and third stood beside the new ones.
    const replaced = '(1) Erster Satz. Neuer Satz. Noch ein neuer Satz. Fünfter Satz.'
    expect(compose(body, [['§ 5 Abs. 1 zweiter bis vierter Satz wird durch folgende Sätze ersetzt:', ['Neuer Satz. Noch ein neuer Satz.']]])).toEqual({ neu: ['Begriffe', replaced], body: [replaced] })
    // „durch folgende Abs. 2 bis 4" names the new units, not the place: a run of Absätze still passes.
    const three = [line(20, '(1) Eins.'), line(20, '(2) Zwei.')]
    expect(compose(three, [['§ 5 Abs. 2 wird durch folgende Abs. 2 bis 4 ersetzt:', ['(2) Zwei neu.', '(3) Drei neu.', '(4) Vier neu.']]])).toHaveProperty('neu')
  })

  it('refuses a punctuation mark the line names and no operation acts on (11834/2023, § 37 K-BO 1996)', () => {
    const body = [line(20, '(1) Soweit dies der Raumordnung, der Erhaltung des Landschaftsbildes oder des Ortsbildes dient.')]
    expect(compose(body, ['In § 5 Abs. 1 entfallen nach dem Wort „Raumordnung“ der Beistrich und die Wortfolge „der Erhaltung des Landschaftsbildes“.'])).toEqual({ refused: expect.stringMatching(/^Satzzeichen der Anweisung nicht gelesen/) })
    // The Wortfolge's own comma is not the Beistrich the line names before it: „vom Wild, an Grund" stood (38532/2024, § 74 K-JG).
    expect(compose([line(20, '(1) Schaden vom Wild, ausgenommen ganzjährig geschonte Wildarten, an Grund und Boden.')], ['In § 5 Abs. 1 entfallen nach dem Wort „Wild“ der Beistrich und die Wortfolge „ausgenommen ganzjährig geschonte Wildarten,“.'])).toEqual({ refused: expect.stringMatching(/^Satzzeichen der Anweisung nicht gelesen/) })
    // A mark the operation does hold passes, named or quoted.
    expect(compose([line(20, '(1) Es gilt dies; und das.')], ['In § 5 Abs. 1 wird der Strichpunkt durch einen Punkt ersetzt.'])).toHaveProperty('neu')
    expect(compose([line(20, '(1) Es gilt dies; und das.')], ['In § 5 Abs. 1 wird das Satzzeichen „;“ durch das Satzzeichen „.“ ersetzt.'])).toHaveProperty('neu')
    // The mark named with the quotation that holds it (1530/2021, §§ 6 and 64 K-StrG 2017).
    expect(compose([line(20, '(1) Landesstraße, Bezirksstraße und Gemeindestraße.')], ['Im § 5 Abs. 1 entfallen das Satzzeichen und das Wort „, Bezirksstraße“.'])).toHaveProperty('neu')
  })

  it('refuses where the engine reads a whole Absatz otherwise than the reader\'s own head did', () => {
    const ins = (labels: string[]) => [{ head: '§ 5 Abs. 2 lautet:', payload: [line(20, '„(2) Ausgenommen sind keine.“')], absatz: { kind: 'replace' as const, labels } }]
    expect(composeWording('5', ['Begriffe'], HANGING, ins(['2']), absatzAt, M)).toHaveProperty('neu')
    expect(composeWording('5', ['Begriffe'], HANGING, ins(['3']), absatzAt, M)).toEqual({ refused: expect.stringMatching(/^Absatz der Anweisung anders gelesen/) })
  })

  it('refuses new text that carries an instruction of its own (241/2022, § 24b)', () => {
    const r = compose(HANGING, [['Im § 5 Abs. 1 werden a) nach dem ersten Satz folgender Satz eingefügt:', ['„Er gilt immer.“', 'b) und nach dem letzten Satz folgender Satz angefügt:', '„Er gilt nie.“']]])
    expect(r).toEqual({ refused: 'Anweisung im neuen Text' })
  })

  it('refuses to replace the last unit of a list whose lines come back to the margin, where the Schlussteil cannot be told (18119/2023, § 25)', () => {
    const block = [
      line(20, '(1) Ausgenommen sind:'),
      line(24, '1. Betriebe des Bundes, die vor dem Jahr'),
      line(0, '2020 bestanden haben;'),
      line(24, '2. Betriebe der Kirchen, die gemeinnützig'),
      line(0, 'sind. Die Ausnahmen gelten nicht für Anlagen.'),
    ]
    expect(compose(block, [['§ 5 Abs. 1 Z 2 lautet:', ['„2. Betriebe der Orden.“']]])).toEqual({ refused: 'Ende der Aufzählung nicht abgrenzbar' })
    // The unit before it is no list's end: replaced as asked.
    expect(compose(block, [['§ 5 Abs. 1 Z 1 lautet:', ['„1. Betriebe des Landes;“']]])).toHaveProperty('neu')
  })

  it('keeps the dash the draft prints in the new text: „–" stays „–", a hyphen a hyphen (13.12.2026)', () => {
    const body = [line(20, '(1) Nach dem Allgemeinen Verwaltungsverfahrensgesetz 1991 – AVG gilt das.'), line(20, '(2) Zwei.')]
    // A Wortfolge put in: the engine's text normalisation made „– AVG" „- AVG" (`normalizeText`).
    expect(compose(body, ['In § 5 Abs. 2 wird das Wort „Zwei“ durch die Wortfolge „Zwei – AVG und K-AGO“ ersetzt.'])).toMatchObject({ body: [body[0]!.text, '(2) Zwei – AVG und K-AGO.'] })
    expect(compose(body, ['In § 5 Abs. 2 wird nach dem Wort „Zwei“ die Wortfolge „– AVG“ eingefügt.'])).toMatchObject({ body: [body[0]!.text, '(2) Zwei – AVG.'] })
    // A new Absatz.
    expect(compose(body, [['§ 5 Abs. 2 lautet:', ['(2) Gesetz – AVG und Z 1 – 3.']]])).toMatchObject({ body: [body[0]!.text, '(2) Gesetz – AVG und Z 1 – 3.'] })
    // A phrase looked for still finds its dash whichever the § prints, and what stays keeps its own.
    expect(compose(body, ['In § 5 Abs. 1 wird die Wortfolge „1991 - AVG“ durch die Wortfolge „1991 – AVG, BGBl. Nr. 51/1991,“ ersetzt.'])).toMatchObject({ body: ['(1) Nach dem Allgemeinen Verwaltungsverfahrensgesetz 1991 – AVG, BGBl. Nr. 51/1991, gilt das.', '(2) Zwei.'] })
  })

  it('takes a new heading without the § designation printed over it (1248/2020, § 18)', () => {
    const r = compose(HANGING, [['Die Überschrift des § 5 lautet:', ['§ 5', 'Geltungsbereich']]])
    expect(r).toHaveProperty('neu')
    expect((r as { neu: string[] }).neu[0]).toBe('Geltungsbereich')
  })

  it('leaves a whole § anew, and an Artikel, to the reader', () => {
    expect(compose(HANGING, [['§ 5 lautet:', ['§ 5', 'Begriffe', '(1) Neu.']]])).toHaveProperty('refused')
    expect(composeWording('Art. 5', [], HANGING, [{ head: 'In Art. 5 Abs. 1 wird das Wort „Betriebe“ durch das Wort „Unternehmen“ ersetzt.', payload: [] }], absatzAt, M)).toEqual({ refused: 'kein Paragraph' })
  })
})
