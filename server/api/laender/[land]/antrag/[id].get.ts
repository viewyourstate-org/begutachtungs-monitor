/**
 * GET /api/laender/:land/antrag/:id → LandAntragDetail: one Landtag
 * motion's page (19.12.2026). 404 for a Land without a reader, an id of
 * the wrong shape, or one no period the id may stand in holds (the
 * periods its shape names, from the reader's first on); where the Land's
 * register is not read (`closedSources.ts`), the 404 names the reason and
 * the register (`RegisterClosedData`); 503 where such a
 * period's register did not answer in time, 502 where it answered and
 * could not be read („Nicht lesbar"). `movedTo` names the page that stands
 * for a motion that became a law; the page answers 301 there.
 */
import type { LandAntragDetail, LandCode, RegisterClosedData } from '#shared/types'
import { LAND_CODES } from '#shared/utils/laender'
import { LAND_ANTRAEGE_CLOSED } from '#shared/utils/landAntraege'
import { landtagRegisterAddress } from '#shared/utils/quellenAdressen'
import { readLandAntragPage } from '../../../../utils/laender/antraege/antraegeService'

const NOT_FOUND = 'Antrag nicht gefunden'
const REGISTER_CLOSED = 'Register des Landtags wird nicht gelesen'
/** A reader's id (`antragIdOf`): lower case, digits and single hyphens. */
const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export default defineEventHandler(async (event): Promise<LandAntragDetail> => {
  const land = (getRouterParam(event, 'land') ?? '') as LandCode
  const id = getRouterParam(event, 'id') ?? ''
  if (!LAND_CODES.includes(land) || id.length > 80 || !ID_RE.test(id)) throw createError({ statusCode: 404, statusMessage: NOT_FOUND })
  const detail = await readLandAntragPage(land, id)
  if (detail) return detail
  if (!LAND_ANTRAEGE_CLOSED.includes(land)) throw createError({ statusCode: 404, statusMessage: NOT_FOUND })
  const data: RegisterClosedData = { registerClosed: land, registerUrl: landtagRegisterAddress(land).href }
  throw createError({ statusCode: 404, statusMessage: REGISTER_CLOSED, data })
})
