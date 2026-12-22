/**
 * The motion that carries a draft whole, for the draft's § comparison
 * (22.12.2026): the Initiativantrag whose text the draft's page follows
 * into „Im Parlament" and „Im Bundesgesetzblatt" (`MotionRecord`), so the
 * comparison can run Entwurf → Initiativantrag → … → Kundmachung on the
 * draft's own root.
 *
 * Decided by the page's own condition (`wholeCarryingPath`): no
 * Regierungsvorlage in the draft's stage record, the Frist over, and the
 * period's motion routes within their budget (`routePathsWithin`,
 * `ROUTES_BUDGET_MS`; past it the measured table answers) naming a motion
 * that carries the draft. The other drafts the same motion carries whole
 * are the bundle — by wording, not by any record of Parliament's.
 *
 * ONCE PER REQUEST, NOT CACHED. Each endpoint resolves the motion once
 * (`readDraftLawStationPair`) and hands it to the comparison, the § names
 * and their cache keys. A cache of its own would add a key and a TTL for
 * what is three cached reads already — the routes (`route-paths-v3`, with
 * stale serving), list 81 and the draft's record (leaf caches) —, and the
 * last two are asked only for a draft the routes name.
 */
import type { H3Event } from 'h3'
import type { LawStationId, MotionPath, MotionRoute, ProcedureRoot } from '#shared/types'
import { DEFAULT_LAW_STATION_PAIR, DRAFT_LAW_STATIONS, LAW_STATION_ORDER } from '#shared/utils/lawStations'
import { carriesDraft, draftsCarriedBy, motionComparedOnDraftRoot, wholeCarryingPath } from '#shared/utils/motionPath'
import { itypOfItemKind } from '#shared/utils/procedureRoot'
import { extractBgblLink, findComparisonRvLink, findRvLinks, parseStages } from '../parliament/detailJson'
import { getGegenstand, requireDraft } from '../parliament/drafts'
import { ROUTES_BUDGET_MS, routePathsWithin, type RoutePaths } from '../parliament/routePathsService'
import { readLawStationPair } from '../http/params'
import { findLawStations } from './stationDocuments'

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
 * running Frist, a partial match, none.
 *
 * Cheapest first: the routes, and where they are complete and name no
 * motion that carries the draft, that is the answer, without a further
 * read. Only a draft they name — or one they could not check through
 * (`checkedThrough`, the running period past its budget or with a gap) —
 * reads the list row and the stage record.
 *
 * Throws where the answer cannot be proved: a closed draft without a
 * Vorlage that incomplete routes name no motion for may still have one, and
 * „none" would make its comparison refuse `antrag` (a 400) or answer
 * without the motion under the plain key. The section says „Gerade nicht
 * abrufbar" instead, and nothing is stored. A draft list or record that
 * does not answer is not caught either, as for the comparison's other reads.
 */
