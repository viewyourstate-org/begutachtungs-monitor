/**
 * The uncached assemblies: everything a detail page and the outcome
 * sections put together out of the leaf caches.
 */
import type {
  DraftDetail,
  DraftSummary,
  EnactmentInfo,
  MotionRoute,
  NoPromulgation,
  ProcedureRoot,
  RelatedDraft,
} from '#shared/types'
import { carriesDraft, wholeCarryingPath } from '#shared/utils/motionPath'
import { STATUS_AT_BUNDESRAT, STATUS_FINISHED } from '#shared/utils/draftStations'
import { gpHasEnded, intToRoman, romanToInt } from '#shared/utils/gp'
import { mergedWithOf, mergedWithRefOf } from '#shared/utils/miterledigung'
import {
  amendedStationsOf,
  extractBgblLink,
  findBundesratArrival,
  findBundesratDecisions,
  findCommitteeDates,
  findCommitteeReport,
  findHouseDecisionDate,
  findNoPromulgation,
  findPlenaryAmendments,
  findLastRvLink,
  findRvLinks,
  isVorlageFilingOpen,
  isVorlageGpEnded,
  mapDocuments,
  parseStages,
  parseVote,
  type RawPhase,
  type RvLink,
} from './detailJson'
import { assembleDraftDetail, motionReadOf, type DraftDetailContent, type MotionRead } from './draftDetailAssembly'
import { itypOfItemKind, parliamentItemUrl, rootCitation } from '#shared/utils/procedureRoot'
import {
  getCurrentGp,
  getDraftsForGp,
  getGegenstand,
  OLDEST_GP_WITH_ME,
  requireDraft,
} from './drafts'
import { getStatementsWithFallback } from './statements'
import { bundesratDecisionOf, objectionBlocksPromulgation, readBundesratObjection } from './bundesratObjection'
import { findRelatedDrafts } from './related'
import { stripHtmlToText } from './htmlText'
import { RIS_JOIN_BUDGET_MS, answerWithinBudget, withinBudget, type Budgeted } from '../http/budget'
import { risBgblQueryOf, risSetsAsideLink } from '../ris/bgblRisKey'
import { amendmentMoverClubsOf, amendmentOfUrl, moverClubsOf, treatyKindOf, type VorlageContent } from './vorlageDetailAssembly'
import { resolveTreatyBgbl } from './staatsvertraege'
import { resolveMergedInto } from './mergedInto'
import { committeeReportOf } from './committeeReportService'
import { takenUpWithin } from './takenUpService'
import { ROUTES_BUDGET_MS, routePathsWithin, type RoutePaths } from './routePathsService'
import { readDebates } from './debates'
import { findPlenaryDecision } from './plenaryDecision'
import { assignArticles } from './correspondence'
import { newestOfEachStep } from './articleSections'
import { articlesWithSections } from './articleSectionsService'

/**
 * How long a page waits for the RIS join before rendering without it.
 *
 * The join is enrichment: matched, unmatched and "we could not ask" all end
 * up as a block that either shows RIS links or isn't there. The cold cost is
 * not: the corpus is ~46 paged RIS requests, and on 2026-09-07 the first
 * detail-page hit after a deploy took **61 s** in production while the
 * prewarm unit was still running (it starts with --no-block after the
 * restart, so a visitor can arrive first). The 20 h corpus TTL expires
 * during the day too; until 12.11.2026, under `swr: false`, the next
 * request then paid the fetch. Now a visitor is served the expired corpus
 * while it refreshes, up to its two-day limit (`RIS_CORPUS_STALE_S`), so
 * the budget bites where there is no corpus at all or one past that limit.
 *
 * Past the budget the reader gets the page and the fetch keeps running, so
 * the cache still fills — whoever pays the cold cost, it is never a visitor.
 * The unbounded call stays where it belongs: /api/ris-map, which is what the
 * prewarm timer hits.
 *
 * The constant itself, `RIS_JOIN_BUDGET_MS`, lives in `http/budget.ts` since
 * 28.11.2026: the lists read the same map under the same budget to attach
 * the Frist's start (`ris/fristStartService.ts`).
 */

/**
 * Same bargain for the period's station map, which the detail page needs for
 * one question only: may this page say „bisher keine Regierungsvorlage" at
 * all? Per draft the question is undecidable — an archive gap and a
 * shelved draft leave the identical two-entry stage record — so the answer
 * has to come from the period.
 *
 * Enrichment, never a precondition: past the budget the answer is `unknown`,
 * which silences the claim rather than risking a false one. Cold this costs
 * the same hundreds of fetches as on the list, and the same background fill
 * pays for the next visitor. Warm it is 8 ms, and the current GP is prewarmed
 * anyway, so the branch that matters most is the one that is never cold.
 */
