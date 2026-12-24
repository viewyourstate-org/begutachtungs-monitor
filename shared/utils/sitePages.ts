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
 * - A Land draft of Niederösterreich is never a page here. The Land names
 *   its pages in words („NOe_KJHG_Aenderung1", „VO_NatSchG_Aenderung"),
 *   which cannot be told from a sentence somebody made up. Whoever reads
 *   such an entry sees its address, and names the draft in the rewrite if
 *   the concern needs it.
 * - A RIS record's page counts only with an id in one of the two formats
 *   RIS issues (`RIS_ISSUED_ID_RE`). The route itself takes any letters
 *   after `BEGUT_` (`RIS_ID_RE`).
 *
 * The page a reader met a 404 on is not one either, by definition.
 *
 * A MOVED PAGE STAYS ONE (10.12.2026). An entry written on a list before
 * it moved carries the old address (`/entwuerfe`); `MOVED_PAGES` keeps
 * it a page of the site. The record is separate from the list of
 * templates, which holds only the files under `app/pages`.
 *
 * HOW IT STAYS IN STEP WITH `app/pages`. `tests/sitePages.test.ts` holds
 * `SITE_PAGE_TEMPLATES` against the files there, so a new page fails the
 * test until it is listed here, and it finds each regex a page's
 * `validate` writes out in this file, so a Land's changed number format
 * fails it too. Where a page validates by a shared function, this file
 * calls the same one; only a proposal's and a citizens' initiative's year
 * is not held against today, as their pages do: four digits carry no words
 * either way.
 *
 * Pure module: the reading app imports it as it is.
 */
import type { LandCode } from '../types'
import { anliegenRootOf } from './anliegen'
import { euActCelex, euInitiativeId } from './eu'
import { GP_RE, parseInr } from './gp'
import { LAND_SLUG } from './laender'
import { LAND_ANTRAEGE_FOLLOWED } from './landAntraege'
import { WEGE_PATH } from './levelPaths'
import { movedPageSuccessor } from './movedPages'
import { itypOfKind } from './procedureRoot'

type Check = (segment: string) => boolean

const matches = (re: RegExp): Check => (segment) => re.test(segment)

/** A year and a number of a Gesetzblatt, as the pages of a law validate them. */
const isGazetteYear = matches(/^(?:19|20)\d{2}$/)
const isGazetteNumber = matches(/^[1-9]\d{0,3}$/)

/** A Landtag motion's id (`antragIdOf`), as its page validates it: lower case, digits and single hyphens, 80 at most. */
const isLandAntragId: Check = (segment) => segment.length <= 80 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(segment)

const isGp: Check = (segment) => GP_RE.test(segment.toUpperCase())
const isInr: Check = (segment) => parseInr(segment) !== null

/**
 * The two formats RIS issues for a Begutachtung's id: the file number
 * („BEGUT_COO_2026_100_2_1234567") and a GUID with underscores. Tighter
 * than the route's `RIS_ID_RE` on purpose (header).
 */
export const RIS_ISSUED_ID_RE = /^BEGUT_(?:COO_\d{4}_\d{1,4}_\d{1,3}_\d{1,9}|[0-9A-F]{8}_[0-9A-F]{4}_[0-9A-F]{4}_[0-9A-F]{4}_[0-9A-F]{12})$/

/**
 * A Land draft's number, as its page validates it. Null for
 * Niederösterreich: its numbers are page names in words (header).
 */
