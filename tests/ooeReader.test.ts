/**
 * Oberösterreich's reader over a stubbed network (26.12.2026). Its 91
 * Landtag pages are taken in portions, and the portions share one deadline:
 * with one for each, a Landtag that accepts and never answers held the list
 * for 128 seconds, past the 120 the nightly prewarm gives it. The archive of
 * its Verordnungsentwürfe has the same deadline, and nothing that needs no
 * closed draft waits for it: such an archive held the running
 * Begutachtungen for 32 seconds, on every request.
 */
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OOE_GESETZE, OOE_GESETZE_ARCHIV } from '../server/utils/laender/oberoesterreich'
import { OOE_VERORDNUNGEN, OOE_VERORDNUNGEN_ARCHIV, ooeVerordnungDrafts, parseOoeArchivYears, parseOoeVerordnungen } from '../server/utils/laender/ooeVerordnungen'

vi.mock('../server/utils/laender/lgblIndex', () => ({
  fetchLgblIndex: vi.fn(async () => [{ nr: 'LGBl. Nr. 1/2015', typ: 'Verordnung', titel: 'Verordnung über etwas anderes', datum: '2015-01-02', url: null }]),
  lgblXmlUrl: vi.fn(),
}))
vi.mock('../server/utils/laender/texts/kundmachung', () => ({
  RESOLVED: { ooe: ['verordnung'] },
  resolveKundmachung: vi.fn(async () => ({ value: null, complete: true })),
}))
/** What was asked of the cache of settled pages, by key. */
const settled = new Set<string>()
/** Each cached function's last answer, by name: whether it would still hold after so many ms, and whether it is served again (`standing`). */
const kept = new Map<string, { value?: unknown; holds: (ms: number) => boolean; standing: boolean }>()
/* Keeps nothing but what a test lets stand, and shares a read under way, as Nitro does: the list and the search for its Kundmachungen read it side by side. */
vi.stubGlobal('defineCachedFunction', <A extends unknown[], T>(fn: (...args: A) => Promise<T>, opts: { name?: string; getKey?: (...args: A) => string; validate?: (entry: { value: unknown; mtime: number }) => boolean }) => {
  const pending = new Map<string, Promise<T>>()
  const last: { value?: unknown; holds: (ms: number) => boolean; standing: boolean } = {
    standing: false,
    holds: (ms) => opts.validate?.({ value: last.value, mtime: Date.now() - ms }) ?? true,
  }
  kept.set(opts.name ?? '', last)
  return (...args: A): Promise<T> => {
    if (last.standing) return Promise.resolve(last.value as T)
    const key = opts.getKey?.(...args) ?? ''
    if (opts.name === 'land-ooe-past-year') settled.add(key)
    const shared = pending.get(key) ?? fn(...args).then((value) => (last.value = value)).finally(() => pending.delete(key))
    pending.set(key, shared)
    return shared
  }
})

vi.stubGlobal('createError', (o: { statusCode: number; statusMessage: string; data?: unknown }) => Object.assign(new Error(o.statusMessage), o))

const { landJoins, readLaenderInWindow, readLandDraft } = await import('../server/utils/laender/sources')
const { storageKeyOf } = await import('../server/utils/cache/key')
const { fetchLgblIndex } = await import('../server/utils/laender/lgblIndex')

const fixture = (name: string, day = '2026-10-22') => readFileSync(new URL(`./fixtures/laender/${name}-${day}.html`, import.meta.url), 'utf8')
const VERORDNUNGEN_ARCHIV = fixture('ooe-verordnungen-archiv', '2026-12-26')
const YEARS = parseOoeArchivYears(VERORDNUNGEN_ARCHIV, '2026-12-26')
/** The archive's years recorded with entries; the others are served without one. */
const RECORDED = [2017, 2018, 2021, 2022, 2023, 2024]
const LISTS = new Map([
  [OOE_GESETZE, fixture('ooe-gesetze')],
  [OOE_GESETZE_ARCHIV, fixture('ooe-gesetze-archiv')],
  [OOE_VERORDNUNGEN, fixture('ooe-verordnungen')],
  [OOE_VERORDNUNGEN_ARCHIV, VERORDNUNGEN_ARCHIV],
  ...YEARS.map(({ year, url }) => [url, RECORDED.includes(year)
    ? fixture(`ooe-verordnungen-archiv-${year}`, '2026-12-26')
    : `<h1>${year}</h1><p>Archiv der Begutachtungsentwürfe von Landesverordnungen im Jahr ${year}</p>`] as const),
])
const RECORD = fixture('ooe-detail-16121')
const RUNNING_LIST = new Set(ooeVerordnungDrafts(parseOoeVerordnungen(fixture('ooe-verordnungen'))).map((v) => v.draft.id))
/** Whether a Verordnungsentwurf stands in the archive alone. */
const inArchive = (draft: { id: string }) => !RUNNING_LIST.has(draft.id)

