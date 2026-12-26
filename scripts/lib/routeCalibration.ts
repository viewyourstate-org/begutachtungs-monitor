/**
 * Whether the motion routes' calibration still separates (04.12.2026): the
 * judgement of `scripts/ci/routeCalibration.ts`, apart so vitest runs it.
 */
import { FLOOR_SHARE, SHARED_PASSAGE, STRONG_SHARE } from '../../server/utils/lawtext/textMatch'
import type { MeAntragReport } from './skippedReport'

/** Below this share of documented pairs over the floor the matcher misses true routes. */
export const MIN_RECALL = 0.95

/**
 * Below this share of documented pairs „belegt" (the share and a shared
 * passage) the matcher misses routes it should name (05.12.2026). Measured:
 * 93 % in XXVI, 92 % in XXVII, 94 % in XXVIII; the pairs it misses are
 * Vorlagen rewritten after the Begutachtung, whose longest shared passage
 * stays under SHARED_PASSAGE words.
 */
export const MIN_STRONG_RECALL = 0.85

/**
 * Foreign pairs a person has read and judged (05.12.2026): two texts that
 * really share a provision, which a draft's record does not name as its
 * Vorlage. The alarm names a pair that would read as a route until it
 * stands here, so it can close once judged and fire again on the next one.
 * Add a pair with the reason the texts were read to share it.
 */
export interface JudgedPair { gp: string; me: string; rv: string; why: string }
export const JUDGED_PAIRS: readonly JudgedPair[] = []

export interface CalibrationFinding {
  /** One line, for the issue's title. */
  title: string
  text: string
}

/** What a report says is wrong with the calibration; empty where it separates. */
export function calibrationFindings(r: Pick<MeAntragReport, 'gp' | 'method' | 'calibration'>, judgedPairs: readonly JudgedPair[] = JUDGED_PAIRS): CalibrationFinding[] {
  const c = r.calibration
  const out: CalibrationFinding[] = []
  if (c.truePairs === 0) out.push({ title: 'keine belegten Paare', text: `Keine Entwurf → Vorlage-Paare in GP ${r.gp}: die Kalibrierung hat nichts, woran sie messen kann.` })
  else {
    if (c.recall < MIN_RECALL) {
      out.push({
        title: `nur ${Math.round(c.recall * 100)} % der belegten Paare über dem Boden`,
        text: `Nur ${Math.round(c.recall * 100)} % der ${c.truePairs} belegten Paare (Entwurf → eigene Regierungsvorlage) erreichen den Boden ${FLOOR_SHARE} (verlangt: ${MIN_RECALL * 100} %). Das Maß findet wahre Wege nicht mehr.`,
      })
    }
    if (c.strongRecall !== undefined && c.strongRecall < MIN_STRONG_RECALL) {
      out.push({
        title: `nur ${Math.round(c.strongRecall * 100)} % der belegten Paare „belegt“`,
        text: `Nur ${Math.round(c.strongRecall * 100)} % der ${c.truePairs} belegten Paare erreichen „belegt“ (${STRONG_SHARE} und ${SHARED_PASSAGE} Wörter am Stück; verlangt: ${MIN_STRONG_RECALL * 100} %). Der Server nennt Wege nicht mehr, die er nennen sollte.`,
      })
    }
  }
  /* Every foreign pair is judged, not a sample of shifted pairs: a threshold
   * set from such a sample moved with the list's order.
   *
   * The server judges with fixed rules: from FLOOR_SHARE a motion carries a
   * part of a consulted text, a doubt that costs a law its row; from
   * STRONG_SHARE with a shared passage it is a draft's route, a claim. Only
   * the claim can be false in a way a reader sees, so the alarm names every
   * foreign pair that would read as one, for a person to judge. The false
   * pairs over the floor are named in the report, not alarmed on. */
  const judged = new Set(judgedPairs.filter((p) => p.gp === r.gp).map((p) => `${p.me}/${p.rv}`))
  const routes = (c.falseRoutes ?? []).filter((p) => !judged.has(`${p.me}/${p.rv}`))
  if (routes.length) {
    out.push({
      title: `${routes.length === 1 ? 'ein fremdes Paar' : `${routes.length} fremde Paare`} als Weg lesbar`,
      text: `${routes.map((p) => `${p.me}/ME gegen ${p.rv} d.B. (${p.score}, ${p.run} Wörter am Stück)`).join('; ')}: ` +
        `kein dokumentiertes Paar, aber über „belegt“ (${STRONG_SHARE}) und mit einer gemeinsamen Passage. ` +
        'Von Hand prüfen, ob die beiden Texte eine Bestimmung teilen (dann ist es kein falsches Paar: in `JUDGED_PAIRS` eintragen) oder nur eine Vorlage, die jedes Jahr wiederkehrt.',
    })
  }
  return out
}

/** The pairs the run set aside, for the reader of a finding. */
export function setAsideLines(r: MeAntragReport): string[] {
  return (r.calibration.setAside ?? []).map((p) => `- ${p.me}/ME gegen ${p.rv} d.B.: ${p.score}, ${p.run} Wörter am Stück`)
}

/** The false pairs at or above the floor, for the reader of a report: each is a doubt on the server. */
export function overFloorLines(r: MeAntragReport): string[] {
  return (r.calibration.overFloor ?? []).map((p) => `- ${p.me}/ME gegen ${p.rv} d.B.: ${p.score}, ${p.run} Wörter am Stück`)
}
