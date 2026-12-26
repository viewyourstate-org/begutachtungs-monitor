/**
 * The words of the lists of drafts by level (10.12.2026): the Bund's
 * (`/bund/entwuerfe`), the Länder's (`/laender/alle`) and one Land's (`/laender/<slug>`),
 * and the sentences of their shared list (`DraftListView`) that differ by
 * level. In one place, so a second language replaces them without touching
 * a page.
 *
 * The pages' names are the levels' (`LEVEL_PAGE_NAME_DE`, `landListNameDe`)
 * and their search titles the registry's (`PAGE_SEARCH_TITLE_DE`); a
 * Land's search title is built here, as its page has no fixed address.
 *
 * Each lede opens with what an Entwurf is (set apart from an Anliegen, whose
 * list says where it comes from), then says what the list holds. A meta
 * description is true of its own page only: no Ministerium on a Länder page,
 * no Länder on the Bund's.
 */
import type { LandCode } from '#shared/types'
import { gapDe } from '#shared/utils/gaps'
import { LAND_DRAFTS_CLOSED, LAND_DRAFTS_MISSING, LAND_LAW_DRAFTS_CLOSED, LAND_NAME, laenderReadDe } from '#shared/utils/laender'
import { LAND_ANTRAEGE_READ, landtageDe } from '#shared/utils/landAntraege'
import { landListNameDe } from '#shared/utils/levelPaths'

/** What an Entwurf is: the first sentence of every lede. */
const DEFINITION_DE = 'Ein Entwurf schlägt vor, ein Gesetz, eine Verordnung oder einen anderen Rechtstext neu zu schaffen oder zu ändern.'

export const BUND_LIST_DE = {
  lede: `${DEFINITION_DE} Meist kommt er von einem Ministerium. Alle Entwürfe des Bundes eines Zeitraums – in Begutachtung und abgeschlossen, Gesetzes- wie Verordnungsentwürfe –, die Initiativ- und Ausschussanträge und Staatsverträge im Nationalrat und die Bundesgesetze, zu denen kein Entwurf in Begutachtung bekannt ist.`,
  description:
    'Alle Gesetzes- und Verordnungsentwürfe des Bundes, in Begutachtung und abgeschlossen, die Initiativ- und Ausschussanträge und Staatsverträge im Nationalrat und die Bundesgesetze, zu denen kein Entwurf in Begutachtung bekannt ist – filterbar nach Station, Zeitraum, Ministerium, wer es eingebracht hat, und EU-Bezug.',
} as const

export const LAENDER_LIST_DE = {
  /* Until 10.12.2026 it ended „Wo gerade eine Begutachtung läuft, und je Land
   * alle Entwürfe eines Zeitraums.": the table of the nine Länder above the
   * list, and the list. The table went; the list is every Land's, and the
   * choice „Land" says what runs where (`LandChoice`). */
  lede: `${DEFINITION_DE} In den Ländern kommt er meist von der Landesregierung. Je Zeitraum alle Entwürfe ${laenderReadDe('gen')} – in Begutachtung und abgeschlossen –, die Initiativanträge ${landtageDe(LAND_ANTRAEGE_READ)}, die einen Gesetzesentwurf tragen, und die Landesgesetze ohne zugeordneten Entwurf.`,
  description:
    `Die Gesetzes- und Verordnungsentwürfe ${laenderReadDe('gen')}: wo gerade eine Begutachtung läuft, und je Land alle Entwürfe, in Begutachtung und abgeschlossen, und die Initiativanträge ${landtageDe(LAND_ANTRAEGE_READ)} – filterbar nach Station, Zeitraum, wer es eingebracht hat, und EU-Bezug.`,
} as const

/**
 * A Land's lede: „Alle Entwürfe des Landes Salzburg eines Zeitraums – …". The
 * laws' term is the „Art" option's. The Landtag's Initiativanträge only where
 * the monitor reads them (19.12.2026, `LAND_ANTRAEGE_READ`). A Land whose
 * drafts are not read (`LAND_DRAFTS_CLOSED`, 24.12.2026) has its laws here,
 * from RIS; one whose Gesetzesentwürfe alone are not (Tirol, 26.12.2026)
 * its Verordnungsentwürfe beside them. Why, the list says (`landDraftsClosedDe`).
 */
