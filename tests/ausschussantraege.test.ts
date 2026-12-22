/**
 * The committee's own motions as rows of `/api/antraege` (22.12.2026,
 * maintainer's decision; `docs/decisions/lists.md`, „A committee's motion
 * is a row in every state"): their law, their row, their route, the second
 * round that keeps the open ones, the count line and the gap sentences.
 */
import { describe, expect, it } from 'vitest'
import type { AntragRow, DraftSummary, OpenVorlage } from '../shared/types'
import { committeeMotionRowOf, committeeMotionsOf, classifyAntrag } from '../server/utils/parliament/antraege'
import { mapItemRow } from '../server/utils/parliament/list101'
import { committeeMotionsOfRecord, pickBgblIForItem } from '../server/utils/ris/bgblVorlage'
import type { BgblRecord } from '../server/utils/ris/bgblJoin'
import { afterMovingMeasuredOf } from '../shared/utils/antragAfterMoving'
import { ALL_ARTS, antragGapNotes, antragRowsOf, antragStandsIn, antraegeAtStations, draftCountLineDe, type ArtView } from '../app/utils/draftFilters'
import { antragMoversDe, antragMoversGapDe, moverAdmitsAntrag, MOVERS_NONE } from '../app/utils/movers'
import { viewOfAntrag } from '../app/utils/entryView'
import { antragHaystack } from '../shared/utils/searchHaystack'
import { BUND_BLOCKS_DE, bundDecidedRows, type OpenAntraege } from '../app/utils/levelPages'

const motion = (inr: number, over: Partial<AntragRow> = {}): AntragRow => ({
  kind: 'ausschussantrag', gp: 'XXVIII', inr, citation: `${inr} d.B.`, title: `Ausschussantrag ${inr}`, moverClubs: null,
  committee: 'Sozialausschuss', date: '2026-12-10', parliamentUrl: '', state: 'decided', bgbl: null, mergedWith: null,
  statementCount: null, statementCountState: 'unasked', ...over,
})
const antrag = (inr: number, over: Partial<AntragRow> = {}): AntragRow => ({
  kind: 'initiativantrag', gp: 'XXVIII', inr, citation: `${inr}/A`, title: `Antrag ${inr}`, moverClubs: ['NEOS', 'ÖVP', 'SPÖ'],
  date: '2026-12-10', parliamentUrl: '', state: 'decided', bgbl: null, mergedWith: null, statementCount: 0, statementCountState: 'ok', ...over,
})
const V = (o: Partial<ArtView>): ArtView => ({ ...ALL_ARTS, ...o })

describe('the law of a committee\'s motion', () => {
  const record = (over: Partial<BgblRecord>): BgblRecord => ({
    teil: 'Teil1', gp: 'XXVIII', datum: '2026-06-01', regierungsvorlagen: [], initiativantraege: [], ausschussberichte: [], ...over,
  } as BgblRecord)

  it('is the Kundmachung that names its d.B. number as the Ausschussbericht, the earliest one', () => {
    const records = [
      record({ nummer: 'BGBl. I Nr. 70/2026', datum: '2026-07-01', ausschussberichte: [554] }),
      record({ nummer: 'BGBl. I Nr. 80/2026', datum: '2026-08-01', ausschussberichte: [554] }),
      record({ nummer: 'BGBl. I Nr. 5/2026', ausschussberichte: [9], regierungsvorlagen: [12] }),
    ]
    const motion = (inr: number) => ({ ityp: 'I' as const, inr, committeeMotion: true })
    expect(pickBgblIForItem(records, 'XXVIII', motion(554))?.nummer).toBe('BGBl. I Nr. 70/2026')
    expect(pickBgblIForItem(records, 'XXVIII', motion(755))).toBeNull()
    // Asked as a Vorlage, the motion's number finds nothing: RIS never files a committee's motion there.
    expect(pickBgblIForItem(records, 'XXVIII', { ityp: 'I', inr: 554 })).toBeNull()
    // A record that names a Vorlage files its report on that Vorlage, never a motion of the committee.
    expect(pickBgblIForItem(records, 'XXVIII', motion(9))).toBeNull()
    expect(committeeMotionsOfRecord(records[2]!)).toEqual([])
    // Another period, another Teil: no law of this motion.
    expect(pickBgblIForItem([record({ gp: 'XXVII', ausschussberichte: [554] }), record({ teil: 'Teil2', ausschussberichte: [554] } as never)], 'XXVIII', motion(554))).toBeNull()
  })
})

