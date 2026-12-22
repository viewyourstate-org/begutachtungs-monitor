import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { LawDiffResponse, LawStationId, ProcedureRoot } from '../shared/types'
import { afterMovingOf } from '../shared/utils/antragAfterMoving'
import { afterMovingFromOutcomes, afterMovingLiveKey, outcomeOfDiff, toShared } from '../server/utils/parliament/antragAfterMovingOutcome'

/**
 * „Gesetzestext seit der Einbringung" counted live (22.12.2026,
 * `server/utils/parliament/antragAfterMovingLive.ts`): the steps the script
 * and the list share, the cache's key and what it keeps. The comparison
 * (`getRootLawDiff`) is mocked; nothing here asks a source.
 */

/** The cached function's options, as the module declares them. */
let cacheOptions: { getKey?: (...a: never[]) => string; validate?: (e: { value?: unknown; mtime?: number }) => boolean; name?: string } = {}
vi.stubGlobal('defineCachedFunction', (fn: unknown, opts: typeof cacheOptions) => {
  cacheOptions = opts
  return fn
})

const diffs = new Map<string, LawDiffResponse | Error>()
const calls: string[] = []
vi.mock('../server/utils/diff/lawDiffService', () => ({
  getRootLawDiff: vi.fn(async (_root: ProcedureRoot, from: LawStationId, to: LawStationId) => {
    calls.push(`${from}>${to}`)
    const d = diffs.get(`${from}>${to}`)
    if (!d || d instanceof Error) throw d ?? new Error('not mocked')
    return d
  }),
}))

const { countAfterMovingLive, measureAfterMoving } = await import('../server/utils/parliament/antragAfterMovingLive')

const STATIONS = [
  { id: 'antrag', comparable: true },
  { id: 'ausschuss', comparable: true },
  { id: 'plenum', comparable: true },
] as LawDiffResponse['stations']

function diff(from: LawStationId, to: LawStationId, o: { total: number; inserted: number; removed?: number; ids?: string[] } | { reason: string; stations?: LawDiffResponse['stations'] }): LawDiffResponse {
  const base = {
    gp: 'XXVIII', inr: 900, from, to, fromDocument: null, toDocument: null, fromSource: null, toSource: null,
    lawsOnlyInTo: [], lawsOnlyInFrom: [], lawsOutsideDraft: [], addedLaws: [], droppedLaws: [],
    bundledWithOtherDrafts: false, otherDrafts: [], largerAct: null,
  }
  if ('reason' in o) {
    return { ...base, available: false, unavailableReason: o.reason, stations: o.stations ?? STATIONS, stats: { total: 0, unchanged: 0, changed: 0, editorial: 0, inserted: 0, removed: 0 }, units: [] } as unknown as LawDiffResponse
  }
  const ids = o.ids ?? Array.from({ length: o.total }, (_, i) => `Z${i + 1}`)
  const removed = o.removed ?? 0
  return {
    ...base,
    available: true,
    unavailableReason: null,
    stations: STATIONS,
    stats: { total: o.total, unchanged: o.total - o.inserted - removed, changed: 0, editorial: 0, inserted: o.inserted, removed },
    units: ids.map((id, i) => ({ id, change: i < o.inserted ? 'inserted' : 'unchanged' })),
  } as unknown as LawDiffResponse
}

const NO_BGBL = 'Noch nicht kundgemacht.'

beforeEach(() => {
  diffs.clear()
  calls.length = 0
})

