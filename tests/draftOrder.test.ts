import { describe, expect, it } from 'vitest'
import type { DraftSummary, LawWithoutBegutachtung, OpenVorlage, RisConsultation } from '../shared/types'
import {
  canRankPeriod,
  compareDrafts,
  compareRowsAtStation,
  compareRowsByFrist,
  compareRowsForStations,
  compareRowsByStatements,
  type DraftListRow,
  draftOrderKey,
  draftRows,
  federalLawRowKey,
  HOME_LIST_LENGTH,
  lawRow,
  type OrderedDraft,
  rowDay,
  rowOrderKey,
} from '../shared/utils/draftOrder'

/**
 * The one order both kinds of row use.
 *
 * `risConsultations.test.ts` covers the rule itself through
 * `sortConsultations`, which delegates here. What earns its own tests is the
 * INTERLEAVING: `/entwuerfe` merges two endpoints' results client-side, and
 * the merged order has to be the one order — otherwise rows appear to jump
 * when a filter narrows the list to a single kind.
 */

function d(overrides: Partial<OrderedDraft> = {}): OrderedDraft {
  return { active: true, deadline: '2026-10-19', startedAt: '2026-09-08', title: 'Titel', ...overrides }
}

/** A Ministerialentwurf row as the page maps it: Einlangen → startedAt. */
const me = (title: string, o: Partial<OrderedDraft> = {}) => ({ tag: 'me', ...d({ title, ...o }) })
/** A record without a Gegenstand, which carries `startedAt` natively. */
const ris = (title: string, o: Partial<OrderedDraft> = {}) => ({ tag: 'ris', ...d({ title, ...o }) })

const order = (rows: (OrderedDraft & { tag: string })[]) =>
  [...rows].sort(compareDrafts).map((r) => `${r.tag}:${r.title}`)

describe('compareDrafts', () => {
  it('puts open before closed, whatever the dates say', () => {
    expect(
      order([
        ris('geschlossen', { active: false, deadline: '2026-12-01' }),
        me('offen', { active: true, deadline: '2026-01-01' }),
      ]),
    ).toEqual(['me:offen', 'ris:geschlossen'])
  })

  it('leads the open ones with the nearest Frist', () => {
    expect(
      order([
        me('spät', { deadline: '2026-11-30' }),
        ris('bald', { deadline: '2026-09-20' }),
        me('mittig', { deadline: '2026-10-15' }),
      ]),
    ).toEqual(['ris:bald', 'me:mittig', 'me:spät'])
  })

  it('sorts an open row without a Frist after the dated ones', () => {
    expect(
      order([ris('ohne', { deadline: null }), me('mit', { deadline: '2026-12-31' })]),
    ).toEqual(['me:mit', 'ris:ohne'])
  })

  it('orders the closed ones most recently ended first', () => {
    expect(
      order([
        me('älter', { active: false, deadline: '2025-03-01' }),
        ris('neuer', { active: false, deadline: '2026-03-01' }),
      ]),
    ).toEqual(['ris:neuer', 'me:älter'])
  })

  it('falls back to the start for a closed row with no Frist', () => {
    expect(
      order([
        ris('altbegonnen', { active: false, deadline: null, startedAt: '2025-01-01' }),
        me('neubegonnen', { active: false, deadline: null, startedAt: '2026-01-01' }),
      ]),
    ).toEqual(['me:neubegonnen', 'ris:altbegonnen'])
  })

  it('breaks a tie by title, across both kinds', () => {
    // Four Verordnungen shared one Frist on 2026-10-16; the tie-break is
    // what keeps the merged list stable between visits — and it must not
    // depend on which endpoint a row came from.
    expect(
      order([
        ris('Ökosoziale Kriterien-Verordnung', { deadline: '2026-10-16' }),
        me('Industriestrompreisgesetz', { deadline: '2026-10-16' }),
      ]),
    ).toEqual(['me:Industriestrompreisgesetz', 'ris:Ökosoziale Kriterien-Verordnung'])
  })
})

