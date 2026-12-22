/**
 * What a list of drafts offers under its count line to follow the list as
 * it stands (22.12.2026): its filtered feed, a sentence that there is none,
 * or nothing.
 *
 * - No filter set: nothing. The source's own line in the page's head
 *   („Fristen des Bundes abonnieren: … RSS") is that list's feed already,
 *   and a second link to the same rows would only make a reader choose.
 * - Filters set, the span running to today: one link with the filters
 *   (`listFeedQuery`).
 * - Filters set, the span closed (an old period, a span of the reader's
 *   own that ended): no feed, since nothing new would ever arrive, and one
 *   plain sentence that says so instead of a link that is missing.
 *
 * The order is no filter: `?sort=` or `?reverse=1` alone leaves the feed
 * the list's own, newest first.
 */
import type { LandCode } from '../../types'
import type { DraftFilterValues } from './filters'
import { type FeedListe, listFeedAvailable, listFeedQuery } from './feedQuery'

export type ListFeedOffer =
  | { kind: 'none' }
  | { kind: 'link'; query: Record<string, string | string[]> }
  | { kind: 'closed' }

/** Which list a set of sources is, in the feed's words: the Bund's, one Land's, or every Land's. */
export function feedListeOf(sources: { bund: boolean; laender: readonly LandCode[] }): FeedListe {
  if (sources.bund) return 'bund'
  return sources.laender.length === 1 ? sources.laender[0]! : 'laender'
}

export function listFeedOfferOf(
  filters: DraftFilterValues,
  sources: { bund: boolean; laender: readonly LandCode[]; currentGp?: string },
  today: string,
): ListFeedOffer {
  const query = listFeedQuery(feedListeOf(sources), filters)
  if (Object.keys(query).every((key) => key === 'liste')) return { kind: 'none' }
  return listFeedAvailable(filters, sources, today) ? { kind: 'link', query } : { kind: 'closed' }
}
