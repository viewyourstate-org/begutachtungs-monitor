/**
 * Which page a counted request belongs to.
 *
 * The classes follow `app/pages/**` and `server/routes/**`, one per kind of
 * page rather than one per address: the count says which parts of the site
 * are read, never which draft someone opened. A Land's draft pages add the
 * Land code, nothing more.
 *
 * Classification is structural, not a second router: `/bund/entwuerfe/foo/bar`
 * classifies as a Bund draft and is kept out of the count by its 404, since
 * only 2xx and 304 responses count (`server/plugins/zaehlung.ts`).
 *
 * THE KEYS OUTLIVE THE ADDRESSES. The pages of one thing moved below their
 * levels on 25.12.2026 (`pagePaths.ts`); each kept its class, so every
 * series runs on, and a former address answers 301, which never counts.
 */
import type { LandCode } from '#shared/types'
import { LAND_CODES, LAND_SLUG } from '#shared/utils/laender'
import { bundPageKindOf, euPageKindOf, landPageKindOf } from '#shared/utils/pagePaths'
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
  // `/bund/<kind>/<gp>/<nr>`, whatever the kind (vorlagen, antraege,
  // ausschussantraege, …; decision 10 of 14.11.2026), and a Landtag
  // motion's (`landTreffer`). The days before
  // 14.11.2026 counted these pages as `sonstige` and stay so.
  'vorlage-bund',
  // The page of a Grundsatzgesetz, `/bund/gesetze/<year>/<nr>`: which Länder
  // drafts carry it out. The days before 11.12.2026 counted it as
  // `sonstige` and stay so.
  'grundsatzgesetz',
  // The page of a Landesgesetz without a draft in the register,
  // `/laender/<land>/gesetze/<year>/<nr>`, with no Land code, as the Länder's
  // lists. The days before 11.12.2026 counted it as `sonstige` and stay so.
  'landesgesetz',
  // The list of Anliegen an den Bund, `/anliegen` until 10.12.2026 and
  // `/bund/anliegen` since, under the same key; and the page of one,
  // `/bund/<kind>/<gp>/<nr>`, whatever the kind (petitionen,
  // buergerinitiativen, volksbegehren, bundesratspetitionen). The days before 15.11.2026 counted
  // these pages as `sonstige` and stay so.
  'anliegen',
  'anliegen-gegenstand',
  'frist-kalender',
  // „EU-Recht in Österreich", `/eu-recht` (`EU_COUNTRY_PATH`), and every
  // act's page, `/eu/<kind>/<year>/<nr>`. Until 10.12.2026 the page also held the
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
  // `/eu/initiativen/<nr>` (step 3 of the EU cycle, 15.11.2026).
  'eu-initiative',
  // The page of a proposal of the Commission, `/eu/vorschlaege/<year>/<nr>`
  // (step 3 of the EU cycle, 15.11.2026).
  'eu-vorschlag',
  // The page of a European Citizens' Initiative,
  // `/eu/buergerinitiativen/<year>/<nr>` (step 5 of the EU cycle, 15.11.2026).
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
  // An address that has gone away answers 301 (`successorPath`) and is never
  // counted; its page is, at its present address and under the same key.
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

/** `/bund/<word>/…`: `rest` is what stands behind the word. */
function bundTreffer(word: string, rest: readonly string[]): Treffer | null {
  const kind = bundPageKindOf(word)
  switch (kind) {
    case null:
      return null
    case 'entwurf':
      // `<gp>/<nr>`, or the RIS id alone for a draft without a Gegenstand at Parliament; the calendar file below either.
      if (rest.at(-1) === 'frist.ics') return rest.length === 2 || rest.length === 3 ? { klasse: 'frist-kalender' } : null
      return rest.length === 1 || rest.length === 2 ? { klasse: 'entwurf-bund' } : null
    case 'gesetz':
      return rest.length === 2 ? { klasse: 'grundsatzgesetz' } : null
    // The Bundesrat has no period, so its petitions' number stands alone.
    case 'petition-bundesrat':
      return rest.length === 1 ? { klasse: 'anliegen-gegenstand' } : null
    case 'petition':
    case 'buergerinitiative':
    case 'volksbegehren':
      return rest.length === 2 ? { klasse: 'anliegen-gegenstand' } : null
    // An item's own page, whatever its kind.
    default:
      return rest.length === 2 ? { klasse: 'vorlage-bund' } : null
  }
}

/** `/laender/<slug>/…`: the Land's list, or a page below it. `/laender/alle` is fixed. */
function landTreffer(slug: string, rest: readonly string[]): Treffer | null {
  // A slug the router does not know is a 404 and never counted.
  if (!rest.length) return { klasse: 'entwuerfe-laender' }
  const land = LAND_BY_SLUG.get(slug)
  const kind = landPageKindOf(rest[0]!)
  if (!land || !kind) return null
  if (kind === 'entwurf' && rest.length === 2) return { klasse: 'entwurf-land', land }
  if (kind === 'entwurf' && rest.length === 3 && rest[2] === 'frist.ics') return { klasse: 'frist-kalender' }
  if (kind === 'gesetz' && rest.length === 3) return { klasse: 'landesgesetz' }
  // A Landtag motion's page has no class of its own: it has counted with the Bund's Vorlagen and motions since
  // it was made (19.12.2026), when both addresses read `…/antrag/<nr>`, and goes on doing so.
  if (kind === 'antrag' && rest.length === 2) return { klasse: 'vorlage-bund' }
  return null
}

/** `/eu/<word>/…`: one act's page counts with „EU-Recht in Österreich", as it did below that address. */
function euTreffer(word: string, rest: readonly string[]): Treffer | null {
  const kind = euPageKindOf(word)
  if (!kind) return null
  if (kind === 'initiative') return rest.length === 1 ? { klasse: 'eu-initiative' } : null
  if (rest.length !== 2) return null
  return { klasse: kind === 'vorschlag' ? 'eu-vorschlag' : kind === 'buergerinitiative' ? 'eu-buergerinitiative' : 'eu-recht' }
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

  // The pages of one thing, by level and path word (`pagePaths.ts`). A word
  // the router does not know, or another depth, is left to `sonstige`.
  const [level, second, ...rest] = p.split('/').slice(1)
  const treffer = second === undefined
    ? null
    : level === BUND_PATH.slice(1) ? bundTreffer(second, rest) : level === LAENDER_PATH.slice(1) ? landTreffer(second, rest) : level === EU_PATH.slice(1) ? euTreffer(second, rest) : null
  if (treffer) return treffer

  // Anything else with a file extension is a file, not a page.
  if (/\.[a-z0-9]{1,8}$/.test(p)) return null
  return contentType?.toLowerCase().startsWith('text/html') ? { klasse: 'sonstige' } : null
}
