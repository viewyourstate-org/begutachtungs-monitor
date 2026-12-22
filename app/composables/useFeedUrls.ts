import type { SourceCode } from '#shared/utils/laender'
import { queryStringOf } from '#shared/utils/draftList/listFeed'
import { ministryFeedPathOf } from '#shared/utils/draftList/feedOffer'
import { todayIso } from '#shared/utils/format'

/**
 * Subscription URLs for the deadline calendar and the RSS feed.
 *
 * The calendar must be SUBSCRIBED, not imported — a plain https link makes
 * browsers download the .ics, which imports a never-updating snapshot.
 * webcal:// opens Apple Calendar/Outlook directly in subscribe mode; Google
 * Calendar needs its render?cid= deep link; the bare address remains for
 * manual entry (visible, selectable — works without any protocol handler).
 */
export function feedUrlsOf(siteUrl: string, source: SourceCode, ministry?: string) {
  // One source per subscription (25.10.2026): the Bund at the bare address, a Land with `?quelle=`;
  // one ministry of the Bund's with `?ressort=` (11.12.2026: the calendar too, not the feed alone).
  // The ministry's feed is the Bund's list filtered to it since 22.12.2026
  // (`ministryFeedPathOf`); `/feed.xml?ressort=` still answers, offered nowhere.
  const query = source !== 'bund' ? `?quelle=${source}` : ministry ? `?ressort=${encodeURIComponent(ministry)}` : ''
  const icsUrl = `${siteUrl}/kalender.ics${query}`
  const webcalUrl = icsUrl.replace(/^https?:\/\//, 'webcal://')
  const googleCalUrl = `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcalUrl)}`
  /** Address without protocol, for display + manual copy. */
  const icsDisplayUrl = icsUrl.replace(/^https?:\/\//, '')
  const feedUrl = source === 'bund' && ministry ? ministryFeedPathOf(ministry, todayIso()) : `/feed.xml${query}`
  return { icsUrl, webcalUrl, googleCalUrl, icsDisplayUrl, feedUrl }
}

/**
 * The feed of a list as it stands (`listFeedOfferOf`): `/feed.xml` with the
 * list and its filters, a repeated parameter (`thema`, `wer`) repeated, as
 * the route reads it back (`queryStringOf`). The same relative address as a
 * source's feed above.
 */
export function listFeedUrlOf(query: Record<string, string | string[]>): string {
  return `/feed.xml${queryStringOf(query)}`
}
