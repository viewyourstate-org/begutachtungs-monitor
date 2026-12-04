/**
 * Whether the motion routes' calibration still separates (04.12.2026): the
 * judgement of `scripts/ci/routeCalibration.ts`, apart so vitest runs it.
 */
import type { MeAntragReport } from './skippedReport'

/** Below this share of documented pairs over the threshold the matcher misses true routes. */
export const MIN_RECALL = 0.95

export interface CalibrationFinding {
  /** One line, for the issue's title. */
  title: string
  text: string
}

/** What a report says is wrong with the calibration; empty where it separates. */
export function calibrationFindings(r: Pick<MeAntragReport, 'gp' | 'method' | 'calibration'>): CalibrationFinding[] {
  const c = r.calibration
  const out: CalibrationFinding[] = []
  if (c.truePairs === 0) out.push({ title: 'keine belegten Paare', text: `Keine Entwurf → Vorlage-Paare in GP ${r.gp}: die Kalibrierung hat nichts, woran sie messen kann.` })
  else if (c.recall < MIN_RECALL) {
    out.push({
      title: `nur ${Math.round(c.recall * 100)} % der belegten Paare über der Schwelle`,
      text: `Nur ${Math.round(c.recall * 100)} % der ${c.truePairs} belegten Paare (Entwurf → eigene Regierungsvorlage) liegen über der Schwelle ${r.method.threshold} (verlangt: ${MIN_RECALL * 100} %). Das schlechteste falsche Paar liegt bei ${c.noiseMax}.`,
    })
  }
  if (c.falsePositives > 0) {
    out.push({
      title: `${c.falsePositives} falsche Paare über der Schwelle`,
      text: `${c.falsePositives} der ${c.noisePairs} versetzten falschen Paare liegen über der Schwelle ${r.method.threshold}.`,
    })
  }
  return out
}

/** The pairs the run set aside, for the reader of a finding. */
export function setAsideLines(r: MeAntragReport): string[] {
  return (r.calibration.setAside ?? []).map((p) => `- ${p.me}/ME gegen ${p.rv} d.B.: ${p.score}, ${p.run} Wörter am Stück`)
}