const STATION_MAP_BUDGET_MS = 2_000
/**
 * How long the Kundmachung's issue date may take — one cached RIS record
 * (`bgbl-dokument`, the same the station map reads for the list's „Neu"
 * mark), so warm it costs nothing and cold one request. A date that does
 * not arrive leaves `bgblDate` null, and the EU timeline's dot stands at
 * the Beschluss instead of the Kundmachung: slower, not false.
 */
const BGBL_DATE_BUDGET_MS = 2_000

/**
 * How long the page waits for the period's „genannt" index
 * (`namedInRvIndex.ts`) — asked only by a closed draft without a Vorlage.
 * Warm it is a lookup; cold it is the period's Erläuterungen, which the
 * prewarm reads for the running period. Past the budget the draft shows
 * what it showed before the index existed, and the build fills the cache.
 */
const NAMED_IN_RV_BUDGET_MS = 2_000

/**
 * The Kundmachung of a Vorlage or motion whose record at Parliament carries
 * no link — from RIS, by the exact key of period and item
 * (`risBgblQueryOf`, shared with the comparison since 22.12.2026) — or null.
 * Enrichment like the RIS join above, so the same budget: past it, or on
 * any failure, the fields stay what Parliament said. (Nitro auto-import
 * from ./ris, for the reason given at `getRisMapForGp` below.)
 */
async function bgblFromRis(
  item: Pick<ProcedureRoot, 'gp' | 'ityp' | 'inr'>,
  date: string | null,
  content: { doktyp?: string | null; phase?: RawPhase[] | null; status?: { number?: unknown } | null } | null | undefined,
): Promise<{ number: string; url: string; named?: readonly string[] } | null> {
  const query = risBgblQueryOf(item, date, content)
  if (!query) return null
  // A treaty's Vorlage (`RVS`, 14.11.2026): BGBl. III or I by the same key
  // (`findBgblForTreaty`); a law's: Teil I.
  if (item.ityp === 'I' && treatyKindOf(content)) {
    return withinBudget(findBgblForTreaty(item.gp, item.inr, query.from), RIS_JOIN_BUDGET_MS)
  }
  return withinBudget(findBgblIForItem(query.gp, query.item, query.from), RIS_JOIN_BUDGET_MS)
}

/**
 * A Kundmachung Parliament's link or the Einspruch named, held against RIS
 * by the item's key (22.12.2026, `risSetsAsideLink`, the comparison's rule
 * too): where RIS names the item only on other laws, RIS's earliest stands,
 * and the link set aside is kept for the page to name. Within the page's
 * budget; past it, or where RIS names nothing, the named law stands. Not
 * for a treaty, whose rule runs the other way round (`resolveTreatyBgbl`).
 */
async function checkedAgainstRis<T extends { number: string | null; url: string }>(
  named: T,
  item: Pick<ProcedureRoot, 'gp' | 'ityp' | 'inr'>,
  date: string | null,
  content: Parameters<typeof bgblFromRis>[2] & Parameters<typeof treatyKindOf>[0],
): Promise<{ bgbl: T | { number: string; url: string }; setAside: string | null }> {
  if (!named.number || treatyKindOf(content)) return { bgbl: named, setAside: null }
  const ris = await bgblFromRis(item, date, content)
  return ris && risSetsAsideLink(named.number, ris) ? { bgbl: ris, setAside: named.number } : { bgbl: named, setAside: null }
}

/**
 * A treaty's Kundmachung by RIS's key, where „no answer in time" and „no
 * record" are NOT the same (14.11.2026): Parliament's link stands only on
 * the second (`resolveTreatyBgbl`). Null where RIS is not asked — the
 * treaty is not approved yet, so no Kundmachung can exist; otherwise what
 * `answerWithinBudget` saw. Same budget as `bgblFromRis`; the lookup runs
 * on and fills its cache for the next request.
 */
async function treatyBgblFromRis(
  item: Pick<ProcedureRoot, 'gp' | 'inr'>,
  date: string | null,
  content: { phase?: RawPhase[] | null; status?: { number?: unknown } | null } | null | undefined,
): Promise<Budgeted<{ number: string; url: string; datum: string } | null> | null> {
  const decidedAt = findHouseDecisionDate(content?.phase)
  const status = content?.status?.number == null ? null : String(content.status.number)
  if (!decidedAt && status !== STATUS_FINISHED && status !== STATUS_AT_BUNDESRAT) return null
  const from = decidedAt ?? date
  if (!from) return null
  return answerWithinBudget(findBgblForTreaty(item.gp, item.inr, from), RIS_JOIN_BUDGET_MS)
}

