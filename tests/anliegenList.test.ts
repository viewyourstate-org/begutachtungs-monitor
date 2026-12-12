/**
 * Step 3 of `docs/research/umsetzungsplan-petitionen-volksbegehren.md`: the
 * list of Anliegen. The state decision (`anliegenStateOf`) shared by the
 * page's headline and the list's row, the row's words, the sort by the last
 * step, the count line, the empty states, and the words no row may carry.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { AnliegenDetail, AnliegenKind, AnliegenRow, AnliegenState } from '../shared/types'
import { anliegenStateOf } from '../shared/utils/anliegen'
import { assembleAnliegenDetail, lastStageDate, rowCarriedFromOf, type AnliegenContent } from '../server/utils/parliament/anliegen'
import {
  ANLIEGEN_SPAN_MIN_DAY,
  anliegenArtOf,
  anliegenCountLineDe,
  anliegenCustomSpanOf,
  anliegenRowsInSpan,
  anliegenEmptyDe,
  anliegenHeadline,
  anliegenRowStateDe,
  anliegenRowStateParts,
  anliegenRowView,
  anliegenStateDe,
  anliegenUnreadDe,
  filterAnliegenRows,
  sortAnliegenRows,
  anliegenSortOf,
  anliegenSortNotesDe,
  bundesratBeforeList,
  anliegenVolksbegehrenBeforeDe,
  bundesratFactsOf,
  anliegenRowsInView,
} from '../app/utils/anliegenView'

const FIXTURES: [name: string, kind: AnliegenKind][] = [
  ['XXVIII-BI-5', 'buergerinitiative'],
  ['XXVIII-BI-1', 'buergerinitiative'],
  ['XXVIII-PET-13', 'petition'],
  ['XXV-BI-1', 'buergerinitiative'],
  ['XXV-BI-12', 'buergerinitiative'],
  ['XXVIII-I-98', 'volksbegehren'],
  ['XXVIII-I-2', 'volksbegehren'],
]

function content(name: string): AnliegenContent {
  return (JSON.parse(readFileSync(new URL(`./fixtures/anliegen/${name}.json`, import.meta.url), 'utf8')) as { content: AnliegenContent }).content
}

function detail(name: string): AnliegenDetail {
  const kind = FIXTURES.find(([n]) => n === name)![1]
  const [gp, , nr] = name.split('-') as [string, string, string]
  return { ...assembleAnliegenDetail({ gp, kind, inr: Number(nr) }, content(name), { statements: 4, support: 997 }), periodEnded: gp !== 'XXVIII' }
}

/** The row the server builds for a fixture, from the same record read. */
function rowOf(name: string, extra: Partial<AnliegenRow> = {}): AnliegenRow {
  const d = detail(name)
  return {
    root: d.root,
    title: d.title,
    arrivedAt: d.course.arrivedAt,
    lastStepAt: lastStageDate(content(name).phase),
    state: anliegenStateOf(d.root, d.course, d.periodEnded),
    open: d.participation.statements === 'open',
    counts: d.counts,
    carriedFrom: rowCarriedFromOf(content(name).reference, d.root.kind),
    ...extra,
  }
}

function row(kind: AnliegenKind, inr: number, extra: Partial<AnliegenRow> = {}): AnliegenRow {
  return {
    root: { gp: 'XXVIII', kind, inr },
    title: `Titel ${inr}`,
    arrivedAt: '2025-01-01',
    lastStepAt: null,
    state: { kind: 'in-behandlung' },
    open: false,
    counts: { statements: null, support: null },
    carriedFrom: null,
    ...extra,
  }
}

describe('anliegenStateOf — one decision for the headline and the row', () => {
  // The state decided for each recorded item words exactly as the page's headline.
  it('words every fixture’s state as the page headline says it', () => {
    for (const [name] of FIXTURES) {
      const d = detail(name)
      const state = anliegenStateOf(d.root, d.course, d.periodEnded)
      expect(anliegenStateDe(state), name).toBe(anliegenHeadline(d).text)
      expect(state.kind, name).toBe(anliegenHeadline(d).kind)
    }
  })

  // The states of the recorded items, with the data the words need.
  it('decides the recorded items’ states', () => {
    const state = (name: string) => { const d = detail(name); return anliegenStateOf(d.root, d.course, d.periodEnded) }
    expect(state('XXVIII-BI-5')).toEqual({ kind: 'kenntnisnahme-ausschuss', date: '2025-06-26' })
    expect(state('XXVIII-BI-1')).toEqual({ kind: 'weitergeleitet', committee: 'Bildungsausschuss', date: '2025-04-03' })
    expect(state('XXVIII-PET-13')).toEqual({ kind: 'in-behandlung' })
    expect(state('XXVIII-I-98')).toEqual({ kind: 'volksbegehren-kenntnisnahme', date: '2025-09-24' })
  })

  // A carried-over item names its successor as a root of the same kind.
  it('names the successor of a carried-over item', () => {
    const d = detail('XXVIII-BI-5')
    expect(anliegenStateOf(d.root, { ...d.course, carriedTo: { gp: 'XXIX', inr: 7 } }, false))
      .toEqual({ kind: 'uebernommen', successor: { gp: 'XXIX', kind: 'buergerinitiative', inr: 7 } })
  })
})

