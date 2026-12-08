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
 * (`statementDocument.ts`). What is kept is the answer, yes or no, in the
 * derived layer for a week: a report is final, and a corrected one is a new
 * report. A report without a text the monitor reads (a PDF only) is that
 * answer too. A failed request is not kept; the page says „gerade nicht
 * abrufbar" and the next request asks again.
 */
import type { CommitteeHearing } from '#shared/types'
import { DERIVED_CACHE } from '../cache/base'
import { SETTLED_TTL_S } from '../cache/ttl'
import { withinBudget } from '../http/budget'
import { decodeHtml } from '../upstream/decodeHtml'
import { upstreamBytes, type UpstreamPolicy } from '../upstream/fetch'
import { fetchGegenstand } from '../upstream/parliament'
import { reportDocumentOf, reportHeardPersons, reportItemOf, reportParagraphs, type SammelberichtItem } from './committeeHearing'
import { mapDocuments, type RawDocumentGroup } from './detailJson'

/** What the page waits for the reading: as long as the other enrichment of the same row (`RIS_JOIN_BUDGET_MS` in `draftDetail.ts`). */
export const HEARING_BUDGET_MS = 2_000

/** As `fetchDocument`'s policy: a report is Word HTML of the same kind. */
const REPORT_POLICY: UpstreamPolicy = {
  timeoutMs: 20_000,
  retries: 2,
  maxBytes: 8 * 1024 * 1024,
  upstreamHostsOnly: true,
}

type Reading = Pick<CommitteeHearing, 'heard' | 'unread'>

/** A report's document as text, uncached. */
async function reportHtml(url: string): Promise<string> {
  const body = await upstreamBytes(url, REPORT_POLICY)
  return decodeHtml(body.bytes, /charset=([\w-]+)/i.exec(body.contentType ?? '')?.[1])
}

/** „PET-28" → the item a Sammelbericht is asked about; '' → none. */
function itemOfKey(key: string): SammelberichtItem | undefined {
  const m = /^(PET|BI)-(\d+)$/.exec(key)
  return m ? { ityp: m[1] as SammelberichtItem['ityp'], inr: Number(m[2]) } : undefined
}

const readReportHearing = defineCachedFunction(
  async (gp: string, inr: number, item: string): Promise<Reading> => {
    const record = await fetchGegenstand(gp, 'I', inr)
    const documents = mapDocuments(record.content?.documents as RawDocumentGroup[] | null | undefined)
    // No document listed yet: not an answer to keep, the record may still get it.
    if (!documents.length) throw new Error(`Bericht ${inr} d.B. (${gp}) ohne Dokument`)
    const html = reportDocumentOf(documents)?.formats.find((f) => f.type === 'html')
    if (!html) return { heard: null, unread: 'pdfOnly' }
    const text = await reportHtml(html.url)
    if (!reportParagraphs(text).length) return { heard: null, unread: 'unreadable' }
    return { heard: reportHeardPersons(text, itemOfKey(item)) }
  },
  {
    name: 'committee-hearing',
    base: DERIVED_CACHE,
    getKey: (gp: string, inr: number, item: string) => `${gp}-${inr}${item ? `-${item}` : ''}`,
    maxAge: SETTLED_TTL_S,
    swr: false,
  },
)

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
  const read = await withinBudget(readReportHearing(ref.gp, ref.inr, item ? `${item.ityp}-${item.inr}` : ''), budgetMs)
  return read ? { reportUrl, ...read } : { reportUrl, heard: null, unread: 'unavailable' }
}
