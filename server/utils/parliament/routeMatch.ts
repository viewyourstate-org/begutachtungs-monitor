/**
 * Which open drafts' Gesetzestext came to the Nationalrat as a motion
 * instead of a Regierungsvorlage — decided by wording, for the laws as they
 * arrive (04.12.2026). The live counterpart of `scripts/corpus/meAntragJoin.ts`
 * with the same measure and thresholds (`lawtext/textMatch.ts`).
 *
 * TWO ROUTES, one test:
 *  - the Initiativantrag (`A`), which MPs move;
 *  - the committee's own motion under § 27 GOG-NR (`BUA`, filed under its
 *    report's number), which no pointer links to a draft either. 129/ME
 *    XXVIII came so: 684 d.B. holds 63 % of the draft's text, BGBl. I
 *    Nr. 108/2026.
 *
 * WHAT IS JUDGED, as the script: a motion against every draft whose
 * Begutachtung began before the motion arrived; the best draft wins; „belegt"
 * from STRONG_SHARE on carries the route, between FLOOR_SHARE and it the
 * motion is named as carrying a part of a consulted text only. A text under
 * MIN_JUDGED_SHINGLES is judged by nothing.
 *
 * ONLY DRAFTS WITHOUT A VORLAGE are held against the motions here (the
 * script holds all and drops the hit where the draft became a Vorlage):
 * the live match must not read every draft of a period. A motion that
 * carries part of a draft WITH a Vorlage is therefore not named as partial
 * by this function; the measured table keeps naming the ones it found.
 *
 * PURE MODULE — no Nuxt auto-imports, no I/O.
 */
import type { AntragPath } from '../../../shared/types'
import { FLOOR_SHARE, MIN_JUDGED_SHINGLES, STRONG_SHARE, sharedShingles } from '../lawtext/textMatch'

export interface RouteDraft {
  inr: number
  /** The day the Begutachtung began, ISO. */
  start: string
  /** The Fristende, ISO, or null. */
  deadline: string | null
  shingles: Uint32Array
}

export interface RouteMotion {
  route: 'initiativantrag' | 'ausschussantrag'
  inr: number
  /** „1162/A", „684 d.B." */
  citation: string
  title: string
  /** Einlangen in the Nationalrat, ISO. */
  einlangen: string
  /** „Bundesgesetzblatt I Nr. 106/2026" */
  bgblNumber: string
  shingles: Uint32Array
}

export interface RouteMatch {
  /** By draft number: the motion that carries the draft's text („belegt"). */
  paths: Record<number, AntragPath>
  /** Motions with a part of a consulted text, by route and number. */
  partial: { initiativantrag: number[]; ausschussantrag: number[] }
}

export function matchRoutes(drafts: readonly RouteDraft[], motions: readonly RouteMotion[]): RouteMatch {
  const paths: Record<number, AntragPath> = {}
  const partial: RouteMatch['partial'] = { initiativantrag: [], ausschussantrag: [] }
  const judged = drafts.filter((d) => d.shingles.length >= MIN_JUDGED_SHINGLES)
  for (const m of motions) {
    if (m.shingles.length < MIN_JUDGED_SHINGLES) continue
    let best: { draft: RouteDraft; shared: number; score: number } | null = null
    for (const d of judged) {
      if (!(d.start < m.einlangen)) continue
      const shared = sharedShingles(m.shingles, d.shingles)
      const score = shared / Math.min(m.shingles.length, d.shingles.length)
      if (score >= FLOOR_SHARE && (!best || score > best.score)) best = { draft: d, shared, score }
    }
    if (!best) continue
    if (best.score < STRONG_SHARE) {
      partial[m.route].push(m.inr)
      continue
    }
    const path: AntragPath = {
      antrag: { citation: m.citation, inr: m.inr, title: m.title, einlangen: m.einlangen, bgblNumber: m.bgblNumber },
      draftShare: round2(best.shared / best.draft.shingles.length),
      antragShare: round2(best.shared / m.shingles.length),
      duringFrist: best.draft.deadline !== null && m.einlangen <= best.draft.deadline,
      ...(m.route === 'ausschussantrag' ? { route: 'ausschussantrag' as const } : {}),
    }
    // Two motions on one draft: the one that carries more of it.
    const held = paths[best.draft.inr]
    if (!held || path.draftShare > held.draftShare) paths[best.draft.inr] = path
  }
  partial.initiativantrag.sort((a, b) => a - b)
  partial.ausschussantrag.sort((a, b) => a - b)
  return { paths, partial }
}

const round2 = (x: number): number => Math.round(x * 100) / 100
