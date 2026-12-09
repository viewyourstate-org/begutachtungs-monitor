/**
 * „Sagt die Regierungsvorlage, was sie übernommen hat?" for a draft's page: the fetching behind
 * `takenUp.ts` (29.11.2026).
 *
 * A Vorlage the count read by hand needs no fetch for its class; its
 * Erläuterungen are read only to quote the further passages the reading
 * counted and to link the document. A Vorlage the count did not read is
 * searched with the count's finder (`takenUpFinder.ts`), plain text, no
 * model: HTML where Parliament publishes it, else the PDF through the reader
 * that refuses what it cannot vouch for (`explanations/explanationsPdf.ts`),
 * so a garbled PDF is „Nicht lesbar", never „Keine Stelle gefunden".
 *
 * ENRICHMENT UNDER A BUDGET, like the RIS join and the station map
 * (`draftDetail.ts`): past it the page says „Gerade nicht abrufbar", and the
 * search runs on and fills its cache for the next reader. Only the search's
 * result is cached, under the finder's version; the class is looked up on
 * every request, so a corrected classes file needs no cache to expire.
 */
import type { TakenUp } from '#shared/types'
import { gapDe } from '#shared/utils/gaps'
import classesXXVIII from '../../../data/bedingungen-gp28-klassen.json'
import { DERIVED_CACHE } from '../cache/base'
import { DERIVED_ANALYSIS_TTL_S } from '../cache/ttl'
import { explanationBlocks, explanationPagesOf, isSoundExplanationsRead } from '../explanations/explanationsPdf'
import { settleWithinBudget, withinBudget } from '../http/budget'
import { upstreamBytes, UpstreamTooLargeError, type UpstreamPolicy } from '../upstream/fetch'
import { fetchDocument } from '../upstream/fetchDocument'
import { mapDocuments } from './detailJson'
import { getGegenstand } from './drafts'
import { explanationsFormats } from './namedInRv'
import { shownCandidatesOf, classRowOf, readTakenUp, takenUpApplies, type TakenUpClassesFile } from './takenUp'
import { besondererTeilStart, erlParagraphsOfHtml, takenUpHits } from './takenUpFinder'

/** The hand readings there are, one file per period. A new period's file is added here. */
const CLASSES: readonly TakenUpClassesFile[] = [classesXXVIII as TakenUpClassesFile]

/** How long the page waits for the Erläuterungen, as for the other enrichments of `draftDetail.ts`. */
export const TAKEN_UP_BUDGET_MS = 2_000

/** Raised whenever the finder or what the search keeps changes: the cached results then go. */
const FINDER_VERSION = 2

/** As the Erläuterungen' PDF of `vorlageTexts.ts`: one attempt, the upstream hosts only, a cap for a file that is no document. */
const PDF_POLICY: UpstreamPolicy = { timeoutMs: 25_000, retries: 0, maxBytes: 16 * 1024 * 1024, upstreamHostsOnly: true }

/** Where the Vorlage's Erläuterungen are, as the count looks for them (`explanationsFormats`). */
async function explanationsOf(gp: string, inr: number): Promise<{ html: string | null; pdf: string | null }> {
  const detail = await getGegenstand(gp, 'I', inr)
  return explanationsFormats(mapDocuments(detail.content?.documents))
}

const NO_EXPLANATIONS = gapDe('unreadable', 'Unter den Dokumenten des Parlaments zu dieser Regierungsvorlage fand der Monitor keine Erläuterungen, die er durchsuchen könnte.')

/** What a search of one Vorlage's Erläuterungen gives: the candidates, or the sentence that says why there are none to give. */
type Search = { readable: true; url: string; passages: string[]; total: number; withheld: number } | { readable: false; url: string | null; reason: string }

