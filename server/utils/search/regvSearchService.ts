/**
 * The Regierungsvorlagen of a period in RIS's full text (10.12.2026): which
 * of them carry the reader's words, and which page of the monitor each is.
 * Nuxt-aware glue around `regvJoin.ts`.
 *
 * WHY: a law that came without a Ministerialentwurf has no Begutachtung
 * record in RIS, so the full text of the drafts never reached its
 * Erläuterungen. „mittleres Management" stands only in those of 405 d.B.
 * (BGBl. I Nr. 22/2026). RIS publishes the government's Vorlagen with their
 * Gesetzestext, Erläuterungen, Textgegenüberstellung and Vorblatt
 * (`Applikation=RegV`, CC BY 4.0 as the rest of RIS's open data), and
 * searches them: one request per search, filtered to the period by the
 * Ministerrat's day (`BeschlussdatumVon`/`Bis`, measured 10.12.2026: 198
 * records for GP XXVIII against 2,685 since 2003).
 *
 * THE INDEX is per period and cached: the period's RegV list (two pages),
 * the period's laws in the Bundesgesetzblatt, list 101, and Parliament's
 * record of each Vorlage the first step left over (the Gegenstand leaf
 * cache the pages read). A record that could not be read leaves the index
 * incomplete; it is then held minutes, not hours.
 *
 * NOT CACHED: the search itself, for the reason in `begutSearchService.ts`
 * (the key would be the reader's input).
 */
import { gpWindow } from '#shared/utils/gp'
import { todayIso } from '#shared/utils/format'
import { DERIVED_CACHE } from '../cache/base'
import { keepIncompleteFor, type Gathered } from '../cache/gathered'
import { staleWithin } from '../cache/stale'
import { DAY_STALE_S } from '../cache/ttl'
import { getGegenstand, getItemsForGp } from '../parliament/drafts'
import type { VorlageContent } from '../parliament/vorlageDetailAssembly'
import { mapWithConcurrency } from '../pool'
import { getBgblTeil1Year } from '../ris/bgblService'
import { isLawOfPeriod, yearsOfPeriod } from '../ris/skippedLaws'
import { asArray } from '../ris/risRecord'
import { RIS_API_BASE, RisEnvelopeError, risJson, type UpstreamPolicy } from '../upstream/fetch'
import { readPages, risPageCount } from '../upstream/pages'
import { candidatesFor, joinByLaw, pickByDescription, regvRecordOf, type RegvRecord } from './regvJoin'
import { searchQueryString, type SearchTerm } from './begutSearch'

/** The index's reads: a list, retried as the corpus reads are. */
const INDEX_POLICY: UpstreamPolicy = { timeoutMs: 15_000, retries: 2, upstreamHostsOnly: true }
/** The search: someone is waiting, so no retry (`begutSearchService.ts`). */
const SEARCH_POLICY: UpstreamPolicy = { timeoutMs: 20_000, retries: 0, upstreamHostsOnly: true }
/** A period holds about 200 Vorlagen (198 in XXVIII by 10.12.2026); ten pages is a ceiling, not a budget. */
const MAX_PAGES = 10
/**
 * The search reads pages of 20, side by side. RIS serves about 25 Vorlagen
 * a second whatever the page size (10.12.2026: „Pflege", 65 hits, 2,3–3,4 s
 * in pages of 10 or 20), but one page of 100 alone took 6,7 s
 * („Datenschutz"). Fifty pages are the ceiling the index's ten of 100 are.
 */
const SEARCH_PAGE_SIZE = 20
const SEARCH_MAX_PAGES = 50
/** Parliament's records read at once for the second step: the lane of the Gegenstand reads caps them anyway. */
const DESCRIPTION_CONCURRENCY = 4
const INDEX_TTL_S = 60 * 60 * 6
const INCOMPLETE_TTL_MS = 10 * 60 * 1000
const PENDING_TTL_MS = 5_000

/** A period's RegV records and the page each joined to. */
export interface RegvIndex {
  gp: string
  /** RegV id → the item's `inr` in Parliament's list (the period's, `I`). */
  inrOf: Record<string, number>
  /** How many RegV records the period has. */
  listed: number
  /**
   * RegV ids the second step could not decide because a candidate's record
   * did not answer (an incomplete build, kept minutes, not hours): their
   * page is unknown just now, not missing.
   */
  unsettled: string[]
}

/** The Ministerrat's window of a period, as RIS's parameters want it. */
function windowParams(gp: string): Record<string, string> | null {
  const win = gpWindow(gp)
  if (!win) return null
  return { BeschlussdatumVon: win.from, BeschlussdatumBis: win.to ?? todayIso() }
}

// RIS's JSON is generated from XML and not contractual; `Hits` is read defensively.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const totalOf = (result: any) => Number(result?.OgdDocumentResults?.Hits?.['#text'] ?? 0)

