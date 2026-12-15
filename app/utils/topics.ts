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
import { countLabelDe, formatNumberDe } from '#shared/utils/format'
import { gapDe } from '#shared/utils/gaps'
import { BUND_DRAFTS_PATH } from '#shared/utils/levelPaths'
import { MAX_LIST_QUERY_CHARS } from '#shared/utils/queryParams'
import { MAX_TOPICS, TOPIC_NONE, normalizeTopics, queryValues, topicCounts } from '#shared/utils/topics'
import type { ChipLink } from './chipLinks'
import { listDe } from './geltendeFassung'

export const TOPIC_DE = {
  /** The control's word: the closed button's lead, the open line's lead, the panel's name. */
  topics: 'Themen',
  /** The closed button with nothing chosen: nothing narrowed, as the Länder's „keine". */
  noneChosen: 'alle',
  /** The chip for `ohne`, last of the menu. */
  none: 'Noch ohne Thema',
  /** The link after the sentence on the untagged drafts in view. */
  untaggedLink: 'Noch ohne Thema ansehen',
  /** Why a topic cannot narrow the Länder's rows, as the Ministerium's reason. */
  laenderReason: 'Länder-Entwürfe haben kein Thema des Parlaments',
  /** The button's reason under „Ohne Entwurf" (`coherentFilters` clears the choice there). */
  ohneReason: 'Gesetze und Vorlagen ohne Entwurf stehen unter keinem Thema',
  /** The button's reason without the Bund — the Ministerium's words. */
  bundOnly: 'Nur für Entwürfe des Bundes',
  /**
   * The map that carries the topics was not at hand: the rows stand
   * unfiltered — the EU note's grammar, the word that carries the gap set
   * apart as there (`GapNote` with the slot).
   */
  unavailable: {
    before: 'welchem Thema das Parlament die Ministerialentwürfe zuordnet; sie stehen ',
    strong: 'ungefiltert',
    after: ' in der Liste.',
  },
} as const

/** A chosen value in words: its label, „Noch ohne Thema" for `ohne`. */
export function topicLabelDe(thema: string): string {
  return thema === TOPIC_NONE ? TOPIC_DE.none : thema
}

/**
 * What the closed button says (03.12.2026), so a closed control never hides
 * a choice: „Themen: alle" with none chosen — nothing narrowed —, the one
 * topic by its name, and a count from two on: two labels of up to 30
 * characters do not fit a phone's line.
 */
export function topicButtonLabelDe(chosen: readonly string[]): string {
  if (!chosen.length) return `${TOPIC_DE.topics}: ${TOPIC_DE.noneChosen}`
  if (chosen.length === 1) return `${TOPIC_DE.topics}: ${topicLabelDe(chosen[0]!)}`
  return `${TOPIC_DE.topics}: ${chosen.length} gewählt`
}

/**
 * The chosen topics an address names (`?thema=A&thema=B`, a single
 * `?thema=A` as before): every value, trimmed, repeats dropped, in the
 * menu's order (`normalizeTopics`). Where the endpoint answers 400 the page
 * reads what it can instead of an error card: a value longer than
 * `MAX_LIST_QUERY_CHARS` is dropped, and past `MAX_TOPICS` the rest.
 */
export function topicsFromQuery(value: unknown): string[] {
  return normalizeTopics(queryValues(value).filter((v) => v.length <= MAX_LIST_QUERY_CHARS)).slice(0, MAX_TOPICS)
}

/**
 * The rows in view Parliament has not tagged yet, under a topic: the
 * sentence after the lead word „Nicht veröffentlicht" (`GapNote` sets the
 * lead, the link to them follows). „Einträge", not „Entwürfe": since
 * 15.12.2026 they may be Vorlagen and Initiativanträge too. Null for none.
 */
export function topicUntaggedDe(n: number): string | null {
  if (n < 1) return null
  return n === 1
    ? 'Für einen Eintrag hat das Parlament noch kein Thema vergeben.'
    : `Für ${formatNumberDe(n)} Einträge hat das Parlament noch kein Thema vergeben.`
}

/**
 * The rows of other kinds a topic leaves out: one sentence for all of
 * them, in the monitor's scope — the topic is Parliament's, and in this
 * list Parliament assigns it to the Ministerialentwürfe, the Vorlagen and
 * the Initiativanträge (15.12.2026), to nothing else in it. What is missing
 * comes first, after its lead word; where the topic stands, after it.
 */