describe('the row’s words', () => {
  // Each state in the row's short words, with its own date or the last step's.
  it('words each state with the right date, short', () => {
    const at = (state: AnliegenState | null, lastStepAt: string | null = '2026-10-22') => anliegenRowStateDe({ state, lastStepAt })
    expect(at({ kind: 'in-behandlung' })).toBe('In Behandlung · zuletzt 22.10.2026')
    expect(at({ kind: 'kenntnisnahme-ausschuss', date: '2025-06-26' })).toBe('Im Ausschuss erledigt · 26.06.2025')
    expect(at({ kind: 'weitergeleitet', committee: 'Bildungsausschuss', date: '2025-04-03' })).toBe('Im Fachausschuss · 03.04.2025')
    expect(at({ kind: 'weitergeleitet', committee: 'Bildungsausschuss', date: null })).toBe('Im Fachausschuss · zuletzt 22.10.2026')
    expect(at({ kind: 'weitergeleitet-bericht', committee: 'Bildungsausschuss', report: '300 d.B.' })).toBe('Im Fachausschuss · zuletzt 22.10.2026')
    expect(at({ kind: 'volksbegehren-kenntnisnahme', date: '2025-09-24' })).toBe('Zur Kenntnis genommen · 24.09.2025')
    expect(at({ kind: 'bericht-zur-kenntnis', date: '2014-07-09' })).toBe('Bericht zur Kenntnis genommen · 09.07.2014')
    expect(at({ kind: 'ohne-erledigung-periode-beendet' })).toBe('Ohne Erledigung – GP beendet · zuletzt 22.10.2026')
    expect(at({ kind: 'uebernommen', successor: { gp: 'XXIX', kind: 'petition', inr: 3 } })).toBe('In die XXIX. GP übernommen · zuletzt 22.10.2026')
    expect(at({ kind: 'in-behandlung' }, null)).toBe('In Behandlung')
  })

  // A closed row's first line: the headline's words where they fit two lines.
  it('words a closed row’s state', () => {
    const closed = (state: AnliegenState) => anliegenRowStateParts({ state, lastStepAt: '2026-10-22' })
    expect(closed({ kind: 'bericht-zur-kenntnis', date: '2014-07-09' })).toEqual({ text: 'Bericht vom Nationalrat zur Kenntnis genommen', date: '09.07.2014' })
    expect(closed({ kind: 'weitergeleitet-bericht', committee: 'Bildungsausschuss', report: '300 d.B.' }))
      .toEqual({ text: 'An einen Fachausschuss weitergeleitet', date: 'dort Bericht 300 d.B.' })
    expect(closed({ kind: 'ohne-erledigung-periode-beendet' })).toEqual({ text: 'Ohne Erledigung – GP beendet', date: 'zuletzt 22.10.2026' })
  })

  // A record that did not arrive: the row says so, never a guess.
  it('says „Stand: nicht lesbar" without a state', () => {
    expect(anliegenRowStateDe({ state: null, lastStepAt: null })).toBe('Stand: nicht lesbar')
  })

  // The state in two parts for the Stand box: the words, and what dates them.
  it('splits the state into its words and its day', () => {
    expect(anliegenRowStateParts({ state: { kind: 'in-behandlung' }, lastStepAt: '2026-10-22' })).toEqual({ text: 'In Behandlung', date: 'zuletzt 22.10.2026' })
    expect(anliegenRowStateParts({ state: { kind: 'kenntnisnahme-ausschuss', date: '2025-06-26' }, lastStepAt: '2026-10-22' }))
      .toEqual({ text: 'Im Ausschuss zur Kenntnis genommen', date: '26.06.2025' })
    expect(anliegenRowStateParts({ state: null, lastStepAt: null })).toEqual({ text: 'Stand: nicht lesbar', date: null })
  })

  // The open Petition, in the draft rows' anatomy: Kennung, two counts, the blue box.
  it('words an open Petition’s row (XXVIII/PET/13)', () => {
    expect(anliegenRowView(rowOf('XXVIII-PET-13'))).toEqual({
      key: 'petition-13',
      to: '/anliegen/XXVIII/petition/13',
      href: null,
      title: 'Koralmbahn-Ticket (Klimaticket Süd)',
      titleFull: null,
      kindLabel: 'Petition',
      citation: '13/PET',
      ministry: null,
      coMinistries: [],
      aliases: [],
      topics: [],
      note: null,
      eu: null,
      newLabel: null,
      participation: { kind: 'count', count: 4 },
      secondCount: { value: { kind: 'count', count: 997 }, one: 'Unterstützung', many: 'Unterstützungen' },
      state: {
        label: 'Beteiligung möglich',
        detail: 'In Behandlung · zuletzt 22.10.2026',
        tone: 'neutral',
        actionable: true,
      },
    })
  })

  // A count not read is „nicht abrufbar" in its column, never 0; a real 0 stays 0.
  it('never turns a count that was not read into 0', () => {
    const v = anliegenRowView(row('petition', 1, { counts: { statements: null, support: null } }))
    expect(v.participation).toEqual({ kind: 'unavailable' })
    expect(v.secondCount?.value).toEqual({ kind: 'unavailable' })
    const z = anliegenRowView(row('petition', 1, { counts: { statements: 0, support: 12582 } }))
    expect(z.participation).toEqual({ kind: 'count', count: 0 })
    expect(z.secondCount?.value).toEqual({ kind: 'count', count: 12582 })
  })

  // Closed: the one grey box, the state on line 1 and its day on line 2.
  it('gives every closed state the same grey box', () => {
    const v = anliegenRowView(row('buergerinitiative', 2, { open: false, state: { kind: 'kenntnisnahme-ausschuss', date: '2025-06-26' } }))
    expect(v.state).toEqual({ label: 'Im Ausschuss zur Kenntnis genommen', detail: '26.06.2025', tone: 'inactive', actionable: false })
    const w = anliegenRowView(row('petition', 3, { open: false, state: { kind: 'weitergeleitet', committee: 'Bildungsausschuss', date: '2025-04-03' } }))
    expect(w.state).toEqual({ label: 'An einen Fachausschuss weitergeleitet', detail: '03.04.2025', tone: 'inactive', actionable: false })
    expect(anliegenRowView(row('petition', 4, { open: false, state: null, lastStepAt: null })).state)
      .toEqual({ label: 'Stand: nicht lesbar', detail: null, tone: 'inactive', actionable: false })
  })

  // open === null: nothing blue, and the box says the participation was not read.
  it('never makes the box blue where the participation was not read', () => {
    const v = anliegenRowView(row('buergerinitiative', 2, { open: null, counts: { statements: null, support: null } }))
    expect(v.state.tone).toBe('inactive')
    expect(v.state.actionable).toBe(false)
    expect(v.state.label).toBe('Beteiligung: nicht lesbar')
    expect(v.state.detail).toBe(anliegenRowStateDe(row('buergerinitiative', 2, { open: null })))
  })

  // A Volksbegehren: no Unterstützung possible, and its box says only what is possible.
  it('gives a Volksbegehren row no Unterstützungen', () => {
    const v = anliegenRowView(rowOf('XXVIII-I-98', { counts: { statements: 4, support: 30 }, open: true }))
    expect(v.secondCount?.value).toEqual({ kind: 'impossible' })
    expect(v.participation).toEqual({ kind: 'count', count: 4 })
    expect(v.state.label).toBe('Stellungnahme möglich')
    expect(v.state.tone).toBe('neutral')
    expect(`${v.kindLabel} ${v.citation}`).toBe('Volksbegehren 98 d.B.')
  })

  // No row says „einstimmig", a name or an addressee.
  it('keeps every row free of „einstimmig", names and addressees', () => {
    for (const [name] of FIXTURES) {
      const text = JSON.stringify(anliegenRowView(rowOf(name)))
      expect(text, name).not.toMatch(/einstimmig/i)
      expect(text, name).not.toContain('(gekürzt)')
      expect(text, name).not.toContain('Stellungnahme von')
      expect(text, name).not.toContain('überreicht')
      expect(text, name).not.toContain('Erstunterzeichner')
    }
  })
})

