/**
 * The choice „Land" at the head of the Länder's lists (10.12.2026), on
 * `/laender/alle` and on every Land's list: „Alle Länder" and the nine Länder as links,
 * each with how many of its drafts are in Begutachtung now. One list, the
 * Land a choice at its head, as „Ministerium" is on the Bund's; the pages
 * per Land stay because each Land has its own Landtag periods, and an
 * address per Land can be handed to someone in that Land.
 *
 * WHAT COUNTS is the homepage's definition, not a second one: the numbers
 * come from `/api/laender` without parameters, the running Begutachtungen
 * the homepage's Länder box reads (`readLaender`: each Land's current
 * drafts whose Frist has not passed, or which the Land lists as running
 * where it gives no Frist). So a Land's number is the number of its drafts
 * the homepage shows as running, and „Alle Länder" is their sum, the homepage's
 * total of the nine. Until 10.12.2026 the overview of the nine (a table
 * with a row per Land) asked `/api/laender?status=open`, the Länder's list
 * under „Stellungnahme möglich", read for the period's window: the same 25
 * rows when measured that day, in 4.1 s against 0.03 s. The two can differ
 * where a draft runs outside the period's window or without a known Frist
 * (`fristUnknown`), which the list leaves out of „Stellungnahme möglich".
 *
 * A Land that was not read is never a zero (CLAUDE.md, „Say what cannot be
 * shown"): its link carries no number, its name for a screen reader says
 * its source's state with the lead word, and a gap sentence under the
 * choice names it with the way to the Land's own list where the answer
 * gives one. So does a Land whose drafts are not read (24.12.2026,
 * `LAND_DRAFTS_CLOSED`), with its reason. While the request is on its way, or where it failed as a
 * whole, no link carries a number: without an answer no Land's state is
 * known, and the line under the choice says once what happened. A running
 * entry a Land's list names without the Landtag's number is not in the
 * Land's count either: a sentence under the choice says so
 * (`landChoiceNotes`, 23.12.2026), and where the count is 0 the link's
 * spoken name does not say that none is open.
 *
 * Pure module: `tests/landChoice.test.ts`.
 */
import type { LocationQueryRaw } from 'vue-router'
import type { LaenderResponse, LandCode, LandSourceState } from '#shared/types'
import { landLookUpParts, type ListGap, listGapOf, mergeListGaps, type UnreadLandState, unreadLaenderGaps } from '#shared/utils/draftList/notes'
import { countLabelDe } from '#shared/utils/format'
import { gapLabelDe } from '#shared/utils/gaps'
import { LAND_CODES, LAND_LAW_DRAFTS_CLOSED, LAND_NAME, unansweredLandState } from '#shared/utils/laender'
import { withoutNumberChoiceDe, withoutNumberCounts } from '#shared/utils/landWithoutNumber'
import { LAENDER_DRAFTS_PATH, landListPath } from '#shared/utils/levelPaths'
import type { ChipLink } from './chipLinks'
import type { HalfState } from './draftFilters'
import { blockStateLine } from './lateBlocks'

/** What the drafts the numbers count are called, in the gap sentences and the names a screen reader hears. */
const COUNTED_DE = 'Entwürfe in Begutachtung'

/**
 * How long the browser waits for the running Begutachtungen of all nine
 * (`/api/laender`), wherever the choice is drawn: the list's budget for
 * the Länder (`useDraftHalves`), since Salzburg's register needs thirteen
 * seconds cold.
 */
export const LAND_CHOICE_BUDGET_MS = 30000

export const LAND_CHOICE_DE = {
  /** The choice's name for a screen reader: the axis its links are values of. */
  label: 'Land',
  /** The link to every Land's drafts, first in the row. */
  all: 'Alle Länder',
  /** The line under the choice once the numbers stand. */
  counts: 'Die Zahlen nennen die Entwürfe, die gerade in Begutachtung sind.',
  /** How the coverage note opens under that line: it is about the numbers, not about the list below. */
  incompleteLead: 'Nicht vollständig gezählt: ',
  /** What a screen reader hears after a Land's name where its source answered with none. */
  none: 'derzeit kein Entwurf in Begutachtung',
  /** What of an unread Land is missing: „die Entwürfe in Begutachtung im Land Salzburg". */
  gapLead: {
    one: (land: LandCode) => `die ${COUNTED_DE} im Land ${LAND_NAME[land]}`,
    many: `die ${COUNTED_DE} in den Ländern `,
  },
  loading: blockStateLine(`Die ${COUNTED_DE}`, 'plural', 'loading')!,
} as const

