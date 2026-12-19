/**
 * The committed file of „Gesetzestext seit der Einbringung" (`shared/data/antrag-nach-einbringung.json`,
 * written by `pnpm corpus:antrag-fuellung -- --gp <GP> --write`), read on the
 * server only: `/api/antraege` puts each Antrag's entry on its row. No page
 * imports it, so it never travels to the browser whole
 * (`AFTER_MOVING_PERIODS` in `shared/utils/antragAfterMoving.ts`).
 */
import afterMovingFile from '../../../shared/data/antrag-nach-einbringung.json'
import type { AfterMoving, AfterMovingPeriod } from '#shared/utils/antragAfterMoving'

export const ANTRAG_AFTER_MOVING: Readonly<Record<string, AfterMovingPeriod | undefined>> = afterMovingFile as Record<string, AfterMovingPeriod>

/** The period's entry for one Antrag; undefined where the period or the Antrag is not in it. */
export function afterMovingEntry(gp: string, inr: number): AfterMoving | undefined {
  return ANTRAG_AFTER_MOVING[gp]?.antraege[String(inr)]
}
