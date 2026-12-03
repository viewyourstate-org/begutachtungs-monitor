/**
 * The budgeted read behind `DraftSummary.topics`: the period's topics from
 * the station map's build (`getTopicsForGp`), waited for at most the
 * caller's budget, then attached by the pure `attachTopics` (`topics.ts`).
 *
 * The construction of `ris/fristStartService.ts`: the answer is complete
 * without the topics, a failure or a cold map folds into `null`
 * (`withinBudget`), the build runs on and fills the cache for the next
 * request. Without the map the rows carry no `topics` — unknown, never
 * „noch ohne Thema" — and `/api/drafts` says so (`topicsAvailable`).
 */
import type { DraftSummary } from '#shared/types'
import { withinBudget } from '../http/budget'
import { attachTopics, type TopicsMap } from './topics'

/** A period's topics read under the budget, started before the rows are at hand. */
export interface PendingTopicsMap {
  gp: string
  map: Promise<TopicsMap | null>
}

/**
 * Starts the budgeted read of `gp`'s topics NOW, so a caller can run it
 * beside list 81. The topics come from the station map's one build: a
 * caller that reads the chains too joins the same build.
 */
export function readTopicsMap(gp: string, budgetMs: number): PendingTopicsMap {
  /* `getTopicsForGp` is Nitro's auto-import from `./stationMap`, as
   * `fristStartService.ts` reads its map: that module builds a cached
   * function at load. Called inside `then`, so even a synchronous throw
   * folds into `null`. */
  return {
    gp,
    map: withinBudget(Promise.resolve(gp).then(async (g) => ({ gp: g, topics: await getTopicsForGp(g) })), budgetMs),
  }
}

/**
 * `rows` with `topics` from the maps already started, and from a budgeted
 * read of every other period among the rows — in practice the carried-over
 * rows of the period before, around a Periodenwechsel only, so that
 * period's map is asked for only when they exist. Each row from its own
 * period's map (`attachTopics`). Never throws.
 */
export async function withTopics<T extends DraftSummary>(rows: readonly T[], started: readonly PendingTopicsMap[], budgetMs: number): Promise<T[]> {
  const known = new Set(started.map((s) => s.gp))
  const more = [...new Set(rows.map((r) => r.gp))].filter((g) => !known.has(g)).map((g) => readTopicsMap(g, budgetMs))
  const maps = await Promise.all([...started, ...more].map((s) => s.map))
  return attachTopics(rows, maps)
}