describe('measureAfterMoving: the steps the script and the list share', () => {
  it('compares the text as moved with each later station, then the committee\'s with the plenary\'s', async () => {
    diffs.set('antrag>ausschuss', diff('antrag', 'ausschuss', { total: 5, inserted: 3 }))
    diffs.set('antrag>plenum', diff('antrag', 'plenum', { total: 6, inserted: 4 }))
    diffs.set('antrag>bgbl', diff('antrag', 'bgbl', { reason: NO_BGBL }))
    diffs.set('ausschuss>plenum', diff('ausschuss', 'plenum', { total: 6, inserted: 1 }))
    const m = await measureAfterMoving({ gp: 'XXVIII', ityp: 'A', inr: 900 }, false)
    expect(calls).toEqual(['antrag>ausschuss', 'antrag>plenum', 'antrag>bgbl', 'ausschuss>plenum'])
    // The same fact the shared rule gives from the outcomes, as the script's file holds it.
    expect(m.fact).toEqual(afterMovingOf(
      { ausschuss: toShared(m.at.ausschuss), plenum: toShared(m.at.plenum), bgbl: toShared(m.at.bgbl) },
      toShared(m.committeeToPlenary!),
    ))
    expect(m.fact).toMatchObject({ kind: 'compared', to: 'plenum', unitsMoved: 2, unitsNow: 6, inserted: 4, insertedBy: { ausschuss: 3, plenum: 1 } })
  })

  it('asks no committee-to-plenary pair where the committee published no changed text', async () => {
    diffs.set('antrag>ausschuss', diff('antrag', 'ausschuss', { reason: 'Kein Ausschusstext.', stations: STATIONS.filter((s) => s.id !== 'ausschuss') }))
    diffs.set('antrag>plenum', diff('antrag', 'plenum', { total: 4, inserted: 2 }))
    diffs.set('antrag>bgbl', diff('antrag', 'bgbl', { reason: NO_BGBL }))
    const m = await measureAfterMoving({ gp: 'XXVIII', ityp: 'A', inr: 900 }, false)
    expect(calls).not.toContain('ausschuss>plenum')
    expect(m.committeeToPlenary).toBeNull()
    expect(m.fact).toMatchObject({ kind: 'compared', insertedBy: { ausschuss: 0, plenum: 2 } })
  })

  it('moves a committee\'s motion as its own text, with no committee step after it', async () => {
    diffs.set('rv>plenum', diff('rv', 'plenum', { total: 6, inserted: 2 }))
    diffs.set('rv>bgbl', diff('rv', 'bgbl', { reason: NO_BGBL }))
    const m = await measureAfterMoving({ gp: 'XXVIII', ityp: 'I', inr: 817 }, false)
    expect(calls).toEqual(['rv>plenum', 'rv>bgbl'])
    expect(m.at.ausschuss).toMatchObject({ kind: 'absent' })
    expect(m.committeeToPlenary).toBeNull()
    expect(m.fact).toMatchObject({ kind: 'compared', to: 'plenum', inserted: 2, insertedBy: { ausschuss: 0, plenum: 2 } })
  })

  it('writes a promulgated motion whose record links no later text as a gap, never „no later text"', async () => {
    const absent = { reason: 'Kein späterer Text.', stations: STATIONS.filter((s) => s.id === 'antrag') }
    for (const to of ['ausschuss', 'plenum', 'bgbl'] as const) diffs.set(`antrag>${to}`, diff('antrag', to, absent))
    expect((await measureAfterMoving({ gp: 'XXVII', ityp: 'A', inr: 900 }, false)).fact).toEqual({ kind: 'noLaterText' })
    expect((await measureAfterMoving({ gp: 'XXVII', ityp: 'A', inr: 900 }, true)).fact).toMatchObject({ kind: 'gap', reason: expect.stringMatching(/^Nicht lesbar: der Text der Kundmachung/) })
  })

  it('gives no fact where a source did not answer', async () => {
    diffs.set('antrag>ausschuss', diff('antrag', 'ausschuss', { total: 5, inserted: 3 }))
    diffs.set('antrag>plenum', new Error('502'))
    diffs.set('antrag>bgbl', diff('antrag', 'bgbl', { reason: NO_BGBL }))
    const m = await measureAfterMoving({ gp: 'XXVIII', ityp: 'A', inr: 900 }, false)
    expect(m.at.plenum).toMatchObject({ kind: 'error' })
    expect(m.fact).toBeNull()
  })
})

describe('outcomeOfDiff', () => {
  it('tells a station that does not exist from one whose text could not be compared', () => {
    expect(outcomeOfDiff(diff('antrag', 'bgbl', { reason: NO_BGBL }), 'antrag', 'bgbl')).toEqual({ kind: 'absent', reason: NO_BGBL })
    const pdf = [{ id: 'antrag', comparable: true }, { id: 'plenum', comparable: false }] as LawDiffResponse['stations']
    expect(outcomeOfDiff(diff('antrag', 'plenum', { reason: 'Nur PDF.', stations: pdf }), 'antrag', 'plenum')).toEqual({ kind: 'pdf', reason: 'Nur PDF.' })
    expect(outcomeOfDiff(diff('antrag', 'plenum', { reason: 'Kein Antragstext.', stations: pdf.slice(1) }), 'antrag', 'plenum')).toEqual({ kind: 'unreadable', reason: 'Kein Antragstext.' })
  })

  it('maps onto the fact as the shared rule reads it', () => {
    const o = outcomeOfDiff(diff('antrag', 'bgbl', { total: 4, inserted: 1 }), 'antrag', 'bgbl')
    const absent = { kind: 'absent', reason: '–' } as const
    expect(afterMovingFromOutcomes({ ausschuss: absent, plenum: absent, bgbl: o }, null)).toMatchObject({ kind: 'compared', to: 'bgbl', unitsMoved: 3, unitsNow: 4, inserted: 1 })
  })
})

