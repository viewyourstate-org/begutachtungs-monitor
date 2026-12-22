/**
 * GET /api/laender/antraege → LandAntraegeListResponse: the Landtag
 * motions that carry a draft law (19.12.2026), per Land its source's
 * state, cut to the span by the day each was brought in
 * (`landAntraegeInWindow`), with the laws they became (`joins`). Fetched
 * by the Länder lists on the client, lazily, as `/api/laender/gesetze`:
 * the drafts never wait for it.
 *
 * `?land=` (one, repeated, or comma-separated) narrows the Länder asked;
 * without it every Land. `?gp=` or `?landtag=sbg-17` names the span as on
 * `/api/laender/gesetze`; without either the running GP.
 */
import type { LandAntraegeListResponse } from '#shared/types'
import { landAntraegeAnswer } from '../../utils/lists/landAnswers'

export default defineEventHandler((event): Promise<LandAntraegeListResponse> => landAntraegeAnswer(getQuery(event)))
