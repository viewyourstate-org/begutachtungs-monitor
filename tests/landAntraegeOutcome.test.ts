/**
 * What the Landtag motions' service answers for what its reads came back
 * with (19.12.2026, `server/utils/laender/antraege/outcome.ts`), and which
 * periods a window asks (`common.ts`): one read per Landtag period, from the
 * reader's first, a failed read held, the page's 404, 502 and 503.
 */
import { describe, expect, it } from 'vitest'
import type { LandAntragJoin } from '../shared/types'
import type { Settled } from '../server/utils/http/budget'
import { LandEntryError, LandSourceError } from '../server/utils/laender/gate'
import { antragPeriodsIn, spansOverlap, type AntragPeriodRead, type LandAntragRead } from '../server/utils/laender/antraege/common'
import { FailureHold, pageOutcome, sourceOfOutcome, withJoins } from '../server/utils/laender/antraege/outcome'
import { ALL_LAND_ANTRAG_READERS } from '../server/utils/laender/antraege/index'

const motion = (id: string, date: string): LandAntragRead => ({
  land: 'bgld',
  id,
  number: id,
  period: 'XXII. GP',
  title: `Gesetz ${id}`,
  date,
  clubs: null,
  state: 'open',
  stateLabel: '',
  stateDate: '',
  committee: null,
  url: `https://example.org/${id}`,
  lgbl: null,
  textUrl: 'https://example.org/text.pdf',
  decidedTextUrl: null,
})
const answered = <T>(value: T): Settled<T> => ({ state: 'answered', value })
const failed = (error: unknown): Settled<never> => ({ state: 'failed', error })
const PERIOD: AntragPeriodRead = { items: [motion('22-2004', '2024-11-14'), motion('22-1498', '2023-01-10'), motion('22-900', '')], completeFrom: null }
const GP_XXVIII = { from: '2024-10-24', to: null }

describe('which periods a window reads (one read per Landtag period)', () => {
  it('gives every window that touches a period the same period, so they share its read', () => {
    // The Bund's GP XXVIII and the Land's own `?landtag=vbg-32` both read the 32nd period.
    expect(antragPeriodsIn('vbg', 31, GP_XXVIII).periods.map((p) => p.id)).toEqual([32, 31])
    expect(antragPeriodsIn('vbg', 31, { from: '2024-11-06', to: null }).periods).toEqual([{ id: 32, from: '2024-11-06', to: null }])
    expect(antragPeriodsIn('vbg', 31, { from: '2019-11-06', to: '2024-11-05' }).periods).toEqual([{ id: 31, from: '2019-11-06', to: '2024-11-05' }])
  })
  it('reads no period before the reader\'s first, and says from which day it follows', () => {
    // GP XXVII (23.10.2019 – 23.10.2024) reaches before Vorarlberg's 31st period.
    expect(antragPeriodsIn('vbg', 31, { from: '2019-10-23', to: '2024-10-23' })).toEqual({ periods: [{ id: 31, from: '2019-11-06', to: '2024-11-05' }], floorFrom: '2019-11-06' })
    // GP XXV lies wholly before it: nothing is read.
    expect(antragPeriodsIn('vbg', 31, { from: '2013-10-29', to: '2017-11-08' })).toEqual({ periods: [], floorFrom: '2019-11-06' })
    expect(antragPeriodsIn('bgld', 22, GP_XXVIII).floorFrom).toBeNull()
  })
  it('names a floor for every reader, a period of its Land\'s calendar', () => {
    const floors = Object.fromEntries(Object.values(ALL_LAND_ANTRAG_READERS).map((r) => [r.land, r.floor]))
    expect(floors).toEqual({ bgld: 22, noe: 20, ooe: 29, sbg: 16, stmk: 17, vbg: 31, w: 21 })
    for (const r of Object.values(ALL_LAND_ANTRAG_READERS)) expect(antragPeriodsIn(r.land, r.floor, { from: '1990-01-01', to: null }).floorFrom).not.toBeNull()
  })
  it('counts a span that touches a period on its first or last day as overlapping it', () => {
    expect(spansOverlap({ from: '2019-11-06', to: '2024-11-05' }, { from: '2024-11-05', to: null })).toBe(true)
    expect(spansOverlap({ from: '2019-11-06', to: '2024-11-05' }, { from: '2024-11-06', to: null })).toBe(false)
    expect(spansOverlap({ from: '2024-11-06', to: null }, { from: '2010-01-01', to: '2024-11-06' })).toBe(true)
  })
})

