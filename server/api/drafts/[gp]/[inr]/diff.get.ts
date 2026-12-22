/**
 * GET /api/drafts/:gp/:inr/diff?von&bis → LawDiffResponse: what changed in
 * the law text between two stations of the procedure, § by §.
 *
 * `available: false` with a German reason is a normal answer, and it
 * distinguishes three cases the reader can act on differently: the station
 * does not exist yet, its text is published only as a PDF, or the text did
 * not divide into paragraphs. The pair itself comes from
 * `readLawStationPair`, which the § title lookup shares — both must always
 * answer about the same two texts.
 */
import type { LawDiffResponse } from '#shared/types'
import { firstQueryValue } from '#shared/utils/queryParams'
import { readLawStationPair, validateGpInrParams } from '../../../../utils/http/params'
import { draftLawScope } from '../../../../utils/diff/draftMotion'

export default defineEventHandler(async (event): Promise<LawDiffResponse> => {
  const { gp, inr } = validateGpInrParams(event)
  // `antrag` only for a draft a motion carries whole (22.12.2026, `draftLawScope`).
  const query = getQuery(event)
  const { from, to } = readLawStationPair(event, await draftLawScope(gp, inr, [firstQueryValue(query.von), firstQueryValue(query.bis)]))
  return getLawDiff(gp, inr, from, to)
})
