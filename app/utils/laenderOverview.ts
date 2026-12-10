/**
 * The overview of the nine Länder at the top of `/laender` (10.12.2026):
 * one row per Land, its name the way to its list, and at the row's right
 * end what is open there now.
 *
 * WHAT COUNTS AS OPEN is the list's own definition, not a second one: the
 * rows come from `/api/laender?status=open`, the request the Länder's list
 * makes under „Stellungnahme möglich" (`useDraftHalves`), and the server
 * keeps exactly the drafts whose Frist runs and is known
 * (`readLaenderInWindow`: `!fristUnknown && active`). So N here is the
 * number of rows that Land has in `/laender` under „Stellungnahme möglich".
 *
 * A Land that was not read is never a zero (CLAUDE.md, „Say what cannot be
 * shown"): its row says its source's state with the list's lead word, and
 * points to the Land's own list where the answer names it. While the
 * request is on its way, or where it failed as a whole, no row says
 * anything about its Land: without an answer no Land's state is known, and
 * the sheet says once what happened (`LaenderFailedNote`).
 *
 * Pure module: `tests/laenderOverview.test.ts`.
 */
import type { LaenderResponse, LandCode } from '#shared/types'
import { countLabelDe } from '#shared/utils/format'
import { LAND_CODES, LAND_NAME } from '#shared/utils/laender'
import { landListPath } from '#shared/utils/levelPaths'
import type { HalfState } from './draftFilters'
import { blockStateLine } from './lateBlocks'

export const LAENDER_OVERVIEW_DE = {
  /** The list's name for a screen reader: the sheet has no heading of its own, the page's H1 is it. */
  label: 'Die neun Länder',
  none: 'derzeit kein Entwurf in Begutachtung',
  /** What an unread Land's gap sentence is about, after its lead word. */
  gapObject: 'die Entwürfe in Begutachtung',
  lookUp: 'beim Land nachsehen',
  loading: blockStateLine('Die Entwürfe in Begutachtung', 'plural', 'loading')!,
} as const

/** „3 Entwürfe in Begutachtung", „1 Entwurf in Begutachtung". */
export function openDraftsDe(n: number): string {
  return countLabelDe(n, 'Entwurf in Begutachtung', 'Entwürfe in Begutachtung')
}

export type LandOverviewStatus =
  /** The request is on its way, or failed as a whole: the row says nothing of its Land. */
  | { kind: 'pending' }
  | { kind: 'open'; n: number; text: string }
  | { kind: 'none'; text: string }
  /** The Land's source was not read: its lead word, and its own list where the answer names it. */
  | { kind: 'gap'; gap: 'unavailable' | 'unreadable'; listUrl: string | null }

export interface LandOverviewRow {
  land: LandCode
  name: string
  href: string
  status: LandOverviewStatus
}

/**
 * The nine rows, in `LAND_CODES` order, for the request's state and its
 * answer. `state` is `halfState` of the fetch: `ready` with an answer,
 * `loading` while it is on its way, `failed` where it failed as a whole.
 */
export function laenderOverviewRows(
  state: HalfState,
  answer: Pick<LaenderResponse, 'items' | 'sources'> | null | undefined,
): LandOverviewRow[] {
  return LAND_CODES.map((land) => ({
    land,
    name: LAND_NAME[land],
    href: landListPath(land),
    status: state === 'ready' && answer ? statusOf(land, answer) : { kind: 'pending' },
  }))
}

function statusOf(land: LandCode, answer: Pick<LaenderResponse, 'items' | 'sources'>): LandOverviewStatus {
  const source = answer.sources.find((s) => s.land === land)
  /* A Land the answer does not name was not read: the same as a source that failed. */
  if (!source) return { kind: 'gap', gap: 'unavailable', listUrl: null }
  if (source.state !== 'ok') return { kind: 'gap', gap: source.state, listUrl: source.listUrl || null }
  const n = answer.items.filter((d) => d.land === land).length
  return n > 0 ? { kind: 'open', n, text: openDraftsDe(n) } : { kind: 'none', text: LAENDER_OVERVIEW_DE.none }
}
