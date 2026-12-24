/**
 * Which page a counted request belongs to.
 *
 * The classes follow `app/pages/**` and `server/routes/**`, one per kind of
 * page rather than one per address: the count says which parts of the site
 * are read, never which draft someone opened. A Land's draft pages add the
 * Land code, nothing more.
 *
 * Classification is structural, not a second router: `/entwuerfe/foo/bar`
 * classifies as a Bund draft and is kept out of the count by its 404, since
 * only 2xx and 304 responses count (`server/plugins/zaehlung.ts`).
 */
import type { LandCode } from '#shared/types'
import { LAND_CODES, LAND_SLUG } from '#shared/utils/laender'
import { anliegenKindOfSegment } from '#shared/utils/anliegen'
import { itemKindOfSegment } from '#shared/utils/procedureRoot'
import { VISION_GAPS_PATH, VISION_PATH, VISION_CHANGES_PATH } from '#shared/utils/visionAddress'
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
  WEGE_PATH,
} from '#shared/utils/levelPaths'

export const KLASSEN = [
  'start',
  // The levels' own pages, `/eu`, `/bund` and `/laender` (10.12.2026): what
  // each level holds, with the rows that end next. A class each, since each
  // is one page; the lists below them keep their classes.
  'ebene-eu',
  'ebene-bund',
  'ebene-laender',
  // The Bund's list of drafts, `/bund/entwuerfe` since 10.12.2026; until
  // then the one list of Bund and Länder at `/entwuerfe`, which redirects
  // now. The same key, so the series runs on.
  'entwuerfe',
  // The Länder's list, `/laender/alle`, and each Land's, `/laender/<slug>`
  // (10.12.2026), with no Land code: the count says which parts of the
  // site are read. Before, the Länder's drafts were listed under
  // `entwuerfe`.
  'entwuerfe-laender',
  'entwurf-bund',
  'entwurf-land',
  // The page of an item without a Ministerialentwurf,
  // `/entwuerfe/<gp>/<kind>/<nr>`, whatever the kind (vorlage, antrag,
  // ausschussantrag, …; decision 10 of 14.11.2026). The days before
  // 14.11.2026 counted these pages as `sonstige` and stay so.
  'vorlage-bund',
  // The page of a Grundsatzgesetz, `/bundesrecht/<year>/<nr>`: which Länder
  // drafts carry it out. The days before 11.12.2026 counted it as
  // `sonstige` and stay so.
  'grundsatzgesetz',
  // The page of a Landesgesetz without a draft in the register,
  // `/entwuerfe/<land>/lgbl/<year>/<nr>`, with no Land code, as the Länder's
  // lists. The days before 11.12.2026 counted it as `sonstige` and stay so.
  'landesgesetz',
  // The list of Anliegen an den Bund, `/anliegen` until 10.12.2026 and
  // `/bund/anliegen` since, under the same key; and the page of one,
  // `/anliegen/<gp>/<kind>/<nr>`, whatever the kind (Petition,
  // Bürgerinitiative, Volksbegehren). The days before 15.11.2026 counted
  // these pages as `sonstige` and stay so.
  'anliegen',
  'anliegen-gegenstand',
  'frist-kalender',
  // „EU-Recht in Österreich", `/eu-recht` (`EU_COUNTRY_PATH`), and every
  // act's page below it. Until 10.12.2026 the page also held the
  // Commission's open windows and the European Citizens' Initiatives,
  // counted here; since, they are pages of their own, `eu-vorhaben` and
  // `eu-anliegen`. The page kept its name and address, so its key.
  'eu-recht',
  // „Vorhaben der EU", `/eu/vorhaben` (10.12.2026): the Commission's open
  // windows. Before, a section of `/eu-recht`, counted there.
  'eu-vorhaben',
  // The European Citizens' Initiatives in collection, `/eu/anliegen`
  // (10.12.2026); before, a section of the EU's page, counted there.
  'eu-anliegen',
  // The page of an initiative of the Commission's portal,
  // `/eu-recht/initiative/<nr>` (step 3 of the EU cycle, 15.11.2026).
  'eu-initiative',
  // The page of a proposal of the Commission, `/eu-recht/vorschlag/<year>/<nr>`
  // (step 3 of the EU cycle, 15.11.2026). Four segments like an act's page,
  // so it is told apart by its path word before the act rule below.
  'eu-vorschlag',
  // The page of a European Citizens' Initiative,
  // `/eu-recht/buergerinitiative/<year>/<nr>` (step 5 of the EU cycle,
  // 15.11.2026). Four segments like an act's page, told apart by its path
  // word before the act rule below.
  'eu-buergerinitiative',
  'wege',
  // The EU's „Wege der Gesetzgebung“, `/eu-recht/wege` (16.11.2026): a page
  // of its own, so a class of its own, as each EU page added since
  // 15.11.2026. Back on `/wege` on 10.12.2026 (301 there), counted under
  // `wege` since; the class stays for the days counted before.
  'eu-wege',
  // The vision for lawmaking, `/vision` (23.12.2026), in the place of
  // `/datenlage`, and its second and third part (24.12.2026).
  'vision',
  'vision-luecken',
  'vision-aenderungen',
  // „Datenlage der Quellen“, `/datenlage`, until 23.12.2026; the class stays
  // for the days counted before.
  'datenlage',
  // How the monitor's comparisons are checked and how often they hold,
  // `/genauigkeit` (19.11.2026). Before, its figures stood on /datenlage.
  'genauigkeit',
  // „Begutachtung im Bund in Zahlen“, the conditions for taking part counted for
  // the period, `/zahlen` (28.11.2026).
  'zahlen',
  // What constitution and law require of a Begutachtung, `/rechtslage`
  // (29.11.2026); before, a step of `/datenlage`.
  'rechtslage',
  // The pages about the data behind the header's „Daten", `/daten` (29.11.2026).
  'daten',
  // The register of sources and licences, a page of its own since
  // 16.11.2026; before, a section of `/impressum`.
  'quellen',
  // The site search, `/suche` (17.11.2026); its term is never kept — the
  // count reads the path alone. Before, a 301 and not counted.
  'suche',
  // Every subscription and what its links do, `/abonnieren` (11.12.2026).
  'abonnieren',
  // The page of the next feedback workshop, `/workshop` (23.12.2026). Its
  // calendar file is not counted.
  'workshop',
  // Dissolved on 14.11.2026 (301 to /wege); the class stays for the days
  // counted before.
  'so-funktionierts',
  'ueber',
  'impressum',
  'datenschutz',
  // The page of these counts, `/zugriffe`; `/statistik` until 30.11.2026,
  // the days before stored it as `statistik` (`KLASSE_VORHER`).
  'zugriffe',
  // The page for feedback on the monitor itself, `/feedback` (30.11.2026).
  // Only the page is counted; the POST of an entry never is.
  'feedback',
  'feed',
  'kalender',
  'sonstige',
] as const

