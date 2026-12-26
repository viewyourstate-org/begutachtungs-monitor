/**
 * How the number at the end of a page's address is written, where the page
 * itself has to know it: a Land's draft, a Landtag motion, a law. One place
 * since 25.12.2026, when one page file came to serve every Land; until then
 * each Land's page and calendar route wrote its format out, and `isSitePage`
 * once more.
 *
 * Read by the pages' `validate`, by the calendar route (`landFristIcs`), by
 * `isSitePage` and by `successorPath`. A format is the Land's reader's, so
 * it changes with the reader (`server/utils/laender/`).
 *
 * Pure module.
 */
import type { LandCode } from '../types'
import { LAND_DRAFTS_CLOSED, LAND_LAW_DRAFTS_CLOSED } from './laender'
import { LAND_ANTRAEGE_FOLLOWED } from './landAntraege'

/** A Tirol Verordnung's number: `v` and its dataset's id in the IFG-Informationsregister (`tirolVoOf`). */
export const TIROL_VO_NUMBER_RE = /^v[0-9a-f]{32}$/

/** A Land draft's number, as its reader builds it. */
const LAND_DRAFT_NUMBER: Readonly<Record<LandCode, RegExp>> = {
  // The document id of the draft's first attachment: the Land gives a draft no number (`burgenland.ts`).
  bgld: /^[0-9a-f]{32}$/,
  // The Geschäftszahl, `113253-2025-38`, before 2022 `1994-6`; a Verordnung by its tile, `v1631`;
  // a Begutachtung of the Landtag's own without a Geschäftszahl by its Landtag Zahl, `lt17-2-33`.
  ktn: /^(?:\d{1,7}-(?:20\d{2}-)?\d{1,4}|v\d{1,6}|lt\d{1,3}-\d{1,3}-\d{1,4})$/,
  // The name of its page on the Land's site, `NOe_KJHG_Aenderung1` (`niederoesterreich.ts`).
  noe: /^[A-Za-z0-9][A-Za-z0-9_().-]{2,119}$/,
  // `2026-16124` for a Gesetz (the Landtag's year and number), `v560198` for a Verordnung (the link id of the Land's page).
  ooe: /^(?:20\d{2}-\d{1,6}|v\d{1,9})$/,
  sbg: /^\d{1,9}$/,
  // The UUID of its page in the Landtag's PALLAST, a closed period's with its key before it, `18-…` (`steiermark.ts`).
  stmk: /^(?:1[78]-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
  // The Landtag's year and number, `2026-722`, or a Verordnung's own.
  t: new RegExp(`^20\\d{2}-\\d{1,5}$|${TIROL_VO_NUMBER_RE.source}`),
  // The id of its documents' folder, `34682067` (`vorarlberg.ts`).
  vbg: /^\d{4,10}$/,
  // Wien's own, year and sequence: `2026009`.
  w: /^20\d{5}$/,
}

/** Whether `number` is written as the drafts of this Land are. Whether the draft exists only its reader knows. */
export function isLandDraftNumber(land: LandCode, number: string): boolean {
  return LAND_DRAFT_NUMBER[land].test(number)
}

/**
 * Whether the draft of this number is not read: every draft of the Land, or
 * its Gesetzesentwürfe, which leaves Tirol's Verordnungen
 * (`LAND_LAW_DRAFTS_CLOSED`).
 */
export function isLandDraftClosed(land: LandCode, number: string): boolean {
  return LAND_DRAFTS_CLOSED.includes(land) || (LAND_LAW_DRAFTS_CLOSED.includes(land) && !TIROL_VO_NUMBER_RE.test(number))
}

/**
 * Whether `id` is a motion's of this Land (`antragIdOf`): lower case, digits
 * and single hyphens, 80 at most, in a Land whose motions have a page
 * (`LAND_ANTRAEGE_FOLLOWED`).
 */
export function isLandAntragId(land: LandCode, id: string): boolean {
  return LAND_ANTRAEGE_FOLLOWED.includes(land) && id.length <= 80 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)
}

/** Whether year and number are a Gesetzblatt's: a year from 1900 on, a number of up to four digits without a leading zero. */
export function isGazetteNumber(year: string, number: string): boolean {
  return /^(?:19|20)\d{2}$/.test(year) && /^[1-9]\d{0,3}$/.test(number)
}
