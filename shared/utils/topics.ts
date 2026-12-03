/**
 * The topics Parliament assigns a Ministerialentwurf, as the lists count
 * them — the one place the period's menu and the homepage's line count
 * from, so a number beside a topic is the number of rows its link opens.
 *
 * Three states per row (`DraftSummary.topics`): absent is unknown, `[]` is
 * not tagged yet, else the labels. Unknown is counted nowhere: not under a
 * topic, not as „Noch ohne Thema".
 *
 * Pure, relative imports only, so the server's handlers and vitest reach
 * it; imported in `app/` as `#shared/utils/topics`.
 */
import type { TopicOption } from '../types'

/**
 * `?thema=ohne`: the drafts Parliament has not tagged yet („Noch ohne
 * Thema"). A reserved word, not a label: Parliament's topics are policy
 * fields with capitals („Bildung"), and none is „ohne".
 */
export const TOPIC_NONE = 'ohne'

/**
 * The most topics one address may name (`?thema=A&thema=B`, 03.12.2026):
 * 19 are in use in a period, so 25 leaves room and bounds the work. The
 * endpoint answers 400 above it; the page reads the first 25 of a link.
 */
export const MAX_TOPICS = 25

/**
 * Whether a row stands under the chosen topics — the one predicate the
 * endpoint's filter, the list and the homepage call. Several topics mean
 * OR: a row stands if it carries any of them. `TOPIC_NONE` is one possible
 * member and matches a row read and not tagged (`[]`). A row whose topics
 * are unknown matches nothing, „ohne" included: unknown is not untagged.
 * No topic chosen is no filter.
 */
export function topicMatches(topics: readonly string[] | undefined, chosen: readonly string[]): boolean {
  if (!chosen.length) return true
  if (!topics) return false
  return chosen.some((thema) => (thema === TOPIC_NONE ? topics.length === 0 : topics.includes(thema)))
}

/**
 * Two topics in the menu's order: the labels in German order, „ohne" last
 * (`topicCounts`, `topicChipsFor`). One choice, one address — whatever
 * order the reader ticked them in, and whatever the menu holds just now.
 */
export function compareTopics(a: string, b: string): number {
  if (a === TOPIC_NONE || b === TOPIC_NONE) return a === b ? 0 : a === TOPIC_NONE ? 1 : -1
  return a.localeCompare(b, 'de')
}

/**
 * A choice in its one spelling: trimmed, empty values and repeats dropped,
 * in the menu's order (`compareTopics`). Values are never split or joined —
 * a label carries commas („Klima, Umwelt und Energie"), so the address
 * repeats the parameter instead.
 */
export function normalizeTopics(values: readonly string[]): string[] {
  const out: string[] = []
  for (const value of values) {
    const v = value.trim()
    if (v && !out.includes(v)) out.push(v)
  }
  return out.sort(compareTopics)
}

/** Every value of a query parameter, a repeated one included (`route.query`, `getQuery`). */
export function queryValues(value: unknown): string[] {
  const values = Array.isArray(value) ? value : [value]
  return values.filter((v): v is string => typeof v === 'string')
}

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
  const options = [...byLabel].map(([label, count]) => ({ label, count })).sort((a, b) => compareTopics(a.label, b.label))
  return { options, untagged }
}
