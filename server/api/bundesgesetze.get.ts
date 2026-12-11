/**
 * GET /api/bundesgesetze?gp= → FederalLawsOfPeriod: the federal laws of a
 * period that no draft's row on `/entwuerfe` holds. Those that reached the
 * Bundesgesetzblatt without a Begutachtung, the rows behind „Ohne Entwurf"
 * (`withoutDraft`), and the budget procedure's and the „nicht feststellbar"
 * ones, rows under „Alle Arten" only (`others`). `/api/ohne-begutachtung`
 * until 10.12.2026, which keeps a 301 (`nuxt.config.ts`).
 *
 * A procedural fact per row, never a ranking: no Ressort, no count of
 * Stellungnahmen, no total beside the list's own count line. Every class is
 * decided in `server/utils/ris/skippedLaws.ts`, gathered and cached in
 * `skippedLawsService.ts`; a period that cannot carry the claim answers
 * `available: false` with its reason instead of an empty list.
 *
 * `?gp=` accepts `aktuell` (the default), `vorperiode` or a period code.
 */
import type { FederalLawsOfPeriod } from '#shared/types'
import { gpFromParam, readGpQuery, requirePlausibleGp } from '../utils/http/params'
import { getFederalLaws } from '../utils/ris/skippedLawsService'

export default defineEventHandler(async (event): Promise<FederalLawsOfPeriod> => {
  const currentGp = await getCurrentGp()
  const gp = requirePlausibleGp(gpFromParam(readGpQuery(event), currentGp), currentGp)
  return getFederalLaws(gp)
})
