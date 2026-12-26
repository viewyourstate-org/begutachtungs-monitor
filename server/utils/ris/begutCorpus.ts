/**
 * Upstream client for the RIS OGD API, Applikation=Begut
 * (docs/api-exploration.md, „Begut").
 *
 * Same cache rules as parliament/drafts.ts: caching only at the leaves, SWR
 * only bounded (`cache/stale.ts`), errors thrown rather than cached. RIS reports errors inside an HTTP-200
 * envelope (`OgdSearchResult.Error`), so success is checked on the body.
 * The full Begut corpus is ~4,600 records = 46 pages of 100; it changes a
 * few times a week, so one fetch per day is plenty.
 */
import type { RisMapResponse, RisMapRow } from '#shared/types'
import { GP_RE } from '#shared/utils/gp'
import { getDraftsForGp } from '../parliament/drafts'
import {
  dedupeMeRows,
  joinRisToMe,
  RULE_VERSION,
  toMeListRows,
  type JoinCandidate,
} from './risJoin'
// Record shape and flattening live in `risRecord.ts` (pure, so scripts and
// vitest can run the shipped mapper); both are auto-imported server-side, so
// nothing is re-exported here.
import { asArray, begutCollector, flattenRisRecord, risDocumentUrl, type RisBegutFlat } from './risRecord'
import { RIS_API_BASE, risJson, sleep, type UpstreamPolicy } from '../upstream/fetch'
import { isWaitingForFresh, staleWithin } from '../cache/stale'
import { RIS_CORPUS_STALE_S, RIS_JOIN_STALE_S } from '../cache/ttl'

const RIS_PAGE_SIZE = 100
const RIS_MAX_PAGES = 80
const RIS_TIMEOUT_MS = 20_000
const RIS_MAX_RETRIES = 2
const RIS_RETRY_BACKOFF_MS = 1_000
const RIS_PAGE_PAUSE_MS = 300
// 20 h, not 24: the prewarm timer fires daily, and a TTL equal to its period
// would let the timer find a still-valid cache and refresh nothing. Since the
// corpus is served stale up to its limit (`RIS_CORPUS_STALE_S`), the timer
// finds it expired and gets it at once; the refresh runs behind its request.
// Only after a restart, with nothing to serve, does the prewarm wait for it.
const RIS_CORPUS_TTL_S = 60 * 60 * 20
const RIS_MAP_TTL_S = 60 * 30
const RIS_POLICY: UpstreamPolicy = {
  timeoutMs: RIS_TIMEOUT_MS,
  retries: RIS_MAX_RETRIES,
  backoffMs: (attempt) => RIS_RETRY_BACKOFF_MS * attempt,
  accept: 'application/json',
  // Every non-OK status is retried here, not only 5xx — the behaviour this
  // client had before the shared one, kept because the corpus fetch runs
  // unattended in the prewarm and a page lost to a transient 4xx would
  // silently shorten it.
  retryOnHttpError: true,
}

/** One copy serves several readers at once (`getRisBegutCorpus`): a reader changes nothing in it. */
interface RisBegutCorpus {
  readonly fetchedAt: string
  readonly hits: number
  readonly records: readonly RisBegutFlat[]
}

// Loosely typed: the OGD JSON is generated from XML and not contractual.
/* eslint-disable @typescript-eslint/no-explicit-any */

async function fetchRisPage(page: number, openOn?: string): Promise<{ hits: number; docs: any[] }> {
  const params = new URLSearchParams({
    Applikation: 'Begut',
    DokumenteProSeite: 'OneHundred',
    Seitennummer: String(page),
    'Sortierung.SortedByColumn': 'EndeBegutachtungsfrist',
    'Sortierung.SortDirection': 'Ascending',
    ...(openOn ? { InBegutachtungAm: openOn } : {}),
  })
  let result: any
  try {
    result = await risJson<any>(`${RIS_API_BASE}?${params}`, RIS_POLICY)
  } catch (cause) {
    throw createError({ statusCode: 502, statusMessage: 'RIS-API nicht erreichbar', cause })
  }
  const docs = asArray<any>(result.OgdDocumentResults?.OgdDocumentReference)
  const hits = Number(result.OgdDocumentResults?.Hits?.['#text'] ?? 0)
  return { hits, docs }
}
/**
 * One page of the result set, as RIS sent it. The politeness pause sits
 * inside the function, so it is paid on a fetch and not on a cache hit:
 * re-flattening the corpus from 46 cached pages must not cost 14 seconds of
 * sleeping. Bypassing the cache keeps the pause, because it is part of `fn`.
 *
 * **Cached in dev only.** The pages exist so that re-deriving the corpus
 * after a worker reload costs no network (`cache/base.ts`), and that is a dev
 * concern by construction. In production they would earn nothing: page and
 * corpus share the 20 h TTL and expire together, so a rebuild re-fetches
 * either way — and until then the raw pages hold the whole corpus a second
 * time in its bulkier form, for no hit that would not have happened anyway
 * (measured 2026-09-09, warm resident memory on the VPS: 133 MB with the
 * pages cached, 90 MB without, of 952).
 */
