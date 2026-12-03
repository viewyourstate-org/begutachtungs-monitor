/**
 * GET /api/ris-drafts/:id/vorblatt → VorblattResponse — the same reading as
 * for a Ministerialentwurf, straight from the Begutachtung's own RIS record.
 * A Verordnungsentwurf has a Vorblatt too.
 */
import type { VorblattResponse } from '#shared/types'
import { readRisId } from '../../../utils/http/params'

export default defineEventHandler(async (event): Promise<VorblattResponse> => {
  const id = readRisId(event)
  return getRisVorblatt(id)
})