describe('sort, filter and the count line', () => {
  // Newest last step first; a row without one falls back to its arrival.
  it('sorts by the last step, falling back to the arrival', () => {
    const rows = [
      row('petition', 1, { lastStepAt: '2025-03-01' }),
      row('petition', 2, { lastStepAt: null, arrivedAt: '2025-06-01' }),
      row('petition', 3, { lastStepAt: '2026-01-01', state: { kind: 'kenntnisnahme-ausschuss', date: '2025-12-01' } }),
      row('petition', 4, { lastStepAt: null, arrivedAt: null }),
    ]
    expect(sortAnliegenRows(rows).map((r) => r.root.inr)).toEqual([3, 2, 1, 4])
    // Reversed: the dates turn round, the row without a day stays last.
    expect(sortAnliegenRows(rows, 'stand', true).map((r) => r.root.inr)).toEqual([1, 2, 3, 4])
  })

  // By a count: most first, equal counts newest step first, a count not
  // read (and a Volksbegehren's Unterstützungen) last in both directions.
  it('sorts by Unterstützungen or Stellungnahmen, missing counts last either way', () => {
    const rows = [
      row('petition', 1, { lastStepAt: '2025-01-01', counts: { support: 10, statements: 2 } }),
      row('petition', 2, { lastStepAt: '2025-02-01', counts: { support: null, statements: 5 } }),
      row('petition', 3, { lastStepAt: '2025-03-01', counts: { support: 10, statements: null } }),
      row('volksbegehren', 4, { lastStepAt: '2025-04-01', counts: { support: 500, statements: 0 } }),
      row('petition', 5, { lastStepAt: '2025-05-01', counts: { support: 3, statements: 2 } }),
    ]
    const order = (sort: Parameters<typeof sortAnliegenRows>[1], reversed = false) =>
      sortAnliegenRows(rows, sort, reversed).map((r) => r.root.inr)
    expect(order('unterstuetzungen')).toEqual([3, 1, 5, 4, 2])
    expect(order('unterstuetzungen', true)).toEqual([5, 3, 1, 4, 2])
    expect(order('stellungnahmen')).toEqual([2, 5, 1, 4, 3])
    expect(order('stellungnahmen', true)).toEqual([4, 5, 1, 2, 3])
  })

  // An order by a count says why the rows it cannot rank stand last, one sentence per cause.
  it('says why rows without a count stand last', () => {
    const views = [
      row('volksbegehren', 1, { counts: { support: null, statements: 0 } }),
      row('petition', 2, { counts: { support: null, statements: null } }),
      row('petition', 3, { counts: { support: 4, statements: 1 } }),
    ].map(anliegenRowView)
    expect(anliegenSortNotesDe(views, 'unterstuetzungen')).toEqual([
      'Volksbegehren nehmen im Nationalrat keine Unterstützungen; es folgt nach dem Stand.',
      'Gerade nicht abrufbar: die Unterstützungen bei 1 Anliegen; es folgt nach dem Stand.',
    ])
    expect(anliegenSortNotesDe(views, 'stellungnahmen')).toEqual(['Gerade nicht abrufbar: die Stellungnahmen bei 1 Anliegen; es folgt nach dem Stand.'])
    expect(anliegenSortNotesDe(views, 'stand')).toEqual([])
    expect(anliegenSortNotesDe([views[2]!], 'unterstuetzungen')).toEqual([])
  })

  // An unknown `?sort=` is the default, never an error.
  it('reads the order from the address', () => {
    expect(anliegenSortOf('stellungnahmen')).toBe('stellungnahmen')
    expect(anliegenSortOf(['unterstuetzungen'])).toBe('unterstuetzungen')
    expect(anliegenSortOf('titel')).toBe('stand')
    expect(anliegenSortOf(undefined)).toBe('stand')
  })

  // The toggle shows only rows whose window is known to be open.
  it('filters by kind and by a known open window', () => {
    const rows = [row('petition', 1, { open: true }), row('petition', 2, { open: null }), row('volksbegehren', 3, { open: true })]
    expect(filterAnliegenRows(rows, 'petition', true).map((r) => r.root.inr)).toEqual([1])
    expect(filterAnliegenRows(rows, 'alle', false).map((r) => r.root.inr)).toEqual([1, 2, 3])
  })

  // An ended period counts its items and says nothing of an open window.
  it('says nothing of open items in an ended period', () => {
    expect(anliegenCountLineDe('XXVII', [row('petition', 1), row('petition', 2)], 'alle', false, true)).toBe('2 in der XXVII. Gesetzgebungsperiode')
    expect(anliegenCountLineDe('XXVII', [row('petition', 1)], 'petition', false, true)).toBe('1 Petition in der XXVII. Gesetzgebungsperiode')
  })

  // „44 offen von 65 …" and „65 …, 44 davon offen".
  it('words the count line in both toggle positions', () => {
    const rows = [...Array.from({ length: 44 }, (_, i) => row('petition', i + 1, { open: true })), ...Array.from({ length: 21 }, (_, i) => row('buergerinitiative', i + 1))]
    expect(anliegenCountLineDe('XXVIII', rows, 'alle', true)).toBe('44 offen von 65 in der XXVIII. Gesetzgebungsperiode')
    expect(anliegenCountLineDe('XXVIII', rows, 'alle', false)).toBe('65 in der XXVIII. Gesetzgebungsperiode, 44 davon offen')
    expect(anliegenCountLineDe('XXVIII', rows, 'buergerinitiative', true)).toBe('0 offen von 21 Bürgerinitiativen in der XXVIII. Gesetzgebungsperiode')
  })

  // A failed kind is named and not counted; an unread participation is said.
  it('names a failed kind and never counts it as 0', () => {
    const rows = [row('petition', 1, { open: true }), row('volksbegehren', 2)]
    expect(anliegenCountLineDe('XXVIII', rows, 'alle', true)).toBe('1 offen von 2 in der XXVIII. Gesetzgebungsperiode')
    expect(anliegenUnreadDe(['buergerinitiative'], 'alle')).toEqual(['Gerade nicht abrufbar: die Bürgerinitiativen.'])
    expect(anliegenUnreadDe(['buergerinitiative'], 'petition')).toEqual([])
    expect(anliegenCountLineDe('XXVIII', [row('petition', 1, { open: null })], 'alle', true))
      .toBe('0 offen von 1 in der XXVIII. Gesetzgebungsperiode; bei 1 ist die Beteiligung nicht lesbar')
  })

  // Empty states say what was read; an unread participation claims no emptiness.
  it('says what an empty list means for each kind', () => {
    const closed = [row('petition', 1), row('buergerinitiative', 2), row('volksbegehren', 3)]
    expect(anliegenEmptyDe(closed, 'XXVIII', 'petition', true).title).toBe('Derzeit ist keine Petition offen.')
    expect(anliegenEmptyDe(closed, 'XXVIII', 'buergerinitiative', true).title).toBe('Derzeit ist keine Bürgerinitiative offen.')
    expect(anliegenEmptyDe(closed, 'XXVIII', 'volksbegehren', true)).toEqual({
      title: 'Derzeit liegt kein Volksbegehren im Nationalrat, zu dem eine Stellungnahme möglich ist.',
      note: null,
      // Where the ones collecting support stand now, as a place with a link (08.12.2026), no gap sentence.
      elsewhere: { before: 'Volksbegehren, die gerade Unterstützungserklärungen sammeln: ', label: 'beim Bundesministerium für Inneres', href: 'https://www.bmi.gv.at/411/start.html' },
      to: null,
    })
    expect(anliegenEmptyDe([row('petition', 1, { open: null })], 'XXVIII', 'petition', true).title)
      .toBe('Nicht lesbar: ob Unterstützung und Stellungnahme möglich sind.')
  })

  // The Bundesrat's tab takes the period's days, as „Alle" does (07.12.2026).
  it('cuts the Bundesrat\'s tab to the period', () => {
    const data = {
      gp: 'XXVII',
      currentGp: 'XXVIII',
      rows: [],
      bundesrat: { rows: [row('petition-bundesrat', 1, { arrivedAt: '2024-04-05' }), row('petition-bundesrat', 2, { arrivedAt: '1997-04-10' })], unread: false },
    }
    expect(anliegenRowsInView(data, 'petition-bundesrat').map((r) => r.root.inr)).toEqual([1])
    expect(anliegenRowsInView({ ...data, gp: 'XXVIII' }, 'petition-bundesrat')).toEqual([])
  })

  // An empty tab in a period after the newest petition points to that one's period;
  // before it, „die letzte" would be false, so nothing.
  it('points an empty Bundesrat tab to the newest petition\'s period', () => {
    const latest = bundesratFactsOf([row('petition-bundesrat', 1, { arrivedAt: '2024-04-05' }), row('petition-bundesrat', 2, { arrivedAt: '2007-06-05' })])
    expect(latest).toEqual({ total: 2, latest: { day: '2024-04-05', gp: 'XXVII' }, undated: 0 })
    expect(anliegenEmptyDe([], 'XXVIII', 'petition-bundesrat', false, null, latest)).toEqual({
      title: 'In der XXVIII. Gesetzgebungsperiode ist keine Petition an den Bundesrat eingelangt.',
      note: 'Die letzte ist am 05.04.2024 eingelangt, in der XXVII. Gesetzgebungsperiode.',
      to: { gp: 'XXVII', label: 'Petitionen an den Bundesrat der XXVII. Gesetzgebungsperiode' },
    })
    expect(anliegenEmptyDe([], 'XXVIII', 'petition-bundesrat', true, null, latest).title).toBe('Derzeit ist keine Petition an den Bundesrat offen.')
    expect(anliegenEmptyDe([], 'XXVIII', 'petition-bundesrat', true, null, latest).to?.gp).toBe('XXVII')
    expect(anliegenEmptyDe([], 'XXIII', 'petition-bundesrat', false, null, latest).to).toBeNull()
  })

  // A petition without a day stands in no period: the count line says so, and
  // an empty tab does not claim none arrived without saying it (review, 07.12.2026).
  it('says the Petitionen an den Bundesrat without a day of arrival', () => {
    const facts = bundesratFactsOf([row('petition-bundesrat', 1, { arrivedAt: '2024-04-05' }), row('petition-bundesrat', 2, { arrivedAt: null })])
    expect(facts.undated).toBe(1)
    expect(anliegenCountLineDe('XXVIII', [], 'petition-bundesrat', false, false, null, facts.undated))
      .toBe('0 Petitionen an den Bundesrat eingelangt in der XXVIII. Gesetzgebungsperiode (1 Anliegen ohne Tag des Einlangens steht in keinem Zeitraum), 0 davon offen')
    expect(anliegenEmptyDe([], 'XXVIII', 'petition-bundesrat', false, null, facts).note)
      .toBe('Die letzte ist am 05.04.2024 eingelangt, in der XXVII. Gesetzgebungsperiode. Nicht lesbar: der Tag des Einlangens bei 1 Petition an den Bundesrat; sie steht in keinem Zeitraum.')
  })

  // „Das Parlament führt keine" only where the list is empty, not where no day places one.
  it('says the Parliament keeps none only when its list is empty', () => {
    const undatedOnly = bundesratFactsOf([row('petition-bundesrat', 1, { arrivedAt: null })])
    expect(anliegenEmptyDe([], 'XXVIII', 'petition-bundesrat', false, null, undatedOnly).title)
      .toBe('In der XXVIII. Gesetzgebungsperiode ist keine Petition an den Bundesrat eingelangt.')
    expect(anliegenEmptyDe([], 'XXVIII', 'petition-bundesrat', false, null, bundesratFactsOf([])).title)
      .toBe('Das Parlament führt keine Petition an den Bundesrat.')
  })

  // What arrived before the list's first period is named where the view reaches
  // back to it, under „Alle" and the tab, narrowed as the rows are.
  // Since the list reaches back to XX (12.12.2026) none of the 42 is older
  // than it (15/PET-BR of 10.04.1997 stands in XX); the rule holds for a
  // petition before XX, made up here.
  it('names the Petitionen an den Bundesrat older than the list', () => {
    const rows = [row('petition-bundesrat', 14, { arrivedAt: '1995-11-30', title: 'Einführung des Mehrheitswahlrechtes', root: { gp: 'BR', kind: 'petition-bundesrat', inr: 14 } }), row('petition-bundesrat', 15, { arrivedAt: '1997-04-10' })]
    const view = { art: 'petition-bundesrat' as const, gp: 'XX', spanFrom: null, onlyOpen: false, q: '' }
    expect(bundesratBeforeList(rows, view)).toEqual({
      lead: 'Eine Petition an den Bundesrat ist vor dem 15.01.1996 eingelangt, vor der ältesten Periode dieser Liste:',
      items: [{ key: 'petition-bundesrat-14', label: '„Einführung des Mehrheitswahlrechtes“ (14/PET-BR)', to: '/anliegen/BR/petition-bundesrat/14', after: '.' }],
    })
    expect(bundesratBeforeList(rows, { ...view, art: 'alle' })).not.toBeNull()
    expect(bundesratBeforeList(rows, { ...view, art: 'petition' })).toBeNull()
    expect(bundesratBeforeList(rows, { ...view, gp: 'XXI' })).toBeNull()
    expect(bundesratBeforeList(rows, { ...view, gp: 'XXVIII', spanFrom: '1996-01-15' })).not.toBeNull()
    expect(bundesratBeforeList(rows, { ...view, spanFrom: '1996-02-01' })).toBeNull()
    expect(bundesratBeforeList(rows, { ...view, onlyOpen: true })).toBeNull()
    expect(bundesratBeforeList(rows, { ...view, q: 'Klima' })).toBeNull()
    expect(bundesratBeforeList(rows, { ...view, q: 'Mehrheitswahl' })).not.toBeNull()
  })

  // Since 12.12.2026 the list offers XX and XXI, the Volksbegehren still start at XXII:
  // a view before it says so, and never „kein Volksbegehren".
  it('says the Volksbegehren before XXII are not in the monitor, never that there are none', () => {
    const gap = 'Nicht im Monitor: Volksbegehren vor der XXII. Gesetzgebungsperiode; die Einträge des Parlaments zu ihnen sind zu lückenhaft für eine eigene Seite.'
    expect(anliegenVolksbegehrenBeforeDe({ art: 'alle', gp: 'XX', spanFrom: null })).toBe(gap)
    expect(anliegenVolksbegehrenBeforeDe({ art: 'volksbegehren', gp: 'XXI', spanFrom: null })).toBe(gap)
    expect(anliegenVolksbegehrenBeforeDe({ art: 'petition', gp: 'XX', spanFrom: null })).toBeNull()
    expect(anliegenVolksbegehrenBeforeDe({ art: 'alle', gp: 'XXII', spanFrom: null })).toBeNull()
    expect(anliegenVolksbegehrenBeforeDe({ art: 'alle', gp: '', spanFrom: '1998-01-01' })).toBe(gap)
    expect(anliegenVolksbegehrenBeforeDe({ art: 'alle', gp: '', spanFrom: '2002-12-20' })).toBeNull()
    expect(anliegenEmptyDe([], 'XX', 'volksbegehren', false).title).toBe(gap)
    expect(anliegenEmptyDe([], 'XX', 'volksbegehren', false, { from: '1996-01-15', to: '1998-12-31' }).title).toBe(gap)
    expect(anliegenEmptyDe([], 'XXII', 'volksbegehren', false).title).toBe('In der XXII. Gesetzgebungsperiode liegt kein Volksbegehren vor.')
  })

  // An unknown `?art=` is „Alle", never an error.
  it('reads `?art=` and falls back to „Alle"', () => {
    expect(anliegenArtOf('volksbegehren')).toBe('volksbegehren')
    expect(anliegenArtOf('foo')).toBe('alle')
    expect(anliegenArtOf(undefined)).toBe('alle')
    expect(anliegenArtOf(['petition'])).toBe('petition')
  })
})

