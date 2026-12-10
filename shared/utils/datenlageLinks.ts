/**
 * Where an opened source or step of `/datenlage` leads (03.12.2026): the
 * pages that hold the neighbouring facts of the same source or step.
 * `/quellen` (the licence), `/rechtslage` (what the law requires) and the
 * lists of drafts are keyed by the same sources; `/genauigkeit` measures
 * the monitor's own comparisons, which two steps are about.
 *
 * ONE MAPPING, IN DATA, every target an anchor the other page defines:
 *  - a source's place on `/quellen` is its level's SECTION (`#bund`,
 *    `#laender`), never an entry: the page has entries for some Länder
 *    only (Wien, Tirol's Verordnungen, the Länder without a licence), and
 *    mapping a Land to one of them would be a guess about its licence;
 *  - on `/rechtslage` the Bund's block (`RECHTSLAGE_ANCHOR.bund`) and each
 *    Land's own block, which carries the Land's slug (`RECHTSLAGE_LAENDER`);
 *  - its drafts: its level's list, the Bund's (`/bund/entwuerfe`) or the Land's own
 *    (`/laender/salzburg`), since the lists were split by level
 *    (10.12.2026; until then the mixed list with that source alone chosen,
 *    `?quellen=`).
 *  - a step's chapters of `/genauigkeit` (`genauigkeitArten`), each read
 *    against its own text: „Textgegenüberstellung" is measured by the
 *    Textgegenüberstellung of the Ministerium, the whole Paragraph checked
 *    against it, and a Land's Textgegenüberstellung; „Texte" by the two comparisons of
 *    the versions, the Bund's and a Land's. „Weg" and „Kundmachung" link
 *    no chapter: their counts stand at their cells.
 *
 * Each link is named by where it lands, in words the site already has: the
 * pages' titles (`DATEN_TITLE_DE`), the lists' names („Entwürfe des
 * Bundes", „Entwürfe des Landes Salzburg"), the chapters' and the table's
 * headings.
 *
 * Pure module; `tests/datenlageLinks.test.ts` holds every target against
 * the constant that defines it.
 */
import { ANLIEGEN_KIND_LABEL } from './anliegen'
import type { AnliegenKind } from '../types'
import { DATEN_PAGES, DATEN_TITLE_DE } from './daten'
import type { DatenlageSourceKey, DatenlageStep } from './datenlage'
import { GENAUIGKEIT_PATH, genauigkeitArten } from './genauigkeit'
import { LAND_SLUG } from './laender'
import { EU_PAGE_TITLE_DE } from './eu'
import { BUND_ANLIEGEN_PATH, BUND_DRAFTS_PATH, EU_ANLIEGEN_PATH, EU_COUNTRY_PATH, landListNameDe, landListPath } from './levelPaths'
import { PAGE_NAME_DE } from './pageNames'
import { BUND_ADDRESS_LIST, landAddressList, type SourceAddress } from './quellenAdressen'
import { RECHTSLAGE_ANCHOR, RECHTSLAGE_PATH } from './rechtslage'

export interface DatenlageLink {
  label: string
  href: string
}

/**
 * A sentence with one link in it, cut around the link so the component
 * links the name without retyping the words: the shape of
 * `datenlageBedarfIntro` and, since 05.12.2026, of the step „Archiv"'s
 * `keptByMonitor`.
 */
export interface DatenlageLinkedText {
  before: string
  link: DatenlageLink
  after: string
}

/**
 * A plain sentence or a linked one, in the one shape a template renders:
 * a plain sentence is all `before`, with no link.
 */
export function datenlageTextParts(text: string | DatenlageLinkedText): { before: string; link: DatenlageLink | null; after: string } {
  return typeof text === 'string' ? { before: text, link: null, after: '' } : text
}

/**
 * The section „Hosting" of the privacy policy, `app/pages/datenschutz.vue`,
 * named as `/ueber` links it: where the server's daily copy of the Länder's
 * lists stands, and what it leaves out (05.12.2026). `shared/` cannot
 * import from `app/`, so the path is written as the page has it;
 * `tests/datenlageLinks.test.ts` holds the anchor against the page.
 */
export const DATENSCHUTZ_HOSTING_LINK: DatenlageLink = { label: 'Datenschutzerklärung', href: '/datenschutz#hosting' }

/** A source's list of drafts: its address and its name. */
function draftsListOf(source: DatenlageSourceKey): DatenlageLink {
  return source === 'bund'
    ? { label: PAGE_NAME_DE[BUND_DRAFTS_PATH], href: BUND_DRAFTS_PATH }
    : { label: landListNameDe(source), href: landListPath(source) }
}

const QUELLEN_PATH = DATEN_PAGES.find((page) => page.title === DATEN_TITLE_DE.quellen)!.path

