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
import { PAGE_NAME_DE } from '#shared/utils/pageNames'

export const SUBSCRIBE_PATH = '/abonnieren'

/** A source's section on `/abonnieren`: the Land's slug, as its list's address has it. */
export function subscribeAnchorOf(source: SourceCode): string {
  return source === 'bund' ? 'bund' : LAND_SLUG[source]
}

/** A source's name in a row: „Bund", „Land Tirol". */
export function subscribeSourceNameDe(source: SourceCode): string {
  return source === 'bund' ? 'Bund' : `Land ${SOURCE_NAME[source]}`
}

export const SUBSCRIBE_DE = {
  /** The link on a page of several sources, and the line's label before a colon. */
  link: 'Fristen abonnieren: Kalender oder RSS',
  lineLabel: PAGE_NAME_DE[SUBSCRIBE_PATH],
  /** After the line's links: the page with the other sources and what each link does. */
  more: 'Andere Quellen und Erklärung',
  apple: 'Apple/Outlook-Kalender',
  google: 'Google-Kalender',
  rss: 'RSS',
  ministryRss: 'RSS nur für dieses Ministerium',
  parlamentName: 'Im Parlament',
} as const
