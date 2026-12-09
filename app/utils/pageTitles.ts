/**
 * The search titles of the pages that keep no copy module of their own
 * (09.12.2026). Each page passes its entry to `usePageSeo`; the nightly SSR
 * smoke test (`scripts/ci/ssrSmoke.ts`) looks for the same entry in the
 * rendered `<title>`, so a reworded title changes both at once.
 *
 * A page with a copy module keeps its title there: the home page in
 * `HOME_DE`, the pages under „Daten" in `DATEN_TITLE_DE`, the routes pages
 * in `WEGE_PAGES`.
 *
 * The list's title is a search title in a reader's words; the H1, the
 * header and every link keep the page's name, „Entwürfe"
 * (`docs/decisions/ui.md`, „A page's search title may differ from its name").
 */
export const PAGE_TITLE_DE = {
  '/entwuerfe': 'Gesetzesentwürfe von Bund und Ländern',
  '/ueber': 'Über das Projekt',
  '/impressum': 'Impressum',
  '/datenschutz': 'Datenschutz',
} as const