describe('a span of the reader\'s own on /anliegen (?von=&bis=, 18.11.2026)', () => {
  // The list reaches back to GP XXII: a start before it moves there, a span wholly before it is none.
  it('holds the span to the periods the list offers', () => {
    expect(anliegenCustomSpanOf('2026-11-09', '2026-11-15')).toMatchObject({ von: '2026-11-09', bis: '2026-11-15', span: { gp: 'XXVIII', cut: null } })
    expect(anliegenCustomSpanOf('2026-11-15', '2026-11-09')).toMatchObject({ von: '2026-11-09', bis: '2026-11-15' })
    expect(anliegenCustomSpanOf('1990-01-01', '')?.von).toBe(ANLIEGEN_SPAN_MIN_DAY)
    expect(anliegenCustomSpanOf('1990-01-01', '1991-01-01')).toBeNull()
    expect(anliegenCustomSpanOf('', '2026-11-09')).toBeNull()
  })

  // Rows fall in by the day they arrived; a row without a day falls in none and is counted.
  it('cuts by the day of arrival and counts the rows without one', () => {
    const span = anliegenCustomSpanOf('2026-11-09', '')!
    const rows = [
      row('petition', 1, { arrivedAt: '2026-11-08' }),
      row('petition', 2, { arrivedAt: '2026-11-09', open: true }),
      row('buergerinitiative', 3, { arrivedAt: '2026-11-12' }),
      row('petition', 4, { arrivedAt: null }),
    ]
    const cut = anliegenRowsInSpan(rows, span, 'alle')
    expect(cut.rows.map((r) => r.root.inr)).toEqual([2, 3])
    expect(cut.undated).toBe(1)
    expect(anliegenCountLineDe('XXVIII', cut.rows, 'alle', false, false, cut))
      .toBe('2 eingelangt seit 09.11.2026 (1 Anliegen ohne Tag des Einlangens steht in keinem Zeitraum), 1 davon offen')
    expect(anliegenRowsInSpan(rows, span, 'buergerinitiative').undated).toBe(0)
  })

  // Over a Periodenwechsel every tab is clipped to the later period, the
  // Bundesrat's too (07.12.2026; it took the reader's days unclipped until then).
  it('clips to the period on every tab', () => {
    const span = anliegenCustomSpanOf('2024-10-01', '2024-10-31')!
    expect(span.span.cut).toEqual({ from: '2024-10-01', to: '2024-10-23' })
    const rows = [row('petition-bundesrat', 1, { arrivedAt: '2024-10-02' })]
    expect(anliegenRowsInSpan(rows, span, 'alle').rows).toEqual([])
    expect(anliegenRowsInSpan(rows, span, 'petition-bundesrat').rows).toEqual([])
  })

  // An empty span names its days, never „derzeit" or a period.
  it('words the empty list by the span\'s days', () => {
    const w = { from: '2026-11-09', to: '2026-11-15' }
    expect(anliegenEmptyDe([], 'XXVIII', 'alle', false, w).title).toBe('Zwischen 09.11.2026 und 15.11.2026 ist kein Anliegen eingelangt.')
    expect(anliegenEmptyDe([], 'XXVIII', 'petition', true, w).title).toBe('Zwischen 09.11.2026 und 15.11.2026 ist keine offene Petition eingelangt.')
    expect(anliegenEmptyDe([], 'XXVIII', 'alle', false, { from: '2026-11-02', to: null }).title).toBe('Seit 02.11.2026 ist kein Anliegen eingelangt.')
  })
})

