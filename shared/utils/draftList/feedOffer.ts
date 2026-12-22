/**
 * What a list of drafts offers in its page head (`SubscribeLinks`) to
 * follow the list as it stands (22.12.2026): its filtered feed, a sentence
 * that there is none, or nothing.
 *
 * - No filter set: nothing. The feed's line in the page's head carries
 *   the source's own feed there („Entwürfe des Bundes abonnieren",
 *   `SubscribeLinks`), which its subscribers have; one feed link a line.
 * - Filters set, the span running to today: one link with the filters
 *   (`listFeedQuery`, the query the route reads back).
 * - Filters set, the span closed (an old period, a span of the reader's
 *   own that ended): no feed, since nothing new would ever arrive, and one
 *   plain sentence that says so instead of a link that is missing.
 *
 * The order is no filter: `?sort=` or `?reverse=1` alone leaves the feed
 * the list's own, newest first. Nor is the running period: `listFeedQuery`
 * leaves it out, so `?gp=<running>` alone offers nothing either.
 */
import type { LandCode } from '../../types'
import { gpOfDay, romanToInt } from '../gp'
import type { DraftFilterValues } from './filters'
import { type ListFeedListe, LIST_FEED_PARAM, listFeedPathFor, listFeedQuery, listFeedSourcesOf } from './listFeed'
import { listFiltersOfQuery } from './pageFilters'

export type ListFeedOffer =
  | { kind: 'none' }
  /** `whole`: the list without a filter, offered where no source line stands (`/laender/alle`). */
  | { kind: 'link'; query: Record<string, string | string[]>; whole?: boolean }
  | { kind: 'closed' }

/** Which list a set of sources is, in the feed's words: the Bund's, one Land's, or every Land's. */
export function feedListeOf(sources: { bund: boolean; laender: readonly LandCode[] }): ListFeedListe {
  if (sources.bund) return 'bund'
  return sources.laender.length === 1 ? sources.laender[0]! : 'laender'
}

/**
 * The running Bund period as a list's answers name it: the first of
 * `availableGps` (newest first). Except where that is the period the
 * reader asked for and it lies past the calendar's period of today: the
 * answers append a requested period one ahead (`isPlausibleGp`), and it is
 * not the running one for that; the calendar's period stands then.
 * Undefined before the first answer.
 */
export function runningGpOf(availableGps: readonly string[], requestedGp: string, today: string): string | undefined {
  const first = availableGps[0]
  if (!first) return undefined
  const calendar = gpOfDay(today)
  const firstN = romanToInt(first)
  const calendarN = calendar ? romanToInt(calendar) : null
  if (calendar && first === requestedGp && firstN !== null && calendarN !== null && firstN > calendarN) return calendar
  return first
}

/**
 * `currentGp` is the list's own notion of the running period (the first of
 * `availableGps`, as the server answered); before that answer the calendar's
 * period of today stands in.
 */
export function listFeedOfferOf(
  filters: DraftFilterValues,
  sources: { bund: boolean; laender: readonly LandCode[]; currentGp?: string },
  today: string,
): ListFeedOffer {
  const query = listFeedQuery(feedListeOf(sources), filters, sources.currentGp ?? gpOfDay(today) ?? '', today)
  if (!query) return { kind: 'closed' }
  if (Object.keys(query).some((key) => key !== LIST_FEED_PARAM)) return { kind: 'link', query }
  /* Every Land's list has no source line of its own, so without a filter it
   * would offer no RSS at all (maintainer, 22.12.2026). The Bund's and a
   * Land's list carry their source's feed in that place. */
  return query[LIST_FEED_PARAM] === 'laender' ? { kind: 'link', query, whole: true } : { kind: 'none' }
}

/**
 * Whether a feed key is one a ministry's calendar follows too
 * (`/kalender.ics?ressort=`): the ministry itself, and „Eingebracht von"
 * while it holds „Ministerien" alone, the kind `ministry=` implies. A
 * second kind beside it (`wer=ministerien&wer=klubs`) brings rows the
 * ministry's calendar does not hold.
 */
function ministryCalendarFollows(key: string, value: string | string[] | undefined): boolean {
  if (key === 'ministry') return true
  if (key !== 'wer') return false
  const kinds = Array.isArray(value) ? value : [value]
  return kinds.length === 1 && kinds[0] === 'ministerien'
}

/**
 * Whether the list carries a filter its calendar does not follow, so the
 * calendar's line says „Alle Fristen …" against the filtered list's feed
 * (22.12.2026, maintainer). A closed span counts (the calendar runs on); a
 * ministry alone does not (its calendar holds the same drafts).
 */
export function feedFiltersBeyondCalendar(offer: ListFeedOffer, ministry?: string): boolean {
  if (offer.kind === 'closed') return true
  if (offer.kind === 'none' || offer.whole) return false
  return Object.entries(offer.query).some(([key, value]) => key !== LIST_FEED_PARAM && !(ministry && ministryCalendarFollows(key, value)))
}

/**
 * One ministry's feed: the Bund's list filtered to it, exactly the link the
 * list offers under „Ministerien" (maintainer, 22.12.2026). The old
 * `/feed.xml?ressort=` keeps answering for those subscribed to it, but no
 * page offers it any more: one ministry, one feed, and it is the list's.
 */
export function ministryFeedPathOf(code: string, today: string): string {
  const sources = listFeedSourcesOf('bund')
  const filters = listFiltersOfQuery({ ministry: code }, sources)
  const path = listFeedPathFor('bund', filters, gpOfDay(today) ?? '', today)
  // The Bund's list with no span always runs to today: a null here is a bug, not a list without a feed.
  if (!path) throw new Error(`ministryFeedPathOf: no feed for ministry ${code}`)
  return path
}