/** „3 Entwürfe in Begutachtung", „1 Entwurf in Begutachtung". */
export function openDraftsDe(n: number): string {
  return countLabelDe(n, 'Entwurf in Begutachtung', COUNTED_DE)
}

/**
 * What the choice reads of `/api/laender` (11.12.2026): each Land's source
 * and how many of its drafts are running, nothing of the drafts
 * themselves. What `LandChoice` keeps of the answer (`useLateFetch`'s
 * `transform`), so a Land's list does not carry every Land's rows in its
 * payload for ten numbers. Of the entries a list names without a number
 * it keeps the count alone (`withoutNumberCounts`).
 */
export interface LandChoiceAnswer {
  /** The running drafts per Land; a Land with none is absent. */
  open: Partial<Record<LandCode, number>>
  /** Whether each Land read, without the entries themselves. */
  sources: Omit<LandSourceState, 'withoutNumber' | 'unreadEntries'>[]
  /** Per Land that read, its running entries without a number; a Land with none is absent. */
  withoutNumber: { land: LandCode; n: number }[]
}

export function landChoiceAnswerOf(r: Pick<LaenderResponse, 'items' | 'sources'>): LandChoiceAnswer {
  const open: Partial<Record<LandCode, number>> = {}
  for (const d of r.items) open[d.land] = (open[d.land] ?? 0) + 1
  return { open, sources: r.sources.map(({ withoutNumber: _, unreadEntries: _u, ...s }) => s), withoutNumber: withoutNumberCounts(r.sources) }
}

export type LandOpenStatus =
  /** The request is on its way, or failed as a whole: nothing is said of the Land. */
  | { kind: 'pending' }
  | { kind: 'open'; n: number; text: string }
  | { kind: 'none'; text: string }
  /** The Land's source was not read: its lead word, and its own list where the answer names it. */
  | { kind: 'gap'; gap: UnreadLandState; listUrl: string | null }

export interface LandOpenRow {
  land: LandCode
  status: LandOpenStatus
}

/**
 * What is open in each of the nine Länder, in `LAND_CODES` order, for the
 * request's state and its answer. `state` is `halfState` of the fetch:
 * `ready` with an answer, `loading` while it is on its way, `failed` where
 * it failed as a whole.
 */
export function landOpenRows(
  state: HalfState,
  answer: LandChoiceAnswer | null | undefined,
): LandOpenRow[] {
  return LAND_CODES.map((land) => ({
    land,
    status: state === 'ready' && answer ? statusOf(land, answer) : { kind: 'pending' },
  }))
}

function statusOf(land: LandCode, answer: LandChoiceAnswer): LandOpenStatus {
  const source = answer.sources.find((s) => s.land === land)
  /* A Land the answer does not name was not read: the same as a source that failed, or one never asked. */
  if (!source) return { kind: 'gap', gap: unansweredLandState(land), listUrl: null }
  if (source.state !== 'ok') return { kind: 'gap', gap: source.state, listUrl: source.listUrl || null }
  const n = answer.open[land] ?? 0
  /* A running entry without a number is open, though not counted: 0, never „none open". */
  const uncounted = answer.withoutNumber.some((w) => w.land === land)
  return n > 0 || uncounted ? { kind: 'open', n, text: openDraftsDe(n) } : { kind: 'none', text: LAND_CHOICE_DE.none }
}

/** One link of the choice: „Alle Länder" (`alle`) or a Land. */
export interface LandChoiceLink extends ChipLink {
  key: LandCode | 'alle'
}

