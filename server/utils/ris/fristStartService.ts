/**
 * The budgeted read behind `DraftSummary.fristStart`: the period's RIS map,
 * waited for at most `RIS_JOIN_BUDGET_MS`, then attached by the pure
 * `attachFristStart` (`fristStart.ts`).
 *
 * The same construction as the station map and the EU markers in
 * `/api/drafts`: the answer is complete without it, a failure or a cold map
 * folds into `null` (`withinBudget`), the read runs on and fills the cache
 * for the next request. Without the map the rows carry no `fristStart`, and
 * the pages count that answer's Frist from Einlangen — the weaker reading,
 * never a failed list.
 */
import type { DraftSummary } from '#shared/types'
import { RIS_JOIN_BUDGET_MS, withinBudget } from '../http/budget'
import { attachFristStart, type FristStartMap } from './fristStart'

/** A period's map read under the budget, started before the rows are at hand. */
export interface PendingFristStartMap {
  gp: string
  map: Promise<FristStartMap | null>
}

/**
 * Starts the budgeted read of `gp`'s map NOW, so a caller can run it beside
 * list 81 instead of after it (the map reads list 81 itself; Nitro answers
 * the concurrent identical call from the one in flight).
 */
export function readFristStartMap(gp: string): PendingFristStartMap {
  /* `getRisMapForGp` is Nitro's auto-import from `./begutCorpus`, not an
   * explicit import: that module is Nitro-only, and the route tests load the
   * lists with their globals stubbed (`tests/jointDrafts.test.ts`). Called
   * inside `then`, so even a synchronous throw folds into `null`. */
  return { gp, map: withinBudget(Promise.resolve(gp).then((g) => getRisMapForGp(g)), RIS_JOIN_BUDGET_MS) }
}

/**
 * `rows` with `fristStart` from the maps already started, and from a
 * budgeted read of every other period among the rows — in practice the
 * carried-over rows of the period before, which exist only around a
 * Periodenwechsel, so their map is asked for only when they do. Never throws.
 */
export async function withFristStart<T extends DraftSummary>(rows: readonly T[], started: readonly PendingFristStartMap[] = []): Promise<T[]> {
  const known = new Set(started.map((s) => s.gp))
  const more = [...new Set(rows.map((r) => r.gp))].filter((g) => !known.has(g)).map(readFristStartMap)
  const maps = await Promise.all([...started, ...more].map((s) => s.map))
  return attachFristStart(rows, maps)
}
