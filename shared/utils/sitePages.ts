/**
 * Whether a path is the address of a page of this site, judged by its
 * shape alone (02.12.2026): every fixed part is one of the site's own
 * words, and every changing part is a number or an identifier in a fixed
 * format.
 *
 * WHY. An entry of „Feedback zum Monitor" carries the path of the page it
 * was written on, and the path is published beside the entry's rewrite,
 * unchanged. The form sends the address the reader is on, but a request
 * written by hand can send any text that starts with a slash:
 * `/Vorname-Nachname-aus-Linz-…` passed the endpoint, the reading app and
 * the rounds check, and so the one gate the feature has, the rewrite. The
 * reading app therefore publishes a page only when `isSitePage` knows it
 * (`scripts/feedback/entriesFile.ts`).
 *
 * A SHAPE, NOT A LOOKUP. Whether draft 123 exists is not asked: the tool
 * runs on a laptop and asks no source. What is asked is that no part of the
 * path can carry words. Two consequences, both on the safe side:
 *
 * - A Land draft of Niederösterreich is never a page here
 *   (`LAND_NAMED_IN_WORDS`). The Land names its pages in words
 *   („NOe_KJHG_Aenderung1", „VO_NatSchG_Aenderung"), which cannot be told
 *   from a sentence somebody made up. Whoever reads
 *   such an entry sees its address, and names the draft in the rewrite if
 *   the concern needs it.
 * - A RIS record's page counts only with an id in one of the two formats
 *   RIS issues (`RIS_ISSUED_ID_RE`). The route itself takes any letters
 *   after `BEGUT_` (`RIS_ID_RE`).
 *
 * The page a reader met a 404 on is not one either, by definition.
 *
 * A MOVED PAGE STAYS ONE (10.12.2026). An entry written before a page moved
 * carries its old address (`/entwuerfe`, `/entwuerfe/XXVIII/88`); it is a
 * page where its present one is (`successorPath`), by the same shapes.
 *
 * HOW IT STAYS IN STEP WITH `app/pages`. `tests/sitePages.test.ts` holds
 * `SITE_PAGE_TEMPLATES` against the files there, so a new page fails the
 * test until it is listed here. Where a page validates by a shared
 * function (`pageNumbers.ts`, `anliegenRootOf`, …), this file calls the
 * same one, so a Land's changed number format holds for both; only a
 * proposal's and a citizens' initiative's year
 * is not held against today, as their pages do: four digits carry no words
 * either way.
 *
 * Pure module: the reading app imports it as it is.
 */
import type { LandCode } from '../types'
import { euActCelex, euInitiativeId } from './eu'
import { successorPath } from './formerPaths'
import { GP_RE, parseInr } from './gp'
import { WEGE_PATH, landOfListSlug } from './levelPaths'
import { isGazetteNumber, isLandAntragId, isLandDraftNumber } from './pageNumbers'
import { euActPageKindOf, itemPageKindOf } from './pagePaths'

type Check = (segment: string) => boolean

const matches = (re: RegExp): Check => (segment) => re.test(segment)

const isGp: Check = (segment) => GP_RE.test(segment.toUpperCase())
const isInr: Check = (segment) => parseInr(segment) !== null

/**
 * The two formats RIS issues for a Begutachtung's id: the file number
 * („BEGUT_COO_2026_100_2_1234567") and a GUID with underscores. Tighter
 * than the route's `RIS_ID_RE` on purpose (header).
 */
export const RIS_ISSUED_ID_RE = /^BEGUT_(?:COO_\d{4}_\d{1,4}_\d{1,3}_\d{1,9}|[0-9A-F]{8}_[0-9A-F]{4}_[0-9A-F]{4}_[0-9A-F]{4}_[0-9A-F]{12})$/

/** The Länder that name their drafts' pages in words (header): no address of such a draft is taken. */
const LAND_NAMED_IN_WORDS: readonly LandCode[] = ['noe']

interface PageShape {
  /** The route as its file under `app/pages` writes it: `/bund/entwuerfe/[gp]/[inr]`. */
  template: string
  /** Whether the changing parts, in the template's order, name a page. Absent for a page without any. */
  params?: (values: string[]) => boolean
}

/** One check per changing part, in order. */
const each = (...checks: Check[]) => (values: string[]) => values.every((value, i) => checks[i]!(value))

