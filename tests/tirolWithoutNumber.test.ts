/**
 * An entry Tirol's list names without its Landtag number (23.12.2026): the
 * Land reads, the entry is no row, and the Land's state names it among what
 * was asked — by the drafts' own rules of window and tab. The real reader
 * runs over a stubbed network, as in `tirolLandtagClosed.test.ts`.
 */
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as ClosedSources from '../shared/utils/closedSources'
import { withoutClosed } from './helpers/closedSources'

/* The list is not read since 26.12.2026 (`gesetzentwuerfe-t`); its reader is held here as if it were. */
vi.mock('../shared/utils/closedSources', async (actual) => withoutClosed(await actual<typeof ClosedSources>(), 'gesetzentwuerfe-t'))
vi.mock('../server/utils/laender/lgblIndex', () => ({ fetchLgblIndex: vi.fn(async () => []), lgblXmlUrl: vi.fn() }))
vi.mock('../server/utils/laender/texts/kundmachung', () => ({
  RESOLVED: {},
  resolveKundmachung: vi.fn(async () => ({ value: null, complete: true })),
}))

vi.stubGlobal('defineCachedFunction', <A extends unknown[], R>(fn: (...args: A) => R) => fn)

const { TIROL_LIST } = await import('../server/utils/laender/tirol')
const { readLaender, readLaenderInWindow } = await import('../server/utils/laender/sources')

const LIST = readFileSync(new URL('./fixtures/laender/tirol-liste-2026-12-23.html', import.meta.url), 'utf8')
const NO_VERORDNUNG = JSON.stringify({ result: { count: 0, results: [] } })
const ENTRY = { kind: 'gesetz', title: 'Gesetz, mit dem das Tiroler Sozialbetreuungsberufegesetz geändert wird', startedAt: '2026-12-22', deadline: '2027-01-25', active: true }
const ENDED = { ...ENTRY, active: false }
const GP = { from: '2024-10-24', to: null }

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-23T10:00:00+01:00'))
  vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    if (url === TIROL_LIST) return new Response(LIST, { status: 200, headers: { 'content-type': 'text/html' } })
    if (url.startsWith('https://www.data.gv.at/')) return new Response(NO_VERORDNUNG, { status: 200, headers: { 'content-type': 'application/json' } })
    return new Response('not here', { status: 404 })
  }))
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.stubGlobal('defineCachedFunction', <A extends unknown[], R>(fn: (...args: A) => R) => fn)
  vi.restoreAllMocks()
})

describe('Tirol with an entry its list names without a Landtag number', () => {
  it('reads Tirol, with the numbered drafts as rows and the entry named in its state', async () => {
    const read = await readLaenderInWindow(GP, 'all', ['t'])
    expect(read.items.map((d) => d.id).sort()).toEqual(['t-2026-841', 't-2026-981'])
    expect(read.sources).toEqual([{ land: 't', state: 'ok', listUrl: TIROL_LIST, withoutNumber: [ENTRY] }])
  })

  it('names it under „Frist läuft", not under „abgeschlossen"', async () => {
    expect((await readLaenderInWindow(GP, 'open', ['t'])).sources[0]!.withoutNumber).toEqual([ENTRY])
    expect((await readLaenderInWindow(GP, 'closed', ['t'])).sources[0]).toEqual({ land: 't', state: 'ok', listUrl: TIROL_LIST })
  })

  it('names it only in a window its Fassung falls into, unless a running Frist is kept whatever its date', async () => {
    const before = { from: '2019-10-23', to: '2024-10-23' }
    expect((await readLaenderInWindow(before, 'all', ['t'])).sources[0]!.withoutNumber).toBeUndefined()
    expect((await readLaenderInWindow(before, 'all', ['t'], true)).sources[0]!.withoutNumber).toEqual([ENTRY])
  })

  it('names it no longer once its Frist has run out, under „Frist läuft"', async () => {
    vi.setSystemTime(new Date('2027-01-26T10:00:00+01:00'))
    expect((await readLaenderInWindow(GP, 'open', ['t'])).sources[0]!.withoutNumber).toBeUndefined()
    expect((await readLaenderInWindow(GP, 'closed', ['t'])).sources[0]!.withoutNumber).toEqual([ENDED])
  })

  it('names it on the running list, the choice\'s and the homepage\'s, until its Frist has run out', async () => {
    const tirol = async () => (await readLaender()).sources.find((s) => s.land === 't')!
    expect(await tirol()).toEqual({ land: 't', state: 'ok', listUrl: TIROL_LIST, withoutNumber: [ENTRY] })
    vi.setSystemTime(new Date('2027-01-26T10:00:00+01:00'))
    expect(await tirol()).toEqual({ land: 't', state: 'ok', listUrl: TIROL_LIST })
  })
})
