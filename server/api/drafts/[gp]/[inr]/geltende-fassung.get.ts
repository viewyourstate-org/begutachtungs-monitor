/**
 * GET /api/drafts/:gp/:inr/geltende-fassung → BgblLawsResponse:
 * the laws the draft's Bundesgesetzblatt changed, each linked to its
 * geltende Fassung in RIS (21.10.2026). The BGBl is the Vorlage's own or,
 * where Parliament names one, its successor Antrag's — the number the
 * station shows.
 *
 * FROM THE OUTCOME, NOT FROM THE PAGE (22.10.2026). The endpoint needs one
 * number and assembled the whole detail page for it: list 142 with its
 * retries, the RIS map, the station map, the related drafts of up to three
 * periods. `getDraftOutcome` reads the same number in the same order —
 * Parliament's link, the successor's where the Beschluss was not
 * promulgated, RIS where neither stands — from the two Gegenstand records
 * alone, all of them leaf caches the page has filled already.
 *
 * The list row first: an INR the period does not hold is a 404 out of the
 * cached list 81, before a Gegenstand is fetched — or cached — for it.
 *
 * A draft without a Vorlage whose text a motion carried whole (22.12.2026):
 * the motion's Kundmachung, which the draft's „Im Bundesgesetzblatt" shows
 * (`motionBgblNumberOf`, `motionRecordOf`). Asked here, not in
 * `getDraftOutcome`, whose other caller (`/api/dashboard/outcomes`) reads
 * the route itself and would pay for the motion's reads twice.
 */
import type { BgblLawsResponse } from '#shared/types'
import { validateGpInrParams } from '../../../../utils/http/params'
import { bgblShortDe } from '../../../../../shared/utils/citations'
import { readBgblLaws } from '../../../../utils/kons/konsCache'
import { draftMotionOf, motionBgblNumberOf } from '../../../../utils/diff/draftMotion'

export default defineEventHandler(async (event): Promise<BgblLawsResponse> => {
  const { gp, inr } = validateGpInrParams(event)
  await requireDraft(gp, inr)
  const outcome = await getDraftOutcome(gp, inr)
  const motion = outcome.rvCitation ? null : await draftMotionOf(gp, inr)
  const bgblNumber = outcome.bgblNumber ?? (motion ? await motionBgblNumberOf(gp, motion) : null)
  if (!bgblNumber) return { bgbl: null, laws: [] }
  const { laws, repealed } = await readBgblLaws(bgblNumber)
  return { bgbl: bgblShortDe(bgblNumber) ?? bgblNumber, laws, repealed }
})
