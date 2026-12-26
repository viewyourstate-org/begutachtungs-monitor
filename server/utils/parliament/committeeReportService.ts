/**
 * What the page of an item takes from the report of a committee of the
 * Nationalrat: whether the committee heard Auskunftspersonen (08.12.2026)
 * and how it voted on the item (26.12.2026). The rules are
 * `committeeHearing.ts` and `committeeVote.ts`; this file is the one cached
 * reading around both.
 *
 * TWO REQUESTS PER REPORT, ONCE A WEEK. The report's record (its detail
 * JSON, for its vote and the address of the „Berichterstattung" document —
 * the item's own Verlauf links the report, not its documents) and that
 * document's HTML.
 *
 * CACHE DISCIPLINE (`cache/base.ts`). The report's text names the people
 * heard — private persons as often as not —, so neither the record nor the
 * document is kept: both are fetched uncached, like a Stellungnahme's record
 * (`statementDocument.ts`). What is kept is the reading, in the derived
 * layer for a week, served a week longer while it refreshes: a report is
 * final, and a corrected one is a new report. A failed request is not kept;
 * the page says „gerade nicht abrufbar" and the next request asks again.
 *
 * ONLY A WHOLE READING IS FINAL (26.12.2026). The report's record is filled
 * in over some days, and not in a known order. A reading that lacks the
 * text's paragraphs (a PDF only), the vote, or the item the report is on
 * stands for a day: it may be a report that never has them (a
 * Sammelbericht states no vote, 742 of 2,559 cached reports), so not for
 * less, and one that gets them tomorrow must not say „nicht lesbar" for a
 * week. The vote of a report without a readable text is the record's alone,
 * with no sentence to hold it against.
 *
 * ONE READING PER REPORT (v2, 08.12.2026). A Sammelbericht covers up to 21
 * Petitionen and Bürgerinitiativen; keyed by the item, it was fetched and
 * parsed once for each. Keyed by the report, it is read once, and what is
 * kept is name-free (`ReportHearing`): whether the committee heard anyone,
 * and which items its hearing paragraphs name by number („PET-28"). Each
 * item's answer is picked from it. The vote is by Klub and is kept with the
 * items the report is on, so that a wrong link never becomes a vote
 * (`voteOnItem`).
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
import type { CommitteeHearing, CommitteeVote, ProcedureRoot } from '#shared/types'
import { DERIVED_CACHE } from '../cache/base'
import { staleWithin } from '../cache/stale'
import { DERIVED_ANALYSIS_TTL_S, SETTLED_STALE_S, SETTLED_TTL_S, UPSTREAM_LIST_TTL_S } from '../cache/ttl'
import { withinBudget } from '../http/budget'
import { decodeHtml } from '../upstream/decodeHtml'
import { upstreamBytes, type UpstreamPolicy } from '../upstream/fetch'
import { fetchGegenstand } from '../upstream/parliament'
import { reportDocumentOf, reportHearingOf, reportItemOf, reportParagraphs, sammelberichtItemKey, type ReportHearing, type SammelberichtItem } from './committeeHearing'
import { committeeVoteOf, voteOnItem, type ItemRef } from './committeeVote'
import { mapDocuments, type RawDocumentGroup, type RawStage } from './detailJson'
import { mainItemsOfReport, type ReportReference } from './mergedInto'

/** What the page waits for the reading: as long as the other enrichment of the same row (`RIS_JOIN_BUDGET_MS` in `draftDetail.ts`). */
export const REPORT_BUDGET_MS = 2_000

/** How long a record that lists no document yet is kept before it is asked again (header). */
const NO_DOCUMENT_TTL_MS = UPSTREAM_LIST_TTL_S * 1000

/** As `fetchDocument`'s policy: a report is Word HTML of the same kind. */
const REPORT_POLICY: UpstreamPolicy = {
  timeoutMs: 20_000,
  retries: 2,
  maxBytes: 8 * 1024 * 1024,
  upstreamHostsOnly: true,
}

/** As much of a report's detail JSON as is read. */
interface ReportContent {
  documents?: RawDocumentGroup[] | null
  stages?: RawStage[] | null
  reference?: ReportReference
}

/** What a report's text says of a hearing, or why it was not read. */
type HearingReading =
  | ({ read: true } & ReportHearing)
  | { read: false; why: 'pdfOnly' | 'unreadable' | 'noDocument' }

/** What is kept of a report. No name. */
interface ReportReading {
  hearing: HearingReading
  /** Null where the committee passed the item on instead of voting on it. */
  vote: CommitteeVote | null
  /** The items the report is on (`mainItemsOfReport`), by number. */
  items: ItemRef[]
}

/** A report's document as text, uncached. */
async function reportHtml(url: string): Promise<string> {
  const body = await upstreamBytes(url, REPORT_POLICY)
  return decodeHtml(body.bytes, /charset=([\w-]+)/i.exec(body.contentType ?? '')?.[1])
}

