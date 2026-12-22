/**
 * The heading of an article's section about this item (22.12.2026).
 *
 * WHY. 43 % of the Parlamentskorrespondenz's articles cover several items,
 * and the title names the first of them (`correspondence.ts`). On XXVII
 * 343/ME, carried whole by 4095/A (the MTD law), the Nationalrat's step
 * listed „Nationalrat: Verschärfung des Qualzuchtverbots bei Heimtieren …":
 * Parliament's placing is right, and the link leads to the section
 * „Nach 32 Jahren: Neue rechtliche Grundlagen für MTD-Berufe", but the
 * title read as a wrong join. The section's own heading says what the
 * article reports about this item, so the page shows it under the title.
 *
 * THE PAGE. The item's anchor (`#XXVII_A_04095`) is an empty
 * `<a id="…"></a>`, and where the section has a heading, an `<h2>` follows
 * it directly. Read on 63 articles of 15 drafts of GP XXVII (22.12.2026):
 * 42 with a heading after the anchor; the rest are the short „Neu im
 * …ausschuss" notes and articles whose anchor stands in running text. A
 * heading can be a sub-heading („Weitere Eckpunkte des Gesetzes: …"), which
 * is why it stands under the title and never replaces it.
 *
 * NOT SHOWN where the title already says it: a heading whose words the
 * title holds („Gesellschaftliches Digitalisierungsgesetz 2022" under
 * „Gesellschaftliches Digitalisierungsgesetz 2022: Änderungen …") would only
 * repeat it (`REPEATS_TITLE_SHARE`).
 *
 * Enrichment: an article not read in time, or not at all, keeps its title
 * alone, as before (`withinBudget`). The article's text is CC BY 4.0
 * „inklusive Text" (`/quellen`); only the heading is kept.
 *
 * PURE MODULE — only relative imports; the read is the caller's
 * (`articleSectionsService.ts`).
 */
import type { CorrespondenceArticle } from '../../../shared/types'
import { newestArticles } from '../../../shared/utils/articlesShown'
import { withinBudget } from '../http/budget'
import { stripHtmlToText } from './htmlText'

/** A heading longer than this is no heading but a paragraph the page set as one. */
const HEADING_MAX_CHARS = 200

/**
 * An item's anchor and the heading right after it. The ids are Parliament's
 * item keys (`XXVII_A_04095`, `XXVII_I_01177`, `XXVII_NRSITZ_00272`); the
 * page also carries itself once more as escaped JSON, which this does not
 * match.
 */
const ANCHORED_HEADING = /<a\s+id="([IVXL]+_[A-Z0-9_]+)"\s*>\s*<\/a>\s*<h([1-6])\b[^>]*>([\s\S]*?)<\/h\2>/g

/** Every item anchor of an article page with the heading that directly follows it; the first one wins. */
export function sectionHeadingsOf(html: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const m of html.matchAll(ANCHORED_HEADING)) {
    const id = m[1]!
    const text = stripHtmlToText(m[3] ?? '')
    if (id in out || !text || text.length > HEADING_MAX_CHARS) continue
    out[id] = text
  }
  return out
}

/** An article's link split into the page and the item's anchor. */
export function articlePageOf(url: string): { page: string; anchor: string | null } {
  const at = url.indexOf('#')
  return at < 0 ? { page: url, anchor: null } : { page: url.slice(0, at), anchor: url.slice(at + 1) || null }
}

/** A text's words, lower case, letters and digits only: how a title and a heading are compared. */
function wordsOf(s: string): string[] {
  return s.toLocaleLowerCase('de').split(/[^\p{L}\p{N}]+/u).filter(Boolean)
}

/**
 * How much of a heading's words the title may hold before the heading only
 * repeats it: four of five. Not all of them, because the two are written
 * apart: „Neu rechtliche Grundlagen für MTD-Berufe und
 * Trainingstherapeut:innen passieren Gesundheitsausschuss" over the section
 * „Neue rechtliche Grundlagen für MTD-Berufe und Trainingstherapeut:innen"
 * (PK 727/2024). A heading about another subject shares a „für" at most.
 */
const REPEATS_TITLE_SHARE = 0.8

/** The heading to show under a title: null where there is none or it repeats the title. */
export function sectionToShow(title: string, heading: string | null | undefined): string | null {
  const words = heading ? wordsOf(heading) : []
  if (!heading || !words.length) return null
  const inTitle = new Set(wordsOf(title))
  const shared = words.filter((w) => inTitle.has(w)).length
  return shared / words.length >= REPEATS_TITLE_SHARE ? null : heading
}

/**
 * The articles a draft's, Vorlage's or motion's page can show: the newest
 * of each step (`newestArticles`). Each part of „Im Parlament" joins whole
 * steps (`parliamentPartOf`), so a part's newest are among its steps'
 * newest; the others stay a link to Parliament and need no heading. Not
 * for an Anliegen, whose page splits the committee's step by day
 * (`anliegenView`).
 */
export function newestOfEachStep(articles: readonly CorrespondenceArticle[]): Set<CorrespondenceArticle> {
  const byStep = new Map<string | null, CorrespondenceArticle[]>()
  for (const a of articles) {
    const group = byStep.get(a.step)
    if (group) group.push(a)
    else byStep.set(a.step, [a])
  }
  return new Set([...byStep.values()].flatMap(newestArticles))
}

/**
 * The articles with their section's heading, each page read once and all
 * at once, each within `budgetMs`; with `toRead`, only those articles. A
 * page not read in time keeps filling the cache behind it for the next
 * request (`withinBudget`).
 */
export async function withSections(
  articles: readonly CorrespondenceArticle[],
  read: (page: string) => Promise<Record<string, string>>,
  budgetMs: number,
  toRead: ReadonlySet<CorrespondenceArticle> | null = null,
): Promise<CorrespondenceArticle[]> {
  const wanted = toRead ? articles.filter((a) => toRead.has(a)) : articles
  const pages = [...new Set(wanted.map((a) => articlePageOf(a.url)).filter((p) => p.anchor).map((p) => p.page))]
  if (!pages.length) return [...articles]
  const answers = await Promise.all(pages.map((p) => withinBudget(read(p), budgetMs)))
  const headings = new Map(pages.map((p, i) => [p, answers[i]] as const))
  return articles.map((a) => {
    if (toRead && !toRead.has(a)) return a
    const { page, anchor } = articlePageOf(a.url)
    const section = sectionToShow(a.title, anchor ? headings.get(page)?.[anchor] : null)
    return section ? { ...a, section } : a
  })
}
