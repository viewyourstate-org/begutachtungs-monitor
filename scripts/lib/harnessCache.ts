/**
 * Opt-in disk cache for upstream traffic, for harness and CI runs
 * (`--cache`, and the SSR smoke test's cassette).
 *
 * The harness fetches a few hundred RIS documents per run. Iterating on the
 * engine against a live API means minutes per measurement, which is the
 * difference between testing a hypothesis and guessing at one. Nothing here
 * ships: the production path (`server/utils/kons/konsCache.ts`) keeps its own
 * Nitro cache.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { Buffer } from 'node:buffer'
import { join } from 'node:path'
import { konsPageCount, konsQuery, konsRefOf } from '../../server/utils/ris/konsLaw'

/**
 * Whether a cached body is a PDF that survived being stored.
 *
 * The rename from `.txt` to `.bin` stopped new corruption; it could not
 * restore the bytes already lost, and three of the 114 cached PDFs stayed
 * damaged — runs of U+FFFD where a deflate stream used to be. pdf.js reads
 * such a file as an *empty* document rather than failing, so the harness
 * scored one production draft on nothing at all and reported "2/3" (128/ME,
 * Bilanzbuchhaltungsgesetz, 2026-09-09).
 *
 * An input the measurement cannot detect as broken is worse than a missing
 * one: the number it produces looks like evidence. So a body that claims to
 * be a PDF has to end like one and must not be littered with replacement
 * characters.
 *
 * "Littered", not "free of": U+FFFD is three ordinary bytes, and across two
 * megabytes of compressed streams a handful occur by chance — five of the
 * 114 cached PDFs carry exactly one and parse perfectly. A round trip
 * through UTF-8 replaces *every* byte it cannot decode, so real damage is
 * tens of thousands of them. Rejecting a single occurrence would refuse to
 * cache sound documents and re-fetch them on every run.
 */
const MAX_INCIDENTAL_FFFD = 16
const FFFD = Buffer.from([0xef, 0xbf, 0xbd])

function pdfIsIntact(body: Buffer): boolean {
  if (!body.subarray(0, 5).toString('latin1').startsWith('%PDF-')) return true
  if (!body.subarray(-2048).toString('latin1').includes('%%EOF')) return false
  let seen = 0
  for (let at = body.indexOf(FFFD); at !== -1; at = body.indexOf(FFFD, at + 3)) {
    if (++seen > MAX_INCIDENTAL_FFFD) return false
  }
  return true
}

/**
 * A RIS search: a query on a RIS host that pages (`Seitennummer`) and names
 * no single document (`Dokumentnummer`). Its answer is whatever RIS holds on
 * the day of asking — unlike a document, which a NOR keeps fixed.
 */
export function isRisSearch(url: string): boolean {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }
  if (parsed.hostname !== 'data.bka.gv.at' && !parsed.hostname.endsWith('ris.bka.gv.at')) return false
  return parsed.searchParams.has('Seitennummer') && !parsed.searchParams.has('Dokumentnummer')
}

/**
 * The Begut list: the RIS search whose answer is the harness's window.
 *
 * Narrower than `isRisSearch` on purpose. The other RIS searches of an annex
 * run are the standing-law lookups (`Applikation=BrKons`), some 3.300 per
 * run, pinned to the draft's Beginn by `Fassung.FassungVom`: fetched afresh
 * they would put every run online and move nothing about which drafts are
 * measured. Whether RIS corrected one of them after the fact is the other
 * question `annex-drift.yml` names, and it stays handwork — except where the
 * law's history on disk already contradicts the search
 * (`searchContradictedByHistory`).
 */
export function isBegutSearch(url: string): boolean {
  return isRisSearch(url) && new URL(url).searchParams.get('Applikation') === 'Begut'
}

/**
 * A standing-law search: RIS's consolidated law as it stood on one day
 * (`Applikation=BrKons` with `Fassung.FassungVom`, `ris/konsLaw.ts`). Its
 * answer is what RIS held then about that day; the law's history, the same
 * query without the day, is another request.
 */
