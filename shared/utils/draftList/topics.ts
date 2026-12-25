/**
 * The words of the choice „Themen" on the corpus lists and what an address
 * asks of it: the part of `app/utils/topics.ts` the server needs to read
 * a list as the page does. The chips and links stay there.
 *
 * What a row's topics are and how they are counted and matched is
 * `shared/utils/topics.ts`.
 */
import type { TopicOption } from '../../types'
import { formatNumberDe } from '../format'
import { gapDe } from '../gaps'
import { MAX_LIST_QUERY_CHARS } from '../queryParams'
import { MAX_TOPICS, normalizeTopics, queryValues } from '../topics'
import { CHOICE_NONE_DE } from './choiceChips'

export const TOPIC_DE = {
  /** The control's word: the closed button's lead, the open line's lead, the panel's name. */
  topics: 'Themen',
  /** The closed button with nothing chosen: nothing narrowed, as the Länder's „keine". */
  noneChosen: CHOICE_NONE_DE,
  /** The chip for `ohne`, last of the menu. */
  none: 'Noch ohne Thema',
  /** The link after the sentence on the untagged drafts in view. */
  untaggedLink: 'Noch ohne Thema ansehen',
  /** Why a topic cannot narrow the Länder's rows, as the Ministerium's reason. */
  laenderReason: 'Länder-Entwürfe haben kein Thema des Parlaments',
  /** The button's reason without the Bund — the Ministerium's words. */
  bundOnly: 'Nur für Entwürfe des Bundes',
  /**
   * The map that carries the topics was not at hand: the rows stand
   * under every topic — the EU note's grammar, the word that carries the gap set
   * apart as there (`GapNote` with the slot).
   */
  unavailable: {
    before: 'welchem Thema das Parlament die Ministerialentwürfe zuordnet. Die Ministerialentwürfe sind deshalb ',
    strong: 'nicht',
    after: ' nach Thema gefiltert.',
  },
} as const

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
  'ein Thema bei Verordnungsentwürfen, Entwürfen der Länder, Staatsverträgen und Gesetzen ohne Entwurf, die nicht aus einem Initiativantrag hervorgingen. Der Monitor zeigt ein Thema nur bei Ministerialentwürfen, Vorlagen und Initiativanträgen, so wie es das Parlament vergibt.',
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
      ? 'das Thema eines Eintrags, der deshalb nicht in der Liste steht.'
      : `das Thema von ${formatNumberDe(n)} Einträgen, die deshalb nicht in der Liste stehen.`,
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
