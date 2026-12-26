/**
 * What the maps and the homepage keep of a Land that did not come whole
 * (`landsNotWhole`, 26.12.2026): one that reads but for a page of its closed
 * drafts is named incomplete like one that is down, at every place that says
 * of a Land that it has nothing; and a map assembled during a Land's cold
 * read is kept a minute, one of a Land that is down as long as any.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LandSourceState } from '../shared/types'

vi.mock('../server/utils/laender/sources', () => ({ readLaenderInWindow: vi.fn(), readLandDraft: vi.fn(), withLandActiveOn: vi.fn() }))
vi.mock('../server/utils/parliament/drafts', () => ({ getCurrentGp: async () => 'XXVIII', getDraftsForGp: async () => ({ items: [] }), reconcileActive: vi.fn() }))
vi.mock('../server/utils/parliament/stationMap', () => ({ getStationMapForGp: async () => ({}) }))
vi.mock('../server/utils/ris/bgblService', () => ({ findBgblIForVorlage: vi.fn(), getBgblIssueDate: vi.fn(), getBgblOutcomesForGp: async () => ({}) }))
vi.mock('../server/utils/ris/begutCorpus', () => ({ getRisBegutRecord: vi.fn(), getRisMapForGp: async () => ({ gp: 'XXVIII', rows: [] }) }))
vi.mock('../server/utils/ris/risOnly', () => ({ getRisOnlyForGp: async () => ({ items: [] }) }))
vi.mock('../server/utils/upstream/fetch', async (actual) => ({ ...(await actual<object>()), risJson: async () => ({}) }))
// The builds' files on disk, held here.
const files = vi.hoisted(() => new Map<string, unknown>())
vi.mock('../server/utils/cache/factStore', async (actual) => ({
  ...(await actual<object>()),
  createFactStore: ({ subdir }: { subdir: string }) => ({
    version: 1,
    empty: () => ({ builtAt: null, window: null, incomplete: [], entries: {} }),
    load: async (key: string) => files.get(`${subdir}/${key}`) ?? null,
    save: async (key: string, file: unknown) => !!files.set(`${subdir}/${key}`, structuredClone(file)),
  }),
}))

vi.stubGlobal('DERIVED_CACHE', 'derived')
/** Every cached function's last answer and how long it may stand, by the function's name. */
const cached = new Map<string, { value: unknown; keptFor: (ms: number) => boolean }>()
vi.stubGlobal('defineCachedFunction', <A extends unknown[], R>(fn: (...args: A) => Promise<R>, opts: { name: string; validate?: (entry: object) => boolean }) => async (...args: A) => {
  const value = await fn(...args)
  cached.set(opts.name, { value, keptFor: (ms) => opts.validate?.({ value, mtime: Date.now() - ms }) ?? true })
  return value
})

const { readLaenderInWindow } = vi.mocked(await import('../server/utils/laender/sources'))
const { buildEuMap, getEuMap } = await import('../server/utils/eu/euMapService')
const { getBundLandMap } = await import('../server/utils/bund-land/bundLandMapService')
const { getRecentLandStations } = await import('../server/utils/laender/recent')

const source = (land: LandSourceState['land'], over: Partial<LandSourceState> = {}): LandSourceState => ({ land, state: 'ok', listUrl: 'https://example.org', ...over })
const PAGE_UNREAD = source('vbg', { unreadEntries: [{ title: 'Gesetz', url: 'https://example.org/1', state: 'unreadable' }] })
const DOWN = source('vbg', { state: 'unavailable' })
const READING = source('vbg', { state: 'unavailable', reading: true })
const answers = (...sources: LandSourceState[]) => readLaenderInWindow.mockResolvedValue({ items: [], sources, undated: {}, verdicts: {} })
const kept = (name: string, ms: number) => cached.get(name)!.keptFor(ms)
const HOUR = 60 * 60 * 1000

beforeEach(() => {
  cached.clear()
  files.clear()
  for (const subdir of ['eu-recht', 'bund-land']) files.set(`${subdir}/XXVIII`, { builtAt: '2026-12-26T05:00:00.000Z', window: null, incomplete: [], entries: {} })
})

describe('a Land that reads but for one page', () => {
  it('is incomplete in the EU map and the Bund-zu-Land map', async () => {
    answers(source('sbg'), PAGE_UNREAD)
    expect((await getEuMap('XXVIII'))!.incomplete).toEqual(['vbg'])
    expect((await getBundLandMap('XXVIII'))!.incomplete).toEqual(['vbg'])
    answers(source('sbg'), source('vbg'))
    expect((await getEuMap('XXVIII'))!.incomplete).toEqual([])
    expect((await getBundLandMap('XXVIII'))!.incomplete).toEqual([])
  })

  it('is written down as incomplete by the build of both', async () => {
    answers(source('sbg'), PAGE_UNREAD)
    const report = await buildEuMap('XXVIII')
    expect(report).toMatchObject({ incomplete: ['vbg'], bundLand: { incomplete: ['vbg'] } })
    expect([...files.values()]).toMatchObject([{ incomplete: ['vbg'] }, { incomplete: ['vbg'] }])
  })

  it('is asked again soon for „Zuletzt Gesetz geworden", as one that is down', async () => {
    for (const vbg of [PAGE_UNREAD, DOWN]) {
      answers(source('sbg'), vbg)
      await getRecentLandStations('XXVIII')
      expect(kept('dashboard-laender', HOUR)).toBe(false)
    }
    answers(source('sbg'), source('vbg'))
    await getRecentLandStations('XXVIII')
    expect(kept('dashboard-laender', HOUR)).toBe(true)
  })
})

/* 26.12.2026: the archive holds Verordnungsentwürfe alone, and that list Gesetze alone. */
it('an archive of Verordnungsentwürfe that did not read leaves a map incomplete, and no gap in „Zuletzt Gesetz geworden"', async () => {
  answers(source('ooe', { unreadEntries: [{ title: 'Archiv der Verordnungsentwürfe', url: 'https://example.org/1', state: 'unavailable', archiveOf: 'verordnung' }] }))
  expect((await getEuMap('XXVIII'))!.incomplete).toEqual(['ooe'])
  expect((await getRecentLandStations('XXVIII')).sources).toEqual([source('ooe')])
  expect(kept('dashboard-laender', HOUR)).toBe(true)
})

describe('a map assembled without a Land', () => {
  afterEach(() => vi.useRealTimers())

  it('is kept a minute while the Land is still being read, and as long as any while it is down', async () => {
    // Hours after the build above, which refuses what was assembled before it.
    vi.useFakeTimers({ toFake: ['Date'] }).setSystemTime(Date.now() + 2 * HOUR)
    for (const [name, get] of [['eu-karte', getEuMap], ['bund-land-karte', getBundLandMap]] as const) {
      answers(source('sbg'), READING)
      expect((await get('XXVIII'))!.incomplete).toEqual(['vbg'])
      expect([kept(name, 50_000), kept(name, 70_000)], name).toEqual([true, false])
      for (const vbg of [DOWN, PAGE_UNREAD]) {
        answers(source('sbg'), vbg)
        await get('XXVIII')
        expect(kept(name, HOUR), name).toBe(true)
      }
    }
  })
})
