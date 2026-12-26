/**
 * The line that names the Länder a list of drafts does not hold in full,
 * each linked to its own list, which says what is missing and whose gap it
 * is (`LAND_LIST_GAP_DE`). The list's own scope lives here since
 * 22.12.2026, so the filtered feed says it as the list does
 * (`listNotesOf`); the level page's scopes, which read the monitor's
 * account of the sources, stay in `app/utils/draftFilters.ts`
 * (`landCoverageNote`).
 */
import type { LandCode } from '../../types'
import { formatNumberDe } from '../format'
import { LAND_DRAFTS_MISSING, LAND_NAME } from '../laender'
import { LAND_LIST_GAP_DE } from '../laenderCoverage'
import { landListPath } from '../levelPaths'

/** One piece of the coverage line: plain text, or a Land linked to its own list. */
export type CoverageNotePart = { text: string; href?: string }

/** Kärnten's drafts no period can hold, counted. */
const undatedDe = (n: number): string => `${formatNumberDe(n)} ${n === 1 ? 'Entwurf ohne Datum steht' : 'Entwürfe ohne Datum stehen'} in keinem Zeitraum`

/** The line's pieces for the given Länder, after its opening words; Kärnten's undated drafts where the list counts them. */
export function coverageParts(incomplete: readonly LandCode[], opening: string, undatedKtn?: number): CoverageNotePart[] {
  const parts: CoverageNotePart[] = [{ text: opening }]
  incomplete.forEach((land, i) => {
    if (i > 0) parts.push({ text: i === incomplete.length - 1 ? ' und ' : ', ' })
    parts.push({ text: LAND_NAME[land], href: landListPath(land) })
    if (land === 'ktn' && undatedKtn) parts.push({ text: ` (${undatedDe(undatedKtn)})` })
  })
  parts.push({ text: '.' })
  return parts
}

/**
 * A list of drafts of several Länder, judged by whether a Land's list lacks
 * anything (`LAND_LIST_GAP_DE`): the list holds every station and every
 * period, so a gap anywhere is a gap in it. Kärnten's live count of undated
 * drafts where the page has it: they have no period, and the list is cut by
 * one. Null with only complete Länder. A Land whose drafts are not read has a
 * sentence of its own (`landDraftsClosedDe`) and is not named here too.
 */
export function listCoverageParts(lands: readonly LandCode[], undatedKtn?: number): CoverageNotePart[] | null {
  const incomplete = lands.filter((land) => LAND_LIST_GAP_DE[land] && !LAND_DRAFTS_MISSING.includes(land))
  return incomplete.length ? coverageParts(incomplete, 'Nicht vollständig in der Liste: ', undatedKtn) : null
}

/**
 * The list of one Land alone says what it lacks instead of naming itself;
 * null with several Länder, or where nothing is missing. A Land whose drafts
 * are not read says that instead (`landDraftsClosedDe`), and what its list
 * lacks once it is read again.
 */
export function oneLandGapDe(lands: readonly LandCode[], undatedKtn?: number): string | null {
  const [land] = lands
  const gap = lands.length === 1 && land && !LAND_DRAFTS_MISSING.includes(land) ? LAND_LIST_GAP_DE[land] : undefined
  if (!gap) return null
  return land === 'ktn' && undatedKtn ? `${gap} Derzeit sind es ${formatNumberDe(undatedKtn)}.` : gap
}