/**
 * The ten links: „Alle Länder" (`/laender/alle`) and the nine Länder in `LAND_CODES`
 * order, each to its own list. `current` is the page's Land, null on
 * `/laender/alle`; on the Länder's own page (`overview`) none of the ten is
 * the page, so none is marked. `query` is what every link carries: the list's filters
 * without its span (`SPAN_CLEARED`), so a reader who narrowed the list
 * keeps that when choosing another Land.
 *
 * „Alle Länder" counts the Länder whose source answered, as the homepage's total
 * does; a Land not read is named under the choice. Where no Land answered,
 * „Alle Länder" carries no number either.
 */
export function landChoiceLinks(rows: readonly LandOpenRow[], current: LandCode | null, query: LocationQueryRaw, overview = false): LandChoiceLink[] {
  const counted = rows.flatMap((r) => (r.status.kind === 'open' ? [r.status.n] : r.status.kind === 'none' ? [0] : []))
  const total = counted.length ? counted.reduce((a, b) => a + b, 0) : null
  const all: LandChoiceLink = {
    key: 'alle',
    name: LAND_CHOICE_DE.all,
    to: { path: LAENDER_DRAFTS_PATH, query },
    current: !overview && current === null,
    count: total,
    spoken: total === null ? null : rows.some((r) => r.status.kind === 'open') ? openDraftsDe(total) : LAND_CHOICE_DE.none,
  }
  return [all, ...rows.map((row): LandChoiceLink => ({
    key: row.land,
    name: LAND_NAME[row.land],
    to: { path: landListPath(row.land), query },
    current: !overview && row.land === current,
    count: row.status.kind === 'open' ? row.status.n : row.status.kind === 'none' ? 0 : null,
    spoken: spokenOf(row.status),
  }))]
}

function spokenOf(status: LandOpenStatus): string | null {
  switch (status.kind) {
    case 'open':
    case 'none':
      return status.text
    case 'gap':
      return gapLabelDe(COUNTED_DE, status.gap)
    case 'pending':
      return null
  }
}

/** The Länder that were not read, for the gap sentences under the choice. */
export function unreadLaender(rows: readonly LandOpenRow[]): { land: LandCode; gap: UnreadLandState; listUrl: string | null }[] {
  return rows.flatMap((r) => (r.status.kind === 'gap' ? [{ land: r.land, gap: r.status.gap, listUrl: r.status.listUrl }] : []))
}

/**
 * The Länder whose missing drafts the list below the choice names
 * (`listNotesOf`): each of its Länder, but under „Verordnungen" not one
 * whose Gesetzesentwürfe alone are not read. There none is missing from the
 * list, and the choice, whose numbers count both kinds, says it itself
 * (26.12.2026).
 */
export function landsNamedBelow(current: LandCode | null, carried: LocationQueryRaw): readonly LandCode[] {
  const lands = current ? [current] : LAND_CODES
  return carried.norm === 'verordnung' ? lands.filter((land) => !LAND_LAW_DRAFTS_CLOSED.includes(land)) : lands
}

/**
 * The sentences under the choice, once its answer is there: the Länder
 * that were not read (`unreadLaender`), then each Land whose list names
 * running entries without the Landtag's number, which its count leaves
 * out. Each with the way to the Land's own list where the answer gives
 * one, and each lead word once (`mergeListGaps`, 25.12.2026).
 * `named`: the Länder whose missing drafts the list below names for good,
 * in the same words (`landsNamedBelow`); not twice on one page.
 */
export function landChoiceNotes(rows: readonly LandOpenRow[], answer: LandChoiceAnswer | null | undefined, named: readonly LandCode[] = []): ListGap[] {
  const read = new Set(rows.flatMap((r) => (r.status.kind === 'open' || r.status.kind === 'none' ? [r.land] : [])))
  const unread = unreadLaender(rows)
    .filter((s) => s.gap !== 'outOfScope' || !named.includes(s.land))
    .map((s) => ({ land: s.land, state: s.gap, listUrl: s.listUrl }))
  return mergeListGaps([
    ...unreadLaenderGaps(unread, LAND_CHOICE_DE.gapLead),
    ...(answer?.withoutNumber ?? []).filter((w) => read.has(w.land)).map((w) =>
      listGapOf(`land-${w.land}-ohne-nummer`, 'outOfScope', landLookUpParts(withoutNumberChoiceDe(w.land, w.n), answer?.sources.find((s) => s.land === w.land)?.listUrl))),
  ])
}