/**
 * The Antrag a not-promulgated Gesetzesbeschluss names as its successor
 * (`NoPromulgation.successorAntrag`, 80 d.B. → 416/A), with its Kundmachung
 * read from ITS record — or null without a named successor.
 *
 * One extra fetch, only in this rare case. Its failure keeps what the
 * Vorlage's record already said — the Antrag's citation and page — and
 * leaves the BGBl fields null: the successor is Parliament's statement, its
 * Kundmachung our enrichment.
 */
async function successorOf(notPromulgated: NoPromulgation | null): Promise<EnactmentInfo['successor']> {
  const a = notPromulgated?.successorAntrag
  if (!a) return null
  const base = { citation: a.citation, url: `https://www.parlament.gv.at/gegenstand/${a.gp}/A/${a.inr}` }
  try {
    const antrag = await getGegenstand(a.gp, 'A', a.inr)
    const link = extractBgblLink(antrag.content?.status?.bgbllinks)
    const bgblDate = link?.number ? await withinBudget(getBgblIssueDate(link.number), BGBL_DATE_BUDGET_MS) : null
    return { ...base, bgblNumber: link?.number ?? null, bgblRisUrl: link?.url ?? null, bgblDate }
  } catch {
    return { ...base, bgblNumber: null, bgblRisUrl: null }
  }
}

/**
 * Chain state of one consultation (RV citation + BGBl number) WITHOUT the
 * statements fetch — the dashboard's recently-closed section needs only
 * the outcome, and getDraftDetail would drag list 142 along for
 * every pool item. Pure composition over the Gegenstand leaf caches,
 * deliberately uncached (same reasoning as getDraftDetail below).
 */
export async function getDraftOutcome(
  gp: string,
  inr: number,
): Promise<{ rvCitation: string | null; bgblNumber: string | null }> {
  const detail = await getGegenstand(gp, 'ME', inr)
  const rvLink = findLastRvLink(parseStages(detail.content?.stages))
  if (!rvLink) return { rvCitation: null, bgblNumber: null }
  let bgblNumber: string | null = null
  try {
    const rv = await getGegenstand(rvLink.gp, 'I', rvLink.inr)
    const rvItem = { gp: rvLink.gp, ityp: 'I' as const, inr: rvLink.inr }
    const linked = extractBgblLink(rv.content?.status?.bgbllinks)
    bgblNumber = linked ? (await checkedAgainstRis(linked, rvItem, rvLink.date, rv.content)).bgbl.number : null
    // No link at Parliament: where the record says the Beschluss was not
    // promulgated, the Kundmachung of the successor it names (the same
    // route the station map takes); otherwise RIS, where one can exist.
    const notPromulgated = findNoPromulgation(rv.content?.phase, rvLink.gp)
    if (!bgblNumber && notPromulgated) bgblNumber = (await successorOf(notPromulgated))?.bgblNumber ?? null
    else if (!bgblNumber) {
      // An Einspruch of the Bundesrat: Parliament links the Kundmachung on
      // the Einspruch's own item; none can come while it stands undecided.
      const objection = await readBundesratObjection(rvItem, rv.content?.phase, null, RIS_JOIN_BUDGET_MS)
      bgblNumber = objection?.bgbl
        ? (await checkedAgainstRis(objection.bgbl, rvItem, rvLink.date, rv.content)).bgbl.number
        : objectionBlocksPromulgation(objection?.objection)
          ? null
          : (await bgblFromRis(rvItem, rvLink.date, rv.content))?.number ?? null
    }
  } catch {
    // RV enrichment is optional: the RV citation alone is still an answer.
  }
  return { rvCitation: rvLink.label, bgblNumber }
}

/**
 * The Regierungsvorlage's half of the outcome: its Kundmachung, what the
 * house did with it, how the clubs voted on it, where it was changed, and
 * whether the Nationalrat still takes Stellungnahmen on it.
 *
 * ALL OF IT FROM THE SAME VORLAGE. The BGBl number was always read from the
 * last Vorlage in the stage list; what parliament did with the text was read
 * from the draft's own mirror of a document list — which belongs to one
 * Vorlage among several whenever a draft produced more than one. On
 * XXVIII/26/ME those are two different Vorlagen, and the page put one's
 * silence under the other's Kundmachung: „Text unverändert beschlossen"
 * about a text the Ausschuss and the Plenum had both changed. Five fields,
 * one record, one fetch.
 *
 * Enrichment, never a dependency — a failing RV fetch leaves null fields
 * and no error, because the stations the stage list already names stand
 * without it. `rvTextUrl` is filled by the caller, once the text versions
 * are mapped.
 */