type Answer = (signal: AbortSignal | null | undefined) => Promise<Response>
/** Reads that hang, to be let go after the test: `AbortSignal.timeout` runs on the real clock, and they hold the host's slots. */
const hanging = new Set<(reason: Error) => void>()
const never: Answer = (signal) => new Promise((_, reject) => {
  hanging.add(reject)
  signal?.addEventListener('abort', () => reject(signal.reason))
})
const maintenance: Answer = async () => new Response('<html>Wartung</html>')
/** A list's address that answers otherwise than with its page. */
const broken = new Map<string, Answer>()

/** The Landtag's pages: how one is answered, how many were asked for, how many at once. */
let answer: Answer
let asked = 0
let open = 0
let mostOpen = 0
vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
  const url = input instanceof Request ? input.url : String(input)
  const otherwise = broken.get(url)
  if (otherwise) return otherwise(init?.signal)
  const list = LISTS.get(url)
  if (list) return new Response(list)
  asked++
  mostOpen = Math.max(mostOpen, ++open)
  return answer(init?.signal).finally(() => { open-- })
}))

/** What a read gives, or the status it fails with, and the seconds it took. */
async function timed<T>(read: Promise<T>): Promise<{ value: T | null; status: number | null; seconds: number }> {
  const from = Date.now()
  let done = false
  const settling = read.then((value) => ({ value, status: null }), (err: { statusCode?: number }) => ({ value: null, status: err.statusCode ?? 500 })).finally(() => { done = true })
  while (!done) await vi.advanceTimersByTimeAsync(100)
  return { ...await settling, seconds: (Date.now() - from) / 1000 }
}

