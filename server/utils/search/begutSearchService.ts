/**
 * Full-text search over a period's Begutachtungen and Regierungsvorlagen.
 *
 * Nuxt-aware glue around the pure module `begutSearch.ts`. Three steps, and
 * none of them builds an index: RIS searches (`Suchworte` and
 * `InBegutachtungAm` in one call, ~165 ms; measured 18.09.2026, „Wolf"
 * returns 13 records and not one of them carries the word in its metadata),
 * the corpus and its join resolve the document number onto a page of this
 * monitor (`ris/begutCorpus.ts`), and `begutSearch.ts` finds the place of the
 * hit, which RIS does not return.
 *
 * RIS FINDS MORE THAN THE WORD, which refuted the first draft of this
 * section: „Klimaschutz" returns the Industriestrompreisgesetz, whose
 * documents never carry it — the Erläuterungen write „Leitlinien für
 * staatliche Klima-, Umweltschutz- und Energiebeihilfen", and RIS matches on
 * the parts. So a hit without a named place says what was checked instead of
 * claiming „steht in einer Anlage oder einem PDF", and it ranks below a hit
 * that carries its evidence.
 *
 * THE PERIOD IN VIEW, open and closed, and its Regierungsvorlagen too
 * (10.12.2026). Until then only the running Begutachtungen: the question was
 * whether a draft open now carries the reader's concern. A law whose words
 * stand only in its Erläuterungen (405 d.B., „mittleres Management") was
 * found nowhere, because it never had a Begutachtung and its Vorlage was
 * never searched. Still one period at a
 * time: the joins know one, and RIS's archive across all periods is linked.
 * The Begutachtungen are asked newest Frist first and read until their Frist
 * ends before the period (RIS has no period filter for them,
 * `docs/api-exploration.md`, „RIS"), at most `BEGUT_MAX_PAGES` pages; the
 * Vorlagen by the Ministerrat's day (`regvSearchService.ts`). Both in pages
 * of 20, four at a time: RIS's time grows with the hits a page holds, and
 * a common word took 4–7 s in pages of 100 (`readPagesUntil`).
 *
 * NOT CACHED, deliberately: the key would be the reader's input, hence
 * unboundedly many keys in a store production holds in RAM
 * (`cache/base.ts`). The documents underneath sit in the persistent layer
 * anyway — what is cached is the expensive, not the arbitrary. What a search
 * still waits on is RIS's answer to it.
 */
import type {
  BegutSearchEntry,
  BegutSearchHit,
  BegutSearchResponse,
  FederalLaw,
  RisConsultation,
  RisConsultationDetail,
  RisDocumentFormats,
} from '#shared/types'
import { gpHasEnded, gpWindow } from '#shared/utils/gp'
import { lawRow, meRow, risRow, searchVorlageKey } from '#shared/utils/draftOrder'
import { chainCoverageOf, mayClaimOutcome, stationFor } from '#shared/utils/draftStations'
import {
  blocksFromPlainText,
  locateInBlocks,
  parseSearchQuery,
  searchQueryString,
  withoutMinistryMentions,
  type SearchTerm,
} from './begutSearch'
import { DERIVED_CACHE, DOCUMENT_CACHE } from '../cache/base'
import { storageKeyOf } from '../cache/key'
import { withPdf } from '../text/pdfDocument'
import { PUBLISHED_DOCUMENT_TTL_S } from '../cache/ttl'
import type { TextBlock } from '../lawtext/lawUnits'
import { parseRisXml } from '../lawtext/risXml'
import { ministryTokens, type MinistryToken } from '#shared/utils/searchHaystack'
import { getDraftsForGp, getCurrentGp, getItemsForGp, reconcileActive } from '../parliament/drafts'
import { getStationMapForGp } from '../parliament/stationMap'
import { withinBudget } from '../http/budget'
import { getBgblOutcomesForGp } from '../ris/bgblService'
import { getFederalLaws } from '../ris/skippedLawsService'
import { getRegvIndexForGp, searchRegv } from './regvSearchService'
import { placeVorlagen, type RegvRecord } from './regvJoin'
import { getOpenVorlagen } from '../parliament/openVorlagen'
import { getRisBegutCorpus, getRisMapForGp } from '../ris/begutCorpus'
import { attachFristStart } from '../ris/fristStart'
import { mapWithConcurrency } from '../pool'
import { getRisConsultation, inWindow } from '../ris/risOnly'
import { asArray, begutCollector } from '../ris/risRecord'
import { PAGE_CONCURRENCY, readPagesUntil, risPageCount } from '../upstream/pages'
import {
  RIS_API_BASE,
  RisEnvelopeError,
  risJson,
  upstreamBytes,
  upstreamText,
  type UpstreamPolicy,
} from '../upstream/fetch'