export function isStandingLawSearch(url: string): boolean {
  if (!isRisSearch(url)) return false
  const params = new URL(url).searchParams
  return params.get('Applikation') === 'BrKons' && params.has('Fassung.FassungVom')
}

/** One page of a law's version history, at the address `paragraphHistory` (`ris/konsLaw.ts`) asks — the cache key is the address. */
export function historyPageUrl(gesetzesnummer: string, page: number): string {
  return konsQuery({ Gesetzesnummer: gesetzesnummer, DokumenteProSeite: 'OneHundred', Seitennummer: String(page) })
}

/** One record of a BrKons answer, as far as the coherence rule reads it. */
interface KonsRecordStamp {
  gesetzesnummer: string
  nor: string
  /** `Geaendert`: the day RIS last changed the record */
  changed: string
  from: string
  until: string | null
  /** The BGBl numbers a search by `Kundmachungsorgannummer` finds the record by: its Stammnorm, its Novellen, its Kundmachung line */
  numbers: string[]
  kundmachung: string
}

/** A cached BrKons answer, parsed — null for a body that is not JSON. */
function konsBodyOf(body: Buffer): unknown {
  try {
    return JSON.parse(body.toString('utf8'))
  } catch {
    return null
  }
}

/**
 * A BrKons answer's records — empty for a body that is not one. The fields
 * the production reader has are read by it (`konsRefOf`); `Geaendert` and the
 * BGBl numbers it does not keep are read beside it. Untyped JSON, so `any`, as
 * in `ris/konsLaw.ts`.
 */
function konsRecordsOf(parsed: unknown): KonsRecordStamp[] {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const refs = (parsed as any)?.OgdSearchResult?.OgdDocumentResults?.OgdDocumentReference
  return (Array.isArray(refs) ? refs : refs ? [refs] : []).flatMap((r: any): KonsRecordStamp[] => {
    const ref = konsRefOf(r)
    if (!ref) return []
    const meta = r.Data.Metadaten
    const b = meta.Bundesrecht.BrKons
    return [{
      gesetzesnummer: ref.gesetzesnummer ?? '',
      nor: ref.nor,
      changed: String(meta?.Allgemein?.Geaendert ?? ''),
      from: ref.inkrafttreten ?? '',
      until: typeof ref.ausserkrafttreten === 'string' ? ref.ausserkrafttreten : null,
      numbers: [b.StammnormBgblnummer, ...(Array.isArray(b.NovellenBgblnummer) ? b.NovellenBgblnummer : [b.NovellenBgblnummer])].filter((n): n is string => typeof n === 'string'),
      kundmachung: ref.kundmachungsorgan ?? '',
    }]
  })
  /* eslint-enable @typescript-eslint/no-explicit-any */
}

/**
 * The cached pages of one paged query that make one answer: page 1, and the
 * pages after it as far as page 1's count reaches (`konsPageCount`, as
 * `paragraphHistory` reads it) and the disk holds them. A page beyond the
 * count is left from an older, longer answer and is not part of this one.
 * Null where page 1 is not on disk.
 */
function cachedPageFiles(dir: string, pageUrl: (page: number) => string): string[] | null {
  const first = cacheFile(dir, pageUrl(1), null)
  if (!existsSync(first)) return null
  const count = konsPageCount(konsBodyOf(readFileSync(first)))
  const files = [first]
  for (let page = 2; page <= count; page++) {
    const file = cacheFile(dir, pageUrl(page), null)
    if (!existsSync(file)) break
    files.push(file)
  }
  return files
}

/** Every record of the cached pages of one paged query (`cachedPageFiles`). */
function cachedPages(dir: string, pageUrl: (page: number) => string): KonsRecordStamp[] | null {
  return cachedPageFiles(dir, pageUrl)?.flatMap((file) => konsRecordsOf(konsBodyOf(readFileSync(file)))) ?? null
}

