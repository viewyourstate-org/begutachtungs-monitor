/**
 * „Gesetzestext seit der Einbringung" from the comparison's answers: what one
 * pair of stations gave, and the fact the row shows (22.12.2026; the fact:
 * `shared/utils/antragAfterMoving.ts`, the rule: `docs/decisions/lists.md`).
 *
 * ONE RULE FOR THE FILE AND THE LIVE COUNT. The script that writes the
 * period's file (`scripts/corpus/antragFuellung.ts`) and the list's live
 * count for the Anträge decided since (`antragAfterMovingLive.ts`) both
 * read `getRootLawDiff` through `measureAfterMoving` and decide the fact
 * here, so a row says the same whichever of the two counted it.
 *
 * Pure: no Nitro globals, so vitest runs it as it is.
 */
import type { AntragKind, LawDiffResponse, LawDiffUnit, LawStationId } from '#shared/types'
import { afterMovingOf, type AfterMoving, type AfterMovingOutcome, type AfterMovingStation } from '#shared/utils/antragAfterMoving'

/** The stations after the Antrag, in the order they are compared. */
export const AFTER_MOVING_LATER = ['ausschuss', 'plenum', 'bgbl'] as const satisfies readonly AfterMovingStation[]

/**
 * One pair's comparison as `getRootLawDiff` answered, richer than the fact
 * needs: the script writes the units and laws per station into its TSV and
 * its reading samples.
 */
export type StationOutcome =
  | {
    kind: 'compared'
    stats: LawDiffResponse['stats']
    lawsOnlyInTo: number
    lawsOnlyInToUnits: number
    lawsOnlyInFrom: number
    lawsOnlyInFromUnits: number
    addedLaws: number
    unitIds: string[]
    /** Units on the left that took part (total − inserted) plus the laws only the left carries. */
    fromUnits: number
    /** Units on the right (total − removed). */
    toUnits: number
    inserted: LawDiffUnit[]
  }
  /** The station does not exist: no changed text published, not promulgated, … */
  | { kind: 'absent'; reason: string }
  /** The station exists, its text is no comparable document (PDF only). */
  | { kind: 'pdf'; reason: string }
  /** Both texts read, the comparison refused them (no §, no pair). */
  | { kind: 'unreadable'; reason: string }
  /** The call threw: a source did not answer. */
  | { kind: 'error'; reason: string }

/** The answer of `getRootLawDiff` for `from` → `to`, as an outcome. */
export function outcomeOfDiff(r: LawDiffResponse, from: LawStationId, to: LawStationId): StationOutcome {
  if (r.available) {
    const s = r.stats
    const fromLawUnits = r.lawsOnlyInFrom.reduce((n, e) => n + e.units, 0)
    return {
      kind: 'compared',
      stats: s,
      lawsOnlyInTo: r.lawsOnlyInTo.length,
      lawsOnlyInToUnits: r.lawsOnlyInTo.reduce((n, e) => n + e.units, 0),
      lawsOnlyInFrom: r.lawsOnlyInFrom.length,
      lawsOnlyInFromUnits: fromLawUnits,
      addedLaws: r.addedLaws.length,
      unitIds: r.units.map((u) => u.id),
      fromUnits: s.total - s.inserted + fromLawUnits,
      toUnits: s.total - s.removed,
      inserted: r.units.filter((u) => u.change === 'inserted'),
    }
  }
  const reason = r.unavailableReason ?? '?'
  const station = (id: LawStationId) => r.stations.find((s) => s.id === id)
  if (!station(to)) return { kind: 'absent', reason }
  // The Antrag's own text missing beside a later one: a comparison the
  // service could not make, in its own sentence — never „no later text".
  if (!station(from)) return { kind: 'unreadable', reason }
  if (!station(to)!.comparable || !station(from)!.comparable) return { kind: 'pdf', reason }
  return { kind: 'unreadable', reason }
}

/** A call that threw: a source did not answer. */
export function errorOutcome(err: unknown): StationOutcome {
  return { kind: 'error', reason: String((err as Error)?.message ?? err).slice(0, 200) }
}

/** The outcome in the shape `afterMovingOf` reads. */
export function toShared(o: StationOutcome): AfterMovingOutcome {
  if (o.kind !== 'compared') return o
  return { kind: 'compared', stats: o.stats, lawsOnlyInFrom: { laws: o.lawsOnlyInFrom, units: o.lawsOnlyInFromUnits }, lawsOnlyInTo: o.lawsOnlyInTo, unitIds: o.unitIds }
}

/** The fact from the steps' outcomes (`afterMovingOf`); null where a source failed. */
export function afterMovingFromOutcomes(
  at: Readonly<Record<AfterMovingStation, StationOutcome>>,
  committeeToPlenary: StationOutcome | null,
): AfterMoving | null {
  return afterMovingOf(
    { ausschuss: toShared(at.ausschuss), plenum: toShared(at.plenum), bgbl: toShared(at.bgbl) },
    committeeToPlenary && toShared(committeeToPlenary),
  )
}

/**
 * The fact a live count may show, and whether it may be kept for the day:
 * none where the measurement gave none (a source failed). Where RIS names
 * the Kundmachung (`promulgation`) while the comparison found no BGBl
 * station (Parliament's record not linked, or `law-diff` still holding
 * the day before), a count would stop at the Plenarfassung of a
 * promulgated law: none is shown (branch review, 22.12.2026). The gap
 * `measureAfterMoving` writes there instead of „no later text" is shown
 * as the script writes it. Neither is kept for the day, so the next count
 * after a short while finds the law once the comparison has it.
 */
export function liveFactOf(fact: AfterMoving | null, bgbl: StationOutcome, promulgation: string | null): { fact: AfterMoving | null; settled: boolean } {
  const lagging = promulgation !== null && bgbl.kind === 'absent'
  if (!fact) return { fact: null, settled: false }
  if (lagging && fact.kind === 'compared') return { fact: null, settled: false }
  return { fact, settled: !lagging }
}

/** A live count, and the day it was made: the list's credit dates the count by it. */
export interface LiveAfterMoving {
  fact: AfterMoving
  /** ISO day (Vienna) of the count. */
  on: string
}

/**
 * The live count's cache key: the Antrag, its kind (a d.B. number and an
 * Antrag's number are different items) and its Kundmachung, so that a
 * Kundmachung found later is counted afresh against the law's text rather
 * than served from a count that stopped at the Plenarfassung.
 */
export function afterMovingLiveKey(gp: string, kind: AntragKind, inr: number, promulgation: string | null): string {
  return `${gp}-${kind === 'ausschussantrag' ? 'I' : 'A'}-${inr}-${promulgation ? promulgation.replace(/[^0-9A-Za-z]+/g, '-') : 'none'}`
}
