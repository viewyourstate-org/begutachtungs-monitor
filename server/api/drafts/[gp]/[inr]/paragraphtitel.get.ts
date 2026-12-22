/**
 * GET /api/drafts/:gp/:inr/paragraphtitel?von&bis → ParagraphTitlesResponse:
 * the heading of each § a change amends, from the standing law in RIS.
 * Unresolved paragraphs are absent from the
 * map rather than guessed.
 *
 * Takes the same pair as the comparison it names, for the same reason the
 * lookup exists at all: a Ziffer renumbered between two stations addresses a
 * different §, so a name looked up for another pair would be a wrong name —
 * the one thing this lookup refuses to produce.
 */
import type { ParagraphTitlesResponse } from '#shared/types'
import { validateGpInrParams } from '../../../../utils/http/params'
import { readDraftLawStationPair } from '../../../../utils/diff/draftMotion'

export default defineEventHandler(async (event): Promise<ParagraphTitlesResponse> => {
  const { gp, inr } = validateGpInrParams(event)
  // `antrag` only for a draft an Initiativantrag carries whole; the motion resolved once (22.12.2026, `readDraftLawStationPair`).
  const { from, to, motion } = await readDraftLawStationPair(event, gp, inr)
  return getParagraphTitles(gp, inr, from, to, motion)
})