/** The calendar day in Vienna, which is RIS's day, of an instant. */
const viennaDay = (at: Date) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Vienna' }).format(at)

/**
 * A `fresh` rule that keeps a law's standing-law search and its history from
 * one state of RIS: a cached search is asked again, once, where the law's
 * cached history holds a record RIS changed on or after the day the search
 * was fetched, and that record's standing on the search's day disagrees with
 * the search — in force then but missing from it, or in it but not in force.
 *
 * WHY (13.12.2026). The annex check reads a law twice: the §§ in force on
 * the draft's day (the search), and, for a § the search lacks, the law's
 * history, which `bridgeVersionGap` reads for a version gap. On 20.11.2026
 * RIS corrected eleven §§ of the Kulturgüterrückgabegesetz (an end date
 * typed 24.03.2025 for 24.03.2026). The drift alarm's carried cache held the
 * search for 22.07.2025 from September, which lacks the eleven, and a
 * history fetched after the correction, which no longer shows the gap: the
 * bridge had nothing to bridge, and the draft was measured at 0 of 32 §§
 * checked — a state RIS never served. Live it is 11 confirmed.
 *
 * Compared is only what the search asks for: a search by
 * `Gesetzesnummer` the whole law, a search by `Kundmachungsorgannummer`
 * the versions that number names (Stammnorm, Novelle or Kundmachung line) —
 * the rest of the law is missing from that answer by design. A search by
 * title cannot be mirrored and is left as it is; the resolver reads the law
 * it finds by its Gesetzesnummer, which is covered.
 *
 * WHY NOT EVERY CHANGE. RIS stamps a record `Geaendert` whenever it touches
 * it, and an ordinary amendment touches the version it ends. Re-asking every
 * search whose law changed since asked 283 searches again on one table-path
 * run over the local cache, nearly all of laws amended after the draft's
 * day, whose answer for that day had not moved. Only a record whose standing
 * on the day disagrees with the search can make the two answers incoherent;
 * a record unchanged since the search agreed with it then.
 *
 * The pages of one query go together: once a page was asked again in this
 * run, a page of the same query fetched before the run is asked again too.
 * Without that, the first measurement asked the Bankwesengesetz's page 1
 * again and kept its pages 2 and 3 from September. For the same reason a
 * query is dated by its oldest cached page, and read only as far as its
 * page 1 counts: a page left from an older, longer answer is not in it.
 *
 * `Geaendert` is a day, so a record changed on the day the search was
 * fetched counts: the day does not say which came first. A search fetched in
 * this run is never asked again (`runStart`): within a run both answers are
 * the same RIS, and a disagreement left then is RIS's own, not the cache's.
 *
 * One direction only: a history older than its search. A history first
 * fetched in this run, after an old search was read, is caught by the next
 * run, not by this one.
 */
