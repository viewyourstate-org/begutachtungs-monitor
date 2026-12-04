/**
 * The sheets of `/datenlage` (04.12.2026): the drafts' matrix, „Gesetzgebung
 * der EU" and „Anliegen", drawn by one component from
 * `shared/utils/datenlageSheet.ts`. The guard over every cell's text is
 * `tests/datenlage.test.ts` („one text per cell, on every sheet"); this
 * file holds the sheets' shape, the brief's rulings on single cells, the
 * page's anchors, the figures' places and the rows' links.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DATENLAGE_OVERVIEW_FORMER_IDS, DATENLAGE_ROW_FIGURES, DATENLAGE_SOURCES, DATENLAGE_STATE_META, DATENLAGE_STEPS, type DatenlageState } from '../shared/utils/datenlage'
import { DATENLAGE_ANLIEGEN_CELLS, DATENLAGE_ANLIEGEN_DE, DATENLAGE_ANLIEGEN_SHEET } from '../shared/utils/datenlageAnliegen'
import { DATENLAGE_EU_CELLS, DATENLAGE_EU_DE, DATENLAGE_EU_SHEET, DATENLAGE_EU_SUMMARY } from '../shared/utils/datenlageEu'
import { DATENLAGE_ECI_LINK, datenlageAnliegenLinks } from '../shared/utils/datenlageLinks'
import {
  DATENLAGE_DRAFT_SHEET,
  DATENLAGE_SHEETS,
  DATENLAGE_ANLIEGEN_CHECKED_ON,
  DATENLAGE_SHEETS_CHECKED_ON,
  datenlageSheetAnchors,
  datenlageSheetByState,
  datenlageSheetFiguresAt,
  datenlageSheetJointFiguresAt,
  datenlageSheetMarks,
  datenlageSheetRowFiguresAt,
  datenlageSheetRows,
  datenlageSheetStateGroups,
  datenlageSheetsOpenFromQuery,
} from '../shared/utils/datenlageSheet'
import { EU_MEMBER_STATE_NAME_DE } from '../shared/utils/eu'
import { LAND_CODES, LAND_NAME } from '../shared/utils/laender'
import { LEVELS } from '../shared/utils/levels'
import { EU_ECI_LIST_DE } from '../app/utils/euEciList'
import { EU_BUERGERINITIATIVEN_HREF, WEG_MATRICES } from '../app/utils/wege'

const page = readFileSync(new URL('../app/pages/datenlage.vue', import.meta.url), 'utf8')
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

describe('the sheets of the page', () => {
  it('draws three, in the page\'s order, each row with a cell for every step in a phase', () => {
    expect(DATENLAGE_SHEETS).toEqual([DATENLAGE_DRAFT_SHEET, DATENLAGE_EU_SHEET, DATENLAGE_ANLIEGEN_SHEET])
    for (const sheet of DATENLAGE_SHEETS) {
      const keys = sheet.steps.map((s) => s.key)
      expect(sheet.phases.flatMap((p) => p.steps), sheet.id).toEqual(keys)
      for (const row of datenlageSheetRows(sheet)) expect(Object.keys(row.cells).sort(), `${sheet.id}/${row.key}`).toEqual([...keys].sort())
    }
  })

  it('gives „Gesetzgebung der EU" one row under the bar „EU", eight steps in three phases, the last „Gemeldet"', () => {
    expect(DATENLAGE_EU_SHEET.groups.map((g) => [g.label, g.rows.map((r) => r.rowName)])).toEqual([['EU', ['Kommission und EUR-Lex']]])
    expect(DATENLAGE_EU_SHEET.phases.map((p) => [p.label, p.steps.length])).toEqual([['Bei der Kommission', 3], ['Der Beschluss', 3], ['Die Umsetzung', 2]])
    expect(DATENLAGE_EU_SHEET.steps.map((s) => s.label)).toEqual(['Vorhaben', 'Rückmeldungen', 'Vorschlag', 'Verfahren', 'Texte', 'Amtsblatt', 'Umsetzungsfrist', 'Gemeldet'])
    expect(DATENLAGE_EU_SHEET.steps.at(-1)!.question).toContain(EU_MEMBER_STATE_NAME_DE)
    expect(DATENLAGE_EU_SHEET.steps.map((s) => s.label)).not.toContain('Umsetzung')
  })

  it('gives „Anliegen" the bars EU, Bund and Länder twice, fifteen rows named as /wege names them, seven steps in three phases', () => {
    expect(DATENLAGE_ANLIEGEN_SHEET.groups.map((g) => g.label)).toEqual(['EU', 'Bund', 'Länder', 'Länder'])
    expect(DATENLAGE_ANLIEGEN_SHEET.groups.map((g) => g.rows.map((r) => r.key))).toEqual([
      ['eci', 'ep-petition'], ['petition', 'buergerinitiative', 'volksbegehren', 'petition-bundesrat'], LAND_CODES.filter((l) => l !== 'w'), ['w'],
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
    for (const land of LAND_CODES) expect(datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET).find((r) => r.key === land)!.name).toBe(LAND_NAME[land])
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
  it('puts the overview\'s line under „Gesetzgebung der EU" and „Anliegen", with the day their cells were held against code and memos', () => {
    expect(DATENLAGE_SHEETS_CHECKED_ON).toBe('2026-12-03')
    // „Anliegen" carries the day Wien's and Salzburg's rows were held against the law: never older than its words.
    expect(DATENLAGE_ANLIEGEN_CHECKED_ON).toBe('2026-12-04')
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

  it('answer the old anchors: `#eu` lands on „Gesetzgebung der EU", `#anliegen` on the Anliegen', () => {
    expect(DATENLAGE_EU_DE.id).toBe('eu-gesetzgebung')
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
  it('lists only the marks a sheet draws: „nicht im Monitor" on the Anliegen, never on the drafts\'', () => {
    // „liest der Monitor teilweise" has its own mark since 04.12.2026.
    expect(datenlageSheetMarks(DATENLAGE_DRAFT_SHEET).map((m) => m.key)).toEqual(['published', 'partial', 'inferred', 'notPublished', 'partlyRead', 'notRead', 'notSurveyed'])
    expect(datenlageSheetMarks(DATENLAGE_EU_SHEET).map((m) => m.key)).toEqual(['published', 'partial', 'partlyRead', 'notRead'])
    expect(datenlageSheetMarks(DATENLAGE_ANLIEGEN_SHEET).map((m) => m.key)).toEqual(['published', 'partial', 'notPublished', 'partlyRead', 'notRead', 'outOfScope', 'notSurveyed'])
  })

  it('gives no cell of a Land\'s row in the Anliegen a state that says the monitor reads it: it reads no Land\'s petitions (04.12.2026)', () => {
    const reads: readonly DatenlageState[] = ['published', 'partial', 'inferred', 'partlyRead']
    expect(reads.map((s) => DATENLAGE_STATE_META[s].label)).toEqual(['veröffentlicht', 'teilweise veröffentlicht', 'nicht genannt, vom Monitor erschlossen', 'liest der Monitor teilweise'])
    // The rows of both bars „Länder": the Landtag's and Wien's Gemeinderat.
    const lands = DATENLAGE_ANLIEGEN_SHEET.groups.filter((g) => g.label === 'Länder').flatMap((g) => g.rows)
    expect(lands.map((r) => r.key).sort()).toEqual([...LAND_CODES].sort())
    for (const row of lands) for (const [step, c] of Object.entries(row.cells)) expect(reads, `${row.key}/${step}`).not.toContain(c.state)
    expect(DATENLAGE_ANLIEGEN_DE.note).toMatch(/der Monitor liest die Petitionen keines Landes\.$/)
  })

  it('says in the two bars „Länder" what their rows are, and in their notes what is not surveyed; no other bar gets either (04.12.2026)', () => {
    const lands = DATENLAGE_ANLIEGEN_SHEET.groups.filter((g) => g.label === 'Länder')
    expect(lands.map((g) => [g.of, g.note])).toEqual([
      ['Petition an den Landtag', 'Das Wiener Landesrecht regelt keine Petition an den Landtag. Volksbegehren, Bürgerinitiativen und andere Instrumente der Länder sind hier nicht erhoben.'],
      ['Petition an den Gemeinderat', 'Petitionen an Gemeinden in den anderen Ländern sind hier nicht erhoben.'],
    ])
    for (const sheet of DATENLAGE_SHEETS) {
      for (const g of sheet.groups) if (!lands.includes(g)) expect([g.of, g.note], `${sheet.id}/${g.key}`).toEqual([undefined, undefined])
    }
    expect(DATENLAGE_ANLIEGEN_DE.note).toBe('Die Angaben zu den Ländern stammen aus einer Durchsicht ihrer Quellen am 15.11.2026, für Salzburg und Wien ergänzt am 04.12.2026; der Monitor liest die Petitionen keines Landes.')
  })

  it('stands Wien under the bar of the Gemeinderat and under no other, named „Wien" on its row; no row has a bracket (04.12.2026)', () => {
    const holding = DATENLAGE_ANLIEGEN_SHEET.groups.filter((g) => g.rows.some((r) => r.key === 'w'))
    expect(holding.map((g) => g.of)).toEqual(['Petition an den Gemeinderat'])
    const wien = holding[0]!.rows[0]!
    expect([wien.rowName, wien.name, wien.id]).toEqual(['Wien', 'Wien', 'anliegen-wien'])
    expect(wien.summary).toBe('Die Wiener Petition richtet sich an den Gemeinderat und betrifft die Verwaltung der Gemeinde; der Monitor folgt ihr nicht. Eine Petition an den Landtag regelt das Wiener Landesrecht nicht.')
    for (const row of datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET)) expect(row.rowName, row.key).toBe(row.name)
  })

  it('explains only the states a sheet uses', () => {
    const used = (s: typeof DATENLAGE_EU_SHEET) => datenlageSheetStateGroups(s).flatMap((g) => g.states)
    expect(used(DATENLAGE_DRAFT_SHEET)).toHaveLength(7)
    expect(used(DATENLAGE_EU_SHEET)).toEqual(['published', 'partial', 'partlyRead', 'notRead'])
    expect(used(DATENLAGE_ANLIEGEN_SHEET)).toEqual(['published', 'partial', 'notPublished', 'partlyRead', 'notRead', 'outOfScope', 'notSurveyed'])
  })

  it('groups an opened step over every row of its sheet, losing none', () => {
    for (const sheet of DATENLAGE_SHEETS) {
      for (const step of sheet.steps) {
        const keys = datenlageSheetByState(sheet, step.key).flatMap((g) => g.entries.map((e) => e.row.key))
        expect(keys.sort()).toEqual(datenlageSheetRows(sheet).map((r) => r.key).sort())
      }
    }
  })
})

describe('the cells of „Gesetzgebung der EU" (brief, 03.12.2026)', () => {
  it('reads as ruled', () => {
    const states = Object.fromEntries(Object.entries(DATENLAGE_EU_CELLS).map(([k, c]) => [k, c.state]))
    expect(states).toEqual({
      vorhaben: 'partial', rueckmeldungen: 'partlyRead', vorschlag: 'partlyRead', verfahren: 'partlyRead',
      texte: 'notRead', amtsblatt: 'published', umsetzungsfrist: 'partial', gemeldet: 'partial',
    } satisfies Record<string, DatenlageState>)
    // The old line „Der Text einer Rückmeldung" lives in the cell; no note under the table.
    expect(DATENLAGE_EU_CELLS.rueckmeldungen.text).toMatch(/den Text einer Rückmeldung/)
    expect(DATENLAGE_EU_CELLS.gemeldet.text).toMatch(/bestätigt die Kommission in diesen Daten nicht$/)
    expect(DATENLAGE_EU_SUMMARY).toContain(EU_MEMBER_STATE_NAME_DE)
  })

  it('moves the Bürgerinitiative to the Anliegen: the EU\'s sentence names none', () => {
    expect(DATENLAGE_EU_DE.intro).not.toMatch(/Bürgerinitiative/)
    expect(DATENLAGE_EU_SUMMARY).not.toMatch(/Bürgerinitiative/)
  })
})

describe('the cells of „Anliegen" (brief, 03.12.2026)', () => {
  const texts = [
    ...Object.values(DATENLAGE_ANLIEGEN_CELLS).flatMap((cells) => Object.values(cells).map((c) => c.text ?? '')),
    ...Object.values(DATENLAGE_EU_CELLS).map((c) => c.text ?? ''),
    ...[DATENLAGE_ANLIEGEN_SHEET, DATENLAGE_EU_SHEET].flatMap((s) => datenlageSheetRows(s).map((r) => r.summary)),
    DATENLAGE_ANLIEGEN_DE.intro, DATENLAGE_ANLIEGEN_DE.note, DATENLAGE_EU_DE.intro,
  ]

  it('states no licence or reuse, and promises nothing', () => {
    for (const t of texts) expect(t).not.toMatch(/weiterverwend|Weiterverwendung|Lizenz|Quellenangabe|CC BY|künftig|demnächst|geplant|bald|wird .* (?:lesen|folgen|zeigen)/i)
  })

  it('carries no gap in a `published` cell', () => {
    for (const [row, cells] of Object.entries(DATENLAGE_ANLIEGEN_CELLS)) {
      for (const [step, c] of Object.entries(cells)) if (c.state === 'published') expect(c.text ?? '', `${row}/${step}`).not.toMatch(/nicht|kein|fehlt|oft|nur /)
    }
  })

  it('rules single cells as the brief does', () => {
    expect(cell('petition', 'verlauf').state).toBe('partial')
    expect(cell('buergerinitiative', 'verlauf').state).toBe('partial')
    expect(cell('petition', 'wer')).toEqual({ state: 'partlyRead', text: 'den Klub, nicht den Namen des Mitglieds' })
    expect(cell('petition-bundesrat', 'wer')).toEqual(cell('petition', 'wer'))
    for (const row of ['petition', 'buergerinitiative']) {
      expect(cell(row, 'stellungnahmen').state).toBe('partlyRead')
      expect(cell(row, 'stellungnahmen').text).toMatch(/^wen der Ausschuss um eine gebeten hat, nur als Zahl; .*Personen/)
    }
    for (const row of ['petition', 'buergerinitiative', 'volksbegehren']) expect(cell(row, 'erledigung')).toEqual({ state: 'published' })
    expect(cell('eci', 'unterstuetzung')).toEqual({ state: 'published', text: `insgesamt und aus ${EU_MEMBER_STATE_NAME_DE}` })
    expect(cell('volksbegehren', 'unterstuetzung').state).toBe('outOfScope')
    expect(cell('volksbegehren', 'unterstuetzung').text).toMatch(/Bundesministerium für Inneres; im Nationalrat ist keine Unterstützung möglich/)
    expect(cell('volksbegehren', 'unterstuetzung').text).not.toMatch(/Schnittstelle/)
    expect(cell('volksbegehren', 'wer').state).toBe('outOfScope')
    expect(cell('ooe', 'unterstuetzung')).toEqual({ state: 'notSurveyed', text: 'eine elektronische Unterstützung gibt es nicht; ob Unterschriften gezählt werden, ist nicht geprüft' })
    expect(cell('stmk', 'liste').state).toBe('notSurveyed')
    expect(cell('ktn', 'liste').state).toBe('notPublished')
    expect(cell('ktn', 'verlauf')).toEqual({ state: 'notSurveyed' })
    expect(cell('vbg', 'verlauf')).toEqual({ state: 'notRead', text: 'die Seite einer Petition nennt den Tag des Einlangens, aber keine Zuweisung, keine Behandlung und keinen Status' })
    for (const land of LAND_CODES) expect(cell(land, 'folge'), land).toEqual({ state: 'notSurveyed' })
  })

  it('says of Salzburg what the Land\'s „Liste aller Petitionen" carries, and leaves „nicht erhoben" what only a petition\'s page could say (04.12.2026)', () => {
    // The list was read once, from a saved copy: date, title, electronic supports, status.
    expect(DATENLAGE_ANLIEGEN_CELLS.sbg).toEqual({
      liste: { state: 'notRead', text: 'eine „Liste aller Petitionen“ auf der Internetseite des Landes, mit Datum, Titel und Status' },
      wer: { state: 'notSurveyed', text: 'die Liste nennt es nicht; die Seite einer Petition ist nicht gelesen' },
      unterstuetzung: { state: 'notRead', text: 'die Liste nennt die Zahl der elektronischen Unterstützungen' },
      verlauf: { state: 'notSurveyed', text: 'die Liste nennt nur einen Status; die Seite einer Petition ist nicht gelesen' },
      stellungnahmen: { state: 'notSurveyed' },
      erledigung: { state: 'notSurveyed', text: 'die Liste nennt den Status „Offen“ oder „Erledigt“; wie die Behandlung endet, ist nicht gelesen' },
      folge: { state: 'notSurveyed' },
    })
    expect(datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET).find((r) => r.key === 'sbg')!.summary).toBe('Der Monitor folgt Petitionen an den Landtag nicht. Das Register des Landtags hat keinen Typ für sie; das Land führt sie auf seiner Internetseite in einer „Liste aller Petitionen“.')
    // No cell and no summary carries a date of the duty to publish: „seit 1. Juli 2025" was
    // the day of the paragraph's current wording, not of the duty (in force since 04.04.2015).
    for (const row of datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET)) {
      expect(`${row.summary} ${Object.values(row.cells).map((c) => c.text ?? '').join(' ')}`, row.key).not.toMatch(/1\. Juli 2025/)
    }
    // The sentence under the table names the day these two rows were added to.
    expect(DATENLAGE_ANLIEGEN_DE.note).toBe('Die Angaben zu den Ländern stammen aus einer Durchsicht ihrer Quellen am 15.11.2026, für Salzburg und Wien ergänzt am 04.12.2026; der Monitor liest die Petitionen keines Landes.')
  })

  it('counts the states of the table: Salzburg\'s list and its count of supports are „liest der Monitor noch nicht" (04.12.2026)', () => {
    const n: Partial<Record<DatenlageState, number>> = {}
    for (const row of datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET)) for (const c of Object.values(row.cells)) n[c.state] = (n[c.state] ?? 0) + 1
    expect(n).toEqual({ published: 15, partial: 4, notPublished: 5, partlyRead: 7, notRead: 8, outOfScope: 16, notSurveyed: 50 })
  })

  it('says for Wien first what the city\'s platform shows, then the one reason; for the EP petition that its portal turns programs away', () => {
    const wien = DATENLAGE_ANLIEGEN_CELLS.w!
    const out = Object.entries(wien).filter(([, c]) => c.state === 'outOfScope')
    expect(out.map(([k]) => k)).toEqual(['liste', 'wer', 'unterstuetzung', 'verlauf', 'stellungnahmen', 'erledigung'])
    // The first cell says the reason in full, the five after it in two words: six lines
    // ending in one long clause repeated the row's summary.
    const reason = 'die Wiener Petition betrifft die Verwaltung der Gemeinde, nicht die Gesetzgebung'
    for (const [k, c] of out) {
      expect(c.text, k).toMatch(new RegExp(`.+; ${k === 'liste' ? reason : 'keine Gesetzgebung'}$`))
    }
    expect(wien.folge).toEqual({ state: 'notSurveyed' })
    const ep = DATENLAGE_ANLIEGEN_CELLS['ep-petition']!
    for (const [k, c] of Object.entries(ep).filter(([, c]) => c.state === 'outOfScope')) expect(c.text, k).toMatch(/.+; das Portal weist Programme ab$/)
  })

  it('uses no state „entfällt": no cell needs one', () => {
    for (const sheet of DATENLAGE_SHEETS) for (const row of datenlageSheetRows(sheet)) for (const c of Object.values(row.cells)) expect(c.state as string).not.toBe('notApplicable')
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

  it('leads the European Citizens\' Initiative to its section of the EU page, named by its heading', () => {
    expect(datenlageAnliegenLinks('eci')).toEqual([DATENLAGE_ECI_LINK])
    expect(DATENLAGE_ECI_LINK.href).toBe(EU_BUERGERINITIATIVEN_HREF)
    expect(DATENLAGE_ECI_LINK.label).toBe(EU_ECI_LIST_DE.heading)
  })

  it('gives the Länder and the EP petition no link, and the EU row its page and its section of /quellen', () => {
    for (const key of ['ep-petition', ...LAND_CODES]) expect(datenlageSheetRows(DATENLAGE_ANLIEGEN_SHEET).find((r) => r.key === key)!.links, key).toEqual([])
    expect(DATENLAGE_EU_SHEET.groups[0]!.rows[0]!.links.map((l) => l.href)).toEqual(['/eu-recht', '/quellen#eu'])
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
      archive: 'Was in Niederösterreich, Tirol, Vorarlberg und Wien wieder verschwindet, bewahrt der Monitor nicht auf. Die Seite eines Tiroler Gesetzesentwurfs bleibt im Monitor erreichbar, solange der Landtag den Entwurf führt; in den Listen des Monitors steht er dann nicht mehr.',
      frist: 'Das Ende der Frist, das Kärnten und Salzburg nach dem Abschluss der Begutachtung nicht mehr nennen, bewahrt der Monitor nicht auf.',
    })
    expect(DATENLAGE_DRAFT_SHEET.steps.find((s) => s.key === 'archive')!.keptByMonitor).toBe(kept.archive)
  })

  it('names in each such sentence only Länder whose cell at that step is not `published`', () => {
    for (const step of DATENLAGE_STEPS.filter((s) => s.keptByMonitor)) {
      const named = DATENLAGE_SOURCES.filter((s) => s.key !== 'bund' && step.keptByMonitor!.includes(s.name))
      expect(named.length, step.key).toBeGreaterThan(0)
      for (const source of named) expect(source.cells[step.key].state, `${step.key} · ${source.name}`).not.toBe('published')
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
    expect(cellOf('t', 'kundmachung')).toEqual({ state: 'partial', text: 'für Gesetze vom Landtag genannt, für Verordnungen nicht; der Monitor sucht sie über den Titel' })
    expect(cellOf('ooe', 'kundmachung')).toEqual({ state: 'partial', text: 'für Gesetze vom Landtag genannt, für Verordnungen nicht' })
    expect(cellOf('ktn', 'frist')).toEqual({ state: 'partial', text: 'bei Gesetzesentwürfen nur, solange die Begutachtung läuft; bei Verordnungen teils nur „vier Wochen ab Zustellung“; die Frist rechnet dann der Monitor' })
  })
})