const SEARCH_TIMEOUT_MS = 20_000
/**
 * No retry — as before the shared client, and for the reason stated at
 * `searchRisIds`: someone is waiting on this request.
 */
// The document fetches below take their URLs from RIS records: held to the
// upstream hosts, like the API queries that share the policy.
const SEARCH_POLICY: UpstreamPolicy = { timeoutMs: SEARCH_TIMEOUT_MS, retries: 0, upstreamHostsOnly: true }
/**
 * This many records per half (Begutachtungen, Vorlagen) get a place of the
 * hit — the first of that many in the order RIS names them. Over the
 * running Begutachtungen it never bound (7 open records on 18.09.2026, 22
 * on 15.06.); over a whole period it binds on every common word („Pflege":
 * 225 hits, 10.12.2026), and a word like „Verordnung" must not pull
 * hundreds of document records. The rest are rows without a place, marked
 * `located: false`, so no sentence claims the word is missing from them.
 */
const LOCATE_CAP = 12
/** Concurrent document fetches. Polite towards RIS, fast enough. */
const LOCATE_CONCURRENCY = 4
/**
 * How many PDFs ONE search may pull.
 *
 * The PDF is the second attempt, not the first (see `locate`): it is fetched
 * only where the XML gives nothing. Rare enough to do it, expensive enough
 * to cap it — pdf.js holds a document with its decoded streams in memory,
 * and someone is waiting on a search.
 *
 * 16 WAS TOO FEW, measured 22.09.2026: since the search reads ALL documents
 * of a record (`documentsOf`), the naming rate over twelve keywords fell to
 * 91,4 % — not because anything was missing, but because the budget ran out
 * in the middle of the hit list. Uncapped it is 100 % at unchanged 0,2–2,1 s,
 * so this number is a rip cord against the pathological record, not a time
 * budget: 48 covers twelve hits with four PDFs each, and the twelve measured
 * searches never needed more than about twenty.
 */
const PDF_BUDGET = 48
/** As with the Beilagen: a document larger than this we do not read. */
const PDF_MAX_BYTES = 16 * 1024 * 1024

/** A record's document fields — exactly those `RisConsultationDetail` carries. */
type DocumentKey = 'mainDocument' | 'explanations' | 'textComparison'

/** A document as this search sees it: a label and a few URLs. */
interface SearchDocument {
  label: string
  formats: RisDocumentFormats | null
}

/**
 * The documents of a record in the order in which they can serve as the
 * place of a hit — a ranking of what a finding means, not one of
 * convenience.
 *
 * If the word stands in the Entwurfstext, that is the answer: what is meant
 * to become law stands there. If it stands only in the Erläuterungen, the
 * answer is a different one and has to be read differently — the ressort
 * mentions the subject, the law text does not say it. The search therefore
 * stops at the first hit in this list: it names the strongest place, not all
 * of them.
 *
 * NOT THE BEGLEITSCHREIBEN (10.12.2026, maintainer): covering letters are
 * linked, never fetched or parsed (`docs/decisions/legal.md`); the readable
 * ones name an official's service address, and a snippet quoted a ministry's
 * mailbox. Read since 19.09.2026 for the running records, the search took
 * it to a whole period before the branch review caught it.
 */
const DOCUMENT_ORDER: readonly { key: DocumentKey; label: string }[] = [
  { key: 'mainDocument', label: 'im Entwurfstext' },
  { key: 'explanations', label: 'in den Erläuterungen' },
  { key: 'textComparison', label: 'in der Textgegenüberstellung' },
]

/**
 * All documents of a record, in that ranking.
 *
 * THE THREE NAMED ONES FIRST, because their label means something: „im
 * Entwurfstext" says that what is meant to become law stands there, „in den
 * Erläuterungen" says the ressort mentions the subject. Then the rest the
 * record carries — and only since 22.09.2026 at all.
 *
 * What was missing before is measured: the 8 running records carry 41 text
 * documents, the four fields reach 25. A hit that stands only in a WFA or a
 * Digicheck therefore ended as „wir konnten nichts benennen" — checked
 * against all three unnamed „datenschutz" hits, which stood exactly there.
 *
 * THE RESSORT'S OWN NAME IS THE LABEL („in „WFA UVP-G-Novelle 2026""),
 * because we cannot read it better than the ressort chose it. That is also
 * the cheap half of another gap: `SAG_TGÜ` and `Entwurf EB Klimagesetz` are
 * a Gegenüberstellung and Erläuterungen that our naming rules do not
 * recognise (`ris/risRecord.ts`). The search reads them now — as a
 * „weiteres Dokument", without touching the rules the annex engine and the
 * Erläuterungen section hang on.
 */
