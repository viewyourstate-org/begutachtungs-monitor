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
 * from STRONG_SHARE on, with a passage of SHARED_PASSAGE words both share
 * word for word, carries the route; below either the motion is named as
 * carrying a part of a consulted text only, from FLOOR_SHARE on. A text
 * under MIN_JUDGED_SHINGLES is judged by nothing. Both texts are read
 * without the frame of an amendment (`withoutAmendmentFrame`).
 *
 * EVERY DRAFT is held against the motions, as in the script (04.12.2026):
 * a motion's best draft may be one that became a Regierungsvorlage — the
 * same text then went both ways, and the documented chain wins, so the
 * motion is the route of no draft (`hasVorlage`). Choosing among the drafts
 * without a Vorlage alone would hand such a motion to the next-best one, an
 * older Novelle to the same law. A hit below „belegt" is partial whichever
 * draft it lands on, as in the script.
 *
 * PURE MODULE — no Nuxt auto-imports, no I/O.
 */
import type { MotionPath, MotionRoute } from '../../../shared/types'
import { FLOOR_SHARE, MIN_JUDGED_SHINGLES, SHARED_PASSAGE, STRONG_SHARE, longestSharedPassage, sharesOf } from '../lawtext/textMatch'

export interface RouteDraft {
  inr: number
  /** The day the Begutachtung began, ISO. */
  start: string
  /** The Fristende, ISO, or null. */
  deadline: string | null
  /** The draft's record names a Regierungsvorlage: it competes for a motion, and is the route of none. */
  hasVorlage: boolean
  /** Without the formulae: what the shares count. */
  shingles: Uint32Array
  /** With them: where a motion's passage is looked up (`longestSharedPassage`). */
  every: Uint32Array
}

export interface RouteMotion {
  route: MotionRoute
  inr: number
  /** „1162/A", „684 d.B." */
  citation: string
  title: string
  /** Einlangen in the Nationalrat, ISO. */
  einlangen: string
  /** „Bundesgesetzblatt I Nr. 106/2026" */
  bgblNumber: string
  shingles: Uint32Array
  /** In reading order: the side a shared passage is read along. */
  sequence: Uint32Array
}

export interface RouteMatch {
  /** By draft number: the motion that carries the draft's text („belegt"). */
  paths: Record<number, MotionPath>
  /**
   * Motions with a part of a consulted text, by route and number — and a
   * motion that carries a draft another motion carries more of: its law is
   * no law „ohne Begutachtung“, and only one motion can be the draft's route.
   */
  partial: Record<MotionRoute, number[]>
}

export function matchRoutes(drafts: readonly RouteDraft[], motions: readonly RouteMotion[]): RouteMatch {
  const paths: Record<number, MotionPath> = {}
  const partial: RouteMatch['partial'] = { initiativantrag: [], ausschussantrag: [] }
  const judged = drafts.filter((d) => d.shingles.length >= MIN_JUDGED_SHINGLES)
  for (const m of motions) {
    if (m.shingles.length < MIN_JUDGED_SHINGLES) continue
    let best: { draft: RouteDraft; draftShare: number; motionShare: number; score: number } | null = null
    for (const d of judged) {
      if (!(d.start < m.einlangen)) continue
      // The share of the shorter text found in the longer (`containment`).
      const { aInB: motionShare, bInA: draftShare } = sharesOf(m.shingles, d.shingles)
      const score = Math.max(motionShare, draftShare)
      if (score >= FLOOR_SHARE && (!best || score > best.score)) best = { draft: d, draftShare, motionShare, score }
    }
    if (!best) continue
    if (best.score < STRONG_SHARE || longestSharedPassage(m.sequence, best.draft.every) < SHARED_PASSAGE) {
      partial[m.route].push(m.inr)
      continue
    }
    if (best.draft.hasVorlage) continue
    const path: MotionPath = {
      motion: { citation: m.citation, inr: m.inr, title: m.title, einlangen: m.einlangen, bgblNumber: m.bgblNumber },
      draftShare: round2(best.draftShare),
      motionShare: round2(best.motionShare),
      duringFrist: best.draft.deadline !== null && m.einlangen <= best.draft.deadline,
      ...(m.route === 'ausschussantrag' ? { route: 'ausschussantrag' as const } : {}),
    }
    // Two motions on one draft: the one that carries more of it is the
    // route, the other one carries a part of a consulted text.
    const held = paths[best.draft.inr]
    if (!held || path.draftShare > held.draftShare) {
      if (held) partial[held.route ?? 'initiativantrag'].push(held.motion.inr)
      paths[best.draft.inr] = path
    } else partial[m.route].push(m.inr)
  }
  partial.initiativantrag.sort((a, b) => a - b)
  partial.ausschussantrag.sort((a, b) => a - b)
  return { paths, partial }
}

const round2 = (x: number): number => Math.round(x * 100) / 100
