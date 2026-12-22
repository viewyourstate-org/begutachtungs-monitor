import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AfterMoving } from '../shared/utils/antragAfterMoving'
import { ANTRAG_AFTER_MOVING } from '../server/utils/parliament/antragAfterMovingFile'

/**
 * `/api/antraege` and „Gesetzestext seit der Einbringung" (22.12.2026): the
 * file's entry where it holds one, the live count only where it does not
 * and only in a period it counts, and a count that did not come leaves the
 * row null. Parliament, RIS and the live count are mocked.
 */

vi.stubGlobal('defineCachedFunction', (fn: unknown) => fn)
vi.stubGlobal('DERIVED_CACHE', '/derived')

const LIVE: AfterMoving = { kind: 'compared', to: 'plenum', unitsMoved: 2, unitsNow: 5, inserted: 3, changed: 0, editorial: 0, removed: 0, lawsDropped: 0, lawsAdded: 0, insertedBy: { ausschuss: 3, plenum: 0 }, unit: 'anweisung' }

const state = {
  rows: [] as unknown[],
  /** The period's items (list 101): the committee's motions among them. */
  items: [] as unknown[],
  /** Antrag numbers whose live count fails (a source did not answer). */
  failing: new Set<number>(),
  /** Records by Antrag number; an Antrag without one throws, as a source that did not answer. */
  records: new Map<number, string>(),
  /** Antrag numbers whose live count never answers. */
  hanging: new Set<number>(),
}

vi.mock('../server/utils/parliament/drafts', () => ({
  getCurrentGp: vi.fn(async () => 'XXVIII'),
  getAntraegeForGp: vi.fn(async () => state.rows),
  getItemsForGp: vi.fn(async () => state.items),
  getGegenstand: vi.fn(async (_gp: string, _ityp: string, inr: number) => {
    const description = state.records.get(inr)
    if (description === undefined) throw new Error('not answered')
    return { content: { status: { description } } }
  }),
}))
vi.mock('../server/utils/ris/bgblService', () => ({ getBgblTeil1Year: vi.fn(async () => []) }))
vi.mock('../server/utils/parliament/stationMap', () => ({ getStationMapForGp: vi.fn(async () => ({})) }))
vi.mock('../server/utils/parliament/antragStatementCounts', () => ({ getAntragStatementCounts: vi.fn(async () => ({ tooMany: false, counts: {} })) }))
vi.mock('../server/utils/parliament/antragAfterMovingLive', () => ({
  countAfterMovingLive: vi.fn((_gp: string, _kind: string, inr: number) => state.hanging.has(inr)
    ? new Promise(() => {})
    : Promise.resolve(state.failing.has(inr) ? null : { fact: LIVE, on: '2026-12-22' })),
}))

const { getAntraege } = await import('../server/utils/parliament/antraegeService')
const { countAfterMovingLive } = vi.mocked(await import('../server/utils/parliament/antragAfterMovingLive'))

/** A row of list 101 whose vote carried in an ended period: decided without a record to read. */
const decided = (gp: string, inr: number) => ({ gp, inr, citation: `${inr}/A`, title: 'T', date: '2022-01-01', status: '5', parliamentUrl: '', voteCarried: true, moverClubs: null })

const XXVII = ANTRAG_AFTER_MOVING.XXVII!.initiativantrag!
const filed = Number(Object.keys(XXVII.entries)[0])
const notFiled = 999_999

/** A row erledigt without a carried vote: only its record tells whether it was decided. */
const erledigt = (gp: string, inr: number) => ({ ...decided(gp, inr), voteCarried: false })
/** A committee's motion of list 101 whose vote carried in an ended period. */
const motion = (gp: string, inr: number) => ({ ...decided(gp, inr), citation: `${inr} d.B.`, doktyp: 'BUA', vhg: '' })

beforeEach(() => {
  state.items = []
  state.failing.clear()
  state.records.clear()
  state.hanging.clear()
  countAfterMovingLive.mockClear()
})

describe('getAntraege: the file for the past, live for the rest', () => {
  it('takes the file\'s entry where it holds one, and counts live only where it does not', async () => {
    state.rows = [decided('XXVII', filed), decided('XXVII', notFiled)]
    const r = await getAntraege('XXVII')
    expect(countAfterMovingLive.mock.calls.map((c) => c[2])).toEqual([notFiled])
    const byInr = new Map(r.items.map((a) => [a.inr, a]))
    expect(byInr.get(filed)!.afterMoving).toEqual(XXVII.entries[String(filed)])
    expect(byInr.get(filed)!.afterMovingCountedOn).toBeUndefined()
    expect(byInr.get(notFiled)!.afterMoving).toEqual(LIVE)
    expect(byInr.get(notFiled)!.afterMovingCountedOn).toBe('2026-12-22')
    expect(r.afterMovingMeasured).toBe(XXVII.measured)
  })

  it('leaves the row without a fact where the live count did not come', async () => {
    state.rows = [decided('XXVII', notFiled)]
    state.failing.add(notFiled)
    const [row] = (await getAntraege('XXVII')).items
    expect(row!.afterMoving).toBeNull()
    expect(row!.afterMovingCountedOn).toBeUndefined()
  })

  it('counts nothing live in a period the file does not hold', async () => {
    state.rows = [decided('XXV', 5)]
    const r = await getAntraege('XXV')
    expect(countAfterMovingLive).not.toHaveBeenCalled()
    expect(r.items[0]!.afterMoving).toBeNull()
    expect(r.afterMovingMeasured).toBeNull()
  })

  it('counts an Antrag its record shows decided once the record is read, and none whose record did not come', async () => {
    state.rows = [erledigt('XXVII', notFiled), erledigt('XXVII', notFiled + 1)]
    state.records.set(notFiled, 'Beschlossen im Nationalrat')
    const r = await getAntraege('XXVII')
    expect(countAfterMovingLive.mock.calls.map((c) => c[2])).toEqual([notFiled])
    const byInr = new Map(r.items.map((a) => [a.inr, a]))
    expect(byInr.get(notFiled)!.state).toBe('decided')
    expect(byInr.get(notFiled)!.afterMoving).toEqual(LIVE)
    expect(byInr.get(notFiled + 1)!.afterMoving).toBeUndefined()
  })

  it('answers without a count that does not come in time', async () => {
    vi.useFakeTimers()
    try {
      state.rows = [decided('XXVII', notFiled), decided('XXVII', notFiled + 1)]
      state.hanging.add(notFiled)
      const pending = getAntraege('XXVII')
      await vi.advanceTimersByTimeAsync(7_000)
      const byInr = new Map((await pending).items.map((a) => [a.inr, a]))
      expect(byInr.get(notFiled)!.afterMoving).toBeNull()
      expect(byInr.get(notFiled + 1)!.afterMoving).toEqual(LIVE)
    } finally {
      vi.useRealTimers()
    }
  })

  it('counts a decided committee\'s motion the file holds nothing for as its own kind, read or not', async () => {
    state.rows = []
    state.items = [motion('XXVII', 888_881), motion('XXVII', 888_882)]
    state.records.set(888_881, 'Beschlossen im Nationalrat')
    const r = await getAntraege('XXVII')
    expect(countAfterMovingLive.mock.calls.map((c) => [c[1], c[2]])).toEqual([['ausschussantrag', 888_881], ['ausschussantrag', 888_882]])
    const rows = r.items.filter((a) => a.kind === 'ausschussantrag')
    expect(rows.map((a) => [a.inr, a.afterMoving, a.afterMovingCountedOn])).toEqual([[888_882, LIVE, '2026-12-22'], [888_881, LIVE, '2026-12-22']])
  })
})