const risPage = defineCachedFunction(
  async (page: number): ReturnType<typeof fetchRisPage> => {
    await sleep(RIS_PAGE_PAUSE_MS)
    return fetchRisPage(page)
  },
  {
    name: 'ris-begut-page',
    getKey: (page: number) => String(page),
    maxAge: RIS_CORPUS_TTL_S,
    swr: false,
    shouldBypassCache: () => !import.meta.dev,
  },
)
/**
 * The records in Begutachtung on one day, for the repair of a day paging
 * broke (`begutCollector`, `ris/risRecord.ts`). Cached like the pages and for
 * the same reason: re-deriving the corpus in dev costs no network.
 */
const risOpenOn = defineCachedFunction(
  async (day: string): Promise<any[]> => {
    const docs: any[] = []
    for (let page = 1; page <= RIS_MAX_PAGES; page++) {
      await sleep(RIS_PAGE_PAUSE_MS)
      const res = await fetchRisPage(page, day)
      docs.push(...res.docs)
      if (res.docs.length < RIS_PAGE_SIZE || page * RIS_PAGE_SIZE >= res.hits) break
    }
    return docs
  },
  {
    name: 'ris-begut-open-on',
    getKey: (day: string) => day,
    maxAge: RIS_CORPUS_TTL_S,
    swr: false,
    shouldBypassCache: () => !import.meta.dev,
  },
)
/* eslint-enable @typescript-eslint/no-explicit-any */

/**
 * The whole Begut corpus, flattened and deduped by ID, as the cache holds it.
 *
 * Derived, not fetched: `flattenRisRecord` decides among other things
 * whether a draft has a Textgegenüberstellung, and a field it stopped
 * writing would read as "there is none" — a wrong answer, not a stale one.
 * The pages underneath are the cached half (`cache/base.ts`).
 */
const readRisBegutCorpus = defineCachedFunction(
  async (): Promise<RisBegutCorpus> => {
    const collected = begutCollector(flattenRisRecord)
    let hits = 0
    for (let page = 1; page <= RIS_MAX_PAGES; page++) {
      const res = await risPage(page)
      hits = res.hits
      collected.add(res.docs)
      if (res.docs.length < RIS_PAGE_SIZE || page * RIS_PAGE_SIZE >= hits) break
    }
    // Paging skips a record wherever it sends another twice; the day of the
    // repeat is asked for whole (`begutCollector`).
    for (const day of collected.takeRepeatedDays()) collected.add(await risOpenOn(day))
    // What is still short is said, not swallowed: the list of drafts and the
    // join would otherwise show a gap as an absence.
    if (collected.missing(hits) > 0) console.warn(`[ris-begut] ${collected.size} von ${hits} Datensätzen gelesen, ${collected.missing(hits)} fehlen nach der Nachlese`)
    const records = collected.records('Ascending')
    const corpus = { fetchedAt: new Date().toISOString(), hits, records }
    corpusIndex = indexOf(corpus)
    share(corpus)
    return corpus
  },
  { name: 'ris-begut-corpus', base: DERIVED_CACHE, getKey: () => 'all', ...staleWithin(RIS_CORPUS_TTL_S, RIS_CORPUS_STALE_S) },
)

/**
 * ONE COPY FOR EVERY READER OF THE MOMENT (29.11.2026). A hit on the cache
 * parses 10 MB of JSON into some 50 MB of objects, for each reader its own.
 * The readers come together: the join map and the list of drafts without a
 * Gegenstand live 30 minutes each and for two periods, so after a quiet half
 * hour one page rebuilds all four, and each build holds its copy while it
 * waits for the others. Five copies at once stood in the heap snapshot of a
 * replayed crash (23,433 records of 4,624), with the caches full and eight
 * visitors at the door.
 *
 * So a read under way is shared, and a copy some reader still holds is handed
 * to the next one. Weakly: what nobody holds any more is the collector's, and
 * nothing is kept for a reader who may never come.
 *
 * The same answer as the cache's, by the cache's own rules. A copy answers
 * only while the cache still holds the corpus, as the index below does. Within
 * its lifetime it is what the cache would serve. Past it, only a reader who
 * takes stale values gets it (`isWaitingForFresh`), for a minute after the
 * read that started the refresh: the next read asks the cache again, so a
 * refresh that failed is tried again. A build in this process replaces it.
 */
