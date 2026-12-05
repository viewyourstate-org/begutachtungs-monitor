/**
 * The addresses of `/datenlage`: its path, the two parameters that open a
 * row or a step, the anchors of the drafts' rows and steps, and the links
 * that open one of them in view. A module of its own, without the page's
 * cells and counts, so a page that only links to `/datenlage` (a method's
 * note, the lists' coverage line) carries no more than these words.
 *
 * Pure module (auto-imported; vitest imports it relatively).
 */
import type { DatenlageSourceKey, DatenlageStep } from './datenlage'
import { LAND_SLUG } from './laender'

/** The page's path; `DATEN_PAGES` lists it under „Daten". */
export const DATENLAGE_PATH = '/datenlage'

/**
 * `?quelle=tirol` opens a source's row, `?schritt=kundmachung` a step's
 * column (03.12.2026). One thing at a time, so an opened row or column can be sent and
 * the server renders it open; given both, the source wins, as a link that
 * names a source is the more specific. An unknown value opens nothing
 * (`datenlageSheetsOpenFromQuery`). `?ansicht=`, the parameter of the two
 * views the matrix replaced, is simply ignored. Not `?quellen=`, the lists'
 * choice of sources (`SOURCE_PARAM`).
 */
export const DATENLAGE_SOURCE_PARAM = 'quelle'
export const DATENLAGE_STEP_PARAM = 'schritt'

/** The anchor of each step's column head in the drafts' sheet, and its `?schritt=`: `/datenlage#kundmachung`. */
export const DATENLAGE_STEP_ID: Readonly<Record<DatenlageStep, string>> = {
  verordnungen: 'verordnungsentwuerfe',
  archive: 'abgeschlossene',
  tgu: 'textgegenueberstellung',
  eu: 'eu-bezug',
  frist: 'frist',
  statements: 'stellungnahmen',
  statementCount: 'zahl-der-stellungnahmen',
  way: 'weg',
  vote: 'abstimmung',
  texts: 'texte-im-vergleich',
  kundmachung: 'kundmachung',
}

/** The anchor of a source's row in the drafts' sheet, and its `?quelle=`: the Land's slug, `bund` for the Bund. */
export function datenlageSourceId(source: DatenlageSourceKey): string {
  return source === 'bund' ? 'bund' : LAND_SLUG[source]
}

/**
 * The address of one step of `/datenlage`, opened and in view
 * (`/datenlage?schritt=kundmachung#kundmachung`, 04.12.2026), as a source's
 * opened row is linked (`datenlageSourceHref`). For a sentence elsewhere
 * that speaks of one step: „EU-Bezug" from the method of the EU fact,
 * „Textgegenüberstellung" from a Land's, and „Kundmachung" from `/ueber`'s
 * „für die Zuordnungen", which wrote that address by hand (a legal page;
 * `tests/datenlageLinks.test.ts` holds it to this).
 */
export function datenlageStepHref(step: DatenlageStep): string {
  const id = DATENLAGE_STEP_ID[step]
  return `${DATENLAGE_PATH}?${DATENLAGE_STEP_PARAM}=${id}#${id}`
}

/** The address of one source's row of `/datenlage`, opened and in view: `/datenlage?quelle=tirol#tirol` (`landCoverageNote`). */
export function datenlageSourceHref(source: DatenlageSourceKey): string {
  const id = datenlageSourceId(source)
  return `${DATENLAGE_PATH}?${DATENLAGE_SOURCE_PARAM}=${id}#${id}`
}