describe('a committee\'s motion as a row of the answer', () => {
  // List 101's row of 745 d.B. as read on 22.12.2026: erledigt, third reading carried.
  const raw = Array.from({ length: 36 }, () => null as unknown)
  Object.assign(raw, { 0: 'XXVIII', 2: 745, 6: 'Buchführungsgrenzen-Anpassungsgesetz – BuAnpG', 7: '745 d.B.', 8: 20261210, 10: '5', 11: 'BUA', 14: '/gegenstand/XXVIII/I/745', 31: '1' })
  const row = mapItemRow(raw)

  it('reads the vote from list 101 and is decided by the Initiativanträge\' rule', () => {
    expect(row.voteCarried).toBe(true)
    expect(classifyAntrag(row, { running: true, promulgated: false })).toBe('decided')
    expect(classifyAntrag(row, { running: true, promulgated: true })).toBe('promulgated')
  })

  it('carries its committee, no Klubs and no count of its own', () => {
    const r = committeeMotionRowOf(row, 'decided', null, undefined, 'Finanzausschuss')
    expect(r).toMatchObject({ kind: 'ausschussantrag', citation: '745 d.B.', moverClubs: null, committee: 'Finanzausschuss', statementCount: null, statementCountState: 'unasked', bgbl: null })
    expect(committeeMotionRowOf(row, 'decided', null, undefined, null)).not.toHaveProperty('committee')
  })

  it('leaves an open one to the second round, keeps one unread at the weakest state, and gives a decided one its line', () => {
    const inHouse = { ...row, inr: 365, citation: '365 d.B.', status: '3', voteCarried: false }
    const reading = (filingOpen: boolean) => ({ filingOpen, outcome: null, mergedWith: null, committee: 'Wirtschaftsausschuss' })
    const line = { kind: 'noLaterText' } as const
    const rows = (readings: [number, ReturnType<typeof reading>][]) => committeeMotionsOf([row, inHouse], {
      running: true,
      bgblOf: new Map(),
      readings: new Map(readings),
      afterMovingOf: (inr) => (inr === 745 ? line : null),
    })
    // Open by its own record: the second round's row, not this answer's.
    expect(rows([[365, reading(true)]]).map((r) => r.citation)).toEqual(['745 d.B.'])
    // Its record not read in time: „in Behandlung", never dropped.
    expect(rows([]).map((r) => [r.citation, r.state])).toEqual([['745 d.B.', 'decided'], ['365 d.B.', 'pending-unverified']])
    // Read and closed: in the house, with its committee.
    expect(rows([[365, reading(false)]])[1]).toMatchObject({ state: 'pending', committee: 'Wirtschaftsausschuss' })
    // Only a decided or promulgated one carries the line.
    expect(rows([])[0]!.afterMoving).toBe(line)
    expect(rows([])[1]).not.toHaveProperty('afterMoving')
  })
})

describe('a committee\'s motion\'s row in the list', () => {
  it('names its kind, its page and its committee, and leaves the count empty', () => {
    const v = viewOfAntrag(motion(745))
    expect(v.kindLabel).toBe('Ausschussantrag')
    expect(v.citation).toBe('745 d.B.')
    expect(v.to).toBe('/entwuerfe/XXVIII/ausschussantrag/745')
    expect(v.key).toBe('ausschussantrag-XXVIII-745')
    expect(v.movers).toBe('eingebracht vom Sozialausschuss')
    expect(v.participation).toEqual({ kind: 'unasked' })
    expect(antragMoversDe(motion(745, { committee: undefined }))).toBe('eingebracht von einem Ausschuss')
    expect(antragHaystack(motion(745))).toContain('Sozialausschuss')
  })

  it('stands under „Ausschüsse", never under „Klubs" alone, and a Klub set does not narrow it', () => {
    expect(antragRowsOf(ALL_ARTS, 'ausschussantrag')).toBe(true)
    expect(antragRowsOf(V({ weg: ['ausschuesse'] }), 'ausschussantrag')).toBe(true)
    expect(antragRowsOf(V({ weg: ['klubs'] }), 'ausschussantrag')).toBe(false)
    expect(antragRowsOf(V({ weg: ['ausschuesse'] }), 'initiativantrag')).toBe(false)
    expect(antragStandsIn(V({ weg: ['ausschuesse'] }), motion(1), null, 'known')).toBe(true)
    expect(moverAdmitsAntrag('NEOS, ÖVP, SPÖ', motion(1))).toBe(true)
    expect(moverAdmitsAntrag(MOVERS_NONE, motion(1))).toBe(true)
    // It has no Klubs to read: never counted as unread.
    expect(antragMoversGapDe([motion(1)])).toBeNull()
  })

  it('is the second round\'s row while that lists it, and a draft\'s where the draft names it', () => {
    const open = [{ citation: '365 d.B.' }] as Pick<OpenVorlage, 'citation'>[]
    const items = [motion(365, { state: 'pending-unverified' }), motion(684), antrag(365)]
    const draft = { active: false, chain: { motionCitation: '684 d.B.', motionRoute: 'ausschussantrag' } } as unknown as DraftSummary
    expect(antraegeAtStations(items, [], 'all', [draft], open).map((a) => a.citation)).toEqual(['365/A'])
  })
})

