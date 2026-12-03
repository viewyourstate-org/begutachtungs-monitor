/**
 * The topics Parliament assigns a Ministerialentwurf („Thema" on its page:
 * „Soziales", „Klima, Umwelt und Energie"), read from the draft's detail
 * record — and attached to list rows.
 *
 * PURE MODULE, relative imports only (`ris/fristStart.ts`): the reading is a
 * rule about what a record says, and vitest runs it as it is. The topics
 * travel with the station map (`stationMap.ts`), which holds every draft's
 * record already, so carrying them costs no request.
 *
 * THREE STATES, everywhere a row carries them (`DraftSummary.topics`):
 *
 *  - ABSENT — unknown: the record was not read, or the map not at hand.
 *  - `[]` — read, and Parliament has assigned none yet. Measured 03.12.2026:
 *    a draft arrives without a `topics` key, and the key comes days later
 *    (169/ME XXVIII, Einlangen 02.12., untagged on 03.12.; 134/ME, Einlangen
 *    15.09., untagged on 17.09.). So a missing key is „not tagged yet", not
 *    „unread".
 *  - `['Bildung', …]` — the labels, in Parliament's order.
 *
 * Unknown is never shown or counted as untagged: a key in a shape this
 * reader does not know is unknown too, never „no topic".
 */
import type { DraftSummary } from '../../../shared/types'

/** One bubble of the record's `topics.data.bubbles`. */
function labelOf(bubble: unknown): string | null | undefined {
  if (!bubble || typeof bubble !== 'object') return undefined
  const label = (bubble as { label?: unknown }).label
  if (typeof label !== 'string') return undefined
  return label.trim() || null
}

/**
 * The labels of a detail record's `content.topics` — `{ rendertype:
 * 'bubbles', data: { bubbles: [{ label, link }] } }`, the shape `headwords`
 * and `eurovoc` share (`docs/api-exploration.md`).
 *
 * Trimmed, empty labels dropped, order kept, no repeats. No `topics` key:
 * `[]` (not tagged yet). `content` null or undefined, or a `topics` key in
 * any other shape — `null` included, a bubble without a string label
 * included: `undefined` (unknown).
 */
export function topicsOf(content: unknown): string[] | undefined {
  if (!content || typeof content !== 'object') return undefined
  if (!('topics' in content)) return []
  const topics = (content as { topics?: unknown }).topics
  if (!topics || typeof topics !== 'object') return undefined
  const { rendertype, data } = topics as { rendertype?: unknown; data?: unknown }
  if (rendertype !== 'bubbles' || !data || typeof data !== 'object') return undefined
  const bubbles = (data as { bubbles?: unknown }).bubbles
  if (!Array.isArray(bubbles)) return undefined
  const out: string[] = []
  for (const bubble of bubbles) {
    const label = labelOf(bubble)
    if (label === undefined) return undefined
    if (label && !out.includes(label)) out.push(label)
  }
  return out
}

/** One period's topics as the station map's build holds them: `inr` → labels. */
export interface TopicsMap {
  gp: string
  topics: Readonly<Record<number, readonly string[]>>
}

/**
 * `rows` with `topics` set wherever a map of the row's OWN period holds the
 * draft — `inr` restarts at 1 in every period, so a carried-over row of the
 * period before would otherwise get another draft's topics
 * (`attachFristStart`'s rule). A row the map does not hold, or whose
 * period's map is `null`, comes back unchanged: no `topics` key, unknown.
 */
export function attachTopics<T extends DraftSummary>(rows: readonly T[], maps: readonly (TopicsMap | null)[]): T[] {
  const byGp = new Map<string, TopicsMap['topics']>()
  for (const map of maps) if (map) byGp.set(map.gp, map.topics)
  if (!byGp.size) return [...rows]
  return rows.map((row) => {
    const topics = byGp.get(row.gp)?.[row.inr]
    return topics ? { ...row, topics: [...topics] } : row
  })
}
