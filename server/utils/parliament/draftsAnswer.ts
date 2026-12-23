/**
 * The answer of GET /api/drafts?gp&status&station&ministry&q&eu&thema → DraftsResponse.
 * Without `gp` the answer carries the Fristen that outlive a Periodenwechsel;
 * with one it is strictly that period.
 * status: open|closed|all (default all); station: a comma list of
 * begutachtung|rv|parlament|bgbl (default all); q searches title, citation,
 * ministry CODE and aliases server-side — never the ministry name. Since
 * 12.11.2026 `/entwuerfe` asks without `q` and searches the rows itself with
 * the same predicate (`shared/utils/searchHaystack.ts`); `q` stays for every
 * other caller.
 */
import type { DraftChain, DraftSummary, DraftsResponse, NamedInRv } from '#shared/types'
import { chainCoverageOf, mayClaimOutcome } from '#shared/utils/draftStations'
import { gpHasEnded } from '#shared/utils/gp'
import { topicCounts } from '#shared/utils/topics'
import { ministryFilterOptions, listQueryOf, requirePlausibleGp } from '../http/params'
import { dedupeDraftList, filterDraftList, motionClubsByCitation, sortDraftList, withMotionClubs, withMotionCommittee } from './draftList'
import { committeeOfDescription } from './vorlageDetailAssembly'
import { getCarryOverDrafts } from './carryOver'
import { meKey } from '../eu/euMapStore'
import { readFristStartMap, withFristStart } from '../ris/fristStartService'
import { readTopicsMap, withTopics } from './topicsService'
/* The period, the station map, the EU map, the „genannt" index, list 101
 * and the budget are Nitro auto-imports here, as they were in the handler:
 * `tests/draftsRoute.test.ts` stubs them as globals. */

/** How long the list waits for the station map before answering without it.
 *  2,5 s: warm the map costs 8 ms, cold 35 s — there is nothing in between
 *  that a value in between would save, so this is an emergency brake and not
 *  a test of patience. */
const STATION_MAP_BUDGET_MS = 2_500

/**
 * The row's chain with the Vorlage that names it (`DraftChain.namedInRvCitation`),
 * by the same gate as the draft page's (`mayBeNamed`, `draftDetailAssembly.ts`):
 * a closed draft whose chain names no Vorlage and no Antrag. The index has
 * already kept out an Antrag route and a successor.
 */
function namedChain(item: DraftSummary, chain: DraftChain | undefined, named: Record<number, NamedInRv> | null): DraftChain | undefined {
  const n = named?.[item.inr]
  if (!n || !chain || item.active || chain.station !== 'begutachtung' || chain.rvCitation || chain.motionCitation) return chain
  return { ...chain, namedInRvCitation: n.rv.citation }
}

/** The committees of the committee's motions the period's chains name as a route, by citation; null where none was read. */
async function committeesOfRoutes(gp: string, chains: Record<number, DraftChain> | null, budgetMs: number): Promise<ReadonlyMap<string, string | null>> {
  const citations = [...new Set(Object.values(chains ?? {}).filter((c) => c.motionRoute === 'ausschussantrag' && c.motionCitation).map((c) => c.motionCitation!))]
  const read = await Promise.all(citations.map(async (citation) => {
    const inr = Number.parseInt(citation, 10)
    if (!Number.isFinite(inr)) return [citation, null] as const
    const detail = await withinBudget(getGegenstand(gp, 'I', inr), budgetMs)
    return [citation, detail ? committeeOfDescription(detail.content?.description) : null] as const
  }))
  return new Map(read)
}

/**
 * The answer of `/api/drafts` to a query as the request carries it
 * (22.12.2026): the handler and the filtered feed (`lists/listData.ts`)
 * both call this, so the feed reads the rows the page reads. Throws the
 * handler's 400 and 404.
 */