describe('a Land\'s source from its reads', () => {
  it('is ok, cut to the window, the working fields left out', () => {
    const out = sourceOfOutcome('bgld', { from: '2024-01-01', to: null }, answered([PERIOD]), null)
    expect(out.source.state).toBe('ok')
    expect(out.source.items.map((a) => a.id)).toEqual(['22-2004', '22-900'])
    expect(out.source.items[0]).not.toHaveProperty('textUrl')
    expect(out.reasons).toEqual([])
    // The join runs over the whole period, not the cut.
    expect(out.periods).toEqual([PERIOD])
  })
  it('is pending while the read runs past the budget, never unavailable', () => {
    expect(sourceOfOutcome('bgld', GP_XXVIII, { state: 'pending' }, null).source.state).toBe('pending')
  })
  it('is unreadable where the register answered and an entry could not be read, unavailable for any other failure', () => {
    expect(sourceOfOutcome('bgld', GP_XXVIII, failed(new LandEntryError('bgld', 'x')), null).source.state).toBe('unreadable')
    expect(sourceOfOutcome('bgld', GP_XXVIII, failed(new LandSourceError('bgld', 'x')), null).source.state).toBe('unavailable')
    expect(sourceOfOutcome('bgld', GP_XXVIII, failed(new Error('timeout')), null).source.state).toBe('unavailable')
  })
  it('is notFollowed where the window holds no period the reader follows, and says why', () => {
    expect(sourceOfOutcome('vbg', { from: '2013-10-29', to: '2017-11-08' }, null, '2019-11-06')).toMatchObject({
      source: { land: 'vbg', state: 'notFollowed', items: [] },
      reasons: [{ kind: 'beforeFloor', from: '2019-11-06' }],
    })
  })
  it('says the older page form where the window reaches before the day the period was read whole from', () => {
    const partial: AntragPeriodRead = { ...PERIOD, completeFrom: '2022-02-04' }
    expect(sourceOfOutcome('bgld', { from: '2019-10-23', to: '2024-10-23' }, answered([partial]), '2020-02-17').reasons).toEqual([
      { kind: 'beforeFloor', from: '2020-02-17' },
      { kind: 'olderForm', from: '2022-02-04' },
    ])
    expect(sourceOfOutcome('bgld', GP_XXVIII, answered([partial]), null).reasons).toEqual([])
  })
})

describe('a Land\'s answer with its joins', () => {
  const law: LandAntragJoin = { law: { year: 2025, number: 3 }, draftId: null, by: 'route' }
  const outcome = () => sourceOfOutcome('bgld', { from: '2024-01-01', to: null }, answered([PERIOD]), null)
  it('hands on only the joins of the motions in the window', () => {
    const out = withJoins(outcome(), { '22-2004': law, '22-1498': law }, true)
    expect(out.joins).toEqual({ '22-2004': law })
    expect(out.source.items.map((a) => a.id)).toEqual(['22-2004', '22-900'])
  })
  it('says the laws were not read where RIS\'s index failed, never silently', () => {
    expect(withJoins(outcome(), null, true)).toMatchObject({ joins: {}, reasons: [{ kind: 'joinsUnread' }] })
  })
  it('leaves a motion tied to a law out where the drafts\' join did not answer, so no law shows twice', () => {
    const out = withJoins(outcome(), { '22-2004': law }, false)
    expect(out.source.items.map((a) => a.id)).toEqual(['22-900'])
    expect(out.joins).toEqual({})
  })
})

describe('a motion\'s page from its periods\' reads', () => {
  it('finds the motion in the period that holds it, joined over that whole period', () => {
    expect(pageOutcome('22-2004', [{ state: 'pending' }, answered(PERIOD)])).toEqual({ found: PERIOD.items[0], period: PERIOD })
  })
  it('answers 503 where a period may still hold it, 502 where a register could not be read, 404 where none holds it', () => {
    expect(pageOutcome('22-1', [answered(PERIOD), { state: 'pending' }])).toEqual({ status: 503 })
    expect(pageOutcome('22-1', [failed(new LandSourceError('bgld', 'x')), failed(new LandEntryError('bgld', 'x'))])).toEqual({ status: 503 })
    expect(pageOutcome('22-1', [answered(PERIOD), failed(new LandEntryError('bgld', 'x'))])).toEqual({ status: 502 })
    expect(pageOutcome('22-1', [answered(PERIOD)])).toEqual({ status: 404 })
    expect(pageOutcome('22-1', [])).toEqual({ status: 404 })
  })
})

describe('a failed read is held', () => {
  it('answers with the held error and reads nothing for the hold, then reads again', async () => {
    let now = 0
    let reads = 0
    const hold = new FailureHold(30 * 60_000, () => false, () => now)
    const error = new LandEntryError('bgld', 'late')
    const failing = async () => {
      reads++
      throw error
    }
    await expect(hold.run('bgld-22', failing)).rejects.toBe(error)
    now += 29 * 60_000
    await expect(hold.run('bgld-22', failing)).rejects.toBe(error)
    expect(reads).toBe(1)
    now += 2 * 60_000
    await expect(hold.run('bgld-22', async () => 'read')).resolves.toBe('read')
    await expect(hold.run('bgld-22', async () => 'again')).resolves.toBe('again')
  })
  it('holds per key, and leaves a block to the pacer\'s own pause', async () => {
    let reads = 0
    const blocked = new Error('403')
    const hold = new FailureHold(60_000, (e) => e === blocked)
    await expect(hold.run('w-22', async () => { reads++; throw blocked })).rejects.toBe(blocked)
    await expect(hold.run('w-22', async () => { reads++; return 'ok' })).resolves.toBe('ok')
    await expect(hold.run('w-21', async () => { reads++; throw new Error('x') })).rejects.toThrow('x')
    expect(reads).toBe(3)
    expect(hold.size).toBe(1)
  })
})
