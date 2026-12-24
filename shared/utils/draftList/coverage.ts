/**
 * The line that names the Länder a list of drafts does not hold in full,
 * each linked to its opened row on /datenlage (`/datenlage?quelle=tirol#tirol`).
 * The list's own scope lives here since 22.12.2026, so the filtered feed
 * says it as the list does (`listNotesOf`); the homepage's scopes, which
 * read the /datenlage cells, stay in `app/utils/draftFilters.ts`
 * (`landCoverageNote`).
 */
import type { LandCode } from '../../types'
import { datenlageSourceHref } from '../datenlageAddress'
import { formatNumberDe } from '../format'
import { LAND_DRAFTS_CLOSED, LAND_NAME } from '../laender'
import { LAND_COVERAGE } from '../laenderCoverage'

/** One piece of the coverage line: plain text, or a Land linked to its opened row on /datenlage. */
export type CoverageNotePart = { text: string; href?: string }

/** The line's pieces for the given Länder, after its opening words; Kärnten's undated drafts where the list counts them. */
export function coverageParts(incomplete: readonly LandCode[], opening: string, undatedKtn?: number): CoverageNotePart[] {
  const parts: CoverageNotePart[] = [{ text: opening }]
  incomplete.forEach((land, i) => {
    if (i > 0) parts.push({ text: i === incomplete.length - 1 ? ' und ' : ', ' })
    parts.push({ text: LAND_NAME[land], href: datenlageSourceHref(land) })
    if (land === 'ktn' && undatedKtn) {
      parts.push({ text: ` (${formatNumberDe(undatedKtn)} ${undatedKtn === 1 ? 'Entwurf ohne Datum steht' : 'Entwürfe ohne Datum stehen'} in keinem Zeitraum)` })
    }
  })
  parts.push({ text: '.' })
  return parts
}

/**
 * A list of drafts, judged by the Land's general `complete`
 * (`LAND_COVERAGE`): the list holds every station and every period, so a
 * gap anywhere is a gap in it. Kärnten's live count of undated drafts
 * where the page has it: they have no period, and the list is cut by one.
 * Null with only complete Länder. A Land whose drafts are not read has a
 * sentence of its own (`landDraftsClosedDe`) and is not named here too.
 */
export function listCoverageParts(lands: readonly LandCode[], undatedKtn?: number): CoverageNotePart[] | null {
  const incomplete = lands.filter((land) => !LAND_COVERAGE[land].complete && !LAND_DRAFTS_CLOSED.includes(land))
  return incomplete.length ? coverageParts(incomplete, 'Nicht vollständig in der Liste: ', undatedKtn) : null
}
