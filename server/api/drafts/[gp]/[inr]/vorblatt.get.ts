/**
 * GET /api/drafts/:gp/:inr/vorblatt → VorblattResponse: on which
 * Wirkungsdimensionen the ministry's Vorblatt names significant effects, or
 * its sentence that none arise — and, where nothing could be read, why.
 *
 * 404 for a number that is no draft, decided BEFORE the cached function, as
 * for the EU fact: a made-up number must not leave an entry in the derived
 * LRU.
 */
import type { VorblattResponse } from '#shared/types'
import { validateGpInrParams } from '../../../../utils/http/params'

export default defineEventHandler(async (event): Promise<VorblattResponse> => {
  const { gp, inr } = validateGpInrParams(event)
  await requireDraft(gp, inr)
  return getVorblatt(gp, inr)
})
