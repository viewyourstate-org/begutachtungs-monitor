/**
 * The coherence rule of the harness cache: a law's two RIS answers come from
 * one state of RIS. The §§ in force on a day and the law's history are
 * separate requests; combined across a correction in RIS, a sound draft
 * measured 0 of 32 §§ checked. A harness that wants the rule passes
 * `searchContradictedByHistory` as `fresh` to `installFetchCache`.
 *
 * A module of its own because it reads RIS answers as the production reader
 * does (`ris/konsLaw.ts`), and `harnessCache.ts` must import node built-ins
 * only: the memory harness (`scripts/harness/memory/serve-plain.mjs`) loads
 * it with plain node, which resolves no extensionless import. The import of
 * `konsLaw` there stopped the heap measurement before a deploy (14.12.2026).
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import type { Buffer } from 'node:buffer'
import { konsPageCount, konsQuery, konsRefOf } from '../../server/utils/ris/konsLaw'
import { cacheFile, isStandingLawSearch } from './harnessCache'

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