export function searchContradictedByHistory(dir: string, runStart: Date = new Date()): (url: string) => Date | false {
  const histories = new Map<string, KonsRecordStamp[]>()
  /** The law's cached history; kept once found, never kept missing — it may arrive later in the run. */
  const historyOf = (gesetzesnummer: string): KonsRecordStamp[] => {
    const known = histories.get(gesetzesnummer)
    if (known) return known
    const found = cachedPages(dir, (page) => historyPageUrl(gesetzesnummer, page))
    if (found) histories.set(gesetzesnummer, found)
    return found ?? []
  }
  return (url) => {
    if (!isStandingLawSearch(url)) return false
    const file = cacheFile(dir, url, null)
    if (!existsSync(file)) return false
    if (statSync(file).mtime >= runStart) return false
    const params = new URL(url).searchParams
    const own = params.get('Gesetzesnummer')
    const number = params.get('Kundmachungsorgannummer')
    if (!own && !number) return false
    const asked = (r: KonsRecordStamp) => !number || r.numbers.includes(number) || new RegExp(`Nr\\.\\s*${number.replace('/', '\\/')}(?!\\d)`).test(r.kundmachung)
    const day = params.get('Fassung.FassungVom')!
    const pageOf = (page: number) => {
      const pageUrl = new URL(url)
      pageUrl.searchParams.set('Seitennummer', String(page))
      return pageUrl.toString()
    }
    // The pages of one query from one state of RIS: once one was asked again
    // in this run, the others follow, or a § could move between pages unseen.
    for (let page = 1; existsSync(cacheFile(dir, pageOf(page), null)); page++) {
      if (statSync(cacheFile(dir, pageOf(page), null)).mtime >= runStart) {
        console.warn(`harness-cache: neu gefragt, Seite ${page} derselben Abfrage ist in diesem Lauf neu gefragt — ${url}`)
        return runStart
      }
    }
    // The law is known up front for a search by Gesetzesnummer: without its
    // history on disk there is nothing to compare, and the search's pages
    // are not parsed — most of the ~3.300 searches of a run end here.
    if (own && !histories.has(own) && !existsSync(cacheFile(dir, historyPageUrl(own, 1), null))) return false
    // The pages of the same query that make its answer: a law's records may
    // run over two. They are as old as the oldest of them — judged page by
    // page, a page fetched after a correction would keep, beside one asked
    // again, an earlier page from before it.
    const files = cachedPageFiles(dir, pageOf) ?? [file]
    const fetched = new Date(Math.min(...[file, ...files].map((f) => statSync(f).mtime.getTime())))
    const search = files.flatMap((f) => konsRecordsOf(konsBodyOf(readFileSync(f))))
    const listed = new Set(search.map((r) => r.nor))
    const laws = new Set(search.map((r) => r.gesetzesnummer).filter(Boolean))
    if (own) laws.add(own)
    const fetchedDay = viennaDay(fetched)
    const inForce = (r: KonsRecordStamp) => r.from !== '' && r.from <= day && (r.until === null || r.until >= day)
    const disagreeing = [...laws].flatMap((law) => historyOf(law).filter((r) => r.gesetzesnummer === law && asked(r) && r.changed >= fetchedDay && inForce(r) !== listed.has(r.nor)))
    if (disagreeing.length === 0) return false
    console.warn(`harness-cache: neu gefragt, die Fassungsliste des Gesetzes widerspricht der Abfrage (${disagreeing.map((r) => `${r.nor} geändert ${r.changed}`).slice(0, 3).join(', ')}${disagreeing.length > 3 ? ', …' : ''}) — ${url}`)
    return runStart
  }
}

/**
 * Every question whose answer can change once a new law is published: a query
 * to the RIS API, whatever its parameters, and Parliament's JSON about an
 * item. A document under its own address does not change and stays cached.
 *
 * WHY (23.11.2026). Scored from the frozen cache, 38 of the 53 laws in the 18
 * newest Bundesgesetzblätter read „in keiner Fassung genannt": the version
 * lists on disk predated them, while RIS had consolidated every one. A law
 * the cache cannot see looks exactly like a law RIS has not reached.
 */
export function isLiveQuery(url: string): boolean {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }
  if (parsed.hostname === 'data.bka.gv.at') return !parsed.searchParams.has('Dokumentnummer')
  return parsed.hostname.endsWith('parlament.gv.at') && parsed.searchParams.has('json')
}

export interface FetchCacheOptions {
  /**
   * Requests the disk never answers: they are fetched every time, and the
   * answer is still written, so a later run can replay it on purpose.
   *
   * The Begut list is one constant URL per page. Served from disk for ever,
   * it froze every annex and fault-injection round from 09.09.2026 on at
   * that day's list, and the weekly drift alarm — whose CI cache is carried
   * from week to week — could not see a new draft, which is the only thing
   * that can show a ressort's new layout (20.11.2026).
   *
   * A date instead of `true` (24.11.2026): the disk answers only where it
   * fetched the request at or after that date. A law's version list is
   * stale until RIS has consolidated the law, and fixed after it.
   */
  fresh?: (url: string) => boolean | Date
  /**
   * Answer the `fresh` requests from disk after all, where it holds them: an
   * offline replay, chosen and said. Only those `fresh` names with `true`: a
   * request it dates (`searchContradictedByHistory`) still goes upstream.
   */
  replay?: boolean
}