async function enactmentOf(
  rvLinks: readonly RvLink[],
  currentGp: string,
): Promise<EnactmentInfo | null> {
  const rvLink = rvLinks.at(-1)
  if (!rvLink) return null
  return enactmentOfItem(
    { gp: rvLink.gp, ityp: 'I', inr: rvLink.inr },
    rvLink,
    // Everything before the latest one — the 1:n split, which used to be
    // visible only in the raw stage list.
    rvLinks.slice(0, -1).map((rv) => ({ label: rv.label, url: rv.url })),
    currentGp,
  )
}

/**
 * The same five-fields-one-record reading for ANY item that went through the
 * Nationalrat as a Gesetzesvorschlag — a Regierungsvorlage, or a
 * selbständiger Antrag (10.11.2026, the page of a law without a
 * Begutachtung). The Antrag's record carries the same `phase`, `status`,
 * `vote` and `statements.documents` as a Vorlage's (read live on six of each
 * kind's laws of GP XXVIII, 09.11.2026), so every reader below applies as
 * is. RIS is asked for a missing Kundmachung for both kinds since
 * 14.11.2026: it keys a law by its Antrag too (`BgblAuth.Initiativantrag`,
 * `findBgblIForItem`). The item's record is read through the Gegenstand
 * leaf cache, so a caller that fetched it already pays nothing here.
 *
 * The Bundesrat's Einspruch (14.11.2026, `readBundesratObjection`): where
 * the record names one, the Kundmachung comes from the Einspruch's own item
 * — Parliament links it there —, no Kundmachung is looked for while the
 * Nationalrat has not decided on it, and the Bundesrat's „Beschluss" of the
 * law's record is not taken for a Beschluss: it was the Einspruch.
 */