describe('compareDrafts, turned round', () => {
  const reversedOrder = (rows: (OrderedDraft & { tag: string })[]) =>
    [...rows].sort((a, b) => compareDrafts(a, b, true)).map((r) => `${r.tag}:${r.title}`)

  it('turns the dates round inside each block and keeps open before closed, an undated open row after the dated', () => {
    expect(
      reversedOrder([
        ris('alt zu', { active: false, deadline: '2025-01-01' }),
        me('bald', { deadline: '2026-09-20' }),
        ris('ohne', { deadline: null }),
        me('spät', { deadline: '2026-11-30' }),
        me('neu zu', { active: false, deadline: '2026-08-01' }),
      ]),
    ).toEqual(['me:spät', 'me:bald', 'ris:ohne', 'ris:alt zu', 'me:neu zu'])
  })
})

describe('draftOrderKey', () => {
  it('reads the Einlangen as the day the Begutachtung started', () => {
    expect(
      draftOrderKey({
        active: true,
        deadline: '2026-10-16',
        arrivedAt: '2026-09-08',
        title: 'Industriestrompreisgesetz',
      }),
    ).toEqual({
      active: true,
      deadline: '2026-10-16',
      startedAt: '2026-09-08',
      title: 'Industriestrompreisgesetz',
    })
  })

  it('orders a Ministerialentwurf against a RIS record the same way both pages do', () => {
    // `/` and `/entwuerfe` both interleave the kinds. The mapping is the
    // half of that which is NOT symmetric, so it belongs to the comparator
    // rather than to either page.
    const me = draftOrderKey({
      active: true,
      deadline: '2026-10-16',
      arrivedAt: '2026-09-08',
      title: 'Industriestrompreisgesetz',
    })
    const ris: OrderedDraft = {
      active: true,
      deadline: '2026-10-16',
      startedAt: '2026-09-03',
      title: 'Ökosoziale Kriterien-Verordnung',
    }
    expect(compareDrafts(me, ris)).toBeLessThan(0)
  })
})

describe('the merged list', () => {
  it('interleaves the two kinds by Frist rather than grouping them', () => {
    // The whole point of one list: what closes next leads, whether or not
    // Parliament happens to carry a Gegenstand for it.
    expect(
      order([
        me('ME spät', { deadline: '2026-11-01' }),
        ris('VO früh', { deadline: '2026-09-19' }),
        me('ME früh', { deadline: '2026-09-25' }),
        ris('VO spät', { deadline: '2026-12-01' }),
      ]),
    ).toEqual(['ris:VO früh', 'me:ME früh', 'me:ME spät', 'ris:VO spät'])
  })

  it('keeps each kind in its endpoint order when the list is filtered to one', () => {
    // A filter must not reshuffle: the sequence of the ME rows inside the
    // mixed list has to equal their sequence on their own.
    const mixed = [
      me('A', { deadline: '2026-10-01' }),
      ris('X', { deadline: '2026-09-15' }),
      me('B', { deadline: '2026-09-20' }),
      ris('Y', { deadline: '2026-11-11' }),
    ]
    const onlyMe = order(mixed.filter((r) => r.tag === 'me'))
    const fromMixed = order(mixed).filter((k) => k.startsWith('me:'))
    expect(fromMixed).toEqual(onlyMe)
  })

  it('is a total order — sorting twice changes nothing', () => {
    const rows = [
      me('gleich', { deadline: '2026-10-16' }),
      ris('gleich', { deadline: '2026-10-16' }),
      me('offen ohne Frist', { deadline: null }),
      ris('zu', { active: false, deadline: '2026-01-01' }),
    ]
    const once = order(rows)
    const twice = order([...rows].sort(compareDrafts))
    expect(twice).toEqual(once)
  })
})

/**
 * The three row kinds of `/entwuerfe`, and the two orders they share.
 *
 * `rowOrderKey` is the mapping each kind needs to enter the comparator above;
 * `compareRowsByStatements` is the list's second order, and the one that must
 * NOT interleave the unrankable half at zero.
 */
const meRow = (inr: number, statementCount: number, o: Partial<DraftSummary> = {}): DraftListRow => ({
  kind: 'me',
  key: `me-XXVIII-${inr}`,
  draft: {
    gp: 'XXVIII',
    inr,
    citation: `${inr}/ME`,
    title: `Entwurf ${inr}`,
    ministryCode: 'BMF',
    ministryName: 'Finanzen',
    arrivedAt: '2026-09-08',
    deadline: '2026-10-16',
    active: true,
    statementCount,
    parliamentUrl: 'https://example.invalid',
    ...o,
  } as DraftSummary,
})