export async function draftsAnswer(rawQuery: Record<string, unknown>): Promise<DraftsResponse> {
  const query = listQueryOf(rawQuery)

  const currentGp = await getCurrentGp()
  // Before the cached functions below: their key is the period.
  const gp = requirePlausibleGp(query.gp ?? currentGp, currentGp)

  /* FOUR INDEPENDENT READS, started together and awaited together: none
   * needs another's answer, so their times overlap instead of adding up —
   * a cold station map and a cold EU map under their 2,5-s brakes cost
   * 2,5 s, not 5, and both brakes now run while list 81 is read. The
   * failure behaviour is the one the reads had one after another: only
   * list 81 throws; the carry-over never throws, and both enrichments fold
   * a failure into `null` (`withinBudget`), so `Promise.all` cannot reject
   * for any of them. */
  /* THE FRIST'S START (28.11.2026), a fifth enrichment of the same kind:
   * the RIS map under `RIS_JOIN_BUDGET_MS`, started here so it runs beside
   * list 81. Without it no row carries `fristStart`, and the rows count
   * their Frist from Einlangen (`ris/fristStartService.ts`). */
  const fristStarts = readFristStartMap(gp)
  /* THE TOPICS (03.12.2026), from the station map's own build and under its
   * brake: the same cached build as `chains` below, so the two reads join
   * one another. Without it no row carries `topics` and a `thema` filter is
   * not applied (`topicsAvailable`). */
  const topicsMap = readTopicsMap(gp, STATION_MAP_BUDGET_MS)
  const chainsRead = withinBudget(getStationMapForGp(gp), STATION_MAP_BUDGET_MS)
  /* THE COMMITTEE OF A COMMITTEE'S ROUTE (18.12.2026): the motion's own
   * record, the leaf cache the laws' build and the motion's page read, for
   * the few drafts whose chain names one (129/ME → 684 d.B.), under the
   * map's brake; a record not read in time leaves the name null. Started as
   * soon as the chains are there, beside the other reads (review,
   * 19.12.2026: awaited after them, a cold record added its budget). */
  const committeesRead = chainsRead.then((c) => committeesOfRoutes(gp, c, STATION_MAP_BUDGET_MS))
  const [{ items: ownItems }, carried, chains, markers, named, routesReach, antraege, committeeOf] = await Promise.all([
    getDraftsForGp(gp),
    /* CARRY-OVER, und nur wenn der Aufruf KEINE Periode genannt hat.
     * `?gp=XXVII` ist eine Frage nach einer Periode und wird
     * periodenrein beantwortet — sonst hieße der sichtbare Periodenwähler auf
     * `/entwuerfe` etwas anderes, als er sagt. Ohne `gp` fragt jemand „was
     * gibt es gerade", und dann ist eine Frist, die den Wechsel überlebt, Teil
     * der Antwort: genau daran hing der eine Weg aus „Jetzt in Begutachtung"
     * heraus, der im Übergangsfenster ins Leere lief. */
    query.gp === undefined ? getCarryOverDrafts(currentGp) : Promise.resolve<DraftSummary[]>([]),
    /* The station map is ENRICHMENT, never a precondition: a cold build costs
     * hundreds of upstream fetches (`parliament/stationMap.ts`), and a list
     * that fails on it would be worse than one without stations. If it fails,
     * the response says so — `stationsAvailable: false` — instead of silently
     * marking every row „Begutachtung" or running an active station filter
     * against an empty list.
     *
     * AND IT GETS A BUDGET, for the same reason: cold, GP XXVII needs 35,6 s
     * (650 fetches, measured 18.09.2026), and nobody may wait that long for a
     * list that is complete without stations. When the budget runs out the
     * page answers without the map — the build carries on in the background
     * and fills the cache, the next request has it.
     * Same construction as `RIS_JOIN_BUDGET_MS`
     * in `parliament/draftDetail.ts`. */
    chainsRead,
    /* THE EU MAP, the same construction: enrichment
     * under the same brake, read from the store the prewarm built. With it,
     * every row of the period carries `eu` — its marker, or null for a draft
     * read and no EU matter; a draft it is not known of carries none
     * (`markersOf`). Without the map no row carries `eu` and `?eu=` filters
     * nothing; the response says so (`euAvailable`). A carried-over row of
     * the period before has its mark from that period's map (below). */
    euMarkersForList(gp),
    /* THE „GENANNT" INDEX (`parliament/namedInRvIndex.ts`), the same
     * construction once more: which closed drafts without a Vorlage another
     * draft's Vorlage names. Read under the station map's brake; null — not
     * ready, or not whole — leaves every row as it was, „Bisher keine
     * Regierungsvorlage" included, exactly as the draft page does. */
    namedInRvWithin(gp, STATION_MAP_BUDGET_MS),
    /* How far the motion routes reached that the map was built with: the
     * same cached build as `chains`. Where the search did not finish, the
     * list's route options say so instead of standing empty. */
    withinBudget(getRoutesReachForGp(gp), STATION_MAP_BUDGET_MS),
    /* THE MOVERS OF AN ANTRAG ROUTE (18.12.2026): a draft whose text came as
     * an Initiativantrag is that Antrag's row, so it says who moved it and
     * stands under „Eingebracht von" by them (`DraftChain.motionClubs`).
     * List 101's Anträge, the read `/api/antraege` makes, cached, under the
     * map's brake; past it the Klubs are unknown (null), never guessed. */
    withinBudget(getAntraegeForGp(gp), STATION_MAP_BUDGET_MS),
    committeesRead,
  ])
  const clubsOf = motionClubsByCitation(antraege)

  /* Folded before anything counts or filters: a draft two ressorts sent
   * jointly stands in list 81 twice, and the list showed it twice and
   * reported 353 of 350 entries for GP XXVII (`dedupeDraftList`). Every
   * list answer this endpoint gives — the rows, `total`, the Ressort
   * options — comes through here, so the fold belongs at this one point. */
  const folded = dedupeDraftList([...ownItems.map(reconcileActive), ...carried])
  /* Each row gets the start of its OWN period's map: `inr` restarts per
   * period (see „DIE KARTE GILT NUR FÜR IHRE PERIODE" below). A carried-over
   * row of the period before costs one more budgeted read of that period's
   * cached map, and only when there is such a row: an open Frist shows its
   * class on the row. */
  /* The topics by the same rule: each row from its own period's map, a
   * carried-over row's from the period before, read only when there is one. */
  const rows = await withTopics(await withFristStart(folded, [fristStarts]), [topicsMap], STATION_MAP_BUDGET_MS)
  const topicsAvailable = (await topicsMap.map) !== null

  /* A READABLE MAP IS NOT THE SAME AS A PERIOD ONE MAY SPEAK ABOUT.
   * In the old periods every draft's
   * Verfahrensdatensatz ends at the Begutachtung — not because nothing came
   * of it, but because the link to the Regierungsvorlage is missing from the
   * archive: for GP XVI list 101 records 270 Regierungsvorlagen and not one
   * of them is linked. A station on every row would say „alle 297 Entwürfe
   * blieben liegen" there — the claim this product must never invent. So in
   * such a period no row carries a station, and the response says why
   * instead of passing the gap off as a finding. */
  const coverage = chainCoverageOf(
    chains ? Object.values(chains) : null,
    gpHasEnded(gp, currentGp),
  )
  const speakable = chains && mayClaimOutcome(coverage)
  /* DIE KARTE GILT NUR FÜR IHRE PERIODE. `chains` ist nach `inr` allein
   * verschlüsselt, und Geschäftszahlen fangen in jeder Periode wieder bei 1
   * an — eine mitgelesene Zeile bekäme sonst die Station eines fremden
   * Entwurfs mit derselben Nummer aufgesetzt, also eine erfundene Aussage
   * über ihren Weg. Ohne Chain fällt sie auf `begutachtung` zurück
   * (`filterDraftList`), und das ist für eine laufende Frist die richtige
   * und schwächste Behauptung; eine zweite Stationskarte zu bauen wäre für
   * die paar Zeilen ein kalter 35-Sekunden-Lauf. */
  const withChains = speakable
    ? rows.map((item) => (item.gp === gp ? { ...item, chain: withMotionCommittee(withMotionClubs(namedChain(item, chains[item.inr], named), clubsOf), committeeOf) } : item))
    : rows

  /* Each row's EU mark from its own period's map, like its topics: without
   * it a carried-over row would count as one nobody knows it of. */
  const carriedMarkers = markers && carried[0] ? await euMarkersForList(carried[0].gp) : null
  const items = markers
    ? withChains.map((item) => {
        const eu = (item.gp === gp ? markers : carriedMarkers)?.get(meKey(item.gp, item.inr))
        return eu === undefined ? item : { ...item, eu }
      })
    : withChains

  const ministries = ministryFilterOptions(items)
  /* The topic menu by the ministries' rule: every draft of the answer before
   * any filter, so a narrowed list cannot narrow its own menu. */
  const topics = topicsAvailable ? topicCounts(items) : { options: [], untagged: 0 }

  const filtered = filterDraftList(items, { ...query, stationsUsable: Boolean(speakable), euUsable: markers !== null, topicsUsable: topicsAvailable })

  const availableGps = listAvailableGps(currentGp)
  if (!availableGps.includes(gp)) availableGps.push(gp)

  const sorted = sortDraftList(filtered)

  return {
    items: sorted,
    total: sorted.length,
    gp,
    /* Gemeldet wird erst, was nach dem Filtern wirklich dasteht — ein
     * `status=closed` siebt die mitgelesenen Zeilen ohnehin alle aus. */
    carriedOverFrom: sorted.find((item) => item.gp !== gp)?.gp ?? null,
    availableGps,
    ministries,
    stationsAvailable: Boolean(speakable),
    routesCheckedThrough: speakable ? (routesReach ?? null) : null,
    /* Only where the rows carry a station is the index applied at all
     * (`namedChain`); null from `namedInRvWithin` is „not ready". */
    namedInRvAvailable: Boolean(speakable) && named !== null,
    euAvailable: markers !== null,
    topicsAvailable,
    topicOptions: topics.options,
    topicsUntagged: topics.untagged,
    chainCoverage: coverage,
  }
}