export async function enactmentOfItem(
  item: ProcedureRoot,
  link: { label: string; url: string; date: string | null },
  furtherRv: EnactmentInfo['furtherRv'],
  currentGp: string,
): Promise<EnactmentInfo> {
  const rvLink = { gp: item.gp, inr: item.inr, date: link.date }
  const enactment: EnactmentInfo = {
    rvCitation: link.label,
    rvUrl: link.url,
    rvTextUrl: null,
    rvDate: link.date,
    furtherRv,
    bgblNumber: null,
    bgblRisUrl: null,
    amendedIn: null,
    committeeReport: null,
    plenaryAmendments: null,
    houseStatus: null,
    houseStatusText: null,
    vote: null,
    filingOpen: false,
    // A calendar fact about the link, not about the record behind it — so
    // it stands even when the fetch below fails. The VORLAGE's period, by
    // the same function the station map asks: judged by the draft's, a
    // carried-over Vorlage the house still has read as „Ohne Beschluss –
    // Gesetzgebungsperiode beendet" while its list row said „liegt vor".
    rvGpEnded: isVorlageGpEnded(rvLink.gp, currentGp),
    notPromulgated: null,
    successor: null,
  }
  try {
    const rv = await getGegenstand(item.gp, item.ityp, item.inr)
    // Parliament's link first; without one, RIS by the exact key — the
    // address is then RIS's own document page, the same shape as the link.
    // The procedure's dates after the Ausschuss, and whether Parliament
    // records the Gesetzesbeschluss as not promulgated — all from the same
    // `phase` record, so they are about the Vorlage the fields above are.
    const phase = rv.content?.phase
    // A treaty's Vorlage (14.11.2026): its Kundmachung is in BGBl. III or I,
    // and none is ever overdue (`promulgationOverdue`).
    enactment.treaty = item.ityp === 'I' ? treatyKindOf(rv.content) : null
    enactment.decidedAt = findHouseDecisionDate(phase)
    enactment.bundesratArrivedAt = findBundesratArrival(phase)
    enactment.notPromulgated = findNoPromulgation(phase, rvLink.gp)
    // The adopted motions' records (their movers' Klubs) start now, beside the lookups below,
    // and are awaited where they are set; a failed read is null, so the try stays whole.
    const adopted = findPlenaryAmendments(phase)
    const amendments = plenaryAmendmentsWithMovers(adopted).catch(() => adopted)
    // Whether the committee heard Auskunftspersonen (08.12.2026) and how it
    // voted (26.12.2026), from its report, read beside the lookups below; it
    // never throws.
    const committeeReport = findCommitteeReport(phase)
    const reportReading = committeeReportOf(committeeReport?.url, item)
    // The Parlamentskorrespondenz's articles, each with its section's
    // heading where the article is read in time (22.12.2026), read beside
    // the lookups below; it never throws.
    const placed = assignArticles(rv.content)
    const articles = articlesWithSections(placed, { toRead: newestOfEachStep(placed) })
    const [successor, objection] = await Promise.all([
      successorOf(enactment.notPromulgated),
      readBundesratObjection(item, phase, currentGp, RIS_JOIN_BUDGET_MS),
    ])
    enactment.successor = successor
    enactment.bundesratObjection = objection?.objection ?? null
    enactment.bundesratDecidedAt = bundesratDecisionOf(phase, objection)
    // What the Bundesrat resolved, with its Klub vote (05.12.2026): the
    // frame's row „Bundesrat" where it raised no Einspruch.
    enactment.bundesratDecisions = findBundesratDecisions(phase)
    // No RIS lookup where Parliament says this text was not promulgated, or
    // while an Einspruch stands undecided: there is no Kundmachung of it to
    // find.
    // A treaty: RIS's exact key first, Parliament's link only where RIS has
    // no record (`resolveTreatyBgbl`, the list's rule too).
    // RIS asked and silent past its budget: neither number — the link is
    // not RIS's „no record" — and the page says the Kundmachung cannot be
    // told just now (`bgblUnread`).
    const link = extractBgblLink(rv.content?.status?.bgbllinks)
    const treatyRis = enactment.treaty ? await treatyBgblFromRis(item, rvLink.date, rv.content) : null
    if (treatyRis && !treatyRis.answered) enactment.bgblUnread = true
    // A law: Parliament's link or the Einspruch's, held against RIS's key
    // (`checkedAgainstRis`), so the page names the law its comparison
    // reads; without either, RIS by the key.
    const named = link ?? objection?.bgbl ?? null
    const checked = !enactment.treaty && named ? await checkedAgainstRis(named, item, rvLink.date, rv.content) : null
    if (checked?.setAside) enactment.bgblLinkSetAside = checked.setAside
    const bgbl = enactment.treaty
      ? treatyRis && !treatyRis.answered ? null : resolveTreatyBgbl(treatyRis?.value ?? null, link)
      : checked
        ? checked.bgbl
        : enactment.notPromulgated || objectionBlocksPromulgation(objection?.objection)
          ? null
          : await bgblFromRis(item, rvLink.date, rv.content)
    if (bgbl) {
      enactment.bgblNumber = bgbl.number
      enactment.bgblRisUrl = bgbl.url
      // Its issue date, for the EU timeline's stand (auto-imported from
      // ../ris/bgblService, as `findBgblIForItem` above).
      if (bgbl.number) enactment.bgblDate = await withinBudget(getBgblIssueDate(bgbl.number), BGBL_DATE_BUDGET_MS)
    }
    // Three cases (14.11.2026): stations where the record's text list names
    // them; an empty array where a list is there and names neither —
    // „this Vorlage published no changed text"; null where the record was
    // unreadable or carries no list at all (306 of GP XXVII, e.g. 770 d.B.,
    // changed in committee by report 786 d.B.). Only null lets the spine fall
    // back to the draft's mirror, and without one the change is unknown.
    enactment.amendedIn = amendedStationsOf(rv.content?.statements?.documents)
    // Where the committee's changes are explained — the report it filed,
    // linked from the Verlauf of the same payload.
    enactment.committeeReport = committeeReport
    // The committee step's days (08.12.2026): the Zuweisung and that
    // report's, for the rail's Parlament row (`parliamentStepDe`).
    const committeeDates = findCommitteeDates(phase)
    enactment.committeeAssignedAt = committeeDates.assignedAt
    enactment.committeeReportedAt = committeeReport ? committeeDates.reportedAt : null
    const { hearing, vote: committeeVote } = await reportReading
    enactment.committeeHearing = hearing
    enactment.committeeVote = committeeVote
    // The adopted motions from the Verlauf, each with its movers' Klubs from
    // its own record (05.12.2026, `plenaryAmendmentsWithMovers`).
    enactment.plenaryAmendments = await amendments
    // The house status, from the same payload: without it a decided, a
    // rejected and a withdrawn Vorlage all looked like „im Parlament in
    // Behandlung" — and once the GP was over, all three like „Ohne
    // Beschluss". The reading happens in `app/utils/spine.ts`; what
    // travels is what upstream said.
    const status = rv.content?.status
    enactment.houseStatus = status?.number == null ? null : String(status.number)
    enactment.houseStatusText = status?.description
      ? stripHtmlToText(status.description) || null
      : null
    // A Miterledigung's other item (14.11.2026): from the status, else from
    // the Verlauf, where the committee's step names it.
    enactment.mergedWith = mergedWithOf(status?.description, rv.content?.phase)
    // Its item with our page of it — a report resolved to the item it is on
    // (`resolveMergedInto`). Only for a Miterledigung; past the budget the
    // citation stands unlinked, and the reads fill the cache for the next.
    const mergedRef = mergedWithRefOf(status?.description, rv.content?.phase)
    if (mergedRef) enactment.mergedInto = await withinBudget(resolveMergedInto(mergedRef, getGegenstand), RIS_JOIN_BUDGET_MS)
    // Who voted how, from the same payload — the one fact the page was
    // missing at the end of the chain. The status prose above carries it
    // too, in a sentence we do not print; this is the record behind it.
    enactment.vote = parseVote(rv.content?.vote)
    // A treaty's and a refused motion's stand in the Verlauf instead (26.12.2026).
    if (!enactment.vote) enactment.plenaryDecision = findPlenaryDecision(phase)
    // The debates in plenary and the Parlamentskorrespondenz's articles
    // (08.12.2026), from the same payload, about the same Vorlage as
    // everything above.
    enactment.debates = readDebates(phase)
    enactment.articles = await articles
    // The second window for input, from the same payload as the BGBl
    // link — no request of its own. Only while the VORLAGE's GP runs, by
    // the same function the station map asks: judged by the draft's GP, a
    // carried-over Vorlage's open window read as closed.
    enactment.filingOpen = isVorlageFilingOpen(rv.content, rvLink.gp, currentGp)
  } catch {
    // Said on the page (`rvRecordUnread`): what follows is missing for a
    // reason, and an item not yet debated must not look like this one.
    enactment.rvRecordUnread = true
    // RV enrichment is optional: bgblNumber/bgblRisUrl, amendedIn,
    // committeeReport with its hearing and vote, plenaryAmendments, both
    // status fields, the vote or the plenary's decision, the procedure's later dates, notPromulgated, successor, the Einspruch and
    // the Bundesrat's decisions stay null, filingOpen false, and no debate
    // or article is listed.
  }
  return enactment
}

