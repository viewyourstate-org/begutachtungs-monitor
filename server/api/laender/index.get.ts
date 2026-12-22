/**
 * GET /api/laender → LaenderResponse: the Länder's drafts, and per Land
 * whether it could be read (`utils/laender/sources.ts`).
 *
 * Two modes. Without parameters: the RUNNING Begutachtungen, what the
 * homepage's open list adds. With `gp` or `status`: every
 * draft whose Begutachtung began in that Gesetzgebungsperiode, running and
 * closed, filtered by `status` — what `/entwuerfe` lists beside the Bund's
 * halves. The period is a time window there (`readLaenderInWindow`). Or
 * with `landtag` instead of `gp` (14.11.2026): a Land's own period, its window
 * from the calendar (`shared/utils/periodCalendar.ts`) — the list asks so
 * while that one Land is the selection.
 *
 * Always every Land: the reader's choice is applied on the page, so one
 * cached answer serves every choice.
 */
import type { LaenderResponse } from '#shared/types'
import { laenderAnswer } from '../../utils/laender/laenderAnswer'

export default defineEventHandler((event): Promise<LaenderResponse> => laenderAnswer(getQuery(event)))
