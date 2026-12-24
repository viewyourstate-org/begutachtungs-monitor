/**
 * Where the monitor's sources stand on the web (05.12.2026): the official
 * pages a reader can open to see a source for themselves, each under the
 * name the site gives it. ONE home for each address: `/quellen` reads the
 * Länder's and the EU's from here, and an opened row of `/datenlage` links
 * its source with them (`DatenlageSheetRow.sources`).
 *
 * Only pages of a source: no licence deed and no terms of use (those are
 * `/quellen`'s matter and stay there).
 *
 * The names:
 *  - a Land's are what `/quellen` prints in its entries (the host, or the
 *    system's name where the host would not say it: PALLAST, the Landtag's
 *    systems, Tirol's Informationsregister). `/quellen` reads `label` as
 *    the link's text, so a label here is a word of that page's sentences;
 *  - the EU's are the names `/quellen` gives the sources in its entries'
 *    headings. There the link's text is a word of the sentence („vom
 *    Portal", „vom Register") and stays in the template; only the address
 *    comes from here;
 *  - the Anliegen's petition pages are the hosts, as `/wege` names them
 *    (moved here from `app/utils/wege.ts`, 05.12.2026);
 *  - the Bund's are the hosts, as the site names them as a source
 *    („ris.bka.gv.at" under a document list, „parlament.gv.at" on
 *    `/quellen`). Their addresses are the two lists `/zahlen` counts from,
 *    which it reads from here (05.12.2026).
 *
 * A Land's `drafts` is the list its reader reads first (`listUrl` in
 * `server/utils/laender/sources.ts`; `tests/quellenAdressen.test.ts` holds
 * the hosts together), `landtag` a second system read for it, the
 * Landtag's, and `verordnungen` where Tirol's Verordnungsentwürfe come from.
 * An address in `CLOSED_SOURCES` (`closedSources.ts`) is linked and not
 * read: Tirol's `landtag` (15.12.2026), Niederösterreich's and Wien's, and
 * Kärnten's `drafts` (24.12.2026). `/datenlage` still links it, where its
 * cells say what stands there; `/quellen` names it as no source.
 *
 * Pure module (auto-imported; vitest imports it relatively).
 */
import type { LandCode } from '../types'

export interface SourceAddress {
  /** The name the site gives the address. */
  readonly label: string
  /** An `https:` address of the source's own. */
  readonly href: string
}

export interface LandAddresses {
  readonly drafts: SourceAddress
  readonly landtag?: SourceAddress
  readonly verordnungen?: SourceAddress
}

/**
 * The Bund's two lists of drafts: the RIS's Begutachtungsentwürfe, where
 * every draft stands, and Parliament's Ministerialentwürfe, where the
 * Gesetzesentwürfe stand too. Named since 05.12.2026, so `/zahlen` reads
 * each list's address by its source rather than holding a copy.
 */
export const BUND_ADDRESSES = {
  ris: { label: 'ris.bka.gv.at', href: 'https://www.ris.bka.gv.at/Begut/' },
  parlament: { label: 'parlament.gv.at', href: 'https://www.parlament.gv.at/recherchieren/gegenstaende/ministerialentwuerfe/' },
} as const satisfies Record<string, SourceAddress>

/** The Bund's addresses in a row's order: the order of the Bund's summary in `shared/utils/datenlage.ts`. */
export const BUND_ADDRESS_LIST: readonly SourceAddress[] = [BUND_ADDRESSES.ris, BUND_ADDRESSES.parlament]

/**
 * Each Land's addresses, as `/quellen` names them (moved there from
 * `app/pages/quellen.vue`, 05.12.2026). Since 19.12.2026 a Land whose
 * Landtag's motions the monitor reads names that register as its
 * `landtag` (`server/utils/laender/antraege/`, the addresses
 * `docs/research/landtagsregister.md` records); Steiermark's register is
 * PALLAST, its `drafts`.
 */