describe('the live count\'s cache', () => {
  it('keys by the Antrag and its Kundmachung, so a later one is counted afresh', () => {
    expect(cacheOptions.name).toBe('antrag-after-moving-live')
    expect(cacheOptions.getKey).toBe(afterMovingLiveKey)
    const before = afterMovingLiveKey('XXVIII', 'initiativantrag', 900, null)
    const after = afterMovingLiveKey('XXVIII', 'initiativantrag', 900, 'BGBl. I Nr. 12/2026')
    expect(before).toBe('XXVIII-A-900-none')
    // A committee's motion 900 d.B. is another item than Antrag 900/A.
    expect(afterMovingLiveKey('XXVIII', 'ausschussantrag', 900, null)).toBe('XXVIII-I-900-none')
    expect(after).not.toBe(before)
    expect(after).toMatch(/^[A-Za-z0-9-]+$/)
    expect(afterMovingLiveKey('XXVIII', 'initiativantrag', 900, 'BGBl. I Nr. 13/2026')).not.toBe(after)
    expect(afterMovingLiveKey('XXVIII', 'initiativantrag', 901, null)).not.toBe(before)
  })

  it('keeps no count a source failed for, and dates a kept one', async () => {
    diffs.set('antrag>ausschuss', new Error('502'))
    diffs.set('antrag>plenum', diff('antrag', 'plenum', { total: 4, inserted: 2 }))
    diffs.set('antrag>bgbl', diff('antrag', 'bgbl', { reason: NO_BGBL }))
    expect(await countAfterMovingLive('XXVIII', 'initiativantrag', 900, null)).toBeNull()
    // Kept five minutes, so a failing source is not asked on every view; then asked again.
    expect(cacheOptions.validate!({ value: { value: null, complete: false }, mtime: Date.now() })).toBe(true)
    expect(cacheOptions.validate!({ value: { value: null, complete: false }, mtime: Date.now() - 6 * 60_000 })).toBe(false)
    diffs.set('antrag>ausschuss', diff('antrag', 'ausschuss', { reason: 'Kein Ausschusstext.', stations: STATIONS.filter((s) => s.id !== 'ausschuss') }))
    const live = await countAfterMovingLive('XXVIII', 'initiativantrag', 900, null)
    expect(live).toMatchObject({ fact: { kind: 'compared', inserted: 2 }, on: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) })
    expect(cacheOptions.validate!({ value: { value: live, complete: true } })).toBe(true)
  })

  it('gives no count where RIS names the Kundmachung and the comparison has no BGBl yet', async () => {
    diffs.set('antrag>ausschuss', diff('antrag', 'ausschuss', { reason: 'Kein Ausschusstext.', stations: STATIONS.filter((s) => s.id !== 'ausschuss') }))
    diffs.set('antrag>plenum', diff('antrag', 'plenum', { total: 4, inserted: 2 }))
    diffs.set('antrag>bgbl', diff('antrag', 'bgbl', { reason: NO_BGBL }))
    expect(await countAfterMovingLive('XXVIII', 'initiativantrag', 900, null)).toMatchObject({ fact: { kind: 'compared', to: 'plenum' } })
    expect(await countAfterMovingLive('XXVIII', 'initiativantrag', 900, 'BGBl. I Nr. 12/2026')).toBeNull()
  })

  it('shows the gap of a promulgated Antrag whose record links no later text, as the script writes it, without keeping it for the day', async () => {
    const absent = { reason: 'Kein späterer Text.', stations: STATIONS.filter((st) => st.id === 'antrag') }
    for (const to of ['ausschuss', 'plenum', 'bgbl'] as const) diffs.set(`antrag>${to}`, diff('antrag', to, absent))
    const live = await countAfterMovingLive('XXVII', 'initiativantrag', 900, 'BGBl. I Nr. 7/2025')
    expect(live).toMatchObject({ fact: { kind: 'gap', reason: expect.stringMatching(/^Nicht lesbar: der Text der Kundmachung/) } })
  })
})
