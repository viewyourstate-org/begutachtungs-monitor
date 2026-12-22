/**
 * The words and anchors of „Kalender und Feeds abonnieren" (11.12.2026;
 * „Fristen abonnieren" until 22.12.2026, when the feeds came to bring a
 * list's entries, not deadlines alone): the page
 * `/abonnieren` and the line a list carries (`SubscribeLinks`).
 *
 * One page holds every subscription and says what each link does; a list
 * whose source is one carries two lines, its calendar and its feed
 * (22.12.2026), and a link to the page; a page that shows several sources
 * (the home page, `/laender/alle`) carries the link, and `/laender/alle`
 * its list's feed line under it. Until 11.12.2026 every
 * page carried a fold with all eleven sources, 33 links behind one line
 * that read as „Weiterlesen".
 */
import { LAND_SLUG, SOURCE_NAME, type SourceCode } from '#shared/utils/laender'
import { PAGE_NAME_DE } from '#shared/utils/pageNames'

export const SUBSCRIBE_PATH = '/abonnieren'

/**
 * The Länder's section on `/abonnieren`: where `/laender/alle` sends its
 * link (22.12.2026, maintainer: from the Länder's list a reader expects the
 * Länder, not the page's top). The home page, of every level, keeps the top.
 */
export const SUBSCRIBE_LAENDER_ANCHOR = 'laender'

/** A source's section on `/abonnieren`: the Land's slug, as its list's address has it. */
export function subscribeAnchorOf(source: SourceCode): string {
  return source === 'bund' ? 'bund' : LAND_SLUG[source]
}

/**
 * The label of a list's calendar line: the source by the words of the
 * page's title („Entwürfe des Landes Burgenland"), so the line says by
 * itself that it subscribes to this source only (11.12.2026: „Fristen
 * abonnieren" alone, over the Land chooser, could read as every Land or the
 * chosen one). A ministry chosen on the Bund's list: its calendar, not
 * named (a ministry's name would break the line on a phone; the filter
 * right below names it).
 *
 * `filtered`: the list carries a filter the calendar does not follow, so
 * the line opens with „Alle" against the feed line's „Diese gefilterte
 * Liste" below it (22.12.2026, maintainer). Without it a plain „Fristen
 * abonnieren" over a filtered feed would read as a filtered calendar.
 */
export function subscribeLineLabelDe(source: SourceCode, ministry?: string, filtered = false): string {
  const scope = source === 'bund'
    ? (ministry ? 'dieses Ministeriums' : 'des Bundes')
    : `des Landes ${SOURCE_NAME[source]}`
  return `${filtered ? 'Alle Fristen' : 'Fristen'} ${scope} abonnieren`
}

/**
 * The feed line's label on a list without a filter: the source's own feed
 * (`/feed.xml`, `?quelle=`), in the words of the calendar line above it.
 * „Entwürfe", not „Fristen": the feed brings new entries, the calendar
 * deadlines. Not „Diese Liste": the source's feed is not the list's rows
 * (22.12.2026, measured: other entries, another order).
 */
export function subscribeFeedLabelDe(source: SourceCode): string {
  return source === 'bund' ? 'Entwürfe des Bundes abonnieren' : `Entwürfe des Landes ${SOURCE_NAME[source]} abonnieren`
}

export const SUBSCRIBE_DE = {
  /** The link on a page of several sources. */
  link: PAGE_NAME_DE[SUBSCRIBE_PATH],
  /** After the line's links: the page with the other sources and what each link does. */
  more: 'Weitere Kalender und Feeds',
  apple: 'Apple/Outlook-Kalender',
  google: 'Google-Kalender',
  rss: 'RSS',
  parlamentName: 'Im Parlament',
  /** The two feeds of Parliament's open items, by what an item is (`VORLAGEN_FEED_PARTS`). */
  regierungsvorlagen: 'Regierungsvorlagen',
  antraege: 'Anträge der Ausschüsse und im Bundesrat',
  /**
   * The feed line's label in a filtered list's page head (`SubscribeLinks`):
   * its feed, filters and all (`listFeedOfferOf`). „Gefilterte Liste", not
   * „Auswahl" (read as a choice still to make) nor „Ansicht" (which would
   * take in the order, and the feed keeps its own; maintainer, 22.12.2026).
   */
  listFeed: 'Diese gefilterte Liste abonnieren',
  /** `/laender/alle` without a filter: the whole list's feed (`listFeedOfferOf`'s `whole`). */
  listFeedWhole: 'Diese Liste abonnieren',
  /** The feed line's one link, after its label, as the calendar line's links follow theirs. */
  feedLink: 'RSS-Feed',
  /** In its place where the list's span has ended: nothing new would arrive. */
  listFeedClosed: 'Diese gefilterte Liste gibt es nicht als Feed: In einem abgeschlossenen Zeitraum kommt nichts Neues hinzu.',
} as const
