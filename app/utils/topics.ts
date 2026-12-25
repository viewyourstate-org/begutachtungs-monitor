/**
 * The topics Parliament assigns a Ministerialentwurf, as the pages say them
 * (03.12.2026): the tick boxes „Themen" on `/entwuerfe` and in the
 * homepage's open list (`TopicChips`, 03.12.2026), the list's notes under a
 * choice, and the line on a draft's page. The German copy of all of them
 * stands here, so a second language replaces this module and no template;
 * the homepage's own sentences stay with the page's (`HOME_DE`).
 *
 * What a row's topics are and how they are counted and matched is
 * `shared/utils/topics.ts`; this module only words and links them.
 *
 * Pure: no Nuxt auto-imports, so vitest reads it as it is.
 */
import type { TopicOption } from '#shared/types'
import { choiceButtonLabelDe } from '#shared/utils/draftList/choiceChips'
import { listDe } from '#shared/utils/draftList/listDe'
import { TOPIC_DE } from '#shared/utils/draftList/topics'
import { countLabelDe, formatNumberDe } from '#shared/utils/format'
import { gapDe } from '#shared/utils/gaps'
import { BUND_DRAFTS_PATH } from '#shared/utils/levelPaths'
import { normalizeTopics, TOPIC_NONE, topicCounts } from '#shared/utils/topics'
import type { ChipLink } from './chipLinks'

// Moved to `shared/utils/draftList/` so the server reads a list as the page
// does; re-exported here so the importers stay as they are.
export { TOPIC_DE, topicsFromQuery, topicUntaggedDe, TOPIC_SCOPE_DE, topicUnknownDe, topicMenuOf, topicScopeApplies } from '#shared/utils/draftList/topics'

/** A chosen value in words: its label, „Noch ohne Thema" for `ohne`. */
export function topicLabelDe(thema: string): string {
  return thema === TOPIC_NONE ? TOPIC_DE.none : thema
}

/**
 * What the closed button says (03.12.2026), so a closed control never hides
 * a choice: „Themen: alle", „Themen: Bildung", „Themen: 2 gewählt" — the
 * grammar the route's button shares (`choiceButtonLabelDe`).
 */
export function topicButtonLabelDe(chosen: readonly string[]): string {
  return choiceButtonLabelDe(TOPIC_DE.topics, chosen.map(topicLabelDe))
}

/** One tick box of `TopicChips`: the value it writes, its words, and its count where the view gives one. */
export interface TopicChip {
  value: string
  label: string
  count?: number
}

/**
 * The tick boxes (03.12.2026): the topics, then „Noch ohne Thema" while a
 * draft is untagged. A chosen value the menu lacks — a link from another
 * period, a bookmark weeks later, the menu not there yet — is drawn too, a
 * choice is never hidden; with `counts` it stands at 0. In the menu's order
 * (`compareTopics`), so a chosen chip does not jump. No „Alle Themen": none
 * ticked is no narrowing, and all ticked is not the same (it drops the rows
 * without a topic).
 */
export function topicChipsFor(options: readonly TopicOption[], untagged: number, chosen: readonly string[], counts = false): TopicChip[] {
  const chip = (value: string, count: number): TopicChip => ({ value, label: topicLabelDe(value), ...(counts ? { count } : {}) })
  const out = options.map((o) => chip(o.label, o.count))
  if (untagged > 0) out.push(chip(TOPIC_NONE, untagged))
  for (const value of chosen) if (!out.some((c) => c.value === value)) out.push(chip(value, 0))
  const order = normalizeTopics(out.map((c) => c.value))
  return order.map((value) => out.find((c) => c.value === value)!)
}

/** „Thema: " / „Themen: " — the line on a draft's page (without „laut Parlament" since 03.12.2026). */
export function topicLeadDe(n: number): string {
  return n === 1 ? 'Thema: ' : 'Themen: '
}

/** A topic as a link into the list (`thema`), with the parameter written as the list writes it. */
export function topicQuery(thema: string): string {
  return `thema=${encodeURIComponent(thema)}`
}

/**
 * A topic on a draft's page, linked into the period's list under that
 * topic — `ministryLinkFor`'s shape: the target and an accessible name
 * that contains the visible one (WCAG 2.5.3).
 */
export function topicLinkFor(label: string, gp: string): { label: string; to: string; title: string } {
  return {
    label,
    to: `${BUND_DRAFTS_PATH}?${topicQuery(label)}&gp=${gp}`,
    title: `Alle Entwürfe zum Thema ${label} anzeigen`,
  }
}

/* ------------------------------------------------------------------ */
/* The topics on `/bund`                                               */
/* ------------------------------------------------------------------ */

/**
 * One row of „Stellungnahme möglich" as `/bund` keeps it for its topics
 * (15.12.2026): a key that is the same wherever the row stands (a
 * Ministerialentwurf open at two stations is one row), and its topics in
 * the three states (absent unknown, `[]` not tagged yet).
 */
