/**
 * The site's levels as the header orders them, EU · Bund · Länder, and the
 * addresses of their pages (10.12.2026). The header said what a page
 * lists („Entwürfe", „Anliegen", „EU-Recht"); it now says whose lawmaking
 * it is, top down, the way a law travels from the EU draft to the Länder.
 * The pages of one draft, law or Anliegen keep their addresses, so
 * `levelOfPath` maps them to the level whose label is current there.
 *
 * A LEVEL'S ADDRESS IS ITS OWN PAGE, the lists one step below (10.12.2026,
 * the same day): `/bund`, `/eu` and `/laender` name each of the level's
 * pages, explain it in a sentence and show the rows that end next; the
 * lists stand at `/bund/entwuerfe`, `/eu/vorhaben` and `/laender/alle`.
 * For a few hours the level's address was its first list, with link rows
 * under the lists' intros to the others; the Anliegen were too hidden that
 * way (`docs/decisions/ui.md`).
 *
 * The words „EU", „Bund", „Länder" stay in `levels.ts`, the page names of
 * the Anliegen and the EU in their light modules; this module only reads
 * them. German copy lives here, beside the keys, so a second language can
 * replace it without touching a page.
 *
 * Pure module (auto-imported; vitest imports it relatively).
 */
import type { LandCode } from '../types'
import { ANLIEGEN_PATH, ANLIEGEN_SECTION_DE } from './anliegen'
import { EU_BASE_PATH } from './eu'
import { LAND_CODES, LAND_DRAFTS_CLOSED, LAND_NAME, LAND_SLUG, parseSourceList } from './laender'
import { EU_BAR_LABEL_DE, LEVEL_LABEL_DE } from './levels'

export type SiteLevel = 'eu' | 'bund' | 'laender'

/** The levels top down: the header's order. */
export const SITE_LEVELS: readonly SiteLevel[] = ['eu', 'bund', 'laender']

/** A level's label in the header. */
export const SITE_LEVEL_LABEL_DE: Record<SiteLevel, string> = {
  eu: EU_BAR_LABEL_DE,
  bund: LEVEL_LABEL_DE.bund,
  laender: LEVEL_LABEL_DE.land,
}

/** The levels' own pages: what each holds, with the rows that end next. */
export const BUND_PATH = '/bund'
export const LAENDER_PATH = '/laender'
export const EU_PATH = '/eu'

/**
 * The page of ways, „Wege der Gesetzgebung": the EU's, the Bund's and the
 * Länder's (10.12.2026; the EU's stood at `/eu-recht/wege` from
 * 16.11.2026, now a 301 here). Beside the levels' pages: the header links
 * it after them, and shared code names it too (`levelOfPath`,
 * `MOVED_PAGES`, `PAGE_NAME_DE`).
 */
export const WEGE_PATH = '/wege'

/** A level's page, by its level: the header's links. */
export const SITE_LEVEL_PATH: Readonly<Record<SiteLevel, string>> = { eu: EU_PATH, bund: BUND_PATH, laender: LAENDER_PATH }

/** The Bund's list of drafts and laws: what was `/entwuerfe`. */
export const BUND_DRAFTS_PATH = '/bund/entwuerfe'
export const BUND_ANLIEGEN_PATH = '/bund/anliegen'
/**
 * Every Land's drafts in one list, beside each Land's (`landListPath`).
 * No Land's slug is `alle` (`tests/levelPaths.test.ts`), so the static
 * page never shadows a Land.
 */
export const LAENDER_DRAFTS_PATH = '/laender/alle'
/** „Vorhaben der EU": the Commission's open feedback windows. */
export const EU_VORHABEN_PATH = '/eu/vorhaben'
export const EU_ANLIEGEN_PATH = '/eu/anliegen'
/**
 * „EU-Recht in Österreich" (10.12.2026): the page of the lists of the EU's
 * law in this country, the directives to transpose, the acts drafts carry
 * out and the acts drafts only restate. They count drafts of the Bund and
 * of the Länder, so they belong to no one level; a link to one of them is
 * built from this address, never from `EU_PATH`. The EU's base, where the
 * page stood under the same name before the header was by level.
 */
export const EU_COUNTRY_PATH = EU_BASE_PATH

/** A Land's list page: `/laender/salzburg`. */
export function landListPath(land: LandCode): string {
  return `${LAENDER_PATH}/${LAND_SLUG[land]}`
}

/** The Land of a list page's slug (`salzburg` → `sbg`); null for anything else. */
export function landOfListSlug(slug: string): LandCode | null {
  return LAND_CODES.find((land) => LAND_SLUG[land] === slug) ?? null
}

/**
 * The levels' list pages' names, by address. A level's own page is named
 * by the level's word (`SITE_LEVEL_LABEL_DE`).
 */
export const LEVEL_PAGE_NAME_DE = {
  [BUND_DRAFTS_PATH]: 'Entwürfe des Bundes',
  [BUND_ANLIEGEN_PATH]: ANLIEGEN_SECTION_DE,
  [LAENDER_DRAFTS_PATH]: 'Entwürfe der Länder',
  // The Commission's open windows; the list calls its rows „Vorhaben"
  // (10.12.2026). „EU-Recht in Österreich" is `EU_COUNTRY_PATH`.
  [EU_VORHABEN_PATH]: 'Vorhaben der EU',
  [EU_ANLIEGEN_PATH]: 'Anliegen an die EU',
} as const

