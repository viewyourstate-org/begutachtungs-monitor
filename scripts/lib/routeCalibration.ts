/**
 * Whether the motion routes' calibration still separates (04.12.2026): the
 * judgement of `scripts/ci/routeCalibration.ts`, apart so vitest runs it.
 */
import { FLOOR_SHARE } from '../../server/utils/lawtext/textMatch'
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
  /* The script sets its threshold at three times the worst false pair, so
   * no false pair ever clears it; what breaks is the server's side. The
   * server judges with fixed constants and names a partial match from
   * FLOOR_SHARE on. Where the false pairs lift the script's threshold above
   * that floor, a partial match on the server can be noise. */
  if (r.method.threshold > FLOOR_SHARE) {
    out.push({
      title: `Schwelle ${r.method.threshold} über dem Boden ${FLOOR_SHARE}`,
      text: `Das schlechteste der ${c.noisePairs} versetzten falschen Paare liegt bei ${c.noiseMax}; die Schwelle stieg damit auf ${r.method.threshold}. Der Server nennt Teil-Treffer weiter ab ${FLOOR_SHARE}, darunter können jetzt falsche sein.`,
    })
  }
  return out
}

/** The pairs the run set aside, for the reader of a finding. */
export function setAsideLines(r: MeAntragReport): string[] {
  return (r.calibration.setAside ?? []).map((p) => `- ${p.me}/ME gegen ${p.rv} d.B.: ${p.score}, ${p.run} Wörter am Stück`)
}
