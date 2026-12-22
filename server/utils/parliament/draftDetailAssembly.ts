/**
 * What a detail page says, once every fetch has answered — the assembly
 * step of `getDraftDetail`.
 *
 * PURE MODULE — no Nuxt auto-imports, only relative imports, so vitest can
 * execute the module directly. It stood inside `draftDetail.ts` until
 * 23.09.2026, below six parallel upstream calls, and four product decisions
 * were therefore asserted by nothing: what a failed statements fetch
 * degrades to, when the page may say „bisher keine Regierungsvorlage" at
 * all, when it still offers the second filing window, and which of a
 * Vorlage's files is THE text.
 *
 * Every input that can fail arrives as `null` rather than as an exception,
 * because on this page every one of them is enrichment: the row, the detail
 * JSON and nothing else are the page.
 */
import type { RoutePaths } from './routePathsService'
import type {
  DraftChain,
  DraftDetail,
  DraftDocument,
  DraftSummary,
  EnactmentInfo,
  SoleMotion,
  MotionPath,
  MotionRecord,
  MotionRoute,
  RelatedDraft,
  NamedInRv,
  RisMapRow,
  TakenUp,
  StatementMeta,
  TraceStep,
} from '../../../shared/types'
import { chainCoverageOf } from '../../../shared/utils/draftStations'
import { mayBeNamed } from './namedInRv'
import { carriesDraft, draftsCarriedBy, soleCarriedDraft, wholeCarryingPath } from '../../../shared/utils/motionPath'
import { gpEndedOn, gpHasEnded } from '../../../shared/utils/gp'
import {
  findHandoff,
  mapDocuments,
  mapInvitedBy,
  mapTextEvolution,
  parseShortinfo,
  RV_STATION,
  type RawDocumentGroup,
  type RawName,
  type RawShortinfo,
} from './detailJson'
import { deriveShortTitle } from './list81'
import { buildStatementsSummary } from './statementsSummary'
import { attachFristStart } from '../ris/fristStart'
import { topicsOf } from './topics'

/**
 * As much of the Gegenstand payload as the assembly reads — structurally,
 * not as `GegenstandResponse['content']`. That type lives in
 * `upstream/parliament.ts`, which is Nitro; importing it even as a type
 * would pull that module into the tools typecheck for no gain. Naming the
 * four fields is also the shorter statement of what this step depends on.
 */
export interface DraftDetailContent {
  documents?: RawDocumentGroup[] | null
  /** Misleading upstream key: the law text at the stations AFTER the draft. */
  statements?: { documents?: RawDocumentGroup[] | null } | null
  shortinfo?: RawShortinfo | null
  names?: RawName[] | null
  /** Parliament's topics for the draft, read only through `topicsOf`. */
  topics?: unknown
}

export interface DraftDetailInputs {
  /** The draft's own period — compared against the running one for `gpEnded`. */
  gp: string
  /** List 81's row: the page without any enrichment. */
  summary: DraftSummary
  /** The detail JSON's payload, `{}` where upstream sent none. */
  content: DraftDetailContent
  /** `parseStages(content.stages)`, parsed once by the caller and shared. */
  trace: TraceStep[]
  /** The running Gesetzgebungsperiode, from its own leaf cache. */
  currentGp: string
  /**
   * List 142, live or last-good; `null` when even the fallback had nothing.
   * Above the cap `items` are the institutions and `unlisted` the rest.
   */
  statements: { items: StatementMeta[]; unlisted: number; staleAsOf: string | null } | null
  /** The RIS join for this period; `null` when it failed or ran past its budget. */
  risMap: { rows: RisMapRow[] } | null
  /** The period's ME→RV links; `null` when it failed or ran past its budget. */
  stationMap: Record<number, DraftChain> | null
  /** The Vorlage's half of the outcome; `null` while there is no Vorlage. */
  enactment: EnactmentInfo | null
  related: { predecessor: RelatedDraft | null; successor: RelatedDraft | null }
  /** The period's „genannt" index (`namedInRvIndex.ts`); null where it was not asked, not ready or not whole. */
  namedIndex?: Record<number, NamedInRv> | null
  /** What the last Vorlage's Erläuterungen say about the Begutachtung (`takenUpService.ts`); null where not asked. */
  takenUp?: TakenUp | null
  /** The period's motion routes (`routePathsService.ts`); null where not asked — a draft with a Vorlage. */
  routes?: Pick<RoutePaths, 'paths' | 'checkedThrough' | 'unreadable'> | null
  /**
   * The record of the motion the routes name for this draft, read as the
   * motion's page reads it (`enactmentOfItem`), with the record's text list
   * (`content`, null where it could not be read); null where not asked — a
   * draft with a Vorlage, a running Frist, a partial or no match. Kept only
   * where the assembled `motionPath` carries the draft (`motionRecordOf`).
   */
  motionRead?: MotionRead | null
  /** The issue day of the motion's Kundmachung (`getBgblIssueDate`), for the
   *  rail's Bundesgesetzblatt row; null where not asked or not read in time. */
  motionBgblDate?: string | null
}

