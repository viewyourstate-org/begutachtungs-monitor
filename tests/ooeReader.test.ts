/**
 * Oberösterreich's whole list over a stubbed network (26.12.2026): its 91
 * Landtag pages are taken in portions, and the portions share one deadline.
 * With one for each, a Landtag that accepts and never answers held the list
 * for 128 seconds, past the 120 the nightly prewarm gives it.
 */
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OOE_GESETZE, OOE_GESETZE_ARCHIV, OOE_VERORDNUNGEN } from '../server/utils/laender/oberoesterreich'

vi.mock('../server/utils/laender/lgblIndex', () => ({ fetchLgblIndex: vi.fn(async () => []), lgblXmlUrl: vi.fn() }))
vi.mock('../server/utils/laender/texts/kundmachung', () => ({
  RESOLVED: {},
  resolveKundmachung: vi.fn(async () => ({ value: null, complete: true })),
}))
/* Keeps nothing, and shares a read under way, as Nitro does: the list and the search for its Kundmachungen read it side by side. */
vi.stubGlobal('defineCachedFunction', <A extends unknown[], T>(fn: (...args: A) => Promise<T>, opts: { getKey?: (...args: A) => string }) => {
  const pending = new Map<string, Promise<T>>()
  return (...args: A): Promise<T> => {
    const key = opts.getKey?.(...args) ?? ''
    const shared = pending.get(key) ?? fn(...args).finally(() => pending.delete(key))
    pending.set(key, shared)
    return shared
  }
})

const { readLaenderInWindow } = await import('../server/utils/laender/sources')

const fixture = (name: string) => readFileSync(new URL(`./fixtures/laender/${name}-2026-10-22.html`, import.meta.url), 'utf8')
const LISTS = new Map([
  [OOE_GESETZE, fixture('ooe-gesetze')],
  [OOE_GESETZE_ARCHIV, fixture('ooe-gesetze-archiv')],
  [OOE_VERORDNUNGEN, fixture('ooe-verordnungen')],
])
const RECORD = fixture('ooe-detail-16121')

/** The Landtag's pages: how one is answered, how many were asked for, how many at once. */
let answer: (signal: AbortSignal | null | undefined) => Promise<Response>
let asked = 0
let open = 0
let mostOpen = 0
vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
  const list = LISTS.get(input instanceof Request ? input.url : String(input))
  if (list) return new Response(list)
  asked++
  mostOpen = Math.max(mostOpen, ++open)
  return answer(init?.signal).finally(() => { open-- })
}))

/** The list as the page asks for it, and the seconds it took. */
async function readList() {
  const from = Date.now()
  let done = false
  const reading = readLaenderInWindow({ from: '2000-01-01', to: null }, 'all', ['ooe']).finally(() => { done = true })
  while (!done) await vi.advanceTimersByTimeAsync(100)
  const gesetze = (await reading).items.filter((d) => d.kind === 'gesetz')
  return { gesetze, seconds: (Date.now() - from) / 1000 }
}

describe('Oberösterreich\'s list and the Landtag\'s pages behind it', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-10-22T10:00:00Z') })
    asked = open = mostOpen = 0
  })
  afterEach(() => vi.useRealTimers())

  it('reads every draft\'s page, at most 24 at once', async () => {
    answer = async () => {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return new Response(RECORD)
    }
    const { gesetze } = await readList()
    expect(gesetze).toHaveLength(91)
    expect(asked).toBe(91)
    expect(mostOpen).toBe(24)
    expect(gesetze.every((d) => d.stage !== 'unknown')).toBe(true)
  })

  it('stands after one read\'s time where the Landtag never answers, every station unknown', async () => {
    answer = (signal) => new Promise((_, reject) => signal?.addEventListener('abort', () => reject(signal.reason)))
    const { gesetze, seconds } = await readList()
    expect(gesetze).toHaveLength(91)
    expect(gesetze.every((d) => d.stage === 'unknown')).toBe(true)
    // `LAND_POLICY`: twice 15 seconds.
    expect(seconds).toBeLessThan(35)
    // Two attempts for each page of the first portion, and no page begun after them.
    expect(asked).toBeLessThanOrEqual(48)
  })
})
