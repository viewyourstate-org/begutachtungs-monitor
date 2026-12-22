/**
 * The Parlamentskorrespondenz's articles of a detail page with the heading
 * of their section about the item (22.12.2026, `articleSections.ts`).
 *
 * WHAT IS KEPT. The headings by anchor, a few hundred bytes per article
 * (at most 737 of 59 articles, 22.12.2026), in the derived cache — never
 * the page: an article is 57 KB on average, and the production cache
 * (64 MB, shared with every Gegenstand record) would give its records up
 * for them. So the read underneath is not cached, as
 * list 142 is not; a restart reads an article again when its page is next
 * viewed.
 *
 * Detail pages only, all at once within `ARTICLE_SECTIONS_BUDGET_MS`: of an
 * item's articles (most four or five, the budget laws up to 55, local
 * cache of 22.12.2026) the newest of each step (`newestOfEachStep`), of an
 * Anliegen's all. No list reads them.
 */
import type { CorrespondenceArticle } from '#shared/types'
import { upstreamText, type UpstreamPolicy } from '../upstream/fetch'
import { DERIVED_CACHE } from '../cache/base'
import { storageKeyOf } from '../cache/key'
import { SETTLED_TTL_S } from '../cache/ttl'
import { sectionHeadingsOf, withSections } from './articleSections'

/**
 * How long a detail page waits for its articles' headings: 1,5 s, ten
 * times what an article took to arrive (0,11–0,15 s, five reads from a
 * home line, 22.12.2026); what does not arrive in time shows its title
 * alone and is there on the next view.
 */
export const ARTICLE_SECTIONS_BUDGET_MS = 1_500

const ARTICLE_POLICY: UpstreamPolicy = {
  timeoutMs: 8_000,
  retries: 1,
  accept: 'text/html',
  // The largest of 59 articles was 90 KB (22.12.2026).
  maxBytes: 2 * 1024 * 1024,
  // The link comes out of the record's data.
  upstreamHostsOnly: true,
}

/**
 * One article's headings by anchor. A week: an article is published once,
 * and what is kept is our reading of it (`SETTLED_TTL_S`).
 */
export const getArticleSections = defineCachedFunction(
  async (page: string): Promise<Record<string, string>> => sectionHeadingsOf(await upstreamText(page, ARTICLE_POLICY)),
  { name: 'pk-abschnitte', base: DERIVED_CACHE, getKey: (page: string) => storageKeyOf(page), maxAge: SETTLED_TTL_S, swr: false },
)

/** The articles with their section's heading where it was read in time and says more than the title; with `toRead`, of those only. */
export function articlesWithSections(
  articles: readonly CorrespondenceArticle[],
  { budgetMs = ARTICLE_SECTIONS_BUDGET_MS, toRead = null }: { budgetMs?: number; toRead?: ReadonlySet<CorrespondenceArticle> | null } = {},
): Promise<CorrespondenceArticle[]> {
  return withSections(articles, (page) => getArticleSections(page), budgetMs, toRead)
}