/** What the server read of the motion that carries a draft (`DraftDetailInputs.motionRead`). */
export interface MotionRead {
  kind: MotionRoute
  enactment: EnactmentInfo
  /** The motion's record, as much as the text list needs; null where it could not be read. */
  content: Pick<DraftDetailContent, 'statements'> | null
  /** What only the Antrag's own page showed (`SoleMotion`), read off the same record; null where it could not be read or for a committee's motion. */
  own?: SoleMotion | null
}

/**
 * What the server read of the motion, put together (`readMotion`): a record
 * whose read failed is unread for the text list too. The list of
 * Parliament's versions comes from the record read here, the enactment
 * from its own read — where only the first failed, the page showed an
 * empty list of versions and said nothing; now „Im Parlament" says the
 * record is not readable (`rvRecordUnread`), as where both failed.
 */
export function motionReadOf(
  kind: MotionRoute,
  enactment: EnactmentInfo,
  content: Pick<DraftDetailContent, 'statements'> | null,
  own: SoleMotion | null = null,
): MotionRead {
  const unread = content === null || Boolean(enactment.rvRecordUnread)
  return { kind, enactment: unread ? { ...enactment, rvRecordUnread: true } : enactment, content: unread ? null : content, own: unread ? null : own }
}

/**
 * The motion's record on the draft's page (22.12.2026, `MotionRecord`), or
 * null. Only where the draft took the motion's route whole: no Vorlage, the
 * Frist over, and the motion carries the draft (`wholeCarryingPath`, the
 * comparison's condition too) — the same condition under which the rail
 * moves the draft's stations (`stations()`). A partial match stays a link
 * under „Stand".
 *
 * Where the motion's record could not be read, or named no Kundmachung that
 * could be read in time, the Kundmachung the route proved stands: RIS's
 * record of the law names the motion (`routePathsService.ts`), so the
 * number is RIS's, only its link is missing. „Im Parlament" says the record
 * is not readable (`rvRecordUnread`); the Bundesgesetzblatt does not go
 * silent over it.
 */
export function motionRecordOf(
  read: MotionRead | null | undefined,
  motionPath: MotionPath | null,
  draft: { gp: string; inr: number; active: boolean; hasEnactment: boolean },
  /** The period's motion routes the path was read off (`DraftDetailInputs.routes`; none where not asked), for `soleCarriedDraft`. */
  paths: Readonly<Record<number, MotionPath>>,
): MotionRecord | null {
  // The page's and the comparison's one condition (`wholeCarryingPath`); a Vorlage's enactment is its stage record's link.
  const path = wholeCarryingPath({ active: draft.active, rvLinked: draft.hasEnactment, path: motionPath })
  if (!read || !path || (path.route ?? 'initiativantrag') !== read.kind) return null
  const e = read.enactment
  const enactment: EnactmentInfo = e.bgblNumber || e.successor?.bgblNumber
    ? e
    : { ...e, bgblNumber: path.motion.bgblNumber, bgblRisUrl: null, bgblDate: path.motion.bgblDate ?? null }
  // The Antrag's page leads here where the motion is this one draft
  // (`soleCarriedDraft`; the motion's side of `getVorlageDetail`), so its
  // own things stand here instead.
  const only = soleCarriedDraft(paths, draft.gp, read.kind, path.motion.inr)
  const sole = only?.inr === draft.inr ? read.own ?? null : null
  return { kind: read.kind, enactment, textEvolution: itemTextEvolution(read.content), sole }
}