/** The list as the page asks for it, and the seconds it took. */
async function readList(status: 'open' | 'all' = 'all') {
  const { value, seconds } = await timed(readLaenderInWindow({ from: '2000-01-01', to: null }, status, ['ooe']))
  const { items, sources, undated, verdicts } = value!
  return { gesetze: items.filter((d) => d.kind === 'gesetz'), verordnungen: items.filter((d) => d.kind === 'verordnung'), undated, verdicts, state: sources[0]!.state, unread: sources[0]!.unreadEntries, seconds }
}
/** The archive as the gap beside the list names it. */
const archiveUnread = (state: 'unavailable' | 'unreadable') => [{ title: 'Archiv der Verordnungsentwürfe', url: OOE_VERORDNUNGEN_ARCHIV, state, archiveOf: 'verordnung' }]
const readPage = (number: string) => timed(readLandDraft('ooe', number))

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-10-22T10:00:00Z') })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  asked = open = mostOpen = 0
  settled.clear()
  answer = async () => new Response(RECORD)
})
afterEach(async () => {
  broken.clear()
  for (const last of kept.values()) last.standing = false
  answer = async () => new Response(RECORD)
  for (const reject of hanging) reject(new Error('over'))
  hanging.clear()
  await vi.advanceTimersByTimeAsync(5 * 60_000)
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('Oberösterreich\'s list and the Landtag\'s pages behind it', () => {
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
    answer = never
    const { gesetze, seconds } = await readList()
    expect(gesetze).toHaveLength(91)
    expect(gesetze.every((d) => d.stage === 'unknown')).toBe(true)
    // `LAND_POLICY`: twice 15 seconds.
    expect(seconds).toBeLessThan(35)
    // Two attempts for each page of the first portion, and no page begun after them.
    expect(asked).toBeLessThanOrEqual(48)
  })

  it('stands without the Verordnungen\'s archive where that fails, and names it', async () => {
    const before = await readList()
    expect(before).toMatchObject({ state: 'ok', unread: undefined })
    const listed = before.verordnungen.filter((d) => !inArchive(d))
    expect(listed.length).toBeGreaterThan(0)
    broken.set(OOE_VERORDNUNGEN_ARCHIV, maintenance)
    expect(await readList('open')).toMatchObject({ state: 'ok', unread: undefined })
    const without = await readList()
    expect(without).toMatchObject({ state: 'ok', unread: archiveUnread('unavailable'), undated: {} })
    expect(without.gesetze).toEqual(before.gesetze)
    expect(without.verordnungen.map((d) => d.id)).toEqual(listed.map((d) => d.id))
  })

  it('stands without it too where one of its pages alone fails, never with some of its drafts and no word', async () => {
    broken.set(YEARS.find((y) => y.year === 2021)!.url, maintenance)
    const list = await readList()
    expect(list).toMatchObject({ state: 'ok', unread: archiveUnread('unavailable') })
    expect(list.gesetze).toHaveLength(91)
    expect(list.verordnungen.filter(inArchive)).toEqual([])
  })

  it('keeps each law\'s join to its draft without the archive', async () => {
    const enacted = RECORD.replace(/(id="verfahren"[\s\S]*?)<\/ul>/, '$1<li><span class="datum">01.04.2026</span> Kundmachung im Landesgesetzblatt LGBl. Nr. 45/2026</li></ul>')
    answer = async () => new Response(enacted)
    const whole = (await timed(landJoins('ooe'))).value!
    expect([...whole.joins.keys()]).toEqual(['45/2026'])
    broken.set(OOE_VERORDNUNGEN_ARCHIV, maintenance)
    const without = (await timed(landJoins('ooe'))).value!
    expect([...without.joins]).toEqual([...whole.joins])
    expect(without.coversFrom).toBe(whole.coversFrom)
  })

  it('keeps a search without the archive for minutes, and says of every Verordnungsentwurf that it was not searched for', async () => {
    const search = kept.get('land-lgbl-assignment-2')!
    await readList()
    expect(search.holds(60 * 60_000)).toBe(true)
    broken.set(OOE_VERORDNUNGEN_ARCHIV, maintenance)
    const said = ({ verordnungen }: Awaited<ReturnType<typeof readList>>) => new Set(verordnungen.filter((d) => !d.active).map((d) => d.lgblSearch))
    // A Landesgesetzblatt given to a listed draft could belong to one of the archive.
    expect(said(await readList())).toEqual(new Set(['nicht-abrufbar']))
    expect([search.holds(4 * 60_000), search.holds(6 * 60_000)]).toEqual([true, false])
    // The archive reads again while that search still stands.
    broken.clear()
    search.standing = true
    expect(said(await readList())).toEqual(new Set(['nicht-abrufbar']))
    search.standing = false
    expect(said(await readList())).toEqual(new Set(['nicht-gefunden']))
  })
})

/* The search still stands when the archive drops out of the list (the prewarm reads the list anew, not the search). */
it('keeps the page\'s decisions about the finds for minutes where the archive was missing from the list', async () => {
  const { verordnungen } = await readList()
  const closed = verordnungen.find((d) => !d.active && !inArchive(d))!
  vi.mocked(fetchLgblIndex).mockResolvedValueOnce([{ nr: 'LGBl. Nr. 91/2026', typ: 'Verordnung', titel: closed.title, datum: '2026-10-15', url: null }] as never)
  const decided = () => kept.get('land-verdicts')!
  const found = await readList()
  expect(found.verordnungen.find((d) => d.id === closed.id)?.stage).toMatchObject({ detail: 'LGBl. Nr. 91/2026' })
  // Whoever keeps the drafts is told which decisions they rest on (`onCurrentVerdicts`).
  expect(found.verdicts).toEqual({ 'ooe-2000-01-01_laufend': { version: expect.any(String), builds: 0 } })
  expect(decided().holds(60 * 60_000)).toBe(true)
  kept.get('land-lgbl-assignment-2')!.standing = true
  broken.set(OOE_VERORDNUNGEN_ARCHIV, maintenance)
  expect((await readList()).unread).toEqual(archiveUnread('unavailable'))
  expect([decided().holds(4 * 60_000), decided().holds(11 * 60_000)]).toEqual([true, false])
})