export interface TopicRow {
  key: string
  topics?: readonly string[]
}

/** The counts of the rows `/bund`'s topics stand for. */
export interface OpenTopics {
  /** Per topic, in the menu's order (`topicCounts`). */
  options: TopicOption[]
  /** Read and not tagged yet. */
  untagged: number
  /** Topics not read; counted under no chip. */
  unknown: number
}

/** The counts over `rows`, each key once (`topicCounts`). */
export function openTopicsOf(rows: readonly TopicRow[]): OpenTopics {
  const byKey = new Map<string, TopicRow>()
  for (const row of rows) if (!byKey.has(row.key)) byKey.set(row.key, row)
  const unique = [...byKey.values()]
  const { options, untagged } = topicCounts(unique)
  return { options, untagged, unknown: unique.filter((r) => r.topics === undefined).length }
}

/** What a chip's number counts, in words. */
function openRowsDe(n: number): string {
  return countLabelDe(n, 'Eintrag mit „Stellungnahme möglich“', 'Einträge mit „Stellungnahme möglich“')
}

export const BUND_TOPICS_DE = {
  /** The toggle that opens the chips (15.12.2026): what opening does, as „Alle N Gesetze anzeigen" — not a filter's state, nothing is filtered here. */
  button: 'Themen anzeigen',
  /** The panel opened before every source answered. */
  loading: 'Die Themen werden noch geladen …',
  /** The chips' name for a screen reader. */
  label: TOPIC_DE.topics,
  /** The line under the chips: what the numbers count, and what they cannot. */
  counts: 'Die Zahlen nennen Ministerialentwürfe, Vorlagen und Initiativanträge, zu denen gerade eine Stellungnahme möglich ist, je Thema, das ihnen das Parlament gegeben hat; ein Eintrag kann mehrere tragen. Verordnungsentwürfe stehen unter keinem Thema.',
} as const

/** What a gap beside the chips on `/bund` means for the numbers, as a clause at the thing itself (`mergeGaps.ts`): „die Vorlagen, die deshalb in den Zahlen fehlen". */
const NOT_COUNTED_DE = { one: 'deshalb in den Zahlen fehlt', many: 'deshalb in den Zahlen fehlen' } as const

/** The rows whose topics were not read: they stand under no chip, so the numbers may be too low. Null for none. */
export function openTopicsUnknownDe(n: number): string | null {
  if (n < 1) return null
  return gapDe(
    'unavailable',
    n === 1
      ? `das Thema eines Eintrags, der ${NOT_COUNTED_DE.one}.`
      : `das Thema von ${formatNumberDe(n)} Einträgen, die ${NOT_COUNTED_DE.many}.`,
  )
}

/** Sources of the chips that failed, by their names in `TOPIC_PART_DE` (`levelPages`). Null for none. */
export function openTopicsSourcesMissingDe(parts: readonly string[]): string | null {
  return parts.length ? gapDe('unavailable', `${listDe(parts)}, die ${NOT_COUNTED_DE.many}.`) : null
}

/** The Ministerialentwürfe's topics were not at hand: those rows stand under no chip. */
export const OPEN_TOPICS_ME_MISSING_DE = gapDe('unavailable', `die Themen der Ministerialentwürfe, die ${NOT_COUNTED_DE.many}.`)

/** Vorlagen whose record could not be read just now (`DashboardSecondRound.unread`): whether they are open is unknown. Null for none. */
export function openTopicsVorlagenUnreadDe(n: number): string | null {
  if (n < 1) return null
  // The tab preview's words for them (`parlamentTabPreview`), and what that costs the numbers.
  return gapDe('unavailable', `ob eine Stellungnahme möglich ist, bei ${countLabelDe(n, 'Vorlage', 'Vorlagen')}, die ${n === 1 ? NOT_COUNTED_DE.one : NOT_COUNTED_DE.many}.`)
}

/**
 * The topics of everything open for a Stellungnahme on `/bund` as links
 * (15.12.2026): each topic with its count, „Noch ohne Thema" last while a
 * row is untagged, each leading to the Bund's list under „Stellungnahme
 * möglich" (`status=open`, the tab „Alle", as the block's heading links)
 * with that topic, so a chip's number is the number of rows its link
 * opens. No period: the list without one gathers the drafts carried over
 * from the period before, as `/api/dashboard` does. None current: the page
 * is none of them.
 */
export function bundTopicLinks(t: OpenTopics): ChipLink[] {
  const chips = topicChipsFor(t.options, t.untagged, [], true)
  return chips.map((c) => ({
    key: c.value,
    name: c.label,
    to: { path: BUND_DRAFTS_PATH, query: { status: 'open', thema: c.value } },
    current: false,
    count: c.count ?? null,
    spoken: c.count === undefined ? null : openRowsDe(c.count),
  }))
}