/** The sections of `/quellen`, by level, and the EU's: `app/pages/quellen.vue`. */
export const QUELLEN_SECTION = { bund: 'bund', laender: 'laender', eu: 'eu' } as const

/** A source's neighbours, in the order of the row: its drafts, its law, its licence. */
export function datenlageSourceLinks(source: DatenlageSourceKey): DatenlageLink[] {
  const bund = source === 'bund'
  return [
    draftsListOf(source),
    { label: DATEN_TITLE_DE.rechtslage, href: `${RECHTSLAGE_PATH}#${bund ? RECHTSLAGE_ANCHOR.bund : LAND_SLUG[source]}` },
    { label: DATEN_TITLE_DE.quellen, href: `${QUELLEN_PATH}#${bund ? QUELLEN_SECTION.bund : QUELLEN_SECTION.laender}` },
  ]
}

/**
 * A source's own pages (05.12.2026), before its neighbours in an opened
 * row: the Bund's two lists, a Land's list and its other systems, each
 * under the name `/quellen` gives it (`quellenAdressen.ts`).
 */
export function datenlageSourceAddresses(source: DatenlageSourceKey): readonly SourceAddress[] {
  return source === 'bund' ? BUND_ADDRESS_LIST : landAddressList(source)
}

/** The chapters of `/genauigkeit` that measure a step, by their ids. */
export const DATENLAGE_STEP_CHAPTERS: Partial<Record<DatenlageStep, readonly string[]>> = {
  tgu: ['gegenueberstellung', 'lesefassung', 'land-gegenueberstellung'],
  texts: ['stationen', 'land-stationen'],
}

/**
 * What an opened step links: the chapters that measure it, under the
 * page's title, each by its heading.
 */
export function datenlageStepLinks(step: DatenlageStep): { genauigkeit: { title: string; chapters: DatenlageLink[] } | null } {
  const arten = genauigkeitArten()
  const chapters = (DATENLAGE_STEP_CHAPTERS[step] ?? []).map((id) => {
    const art = arten.find((a) => a.id === id)
    if (!art) throw new Error(`no chapter ${id} on ${GENAUIGKEIT_PATH}`)
    return { label: art.heading, href: `${GENAUIGKEIT_PATH}#${art.id}` }
  })
  return {
    genauigkeit: chapters.length ? { title: DATEN_TITLE_DE.genauigkeit, chapters } : null,
  }
}

/**
 * The row of „Entwürfe der EU" (03.12.2026): „EU-Recht in Österreich"
 * (`EU_COUNTRY_PATH` since 10.12.2026, the page its name names), and the
 * EU's section of `/quellen`, where the licences of the portal and of
 * EUR-Lex stand.
 */
export function datenlageEuLinks(): DatenlageLink[] {
  return [
    { label: EU_PAGE_TITLE_DE, href: EU_COUNTRY_PATH },
    { label: DATEN_TITLE_DE.quellen, href: `${QUELLEN_PATH}#${QUELLEN_SECTION.eu}` },
  ]
}

/**
 * The list of `/bund/anliegen` narrowed to one kind, as `/wege` links its rows
 * (`anliegenListHref`, `anliegenListAllHref` in `app/utils/wege.ts`, which
 * `shared/` cannot import; `tests/datenlageLinks.test.ts` holds the two
 * together): the kinds of which hardly one is open on a given day without
 * „Nur offene" (`&alle=1`).
 */
const ANLIEGEN_ALL: readonly AnliegenKind[] = ['volksbegehren', 'petition-bundesrat']

/**
 * The EU's Anliegen page, which lists the European Citizens' Initiatives,
 * by the list's heading (`EU_ECI_LIST_DE.heading`, in `app/`) and the
 * page's address (`EU_BUERGERINITIATIVEN_HREF`); the test holds them.
 */
export const DATENLAGE_ECI_LINK: DatenlageLink = {
  label: 'Jetzt unterstützbar: Europäische Bürgerinitiativen',
  href: EU_ANLIEGEN_PATH,
}

/**
 * Where an opened row of the table „Anliegen" leads (03.12.2026): a kind of
 * the Bund to its list on `/bund/anliegen`, named by the list's tab; the
 * European Citizens' Initiative to the EU's Anliegen page. The Länder and the
 * petition to the European Parliament have no page of the monitor: none.
 */
export function datenlageAnliegenLinks(row: string): DatenlageLink[] {
  if (row === 'eci') return [DATENLAGE_ECI_LINK]
  const kind = (Object.keys(ANLIEGEN_KIND_LABEL) as AnliegenKind[]).find((k) => k === row)
  if (!kind) return []
  return [{ label: ANLIEGEN_KIND_LABEL[kind].many, href: `${BUND_ANLIEGEN_PATH}?art=${kind}${ANLIEGEN_ALL.includes(kind) ? '&alle=1' : ''}` }]
}