export function assembleDraftDetail(input: DraftDetailInputs): DraftDetail {
  const { content, enactment, gp, related, risMap, stationMap, summary, trace } = input

  // The list-81 counter (row[13]) is dropped here: the detail response
  // carries exactly ONE statements number — from list 142, the same source
  // as the breakdown below it. Sole exception: when list 142 is down, the
  // list-81 count is the only truth left and travels flagged as `degraded`.
  //
  // `fristStart` (28.11.2026): the start the ministry recorded in RIS, from
  // the same map row as `risDraft` below, through the lists' one helper;
  // absent where the join found no record or the map missed its budget, and
  // the page then counts the Frist from Einlangen.
  const { statementCount: listCount, ...base } = attachFristStart([summary], [risMap && { gp, rows: risMap.rows }])[0]!

  /* The topics (03.12.2026) from the record the page reads anyway — the
   * draft's own, fresher than the station map the lists read. Unknown (no
   * key on the answer) where the record's `topics` cannot be read. */
  const topics = topicsOf(content)

  const documents = mapDocuments(content.documents)
  // The draft's own document URLs are what upstream repeats while no RV
  // exists — excluded, so only what really came after the ME survives.
  const versions = mapTextEvolution(
    content.statements?.documents,
    new Set(documents.flatMap((doc) => doc.formats.map((f) => f.url))),
  )
  if (enactment) {
    /* THE PDF FIRST, and not because it is nicer to read: a Vorlage
     * publishes its text as both, and only one of the two may be THE link
     * under the Kundmachung. Filled here rather than in `enactmentOf`,
     * because the station of a document is known only once the text
     * versions are mapped. */
    enactment.rvTextUrl =
      versions.find((v) => v.station === RV_STATION && v.url.endsWith('.pdf'))?.url ??
      versions.find((v) => v.station === RV_STATION)?.url ??
      null
  }

  const chainCoverage = chainCoverageOf(stationMap ? Object.values(stationMap) : null, gpHasEnded(gp, input.currentGp))
  // The documented chain wins: a draft with a Vorlage keeps it, even where
  // the same text ALSO went as an Antrag.
  const routePath = enactment ? null : (input.routes?.paths[summary.inr] ?? null)
  const motionPath = routePath && { ...routePath, motion: { ...routePath.motion, bgblDate: input.motionBgblDate ?? null } }
  // The other drafts the same motion carries whole (05.12.2026), for the
  // method note: of a draft it holds only a part of, „enthält auch" would
  // claim too much (`carriesDraft`).
  const motionAlsoCarries = motionPath && input.routes
    ? draftsCarriedBy(input.routes.paths, gp, motionPath.route ?? 'initiativantrag', motionPath.motion.inr)
        .filter((d) => d.inr !== summary.inr && carriesDraft(d.path))
        .map((d) => ({ gp: d.gp, inr: d.inr }))
    : []
  /* „In 298 d.B. genannt" only where every other state is ruled out by the
   * draft's own record (`mayBeNamed`) — the index checked the Antrag and the
   * successor too, but against its own lists, which may be older. */
  const named = input.namedIndex?.[summary.inr] ?? null
  const namedInRv =
    named &&
    mayBeNamed({
      active: summary.active,
      hasRv: Boolean(enactment),
      coverage: chainCoverage,
      motionPath,
      successor: related.successor,
    })
      ? named
      : null

  return {
    ...base,
    ...(topics ? { topics } : {}),
    shortTitle: deriveShortTitle(summary.title),
    description: parseShortinfo(content.shortinfo),
    invitedBy: mapInvitedBy(content.names),
    documents,
    handoff: findHandoff(trace),
    // Later stations only: the RV's own text is enactment.rvTextUrl, where
    // the comparison offers it — listing it here too put the same link
    // under two headings.
    textEvolution: groupVersionsByStation(versions.filter((v) => v.station !== RV_STATION)),
    risDraft: risMap?.rows.find((r) => r.inr === summary.inr) ?? null,
    gpEnded: gpHasEnded(gp, input.currentGp),
    gpEndedOn: gpEndedOn(gp),
    chainCoverage,
    predecessor: related.predecessor,
    successor: related.successor,
    statements: input.statements
      ? {
          ...buildStatementsSummary(input.statements.items, input.statements.unlisted),
          overviewTotal: listCount,
          staleAsOf: input.statements.staleAsOf,
        }
      : {
          total: listCount,
          organisations: 0,
          privatePersons: 0,
          nonPublic: 0,
          organisationList: [],
          degraded: true,
        },
    enactment,
    motionPath,
    motionRecord: motionRecordOf(input.motionRead, motionPath, { gp, inr: summary.inr, active: summary.active, hasEnactment: Boolean(enactment) }, input.routes?.paths ?? {}),
    motionAlsoCarries,
    motionCheckedThrough: enactment ? null : (input.routes?.checkedThrough ?? null),
    motionUnreadable: !enactment && Boolean(input.routes?.unreadable.drafts.has(summary.inr)),
    namedInRv,
    // Only beside the Vorlage it is about.
    takenUp: enactment ? (input.takenUp ?? null) : null,
  }
}

/** One DocumentList row per station ("Geändert im Plenum") with its PDF/HTML formats. */
export function groupVersionsByStation(versions: readonly { station: string; url: string }[]): DraftDocument[] {
  const out: DraftDocument[] = []
  for (const v of versions) {
    let doc = out.find((d) => d.title === v.station)
    if (!doc) {
      doc = { title: v.station, formats: [] }
      out.push(doc)
    }
    doc.formats.push({ type: v.url.toLowerCase().endsWith('.html') ? 'html' : 'pdf', url: v.url })
  }
  return out
}

/**
 * Parliament's own versions of an item's text after the item itself — the
 * committee's and the plenary's —, one document per station. The page of a
 * Vorlage or motion reads its record so (`assembleVorlageDetail`), and so
 * does a draft's page for the motion that carries it (`motionRecordOf`):
 * the list opens with the item's text, which its page shows elsewhere.
 */
export function itemTextEvolution(content: Pick<DraftDetailContent, 'statements'> | null | undefined): DraftDocument[] {
  return groupVersionsByStation(
    mapTextEvolution(content?.statements?.documents).filter((v) => v.stationId === 'ausschuss' || v.stationId === 'plenum'),
  )
}
