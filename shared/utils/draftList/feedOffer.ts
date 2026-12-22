/**
 * What a list of drafts offers under its count line to follow the list as
 * it stands (22.12.2026): its filtered feed, a sentence that there is none,
 * or nothing.
 *
 * - No filter set: nothing. The source's own line in the page's head
 *   („Fristen des Bundes abonnieren: … RSS") is that list's feed already,
 *   and a second link to the same rows would only make a reader choose.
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
import { gpOfDay } from '../gp'
import type { DraftFilterValues } from './filters'
import { type ListFeedListe, LIST_FEED_PARAM, listFeedPathFor, listFeedQuery, listFeedSourcesOf } from './listFeed'
import { listFiltersOfQuery } from './pageFilters'

export type ListFeedOffer =
  | { kind: 'none' }
  | { kind: 'link'; query: Record<string, string | string[]> }
  | { kind: 'closed' }

/** Which list a set of sources is, in the feed's words: the Bund's, one Land's, or every Land's. */
export function feedListeOf(sources: { bund: boolean; laender: readonly LandCode[] }): ListFeedListe {
  if (sources.bund) return 'bund'
  return sources.laender.length === 1 ? sources.laender[0]! : 'laender'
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
  return Object.keys(query).every((key) => key === LIST_FEED_PARAM) ? { kind: 'none' } : { kind: 'link', query }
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
  return listFeedPathFor('bund', filters, gpOfDay(today) ?? '', today) ?? '/feed.xml'
}
