/**
 * GET /api/laender/:land/antrag/:id → LandAntragDetail: one Landtag
 * motion's page (19.12.2026). 404 for a Land without a reader, an id of
 * the wrong shape, or one the register does not hold in the running or
 * the previous Landtag period; 503 where the register did not answer in
 * time. `movedTo` names the page that stands for a motion that became a
 * law; the page answers 301 there.
 */
import type { LandAntragDetail, LandCode } from '#shared/types'
import { gpWindow } from '#shared/utils/gp'
import { LAND_CODES } from '#shared/utils/laender'
import { readLandAntragPage } from '../../../../utils/laender/antraege/antraegeService'
import { getCurrentGp } from '../../../../utils/parliament/drafts'

const NOT_FOUND = 'Antrag nicht gefunden'
/** A reader's id (`antragIdOf`): lower case, digits and single hyphens. */
const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export default defineEventHandler(async (event): Promise<LandAntragDetail> => {
  const land = getRouterParam(event, 'land') ?? ''
  const id = getRouterParam(event, 'id') ?? ''
  if (!(LAND_CODES as readonly string[]).includes(land) || id.length > 80 || !ID_RE.test(id)) throw createError({ statusCode: 404, statusMessage: NOT_FOUND })
  const fallback = gpWindow(await getCurrentGp()) ?? { from: '', to: null }
  const detail = await readLandAntragPage(land as LandCode, id, fallback)
  if (!detail) throw createError({ statusCode: 404, statusMessage: NOT_FOUND })
  return detail
})