describe('the count line and the gap sentences', () => {
  it('counts the committee\'s motions as Ausschussanträge, with the open ones where theirs is plain', () => {
    const base = { me: null, ris: null, laterStationsOnly: false, antraege: 2 } as const
    expect(draftCountLineDe({ ...base, vorlagen: [], ausschussantraege: 3 }).shown).toContain('3 Ausschussanträge')
    const open = [{ kind: 'ausschussantrag', consultation: { kind: 'unknown' } }] as never
    expect(draftCountLineDe({ ...base, vorlagen: open, ausschussantraege: 3 }).shown).toContain('4 Ausschussanträge')
    const none = [{ kind: 'ausschussantrag', consultation: { kind: 'none' } }] as never
    const line = draftCountLineDe({ ...base, vorlagen: none, ausschussantraege: 3 }).shown
    expect(line).toContain('1 Ausschussantrag ohne Begutachtung')
    expect(line).toContain('3 Ausschussanträge')
    expect(line).toContain('2 Initiativanträge')
  })

  it('names the kinds the view holds while they load or fail', () => {
    const base = { me: null, ris: null, laterStationsOnly: false, vorlagen: [] } as const
    expect(draftCountLineDe({ ...base, antraege: 'failed', antraegeKinds: ['initiativantrag', 'ausschussantrag'] }).shown).toMatch(/die Initiativ- und Ausschussanträge sind gerade nicht abrufbar/i)
    expect(draftCountLineDe({ ...base, antraege: 'pending', antraegeKinds: ['ausschussantrag'] }).pending).toMatch(/die Ausschussanträge werden noch geladen/i)
  })

  it('says each kind\'s unread flag in its own word, and an item list that failed', () => {
    expect(antragGapNotes({ bgblUnread: false, items: [{ state: 'pending-unverified', kind: 'initiativantrag' }, { state: 'pending-unverified', kind: 'ausschussantrag' }] }, ['initiativantrag', 'ausschussantrag'])).toEqual([
      'Gerade nicht abrufbar: ob eine Stellungnahme möglich ist, bei 1 Initiativantrag und 1 Ausschussantrag.',
    ])
    expect(antragGapNotes({ bgblUnread: false, committeeMotionsUnread: true, items: [] }, ['ausschussantrag'])).toEqual([
      'Gerade nicht abrufbar: die Ausschussanträge, zu denen keine Stellungnahme mehr möglich ist.',
    ])
  })

  it('dates the count by the earliest of the period\'s runs', () => {
    const run = (measured: string) => ({ measured, entries: {} })
    expect(afterMovingMeasuredOf({ initiativantrag: run('2026-12-18'), ausschussantrag: run('2026-12-22') })).toBe('2026-12-18')
    expect(afterMovingMeasuredOf({ initiativantrag: run('2026-12-22'), ausschussantrag: run('2026-12-18') })).toBe('2026-12-18')
    expect(afterMovingMeasuredOf({ initiativantrag: run('2026-12-18') })).toBe('2026-12-18')
    expect(afterMovingMeasuredOf(undefined)).toBeNull()
  })
})

describe('/bund\'s block of decided motions', () => {
  const answer = (decided: AntragRow[], committeeMotionsUnread: boolean): OpenAntraege => ({
    // A counted period: what the block says of a row without its line is
    // `afterMovingGapNotes`'s (antragAfterMoving.test.ts, levelPages.test.ts).
    gp: 'XXVIII', items: [], notes: [], promulgated: [], decided, bgblUnread: false, committeeMotionsUnread, afterMovingMeasured: '2026-12-18',
  })

  it('holds both kinds, the newest Einlangen first', () => {
    const rows = bundDecidedRows({ state: 'ready', data: answer([antrag(1203, { date: '2026-11-18' }), motion(817, { date: '2026-12-07' })], false) })
    expect(rows.rows.map((r) => r.citation)).toEqual(['817 d.B.', '1203/A'])
    expect(rows.notes).toEqual([])
  })

  it('says the committee\'s motions are missing where the item list was not read, rows or not', () => {
    const note = 'Gerade nicht abrufbar: die Ausschussanträge, zu denen keine Stellungnahme mehr möglich ist.'
    expect(bundDecidedRows({ state: 'ready', data: answer([antrag(1203)], true) }).notes).toEqual([note])
    expect(bundDecidedRows({ state: 'ready', data: answer([], true) })).toMatchObject({ rows: [], notes: [note] })
  })

  it('links the list with both kinds of motion ticked', () => {
    expect(BUND_BLOCKS_DE.enacted.decided.to).toContain('wer=klubs&wer=ausschuesse')
    expect(BUND_BLOCKS_DE.enacted.decided.newProvisions.to).toContain('wer=klubs&wer=ausschuesse')
  })
})