const LAND_DRAFT_NUMBER: Record<LandCode, RegExp | null> = {
  bgld: /^[0-9a-f]{32}$/,
  ktn: /^(?:\d{1,7}-(?:20\d{2}-)?\d{1,4}|v\d{1,6}|lt\d{1,3}-\d{1,3}-\d{1,4})$/,
  noe: null,
  ooe: /^(?:20\d{2}-\d{1,6}|v\d{1,9})$/,
  sbg: /^\d{1,9}$/,
  stmk: /^(?:1[78]-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
  t: /^(?:20\d{2}-\d{1,5}|v[0-9a-f]{32})$/,
  vbg: /^\d{4,10}$/,
  w: /^20\d{2}\d{3}$/,
}

interface PageShape {
  /** The route as its file under `app/pages` writes it: `/entwuerfe/[gp]/[inr]`. */
  template: string
  /**
   * Whether the changing parts, in the template's order, name a page. Absent
   * for a page without any; `null` for a route no address of which is taken
   * (Niederösterreich's drafts).
   */
  params?: ((values: string[]) => boolean) | null
}

/** One check per changing part, in order. */
const each = (...checks: Check[]) => (values: string[]) => values.every((value, i) => checks[i]!(value))

const LANDS = Object.keys(LAND_SLUG) as LandCode[]

const SHAPES: PageShape[] = [
  ...[
    '/', '/abonnieren', '/bund', '/bund/anliegen', '/bund/entwuerfe', '/daten', '/datenschutz', '/eu', '/eu/anliegen', '/eu/vorhaben',
    '/eu-recht', '/feedback', '/genauigkeit', '/impressum', '/laender', '/laender/alle', '/quellen', '/rechtslage', '/suche', '/ueber',
    '/vision', '/vision/aenderungen', '/vision/luecken', WEGE_PATH, '/workshop', '/zahlen', '/zugriffe',
  ].map((template) => ({ template })),
  /* A Land's list (10.12.2026): its slug, one of nine words of the site's own. */
  { template: '/laender/[land]', params: each((slug) => LANDS.some((land) => LAND_SLUG[land] === slug)) },
  {
    template: '/anliegen/[gp]/[kind]/[nr]',
    params: ([gp, kind, nr]) => anliegenRootOf(gp!.toUpperCase(), kind!.toLowerCase(), nr!) !== null,
  },
  { template: '/bundesrecht/[year]/[number]', params: each(isGazetteYear, isGazetteNumber) },
  { template: '/entwuerfe/[id]', params: each(matches(RIS_ISSUED_ID_RE)) },
  { template: '/entwuerfe/[gp]/[inr]', params: each(isGp, isInr) },
  { template: '/entwuerfe/[gp]/[kind]/[inr]', params: each(isGp, (kind) => itypOfKind(kind.toLowerCase()) !== null, isInr) },
  ...LANDS.flatMap((land): PageShape[] => {
    const number = LAND_DRAFT_NUMBER[land]
    return [
      { template: `/entwuerfe/${LAND_SLUG[land]}/[id]`, params: number ? each(matches(number)) : null },
      { template: `/entwuerfe/${LAND_SLUG[land]}/lgbl/[year]/[nr]`, params: each(isGazetteYear, isGazetteNumber) },
      // A Landtag motion's page (19.12.2026), for the Länder whose motions are followed.
      ...(LAND_ANTRAEGE_FOLLOWED.includes(land) ? [{ template: `/entwuerfe/${LAND_SLUG[land]}/antrag/[id]`, params: each(isLandAntragId) }] : []),
    ]
  }),
  { template: '/eu-recht/[kind]/[year]/[number]', params: ([kind, year, number]) => euActCelex(kind!, year!, number!) !== null },
  { template: '/eu-recht/buergerinitiative/[year]/[number]', params: each(matches(/^\d{4}$/), matches(/^[1-9]\d{0,5}$/)) },
  { template: '/eu-recht/initiative/[id]', params: each((id) => euInitiativeId(id) !== null) },
  { template: '/eu-recht/vorschlag/[year]/[number]', params: each(matches(/^\d{4}$/), matches(/^[1-9]\d{0,3}$/)) },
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
  if (movedPageSuccessor(path) !== null) return true
  const parts = partsOf(path)
  return SHAPES.some((shape) => {
    const values = valuesUnder(shape.template, parts)
    if (values === null) return false
    return shape.params === undefined ? true : shape.params !== null && shape.params(values)
  })
}
