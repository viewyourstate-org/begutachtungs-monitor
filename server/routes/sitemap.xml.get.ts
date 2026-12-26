/**
 * GET /sitemap.xml — static pages plus every detail page of the current GP,
 * from both halves of the Begutachtung: the Ministerialentwürfe and the
 * records that have no Gegenstand at Parliament — and, since 15.11.2026, the
 * pages of the period's Anliegen an den Bund, and the pages of every
 * Petition an den Bundesrat (42; they carry no period and do not change).
 * Since 08.12.2026 also the Länder's draft pages (`/laender/salzburg/entwuerfe/…`),
 * Steiermark's excepted (`LAENDER_NOT_NAMED`): someone affected by a Land's
 * draft searches for it by its title, and its page was the one kind of
 * draft page the sitemap did not name.
 * Its own reads reuse cached leaves (no extra upstream load). The page
 * views a crawler makes of the pages it names are another matter, and the
 * reason for that exception. Same ETag pattern as /feed.xml. Referenced
 * from public/robots.txt.
 */
import type { LandCode } from '#shared/types'
import { anliegenPath } from '#shared/utils/anliegen'
import { euActPath, euCitizensInitiativePath, euInitiativePath, euUmsetzungWindow } from '#shared/utils/eu'
import { todayIso } from '#shared/utils/format'
import { isSiteFeedbackOn } from '#shared/utils/siteFeedback'
import { gpWindow } from '#shared/utils/gp'
import { landDraftPath, landLawPath } from '#shared/utils/laender'
import { bundPagePath } from '#shared/utils/pagePaths'
import { itemKindOfLawItem, itemPath } from '#shared/utils/procedureRoot'
import { dedupeDraftList } from '../utils/parliament/draftList'

/** The EU and Bund-zu-Land maps are additions to the sitemap, never its precondition: without them in time, only `/eu-recht`. */
const EU_MAP_BUDGET_MS = 2_500

/**
 * The Länder whose draft pages the sitemap does not name (08.12.2026). A
 * search engine opens every page a sitemap names, and a Land draft's page
 * reads the Land's site when its cache is cold. Steiermark's site is read
 * at one request every ten seconds and falls silent for two hours after a
 * 403 (`docs/decisions/foundations.md`, „Upstream blocks are respected"):
 * there a crawler's page views would stand in the queue before a reader's.
 * The other eight bore it: in the 14 days before 08.12.2026, with programs
 * already at their draft pages, only Steiermark answered a list read with a
 * 403. Decided anew when Steiermark is read without a pace, or when another
 * Land starts to refuse.
 */
const LAENDER_NOT_NAMED: ReadonlySet<LandCode> = new Set<LandCode>(['stmk'])