export async function draftMotionOf(
  gp: string,
  inr: number,
  /** The period's routes where the caller has read them already (`motionDraftPageOf`), so they are not read twice. */
  given?: RoutePaths,
): Promise<DraftMotion | null> {
  const routes = given ?? await routePathsWithin(gp, ROUTES_BUDGET_MS)
  const named = routes.paths[inr]
  const proved = routes.checkedThrough === null
  if (!carriesDraft(named) && proved) return null
  const [summary, detail] = await Promise.all([requireDraft(gp, inr), getGegenstand(gp, 'ME', inr)])
  let rvLinked: boolean
  try {
    rvLinked = findRvLinks(parseStages(detail.content?.stages)).length > 0
  } catch {
    // An unreadable stage record claims nothing — and moves no station.
    return null
  }
  const path = wholeCarryingPath({ active: summary.active, rvLinked, path: named })
  if (!path) {
    if (summary.active || rvLinked || carriesDraft(named)) return null
    throw createError({ statusCode: 503, statusMessage: 'Gerade nicht abrufbar: die Anträge dieser Gesetzgebungsperiode' })
  }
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

/** The motion's item at Parliament: an Initiativantrag's `A`, a committee's motion its Ausschussbericht's `I`. */
export function motionItemOf(gp: string, motion: Pick<DraftMotion, 'kind' | 'inr'>): ProcedureRoot {
  return { gp, ityp: itypOfItemKind(motion.kind), inr: motion.inr }
}

type Gegenstand = Awaited<ReturnType<typeof getGegenstand>>

/**
 * The documents of a comparison's stations, for every reader of them — the
 * comparison (`readLawDiff`) and the § names' Promulgationsklauseln
 * (`paraTitleService`), so both read the same texts.
 *
 * A draft without a Vorlage whose text a motion carried whole (22.12.2026):
 * the motion's record stands where the Vorlage's would — an
 * Initiativantrag's ParlDion text is the `antrag` station, its versions are
 * Parliament's. The draft's own record lists no later station of its own
 * then; what it lists is dropped, so no text of two items is mixed. A
 * committee's motion lends no text (`motionComparedOnDraftRoot`), only its
 * Kundmachung, which the comparison reads off `motionDetail`.
 *
 * No catch on the motion's record, as for a Vorlage's.
 */
export async function lawStationsOf(
  root: ProcedureRoot,
  content: NonNullable<Gegenstand['content']>,
  motion: DraftMotion | null,
): Promise<{
  found: ReturnType<typeof findLawStations>
  /** The Vorlage whose text the comparison reads, on a draft's root. */
  rvLink: ReturnType<typeof findComparisonRvLink>
  /** The motion where it stands in for the Vorlage, else null. */
  viaMotion: DraftMotion | null
  motionItem: ProcedureRoot | null
  motionDetail: Gegenstand | null
}> {
  const isMe = root.ityp === 'ME'
  const found = findLawStations(content, root.ityp)
  // The Kundmachung of the Vorlage whose text this comparison reads, not
  // of the latest one: a split draft has one per Vorlage.
  const rvText = found.get('rv')
  const rvLink = isMe ? findComparisonRvLink(parseStages(content.stages), rvText?.html ?? rvText?.fallbackUrl) : null
  const viaMotion = isMe && !rvLink ? motion : null
  if (!viaMotion) return { found, rvLink, viaMotion: null, motionItem: null, motionDetail: null }
  const motionItem = motionItemOf(root.gp, viaMotion)
  const motionDetail = await getGegenstand(motionItem.gp, motionItem.ityp, motionItem.inr)
  for (const id of ['rv', 'ausschuss', 'plenum'] as const) found.delete(id)
  if (motionComparedOnDraftRoot(viaMotion.kind)) {
    const own = findLawStations(motionDetail.content ?? {}, motionItem.ityp)
    for (const id of ['antrag', 'ausschuss', 'plenum'] as const) {
      const station = own.get(id)
      if (station) found.set(id, station)
    }
  }
  return { found, rvLink, viaMotion, motionItem, motionDetail }
}

/**
 * The Kundmachung of the motion that carries a draft whole, as the draft's
 * „Im Bundesgesetzblatt" names it (`motionRecordOf`): the motion's own
 * link at Parliament, else the one the route proved — RIS's record of the
 * law names the motion (`routePathsService.ts`). For the endpoints the
 * section calls with the draft's number (`geltende-fassung`).
 */
export async function motionBgblNumberOf(gp: string, motion: DraftMotion): Promise<string> {
  const item = motionItemOf(gp, motion)
  const record = await getGegenstand(item.gp, item.ityp, item.inr).catch(() => null)
  return extractBgblLink(record?.content?.status?.bgbllinks)?.number ?? motion.path.motion.bgblNumber
}

/**
 * The pair a draft's comparison endpoint is asked for, and the motion that
 * carries the draft whole, resolved once for the request
 * (`draftMotionOf`): the stations are the draft's (`DRAFT_LAW_STATIONS`),
 * and `antrag` only where an Initiativantrag carries it
 * (`motionComparedOnDraftRoot`) — a committee's motion is not compared on
 * the draft's root, and any other draft refuses it as before
 * (`readLawStationPair`'s 400).
 */
export async function readDraftLawStationPair(
  event: H3Event,
  gp: string,
  inr: number,
): Promise<{ from: LawStationId; to: LawStationId; motion: DraftMotion | null }> {
  const motion = await draftMotionOf(gp, inr)
  const stations = motion && motionComparedOnDraftRoot(motion.kind) ? LAW_STATION_ORDER : DRAFT_LAW_STATIONS
  return { ...readLawStationPair(event, { stations, defaultPair: DEFAULT_LAW_STATION_PAIR }), motion }
}
