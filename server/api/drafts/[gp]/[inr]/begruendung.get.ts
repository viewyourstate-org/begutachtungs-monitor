/**
 * GET /api/drafts/:gp/:inr/begruendung?von=me&bis=rv → ReasoningDiffResponse:
 * whether the ressort's Begründung for each changed Paragraph changed
 * between Entwurf and Regierungsvorlage.
 *
 * Its own endpoint like `paragraphtitel`, and for the same reason: two more
 * documents from Parliament may neither hold the comparison up nor take it
 * down with them. The page mixes the entries in over `unitKey` once they
 * arrive.
 */
import type { ReasoningDiffResponse } from '#shared/types'
import { firstQueryValue } from '#shared/utils/queryParams'
import { readLawStationPair, validateGpInrParams } from '../../../../utils/http/params'
import { draftLawScope } from '../../../../utils/diff/draftMotion'

export default defineEventHandler(async (event): Promise<ReasoningDiffResponse> => {
  const { gp, inr } = validateGpInrParams(event)
  // `antrag` only for a draft a motion carries whole (22.12.2026, `draftLawScope`).
  const query = getQuery(event)
  const { from, to } = readLawStationPair(event, await draftLawScope(gp, inr, [firstQueryValue(query.von), firstQueryValue(query.bis)]))
  return getReasoningDiff(gp, inr, from, to)
})
