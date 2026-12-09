/**
 * The site's pages by the name they carry, and the search title where it
 * differs (09.12.2026). One entry per page, so a page is called the same
 * wherever it is named: its H1, the footer, „Umgesetzt auf der Seite …" on
 * `/feedback`, the row of `/zugriffe`, and the nightly SSR smoke test
 * (`scripts/ci/ssrSmoke.ts`), which looks for the page's title in the
 * rendered `<title>`. Until then a name was typed in up to five places, and
 * they had drifted: `/zugriffe` called „Über das Projekt" „Über".
 *
 * A page whose copy has a module of its own keeps its name there, and the
 * entry points to it (`DATEN_TITLE_DE`, `WEGE_PAGES`, `EU_PAGE_TITLE_DE`); a
 * page without one has its name written here. The header's labels are not
 * names but the words of the navigation („Wege", „Daten"), shorter on
 * purpose, and stay in `AppHeader.vue`. A page of one draft, law or
 * Anliegen has no name of its own here.
 *
 * A search title differs from the name only where the name is the
 * monitor's own word and a reader searches in others (`docs/decisions/ui.md`,
 * „A page's search title may differ from its name"). The home page's title
 * follows no template and stands in `HOME_DE`.
 */
import { ANLIEGEN_SECTION_DE } from '#shared/utils/anliegen'
import { DATEN_DE, DATEN_TITLE_DE } from '#shared/utils/daten'
import { EU_PAGE_TITLE_DE } from '#shared/utils/eu'
import { SEARCH_DE } from './siteSearch'
import { SITE_FEEDBACK_DE } from './siteFeedback'
import { WEGE_PAGES, WEGE_STATE } from './wege'

export const PAGE_NAME_DE = {
  '/': 'Startseite',
  '/entwuerfe': 'Entwürfe',
  '/anliegen': ANLIEGEN_SECTION_DE,
  '/eu-recht': EU_PAGE_TITLE_DE,
  '/wege': WEGE_PAGES[WEGE_STATE].title,
  '/eu-recht/wege': WEGE_PAGES.eu.title,
  '/daten': DATEN_DE.title,
  '/zahlen': DATEN_TITLE_DE.zahlen,
  '/quellen': DATEN_TITLE_DE.quellen,
  '/datenlage': DATEN_TITLE_DE.datenlage,
  '/genauigkeit': DATEN_TITLE_DE.genauigkeit,
  '/rechtslage': DATEN_TITLE_DE.rechtslage,
  '/zugriffe': DATEN_TITLE_DE.zugriffe,
  '/suche': SEARCH_DE.title,
  '/ueber': 'Über das Projekt',
  '/impressum': 'Impressum',
  '/datenschutz': 'Datenschutz',
  '/feedback': SITE_FEEDBACK_DE.name,
} as const satisfies Readonly<Record<string, string>>

/** The search titles that differ from the page's name. */
export const PAGE_SEARCH_TITLE_DE = {
  '/entwuerfe': 'Gesetzesentwürfe von Bund und Ländern',
} as const satisfies Readonly<Partial<Record<keyof typeof PAGE_NAME_DE, string>>>