/** Where the answer to a `fresh` request came from in this run. */
export interface ServedRequest {
  url: string
  fromCache: boolean
  /** When the answer was fetched: now, or the cache file's mtime for a replayed one */
  fetchedAt: Date
}

export interface FetchCache {
  /** Every request the `fresh` predicate named, in order — the list, not the documents. */
  served: ServedRequest[]
}

/**
 * The file that holds a request's answer.
 *
 * THE BODY IS PART OF THE KEY, since the SSR smoke test
 * (`scripts/ci/ssrSmoke.ts`) records Parliament traffic too: its Filter
 * API is one POST URL per list, and which rows come back is decided
 * entirely by the JSON body — `…/data/81` for GP XXVII and for GP XXVIII
 * is the same address. Keyed by URL alone the second period would have
 * been served the first one's rows, silently.
 *
 * A request WITHOUT a body hashes exactly as before, so every RIS entry
 * already on disk keeps its name and the drift alarm's cache
 * (`annex-drift.yml`, warmed since 16.09.2026) stays warm. What does get
 * new names is the Parliament traffic of `corpus/bgblStation.ts`, the one
 * other script that installs this cache and POSTs: those entries are
 * fetched once more, and they are exactly the ones that could collide
 * before.
 */
function cacheFile(dir: string, url: string, body: string | null): string {
  const hasher = createHash('sha1').update(url)
  if (body !== null) hasher.update('\u0000').update(body)
  return join(dir, `${hasher.digest('hex')}.bin`)
}

/** Whether the disk holds the answer to a GET of this address: a harness can choose its population without a request. */
export function isCached(dir: string, url: string): boolean {
  return existsSync(cacheFile(dir, url, null))
}

export function installFetchCache(dir: string, options: FetchCacheOptions = {}): FetchCache {
  mkdirSync(dir, { recursive: true })
  const real = globalThis.fetch
  const served: ServedRequest[] = []
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    // The cache key: a Request's url, a URL's href (as `String` gives it),
    // the string itself. Not `instanceof URL`, which a URL of another realm fails.
    const url = typeof input === 'string' ? input : 'url' in input ? input.url : String(input)
    const rule = options.fresh?.(url) ?? false
    const tracked = rule === true
    // Bodies are stored as bytes, not as a string. Round-tripping a PDF
    // through `res.text()` and back through utf8 corrupts every deflate
    // stream in it — pdf.js then reports "Bad FCHECK in flate stream" and
    // the document parses as empty (2026-09-09).
    const file = cacheFile(dir, url, typeof init?.body === 'string' ? init.body : null)
    const onDisk = existsSync(file) && (!(rule instanceof Date) || statSync(file).mtime >= rule)
    // A fresh request goes upstream even when the disk holds it, and a failure
    // there fails the run: an old list served in place of a failed one would
    // be the stale window again, unsaid.
    if ((!tracked || options.replay) && onDisk) {
      const cached = readFileSync(file)
      if (pdfIsIntact(cached)) {
        if (tracked) served.push({ url, fromCache: true, fetchedAt: statSync(file).mtime })
        return new Response(cached, { status: 200 })
      }
      // Damaged on disk from an earlier run: drop it and fetch again rather
      // than measure against an empty document.
      console.warn(`harness-cache: verworfen, beschädigtes PDF im Cache — ${url}`)
      rmSync(file, { force: true })
    }
    const fetchedAt = new Date()
    const res = await real(input, init)
    if (res.ok) {
      const body = Buffer.from(await res.arrayBuffer())
      if (pdfIsIntact(body)) writeFileSync(file, body)
      if (tracked) served.push({ url, fromCache: false, fetchedAt })
      return new Response(body, { status: 200, headers: res.headers })
    }
    return res
  }) as typeof fetch
  return { served }
}
