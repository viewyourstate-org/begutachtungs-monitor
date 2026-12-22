/**
 * The answers of `/api/laender/gesetze` and `/api/laender/antraege` to a
 * query as the request carries it (22.12.2026): the span `?gp=` or
 * `?landtag=` names (400, 404), and for the motions the Länder `?land=`
 * names (400). For the handlers and the filtered feed (`answers.ts`) alike.
 */
import type { LandAntraegeListResponse, LandLawsResponse } from '#shared/types'
import { gpWindow } from '#shared/utils/gp'
import { landsOfQuery } from '#shared/utils/landAntraege'
import { firstQueryValue } from '#shared/utils/queryParams'
import { landtagQueryOf, requirePlausibleGp } from '../http/params'
import { readLandAntraege } from '../laender/antraege/antraegeService'
import { readLandLaws } from '../laender/landLawsService'
import { getCurrentGp } from '../parliament/drafts'

/** `/api/laender/gesetze?gp=|landtag=`: every Land's laws of the span that no draft is joined to. */
export async function landLawsAnswer(query: Record<string, unknown>): Promise<LandLawsResponse> {
  const landtag = landtagQueryOf(query)
  if (landtag) return { ...(await readLandLaws('', landtag.window)), landtag: landtag.value }
  const currentGp = await getCurrentGp()
  const gp = requirePlausibleGp(firstQueryValue(query.gp) || currentGp, currentGp)
  return readLandLaws(gp, gpWindow(gp))
}

/** `/api/laender/antraege?land=&gp=|landtag=`: the Landtag motions that carry a draft law. */
export async function landAntraegeAnswer(query: Record<string, unknown>): Promise<LandAntraegeListResponse> {
  const lands = landsOfQuery(query.land)
  if (!lands) throw createError({ statusCode: 400, statusMessage: 'Unbekanntes Land' })
  const landtag = landtagQueryOf(query)
  if (landtag) return { ...(await readLandAntraege('', landtag.window, lands)), landtag: landtag.value }
  const currentGp = await getCurrentGp()
  const gp = requirePlausibleGp(firstQueryValue(query.gp) || currentGp, currentGp)
  const window = gpWindow(gp)
  if (!window) return { gp, sources: lands.map((land) => ({ land, state: 'ok', items: [] })), joins: {} }
  return readLandAntraege(gp, window, lands)
}