function documentsOf(detail: Pick<RisConsultationDetail, DocumentKey | 'otherDocuments'>): SearchDocument[] {
  return [
    ...DOCUMENT_ORDER.map(({ key, label }) => ({ label, formats: detail[key] })),
    ...detail.otherDocuments.map((d) => ({ label: `in „${d.name}“`, formats: d.formats })),
  ]
}

/**
 * The bytes of a Begut PDF, base64 — like the Beilage next door
 * (`annex/annexPdfService.ts`), and for the same reasons: a cached value is
 * serialised as JSON, and a `Uint8Array` survives that as an object with the
 * keys „0", „1", „2".
 *
 * PERSISTENT IN DEV ONLY. A PDF is the expensive and the large half; in
 * production the cache lives in RAM, and what belongs there is the extracted
 * TEXT (the function below), not the document it came from.
 */
const fetchBegutPdf = defineCachedFunction(
  async (url: string): Promise<string> => {
    const { bytes } = await upstreamBytes(url, { ...SEARCH_POLICY, maxBytes: PDF_MAX_BYTES })
    return Buffer.from(bytes).toString('base64')
  },
  {
    name: 'begut-dokument-pdf',
    getKey: (url: string) => storageKeyOf(url),
    maxAge: PUBLISHED_DOCUMENT_TTL_S,
    swr: false,
    shouldBypassCache: () => !import.meta.dev,
  },
)

/**
 * The same PDF as plain text — derived, hence in the other layer
 * (`cache/base.ts`).
 *
 * Kept apart from the fetch, because a function that fetches AND parses
 * belongs to neither layer: any invalidation that catches the parser would
 * throw the document away with it. And the result is cached because `locate`
 * walks the same document up to four times — pdf.js should work once, not
 * four times.
 */
const begutPdfText = defineCachedFunction(
  async (url: string): Promise<string> => {
    const bytes = new Uint8Array(Buffer.from(await fetchBegutPdf(url), 'base64'))
    const { extractText } = await import('unpdf')
    const { text } = await withPdf(bytes, (doc) => extractText(doc, { mergePages: true }))
    return typeof text === 'string' ? text : (text as string[]).join('\n')
  },
  {
    name: 'begut-dokument-pdf-text',
    base: DERIVED_CACHE,
    getKey: (url: string) => storageKeyOf(url),
    maxAge: PUBLISHED_DOCUMENT_TTL_S,
    swr: false,
  },
)

/** A Begut document as XML, as RIS sends it — the parse stays fresh. On disk (`DOCUMENT_CACHE`): a Begut document is written once. */
const fetchBegutDocument = defineCachedFunction(
  async (url: string): Promise<string> => {
    return upstreamText(url, SEARCH_POLICY)
  },
  { name: 'begut-dokument-xml', base: DOCUMENT_CACHE, getKey: (url: string) => storageKeyOf(url), maxAge: PUBLISHED_DOCUMENT_TTL_S, swr: false },
)

/** Hits per page of the Begut search: RIS's time grows with them (`readPagesUntil`). */
const BEGUT_PAGE_SIZE = 20
/** How many pages of Begutachtungen one search reads: 500 records, about a period's worth of a common word. */
const BEGUT_MAX_PAGES = 25

/**
 * The document numbers RIS has for these words among the period's
 * Begutachtungen, and whether the read stopped short of the period's start.
 *
 * RIS has no period filter for Begut (`Begut.Gesetzgebungsperiode` is
 * ignored), so the hits come newest Frist first and the read stops at the
 * first page whose last Frist ends before the period began. The corpus then
 * keeps the period's own (`inWindow`). Paging is not stable within a shared
 * day (`docs/api-exploration.md`, „RIS"): a record on a page boundary can come
 * twice and another not at all, which the repair below asks for again.
 *
 * AN EARLIER PERIOD starts where its hits do (10.12.2026, branch review):
 * read from page 1, a common word's hits of the later periods filled the
 * 500 and the period's own were never reached. Its first page is found by
 * halving — whether a page's last Frist ends by the period's end is
 * monotone in the page number —, a handful of small requests.
 *
 * Uncached (see the header) and without retries: this request hangs off a
 * page someone is waiting on. If RIS fails, that is a 502 with a sentence,
 * not an empty hit list — **a failure is not an answer**, and „zu
 * ‚Klimaschutz' gibt es nichts" would be this product's costliest lie.
 */
