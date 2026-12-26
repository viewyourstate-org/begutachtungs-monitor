/**
 * How the monitor asks Vorarlberg's site (`readVbg`, 26.12.2026): one
 * request at a time and one every 1.5 s, whichever read it comes from, and
 * six hours of silence after a refusal, whatever it was the answer to. The
 * pacer and the caches are the real ones; the clock and the network are not.
 */
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nitroDefineCachedFunction } from './helpers/nitropack'

vi.mock('../server/utils/laender/lgblIndex', () => ({ fetchLgblIndex: vi.fn(async () => []), lgblXmlUrl: vi.fn(), lgblRecord: vi.fn(async () => null) }))
vi.mock('../server/utils/laender/texts/kundmachung', () => ({ RESOLVED: {}, resolveKundmachung: vi.fn(async () => ({ value: null, complete: true })) }))
// No pause outlives a test or reaches the disk.
vi.mock('../server/utils/laender/pauseFile', () => ({ pauseFile: () => ({ load: () => 0, save: () => {} }) }))

const fixture = (name: string) => readFileSync(new URL(`./fixtures/laender/${name}`, import.meta.url), 'utf8')
const RUNNING = fixture('vorarlberg-2026-10-30.html')
const PAGE = fixture('vorarlberg-vorhaben-33080071.html')
const PROJECTS = 'https://vorarlberg.at/laufende-gesetzesvorhaben'
const DOCUMENT = 'https://vorarlberg.at/documents/302033/1/a.pdf/00000000-0000-0000-0000-000000000001?t=0'
/** Eight projects, each the recorded page under a folder of its own. */
const LIST = `<h2>Derzeit laufende Gesetzesvorhaben:</h2><h2>Kürzlich abgeschlossene Gesetzesvorhaben:</h2>${Array.from({ length: 8 }, (_, i) => `<div class="avlr-standard-ap-mit-bild"><h3>Gesetz ${i}</h3><a href="https://vorarlberg.at/-/vorhaben-${i}">x</a></div>`).join('')}`

type Kind = 'projects' | 'project' | 'running' | 'document'
const kindOf = (url: string): Kind => url === PROJECTS ? 'projects' : /vorhaben-\d$/.test(url) ? 'project' : url.includes('/documents/') ? 'document' : 'running'
const bodyOf = (url: string) => ({
  projects: LIST,
  project: PAGE.replaceAll('/33080071/', `/330800${url.at(-1)}/`),
  running: RUNNING,
  document: '%PDF',
})[kindOf(url)]

let asked: { at: number; url: string }[] = []
let refused: (url: string) => boolean
let open = 0
let mostOpen = 0

beforeEach(() => {
  asked = []
  refused = () => false
  open = mostOpen = 0
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
  vi.setSystemTime(new Date('2026-12-26T10:00:00+01:00'))
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
    const url = input instanceof Request ? input.url : String(input)
    asked.push({ at: Date.now(), url })
    mostOpen = Math.max(mostOpen, ++open)
    await new Promise((resolve) => setTimeout(resolve, 300))
    open--
    return refused(url) ? new Response('', { status: 403 }) : new Response(bodyOf(url), { status: 200 })
  }))
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

/** The reader with an empty cache and a pacer of its own. */
async function load() {
  const store = new Map<string, string>()
  vi.stubGlobal('defineCachedFunction', nitroDefineCachedFunction({
    getItem: async (key: string) => JSON.parse(store.get(key) ?? 'null') as never,
    setItem: async (key: string, value: unknown) => void store.set(key, JSON.stringify(value)),
  }))
  vi.resetModules()
  const { readLaenderInWindow } = await import('../server/utils/laender/sources')
  const { landPdfBytes } = await import('../server/utils/laender/texts/read')
  const { waitingForFresh } = await import('../server/utils/cache/stale')
  const read = (status: 'all' | 'open') => readLaenderInWindow({ from: '2024-10-24', to: null }, status, ['vbg'])
  return {
    all: () => settled(waitingForFresh(() => read('all'))),
    running: () => settled(waitingForFresh(() => read('open'))),
    /** As a visitor asks, whose answer may be the last one while it is renewed behind it. */
    visitor: () => settled(read('all')),
    document: () => settled(landPdfBytes(DOCUMENT)),
  }
}

/** The outcome of a read, with the clock run until it is there. */
async function settled<T>(read: Promise<T>): Promise<T | null> {
  let outcome: { value: T | null } | null = null
  read.then((value) => { outcome = { value } }, () => { outcome = { value: null } })
  for (let i = 0; !outcome && i < 3_000; i++) await vi.advanceTimersByTimeAsync(100)
  return outcome ? (outcome as { value: T | null }).value : Promise.reject(new Error('no outcome in five minutes'))
}

describe('Vorarlberg\'s site', () => {
  it('is asked one request at a time and one every 1.5 s, by lists, pages and documents together', async () => {
    const vbg = await load()
    const [all] = await Promise.all([vbg.all(), vbg.document(), vbg.running()])
    expect(all!.items.length).toBeGreaterThan(8)
    expect(new Set(asked.map((a) => kindOf(a.url)))).toEqual(new Set(['projects', 'project', 'running', 'document']))
    expect(mostOpen).toBe(1)
    const gaps = asked.slice(1).map((a, i) => a.at - asked[i]!.at)
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(1_500)
  })

  it.each<Kind>(['projects', 'project', 'running', 'document'])('is left alone for six hours after a 403 on a page of the kind „%s"', async (kind) => {
    const vbg = await load()
    refused = (url) => kindOf(url) === kind
    await vbg.running()
    await vbg.all()
    await vbg.document()
    // Nothing came after the refusal, and nothing comes while the pause runs.
    expect(asked.filter((a) => refused(a.url))).toHaveLength(1)
    expect(refused(asked.at(-1)!.url)).toBe(true)
    const before = asked.length
    for (let i = 0; i < 11; i++) {
      await vi.advanceTimersByTimeAsync(31 * 60 * 1000)
      await vbg.running()
      await vbg.all()
      await vbg.document()
    }
    expect(asked).toHaveLength(before)
    await vi.advanceTimersByTimeAsync(31 * 60 * 1000)
    await vbg.running()
    expect(asked.length).toBeGreaterThan(before)
  })

  it('keeps a visitor every row through a refusal in the middle of a renewal', async () => {
    const vbg = await load()
    const rows = (await vbg.all())!.items.length
    // The lists were asked within the half hour, the pages six hours ago.
    await vi.advanceTimersByTimeAsync(5.75 * 60 * 60 * 1000)
    await vbg.all()
    await vi.advanceTimersByTimeAsync(31 * 60 * 1000)
    refused = (url) => url.endsWith('vorhaben-3')
    const from = asked.length
    await vbg.visitor()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(refused(asked.at(-1)!.url)).toBe(true)
    expect(asked.length - from).toBeGreaterThan(3)
    const renewed = (await vbg.visitor())!
    expect(renewed.items).toHaveLength(rows)
    expect(renewed.sources[0]).toMatchObject({ state: 'ok' })
    expect(renewed.sources[0]).not.toHaveProperty('unreadEntries')
  })
})