export function landListLedeDe(land: LandCode): string {
  if (LAND_DRAFTS_CLOSED.includes(land)) {
    return `Die Gesetze des Landes ${LAND_NAME[land]} eines Zeitraums, aus dem Rechtsinformationssystem des Bundes. Entwürfe des Landes zeigt der Monitor nicht.`
  }
  if (LAND_LAW_DRAFTS_CLOSED.includes(land)) {
    return `Die Verordnungsentwürfe des Landes ${LAND_NAME[land]} eines Zeitraums und die Landesgesetze aus dem Rechtsinformationssystem des Bundes. Gesetzesentwürfe des Landes zeigt der Monitor nicht.`
  }
  const motions = LAND_ANTRAEGE_READ.includes(land) ? ', die Initiativanträge im Landtag, die einen Gesetzesentwurf tragen,' : ''
  return `Alle Entwürfe des Landes ${LAND_NAME[land]} eines Zeitraums – in Begutachtung und abgeschlossen –${motions} und die Landesgesetze ohne zugeordneten Entwurf.`
}

/** A Land's search title: „Gesetzesentwürfe des Landes Salzburg", or by its laws, as its page's name (`landListNameDe`). */
export function landListSearchTitleDe(land: LandCode): string {
  return LAND_DRAFTS_MISSING.includes(land) ? landListNameDe(land) : `Gesetzesentwürfe des Landes ${LAND_NAME[land]}`
}

export function landListDescriptionDe(land: LandCode): string {
  if (LAND_DRAFTS_CLOSED.includes(land)) {
    return `Die Gesetze des Landes ${LAND_NAME[land]} aus dem Rechtsinformationssystem des Bundes, filterbar nach Zeitraum. Entwürfe des Landes zeigt der Monitor nicht.`
  }
  if (LAND_LAW_DRAFTS_CLOSED.includes(land)) {
    return `Die Verordnungsentwürfe des Landes ${LAND_NAME[land]} und die Landesgesetze aus dem Rechtsinformationssystem des Bundes, filterbar nach Station und Zeitraum. Gesetzesentwürfe des Landes zeigt der Monitor nicht.`
  }
  const motions = LAND_ANTRAEGE_READ.includes(land) ? ', die Initiativanträge im Landtag' : ''
  return `Alle Gesetzes- und Verordnungsentwürfe des Landes ${LAND_NAME[land]}, in Begutachtung und abgeschlossen${motions} und die Landesgesetze ohne zugeordneten Entwurf – filterbar nach Station, Zeitraum, wer es eingebracht hat, und EU-Bezug.`
}

/**
 * Why a list of the Länder has no column „Stellungnahmen" (10.12.2026),
 * said once under it: no Land states how many arrive (`shared/utils/datenlage.ts`,
 * `statementCount`: none of the nine). Until then every row said „nicht gezählt" in a column
 * of its own (`listSortKeys`). The Stellungnahmen a Land does publish
 * stand on the draft's page.
 */
export const LAENDER_COUNT_GAP_DE = gapDe('notPublished', 'wie viele Stellungnahmen zu einem Entwurf eingehen. Kein Land zählt sie öffentlich.')

/**
 * The Anliegen in the Länder, under `/laender/alle` and each Land's list: the
 * monitor follows none of them (the Bund's and the EU's have lists of their
 * own), so the gap is said where a reader of the Länder would look for
 * them. Until 23.12.2026 it led on to the table „Anliegen" of `/datenlage`,
 * which went with that page.
 */
export const LAENDER_ANLIEGEN_GAP_DE = gapDe('outOfScope', 'die Petitionen an die Landtage und andere Anliegen in den Ländern.')

/** The list's sentences that differ by level (`DraftListView`). */
export const DRAFT_LIST_DE = {
  /** An empty search's note: the fields the field searches, and where the Ministerium is filtered. */
  searchFieldsBund: 'Dieses Feld durchsucht Titel, Zitat, Debattennamen und Kürzel des Ministeriums. Nach dem Ministerium filtert „Filter“ daneben.',
  /** The same on a list of the Länder: a Land's draft by its title, a Land's law also by short title and number (`useDraftList`). */
  searchFieldsLaender: 'Dieses Feld durchsucht die Titel, bei Landesgesetzen auch Kurztitel und Nummer.',
  /** Under a term on a list of the Länder: their documents are not searched, as the Bund's are (`useFullTextSearch`). */
  laenderTitlesOnly: gapDe('outOfScope', 'die Suche in den Dokumenten der Länder.'),
} as const
