/**
 * GET /api/antraege?gp= → AntraegeResponse: every Initiativantrag on a
 * Bundesgesetz of a period, and since 22.12.2026 every committee's own
 * motion no longer open for Stellungnahmen (`AntragRow.kind`), with where it stands — rows of the Bund's list
 * by default since 18.12.2026 (decision 1 of 14.11.2026 had them under an
 * option of their own). The Anträge a draft's row names as the route its
 * text took are rows of that draft and stay out (`carriedAntraege`).
 *
 * A procedural state per row, sorted by participation and date — never by
 * outcome, never with a count per club (the framing rule). Each row names
 * its movers by the Klubs Parliament records (`moverClubs`, 17.12.2026).
 *
 * `?gp=` accepts `aktuell` (the default), `vorperiode` or a period code.
 */
import type { AntraegeResponse } from '#shared/types'
import { gpFromParam, readGpQuery, requirePlausibleGp } from '../utils/http/params'
import { getAntraege } from '../utils/parliament/antraegeService'

export default defineEventHandler(async (event): Promise<AntraegeResponse> => {
  const currentGp = await getCurrentGp()
  const gp = requirePlausibleGp(gpFromParam(readGpQuery(event), currentGp), currentGp)
  return getAntraege(gp)
})