let shared: { readAt: number; corpus: WeakRef<RisBegutCorpus> } | null = null

/** The reads under way: a reader waiting for fresh values may wait for a rebuild, a visitor may not. */
const reading: { fresh: Promise<RisBegutCorpus> | null; stale: Promise<RisBegutCorpus> | null } = { fresh: null, stale: null }

const SHARE_STALE_MS = 60_000

function share(corpus: RisBegutCorpus): void {
  // A stale read that ends after the refresh it started does not take the fresh copy's place.
  const held = shared?.corpus.deref()
  if (held && held.fetchedAt > corpus.fetchedAt) return
  shared = { readAt: Date.now(), corpus: new WeakRef(corpus) }
}

async function sharedCorpus(): Promise<RisBegutCorpus | null> {
  const corpus = shared?.corpus.deref()
  if (!shared || !corpus) return null
  const fresh = Date.now() - Date.parse(corpus.fetchedAt) <= RIS_CORPUS_TTL_S * 1000
  const staleAllowed = !isWaitingForFresh() && Date.now() - shared.readAt <= SHARE_STALE_MS
  if (!fresh && !staleAllowed) return null
  return (await useStorage().hasItem(CORPUS_STORAGE_KEY)) ? corpus : null
}

/** The whole Begut corpus. Shared between readers: read it, never change it. */
export async function getRisBegutCorpus(): Promise<RisBegutCorpus> {
  const held = await sharedCorpus()
  if (held) return held
  const way = isWaitingForFresh() ? 'fresh' : 'stale'
  reading[way] ??= readRisBegutCorpus()
    .then((corpus) => {
      share(corpus)
      return corpus
    })
    .finally(() => {
      reading[way] = null
    })
  return reading[way]
}

/**
 * ONE RECORD WITHOUT THE CORPUS (26.10.2026). A draft page, or one of its
 * sections, needs one record of the ~4.600 — and `getRisConsultation` found
 * it by reading the whole corpus out of the cache: 10 MB of JSON parsed into
 * ~50 MB of objects to keep one, twice on a first page view and once per
 * section. Over the prewarm's pages those reads were the largest burst left
 * on the heap.
 *
 * So the build that makes a corpus files its records by id as well: their
 * JSON as one block of UTF-8 bytes beside the heap, and where each record
 * lies in it. A
 * lookup decodes a few kilobytes and parses a fresh copy, so no reader
 * shares an object with another. The block is the corpus once more, ~10 MB
 * beside the heap; there is one, and the next build replaces it.
 *
 * TIED TO THE CORPUS IT CAME FROM, so no answer can differ from a read of
 * the corpus: the index answers only while the cache still holds the
 * corpus built with it — not past that corpus's lifetime, counted from a
 * moment before Nitro stamps it, and not once the budget has pushed the
 * corpus out. Then a lookup reads the corpus as it always did: a fresh one
 * where it is gone, failing as that build fails.
 */
interface CorpusIndex {
  fetchedAt: string
  builtAt: number
  /** Every record's JSON, its UTF-8 bytes. */
  block: Buffer
  /** Where each record's bytes lie in `block`, by RIS id. */
  spans: Map<string, readonly [number, number]>
}

/** The index of the corpus this process built last. */
let corpusIndex: CorpusIndex | null = null

/**
 * Where Nitro keeps the corpus: `[base, group, name, key + '.json']` joined
 * by colons, the group `nitro/functions` by default (nitropack 2.13,
 * runtime/internal/cache.mjs; `tests/risCorpusIndex.test.ts` holds both
 * halves — this key and the corpus's options above).
 */
const CORPUS_STORAGE_KEY = [DERIVED_CACHE, 'nitro/functions', 'ris-begut-corpus', 'all.json'].join(':')

