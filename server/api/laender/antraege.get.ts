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
import { gpWindow } from '#shared/utils/gp'
import { landsOfQuery } from '#shared/utils/landAntraege'
import { firstQueryValue } from '#shared/utils/queryParams'
import { readLandAntraege } from '../../utils/laender/antraege/antraegeService'
import { readLandtagQuery, requirePlausibleGp } from '../../utils/http/params'
import { getCurrentGp } from '../../utils/parliament/drafts'

export default defineEventHandler(async (event): Promise<LandAntraegeListResponse> => {
  const lands = landsOfQuery(getQuery(event).land)
  if (!lands) throw createError({ statusCode: 400, statusMessage: 'Unbekanntes Land' })
  const landtag = readLandtagQuery(event)
  if (landtag) return { ...(await readLandAntraege('', landtag.window, lands)), landtag: landtag.value }
  const currentGp = await getCurrentGp()
  const gp = requirePlausibleGp(firstQueryValue(getQuery(event).gp) || currentGp, currentGp)
  const window = gpWindow(gp)
  if (!window) return { gp, sources: lands.map((land) => ({ land, state: 'ok', items: [] })), joins: {} }
  return readLandAntraege(gp, window, lands)
})