async function searchBegutIds(terms: readonly SearchTerm[], window: { from: string; to: string | null }): Promise<{ ids: string[]; truncated: boolean }> {
  const { from, to } = window
  /* RIS's JSON is generated from XML and not contractual; the fields read
   * here are those `flattenRisRecord` reads (`ris/risRecord.ts`). */
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const ask = async (extra: Record<string, string>): Promise<any> => {
    const params = new URLSearchParams({ Applikation: 'Begut', Suchworte: searchQueryString(terms), ...extra })
    try {
      return await risJson<any>(`${RIS_API_BASE}?${params}`, { ...SEARCH_POLICY, accept: 'application/json' })
    } catch (cause) {
      if (cause instanceof RisEnvelopeError) {
        throw createError({ statusCode: 502, statusMessage: 'Die Suche im RIS hat einen Fehler gemeldet' })
      }
      throw createError({ statusCode: 502, statusMessage: 'Die Suche im RIS ist gerade nicht erreichbar', cause })
    }
  }
  const fetchPage = (page: number) =>
    ask({
      'Sortierung.SortedByColumn': 'EndeBegutachtungsfrist',
      'Sortierung.SortDirection': 'Descending',
      DokumenteProSeite: 'Twenty',
      Seitennummer: String(page),
    })
  const refsOf = (result: any) => asArray<any>(result?.OgdDocumentResults?.OgdDocumentReference)
  const totalOf = (result: any) => Number(result?.OgdDocumentResults?.Hits?.['#text'] ?? 0)
  const lastEndOf = (result: any) => String(refsOf(result).at(-1)?.Data?.Metadaten?.Bundesrecht?.Begut?.EndeBegutachtungsfrist ?? '')
  // Done: RIS has no more, or the last Frist on this page ended before the period.
  const isLast = (result: any, page: number) => {
    const lastEnd = lastEndOf(result)
    return page * BEGUT_PAGE_SIZE >= totalOf(result) || refsOf(result).length < BEGUT_PAGE_SIZE || (lastEnd !== '' && lastEnd < from)
  }
  const first = await fetchPage(1)
  const pageCount = risPageCount(totalOf(first), BEGUT_PAGE_SIZE)
  // The first page that reaches into the period: one whose last Frist ends
  // by the period's end (a record without a Frist sorts as reaching).
  const reaches = (result: any) => to === null || lastEndOf(result) <= to
  const probed = new Map<number, any>([[1, first]])
  let start = 1
  if (pageCount > 1 && !reaches(first)) {
    let lo = 2
    let hi = pageCount
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2)
      const page = await fetchPage(mid)
      probed.set(mid, page)
      if (reaches(page)) hi = mid
      else lo = mid + 1
    }
    start = lo
  }
  const pageAt = (n: number) => probed.get(start + n - 1) ?? fetchPage(start + n - 1)
  const { pages, ended } = await readPagesUntil(
    async (n) => pageAt(n),
    () => pageCount - start + 1,
    (page, n) => isLast(page, start + n - 1),
    BEGUT_MAX_PAGES,
  )
  // Paging skips a record wherever it sends another twice, within a shared
  // Frist day (`begutCollector`): that day is asked for whole, with the
  // same words — a handful of records, one page. A day outside the period
  // is not asked: the caller keeps the period's own.
  const collected = begutCollector()
  for (const page of pages) collected.add(refsOf(page))
  const repaired = await mapWithConcurrency(collected.takeRepeatedDays().filter((day) => day >= from && (to === null || day <= to)), PAGE_CONCURRENCY, (day) => ask({ InBegutachtungAm: day, DokumenteProSeite: 'OneHundred' }))
  for (const page of repaired) collected.add(refsOf(page))
  const ids = collected.records('Descending').map((r) => r.id)
  /* eslint-enable @typescript-eslint/no-explicit-any */
  return { ids, truncated: !ended }
}

/** The Begutachtungen of the period the corpus holds, open and closed — what was searched. */
async function periodCount(window: { from: string; to: string | null }): Promise<number> {
  const corpus = await getRisBegutCorpus()
  return corpus.records.filter((r) => inWindow(r, window)).length
}

/** What a search has left of its PDF fetches. */
interface PdfBudget { left: number }

/**
 * The documents ONE search has read, per format and URL.
 *
 * `locate` walks the same record up to four times and `scan` twice over the
 * same documents — the same XML was parsed up to eight times per request.
 * The map is created in `searchFullText` and dies with it: a parse is
 * never cached beyond the request (`cache/base.ts`, `kons/konsCache.ts`),
 * because it changes with the parser and the document does not.
 */