const readReport = defineCachedFunction(
  async (gp: string, inr: number): Promise<ReportReading> => {
    const content = (await fetchGegenstand(gp, 'I', inr)).content as ReportContent | null | undefined
    const documents = mapDocuments(content?.documents)
    const html = reportDocumentOf(documents)?.formats.find((f) => f.type === 'html')
    const text = html ? await reportHtml(html.url) : ''
    const paragraphs = reportParagraphs(text)
    const why = !documents.length ? 'noDocument' : !html ? 'pdfOnly' : !paragraphs.length ? 'unreadable' : null
    return {
      hearing: why ? { read: false, why } : { read: true, ...reportHearingOf(text) },
      vote: committeeVoteOf(content?.stages, paragraphs.map((p) => p.text)),
      items: mainItemsOfReport(content?.reference).map(({ gp, ityp, inr }) => ({ gp, ityp, inr })),
    }
  },
  {
    // Since 26.12.2026 the vote beside the hearing; `committee-hearing-v2`
    // before, which held the hearing alone.
    name: 'committee-report',
    base: DERIVED_CACHE,
    getKey: (gp: string, inr: number) => `${gp}-${inr}`,
    // An unfinished reading: kept for its short window only, never served stale.
    ...staleWithin(SETTLED_TTL_S, SETTLED_STALE_S, (entry: { value?: ReportReading; mtime?: number }) =>
      entry.value !== undefined && Date.now() - (entry.mtime ?? 0) < keptMs(entry.value)),
  },
)

/** The record lists no document yet (header). */
const lacksDocument = ({ hearing }: ReportReading) => !hearing.read && hearing.why === 'noDocument'

/** How long a reading stands (header): half an hour without a document, a day while a part is missing, else as long as the cache keeps it. */
function keptMs(reading: ReportReading): number {
  if (lacksDocument(reading)) return NO_DOCUMENT_TTL_MS
  const whole = reading.hearing.read && reading.vote?.votes !== null && reading.items.length > 0
  return whole ? Infinity : DERIVED_ANALYSIS_TTL_S * 1000
}

/** A report's reading by its address, null past the budget or on a failure; undefined where the address is no report of the Nationalrat (none linked, or the Bundesrat's, whose reports the rules were not measured on). */
async function readingOf(reportUrl: string | null | undefined, budgetMs: number): Promise<ReportReading | null | undefined> {
  const ref = reportItemOf(reportUrl)
  return ref ? withinBudget(readReport(ref.gp, ref.inr), budgetMs) : undefined
}

/** Whether the committee heard anyone: for one item of a Sammelbericht, or for the report. */
function hearingAnswer(reading: ReportReading | null, item?: SammelberichtItem): Pick<CommitteeHearing, 'heard' | 'unread'> {
  if (!reading) return { heard: null, unread: 'unavailable' }
  const { hearing } = reading
  if (!hearing.read) return { heard: null, unread: hearing.why === 'noDocument' ? 'unavailable' : hearing.why }
  return { heard: item ? hearing.items.includes(sammelberichtItemKey(item)) : hearing.heard }
}

/** The committee's vote on `item` (`voteOnItem`): null where the report is on another item, or the committee passed this one on. */
function voteAnswer(reading: ReportReading | null, item: ProcedureRoot): CommitteeVote | null {
  if (!reading) return { votes: null, unread: 'unavailable' }
  const vote = voteOnItem(reading.vote, reading.items, item)
  // A record that lists no document yet may lack its vote for the same reason.
  return vote?.votes === null && lacksDocument(reading) ? { votes: null, unread: 'unavailable' } : vote
}

/**
 * Whether the committee heard Auskunftspersonen, by the report Parliament
 * links (`reportUrl`); `item` where the report is a Sammelbericht and the
 * page is one of its Petitionen or Bürgerinitiativen. Null where the address
 * is no report of the Nationalrat. Never throws: past the budget or on a
 * failure the answer is `unavailable`, and the reading runs on into its
 * cache for the next request.
 */
export async function committeeHearingOf(
  reportUrl: string | null | undefined,
  item?: SammelberichtItem,
  budgetMs = REPORT_BUDGET_MS,
): Promise<CommitteeHearing | null> {
  const reading = await readingOf(reportUrl, budgetMs)
  return reading === undefined || !reportUrl ? null : { reportUrl, ...hearingAnswer(reading, item) }
}

/**
 * The same with the committee's vote on `item`, a Vorlage or a motion, from
 * one reading. Both null where no report of the Nationalrat is linked. Never
 * throws, as above.
 */
export async function committeeReportOf(
  reportUrl: string | null | undefined,
  item: ProcedureRoot,
  budgetMs = REPORT_BUDGET_MS,
): Promise<{ hearing: CommitteeHearing | null; vote: CommitteeVote | null }> {
  const reading = await readingOf(reportUrl, budgetMs)
  if (reading === undefined || !reportUrl) return { hearing: null, vote: null }
  return { hearing: { reportUrl, ...hearingAnswer(reading) }, vote: voteAnswer(reading, item) }
}