export const TOPIC_SCOPE_DE = gapDe(
  'outOfScope',
  'ein Thema bei Verordnungsentwürfen, Entwürfen der Länder, Staatsverträgen und Gesetzen ohne Entwurf. Der Monitor zeigt es nur bei Ministerialentwürfen, Vorlagen und Initiativanträgen, so wie es das Parlament vergibt.',
)

/**
 * Rows in view whose topics could not be read although the map was at
 * hand — a record that did not come, a carried-over row whose period's map
 * missed its budget, a Vorlage's or Antrag's cell that came without them.
 * Under a topic they match nothing and are counted here, never dropped in
 * silence. Null for none.
 */
export function topicUnknownDe(n: number): string | null {
  if (n < 1) return null
  return gapDe(
    'unavailable',
    n === 1
      ? 'das Thema eines Eintrags; er steht deshalb nicht in der Liste.'
      : `das Thema von ${formatNumberDe(n)} Einträgen; sie stehen deshalb nicht in der Liste.`,
  )
}

/**
 * The menu „Themen" of the Bund's list (15.12.2026): the Ministerialentwürfe's
 * topics as the server counted them, then the labels the other rows carry
 * beyond them (`count` 0: the menu draws no numbers), and „Noch ohne Thema"
 * while any row is untagged. A row whose topics are unknown adds neither.
 */
export function topicMenuOf(
  options: readonly TopicOption[],
  untagged: number,
  others: readonly { topics?: readonly string[] }[],
): { options: TopicOption[]; untagged: number } {
  const labels = new Set(options.map((o) => o.label))
  const extra = [...new Set(others.flatMap((o) => o.topics ?? []))].filter((l) => !labels.has(l)).map((label) => ({ label, count: 0 }))
  return { options: [...options, ...extra], untagged: untagged + others.filter((o) => o.topics?.length === 0).length }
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

/**
 * Whether the view holds rows a topic leaves out — the RIS half's, a chosen
 * Land's, the treaties or the laws without a draft — so the scope sentence
 * stands (`TOPIC_SCOPE_DE`). Decided by what the view asks for, not by
 * the rows that arrived: the sentence must not come and go while a late
 * half loads. The open Vorlagen and the Initiativanträge carry topics since
 * 15.12.2026 and no longer call for it.
 */
export function topicScopeApplies(v: { topic: boolean; ris: boolean; laender: boolean; treaties: boolean; withoutDraft: boolean }): boolean {
  return v.topic && (v.ris || v.laender || v.treaties || v.withoutDraft)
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

/** The tail of every gap sentence beside the chips on `/bund`: what it lacks is not counted. */
const MISSING_FROM_COUNTS_DE = 'fehlen in den Zahlen'

/** The rows whose topics were not read: they stand under no chip, so the numbers may be too low. Null for none. */
export function openTopicsUnknownDe(n: number): string | null {
  if (n < 1) return null
  return gapDe(
    'unavailable',
    n === 1
      ? 'das Thema eines Eintrags; er fehlt in den Zahlen.'
      : `das Thema von ${formatNumberDe(n)} Einträgen; sie ${MISSING_FROM_COUNTS_DE}.`,
  )
}

/** Sources of the chips that failed, by their names in `TOPIC_PART_DE` (`levelPages`). Null for none. */
export function openTopicsSourcesMissingDe(parts: readonly string[]): string | null {
  return parts.length ? gapDe('unavailable', `${listDe(parts)}; sie ${MISSING_FROM_COUNTS_DE}.`) : null
}

/** The Ministerialentwürfe's topics were not at hand: those rows stand under no chip. */
export const OPEN_TOPICS_ME_MISSING_DE = gapDe('unavailable', `die Themen der Ministerialentwürfe; sie ${MISSING_FROM_COUNTS_DE}.`)

/** Vorlagen whose record could not be read just now (`DashboardSecondRound.unread`): whether they are open is unknown. Null for none. */
export function openTopicsVorlagenUnreadDe(n: number): string | null {
  if (n < 1) return null
  // The tab preview's words for them (`parlamentTabPreview`), and what that costs the numbers.
  return gapDe('unavailable', `ob eine Stellungnahme möglich ist, bei ${countLabelDe(n, 'Vorlage', 'Vorlagen')}; ${n === 1 ? 'sie fehlt in den Zahlen' : `sie ${MISSING_FROM_COUNTS_DE}`}.`)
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