const risRow = (id: string, o: Partial<RisConsultation> = {}): DraftListRow => ({
  kind: 'ris',
  key: `ris-${id}`,
  item: {
    id,
    kind: 'verordnung',
    title: `Verordnung ${id}`,
    longTitle: null,
    ministryCode: 'BMLUK',
    ministryName: 'Land- und Forstwirtschaft',
    startedAt: '2026-09-03',
    deadline: '2026-10-16',
    active: true,
    risUrl: 'https://example.invalid',
    ...o,
  } as RisConsultation,
})

const vorlageRow = (citation: string, date: string): DraftListRow => ({
  kind: 'vorlage',
  key: `rv-${citation}`,
  vorlage: {
    citation,
    title: `Vorlage ${citation}`,
    date,
    parliamentUrl: 'https://example.invalid',
    statementCount: null,
  } as OpenVorlage,
})

/** BGBl. I Nr. 14/2026, from Initiativantrag 667/A (RIS, read 09.11.2026). */
const law = (o: Partial<LawWithoutBegutachtung> = {}): LawWithoutBegutachtung => ({
  bgblNumber: 'BGBl. I Nr. 14/2026',
  bgblDate: '2026-03-31',
  item: { kind: 'antrag', gp: 'XXVIII', inr: 667, citation: '667/A', parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/A/667' },
  title: 'Allgemeines Sozialversicherungsgesetz u.a., Änderung',
  consultation: 'none',
  committee: null,
  decidedAt: '2026-02-25',
  ...o,
})

describe('rowOrderKey', () => {
  it('reads each kind through its own field', () => {
    expect(rowOrderKey(meRow(7, 0)).startedAt).toBe('2026-09-08')
    expect(rowOrderKey(risRow('BEGUT_1')).startedAt).toBe('2026-09-03')
  })

  it('dates a Regierungsvorlage by its Einlangen and claims no running Frist', () => {
    // Its form closes with the end of the procedure, so there is no Frist to be urgent about.
    expect(rowOrderKey(vorlageRow('594 d.B.', '2026-09-11'))).toEqual({
      active: false,
      deadline: null,
      startedAt: '2026-09-11',
      title: 'Vorlage 594 d.B.',
    })
  })

  it('reads a missing Einlangen as no date rather than as an empty string', () => {
    expect(rowOrderKey(vorlageRow('594 d.B.', '')).startedAt).toBeNull()
  })

  it('dates a law without a Begutachtung by its Kundmachung, among the closed rows', () => {
    expect(rowOrderKey(lawRow(law()))).toEqual({
      active: false,
      deadline: null,
      startedAt: '2026-03-31',
      title: 'Allgemeines Sozialversicherungsgesetz u.a., Änderung',
    })
    // Newest Kundmachung first, behind every running Frist.
    const older = lawRow(law({ bgblNumber: 'BGBl. I Nr. 6/2025', bgblDate: '2025-03-01', title: 'Älter', item: { kind: 'rv', gp: 'XXVIII', inr: 9, citation: '9 d.B.', parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/9' } }))
    const sorted = [older, meRow(1, 0), lawRow(law())].sort(compareRowsByFrist).map((r) => r.key)
    // A law that came as an Initiativantrag keeps the Antrag's key (18.12.2026, `federalLawRowKey`).
    expect(sorted).toEqual(['me-XXVIII-1', 'antrag-XXVIII-667', 'law-BGBl. I Nr. 6/2025'])
  })

  it('keeps a law behind the ranked rows under „Meiste Stellungnahmen" — nothing is counted on it', () => {
    expect([lawRow(law()), meRow(1, 0)].sort(compareRowsByStatements).map((r) => r.kind)).toEqual(['me', 'law'])
  })
})

describe('compareRowsByStatements', () => {
  const sorted = (rows: DraftListRow[]) => [...rows].sort(compareRowsByStatements).map((r) => r.key)

  it('ranks the drafts and the Anträge in two groups, each by its own count, and one without a count behind them (19.12.2026)', () => {
    const antrag = (inr: number, statementCount: number | null): DraftListRow => ({
      kind: 'antrag',
      key: `antrag-${inr}`,
      antrag: {
        kind: 'initiativantrag', gp: 'XXVIII', inr, citation: `${inr}/A`, title: `Antrag ${inr}`, date: '2026-09-01', parliamentUrl: '',
        state: 'open', bgbl: null, mergedWith: null, statementCount, statementCountState: statementCount === null ? 'failed' : 'ok', moverClubs: null,
      },
    })
    // 466 Stellungnahmen to the Nationalrat do not outrank 19 in a
    // Begutachtung: two procedures, two groups (maintainer, 19.12.2026).
    expect(sorted([meRow(1, 6), antrag(372, 466), antrag(9, null), meRow(2, 19), antrag(5, 30)])).toEqual(['me-XXVIII-2', 'me-XXVIII-1', 'antrag-372', 'antrag-5', 'antrag-9'])
  })

  it('breaks a tie of drafts and Anträge in one order, whatever order the rows came in', () => {
    // Three rows at 0: two drafts and an Antrag. A rule that broke a tie by
    // the Geschäftszahl between drafts and by date otherwise ran in a circle.
    const antrag = (inr: number, date: string): DraftListRow => ({
      kind: 'antrag',
      key: `antrag-${inr}`,
      antrag: {
        kind: 'initiativantrag', gp: 'XXVIII', inr, citation: `${inr}/A`, title: `Antrag ${inr}`, date, parliamentUrl: '',
        state: 'open', bgbl: null, mergedWith: null, statementCount: 0, statementCountState: 'ok', moverClubs: null,
      },
    })
    const rows = [meRow(5, 0), meRow(3, 0), antrag(7, '2026-10-01'), antrag(8, '2026-11-01')]
    const want = ['me-XXVIII-5', 'me-XXVIII-3', 'antrag-8', 'antrag-7']
    for (const order of [[0, 1, 2, 3], [2, 0, 3, 1], [3, 2, 1, 0], [1, 3, 0, 2]]) {
      expect(sorted(order.map((i) => rows[i]!))).toEqual(want)
    }
  })

  it('leads with the most Stellungnahmen', () => {
    expect(sorted([meRow(1, 3), meRow(2, 240), meRow(3, 12)])).toEqual([
      'me-XXVIII-2',
      'me-XXVIII-3',
      'me-XXVIII-1',
    ])
  })

  it('breaks an equal count by the newer Geschäftszahl', () => {
    // The normal case early in a period: a shelf of drafts at 0. Without the
    // tie-break the order would follow whatever order the corpus arrived in.
    expect(sorted([meRow(4, 0), meRow(9, 0)])).toEqual(['me-XXVIII-9', 'me-XXVIII-4'])
  })

  it('turned round, leads with the fewest and still keeps the unrankable half behind', () => {
    const reversed = (rows: DraftListRow[]) => [...rows].sort((a, b) => compareRowsByStatements(a, b, true)).map((r) => r.key)
    expect(reversed([risRow('BEGUT_1'), meRow(1, 3), meRow(2, 240), meRow(3, 12)])).toEqual(['me-XXVIII-1', 'me-XXVIII-3', 'me-XXVIII-2', 'ris-BEGUT_1'])
  })

  it('keeps the unrankable half behind, never interleaved at zero', () => {
    // A record without a Gegenstand publishes no Stellungnahmen count and
    // never will — sorting it in at 0 would read as "nobody cared" about two
    // thirds of the corpus.
    expect(sorted([risRow('BEGUT_1'), meRow(1, 0), vorlageRow('594 d.B.', '2026-09-11')])).toEqual([
      'me-XXVIII-1',
      'ris-BEGUT_1',
      'rv-594 d.B.',
    ])
  })

  it('orders that half among itself by the list’s own Frist order', () => {
    expect(
      sorted([
        risRow('spaet', { deadline: '2026-12-01' }),
        risRow('bald', { deadline: '2026-09-20' }),
      ]),
    ).toEqual(['ris-bald', 'ris-spaet'])
  })

  /* Every kind at once: running and closed RIS records, Vorlagen dated
   * between them. Until 22.10.2026 a RIS record and a Vorlage each sorted
   * behind the other, so the result depended on the input order, and the
   * Vorlagen tended to land behind every RIS row — past the first page. */
  const mixed = [
    meRow(1, 3),
    risRow('offen-spaet', { deadline: '2026-12-01' }),
    vorlageRow('594 d.B.', '2026-09-11'),
    risRow('zu-alt', { active: false, deadline: '2026-06-01' }),
    meRow(2, 240),
    vorlageRow('600 d.B.', '2026-10-02'),
    risRow('offen-bald', { deadline: '2026-10-20' }),
    risRow('zu-neu', { active: false, deadline: '2026-09-30' }),
  ]

  it('is antisymmetric for every pair of kinds', () => {
    const broken = mixed.flatMap((a) =>
      mixed
        .filter((b) => Math.sign(compareRowsByStatements(a, b)) !== -Math.sign(compareRowsByStatements(b, a)))
        .map((b) => `${a.key} / ${b.key}`),
    )
    expect(broken).toEqual([])
  })

  it('follows the ranked rows with the rest in the list’s own Frist order, whatever the input order', () => {
    const expected = [
      'me-XXVIII-2',
      'me-XXVIII-1',
      ...mixed.filter((r) => r.kind !== 'me').sort(compareRowsByFrist).map((r) => r.key),
    ]
    // The Vorlagen stand among the closed records by their Einlangen, as in the Frist order.
    expect(expected.slice(2)).toEqual([
      'ris-offen-bald',
      'ris-offen-spaet',
      'rv-600 d.B.',
      'ris-zu-neu',
      'rv-594 d.B.',
      'ris-zu-alt',
    ])
    // Every rotation of the list and of its reverse: one result.
    for (const base of [mixed, [...mixed].reverse()]) {
      for (let i = 0; i < base.length; i++) {
        expect(sorted([...base.slice(i), ...base.slice(0, i)])).toEqual(expected)
      }
    }
  })
})

/**
 * When a Gesetzgebungsperiode may carry „Wo am meisten mitgeredet wurde" —
 * the condition the Periodenwechsel fallback switches on.
 *
 * The states below are the measured ones, not invented: on 25.09.2026 the
 * last two Wechsel were read out of list 81, and GP XXVIII's first
 * Ministerialentwurf arrived 54 days after the period convened, its fifth
 * after 83 (GP XXVII: 15 and 20). Everything in between is a real state this
 * page was in, or would have been.
 */
describe('canRankPeriod', () => {
  const period = (...counts: number[]) => counts.map((statementCount) => ({ statementCount }))
  const full = (top: number) => period(top, 0, 0, 0, 0)

  it('ranks a period that can fill the list and has something to rank', () => {
    expect(canRankPeriod(full(846))).toBe(true)
    // One Stellungnahme anywhere is enough — the threshold is zero, not a size.
    expect(canRankPeriod(full(1))).toBe(true)
  })

  it('refuses the day of the Wechsel, when the period has no drafts at all', () => {
    // Not a thin section but NO section: the page renders it on `v-if`.
    expect(canRankPeriod([])).toBe(false)
  })

  it('refuses a period that cannot fill the list', () => {
    for (let n = 1; n < HOME_LIST_LENGTH; n++) {
      expect(canRankPeriod(period(...Array.from({ length: n }, () => 99)))).toBe(false)
    }
  })

  it('refuses five fresh Begutachtungen, which are five zeroes', () => {
    // A ranking over these ranks the item numbers, not the participation.
    expect(canRankPeriod(period(0, 0, 0, 0, 0))).toBe(false)
  })

  it('is monotone: it never takes the section back off a period', () => {
    // A period only gains drafts and Stellungnahmen, so once true, true.
    const growing = period(0, 0, 0, 0, 0)
    expect(canRankPeriod(growing)).toBe(false)
    growing[2]!.statementCount = 3
    expect(canRankPeriod(growing)).toBe(true)
    growing.push({ statementCount: 0 })
    expect(canRankPeriod(growing)).toBe(true)
  })
})

/**
 * The merge three places wrote for themselves until 03.10.2026: the
 * homepage's open list, `/entwuerfe`, the full-text hits.
 */
describe('draftRows', () => {
  const me = meRow(7, 3)
  const ris = risRow('BEGUT_1')
  const rv = vorlageRow('594 d.B.', '2026-09-11')
  const unwrap = (r: DraftListRow) =>
    (r.kind === 'me' ? r.draft : r.kind === 'ris' ? r.item : r.kind === 'vorlage' ? r.vorlage : r.kind === 'law' ? r.law : r.kind === 'antrag' ? r.antrag : r.kind === 'treaty' ? r.treaty : r.kind === 'landAntrag' ? r.antrag : r.item)

  it('keys each kind the way the entry it becomes is keyed', () => {
    const rows = draftRows([unwrap(me) as DraftSummary], [unwrap(ris) as RisConsultation], [unwrap(rv) as OpenVorlage])
    expect(rows.map((r) => r.key)).toEqual(['me-XXVIII-7', 'ris-BEGUT_1', 'rv-594 d.B.'])
    expect(rows.map((r) => r.kind)).toEqual(['me', 'ris', 'vorlage'])
  })

  it('keys a law by its Kundmachung, one that came as an Antrag by the Antrag, after every other kind', () => {
    const rows = draftRows([], [], [], [], [law()])
    expect(rows).toEqual([{ kind: 'law', key: 'antrag-XXVIII-667', law: law() }])
    expect(federalLawRowKey({ bgblNumber: 'BGBl. I Nr. 6/2025', item: { kind: 'rv', gp: 'XXVIII', inr: 9 } } as never)).toBe('law-BGBl. I Nr. 6/2025')
  })

  it('leaves the order to the caller and the Vorlagen optional', () => {
    const rows = draftRows([], [unwrap(ris) as RisConsultation])
    expect(rows).toHaveLength(1)
    expect(rows[0]).toEqual(ris)
  })

  it('sorts the merged rows by Frist through each kind\'s own key', () => {
    const soon = risRow('BALD', { deadline: '2026-09-20', title: 'Bald' })
    const later = meRow(9, 0, { deadline: '2026-11-30' })
    const closed = meRow(1, 99, { active: false, deadline: '2025-01-01' })
    const sorted = draftRows(
      [unwrap(closed) as DraftSummary, unwrap(later) as DraftSummary],
      [unwrap(soon) as RisConsultation],
    ).sort(compareRowsByFrist)
    expect(sorted.map((r) => r.key)).toEqual(['ris-BALD', 'me-XXVIII-9', 'me-XXVIII-1'])
  })
})

describe('rowDay — the day a span of the reader\'s own cuts by (18.11.2026)', () => {
  it('dates a RIS record by its start, else the end of its Frist', () => {
    const ris = (startedAt: string | null, deadline: string | null) =>
      ({ kind: 'ris', key: 'r', item: { startedAt, deadline } } as unknown as DraftListRow)
    expect(rowDay(ris('2026-11-10', '2026-12-10'))).toBe('2026-11-10')
    expect(rowDay(ris(null, '2026-12-10'))).toBe('2026-12-10')
    expect(rowDay(ris(null, null))).toBeNull()
  })

  it('dates a Land draft as the server places it in a period', () => {
    const land = (item: object) => ({ kind: 'land', key: 'l', item } as unknown as DraftListRow)
    expect(rowDay(land({ startedAt: '2026-11-10', deadline: '2026-12-10' }))).toBe('2026-11-10')
    expect(rowDay(land({ startedAt: null, deadline: null, placedAt: '2026-11-12' }))).toBe('2026-11-12')
  })

  it('dates every other row as the order does', () => {
    const me = { kind: 'me', key: 'm', draft: { active: true, deadline: '2026-12-01', arrivedAt: '2026-11-11', title: 'x' } } as unknown as DraftListRow
    expect(rowDay(me)).toBe(rowOrderKey(me).startedAt)
    expect(rowDay(me)).toBe('2026-11-11')
  })
})

describe('compareRowsAtStation — a station\'s tab orders by the day the row reached it (18.12.2026)', () => {
  /* The Bundesgesetzblatt tab of 18.12.2026: Verordnungen sorted by their
     Fristende stood beside laws sorted by their Kundmachung, so 17.12. stood
     below 24.11. */
  const verordnung = (key: string, deadline: string, datum: string) =>
    ({ kind: 'ris', key, item: { active: false, startedAt: '2026-01-01', deadline, title: key, outcome: { state: 'kundgemacht', nummer: 'x', datum } } } as unknown as DraftListRow)
  const law = (key: string, bgblDate: string) =>
    ({ kind: 'law', key, law: { title: key, bgblDate } } as unknown as DraftListRow)
  const me = (key: string, deadline: string, chain: object) =>
    ({ kind: 'me', key, draft: { active: false, deadline, arrivedAt: '2026-01-01', title: key, chain } } as unknown as DraftListRow)
  const rows = [
    law('gesetz-0212', '2026-12-02'),
    verordnung('vo-2411', '2026-06-30', '2026-11-24'),
    verordnung('vo-1712', '2026-03-31', '2026-12-17'),
    me('me-1011', '2026-09-01', { station: 'bgbl', bgblDate: '2026-10-11' }),
    verordnung('vo-0611', '2026-08-15', '2026-11-06'),
  ]

  it('orders the gazette\'s rows by their Kundmachung, newest first', () => {
    expect([...rows].sort(compareRowsAtStation('bgbl')).map((r) => r.key))
      .toEqual(['vo-1712', 'gesetz-0212', 'vo-2411', 'vo-0611', 'me-1011'])
  })

  it('turns round when reversed', () => {
    expect([...rows].sort((a, b) => compareRowsAtStation('bgbl')(a, b, true)).map((r) => r.key))
      .toEqual(['me-1011', 'vo-0611', 'vo-2411', 'gesetz-0212', 'vo-1712'])
  })

  it('orders Parliament\'s rows by the Beschluss, and keeps an undated one by its Frist', () => {
    const decided = me('beschluss-1205', '2026-01-10', { station: 'parlament', decidedAt: '2026-12-05' })
    const sentBack = me('zurueck', '2026-11-20', { station: 'parlament', decidedAt: null })
    const earlier = me('beschluss-1001', '2026-09-30', { station: 'parlament', decidedAt: '2026-10-01' })
    expect([earlier, sentBack, decided].sort(compareRowsAtStation('parlament')).map((r) => r.key))
      .toEqual(['beschluss-1205', 'zurueck', 'beschluss-1001'])
  })

  it('leaves open rows first, nearest Frist on top', () => {
    const open = { kind: 'me', key: 'offen', draft: { active: true, deadline: '2026-12-30', arrivedAt: '2026-12-01', title: 'offen', chain: null } } as unknown as DraftListRow
    expect([...rows, open].sort(compareRowsAtStation('bgbl'))[0]!.key).toBe('offen')
  })
})

describe('compareRowsForStations — one rule for the list and its previews (18.12.2026)', () => {
  const law = (key: string, bgblDate: string) => ({ kind: 'law', key, law: { title: key, bgblDate } } as unknown as DraftListRow)
  const verordnung = (key: string, deadline: string, datum: string) =>
    ({ kind: 'ris', key, item: { active: false, startedAt: '2026-01-01', deadline, title: key, outcome: { state: 'kundgemacht', nummer: 'x', datum } } } as unknown as DraftListRow)
  const rows = [law('gesetz-0212', '2026-12-02'), verordnung('vo-1712', '2026-03-31', '2026-12-17')]

  it('takes a station tab\'s order for one station, the Frist\'s otherwise', () => {
    expect([...rows].sort(compareRowsForStations(['bgbl'])).map((r) => r.key)).toEqual(['vo-1712', 'gesetz-0212'])
    for (const st of [[], ['begutachtung'], ['rv', 'bgbl']] as const) {
      expect([...rows].sort(compareRowsForStations(st)).map((r) => r.key)).toEqual(['gesetz-0212', 'vo-1712'])
    }
  })

  it('orders the uncounted block under „Meiste Stellungnahmen" as the tab does', () => {
    const order = compareRowsForStations(['bgbl'])
    expect([...rows].sort((a, b) => compareRowsByStatements(a, b, false, order)).map((r) => r.key)).toEqual(['vo-1712', 'gesetz-0212'])
  })
})