export type Klasse = (typeof KLASSEN)[number]

/**
 * Classes the day files name by an old key, read as today's: the same page
 * under a new address. A later page takes a key that stands here under
 * neither name, or its views would join this page's.
 */
export const KLASSE_VORHER: Readonly<Record<string, Klasse>> = { statistik: 'zugriffe' }

export interface Treffer {
  klasse: Klasse
  /** Only for `entwurf-land`. */
  land?: LandCode
}

const FIXED: Record<string, Klasse> = {
  '/': 'start',
  // `/entwuerfe` and `/anliegen` are 301s since 10.12.2026, never counted;
  // their pages are counted at their new addresses.
  [EU_PATH]: 'ebene-eu',
  [BUND_PATH]: 'ebene-bund',
  [LAENDER_PATH]: 'ebene-laender',
  [BUND_DRAFTS_PATH]: 'entwuerfe',
  [LAENDER_DRAFTS_PATH]: 'entwuerfe-laender',
  [BUND_ANLIEGEN_PATH]: 'anliegen',
  [EU_VORHABEN_PATH]: 'eu-vorhaben',
  [EU_COUNTRY_PATH]: 'eu-recht',
  [EU_ANLIEGEN_PATH]: 'eu-anliegen',
  [WEGE_PATH]: 'wege',
  [VISION_PATH]: 'vision',
  [VISION_GAPS_PATH]: 'vision-luecken',
  [VISION_CHANGES_PATH]: 'vision-aenderungen',
  '/genauigkeit': 'genauigkeit',
  '/zahlen': 'zahlen',
  '/rechtslage': 'rechtslage',
  '/daten': 'daten',
  '/quellen': 'quellen',
  '/suche': 'suche',
  '/abonnieren': 'abonnieren',
  '/workshop': 'workshop',
  '/ueber': 'ueber',
  '/impressum': 'impressum',
  '/datenschutz': 'datenschutz',
  '/zugriffe': 'zugriffe',
  '/feedback': 'feedback',
  '/feed.xml': 'feed',
  '/kalender.ics': 'kalender',
}

const LAND_BY_SLUG = new Map<string, LandCode>(LAND_CODES.map((code) => [LAND_SLUG[code], code]))

/**
 * Never a page: the API (a page's own calls and the browser's later ones),
 * Nuxt's bundle and error route, image transforms, fonts and the files under
 * `public/`. The sitemap is read by search engines alone.
 */