/**
 * The same lists' names under their level's own heading (11.12.2026): on
 * the level's page, on `/wege` and on `/suche` the heading „Bund", „EU" or
 * „Länder" stands right above, so the list says only what it holds. A name
 * that stands alone (the page's H1, its title, a back link, „Alle …")
 * keeps the full one (`LEVEL_PAGE_NAME_DE`).
 */
export const LEVEL_SECTION_NAME_DE = {
  [BUND_DRAFTS_PATH]: 'Entwürfe',
  [BUND_ANLIEGEN_PATH]: 'Anliegen',
  [LAENDER_DRAFTS_PATH]: 'Entwürfe',
  [EU_VORHABEN_PATH]: 'Vorhaben',
  [EU_ANLIEGEN_PATH]: 'Anliegen',
} as const satisfies Record<keyof typeof LEVEL_PAGE_NAME_DE, string>

/**
 * The Länder's Anliegen under „Länder" on `/wege` (11.12.2026): the ways
 * people take to a Landtag themselves. The monitor follows none of them,
 * so no list stands behind the name yet; the word is the one the other
 * levels use (`LEVEL_SECTION_NAME_DE`), until a list of its own takes it.
 */
export const LAENDER_ANLIEGEN_SECTION_DE = LEVEL_SECTION_NAME_DE[BUND_ANLIEGEN_PATH]

/**
 * The back link on top of a level's list pages, „EU-Recht in Österreich"
 * included, and its Anliegen (10.12.2026): the level's page, by the
 * level's word („← Bund").
 */
export function levelBackDe(level: SiteLevel): { to: string; label: string } {
  return { to: SITE_LEVEL_PATH[level], label: SITE_LEVEL_LABEL_DE[level] }
}

/** A Land's list page's name: „Entwürfe des Landes Salzburg", or by its laws, which come from RIS, where the Land's drafts are not read. */
export function landListNameDe(land: LandCode): string {
  return `${LAND_DRAFTS_CLOSED.includes(land) ? 'Gesetze' : 'Entwürfe'} des Landes ${LAND_NAME[land]}`
}

/**
 * The back link on top of a Bund page of one draft, motion or law, and of
 * its loading skeleton (10.12.2026): the Bund's list, by its name, since
 * „Alle Entwürfe" no longer names one list of Bund and Länder.
 */
export const BUND_BACK_DE = { to: BUND_DRAFTS_PATH, label: `Alle ${LEVEL_PAGE_NAME_DE[BUND_DRAFTS_PATH]}` } as const

/** The back link on top of a Land's page of one draft or law: „Alle Entwürfe des Landes Salzburg". */
export function landBackDe(land: LandCode): { to: string; label: string } {
  return { to: landListPath(land), label: `Alle ${landListNameDe(land)}` }
}

/**
 * Where an old shared link's choice of sources leads (10.12.2026): the
 * mixed list took `?quellen=bund,sbg`, and its address now redirects to
 * the Bund's list with its query, so the Bund's list sends a link that
 * still carries `quellen` on to the level the sources name. With the Bund
 * among them, or a value that names no source, the Bund's list; Länder
 * alone, one Land's list for exactly one, the Länder's for several.
 * Takes the parameter's value (`SOURCE_PARAM`, its first where repeated).
 */
export function listPathOfSources(value: string | null | undefined): string {
  const sources = parseSourceList(value)
  if (!sources || sources.includes('bund')) return BUND_DRAFTS_PATH
  const lands = sources.filter((s): s is LandCode => s !== 'bund')
  return lands.length === 1 ? landListPath(lands[0]!) : LAENDER_DRAFTS_PATH
}

/** The old list of drafts; its pages of one draft or law keep their addresses below it. */
const DRAFTS_PATH = '/entwuerfe'
/** The Bund's consolidated laws (`/bundesrecht/2026/5`). */
const BUNDESRECHT_PATH = '/bundesrecht'

/** `path` is `base` or an address below it: where a header label is current (`levelOfPath`, `AppHeader`). */
export function isAtOrBelow(path: string, base: string): boolean {
  return path === base || path.startsWith(`${base}/`)
}

/** `path` lies strictly below `base`: at least one further segment. */
function isBelow(path: string, base: string): boolean {
  return path.startsWith(`${base}/`) && path.length > base.length + 1
}

/**
 * Which header label is current on a path: a level, „Wege", or none (the
 * homepage, `/daten` and its pages, the search, the legal pages, and the
 * bare old list addresses, which redirect). Query, hash and trailing
 * slashes are ignored.
 */
export function levelOfPath(path: string): SiteLevel | 'wege' | null {
  const p = path.replace(/[?#].*$/, '').replace(/\/+$/, '') || '/'

  // One page of ways since 10.12.2026; the EU's, `/eu-recht/wege`, redirects there.
  if (isAtOrBelow(p, WEGE_PATH)) return 'wege'
  if (isAtOrBelow(p, EU_PATH) || isAtOrBelow(p, EU_BASE_PATH)) return 'eu'
  if (isAtOrBelow(p, LAENDER_PATH)) return 'laender'
  if (LAND_CODES.some((land) => isAtOrBelow(p, `${DRAFTS_PATH}/${LAND_SLUG[land]}`))) return 'laender'
  if (
    isAtOrBelow(p, BUND_PATH) ||
    isBelow(p, DRAFTS_PATH) ||
    isBelow(p, ANLIEGEN_PATH) ||
    isBelow(p, BUNDESRECHT_PATH)
  ) {
    return 'bund'
  }
  return null
}