type BlockMemo = Map<string, TextBlock[] | null>

/** A document as blocks, in the format asked for. Null where there is none. */
async function blocksOf(
  doc: RisDocumentFormats | null,
  format: 'xml' | 'pdf',
  budget: PdfBudget,
  memo: BlockMemo,
): Promise<TextBlock[] | null> {
  const url = doc?.[format]
  if (!url) return null
  if (format === 'pdf') {
    // The cap still counts every ATTEMPT and not every document: it is this
    // search's rip cord, and memoisation is meant to shorten the time, not
    // to enlarge the budget.
    if (budget.left <= 0) return null
    budget.left--
  }
  const key = `${format}:${url}`
  const known = memo.get(key)
  if (known !== undefined) return known
  let blocks: TextBlock[] | null
  try {
    blocks = format === 'xml'
      ? parseRisXml(await fetchBegutDocument(url))
      : blocksFromPlainText(await begutPdfText(url))
  } catch {
    // A document that will not load does not make the hit wrong — RIS found
    // the word. On to the next one.
    blocks = null
  }
  memo.set(key, blocks)
  return blocks
}
/**
 * One pass over all documents of a record, in one format.
 *
 * TWICE OVER ALL DOCUMENTS, not two rules per document: the second pass is
 * the substring search, and run inside one document right after the strict
 * one, an Entwurfstext carrying only „Klimaschutzgesetz" would beat the
 * Erläuterungen where „Klimaschutz" really stands — the ranking of the
 * documents would beat the precision of the rule. This way the rule wins
 * first, the ranking second.
 *
 * `tokens` null means: search WITH the Ressort mentions. That is the last
 * pass and it answers a different question — not „wovon handelt der
 * Entwurf" but „warum hat das RIS ihn überhaupt geliefert".
 */
async function scan(
  documents: readonly SearchDocument[],
  terms: readonly SearchTerm[],
  format: 'xml' | 'pdf',
  tokens: readonly MinistryToken[] | null,
  budget: PdfBudget,
  memo: BlockMemo,
): Promise<Pick<BegutSearchHit, 'place' | 'designation' | 'snippet'> | null> {
  for (const loose of [false, true]) {
    for (const { label, formats } of documents) {
      const raw = await blocksOf(formats, format, budget, memo)
      if (!raw) continue
      const blocks = tokens ? withoutMinistryMentions(raw, tokens) : raw
      const hit = locateInBlocks(blocks, terms, loose)
      if (hit) return { place: label, designation: hit.designation, snippet: hit.snippet }
    }
  }
  return null
}

/**
 * The place of the hit in a record — in three stages, and the third is the
 * interesting one.
 *
 *  1. **XML without the Ressort mentions.** The normal case, and cheap.
 *  2. **PDF without the Ressort mentions.** Because the XML lies where it
 *     truncates: the Begleitschreiben of the DGAV draft has 943 characters
 *     in the XML and 12.223 in the PDF — the Verteiler RIS had matched on
 *     stood only there. Before, such a hit ended as „wir konnten nichts
 *     benennen".
 *  3. **Once more, WITH the Ressort mentions.** If this pass finds something
 *     the first two did not, the word stands exclusively inside a ministry's
 *     name — in the Verteiler, in a signature line. That is not a hit on the
 *     subject, and the row says so (`ministryOnly`) instead of hiding it:
 *     RIS delivered the record, the judgement belongs to the reader.
 *     Measured 21.09.2026: 3 of 7 hits for „klima" are of this kind.
 */
async function locate(
  documents: readonly SearchDocument[],
  terms: readonly SearchTerm[],
  tokens: readonly MinistryToken[],
  budget: PdfBudget,
  memo: BlockMemo,
): Promise<Pick<BegutSearchHit, 'place' | 'designation' | 'snippet' | 'ministryOnly'>> {
  for (const format of ['xml', 'pdf'] as const) {
    const found = await scan(documents, terms, format, tokens, budget, memo)
    if (found) return { ...found, ministryOnly: false }
  }
  for (const format of ['xml', 'pdf'] as const) {
    const found = await scan(documents, terms, format, null, budget, memo)
    if (found) return { ...found, ministryOnly: true }
  }
  return { place: null, designation: null, snippet: null, ministryOnly: false }
}

