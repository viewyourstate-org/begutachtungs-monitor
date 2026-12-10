/**
 * The site's levels as the header orders them, EU · Bund · Länder, and the
 * addresses of their list pages (10.12.2026). The header said what a page
 * lists („Entwürfe", „Anliegen", „EU-Recht"); it now says whose lawmaking
 * it is, top down, the way a law travels from the EU draft to the Länder.
 * The pages of one draft, law or Anliegen keep their addresses, so
 * `levelOfPath` maps them to the level whose label is current there.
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
import { LAND_CODES, LAND_NAME, LAND_SLUG, parseSourceList } from './laender'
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

export const BUND_PATH = '/bund'
export const BUND_ANLIEGEN_PATH = '/bund/anliegen'
export const LAENDER_PATH = '/laender'
export const EU_PATH = '/eu'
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

/** The two halves of the EU's and the Bund's list pages. */
export type LevelPart = 'entwuerfe' | 'anliegen'

export const LEVEL_PART_LABEL_DE: Record<LevelPart, string> = {
  entwuerfe: 'Entwürfe',
  anliegen: 'Anliegen',
}

const LEVEL_PART_PATH: Record<'eu' | 'bund', Record<LevelPart, string>> = {
  eu: { entwuerfe: EU_PATH, anliegen: EU_ANLIEGEN_PATH },
  bund: { entwuerfe: BUND_PATH, anliegen: BUND_ANLIEGEN_PATH },
}

/** The address of one half of a level's list: `levelPartPath('bund', 'anliegen')` → `/bund/anliegen`. */
export function levelPartPath(level: 'eu' | 'bund', part: LevelPart): string {
  return LEVEL_PART_PATH[level][part]
}

/** The level list pages' names, by address. */
export const LEVEL_PAGE_NAME_DE = {
  [BUND_PATH]: 'Entwürfe des Bundes',
  [BUND_ANLIEGEN_PATH]: ANLIEGEN_SECTION_DE,
  [LAENDER_PATH]: 'Entwürfe der Länder',
  // The EU's own page, the Commission's open windows; the list calls its
  // rows „Vorhaben" (10.12.2026). „EU-Recht in Österreich" is `EU_COUNTRY_PATH`.
  [EU_PATH]: 'Vorhaben der EU',
  [EU_ANLIEGEN_PATH]: 'Anliegen an die EU',
} as const

/** A Land's list page's name: „Entwürfe des Landes Salzburg". */
export function landListNameDe(land: LandCode): string {
  return `Entwürfe des Landes ${LAND_NAME[land]}`
}

/**
 * The back link on top of a Bund page of one draft, motion or law, and of
 * its loading skeleton (10.12.2026): the Bund's list, by its name, since
 * „Alle Entwürfe" no longer names one list of Bund and Länder.
 */
export const BUND_BACK_DE = { to: BUND_PATH, label: 'Alle Entwürfe des Bundes' } as const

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
  if (!sources || sources.includes('bund')) return BUND_PATH
  const lands = sources.filter((s): s is LandCode => s !== 'bund')
  return lands.length === 1 ? landListPath(lands[0]!) : LAENDER_PATH
}

/** The old list of drafts; its pages of one draft or law keep their addresses below it. */
const DRAFTS_PATH = '/entwuerfe'
/** The Bund's consolidated laws (`/bundesrecht/2026/5`). */
const BUNDESRECHT_PATH = '/bundesrecht'

/** `path` is `base` or an address below it. */
function isAtOrBelow(path: string, base: string): boolean {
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
  if (isAtOrBelow(p, '/wege')) return 'wege'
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
