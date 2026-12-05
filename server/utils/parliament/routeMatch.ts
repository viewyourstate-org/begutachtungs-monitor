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
 * Begutachtung began before the motion arrived; „belegt" from STRONG_SHARE
 * on, with a passage of SHARED_PASSAGE words both share word for word,
 * carries the route, and the best-scoring draft that is „belegt" wins;
 * where none is, the motion is named as carrying a part of a consulted
 * text only, from FLOOR_SHARE on. A text
 * under MIN_JUDGED_SHINGLES is judged by nothing. Both texts are read
 * without the frame of an amendment (`withoutAmendmentFrame`).
 *
 * EVERY DRAFT is held against the motions, as in the script (04.12.2026):
 * a motion's best draft may be one that became a Regierungsvorlage — the
 * same text then went both ways, and the documented chain wins, so the
 * motion is that draft's route of none (`hasVorlage`). Choosing among the
 * drafts without a Vorlage alone would hand such a motion to the next-best
 * one, an older Novelle to the same law. A hit below „belegt" is partial
 * whichever draft it lands on, as in the script.
 *
 * ONE MOTION, SEVERAL DRAFTS (05.12.2026): a motion carries every draft that
 * is „belegt" in it on its own and whose text stands apart from the drafts
 * it already carries (`carriedDrafts`), so a motion that joins two
 * ministries' drafts is the route of both. An older Novelle does not get in
 * that way: it would have to be „belegt" on its own, a provision included.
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
  shinglesWithFormulae: Uint32Array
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
  const doubts: Record<MotionRoute, Set<number>> = { initiativantrag: new Set(), ausschussantrag: new Set() }
  const judged = drafts.filter((d) => d.shingles.length >= MIN_JUDGED_SHINGLES)
  for (const m of motions) {
    if (m.shingles.length < MIN_JUDGED_SHINGLES) continue
    const candidates = candidatesOf(m, judged)
    if (!candidates.length) continue
    const carried = carriedDrafts(m, candidates)
    if (!carried.length) {
      doubts[m.route].add(m.inr)
      continue
    }
    for (const c of carried) {
      if (c.draft.hasVorlage) continue
      const path: MotionPath = {
        motion: { citation: m.citation, inr: m.inr, title: m.title, einlangen: m.einlangen, bgblNumber: m.bgblNumber },
        draftShare: round2(c.draftShare),
        motionShare: round2(c.motionShare),
        duringFrist: c.draft.deadline !== null && m.einlangen <= c.draft.deadline,
        ...(m.route === 'ausschussantrag' ? { route: 'ausschussantrag' as const } : {}),
      }
      // Two motions on one draft: the one that carries more of it is the
      // route, the other one carries a part of a consulted text.
      const held = paths[c.draft.inr]
      if (!held || path.draftShare > held.draftShare) {
        if (held) doubts[held.route ?? 'initiativantrag'].add(held.motion.inr)
        paths[c.draft.inr] = path
      } else doubts[m.route].add(m.inr)
    }
  }
  // A motion that is some draft's route is no doubt, though it lost another draft.
  const routes = new Set(Object.values(paths).map((p) => `${p.route ?? 'initiativantrag'}/${p.motion.inr}`))
  const partial: RouteMatch['partial'] = { initiativantrag: [], ausschussantrag: [] }
  for (const route of ['initiativantrag', 'ausschussantrag'] as const) {
    partial[route] = [...doubts[route]].filter((inr) => !routes.has(`${route}/${inr}`)).sort((a, b) => a - b)
  }
  return { paths, partial }
}

/** A draft a motion is held against, with the share of each in the other; `score`, the share of the shorter text in the longer. */
export interface Candidate { draft: RouteDraft; draftShare: number; motionShare: number; score: number }

/**
 * The drafts a motion is judged against, best first: every draft of at
 * least MIN_JUDGED_SHINGLES (`judged`, filtered by the caller) whose
 * Begutachtung began before the motion arrived and that reaches
 * FLOOR_SHARE. The script that writes the closed periods' table judges
 * with this and `carriedDrafts` too (`meAntragJoin.ts`).
 */
export function candidatesOf(m: RouteMotion, judged: readonly RouteDraft[]): Candidate[] {
  const out: Candidate[] = []
  for (const d of judged) {
    if (!(d.start < m.einlangen)) continue
    // The share of the shorter text found in the longer (`containment`).
    const { aInB: motionShare, bInA: draftShare } = sharesOf(m.shingles, d.shingles)
    const score = Math.max(motionShare, draftShare)
    if (score >= FLOOR_SHARE) out.push({ draft: d, draftShare, motionShare, score })
  }
  return out.sort((a, b) => b.score - a.score)
}

/**
 * The drafts a motion carries, best first (05.12.2026): the best-scoring
 * draft that is „belegt" — the share and a passage both share — and with it
 * every further draft that is „belegt" on its own and shares no more than
 * FLOOR_SHARE with a draft already taken. A better-scoring draft that is
 * not „belegt" (last year's Novelle to a law passed every year on one
 * template, its sentences without a passage of its own) does not hide the
 * draft the motion did carry. 2586/A XXVII carries the
 * Tierschutz draft (198/ME) and the Tiertransport draft (200/ME), each
 * almost whole; until then only the better of the two got the route, and
 * which one that was turned on the third decimal. Two versions of one text
 * share far more than the floor, so a draft sent out again does not take
 * the route beside its predecessor. Empty where none is „belegt".
 */
export function carriedDrafts(m: RouteMotion, candidates: readonly Candidate[]): Candidate[] {
  const belegt = (c: Candidate) => c.score >= STRONG_SHARE && longestSharedPassage(m.sequence, c.draft.shinglesWithFormulae) >= SHARED_PASSAGE
  const first = candidates.find(belegt)
  if (!first) return []
  const carried = [first]
  for (const c of candidates) {
    if (c.score < STRONG_SHARE) break
    if (c === first) continue
    const apart = carried.every((k) => {
      const { aInB, bInA } = sharesOf(c.draft.shingles, k.draft.shingles)
      return Math.max(aInB, bInA) < FLOOR_SHARE
    })
    if (apart && belegt(c)) carried.push(c)
  }
  return carried
}

const round2 = (x: number): number => Math.round(x * 100) / 100