/** Each record is written out twice, once for its length: no more than one stands as a string, where all 4,600 took 20 MB of the heap beside the corpus. */
function indexOf(corpus: RisBegutCorpus): CorpusIndex {
  let size = 0
  for (const r of corpus.records) size += Buffer.byteLength(JSON.stringify(r))
  const block = Buffer.allocUnsafeSlow(size)
  const spans = new Map<string, readonly [number, number]>()
  let at = 0
  for (const r of corpus.records) {
    const end = at + block.write(JSON.stringify(r), at)
    spans.set(r.id, [at, end])
    at = end
  }
  return { fetchedAt: corpus.fetchedAt, builtAt: Date.now(), block, spans }
}

function recordIn(index: CorpusIndex, id: string): RisBegutFlat | null {
  const span = index.spans.get(id)
  return span ? (JSON.parse(index.block.toString('utf8', span[0], span[1])) as RisBegutFlat) : null
}

/** Whether the cache still serves the corpus `index` was built with. */
async function stillServed(index: CorpusIndex): Promise<boolean> {
  if (Date.now() - index.builtAt <= RIS_CORPUS_TTL_S * 1000 && (await useStorage().hasItem(CORPUS_STORAGE_KEY))) return true
  // Gone or expired: the index answers nothing more, and need not be kept.
  if (corpusIndex === index) corpusIndex = null
  return false
}

/** One record of the corpus by RIS id — what `getRisBegutCorpus().records.find(…)` would answer. */
export async function getRisBegutRecord(id: string): Promise<RisBegutFlat | null> {
  const index = corpusIndex
  if (index && (await stillServed(index))) return recordIn(index, id)
  const corpus = await getRisBegutCorpus()
  // Read just now, or built just now with its index.
  if (corpusIndex?.fetchedAt === corpus.fetchedAt) return recordIn(corpusIndex, id)
  const record = corpus.records.find((r) => r.id === id)
  // The reader's own, as `recordIn` gives it: the corpus is shared.
  return record ? structuredClone(record) : null
}

function toMapRow(
  row: { cite: string; inr: number; status: RisMapRow['status']; tier: RisMapRow['tier']; risId: string | null; reason: string | null; candidates: JoinCandidate[] },
  byId: Map<string, RisBegutFlat>,
): RisMapRow {
  const c = row.risId ? row.candidates.find((x) => x.risId === row.risId) ?? null : null
  const rec = row.risId ? byId.get(row.risId) ?? null : null
  return {
    citation: row.cite,
    inr: row.inr,
    status: row.status,
    tier: row.tier,
    risId: row.risId,
    risKurztitel: c?.risKurztitel ?? null,
    risUrl: row.risId ? risDocumentUrl(row.risId) : null,
    risDocument: rec?.mainDocument ?? null,
    textComparison: rec?.textComparison ?? null,
    textComparisonParts: rec?.textComparisonParts ?? [],
    // `?? []` twice over: no record, or a corpus cached before the field existed.
    textComparisonCandidates: rec?.textComparisonCandidates ?? [],
    textComparisonBundles: rec?.textComparisonBundles ?? [],
    explanations: rec?.explanations ?? null,
    score: c?.score ?? null,
    risBeginn: rec?.beginn ?? null,
    endeOffsetDays: c?.endOffset ?? null,
    risEnde: c?.ende ?? null,
    reason: row.reason,
  }
}

/** RIS ↔ ME map for one GP: list 81 (cached) joined against the RIS corpus (cached). */
export const getRisMapForGp = defineCachedFunction(
  async (gp: string): Promise<RisMapResponse> => {
    if (!GP_RE.test(gp)) throw createError({ statusCode: 400, statusMessage: 'Ungültige Gesetzgebungsperiode' })
    const [drafts, corpus] = await Promise.all([getDraftsForGp(gp), getRisBegutCorpus()])
    const mes = dedupeMeRows(toMeListRows(drafts.items))
    const byId = new Map(corpus.records.map((r) => [r.id, r]))
    const rows = joinRisToMe(mes, corpus.records).map((r) => toMapRow(r, byId))
    const counts: RisMapResponse['counts'] = { matched: 0, matched_weak: 0, ambiguous: 0, unmatched: 0 }
    for (const r of rows) counts[r.status]++
    return {
      gp,
      ruleVersion: RULE_VERSION,
      risFetchedAt: corpus.fetchedAt,
      risRecordsConsidered: corpus.records.length,
      counts,
      rows,
    }
  },
  { name: 'ris-map-gp', base: DERIVED_CACHE, getKey: (gp: string) => gp, ...staleWithin(RIS_MAP_TTL_S, RIS_JOIN_STALE_S) },
)