describe('the archive of its Verordnungsentwürfe', () => {
  it('is part of the whole list, with the drafts no period holds counted', async () => {
    const { verordnungen, undated } = await readList()
    const archived = verordnungen.filter(inArchive).map((d) => d.id)
    expect(archived).toEqual(expect.arrayContaining(['ooe-v526873', 'ooe-v201747', 'ooe-v276206', 'ooe-v192052']))
    expect(verordnungen.filter((d) => d.id === 'ooe-v552070')).toHaveLength(1)
    // ooe-v199795 of 2018 has no Frist: no period holds it, and the list says how many there are.
    expect(archived).not.toContain('ooe-v199795')
    expect(undated).toEqual({ ooe: 1 })
  })

  it('keeps a settled year for a week, never the year just past: the Land still moves drafts there', async () => {
    await readList()
    expect([...settled].sort()).toEqual(YEARS.filter((y) => y.year <= 2024).map((y) => storageKeyOf(y.url)).sort())
  })

  it('gives a closed draft its page, with what the Land adds and what its addresses no longer hold', async () => {
    const { value: replaced } = await readPage('v526873')
    expect(replaced).toMatchObject({ documentsReplaced: ['Entwurf'], listUrl: YEARS.find((y) => y.year === 2024)!.url, draft: { active: false, deadline: '2024-03-01', lgblSearch: 'nicht-gefunden' } })
    expect((await readPage('v201747')).value).toMatchObject({ landNote: 'Das Naturschutzgebiet Bürstlingsrasen Kammerschlag wurde nicht realisiert.' })
    expect((await readPage('v253688')).value).toMatchObject({ revision: 'beside' })
  })

  it('says „gone" only where both places were read; either may fail alone', async () => {
    expect((await readPage('v1')).status).toBe(410)
    broken.set(OOE_VERORDNUNGEN, maintenance)
    expect((await readPage('v201747')).value?.draft.id).toBe('ooe-v201747')
    expect([(await readPage('v1')).status, (await readPage('v560552')).status]).toEqual([503, 503])
    broken.clear()
    broken.set(OOE_VERORDNUNGEN_ARCHIV, maintenance)
    expect((await readPage('v560552')).value?.draft.id).toBe('ooe-v560552')
    expect([(await readPage('v1')).status, (await readPage('v201747')).status]).toEqual([503, 503])
  })
})

describe('an archive that accepts and never answers', () => {
  // Two drafts' Fristen still run on this day (14. and 20.10.2026).
  const RUNNING = '2026-10-10T10:00:00Z'
  beforeEach(() => broken.set(OOE_VERORDNUNGEN_ARCHIV, never))

  it('holds neither the running Begutachtungen nor a running draft\'s page', async () => {
    vi.setSystemTime(new Date(RUNNING))
    const list = await readList('open')
    expect(list.verordnungen.map((d) => d.id)).toContain('ooe-v560552')
    expect([list.state, list.seconds < 1]).toEqual(['ok', true])
    const page = await readPage('v560552')
    expect([page.value?.draft.active, page.value?.draft.lgblSearch]).toEqual([true, undefined])
    // The archive is asked whether another draft has taken over a file, within an extra's time.
    expect(page.seconds).toBeLessThan(3)
  })

  it('ends for the whole list and a closed draft\'s page after one read\'s time, said as not read', async () => {
    const list = await readList()
    expect([list.state, list.unread, list.seconds < 35]).toEqual(['ok', archiveUnread('unavailable'), true])
    const page = await readPage('v552070')
    expect(page.value?.draft).toMatchObject({ active: false, lgblSearch: 'nicht-abrufbar' })
    expect(page.seconds).toBeLessThan(35)
  })

  it('ends as soon where it answers its first page and hangs on every other', async () => {
    broken.clear()
    for (const { url } of YEARS) broken.set(url, never)
    const list = await readList()
    expect([list.state, list.unread, list.seconds < 35]).toEqual(['ok', archiveUnread('unavailable'), true])
  })

  it('stops the whole list after the same time where each page is slow and answers', async () => {
    broken.clear()
    for (const { url } of YEARS) broken.set(url, async () => {
      await new Promise((resolve) => setTimeout(resolve, 12_000))
      return new Response(LISTS.get(url)!)
    })
    const list = await readList()
    expect([list.state, list.unread, list.seconds < 35]).toEqual(['ok', archiveUnread('unavailable'), true])
  })
})
