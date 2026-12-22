/**
 * Which of a step's Parlamentskorrespondenz articles a page shows: the
 * newest `ARTICLES_SHOWN`, the rest a link to the item's page at
 * Parliament (08.12.2026). Shared since 22.12.2026, so the server reads
 * the section headings of these articles only (`articleSections.ts`): an
 * item carries up to 55 articles (the budget laws), most four or five.
 *
 * Pure module: no imports, so vitest and the server read it directly.
 */

/** How many articles a step shows. */
export const ARTICLES_SHOWN = 3

/** The newest `ARTICLES_SHOWN`, oldest first. Newest by day; an undated article counts as the oldest; stable for one day. */
export function newestArticles<T extends { date: string | null }>(articles: readonly T[]): T[] {
  return articles
    .map((a, i) => ({ a, i }))
    .sort((x, y) => (y.a.date ?? '').localeCompare(x.a.date ?? '') || y.i - x.i)
    .slice(0, ARTICLES_SHOWN)
    .sort((x, y) => (x.a.date ?? '').localeCompare(y.a.date ?? '') || x.i - y.i)
    .map((x) => x.a)
}
