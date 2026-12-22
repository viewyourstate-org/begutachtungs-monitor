/**
 * GET /api/laender/gesetze?gp= → LandLawsResponse: every Land's laws
 * kundgemacht in the period's window that no draft of the Land's register
 * is joined to — the Länder list's rows of kind `law`. Fetched by the list on the client, lazily: the drafts never wait
 * for it.
 *
 * Always every Land, as `/api/laender`: the reader's choice is applied on
 * the page, so one answer serves every choice.
 *
 * `?landtag=sbg-17` instead of `?gp=` (14.11.2026): a Land's own period, its
 * window from the calendar (`shared/utils/periodCalendar.ts`); the answer then
 * carries `landtag` and an empty `gp`.
 */
import type { LandLawsResponse } from '#shared/types'
import { landLawsAnswer } from '../../utils/lists/landAnswers'

export default defineEventHandler((event): Promise<LandLawsResponse> => landLawsAnswer(getQuery(event)))