/**
 * The adopted Abänderungsanträge with the Klubs of their movers (05.12.2026,
 * docs/decisions/framing.md, „A Klub is named where the source names it").
 * The Verlauf names each motion by number and its movers by person; the
 * motion's own record names them by `frak_code` (`amendmentMoverClubsOf`),
 * and only the Klubs travel, never a deputy's name.
 *
 * One read per adopted motion — 1 to 3 on a Vorlage that has any, about 55
 * a period — through the Gegenstand leaf cache and its lane, all at once and
 * under the same budget as the other enrichment here: a motion whose record
 * did not answer in time, or names a Klub the table does not know, keeps
 * `moverClubs: null` and is named without Klubs. The read goes on and
 * fills the cache for the next request.
 */
async function plenaryAmendmentsWithMovers(found: EnactmentInfo['plenaryAmendments']): Promise<EnactmentInfo['plenaryAmendments']> {
  if (!found?.amendments.length) return found
  const amendments = await Promise.all(found.amendments.map(async (motion) => {
    const ref = amendmentOfUrl(motion.url)
    const record = ref ? await withinBudget(getGegenstand(ref.gp, 'AA', ref.inr), RIS_JOIN_BUDGET_MS) : null
    return { ...motion, moverClubs: ref ? amendmentMoverClubsOf(record?.content, ref) : null }
  }))
  return { ...found, amendments }
}

/**
 * Detail assembly:
 * list-81 row (404 if absent) + detail JSON + statements summary +
 * RV enrichment (latest RV; BGBl via Abfrage=BgblAuth; RV errors → nulls).
 *
 * DELIBERATELY UNCACHED. A cache on top of a derived aggregate freezes a
 * snapshot of its inputs and stamps it as fresh — exactly how a days-old
 * statements count was once passed on as a current result here. The function
 * is pure composition over the leaf caches and costs nothing without a
 * cache of its own.
 */