const SHAPES: PageShape[] = [
  ...[
    '/', '/abonnieren', '/bund', '/bund/anliegen', '/bund/entwuerfe', '/daten', '/datenschutz', '/eu', '/eu/anliegen', '/eu/vorhaben',
    '/eu-recht', '/feedback', '/genauigkeit', '/impressum', '/laender', '/laender/alle', '/quellen', '/rechtslage', '/suche', '/ueber',
    '/vision', '/vision/aenderungen', '/vision/luecken', WEGE_PATH, '/workshop', '/zahlen', '/zugriffe',
  ].map((template) => ({ template })),
  /* A Land's list (10.12.2026): its slug, one of nine words of the site's own. */
  { template: '/laender/[land]', params: each((slug) => landOfListSlug(slug) !== null) },
  {
    template: '/laender/[land]/entwuerfe/[id]',
    params: ([slug, id]) => {
      const land = landOfListSlug(slug!)
      return land !== null && !LAND_NAMED_IN_WORDS.includes(land) && isLandDraftNumber(land, id!)
    },
  },
  // A Landtag motion's page (19.12.2026), for the Länder whose motions are followed.
  {
    template: '/laender/[land]/antraege/[id]',
    params: ([slug, id]) => {
      const land = landOfListSlug(slug!)
      return land !== null && isLandAntragId(land, id!)
    },
  },
  { template: '/laender/[land]/gesetze/[year]/[nr]', params: ([slug, year, nr]) => landOfListSlug(slug!) !== null && isGazetteNumber(year!, nr!) },
  { template: '/bund/entwuerfe/[id]', params: each(matches(RIS_ISSUED_ID_RE)) },
  { template: '/bund/entwuerfe/[gp]/[inr]', params: each(isGp, isInr) },
  { template: '/bund/[kind]/[gp]/[inr]', params: each((word) => itemPageKindOf(word.toLowerCase()) !== null, isGp, isInr) },
  { template: '/bund/gesetze/[year]/[number]', params: ([year, number]) => isGazetteNumber(year!, number!) },
  ...['/bund/petitionen', '/bund/buergerinitiativen', '/bund/volksbegehren'].map((list) => ({ template: `${list}/[gp]/[nr]`, params: each(isGp, isInr) })),
  { template: '/bund/bundesratspetitionen/[nr]', params: each(isInr) },
  {
    template: '/eu/[kind]/[year]/[number]',
    params: ([word, year, number]) => {
      const kind = euActPageKindOf(word!)
      return kind !== null && euActCelex(kind, year!, number!) !== null
    },
  },
  { template: '/eu/buergerinitiativen/[year]/[number]', params: each(matches(/^\d{4}$/), matches(/^[1-9]\d{0,5}$/)) },
  { template: '/eu/initiativen/[id]', params: each((id) => euInitiativeId(id) !== null) },
  { template: '/eu/vorschlaege/[year]/[number]', params: each(matches(/^\d{4}$/), matches(/^[1-9]\d{0,3}$/)) },
]

/** Every route of the site, as its file under `app/pages` writes it; `tests/sitePages.test.ts` holds it against the files. */
export const SITE_PAGE_TEMPLATES: readonly string[] = SHAPES.map((shape) => shape.template)

const isChanging = (part: string) => part.startsWith('[') && part.endsWith(']')

/** A path's parts between the slashes; one slash at the end is none of them, as for the router. */
function partsOf(path: string): string[] {
  return path.replace(/\/$/, '').split('/').slice(1)
}

/** The changing parts of `parts` under `template`, or null where a fixed part differs. */
function valuesUnder(template: string, parts: string[]): string[] | null {
  const shape = partsOf(template)
  if (shape.length !== parts.length) return null
  const values: string[] = []
  for (const [i, part] of shape.entries()) {
    if (isChanging(part)) values.push(parts[i]!)
    else if (part !== parts[i]) return null
  }
  return values
}

/**
 * Whether `path` is the address of a page of this site: a path without
 * query or fragment, as an entry carries it.
 */
export function isSitePage(path: string): boolean {
  if (!path.startsWith('/')) return false
  // The successor's own query (`successorPath`) is no part of the page it names.
  const present = successorPath(path)?.split('?')[0] ?? path
  const parts = partsOf(present)
  return SHAPES.some((shape) => {
    const values = valuesUnder(shape.template, parts)
    return values !== null && (shape.params?.(values) ?? true)
  })
}
