/**
 * GET /api/dashboard/outcomes → DashboardOutcomes: what became of the drafts
 * the homepage ranks by participation ("Wo am meisten mitgeredet wurde").
 *
 * Bounded by construction — the ranking is five rows and only the closed
 * ones are resolved, so this costs at most five Gegenstand fetches plus
 * their RV leg, all through the leaf caches (fresh for 30 minutes, served
 * stale up to three hours while they refresh, `cache/ttl.ts`).
 *
 * WHAT IT NO LONGER DOES (18.09.2026): resolve a pool of the most recently
 * CLOSED consultations for a "Zuletzt abgeschlossen" section — median ME→RV
 * latency is 40 days and the pool's rows were two weeks old, so it said
 * "bisher keine Regierungsvorlage" four times over and called it an outcome.
 * The end of the chain is now read where it
 * actually stands, on the Vorlage: `/api/dashboard/enacted`. With the pool
 * went its extension probe, which existed only to keep one progressed row on
 * screen.
 */
import type { ClosedOutcome, DraftSummary, DashboardOutcomes } from '#shared/types'
import { carriesDraft } from '#shared/utils/motionPath'
import { routePathsWithin, type RoutePaths } from '../../utils/parliament/routePathsService'
import { rankByStatements } from '#shared/utils/draftOrder'
import { getRankedPeriod } from '../../utils/parliament/rankedPeriod'

/** As long as the list waits for the same index (`api/drafts`). */
const NAMED_IN_RV_BUDGET_MS = 2_500
/** The motion routes, within the same brake; past it the measured table answers. */
const ROUTES_BUDGET_MS = 2_500

async function resolveOutcome(item: DraftSummary, routesOf: (gp: string) => Promise<RoutePaths>): Promise<ClosedOutcome | null> {
  try {
    const outcome = await getDraftOutcome(item.gp, item.inr)
    /* The Initiativantrag route, as on the list (`stationMap.ts`): no
     * Vorlage, and the Antrag's Kundmachung instead — with the chain the
     * row reads its „als Initiativantrag" note from (`entryView.ts`). */
    const path = outcome.rvCitation ? null : ((await routesOf(item.gp)).paths[item.inr] ?? null)
    if (carriesDraft(path)) {
      const bgblNumber = path.motion.bgblNumber
      return {
        ...item,
        rvCitation: null,
        bgblNumber,
        chain: { station: 'bgbl', rvCitation: null, rvDate: null, bgblNumber, filingOpen: false, motionCitation: path.motion.citation, ...(path.route ? { motionRoute: path.route } : {}) },
      }
    }
    /* No Vorlage of its own: another draft's may name it (`NamedInRv`), by
     * the gate the list and the draft page use — no Antrag route, which
     * the index has kept out too. Within the list's brake; past it the row
     * says what it said before. */
    if (!outcome.rvCitation && !path) {
      const named = (await namedInRvWithin(item.gp, NAMED_IN_RV_BUDGET_MS))?.[item.inr]
      if (named) return { ...item, rvCitation: null, bgblNumber: null, namedInRvCitation: named.rv.citation }
    }
    return { ...item, rvCitation: outcome.rvCitation, bgblNumber: outcome.bgblNumber }
  } catch {
    // Per-item tolerance: one failing Gegenstand must not kill the section.
    return null
  }
}

export default defineEventHandler(async (): Promise<DashboardOutcomes> => {
  /* THE SAME PERIOD /api/dashboard RANKED, through the same function — not
   * `getCurrentGp()` on its own. During a Periodenwechsel the ranking speaks
   * about the period before, and resolving the outcomes of the
   * running period instead would leave five rows without chips: every key
   * carries its GP (`${o.gp}-${o.inr}`), so nothing would match and the
   * section would quietly lose the half it exists for. */
  const ranked = await getRankedPeriod(await getCurrentGp())

  /* The ranking's own rows, minus the ones still running: an open
   * Begutachtung has no outcome to resolve, and asking for one would cost an
   * upstream fetch per row to learn what the `active` flag already says. */
  const rankedClosed = rankByStatements(ranked.items).filter((item) => !item.active)

  /* The motion routes once per period of the request, and only where a row
   * has no Vorlage to follow. */
  const routes = new Map<string, Promise<RoutePaths>>()
  const routesOf = (gp: string): Promise<RoutePaths> => {
    if (!routes.has(gp)) routes.set(gp, routePathsWithin(gp, ROUTES_BUDGET_MS))
    return routes.get(gp)!
  }
  const rankedOutcomes = (await Promise.all(rankedClosed.map((item) => resolveOutcome(item, routesOf)))).filter(
    (o): o is ClosedOutcome => o !== null,
  )

  return { rankedOutcomes }
})
