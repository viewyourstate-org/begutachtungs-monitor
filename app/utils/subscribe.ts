/**
 * The words and anchors of „Fristen abonnieren" (11.12.2026): the page
 * `/abonnieren` and the line a list carries (`SubscribeLinks`).
 *
 * One page holds every subscription and says what each link does; a list
 * whose source is one carries that source's three links in one line and
 * a link to the page, and a page that shows several sources (the home
 * page, `/laender/alle`) carries the link alone. Until 11.12.2026 every
 * page carried a fold with all eleven sources, 33 links behind one line
 * that read as „Weiterlesen".
 */
import { LAND_SLUG, SOURCE_NAME, type SourceCode } from '#shared/utils/laender'

export const SUBSCRIBE_PATH = '/abonnieren'

/** A source's section on `/abonnieren`: the Land's slug, as its list's address has it. */
export function subscribeAnchorOf(source: SourceCode): string {
  return source === 'bund' ? 'bund' : LAND_SLUG[source]
}

/**
 * The label of a list's line: the source by the words of the page's title
 * („Entwürfe des Landes Burgenland"), so the line says by itself that it
 * subscribes to this source only (11.12.2026: „Fristen abonnieren" alone,
 * over the Land chooser, could read as every Land or the chosen one).
 */
export function subscribeLineLabelDe(source: SourceCode): string {
  return source === 'bund' ? 'Fristen des Bundes abonnieren' : `Fristen des Landes ${SOURCE_NAME[source]} abonnieren`
}

export const SUBSCRIBE_DE = {
  /** The link on a page of several sources. */
  link: 'Fristen abonnieren: Kalender oder RSS',
  /** After the line's links: the page with the other sources and what each link does. */
  more: 'Andere Quellen und Erklärung',
  apple: 'Apple/Outlook-Kalender',
  google: 'Google-Kalender',
  rss: 'RSS',
  /** The second line on the Bund's list while a ministry is chosen. */
  ministryLine: 'Nur dieses Ministerium',
  parlamentName: 'Im Parlament',
  /** The two feeds of Parliament's open items, by what an item is (`VORLAGEN_FEED_PARTS`). */
  regierungsvorlagen: 'Regierungsvorlagen',
  antraege: 'Anträge der Ausschüsse und im Bundesrat',
  /** In a filtered list's page head (`SubscribeLinks`): its feed, filters and all (`listFeedOfferOf`). */
  listFeed: 'Diese Auswahl als RSS-Feed abonnieren',
  /** `/laender/alle` without a filter: the whole list's feed (`listFeedOfferOf`'s `whole`). */
  listFeedWhole: 'Diese Liste als RSS-Feed abonnieren',
  /** In its place where the list's span has ended: nothing new would arrive. */
  listFeedClosed: 'Diese Auswahl gibt es nicht als Feed: In einem abgeschlossenen Zeitraum kommt nichts Neues hinzu.',
} as const