/** Every RegV record of the period; a short read throws, as every whole-list read does. */
async function listRegv(gp: string): Promise<RegvRecord[]> {
  const win = windowParams(gp)
  if (!win) return []
  const url = (page: number) =>
    `${RIS_API_BASE}?${new URLSearchParams({ Applikation: 'RegV', ...win, DokumenteProSeite: 'OneHundred', Seitennummer: String(page) })}`
  // RIS's page JSON, read by `totalOf` and `regvRecordOf`.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pages = await readPages((page) => risJson<any>(url(page), { ...INDEX_POLICY, accept: 'application/json' }), (first) => risPageCount(totalOf(first)), MAX_PAGES)
  const read = await Promise.all(Array.from({ length: pages.prefetched }, (_, i) => pages.get(i + 1)))
  const total = totalOf(read[0])
  const records = read.flatMap((page) => asArray(page?.OgdDocumentResults?.OgdDocumentReference).map(regvRecordOf).filter((r) => r !== null))
  if (records.length < total) throw new Error(`RegV ${gp}: ${records.length} von ${total} gelesen`)
  return records
}

const buildRegvIndex = defineCachedFunction(
  async (gp: string): Promise<Gathered<RegvIndex>> => {
    const records = await listRegv(gp)
    const years = yearsOfPeriod(gp, todayIso()) ?? []
    const laws = (await Promise.all(years.map((y) => getBgblTeil1Year(y)))).flat().filter((r) => isLawOfPeriod(r, gp))
    const inrOf = joinByLaw(records, laws)
    const rows = (await getItemsForGp(gp)).map((row) => ({ inr: row.inr, doktyp: row.doktyp, date: row.date }))

    // Step 2: Parliament's record of each candidate the first step left, read once.
    const taken = new Set(inrOf.values())
    const rest = records.filter((r) => !inrOf.has(r.id))
    const wanted = [...new Set(rest.flatMap((r) => candidatesFor(r, rows, taken).map((c) => c.inr)))]
    const descriptions = new Map<number, string | null>()
    let unread = false
    await mapWithConcurrency(wanted, DESCRIPTION_CONCURRENCY, async (inr) => {
      try {
        descriptions.set(inr, ((await getGegenstand(gp, 'I', inr)).content as VorlageContent | undefined)?.description ?? null)
      } catch {
        unread = true
      }
    })
    const unsettled: string[] = []
    for (const record of rest) {
      const candidates = candidatesFor(record, rows, taken)
      // A candidate not read could be the one: no pick among the rest.
      if (candidates.some((c) => !descriptions.has(c.inr))) {
        unsettled.push(record.id)
        continue
      }
      const inr = pickByDescription(record, candidates.map((c) => ({ inr: c.inr, description: descriptions.get(c.inr) })))
      if (inr === null) continue
      inrOf.set(record.id, inr)
      taken.add(inr)
    }
    return { value: { gp, inrOf: Object.fromEntries(inrOf), listed: records.length, unsettled }, complete: !unread }
  },
  {
    name: 'regv-index-gp',
    base: DERIVED_CACHE,
    getKey: (gp: string) => gp,
    ...staleWithin(INDEX_TTL_S, DAY_STALE_S, keepIncompleteFor(INCOMPLETE_TTL_MS, PENDING_TTL_MS)),
  },
)

/** The period's RegV index (`RegvIndex`). Throws where RIS's list could not be read. */
export async function getRegvIndexForGp(gp: string): Promise<RegvIndex> {
  return (await buildRegvIndex(gp)).value
}

/**
 * The RegV records of the period that carry these words, in RIS's order.
 * Uncached and without retries; a failure throws, never an empty list
 * (`begutSearchService.ts`, „a failure is not an answer"), and the search
 * says so as `vorlagenUnread` while the Begutachtungen still answer.
 */
export async function searchRegv(terms: readonly SearchTerm[], gp: string): Promise<RegvRecord[]> {
  const win = windowParams(gp)
  if (!win) return []
  const url = (page: number) =>
    `${RIS_API_BASE}?${new URLSearchParams({ Applikation: 'RegV', Suchworte: searchQueryString(terms), ...win, DokumenteProSeite: 'Twenty', Seitennummer: String(page) })}`
  try {
    // RIS's page JSON, read by `totalOf` and `regvRecordOf`.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pages = await readPages((page) => risJson<any>(url(page), { ...SEARCH_POLICY, accept: 'application/json' }), (first) => risPageCount(totalOf(first), SEARCH_PAGE_SIZE), SEARCH_MAX_PAGES)
    const read = await Promise.all(Array.from({ length: pages.prefetched }, (_, i) => pages.get(i + 1)))
    return read.flatMap((page) => asArray(page?.OgdDocumentResults?.OgdDocumentReference).map(regvRecordOf).filter((r) => r !== null))
  } catch (cause) {
    if (cause instanceof RisEnvelopeError) {
      throw createError({ statusCode: 502, statusMessage: 'Die Suche im RIS hat einen Fehler gemeldet' })
    }
    throw createError({ statusCode: 502, statusMessage: 'Die Suche im RIS ist gerade nicht erreichbar', cause })
  }
}
