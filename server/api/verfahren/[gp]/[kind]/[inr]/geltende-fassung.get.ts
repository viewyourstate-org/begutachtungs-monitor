/**
 * The laws the item's Kundmachung changed, at their geltende Fassung in RIS
 * — the draft's endpoint of the same name. The Kundmachung is the one the
 * item's comparison reads (`kundmachungOfItem`, 22.12.2026): Parliament's
 * link, the Einspruch's where the Bundesrat objected, RIS by the item's key
 * where neither names one, and RIS's law where it names the item only on
 * another than the link's.
 */
import type { BgblLawsResponse } from '#shared/types'
import { bgblShortDe } from '#shared/utils/citations'
import { validateVorlageParams } from '../../../../../utils/http/params'
import { kundmachungOfItem } from '../../../../../utils/diff/kundmachungOfItem'
import { requireVorlageItem } from '../../../../../utils/parliament/vorlageDetail'
import { readBgblLaws } from '../../../../../utils/kons/konsCache'

export default defineEventHandler(async (event): Promise<BgblLawsResponse> => {
  const root = validateVorlageParams(event)
  await requireVorlageItem(root)
  const detail = await getGegenstand(root.gp, root.ityp, root.inr)
  const reached = await kundmachungOfItem(root, detail.content, null)
  // A step that did not answer is no „none": the request fails, as a
  // failed read of the Einspruch did before.
  if (reached.failed) throw reached.failed
  const bgblNumber = reached.number
  if (!bgblNumber) return { bgbl: null, laws: [] }
  const { laws, repealed } = await readBgblLaws(bgblNumber)
  return { bgbl: bgblShortDe(bgblNumber) ?? bgblNumber, laws, repealed }
})