export default defineEventHandler(async (event) => {
  const { siteUrl, siteFeedback } = useRuntimeConfig(event).public
  const gp = await getCurrentGp()
  const umsetzung = euUmsetzungWindow(todayIso())
  const laenderWindow = gpWindow(gp)
  const [{ items }, risOnly, euMap, bundLandMap, bundLaws, landLaws, landDrafts, anliegen, bundesrat, directives, windows, eci] = await Promise.all([
    getDraftsForGp(gp),
    getRisOnlyForGp(gp),
    withinBudget(getEuMap(gp), EU_MAP_BUDGET_MS),
    withinBudget(getBundLandMap(gp), EU_MAP_BUDGET_MS),
    // The laws without a draft, under the same budget and on the same terms:
    // what is not built in time is left out, never waited for.
    withinBudget(getFederalLaws(gp), EU_MAP_BUDGET_MS),
    withinBudget(readLandLaws(gp, gpWindow(gp)), EU_MAP_BUDGET_MS),
    // The Länder's drafts of the period (08.12.2026): the very read and
    // window the Länder's list (`/laender/alle`) makes, every status
    // (`/api/laender?gp=…&status=all`), so the sitemap names no page the
    // site does not link, and its cache is the list's. A Land whose list
    // could not be read is missing from `items` already; a read that comes
    // late leaves them all out, as above. A period the calendar does not
    // reach has no window and no Länder rows, as on the list.
    // It is the list's set and no more: a draft the Land gives no date, and
    // a running one that began before the period, are not in it. And no
    // less: a page the Land's reader cannot parse answers 404 from here as
    // it does from the list's link. How many do is not measured; counting
    // them would take a read per draft.
    // Auto-imported, not imported: the route tests stub it as a global.
    laenderWindow ? withinBudget(readLaenderInWindow(laenderWindow, 'all'), EU_MAP_BUDGET_MS) : null,
    // The Anliegen from list 101's rows alone — no detail read per item. A
    // kind whose read failed, or a read that came late, leaves its pages out;
    // `/anliegen` itself always stands.
    withinBudget(getAnliegenForGp(gp), EU_MAP_BUDGET_MS),
    // The Petitionen an den Bundesrat, from their one list-101 read, on the same terms.
    withinBudget(getBundesratPetitions().catch(() => null), EU_MAP_BUDGET_MS),
    // The directives the Member State has to transpose, also those no draft
    // names: each has a page since 15.11.2026. Only the list's, not every
    // directive the Cellar knows — a page costs Cellar queries.
    withinBudget(directivesToTranspose(umsetzung.from, umsetzung.to), EU_MAP_BUDGET_MS),
    // The initiatives with a window open on the Commission's portal (step 3,
    // 15.11.2026): the page where a reader learns how to take part. Only the
    // open ones — a closed one keeps its page, but nothing lists it any more.
    // The proposal pages of these windows (`euProposalPath`) are NOT listed:
    // the list carries only the initiative's own reference, and the join the
    // monitor proves — a PUBLICATION that carries the COM number — needs a
    // read of each initiative on the portal, 2.5 s apart, on every sitemap
    // request. An initiative's page links its proposals' pages.
    // Auto-imported, not imported: the route tests stub it as a global.
    withinBudget(openWindows(), EU_MAP_BUDGET_MS),
    // The European Citizens' Initiatives in collection (step 5, 15.11.2026),
    // as the open windows are listed: only those one can support now. The
    // register's list alone, one cached request — the details, which carry
    // the last day, are the list's on `/eu-recht` and are not read here.
    // Auto-imported, not imported, as above.
    withinBudget(eciList(), EU_MAP_BUDGET_MS),
  ])
  // Sorted, so the body — and its ETag — does not move with the map's order.
  const euActPaths = [...new Set([
    ...(euMap ? Object.values(euMap.acts).map((a) => a.path) : []),
    ...(directives ?? []).flatMap((d) => euActPath(d.celex) ?? []),
  ])].sort()
  const euInitiativePaths = windows
    ? [...new Set(windowsOpenOn(windows.initiatives, todayIso()).flatMap((i) => euInitiativePath(i.id) ?? []))].sort()
    : []
  const eciPaths = eci
    ? [...new Set(eci.entries.flatMap((e) => euCitizensInitiativePath(e.year, e.number) ?? []))].sort()
    : []
  const bundesrechtPaths = bundLandMap ? Object.values(bundLandMap.acts).map((a) => bundPagePath('gesetz', a.bgbl.year, a.bgbl.number)).sort() : []
  // `active` per request, like everywhere (`risRecord.withRisActiveOn`) —
  // the sitemap does not print it, but no caller may inherit the day the
  // cache was filled on. Folded, so a draft two Ressorts sent is one URL.
  const lawPaths = [
    // Every law row's page, the „Alle Arten" ones too (10.12.2026, `others`).
    ...(bundLaws?.available ? [...bundLaws.withoutDraft, ...bundLaws.others].map((l) => itemPath(l.item.gp, itemKindOfLawItem(l.item.kind), l.item.inr)) : []),
    ...(landLaws?.items ?? []).map((l) => landLawPath(l.land, l)),
  ].sort()
  // Sorted and de-duplicated, as the EU pages: the body — and its ETag — does
  // not move with the order in which the Länder answered.
  const landDraftPaths = [...new Set(
    (landDrafts?.items ?? []).filter((d) => !LAENDER_NOT_NAMED.has(d.land)).map((d) => landDraftPath(d.land, d.id)),
  )].sort()
  const anliegenPaths = [...(anliegen?.entries ?? []), ...(bundesrat ?? [])].map((e) => anliegenPath(e.root)).sort()
  const body = buildSitemap(siteUrl, dedupeDraftList(items), withRisActiveOn(risOnly.items), euActPaths, bundesrechtPaths, lawPaths, anliegenPaths, euInitiativePaths, eciPaths, isSiteFeedbackOn(siteFeedback) ? ['/feedback'] : [], landDraftPaths)

  return respondWithEtag(event, body, 'application/xml; charset=utf-8')
})
