/**
 * The committed file of „Gesetzestext seit der Einbringung" (`shared/data/antrag-nach-einbringung.json`,
 * written by `pnpm corpus:antrag-fuellung -- --gp <GP> --write`), read on the
 * server only: `/api/antraege` puts each Antrag's entry on its row. No page
 * imports it, so it never travels to the browser whole
 * (`AFTER_MOVING_PERIODS` in `shared/utils/antragAfterMoving.ts`).
 */
import afterMovingFile from '../../../shared/data/antrag-nach-einbringung.json'
import type { AntragKind } from '#shared/types'
import type { AfterMoving, AfterMovingPeriod } from '#shared/utils/antragAfterMoving'

export const ANTRAG_AFTER_MOVING: Readonly<Record<string, AfterMovingPeriod | undefined>> = afterMovingFile as Record<string, AfterMovingPeriod>

/**
 * The entry as the row may show it: none where the Antrag was promulgated
 * after the file's day (branch review, 19.12.2026). The run then saw an
 * earlier state — no later text, a count that stopped at the
 * Plenarfassung, a gap of a station since passed — and the entry would
 * keep saying it; without one the list says the Antrag is not counted yet
 * (`afterMovingGapNotes`) until the next run.
 */
export function afterMovingEntryFor(gp: string, kind: AntragKind, inr: number, promulgatedOn: string | null): AfterMoving | null {
  // Each kind its own run (22.12.2026): a d.B. number and an Antrag's number are different items.
  const run = ANTRAG_AFTER_MOVING[gp]?.[kind]
  const entry = run?.entries[String(inr)]
  if (!run || !entry) return null
  return promulgatedOn && promulgatedOn > run.measured ? null : entry
}