function isExcluded(path: string): boolean {
  return (
    path.startsWith('/api/') ||
    path === '/api' ||
    path.startsWith('/_nuxt/') ||
    path.startsWith('/__nuxt') ||
    path.startsWith('/_ipx/') ||
    path.startsWith('/fonts/') ||
    path.startsWith('/favicon') ||
    path === '/apple-touch-icon.png' ||
    path === '/robots.txt' ||
    path === '/og.png' ||
    path === '/sitemap.xml' ||
    path.endsWith('/_payload.json')
  )
}

/**
 * The class of a request path, or null when it is not counted at all.
 *
 * `path` is the normalised path (`normalisedPath`: decoded, lowercased, no
 * query). `contentType` decides only the remainder: an address no class
 * names counts as `sonstige` when it answered with an HTML page.
 */
export function klassifiziere(path: string, contentType?: string | null): Treffer | null {
  const p = path.length > 1 ? path.replace(/\/+$/, '') : path
  if (isExcluded(p)) return null

  const fixed = FIXED[p]
  if (fixed) return { klasse: fixed }

  const parts = p.split('/').slice(1)
  if (parts[0] === 'entwuerfe') {
    const rest = parts.slice(1)
    if (rest.at(-1) === 'frist.ics' && (rest.length === 2 || rest.length === 3)) return { klasse: 'frist-kalender' }
    // `/entwuerfe/<land>/lgbl/<year>/<nr>`: a Landesgesetz's own page.
    if (rest.length === 4 && rest[1] === 'lgbl' && LAND_BY_SLUG.has(rest[0]!)) return { klasse: 'landesgesetz' }
    // A Land's static directory wins over `[gp]/[inr]`, as in the router.
    if (rest.length === 2) {
      const land = LAND_BY_SLUG.get(rest[0]!)
      return land ? { klasse: 'entwurf-land', land } : { klasse: 'entwurf-bund' }
    }
    // `/entwuerfe/<id>`: a Bund draft without a Gegenstand at Parliament.
    if (rest.length === 1) return { klasse: 'entwurf-bund' }
    // `/entwuerfe/<gp>/<kind>/<nr>`: an item's own page, by the segments
    // the router knows (`itemKindOfSegment`) — the path is lowercased here.
    if (rest.length === 3 && itemKindOfSegment(rest[1]!) !== null) return { klasse: 'vorlage-bund' }
  }

  // A Grundsatzgesetz's page, `/bundesrecht/<year>/<nr>`.
  if (parts[0] === 'bundesrecht' && parts.length === 3) return { klasse: 'grundsatzgesetz' }

  // A Land's list, `/laender/<slug>`: a slug the router does not know is a
  // 404 and never counted. `/laender/alle` is fixed above.
  if (parts[0] === LAENDER_PATH.slice(1) && parts.length === 2) return { klasse: 'entwuerfe-laender' }

  // `/anliegen/<gp>/<kind>/<nr>`: an Anliegen's page, by the kind segments
  // the router knows (`anliegenKindOfSegment`), as for `vorlage-bund` — a
  // Petition an den Bundesrat's too, `/anliegen/BR/petition-bundesrat/<nr>`.
  if (parts[0] === 'anliegen' && parts.length === 4 && anliegenKindOfSegment(parts[2]!) !== null) {
    return { klasse: 'anliegen-gegenstand' }
  }

  // A proposal of the Commission: `/eu-recht/vorschlag/<year>/<nr>`.
  if (parts[0] === 'eu-recht' && parts.length === 4 && parts[1] === 'vorschlag') return { klasse: 'eu-vorschlag' }
  // A European Citizens' Initiative: `/eu-recht/buergerinitiative/<year>/<nr>`.
  if (parts[0] === 'eu-recht' && parts.length === 4 && parts[1] === 'buergerinitiative') return { klasse: 'eu-buergerinitiative' }
  // The EU map: „EU-Recht in Österreich“ above, one act's page `/eu-recht/<kind>/<year>/<number>` here.
  if (parts[0] === 'eu-recht' && parts.length === 4) return { klasse: 'eu-recht' }
  // An initiative of the Commission's portal: `/eu-recht/initiative/<nr>`.
  if (parts[0] === 'eu-recht' && parts.length === 3 && parts[1] === 'initiative') return { klasse: 'eu-initiative' }

  // Anything else with a file extension is a file, not a page.
  if (/\.[a-z0-9]{1,8}$/.test(p)) return null
  return contentType?.toLowerCase().startsWith('text/html') ? { klasse: 'sonstige' } : null
}
