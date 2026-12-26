import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { EuRechtResponse, LandConsultation, LandStage } from '../shared/types'
import { clearNitroCache, nitroCachedFunction } from './helpers/nitroCache'

/**
 * Whoever keeps the Länder's drafts for hours drops them once their
 * Kundmachungen are decided otherwise (`onCurrentVerdicts`, 26.12.2026).
 *
 * A list waits two seconds for the decisions about the title search's finds
 * and says the bare search until they are in. The EU map took such a list
 * for a whole one: an act's page called sbg-35707 „Kundgemacht" by LGBl. Nr.
 * 143/2026, another draft's, while the draft's own page said no Kundmachung
 * was found. Asserted for each of the three that keep the drafts: their
 * answer stands while the decisions are being made, so nobody waits for an
 * assembly in vain; it goes with the build that decides otherwise; and a
 * rebuild that decides the same costs no assembly.
 */

vi.stubGlobal('defineCachedFunction', nitroCachedFunction)

// `unique`: „Zuletzt Gesetz geworden" takes a find of the search alone only where it was the single candidate.
const FOUND: LandStage = { station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 143/2026', date: '2026-12-22', url: 'https://www.ris.bka.gv.at/eli/lgbl/SA/2026/143', via: 'suche', unique: true }
const DRAFT: LandConsultation = {
  id: 'sbg-35707', land: 'sbg', kind: 'gesetz', title: 'Gesetz, mit dem das Umweltschutz- und Umweltinformationsgesetz geändert wird',
  startedAt: '2026-11-16', deadline: null, url: 'https://service.salzburg.gv.at/pub/get/35707', documents: [], active: false, stage: FOUND,
}
const FACT: EuRechtResponse = {
  available: true, unavailableReason: null, marker: 'umsetzung', markerSource: 'vorblatt', vorblattSentence: null, actsSource: 'gesetzestext',
  begutachtungStart: '2026-11-16', sources: [],
  acts: [{ kind: 'richtlinie', label: 'Richtlinie (EU) 2024/1785', celex: '32024L1785', eurLexUrl: 'https://eur-lex.europa.eu/eli/dir/2024/1785/oj/deu', isNew: true, base: false, transposition: null, adopted: '2024-04-24', title: null }],
}

vi.mock('../server/utils/laender/texts/kundmachung', () => ({ RESOLVED: { sbg: ['gesetz'] }, resolveKundmachung: vi.fn() }))
vi.mock('../server/utils/laender/sources', () => ({ readLaenderInWindow: vi.fn(), readLandDraft: vi.fn(), withLandActiveOn: <T>(items: T): T => items }))
vi.mock('../server/utils/parliament/drafts', () => ({ getCurrentGp: async () => 'XXVIII', getDraftsForGp: async () => ({ items: [] }), reconcileActive: <T>(d: T): T => d }))
vi.mock('../server/utils/parliament/stationMap', () => ({ getStationMapForGp: async () => ({}) }))
vi.mock('../server/utils/ris/bgblService', () => ({ findBgblIForVorlage: vi.fn(), getBgblIssueDate: vi.fn(), getBgblOutcomesForGp: async () => ({}) }))
vi.mock('../server/utils/ris/begutCorpus', () => ({ getRisBegutRecord: vi.fn(), getRisMapForGp: async () => ({ rows: [] }) }))
vi.mock('../server/utils/ris/risOnly', () => ({ getRisOnlyForGp: async () => ({ items: [] }) }))
vi.mock('../server/utils/eu/euService', () => ({ readEuRecht: vi.fn(), readRisEuRecht: vi.fn() }))
vi.mock('../server/utils/eu/landEuService', () => ({ readLandEuRecht: vi.fn() }))
vi.mock('../server/utils/eu/euMapStore', async (actual) => ({
  ...(await actual<object>()),
  loadEuStore: async () => ({ version: 1, builtAt: '2026-12-26T03:50:00.000Z', window: null, incomplete: [], entries: { 'land:sbg-35707': { fingerprint: 'x', readAt: '2026-12-26T03:00:00.000Z', fact: FACT } } }),
}))
vi.mock('../server/utils/bund-land/landBundesrechtService', () => ({ readLandAusfuehrung: vi.fn() }))
vi.mock('../server/utils/bund-land/bgblActService', () => ({ bgblActFor: vi.fn(), getFristClause: vi.fn() }))
vi.mock('../server/utils/lawtext/draftArticlesService', () => ({ getDraftArticles: vi.fn() }))
vi.mock('../server/utils/upstream/fetch', () => ({ RIS_API_BASE: 'https://ris.invalid', risJson: vi.fn(async () => ({})) }))
vi.mock('../server/utils/bund-land/bundLandMap', () => ({ assembleBundLandMap: ({ laender }: { laender: LandConsultation[] }) => ({ rows: laender }) }))
vi.mock('../server/utils/bund-land/bundLandStore', () => ({ bundLandStore: { load: async () => ({ builtAt: '2026-12-26T03:50:00.000Z', entries: {}, incomplete: [] }) } }))

const { readLaenderInWindow } = vi.mocked(await import('../server/utils/laender/sources'))
const { resolveKundmachung } = vi.mocked(await import('../server/utils/laender/texts/kundmachung'))
const { withListVerdicts } = await import('../server/utils/laender/verdicts')
const { getEuMap } = await import('../server/utils/eu/euMapService')
const { getBundLandMap } = await import('../server/utils/bund-land/bundLandMapService')
const { getRecentLandStations } = await import('../server/utils/laender/recent')

const detailOf = (d: LandConsultation | undefined) => (d?.stage as LandStage | undefined)?.detail ?? undefined

/** The Landesgesetzblatt each of the three names for the draft; undefined where none. */
const KEEPERS: Record<string, () => Promise<string | undefined>> = {
  'the EU map': async () => {
    const row = (await getEuMap('XXVIII'))!.drafts[0]!.row
    return row.kind === 'land' ? detailOf(row.item) : 'no Land row'
  },
  'the Bund-zu-Land map': async () => detailOf(((await getBundLandMap('XXVIII')) as unknown as { rows: LandConsultation[] }).rows[0]),
  'the newest laws on /laender': async () => detailOf((await getRecentLandStations('XXVIII')).enacted[0]),
}

/** Each test a window of its own: what the last build decided outlives the cache. */
let windowKey = 0
const list = () => withListVerdicts([DRAFT], `w${windowKey}`, [])

const decided = (value: 'widerlegt' | null, complete = true) => ({ value, complete }) as never
const FAILED = decided(null, false)
/** A decision that takes until it is let go. */
function slowly(value: 'widerlegt' | null): () => Promise<void> {
  let release = () => {}
  resolveKundmachung.mockImplementation(() => new Promise((resolve) => { release = () => resolve(decided(value)) }))
  return async () => {
    release()
    await vi.advanceTimersByTimeAsync(0)
  }
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-26T19:30:00Z') })
  clearNitroCache()
  windowKey++
  resolveKundmachung.mockReset()
  readLaenderInWindow.mockReset().mockImplementation(async () => ({ sources: [], undated: {}, ...await list() }))
})
afterEach(() => vi.useRealTimers())

