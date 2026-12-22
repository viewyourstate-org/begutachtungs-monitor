/**
 * The motion that carries a draft whole, for the draft's § comparison
 * (22.12.2026): the Initiativantrag whose text the draft's page follows
 * into „Im Parlament" and „Im Bundesgesetzblatt" (`MotionRecord`), so the
 * comparison can run Entwurf → Initiativantrag → … → Kundmachung on the
 * draft's own root.
 *
 * Read the way the draft's detail reads it (`getDraftDetail`): no
 * Regierungsvorlage in the draft's stage record, the Frist over, and the
 * period's motion routes within their budget (`routePathsWithin`; past it
 * the measured table answers) naming a motion that carries the draft
 * (`carriesDraft`). The other drafts the same motion carries whole are the
 * bundle — by wording, not by any record of Parliament's.
 */
import type { LawStationId, MotionPath, MotionRoute } from '#shared/types'
import { DEFAULT_LAW_STATION_PAIR, DRAFT_LAW_STATIONS, LAW_STATION_ORDER } from '#shared/utils/lawStations'
import { carriesDraft, draftsCarriedBy } from '#shared/utils/motionPath'
import { findRvLinks, parseStages } from '../parliament/detailJson'
import { getGegenstand, requireDraft } from '../parliament/drafts'
import { routePathsWithin } from '../parliament/routePathsService'

/** As the draft's detail waits for the routes (`ROUTES_BUDGET_MS` there). */
const ROUTES_BUDGET_MS = 2_000

export interface DraftMotion {
  kind: MotionRoute
  /** The motion's number, of the draft's period (`MotionPath.motion.inr`). */
  inr: number
  path: MotionPath
  /** The other drafts of the period the motion carries whole, by number. */
  alsoCarries: { gp: string; inr: number }[]
}

/**
 * The draft's whole-carrying motion, or null — a draft with a Vorlage, a
 * running Frist, a partial match, none. A draft list or record that does
 * not answer is not caught: the comparison that asks says it is not
 * available right now, as for its other reads.
 */
export async function draftMotionOf(gp: string, inr: number): Promise<DraftMotion | null> {
  const [summary, detail] = await Promise.all([requireDraft(gp, inr), getGegenstand(gp, 'ME', inr)])
  if (summary.active) return null
  let rvLinked: boolean
  try {
    rvLinked = findRvLinks(parseStages(detail.content?.stages)).length > 0
  } catch {
    // An unreadable stage record claims nothing — and moves no station.
    return null
  }
  if (rvLinked) return null
  const routes = await routePathsWithin(gp, ROUTES_BUDGET_MS)
  const path = routes.paths[inr]
  if (!carriesDraft(path)) return null
  const kind = path.route ?? 'initiativantrag'
  const alsoCarries = draftsCarriedBy(routes.paths, gp, kind, path.motion.inr)
    .filter((d) => d.inr !== inr && carriesDraft(d.path))
    .map((d) => ({ gp: d.gp, inr: d.inr }))
  return { kind, inr: path.motion.inr, path, alsoCarries }
}

/**
 * The part of a comparison's cache key that names the motion: a draft's key
 * stays what it was without one, and a motion found, lost or changed, or a
 * bundle that grew, is a key of its own — never a stale pair.
 */
export function motionKeyOf(motion: Pick<DraftMotion, 'kind' | 'inr' | 'alsoCarries'> | null): string {
  if (!motion) return ''
  const also = motion.alsoCarries.map((d) => d.inr).join('+')
  return `-${motion.kind === 'ausschussantrag' ? 'I' : 'A'}${motion.inr}${also ? `+${also}` : ''}`
}

/**
 * The stations a draft's comparison may name: the draft's
 * (`DRAFT_LAW_STATIONS`) — and `antrag` only for a draft a motion carries
 * whole. The motion is looked up only where the request names `antrag`,
 * so every other request costs what it did, and a draft without such a
 * motion refuses it as before (`readLawStationPair`'s 400).
 */
export async function draftLawScope(
  gp: string,
  inr: number,
  named: readonly (string | undefined)[],
): Promise<{ stations: readonly LawStationId[]; defaultPair: { from: LawStationId; to: LawStationId } }> {
  const plain = { stations: DRAFT_LAW_STATIONS, defaultPair: DEFAULT_LAW_STATION_PAIR }
  if (!named.includes('antrag')) return plain
  // Not caught: a lookup that fails is no proof the draft has no motion,
  // and a 400 would say the station does not exist.
  const motion = await draftMotionOf(gp, inr)
  return motion ? { stations: LAW_STATION_ORDER, defaultPair: DEFAULT_LAW_STATION_PAIR } : plain
}