/** The paragraphs of the PDF, or the gap sentence where the reader cannot vouch for them. */
async function pdfParagraphsOf(url: string): Promise<string[] | string> {
  const bytes = await upstreamBytes(url, PDF_POLICY).then(
    (got) => new Uint8Array(got.bytes),
    (err) => {
      if (err instanceof UpstreamTooLargeError) return null
      throw err
    },
  )
  if (!bytes) return gapDe('unreadable', 'Das PDF der Erläuterungen zu dieser Regierungsvorlage ist zu groß, um es zu durchsuchen.')
  const pages = await explanationPagesOf(bytes).catch(() => null)
  if (!pages) return gapDe('unreadable', 'Das PDF der Erläuterungen zu dieser Regierungsvorlage ließ sich nicht öffnen.')
  const read = explanationBlocks(pages)
  if (!isSoundExplanationsRead(read)) return gapDe('unreadable', 'Die Erläuterungen dieser Regierungsvorlage ließen sich aus dem PDF des Parlaments nicht vollständig auslesen.')
  return read.blocks.map((b) => b.text.replace(/\s+/g, ' ').trim()).filter((t) => t.length > 0)
}

/**
 * The finder over one Vorlage's Erläuterungen. A fetch that fails throws and
 * is not cached; a document that arrived and cannot be read is a fact about
 * it, and is.
 */
const searchExplanations = defineCachedFunction(
  async (gp: string, inr: number): Promise<Search> => {
    const { html, pdf } = await explanationsOf(gp, inr)
    const url = html ?? pdf
    if (!url) return { readable: false, url: null, reason: NO_EXPLANATIONS }
    let paragraphs: string[]
    if (html) {
      paragraphs = erlParagraphsOfHtml(await fetchDocument(html))
    } else {
      const read = await pdfParagraphsOf(pdf!)
      if (typeof read === 'string') return { readable: false, url, reason: read }
      paragraphs = read
    }
    if (!paragraphs.length) return { readable: false, url, reason: gapDe('unreadable', 'Die Erläuterungen dieser Regierungsvorlage ließen sich nicht auslesen.') }
    return { readable: true, url, ...shownCandidatesOf(takenUpHits(paragraphs, besondererTeilStart(paragraphs))) }
  },
  {
    name: 'uebernommen-suche',
    base: DERIVED_CACHE,
    getKey: (gp: string, inr: number) => `v${FINDER_VERSION}:${gp}:${inr}`,
    maxAge: DERIVED_ANALYSIS_TTL_S,
    swr: false,
  },
)

function unavailable(citation: string, explanationsUrl: string | null): TakenUp {
  return {
    kind: 'gap',
    citation,
    text: gapDe('unavailable', 'Die Erläuterungen dieser Regierungsvorlage, die der Monitor nach übernommenen Anregungen durchsucht.'),
    explanationsUrl,
  }
}

/**
 * What the Erläuterungen of the draft's last Vorlage say about the
 * Begutachtung, within `ms`; null where the request does not address the
 * Vorlage (`takenUpApplies`).
 */
export async function takenUpWithin(
  link: { gp: string; inr: number; label: string; date: string | null } | undefined,
  ms: number = TAKEN_UP_BUDGET_MS,
): Promise<TakenUp | null> {
  if (!link || !takenUpApplies(link.gp, link.date)) return null
  const started = Date.now()
  const left = () => Math.max(0, ms - (Date.now() - started))
  const citation = link.label
  const formats = await settleWithinBudget(explanationsOf(link.gp, link.inr), ms)
  const found = formats.state === 'answered' ? formats.value : null
  const url = found ? (found.html ?? found.pdf) : null

  const read = classRowOf(CLASSES, link.gp, link.inr)
  if (read) {
    // The further passages the reading counted, from the document as it is now.
    const html = read.row.class < 4 && (read.row.paragraphs?.length ?? 0) > 1 ? found?.html : null
    const paragraphs = html ? await withinBudget(fetchDocument(html).then(erlParagraphsOfHtml), left()) : null
    return readTakenUp(citation, read, paragraphs, url)
  }

  if (formats.state !== 'answered') return unavailable(citation, null)
  if (!url) return { kind: 'gap', citation, text: NO_EXPLANATIONS, explanationsUrl: null }
  const search = await settleWithinBudget(searchExplanations(link.gp, link.inr), left())
  if (search.state !== 'answered') return unavailable(citation, url)
  const s = search.value
  if (!s.readable) return { kind: 'gap', citation, text: s.reason, explanationsUrl: s.url }
  return { kind: 'searched', citation, passages: s.passages, total: s.total, withheld: s.withheld, explanationsUrl: s.url }
}
