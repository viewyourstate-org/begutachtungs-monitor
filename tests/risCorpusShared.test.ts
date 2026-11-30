import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * One copy of the RIS corpus for every reader of the moment
 * (`server/utils/ris/begutCorpus.ts`, `getRisBegutCorpus`, 29.11.2026).
 *
 * The heap ran out because each reader parsed its own copy. What is held
 * here: readers at once share one, the copy answers no later than the cache
 * itself would, and none of the readers changes it.
 */

const HOUR = 3600_000

/** The cache as Nitro's SWR answers: an expired entry to a visitor, a rebuild to a reader who waits. */
let stored: { json: string; at: number } | null = null
let reads = 0
vi.stubGlobal('defineCachedFunction', (fn: () => Promise<unknown>, opts: { name: string; maxAge: number; validate?: (e: { value: unknown; mtime: number }) => boolean }) => {
  if (opts.name !== 'ris-begut-corpus') return fn
  return async () => {
    reads++
    if (stored) {
      const value: unknown = JSON.parse(stored.json)
      if (opts.validate!({ value, mtime: stored.at })) return value
    }
    const value = await fn()
    stored = { json: JSON.stringify(value), at: Date.now() }
    return value
  }
})
vi.stubGlobal('useStorage', () => ({ hasItem: async () => stored !== null }))
vi.stubGlobal('DERIVED_CACHE', '/derived')
vi.stubGlobal('createError', (e: object) => Object.assign(new Error('h3'), e))

/** Every record frozen through: a reader that changes one throws. */
function frozen<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const v of Object.values(value)) frozen(v)
    Object.freeze(value)
  }
  return value
}

vi.mock('../server/utils/upstream/fetch', () => ({ RIS_API_BASE: 'https://ris.example', risJson: vi.fn(), sleep: vi.fn(async () => {}) }))
vi.mock('../server/utils/ris/risRecord', async (original) => ({ ...(await original<object>()), flattenRisRecord: (doc: unknown) => frozen(doc) }))
vi.mock('../server/utils/parliament/drafts', () => ({ getDraftsForGp: vi.fn(async () => ({ items: [] })), getCurrentGp: vi.fn(async () => 'XXVIII') }))

const { risJson } = vi.mocked(await import('../server/utils/upstream/fetch'))

const record = (id: string, beginn: string) => ({
  id, titel: `Verordnung über ${id}`, kurztitel: null, beginn, ende: '2026-11-12', stelle: 'BMJ', geaendert: null, abk: null,
  mainDocument: { html: `https://ris.example/${id}.html`, xml: null, pdf: null, rtf: null },
  textComparison: null, textComparisonParts: [], textComparisonCandidates: [], textComparisonBundles: [], explanations: null, coverLetter: null, otherDocuments: [],
})

async function load() {
  vi.resetModules()
  const corpus = await import('../server/utils/ris/begutCorpus')
  const only = await import('../server/utils/ris/risOnly')
  // From the same module graph: the context is the module's own (`resetModules`).
  const { waitingForFresh } = await import('../server/utils/cache/stale')
  return { ...corpus, ...only, waitingForFresh }
}

beforeEach(() => {
  vi.useRealTimers()
  stored = null
  reads = 0
  risJson.mockReset()
  const records = [record('BEGUT_A', '2026-10-01'), record('BEGUT_B', '2026-10-02')]
  risJson.mockImplementation(async () => ({ OgdDocumentResults: { OgdDocumentReference: structuredClone(records), Hits: { '#text': '2' } } }) as never)
})

describe('one copy', () => {
  it('is read once for readers that come at once, and is the same object for all', async () => {
    const { getRisBegutCorpus } = await load()
    const copies = await Promise.all([getRisBegutCorpus(), getRisBegutCorpus(), getRisBegutCorpus()])
    expect(reads).toBe(1)
    expect(new Set(copies).size).toBe(1)
  })

  it('goes to the next reader while one still holds it', async () => {
    const { getRisBegutCorpus } = await load()
    const held = await getRisBegutCorpus()
    expect(await getRisBegutCorpus()).toBe(held)
    expect(reads).toBe(1)
  })

  it('answers no longer once the cache has let the corpus go', async () => {
    const { getRisBegutCorpus } = await load()
    const held = await getRisBegutCorpus()
    stored = null
    expect(await getRisBegutCorpus()).not.toBe(held)
    expect(reads).toBe(2)
  })

  it('is not left behind by a read that failed', async () => {
    const { getRisBegutCorpus } = await load()
    risJson.mockRejectedValueOnce(new Error('RIS down'))
    await expect(getRisBegutCorpus()).rejects.toMatchObject({ statusCode: 502 })
    expect((await getRisBegutCorpus()).records).toHaveLength(2)
  })
})

describe('past the corpus\'s lifetime of 20 hours', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-29T04:30:00Z'))
  })

  it('a reader waiting for fresh values gets a fresh one, whoever holds the old', async () => {
    const { getRisBegutCorpus, waitingForFresh } = await load()
    const old = await getRisBegutCorpus()
    vi.setSystemTime(Date.now() + 21 * HOUR)
    const fresh = await waitingForFresh(() => getRisBegutCorpus())
    expect(fresh).not.toBe(old)
    expect(fresh.fetchedAt > old.fetchedAt).toBe(true)
  })

  it('a visitor shares the stale copy for a minute, then the cache is asked again', async () => {
    const { getRisBegutCorpus } = await load()
    await getRisBegutCorpus()
    vi.setSystemTime(Date.now() + 21 * HOUR)
    const stale = await getRisBegutCorpus()
    expect(reads).toBe(2)
    expect(await getRisBegutCorpus()).toBe(stale)
    expect(reads).toBe(2)
    vi.setSystemTime(Date.now() + 61_000)
    await getRisBegutCorpus()
    expect(reads).toBe(3)
  })

  it('a visitor does not wait for the rebuild another reader waits for', async () => {
    const { getRisBegutCorpus, waitingForFresh } = await load()
    await getRisBegutCorpus()
    vi.setSystemTime(Date.now() + 21 * HOUR)
    let release = () => {}
    risJson.mockImplementationOnce(() => new Promise((_, reject) => { release = () => reject(new Error('slow')) }) as never)
    const waiting = waitingForFresh(() => getRisBegutCorpus()).catch(() => null)
    expect((await getRisBegutCorpus()).records).toHaveLength(2)
    release()
    await waiting
  })
})

describe('its readers', () => {
  it('change nothing in it: the join map, the drafts without a Gegenstand and the single record run on a frozen corpus', async () => {
    const { getRisBegutCorpus, getRisMapForGp, getRisOnlyForGp, getRisBegutRecord } = await load()
    const before = JSON.stringify(await getRisBegutCorpus())
    await getRisMapForGp('XXVIII')
    expect((await getRisOnlyForGp('XXVIII')).items.map((i) => i.id)).toEqual(expect.arrayContaining(['BEGUT_A', 'BEGUT_B']))
    expect(Object.isFrozen(await getRisBegutRecord('BEGUT_A'))).toBe(false)
    expect(JSON.stringify(await getRisBegutCorpus())).toBe(before)
  })
})