export const LAND_ADDRESSES = {
  bgld: {
    drafts: { label: 'apps.bgld.gv.at', href: 'https://apps.bgld.gv.at/web/landesrecht.nsf/begutachtungen_aktuell.xsp' },
    landtag: { label: 'Parlamentarische Materialien des Landtags', href: 'https://www.bgld-landtag.at/parlamentarische-materialien/' },
  },
  ktn: { drafts: { label: 'ktn.gv.at', href: 'https://www.ktn.gv.at/Verwaltung/Amt-der-Kaerntner-Landesregierung/Verfassungsdienst/Landesgesetzgebung/akt%5fBeg%5fLG' } },
  noe: {
    drafts: { label: 'noe.gv.at', href: 'https://www.noe.gv.at/noe/Kontakt-Landesverwaltung/Buergerbegutachtung.html' },
    landtag: { label: 'Verhandlungsgegenstände des Landtags', href: 'https://noe-landtag.gv.at/gegenstaende' },
  },
  ooe: {
    drafts: { label: 'land-oberoesterreich.gv.at', href: 'https://www.land-oberoesterreich.gv.at/35987.htm' },
    landtag: { label: 'Landtagsinformationssystem', href: 'https://www2.land-oberoesterreich.gv.at/internetltgbeilagen/Start.jsp' },
  },
  sbg: {
    drafts: { label: 'service.salzburg.gv.at', href: 'https://service.salzburg.gv.at/pub/list/gesetz_entw/landesrecht-list' },
    // The address `docs/research/landtagsregister.md` records.
    landtag: { label: 'Parlamentarische Materialien des Landtags', href: 'https://www.salzburg.gv.at/pol/landtag/parlamentarische-materialien' },
  },
  stmk: { drafts: { label: 'PALLAST, das Dokumentensystem des Landtags', href: 'https://pallast2.stmk.gv.at/pallast-p/pub/documents?type=BEGUTACHTUNGSVERFAHREN&sort=tssubmit&order=desc' } },
  t: {
    drafts: { label: 'tirol.gv.at', href: 'https://www.tirol.gv.at/buergerservice/landesgesetze-verordnungen-und-richtlinien/gesetzentwuerfe-in-begutachtung/' },
    landtag: { label: 'Landtagsevidenz', href: 'https://lte.tirol.gv.at/public/index.xhtml' },
    verordnungen: { label: 'Informationsregister auf data.gv.at', href: 'https://www.data.gv.at/datasets?query=%22Verordnungsbegutachtungen+Tirol%22' },
  },
  vbg: {
    drafts: { label: 'vorarlberg.at', href: 'https://vorarlberg.at/-/aktuelle-begutachtungsverfahren' },
    landtag: { label: 'Landtagsinformationssystem', href: 'https://vorarlberg.at/web/landtag/lis' },
  },
  w: {
    drafts: { label: 'wien.gv.at', href: 'https://www.wien.gv.at/recht/landesgesetze-entwuerfe' },
    landtag: { label: 'Infodat', href: 'https://www.wien.gv.at/infodat/' },
  },
} as const satisfies Record<LandCode, LandAddresses>

/** A Land's addresses in a row's order: its list of drafts, its Landtag's system, its Verordnungen. */
export function landAddressList(land: LandCode): SourceAddress[] {
  const a: LandAddresses = LAND_ADDRESSES[land]
  return [a.drafts, ...(a.landtag ? [a.landtag] : []), ...(a.verordnungen ? [a.verordnungen] : [])]
}

/** Where a Landtag's register of motions stands: its `landtag`, Steiermark's PALLAST being its `drafts`. */
export function landtagRegisterAddress(land: LandCode): SourceAddress {
  const a: LandAddresses = LAND_ADDRESSES[land]
  return a.landtag ?? a.drafts
}

/** The EU's sources, under the names of their entries on `/quellen` (moved there from its template, 05.12.2026). */
export const EU_ADDRESSES = {
  portal: { label: 'Portal „Ihre Meinung zählt“', href: 'https://ec.europa.eu/info/law/better-regulation/have-your-say_de' },
  eurLex: { label: 'EUR-Lex', href: 'https://eur-lex.europa.eu' },
  eci: { label: 'Register der Europäischen Bürgerinitiative', href: 'https://citizens-initiative.europa.eu/_de' },
} as const satisfies Record<string, SourceAddress>

/* Parliament's page „Petitionen unterstützen" (memo, „Quellen"): it covers
 * Petitionen and Bürgerinitiativen alike, in the Nationalrat and the
 * Bundesrat („Sie können eine Petition im Nationalrat oder Bundesrat
 * unterstützen", read 15.11.2026). */
export const PARLAMENT_PETITIONEN: SourceAddress = { label: 'parlament.gv.at', href: 'https://www.parlament.gv.at/beteiligen/unterstuetzen/petitionen' }

/* Art. 227 AEUV: anyone resident in the Union, on a matter that affects
 * them directly. Not followed (petitionen-laender-und-eu.md, 15.11.2026):
 * no API and no dataset; the portal answers programs with 403, and the
 * EP's legal notice forbids circumventing technical measures. The source
 * is the portal's list of petitions, the address the memo names. */
export const EP_PETITIONEN: SourceAddress = { label: 'europarl.europa.eu', href: 'https://www.europarl.europa.eu/petitions/en/show-petitions' }
