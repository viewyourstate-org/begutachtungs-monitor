/**
 * The topics Parliament assigns a Ministerialentwurf, as the lists count
 * them — the one place the period's menu and the homepage's line count
 * from, so a number beside a topic is the number of rows its link opens.
 *
 * Three states per row (`DraftSummary.topics`): absent is unknown, `[]` is
 * not tagged yet, else the labels. Unknown is counted nowhere: not under a
 * topic, not as „noch ohne Thema".
 *
 * Pure, relative imports only, so the server's handlers and vitest reach
 * it; imported in `app/` as `#shared/utils/topics`.
 */
import type { TopicOption } from '../types'

/** The counts of a set of rows: per topic, sorted by label, and the untagged ones. */
export interface TopicCounts {
  options: TopicOption[]
  /** Rows read and not tagged yet (`topics: []`). */
  untagged: number
}

/**
 * How many rows carry each topic, and how many carry none yet. A row with
 * two topics counts under both. Sorted by label in German order, so
 * „Ökologie" stands among the O and not after „Z".
 */
export function topicCounts(rows: readonly { topics?: readonly string[] }[]): TopicCounts {
  const byLabel = new Map<string, number>()
  let untagged = 0
  for (const row of rows) {
    if (!row.topics) continue
    if (!row.topics.length) untagged++
    for (const label of new Set(row.topics)) byLabel.set(label, (byLabel.get(label) ?? 0) + 1)
  }
  const options = [...byLabel].map(([label, count]) => ({ label, count })).sort((a, b) => a.label.localeCompare(b.label, 'de'))
  return { options, untagged }
}
