/**
 * The two files the base-rate measurement passes between its halves.
 *
 * `corpus/begutachtungSkipped.ts` writes `<GP>-skipped.json` and reads
 * `<GP>-me-antrag.json`; `corpus/meAntragJoin.ts` does the reverse. They are
 * separate scripts because the text join loads one document per Gegenstand
 * and has a completely different runtime — but they have to agree on the
 * shape, and two copies of that agreement drift on the day one of them
 * learns a field. Same reason `lib/gateGoldenKeys.ts` exists.
 *
 * Types only: nothing here runs, so neither script imports the other.
 */

/** One enacted law, keyed by its BGBl number — the unit of the base rate. */
export interface SkippedRow {
  /** `I` for a Regierungsvorlage, `A` for a selbständiger Antrag. */
  ityp: string
  inr: string
  citation: string
  title: string
  date: string
  /** The BGBl number this row is about; the item's own list is collapsed to it. */
  bgbl: string
  enacted: boolean
  einlangen: string | null
  /** Klubkürzel of the named Antragsteller:innen, sorted. */
  clubs: string[]
  /** `<GP>/ME/<inr>` of the Ministerialentwurf the Regierungsvorlage names, or null. */
  me: string | null
  meVerified: boolean
  consulted: boolean
  exemptReason: string | null
  /** Only on the Antrag rows the report classifies; absent in the file. */
  kind?: string
}

export interface SkippedReport {
  gp: string
  measuredAt: string
  totals: Record<string, unknown>
  antragKinds: { kind: string; n: number }[]
  vorgeschichte: unknown[]
  collisions: { bgbl: string; a: unknown; b: unknown }[]
  rows: SkippedRow[]
}

/** One Initiativantrag the text join ties back to a Ministerialentwurf. */
export interface MeAntragHit {
  citation: string
  inr: string
  title: string
  bgbl: string
  einlangen: string
  kind: string | null
  meInr: string
  meTitle: string
  meStart: string | null
  meFrist: string | null
  meBecameRv: boolean
  /** Containment of the shorter text in the longer one, 0…1. */
  score: number
  jaccard: number
  /** The longest passage, in words, both texts share word for word (05.12.2026). Absent in older reports. */
  passage?: number
  /** „belegt“: above the read-off gap and with a shared passage (`SHARED_PASSAGE`); this one carries the correction. */
  strong: boolean
  titleIdentical: boolean
  /** Filed while the Begutachtungsfrist of that draft was still running. */
  fristOffen: boolean
  weitereKandidaten: number
  /**
   * Further drafts this motion carries, each „belegt" on its own and apart
   * from the drafts before it (05.12.2026, `carriedDrafts` in
   * `server/utils/parliament/routeMatch.ts`). Absent where it carries one.
   */
  alsoCarries?: Pick<MeAntragHit, 'meInr' | 'meTitle' | 'meStart' | 'meFrist' | 'meBecameRv' | 'score' | 'jaccard' | 'passage' | 'fristOffen'>[]
}

export interface MeAntragReport {
  gp: string
  measuredAt: string
  /** `threshold`: the floor matches are named from (`FLOOR_SHARE`) since 05.12.2026; until then three times the worst sampled false pair. */
  method: { shingle: number; sketchMod: number; threshold: number }
  calibration: {
    measure: string
    truePairs: number
    trueP05: number
    trueMedian: number
    asymPairs: number
    asymP05: number
    asymRecall: number
    noisePairs: number
    noiseP95: number
    noiseMax: number
    recall: number
    /** Documented pairs the server would call „belegt“: the share and a shared passage (05.12.2026). Absent in older reports. */
    strongRecall?: number
    /** False pairs at or above the floor: doubts on the server, never routes. */
    falsePositives: number
    /** False pairs that share a provision word for word, left out of the false ones (04.12.2026). Absent in older reports. */
    setAside?: { me: string; rv: string; score: number; run: number }[]
    /** Every false pair at or above the floor, by name (05.12.2026). Absent in older reports. */
    overFloor?: { me: string; rv: string; score: number; run: number }[]
    /** Set-aside pairs that reach „belegt“: foreign pairs the server would read as a route, for a person to judge (05.12.2026). */
    falseRoutes?: { me: string; rv: string; score: number; run: number }[]
  }
  antraegeGeprueft: number
  antraegeZuKurz: number
  zuKurz: { citation: string; title: string; sketchSize: number }[]
  treffer: number
  trefferBelegt: number
  strongThreshold: number
  hits: MeAntragHit[]
}