/** The corpus's Ressort vocabulary — historical names included. */
async function ministryVocabulary(): Promise<MinistryToken[]> {
  const corpus = await getRisBegutCorpus()
  return ministryTokens(corpus.records.map((r) => r.stelle ?? ''))
}

/** The fields a row needs — the detail record carries more than has to go over the wire. */
function toConsultationView(d: RisConsultation, outcome: RisConsultation['outcome']): RisConsultation {
  return {
    id: d.id,
    kind: d.kind,
    title: d.title,
    longTitle: d.longTitle,
    ministryCode: d.ministryCode,
    ministryName: d.ministryName,
    startedAt: d.startedAt,
    deadline: d.deadline,
    active: d.active,
    risUrl: d.risUrl,
    // Its Kundmachung, as the list's row prints it (10.12.2026): the search
    // reaches closed records now, and a row without it would read weaker
    // than the same row in the list.
    outcome,
  }
}

/**
 * A Regierungsvorlage's documents as places of a hit, in the order of what
 * a finding means: what is to become law, then the government's reasons,
 * then the comparison, then the rest by RIS's own names.
 */
const REGV_LABEL: Readonly<Record<string, string>> = {
  Gesetzestext: 'im Gesetzestext der Regierungsvorlage',
  Hauptdokument: 'im Hauptdokument der Regierungsvorlage',
  Erläuterungen: 'in den Erläuterungen der Regierungsvorlage',
  Textgegenüberstellung: 'in der Textgegenüberstellung der Regierungsvorlage',
}
function regvDocuments(record: RegvRecord): SearchDocument[] {
  const named = Object.keys(REGV_LABEL)
  const rank = (label: string) => (named.includes(label) ? named.indexOf(label) : named.length)
  return [...record.documents]
    .sort((a, b) => rank(a.label) - rank(b.label))
    .map((d) => ({ label: REGV_LABEL[d.label] ?? `in „${d.label}“ der Regierungsvorlage`, formats: d.formats }))
}

/** How long the search waits for the period's join of the Vorlagen before it says they could not be searched. */
const REGV_INDEX_BUDGET_MS = 8_000
/** And for the station map and the laws a Vorlage's row is read from. */
const ROWS_BUDGET_MS = 4_000

/** A hit's row key, the list's own (`draftOrder.ts`): the same draft, law or Vorlage hit twice stands once. */
function entryKey(entry: BegutSearchEntry): string {
  switch (entry.kind) {
    case 'draft': return meRow(entry.draft).key
    case 'ris': return risRow(entry.consultation).key
    case 'law': return lawRow(entry.law).key
    case 'vorlage': return searchVorlageKey(entry.vorlage)
  }
}

/** The evidence of a hit whose documents were not read for a place (past `LOCATE_CAP`). */
const NOT_LOCATED = { place: null, designation: null, snippet: null, ministryOnly: false, located: false } as const

/**
 * What a period's Begutachtungen and Regierungsvorlagen say about these
 * words (10.12.2026; `searchRunningBegut`, over the running Begutachtungen
 * only, until then). `gp` is a period the caller has checked
 * (`requirePlausibleGp`).
 *
 * The empty hit list is a result here, not a defect, and therefore carries
 * `corpusSize` and `vorlagenListed` with it: „in den 590 Begutachtungen und
 * 198 Regierungsvorlagen kommt das Wort nicht vor" is an answer, „keine
 * Treffer" is not — and it stands only where both halves were searched.
 */
