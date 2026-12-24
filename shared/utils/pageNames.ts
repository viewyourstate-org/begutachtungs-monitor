/**
 * The site's pages by the name they carry, and the search title where it
 * differs (09.12.2026). One entry per page without a changing part, so a
 * page is called the same wherever it is named: its H1, the footer, the
 * link on `/daten`, „Umgesetzt auf der Seite …" on `/feedback`, its
 * row on `/zugriffe`, and the nightly SSR smoke test
 * (`scripts/ci/ssrSmoke.ts`), which looks for the page's title in the
 * rendered `<title>`. Until then a name was typed in up to six places, and
 * they had drifted: `/zugriffe` called „Über das Projekt" „Über".
 *
 * A page whose copy keeps its name in a light module of `shared/` points
 * to it (`DATEN_TITLE_DE`, and since 10.12.2026 `LEVEL_PAGE_NAME_DE` for
 * the lists of the EU, the Bund and the Länder and their Anliegen, and
 * `SITE_LEVEL_LABEL_DE` for each level's own page, named by the header's
 * word; a Land's list has a changing part and so no entry); every
 * other name is written here, and its page's copy reads it from here
 * (`WEGE_PAGE`, `SEARCH_DE`, `SITE_FEEDBACK_DE`). The direction matters:
 * the footer reads this list on every page, so it imports no page's code.
 *
 * Not every entry is an H1. The home page's H1 and `<title>` are its
 * promise (`HOME_DE`); „Startseite" is what a count or a concern calls it.
 * The header's labels are the navigation's own shorter words („Wege",
 * „Daten") and stay in `SITE_NAV` (`app/utils/siteNav.ts`). A page of one draft, law or
 * Anliegen has no name here.
 *
 * A search title differs from the name only where the name is the
 * monitor's own word and a reader searches in others (`docs/decisions/ui.md`,
 * „A page's search title may differ from its name"). The routes page keeps
 * its own in `WEGE_PAGE` (`searchTitle`), the home page's in `HOME_DE`,
 * the levels' pages theirs in `LEVEL_PAGES_DE` (`app/utils/levelPages.ts`).
 *
 * Pure module.
 */
import { DATEN_DE, DATEN_TITLE_DE, VISION_PART_NAME_DE } from './daten'
import { EU_PAGE_TITLE_DE } from './eu'
import {
  BUND_ANLIEGEN_PATH,
  BUND_DRAFTS_PATH,
  BUND_PATH,
  EU_ANLIEGEN_PATH,
  EU_COUNTRY_PATH,
  EU_PATH,
  EU_VORHABEN_PATH,
  LAENDER_DRAFTS_PATH,
  LAENDER_PATH,
  LEVEL_PAGE_NAME_DE,
  SITE_LEVEL_LABEL_DE,
  WEGE_PATH,
} from './levelPaths'
import { VISION_GAPS_PATH, VISION_PATH, VISION_CHANGES_PATH } from './visionAddress'
import { WORKSHOP_NAME_DE } from './workshop'

/**
 * The name of the page of ways (10.12.2026: one page for the EU, the Bund
 * and the Länder, so the name adds no place). The EU's own pages call its
 * group by it with „in der EU" added (`EU_WEGE_LINK`).
 */
export const WEGE_NAME_STEM_DE = 'Wege der Gesetzgebung'

export const PAGE_NAME_DE = {
  '/': 'Startseite',
  // The levels' own pages (10.12.2026), by the header's word.
  [EU_PATH]: SITE_LEVEL_LABEL_DE.eu,
  [BUND_PATH]: SITE_LEVEL_LABEL_DE.bund,
  [LAENDER_PATH]: SITE_LEVEL_LABEL_DE.laender,
  [BUND_DRAFTS_PATH]: LEVEL_PAGE_NAME_DE[BUND_DRAFTS_PATH],
  [BUND_ANLIEGEN_PATH]: LEVEL_PAGE_NAME_DE[BUND_ANLIEGEN_PATH],
  [LAENDER_DRAFTS_PATH]: LEVEL_PAGE_NAME_DE[LAENDER_DRAFTS_PATH],
  [EU_VORHABEN_PATH]: LEVEL_PAGE_NAME_DE[EU_VORHABEN_PATH],
  [EU_ANLIEGEN_PATH]: LEVEL_PAGE_NAME_DE[EU_ANLIEGEN_PATH],
  // The EU's law in this country: no one level's page (`EU_COUNTRY_PATH`).
  [EU_COUNTRY_PATH]: EU_PAGE_TITLE_DE,
  [WEGE_PATH]: WEGE_NAME_STEM_DE,
  '/daten': DATEN_DE.title,
  '/zahlen': DATEN_TITLE_DE.zahlen,
  '/quellen': DATEN_TITLE_DE.quellen,
  [VISION_PATH]: DATEN_TITLE_DE.vision,
  [VISION_GAPS_PATH]: `Vision: ${VISION_PART_NAME_DE.luecken}`,
  [VISION_CHANGES_PATH]: `Vision: ${VISION_PART_NAME_DE.aendern}`,
  '/genauigkeit': DATEN_TITLE_DE.genauigkeit,
  '/rechtslage': DATEN_TITLE_DE.rechtslage,
  '/zugriffe': DATEN_TITLE_DE.zugriffe,
  '/suche': 'Suche',
  '/abonnieren': 'Kalender und Feeds abonnieren',
  '/workshop': WORKSHOP_NAME_DE,
  '/ueber': 'Über das Projekt',
  '/impressum': 'Impressum',
  '/datenschutz': 'Datenschutz',
  // „Feedback zum Monitor" until 22.12.2026: since then the page also lists
  // what changed. The form keeps the old name (`SITE_FEEDBACK_DE.name`).
  '/feedback': 'Feedback und Änderungen',
} as const satisfies Readonly<Record<string, string>>

/** The search titles that differ from the page's name. */
export const PAGE_SEARCH_TITLE_DE = {
  [BUND_DRAFTS_PATH]: 'Gesetzesentwürfe des Bundes',
  [LAENDER_DRAFTS_PATH]: 'Gesetzesentwürfe der Länder',
} as const satisfies Readonly<Partial<Record<keyof typeof PAGE_NAME_DE, string>>>
