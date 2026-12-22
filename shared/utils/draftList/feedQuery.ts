// PLACEHOLDER: replaced by step 6's helper at integration
/**
 * The query of a list's feed (`/feed.xml?liste=…`): which list, and the
 * list's filters as its address writes them (`draftUrlQuery`) without the
 * order, which a feed does not take (newest first, always).
 *
 * And whether such a feed exists: only for a list whose span runs to today
 * (maintainer's decision). An old period gains nothing new, so a feed of it
 * would stay as it is while it kept that period's data in the server's
 * memory.
 */
import type { LandCode } from '../../types'
import { gpHasEnded } from '../gp'
import { coherentSpan, parseLandtag, periodViewFor } from '../periodCalendar'
import { type DraftFilterValues, draftUrlQuery } from './filters'

export type FeedListe = 'bund' | 'laender' | LandCode

export function listFeedQuery(liste: FeedListe, filters: DraftFilterValues): Record<string, string | string[]> {
  const query = draftUrlQuery(filters)
  delete query.sort
  delete query.reverse
  return { liste, ...query }
}

/**
 * Whether the list's span runs to today: no period chosen (the running
 * one), the running Bund period, the running Landtag period, or a span of
 * the reader's own without an end day or ending today. `currentGp` is the
 * list's own notion of the running period (the first of `availableGps`, as
 * the server answered); without it the calendar alone decides.
 */
export function listFeedAvailable(
  filters: Pick<DraftFilterValues, 'gp' | 'landtag' | 'von' | 'bis'>,
  sources: { bund: boolean; laender: readonly LandCode[]; currentGp?: string },
  today: string,
): boolean {
  if (filters.von) return !filters.bis || filters.bis >= today
  const span = coherentSpan(filters, periodViewFor(sources.bund, sources.laender))
  if (span.landtag) {
    const to = parseLandtag(span.landtag)?.window.to
    return to === undefined ? false : to === null || to >= today
  }
  if (span.gp) return !gpHasEnded(span.gp, sources.currentGp)
  return true
}