export async function searchFullText(raw: string, gp: string): Promise<BegutSearchResponse> {
  const terms = parseSearchQuery(raw)
  const window = gpWindow(gp)
  // A period the calendar does not hold yet (a new Nationalrat before
  // `GP_STARTS` has its row): its Begutachtungen cannot be told from the
  // others', so the search says so instead of answering for another period.
  if (!window) throw createError({ statusCode: 503, statusMessage: 'Der Beginn dieser Gesetzgebungsperiode ist im Monitor noch nicht eingetragen' })
  const currentGp = await getCurrentGp()
  const readLimit = BEGUT_PAGE_SIZE * BEGUT_MAX_PAGES
  const empty = { query: raw.trim(), gp, total: 0, hits: [], vorlagenUnjoined: 0, vorlagenUnplaced: 0, vorlagenUnread: false, truncated: false, readLimit, chainsKnown: true }
  if (!terms.length) {
    const index = await withinBudget(getRegvIndexForGp(gp), REGV_INDEX_BUDGET_MS)
    return { ...empty, corpusSize: await periodCount(window), vorlagenListed: index?.listed ?? null }
  }

  const [corpus, begut, regvHits, index, tokens] = await Promise.all([
    getRisBegutCorpus(),
    searchBegutIds(terms, window),
    // The Vorlagen are the second half: where RIS fails, the drafts still
    // answer, and the page says what is missing.
    searchRegv(terms, gp).catch(() => null),
    withinBudget(getRegvIndexForGp(gp), REGV_INDEX_BUDGET_MS),
    ministryVocabulary(),
  ])
  const inPeriod = new Set(corpus.records.filter((r) => inWindow(r, window)).map((r) => r.id))
  const begutIds = [...new Set(begut.ids)].filter((id) => inPeriod.has(id))
  const budget: PdfBudget = { left: PDF_BUDGET }
  // Lives exactly as long as this search (see `BlockMemo`).
  const memo: BlockMemo = new Map()

  // The period's join of the RIS records onto drafts, its drafts, their
  // chains (which Vorlage a draft became), its laws, its items and
  // Kundmachungen, and which Vorlagen take Stellungnahmen. Each may fail:
  // the hits then point at their RIS page, or a Vorlage's place is said to
  // be unknown just now.
  const [map, drafts, chains, laws, items, outcomes, open] = await Promise.all([
    getRisMapForGp(gp).catch(() => null),
    getDraftsForGp(gp).catch(() => null),
    withinBudget(getStationMapForGp(gp), ROWS_BUDGET_MS),
    withinBudget(getFederalLaws(gp), ROWS_BUDGET_MS),
    getItemsForGp(gp).catch(() => null),
    getBgblOutcomesForGp(gp).catch(() => null),
    gp === currentGp ? withinBudget(getOpenVorlagen(gp), ROWS_BUDGET_MS) : Promise.resolve(null),
  ])
  /* A draft hit carries its chain as the list's row does (`/api/drafts`),
   * so the filters read its station, its open Vorlage and its route: only
   * where the period's links exist (`mayClaimOutcome`), never a chain of a
   * period that cannot carry one. */
  const chainsKnown = chains !== null && mayClaimOutcome(chainCoverageOf(Object.values(chains), gpHasEnded(gp, currentGp)))
  const inrOf = new Map<string, number>()
  for (const row of map?.rows ?? []) if (row.risId) inrOf.set(row.risId, row.inr)
  const draftOf = (inr: number) => {
    const found = drafts?.items.find((d) => d.inr === inr)
    if (!found) return null
    // With the Frist's start from the same map (28.11.2026), so the hit's
    // Frist level (`fristLevelDe`) reads as on the list.
    const draft = attachFristStart([reconcileActive(found)], [map])[0]!
    return chainsKnown && chains[inr] ? { ...draft, chain: chains[inr] } : draft
  }

  // Not awaited here: the passages in the Vorlagen are looked for beside these.
  const begutLocated = mapWithConcurrency(begutIds, LOCATE_CONCURRENCY, async (id, index): Promise<BegutSearchHit | null> => {
    const detail = await getRisConsultation(id)
    // A record our corpus does not know yet (it is up to 20 h old): better
    // left out than shown as a row without a destination.
    if (!detail) return null
    // The cap hangs off the position in the hit list: the first LOCATE_CAP
    // in input order get a place.
    const evidence =
      index < LOCATE_CAP
        ? { ...(await locate(documentsOf(detail), terms, tokens, budget, memo)), located: true }
        : NOT_LOCATED
    const inr = inrOf.get(id)
    const draft = inr !== undefined ? draftOf(inr) : null
    return {
      entry: draft ? { kind: 'draft', draft } : { kind: 'ris', consultation: toConsultationView(detail, outcomes?.[id] ?? null) },
      ...evidence,
    }
  })

  /* The Vorlagen, each as the row the list shows for it: the draft whose
   * chain names it, else its law among the list's law rows, else the Vorlage
   * from list 101 (`placeVorlagen`). Where the station map or the laws did
   * not answer, a Vorlage may be a draft's or a law's that the list shows:
   * its place is unknown just now, and it stands as no row of its own. */
  const draftOfVorlage = new Map<number, number>()
  for (const [inr, chain] of Object.entries(chains ?? {})) {
    for (const link of chain.rvLinks ?? []) if (link.gp === gp) draftOfVorlage.set(link.inr, Number(inr))
  }
  const lawOfVorlage = new Map<number, FederalLaw>()
  for (const law of laws?.available ? [...laws.withoutDraft, ...laws.others] : []) {
    if (law.item.kind === 'rv') lawOfVorlage.set(law.item.inr, law)
  }
  const lawsNotYet = laws === null || (!laws.available && (laws.gap === 'pending' || laws.gap === 'unread'))
  const itemOf = new Map((items ?? []).map((row) => [row.inr, row]))
  const openCitations = new Set((open?.items ?? []).map((v) => v.citation))
  /* Open only by its own record, as the list's rows (`getOpenVorlagen`):
   * none outside the running period, unknown where a record did not answer. */
  const openOf = (citation: string): boolean | null => {
    if (gp !== currentGp) return false
    if (openCitations.has(citation)) return true
    return open !== null && open.unread === 0 ? false : null
  }
  const entryOfVorlage = (inr: number): BegutSearchEntry | 'unplaced' | null => {
    const draftInr = draftOfVorlage.get(inr)
    const draft = draftInr !== undefined ? draftOf(draftInr) : null
    if (draft) return { kind: 'draft', draft }
    const law = lawOfVorlage.get(inr)
    if (law) return { kind: 'law', law }
    // The reads of this moment, not a period's lasting gap: laws a period
    // cannot carry (`unlinked`, `beforeSource`) are no rows of the list
    // either, so the Vorlage stands as its own.
    if (chains === null || lawsNotYet || items === null) return 'unplaced'
    const row = itemOf.get(inr)
    if (!row || (row.doktyp !== 'RV' && row.doktyp !== 'RVS')) return null
    return {
      kind: 'vorlage',
      vorlage: {
        gp,
        inr,
        citation: row.citation,
        title: row.title,
        date: row.date ? row.date.slice(0, 10) : null,
        itemKind: row.doktyp === 'RVS' ? 'staatsvertrag' : 'regierungsvorlage',
        station: stationFor(null, row.status),
        open: openOf(row.citation),
      },
    }
  }
  const { placed, unjoined, unplaced } = placeVorlagen(regvHits ?? [], index, entryOfVorlage)
  const regvLocated = mapWithConcurrency(placed, LOCATE_CONCURRENCY, async ({ record, entry }, i): Promise<BegutSearchHit> => ({
    entry,
    ...(i < LOCATE_CAP ? { ...(await locate(regvDocuments(record), terms, tokens, budget, memo)), located: true } : NOT_LOCATED),
  }))

  // Side by side, they share the PDF budget by arrival: where it runs out,
  // which hit still gets a place from a PDF is no longer decided in favour
  // of the Begutachtungen.
  const [begutHits, regvHitsResolved] = await Promise.all([begutLocated, regvLocated])

  /* One row per draft, law or Vorlage: a draft found in its Begutachtung and
   * in its Vorlage stands once, with the stronger evidence (a named place
   * first, the Begutachtung's before the Vorlage's). */
  const byKey = new Map<string, BegutSearchHit>()
  for (const hit of [...begutHits, ...regvHitsResolved]) {
    if (!hit) continue
    const key = entryKey(hit.entry)
    const known = byKey.get(key)
    if (!known || (!known.place && hit.place)) byKey.set(key, hit)
  }
  const hits = [...byKey.values()]

  /*
   * Three classes, and the order is a judgement about the ANSWER, not about
   * the draft:
   *
   *  1. **With evidence.** We show the sentence the word stands in.
   *  2. **Without evidence.** We found it in no readable document — open
   *     whether it stands in an Anlage or whether RIS matched on word parts.
   *     Open is worth more than ruled out, hence ahead of the third class.
   *  3. **Only in a Ressort mention.** The single finding stands in the
   *     Verteiler or in a signature line. Checked and disproved — so last,
   *     but visible: throwing it away would take the judgement away from the
   *     reader, and on the UVP-G-Novelle that would have been the wrong one
   *     (there the Ressort name IS the subject matter).
   */
  const ranked = [
    ...hits.filter((h) => h.place && !h.ministryOnly),
    ...hits.filter((h) => !h.place && h.located),
    // Not read for a place (past `LOCATE_CAP`): RIS found them, nothing
    // more is known — after the checked ones, before the disproved.
    ...hits.filter((h) => !h.located),
    ...hits.filter((h) => h.place && h.ministryOnly),
  ]
  return {
    // The reader's input back, not our normalised version: „3 von 7 führen
    // ‚strom'" read like a typo made by the tool.
    query: raw.trim(),
    gp,
    corpusSize: inPeriod.size,
    vorlagenListed: index?.listed ?? null,
    total: begutIds.length + (regvHits?.length ?? 0),
    hits: ranked,
    vorlagenUnjoined: unjoined,
    vorlagenUnplaced: unplaced,
    vorlagenUnread: regvHits === null,
    truncated: begut.truncated,
    readLimit,
    chainsKnown,
  }
}