export async function getDraftDetail(
  gp: string,
  inr: number,
): Promise<DraftDetail> {
  // The list of the period before, which `findRelated` reads after the
  // calls below: it depends on nothing they answer, so it starts with them
  // and `findRelated` joins the call in flight (or finds it cached) instead
  // of opening a second upstream hop after them. Only a head start —
  // nothing is decided on this promise: `findRelated` reads the list
  // itself, and a failure (never cached) reaches it there, as before.
  // A small saving: the hop is on the critical path only where the draft
  // has no Vorlage (the RV leg is longer otherwise) and the list has gone
  // cold — the carry-over read of `/api/dashboard` keeps it warm.
  const previous = relatedPreviousGp(gp)
  if (previous) void getDraftsForGp(previous).catch(() => {})
  // All three leaf calls are independent → parallel. For an unknown INR the
  // first failing 404 wins (list 81 or Gegenstand) — equivalent for the
  // client. List 142 refuses an unknown INR as well, and caches nothing.
  const [summary, detail, statementsResult, risMap, stationMap, currentGp] = await Promise.all([
    requireDraft(gp, inr),
    getGegenstand(gp, 'ME', inr),
    // Statements must not take the whole page down: on failure (including
    // the list-142 inconsistency guard) the last-good aggregation is
    // served with visible staleness, and only without one does the page
    // degrade to the list-81 count.
    getStatementsWithFallback(gp, inr).catch(() => null),
    // RIS is a second upstream; neither its outage nor its latency must
    // cost the page. (Nitro auto-import from ./ris — an explicit import
    // would be a cycle.)
    withinBudget(getRisMapForGp(gp), RIS_JOIN_BUDGET_MS),
    // Whether the period links its drafts to Vorlagen at all — the gate on
    // every "no Regierungsvorlage" sentence below. Auto-imported
    // from ./stationMap for the same reason as the RIS map above: an
    // explicit import would be a cycle.
    withinBudget(getStationMapForGp(gp), STATION_MAP_BUDGET_MS),
    // Whether this draft's GP is over is decided against the running one
    // (24 h leaf cache; the fallback value can only err towards "läuft").
    getCurrentGp(),
  ])
  const content = detail.content ?? {}

  const trace = parseStages(content.stages)

  const rvLinks = findRvLinks(trace)
  // ONE ROUND TRIP, NOT TWO. `findRelated` needs a single fact about the
  // outcome — whether a Regierungsvorlage exists — and the stage list says
  // that before the Vorlage's own detail JSON is fetched. Awaiting the RV
  // leg first and `findRelated` after it made every detail page pay two
  // sequential upstream hops for one answer each.
  //
  // The „genannt" index in the same round, and only where it can matter: a
  // closed draft whose stage record names no Vorlage. (Auto-imported from
  // ./namedInRvIndex, as the station map above.)
  //
  // What the last Vorlage's Erläuterungen say about the Begutachtung, in
  // the same round: it needs the Vorlage's address only, which the stage
  // list gives (`takenUpService.ts`, under its own budget).
  //
  // The motion routes, only where there is no Vorlage to follow: one read,
  // which `findRelated` shares for the draft's own period.
  const routesP = rvLinks.length > 0 ? Promise.resolve(null) : routePathsWithin(gp, ROUTES_BUDGET_MS)
  // The issue day of a Kundmachung reached through a motion (18.12.2026),
  // for the rail's Bundesgesetzblatt row and the sentences that name it, as
  // `enactment.bgblDate` is read for the draft's own; read beside the rest
  // once the routes are there, and past its budget the page keeps the number.
  const motionDayP = routesP.then((r) => {
    const path = r?.paths[summary.inr]
    return path ? withinBudget(getBgblIssueDate(path.motion.bgblNumber), BGBL_DATE_BUDGET_MS) : null
  })
  // The record of the motion that carries the draft whole (22.12.2026), so
  // the page follows it into „Im Parlament" and „Im Bundesgesetzblatt" as
  // it follows a Vorlage: read beside the rest once the routes are there.
  // The condition is the comparison's too (`wholeCarryingPath`, `draftMotionOf`).
  const motionReadP = routesP.then((r) => {
    const path = wholeCarryingPath({ active: summary.active, rvLinked: rvLinks.length > 0, path: r?.paths[summary.inr] })
    return path ? readMotion(gp, path.route ?? 'initiativantrag', path.motion.inr, path.motion.einlangen, currentGp) : null
  })
  const [enactment, related, namedIndex, takenUp, routes, motionBgblDate, motionRead] = await Promise.all([
    enactmentOf(rvLinks, currentGp),
    findRelated(summary, currentGp, rvLinks.length > 0, routesP),
    rvLinks.length > 0 || summary.active ? Promise.resolve(null) : namedInRvWithin(gp, NAMED_IN_RV_BUDGET_MS),
    takenUpWithin(rvLinks.at(-1)),
    routesP,
    motionDayP,
    motionReadP,
  ])

  // Everything is here; what the page says out of it is
  // `draftDetailAssembly.ts`, where it can be executed without a network.
  return assembleDraftDetail({
    gp,
    summary,
    content,
    trace,
    currentGp,
    statements: statementsResult,
    risMap,
    stationMap,
    enactment,
    related,
    namedIndex,
    takenUp,
    routes,
    motionBgblDate,
    motionRead,
  })
}

