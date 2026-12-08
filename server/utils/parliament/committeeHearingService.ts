/**
 * Whether a committee of the Nationalrat heard Auskunftspersonen, read from
 * its report for the page of an item (08.12.2026). The rule is
 * `committeeHearing.ts`; this file is the cached reading around it.
 *
 * TWO REQUESTS PER REPORT, ONCE A WEEK. The report's record (its detail
 * JSON, for the address of the „Berichterstattung" document — the item's own
 * Verlauf links the report, not its documents) and that document's HTML.
 *
 * CACHE DISCIPLINE (`cache/base.ts`). The report's text names the people
 * heard — private persons as often as not —, so neither the record nor the
 * document is kept: both are fetched uncached, like a Stellungnahme's record
 * (`statementDocument.ts`). What is kept is the reading, in the derived
 * layer for a week: a report is final, and a corrected one is a new report.
 * A report without a text the monitor reads (a PDF only) is that reading
 * too. A failed request is not kept; the page says „gerade nicht abrufbar"
 * and the next request asks again.
 *
 * ONE READING PER REPORT (v2, 08.12.2026). A Sammelbericht covers up to 21
 * Petitionen and Bürgerinitiativen; keyed by the item, it was fetched and
 * parsed once for each. Keyed by the report, it is read once, and what is
 * kept is name-free (`ReportHearing`): whether the committee heard anyone,
 * and which items its hearing paragraphs name by number („PET-28"). Each
 * item's answer is picked from it.
 *
 * A RECORD THAT LISTS NO DOCUMENT YET. Parliament attaches the report's
 * documents some days after it links the report. Until then the page says
 * „gerade nicht abrufbar", as for a failed request — but this is an answer
 * upstream gave, not a failure, and not keeping it made every view of the
 * page fetch the record again for days. It is kept for
 * `NO_DOCUMENT_TTL_MS`, half an hour: as long as the running period's
 * records (`UPSTREAM_LIST_TTL_S`), so the hearing appears within the same
 * window as the item's other new facts.
 */
import type { CommitteeHearing } from '#shared/types'
import { DERIVED_CACHE } from '../cache/base'
import { SETTLED_TTL_S, UPSTREAM_LIST_TTL_S } from '../cache/ttl'
import { withinBudget } from '../http/budget'
import { decodeHtml } from '../upstream/decodeHtml'
import { upstreamBytes, type UpstreamPolicy } from '../upstream/fetch'
import { fetchGegenstand } from '../upstream/parliament'
import { reportDocumentOf, reportHearingOf, reportItemOf, reportParagraphs, sammelberichtItemKey, type ReportHearing, type SammelberichtItem } from './committeeHearing'
import { mapDocuments, type RawDocumentGroup } from './detailJson'

/** What the page waits for the reading: as long as the other enrichment of the same row (`RIS_JOIN_BUDGET_MS` in `draftDetail.ts`). */
export const HEARING_BUDGET_MS = 2_000

/** How long a record that lists no document yet is kept before it is asked again (header). */
const NO_DOCUMENT_TTL_MS = UPSTREAM_LIST_TTL_S * 1000

/** As `fetchDocument`'s policy: a report is Word HTML of the same kind. */
const REPORT_POLICY: UpstreamPolicy = {
  timeoutMs: 20_000,
  retries: 2,
  maxBytes: 8 * 1024 * 1024,
  upstreamHostsOnly: true,
}

/** What is kept of a report: its reading, or why there is none. No name. */
type ReportReading =
  | ({ read: true } & ReportHearing)
  | { read: false; why: 'pdfOnly' | 'unreadable' | 'noDocument' }

/** A report's document as text, uncached. */
async function reportHtml(url: string): Promise<string> {
  const body = await upstreamBytes(url, REPORT_POLICY)
  return decodeHtml(body.bytes, /charset=([\w-]+)/i.exec(body.contentType ?? '')?.[1])
}

const readReport = defineCachedFunction(
  async (gp: string, inr: number): Promise<ReportReading> => {
    const record = await fetchGegenstand(gp, 'I', inr)
    const documents = mapDocuments(record.content?.documents as RawDocumentGroup[] | null | undefined)
    if (!documents.length) return { read: false, why: 'noDocument' }
    const html = reportDocumentOf(documents)?.formats.find((f) => f.type === 'html')
    if (!html) return { read: false, why: 'pdfOnly' }
    const text = await reportHtml(html.url)
    if (!reportParagraphs(text).length) return { read: false, why: 'unreadable' }
    return { read: true, ...reportHearingOf(text) }
  },
  {
    // v2 since 08.12.2026: one entry per report, not per item, and the
    // items heard in it; the entries before hold one item's yes or no.
    name: 'committee-hearing-v2',
    base: DERIVED_CACHE,
    getKey: (gp: string, inr: number) => `${gp}-${inr}`,
    maxAge: SETTLED_TTL_S,
    swr: false,
    // A record without a document yet: kept for its short window only.
    validate: (entry: { value?: ReportReading; mtime?: number }) =>
      entry.value !== undefined &&
      (entry.value.read || entry.value.why !== 'noDocument' || Date.now() - (entry.mtime ?? 0) < NO_DOCUMENT_TTL_MS),
  },
)

/** The page's answer from the report's reading: for one item of a Sammelbericht, or for the report. */
function answerOf(reading: ReportReading, item: SammelberichtItem | undefined): Pick<CommitteeHearing, 'heard' | 'unread'> {
  if (!reading.read) return { heard: null, unread: reading.why === 'noDocument' ? 'unavailable' : reading.why }
  return { heard: item ? reading.items.includes(sammelberichtItemKey(item)) : reading.heard }
}

/**
 * Whether the committee heard Auskunftspersonen, by the report Parliament
 * links (`reportUrl`); `item` where the report is a Sammelbericht and the
 * page is one of its Petitionen or Bürgerinitiativen. Null where the address
 * is no report of the Nationalrat (none linked, or the Bundesrat's, whose
 * reports the rule was not measured on). Never throws: past the budget or
 * on a failure the answer is `unavailable`, and the reading runs on into
 * its cache for the next request.
 */
export async function committeeHearingOf(
  reportUrl: string | null | undefined,
  item?: SammelberichtItem,
  budgetMs = HEARING_BUDGET_MS,
): Promise<CommitteeHearing | null> {
  const ref = reportItemOf(reportUrl)
  if (!ref || !reportUrl) return null
  const reading = await withinBudget(readReport(ref.gp, ref.inr), budgetMs)
  return reading ? { reportUrl, ...answerOf(reading, item) } : { reportUrl, heard: null, unread: 'unavailable' }
}