/** An answer, past the two seconds a list waits for the decisions. */
async function read(named: () => Promise<string | undefined>): Promise<string | undefined> {
  const answer = named()
  await vi.advanceTimersByTimeAsync(2_000)
  return answer
}
const MINUTES = 60_000

describe.each(Object.entries(KEEPERS))('%s', (_, named) => {
  it('stands while the decisions are being made, and goes when they are in', async () => {
    const done = slowly('widerlegt')
    expect(await read(named)).toBe('LGBl. Nr. 143/2026')
    // Not once a minute: each assembly would wait for the decisions again, longer than a draft's page waits for the map.
    vi.setSystemTime(Date.now() + 20 * MINUTES)
    expect(await named()).toBe('LGBl. Nr. 143/2026')
    expect(readLaenderInWindow).toHaveBeenCalledTimes(1)
    await done()
    expect(await read(named)).toBeUndefined()
    expect(await named()).toBeUndefined()
    expect(readLaenderInWindow).toHaveBeenCalledTimes(2)
  })

  it('goes when a build decides what an earlier one could not', async () => {
    resolveKundmachung.mockResolvedValue(FAILED)
    expect(await read(named)).toBe('LGBl. Nr. 143/2026')
    resolveKundmachung.mockResolvedValue(decided('widerlegt'))
    // Kept ten minutes, a map with a failed decision; then the next list has it made again.
    vi.setSystemTime(Date.now() + 11 * MINUTES)
    await list()
    expect(await read(named)).toBeUndefined()
  })

  it('stays through a rebuild that decides the same', async () => {
    resolveKundmachung.mockResolvedValue(FAILED)
    await read(named)
    vi.setSystemTime(Date.now() + 11 * MINUTES)
    await list()
    expect(resolveKundmachung).toHaveBeenCalledTimes(2)
    expect(await named()).toBe('LGBl. Nr. 143/2026')
    expect(readLaenderInWindow).toHaveBeenCalledTimes(1)
  })

  it('assembled while they are made again, stands until they are, though earlier ones exist', async () => {
    resolveKundmachung.mockResolvedValue(FAILED)
    await list()
    vi.setSystemTime(Date.now() + 11 * MINUTES)
    const done = slowly('widerlegt')
    expect(await read(named)).toBe('LGBl. Nr. 143/2026')
    expect(await named()).toBe('LGBl. Nr. 143/2026')
    expect(readLaenderInWindow).toHaveBeenCalledTimes(1)
    await done()
    expect(await read(named)).toBeUndefined()
  })

  it('assembled around the end of the build, is not kept without its decisions', async () => {
    const done = slowly('widerlegt')
    // The list has given up waiting; the build ends before the answer built from it is stored.
    readLaenderInWindow.mockImplementationOnce(async () => {
      const read = { sources: [], undated: {}, ...await list() }
      await done()
      return read
    })
    expect(await read(named)).toBe('LGBl. Nr. 143/2026')
    expect(await read(named)).toBeUndefined()
  })
})