/**
 * The record of a motion that carries a draft, read with the same arguments
 * its own page reads it with (`getVorlageDetail`): its citation as the page
 * labels it, Parliament's address of the item, its Einlangen. Through the
 * Gegenstand leaf cache, which the motion's page shares, and
 * `enactmentOfItem`'s budgets; no source the motion's page does not read.
 *
 * Never throws: a record that cannot be read leaves `rvRecordUnread` on the
 * enactment and no text list, and the page says so (`motionReadOf`,
 * `motionRecordOf`).
 */
async function readMotion(gp: string, kind: MotionRoute, inr: number, einlangen: string, currentGp: string): Promise<MotionRead> {
  const root: ProcedureRoot = { gp, ityp: itypOfItemKind(kind), inr }
  const content = await getGegenstand(root.gp, root.ityp, root.inr)
    .then((d) => (d.content ?? {}) as DraftDetailContent & Pick<VorlageContent, 'einlangen' | 'vote'>)
    .catch(() => null)
  const date = content?.einlangen ? content.einlangen.slice(0, 10) : einlangen.slice(0, 10)
  const enactment = await enactmentOfItem(root, { label: rootCitation(root), url: parliamentItemUrl(root), date }, [], currentGp)
  // What the Antrag's own page showed, read as that page reads it
  // (`assembleVorlageDetail`), for where the page leads to the draft's.
  const own = content && kind === 'initiativantrag'
    ? { parliamentUrl: parliamentItemUrl(root), moverClubs: moverClubsOf(content.names, content.vote), documents: mapDocuments(content.documents) }
    : null
  return motionReadOf(kind, enactment, content, own)
}

/** The period before `gp` that `findRelated` searches — none before the
 *  first period with Ministerialentwürfe in list 81. */
function relatedPreviousGp(gp: string): string | null {
  const n = romanToInt(gp)
  return n !== null && n - 1 >= OLDEST_GP_WITH_ME ? intToRoman(n - 1) : null
}

/**
 * Same-title drafts in this, the previous and — once this GP is over — the
 * next Gesetzgebungsperiode. Pure composition
 * over the list-81 leaf caches: the extra lists cost one upstream call per
 * GP per TTL, the adjacent GPs are where re-submissions happen (310/ME
 * XXVII → 32/ME XXVIII after the change of government), and further back
 * a same title is a routine repeat amendment, not a relation.
 *
 * Enrichment, never a dependency: a failing list or Gegenstand claims no
 * relation. A predecessor is kept only when it produced NO
 * Regierungsvorlage — that is the "second attempt" fact; a predecessor
 * that passed is a different amendment cycle and stays silent.
 */
async function findRelated(
  summary: DraftSummary,
  currentGp: string,
  hasRv: boolean,
  /** The motion routes of `summary.gp`; null where the draft has a Vorlage (then not asked). */
  ownRoutes: Promise<RoutePaths | null>,
): Promise<{ predecessor: RelatedDraft | null; successor: RelatedDraft | null }> {
  const routesOf = async (g: string): Promise<RoutePaths> => (g === summary.gp ? await ownRoutes : null) ?? routePathsWithin(g, ROUTES_BUDGET_MS)
  const n = romanToInt(summary.gp)
  const gps = [summary.gp]
  const previous = relatedPreviousGp(summary.gp)
  if (previous) gps.push(previous)
  if (n !== null && gpHasEnded(summary.gp, currentGp)) gps.push(intToRoman(n + 1))
  const lists = await Promise.all(
    gps.map((g) =>
      getDraftsForGp(g)
        .then((r) => r.items)
        .catch(() => [] as DraftSummary[]),
    ),
  )
  const { predecessor, successor } = findRelatedDrafts(summary, lists.flat())

  let checkedPredecessor: RelatedDraft | null = null
  if (predecessor) {
    try {
      const prev = await getGegenstand(predecessor.gp, 'ME', predecessor.inr)
      const prevHasRv = findLastRvLink(parseStages(prev.content?.stages)) !== null
      // A predecessor whose text became law as an Initiativantrag passed
      // too — a different cycle, not a second attempt (`motionPath.ts`).
      if (!prevHasRv && !carriesDraft((await routesOf(predecessor.gp)).paths[predecessor.inr])) {
        checkedPredecessor = { ...predecessor, hasRv: false }
      }
    } catch {
      // Unknown outcome → no claim.
    }
  }
  const passed = hasRv || carriesDraft((await ownRoutes)?.paths[summary.inr])
  return { predecessor: checkedPredecessor, successor: passed ? null : successor }
}