describe('a Bürgerinitiative or Volksbegehren carried from the previous period (§ 21 Abs. 1a GOG-NR, 07.12.2026)', () => {
  /** `gpNameDe`: a no-break space before „GP". */
  const GP = 'XXVII.\u00a0GP'
  const carried = (kind: AnliegenKind, inr: number, extra: Partial<AnliegenRow> = {}) =>
    row(kind, inr, { arrivedAt: '2024-10-24', carriedFrom: { gp: 'XXVII', inr: inr + 100 }, ...extra })

  // Read from the record the state comes from: the predecessor, none, or not known.
  it('reads the row’s carriedFrom from the record’s reference', () => {
    expect(rowCarriedFromOf(content('XXVIII-BI-1').reference, 'buergerinitiative')).toEqual({ gp: 'XXVII', inr: 25 })
    expect(rowCarriedFromOf(content('XXVIII-I-2').reference, 'volksbegehren')).toEqual({ gp: 'XXVII', inr: 2547 })
    expect(rowCarriedFromOf(content('XXVIII-I-98').reference, 'volksbegehren')).toBeNull()
    // Named, but its link does not read: carried, from which item is not known.
    expect(rowCarriedFromOf([{ text: 'Neuverteilung gem. § 21 Abs. 1a GOG-NR', url: null }] as never, 'buergerinitiative')).toBe('unread')
    // A Petition is never carried, whatever its record says.
    expect(rowCarriedFromOf(content('XXVIII-BI-1').reference, 'petition')).toBeNull()
  })

  // One kind's tab: the bracket after the period counts the carried ones.
  it('names the carried ones on a kind’s tab, in both toggle positions', () => {
    const rows = [
      ...Array.from({ length: 18 }, (_, i) => carried('buergerinitiative', i + 1)),
      ...Array.from({ length: 18 }, (_, i) => row('buergerinitiative', i + 19, { open: i < 5 })),
    ]
    expect(anliegenCountLineDe('XXVIII', rows, 'buergerinitiative', false))
      .toBe(`36 Bürgerinitiativen in der XXVIII. Gesetzgebungsperiode (18 aus der ${GP} übernommen), 5 davon offen`)
    expect(anliegenCountLineDe('XXVIII', rows, 'buergerinitiative', true))
      .toBe(`5 offen von 36 Bürgerinitiativen in der XXVIII. Gesetzgebungsperiode (18 aus der ${GP} übernommen)`)
    // A Petition's tab has none to name.
    expect(anliegenCountLineDe('XXVIII', [row('petition', 1)], 'petition', false)).toBe('1 Petition in der XXVIII. Gesetzgebungsperiode, 0 davon offen')
  })

  // „Alle": each kind that has any, with its noun, singular where one.
  it('names each kind under „Alle", singular where one', () => {
    const rows = [
      row('petition', 1),
      ...Array.from({ length: 18 }, (_, i) => carried('buergerinitiative', i + 1)),
      ...Array.from({ length: 4 }, (_, i) => carried('volksbegehren', i + 1)),
    ]
    expect(anliegenCountLineDe('XXVIII', rows, 'alle', false))
      .toBe(`23 in der XXVIII. Gesetzgebungsperiode (18 Bürgerinitiativen und 4 Volksbegehren aus der ${GP} übernommen), 0 davon offen`)
    expect(anliegenCountLineDe('XXVIII', [carried('buergerinitiative', 1), carried('volksbegehren', 2)], 'alle', false))
      .toBe(`2 in der XXVIII. Gesetzgebungsperiode (1 Bürgerinitiative und 1 Volksbegehren aus der ${GP} übernommen), 0 davon offen`)
    expect(anliegenCountLineDe('XXVIII', [row('petition', 1), carried('volksbegehren', 2)], 'alle', false))
      .toBe(`2 in der XXVIII. Gesetzgebungsperiode (1 Volksbegehren aus der ${GP} übernommen), 0 davon offen`)
  })

  // A row whose record did not say is named in the same bracket, never counted either way.
  it('says where it is not known whether a row was carried', () => {
    const rows = [carried('buergerinitiative', 1), row('buergerinitiative', 2, { carriedFrom: 'unread' }), row('buergerinitiative', 3, { carriedFrom: 'unread' })]
    expect(anliegenCountLineDe('XXVIII', rows, 'buergerinitiative', false))
      .toBe(`3 Bürgerinitiativen in der XXVIII. Gesetzgebungsperiode (1 aus der ${GP} übernommen; bei 2 nicht lesbar, ob übernommen), 0 davon offen`)
    expect(anliegenCountLineDe('XXVIII', [row('buergerinitiative', 2, { carriedFrom: 'unread' })], 'buergerinitiative', false))
      .toBe('1 Bürgerinitiative in der XXVIII. Gesetzgebungsperiode (bei 1 nicht lesbar, ob übernommen), 0 davon offen')
  })

  // An ended period names its own predecessor.
  it('names the period before in an ended period', () => {
    const rows = [row('buergerinitiative', 1, { carriedFrom: { gp: 'XXVI', inr: 9 } }), row('buergerinitiative', 2)]
    expect(anliegenCountLineDe('XXVII', rows, 'buergerinitiative', false, true))
      .toBe('2 Bürgerinitiativen in der XXVII. Gesetzgebungsperiode (1 aus der XXVI.\u00a0GP übernommen)')
  })

  // „Alle" with Petitionen an den Bundesrat too: one bracket, the carried part first.
  it('shares one bracket with the Bundesrat’s part', () => {
    const rows = [carried('buergerinitiative', 1), row('petition-bundesrat', 2, { root: { gp: 'BR', kind: 'petition-bundesrat', inr: 2 }, arrivedAt: '2025-03-01' })]
    expect(anliegenCountLineDe('XXVIII', rows, 'alle', false))
      .toBe(`2 in der XXVIII. Gesetzgebungsperiode (davon 1 Petition an den Bundesrat, nach dem Tag des Einlangens; 1 Bürgerinitiative aus der ${GP} übernommen), 0 davon offen`)
  })

  // A span counts only what arrived in it: a carried row was taken up, not filed, and is named instead.
  it('leaves the carried ones out of a span and names them', () => {
    const span = anliegenCustomSpanOf('2024-10-24', '2024-11-30')!
    const rows = [
      ...Array.from({ length: 18 }, (_, i) => carried('buergerinitiative', i + 1)),
      carried('volksbegehren', 1),
      row('buergerinitiative', 30, { arrivedAt: '2024-11-05' }),
      row('buergerinitiative', 31, { arrivedAt: '2024-11-20' }),
      row('buergerinitiative', 32, { arrivedAt: '2024-11-28', open: true }),
      row('buergerinitiative', 33, { arrivedAt: '2024-11-29', carriedFrom: 'unread' }),
      row('buergerinitiative', 34, { arrivedAt: '2025-02-01' }),
    ]
    const cut = anliegenRowsInSpan(rows, span, 'buergerinitiative')
    expect(cut.rows.filter((r) => r.root.kind === 'buergerinitiative').map((r) => r.root.inr)).toEqual([30, 31, 32, 33])
    expect(cut.carried).toHaveLength(18)
    expect(anliegenCountLineDe('XXVIII', cut.rows, 'buergerinitiative', false, false, cut))
      .toBe(`4 Bürgerinitiativen eingelangt 24.10.2024 – 30.11.2024 (18 aus der ${GP} übernommen, nicht in diesem Zeitraum eingelangt; bei 1 nicht lesbar, ob übernommen), 1 davon offen`)
    const all = anliegenRowsInSpan(rows, span, 'alle')
    expect(anliegenCountLineDe('XXVIII', all.rows, 'alle', false, false, all))
      .toBe(`4 eingelangt 24.10.2024 – 30.11.2024 (18 Bürgerinitiativen und 1 Volksbegehren aus der ${GP} übernommen, nicht in diesem Zeitraum eingelangt; bei 1 nicht lesbar, ob übernommen), 1 davon offen`)
    // A span after the day they were taken up has none to name.
    const later = anliegenRowsInSpan(rows, anliegenCustomSpanOf('2025-01-01', '2025-03-01')!, 'buergerinitiative')
    expect(anliegenCountLineDe('XXVIII', later.rows, 'buergerinitiative', false, false, later))
      .toBe('1 Bürgerinitiative eingelangt 01.01.2025 – 01.03.2025, 0 davon offen')
  })

  // The row's Kennung says where it came from, in the note token a screen reader reads too.
  it('says at the row which period it came from', () => {
    const view = anliegenRowView(rowOf('XXVIII-BI-1'))
    expect(`${view.kindLabel} ${view.citation} · ${view.note}`).toBe(`Bürgerinitiative 1/BI · aus der ${GP}`)
    expect(anliegenRowView(rowOf('XXVIII-I-98')).note).toBeNull()
    expect(anliegenRowView(row('buergerinitiative', 2, { carriedFrom: 'unread' })).note).toBeNull()
  })
})
