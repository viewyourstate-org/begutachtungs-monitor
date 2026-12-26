/**
 * The rows of a list of drafts for a filter state and the answers of its
 * nine requests, in the list's order, and what the list writes back into
 * its filters (22.12.2026; moved out of `useDraftList`, which calls it in
 * one computed). One pure function, so the filtered feed carries exactly
 * the rows the page shows: the page maps its fetch handles into `data`,
 * the feed passes the answers it fetched by `listRequestsOf`.
 *
 * What stays with the page: the requests themselves, their keys, timers
 * and retries, the menus, the count line's words, the adapter onto the
 * list's anatomy and the pager. The notes above the rows are
 * `listNotesOf`'s (`listNotes.ts`), which reads the intermediates this
 * function returns.
 *
 * No clock: every row set and the order depend on the filters and the
 * answers alone (the current period is the newest the answers offer,
 * `availableGps`). The date enters before this function, where the address
 * is read (`orderedRange` turns a `bis` after today into the open end), and
 * after it, where a row is drawn (`entryView`'s Frist states).
 */
import type {
  AntraegeResponse,
  AntragKind,
  AntragRow,
  DashboardSecondRound,
  DraftsResponse,
  DraftStation,
  DraftSummary,
  EuMarker,
  FederalLaw,
  FederalLawsOfPeriod,
  LaenderResponse,
  LandAntraegeListResponse,
  LandCode,
  LandConsultation,
  LandLaw,
  LandLawsResponse,
  LandUnreadEntry,
  RisConsultation,
  RisConsultationKind,
  RisConsultationsResponse,
  StaatsvertraegeResponse,
} from '../../types'
import { antragRow, antragRowKey, compareRowsByStatements, compareRowsForStations, type DraftListRow, draftRows, landAntragRow, landDraftDate, lawRow, meRow, risRow, rowDay, treatyRow, vorlageRow } from '../draftOrder'
import { joinLandAntraege, LAND_ANTRAEGE_READ, landAntragRowKey } from '../landAntraege'
import { inDateWindow, landtagValue } from '../periodCalendar'
import { implementsEuLaw } from '../eu'
import { antragHaystack, federalLawHaystack, landAntragHaystack, openVorlageHaystack, treatyHaystack } from '../searchHaystack'
import { matchesQuery } from '../textMatch'
import { topicMatches } from '../topics'
import { antragAfterMovingAdmits } from './afterMoving'
import {
  afterMovingAdmitsRow,
  antraegeAtStations,
  antragDraftsKnownOf,
  antragStandsIn,
  appliedViewOf,
  bundLawStandsIn,
  coherentFilters,
  coherentStanding,
  draftRowsOf,
  type FacetAnswers,
  facetReasonsFor,
  facetsStanding,
  isWithoutDraft,
  type ListRowKind,
  joinAntragLaws,
  openVorlagenAtStations,
  rowKindsStanding,
  rowTotal,
  searchBundHalves,
  treatyRowsOf,
  treatyStationOf,
  viewAdmitsDraft,
  viewAdmitsMinisterialentwurf,
  withoutDraftRowsOf,
} from './facets'
import type { DraftFilterValues, SortKey } from './filters'
import { type HalfState, halfState, lateHalves, unionGps } from './halves'
import { landAntraegeShownIn, landAntragStandsIn, landLawFacetsOf } from './landAntraege'
import { moverAdmitsAntrag } from './movers'
import type { DraftCountInput, RowKinds } from './notes'
import { landUnavailableOf, type ListRequests, listRequestsOf, type ListSources, OHNE_LANDS } from './requests'
import { afterMovingApplyTo, ANTRAG_KINDS, antragOhneRowsOf, type ArtView, antragRowsOf, moversApplyTo, type RouteFilter, viewAdmitsLandLaw } from './view'

/** What a Land's draft and an entry its list names without a number both carry, and the list's controls read (`landAdmitsAt`). */
type LandItemFacts = Pick<LandConsultation, 'land' | 'kind' | 'title' | 'startedAt' | 'deadline' | 'placedAt'>

/**
 * One request's answer as the rows read it: not asked (`off`), on its way,
 * failed, or there. `retrying` on an answer the page will ask again for
 * (the laws' `pending` and `unread`, Salzburg's statements still being
 * read, a Landtag's register still `pending` while a try is left): the
 * list counts what it waits for as on its way. A caller that asks once (the
 * feed) never sets it. A failure carries no answer: an error wins over an
 * older one, as `halfState` says.
 */
export type ListAnswer<T> = { state: 'off' } | { state: 'loading' } | { state: 'failed' } | { state: 'ok'; value: T; retrying?: boolean }

/** The nine answers, by the request each answers (`ListRequestSet`). */
export interface ListRowsData {
  drafts: ListAnswer<DraftsResponse>
  ris: ListAnswer<RisConsultationsResponse>
  laender: ListAnswer<LaenderResponse>
  vorlagen: ListAnswer<DashboardSecondRound>
  bundLaws: ListAnswer<FederalLawsOfPeriod>
  landLaws: ListAnswer<LandLawsResponse>
  landAntraege: ListAnswer<LandAntraegeListResponse>
  antraege: ListAnswer<AntraegeResponse>
  treaties: ListAnswer<StaatsvertraegeResponse>
}

/**
 * The filters as the list reads them: the parsed address
 * (`draftFiltersFromQuery`) after the page's own steps (`applyWish`,
 * `dropBundOnly`), with the settled search term as `q`, and the kinds the
 * address ticked only through a value (`impliedKinds`, `kindsOnlyImplied`).
 */
export type ListRowsFilters = DraftFilterValues & { impliedKinds?: readonly RouteFilter[] }

/** The answer, where there is one. */
const valueOf = <T>(a: ListAnswer<T>): T | null => (a.state === 'ok' ? a.value : null)
const failedOf = (a: ListAnswer<unknown>): boolean => a.state === 'failed'
const retryingOf = (a: ListAnswer<unknown>): boolean => a.state === 'ok' && Boolean(a.retrying)

/* Rows per kind — each set is the filtered one as it stands in the list. */
function countByKind(items: readonly { kind: RisConsultationKind }[]): Partial<Record<RisConsultationKind, number>> {
  const counts: Partial<Record<RisConsultationKind, number>> = {}
  for (const item of items) counts[item.kind] = (counts[item.kind] ?? 0) + 1
  return counts
}

/**
 * The rows of a list and what it decided on the way. The page reads
 * `rows`, `countInput`, `visibleKinds` and `coherent`; the rest are the
 * intermediates the notes read (`listNotesOf`, `listNotes.ts`).
 */
export function listRowsOf(filters: ListRowsFilters, sources: ListSources, data: ListRowsData) {
  const { bund, laender: chosenLaender } = sources
  const { status: statusFilter, stations, ministry, thema, eu, eingebracht, nachher, sort, reversed, q } = filters

  /* What the list asks its sources for (`listRequestsOf`): the page's
   * requests are decided by the same call, so the wanted-ness read below is
   * the page's. */
  const requests: ListRequests = listRequestsOf(filters, sources)
  const { span, laenderSpan, periodView, customSpan, chosenView, applyingLaender, facetSources } = requests.basis
  const landsApply = facetSources.landsApply
  const ohneLandsApply = facetSources.ohneLandsApply

  /* The three halves (`useDraftHalves`): what each view asks for, and
   * nothing else. */
  const wantsMe = requests.drafts.wanted
  const wantsRis = requests.ris.wanted
  const wantsLaender = requests.laender.wanted
  const meData = wantsMe ? valueOf(data.drafts) : null
  const risData = wantsRis ? valueOf(data.ris) : null
  const laenderData = wantsLaender ? valueOf(data.laender) : null
  const risError = failedOf(data.ris)
  const halfStates: Record<'me' | 'ris' | 'laender', HalfState> = {
    me: halfState(wantsMe, meData, failedOf(data.drafts)),
    ris: halfState(wantsRis, risData, risError),
    laender: halfState(wantsLaender, laenderData, failedOf(data.laender)),
  }
  /* With the Bund turned off (22.10.2026) the Länder carry the page alone. */
  const lead: 'me' | 'ris' | 'laender' = wantsMe ? 'me' : wantsRis ? 'ris' : 'laender'
  /** The halves still on their way beside rows already shown (12.11.2026). */
  const pendingHalves = lateHalves(lead, halfStates)
  /* A Land period's answer names no GP (`landtag`): no GP is selected then. */
  const selectedGp = span.gp || meData?.gp || risData?.gp || laenderData?.gp || ''
  /* The menus: the union of the halves that are asked for (`unionGps`). */
  const availableGps = unionGps(meData?.availableGps, risData?.availableGps, laenderData?.availableGps)

  const secondRound = valueOf(data.vorlagen)
  const secondRoundError = failedOf(data.vorlagen)
  const lawsData = valueOf(data.bundLaws)
  const lawsError = failedOf(data.bundLaws)
  /* A `pending` or `unread` answer the page will ask again: the laws are on their way, not absent (`lawsPending`). */
  const lawsRetrying = retryingOf(data.bundLaws)
  const landLawsData = valueOf(data.landLaws)
  const landLawsError = failedOf(data.landLaws)
  /* Salzburg's statements still being read and asked again (`landLawsPending`). */
  const landLawsRetrying = retryingOf(data.landLaws)
  const antraegeData = valueOf(data.antraege)
  const antraegeError = failedOf(data.antraege)
  const treatiesData = valueOf(data.treaties)
  const treatiesError = failedOf(data.treaties)
  const landAntraegeData = valueOf(data.landAntraege)
  const landAntraegeError = failedOf(data.landAntraege)
  /* A Landtag's register answered `pending` and a try is left: on its way (`landAntraegeRetrying`); else a failure. */
  const landAntraegeRetryLeft = retryingOf(data.landAntraege)

  /**
   * A span of the reader's own (`?von=&bis=`, 18.11.2026) cuts every row set
   * where the search term cuts it, so the counts, the pointer and the
   * placeholder count what the list shows. The halves are fetched for the
   * Bund period the span lies in (`customSpan`, `span`); each row stays if
   * its day lies in the span (`rowDay`). Without such a span every row stays.
   */
  function inSpan(row: DraftListRow): boolean {
    return inSpanOn(rowDay(row))
  }
  function inSpanOn(day: string | null): boolean {
    const w = customSpan?.window
    return !w || inDateWindow(day, w)
  }

  /* The stations each Land is followed to: `LAND_FOLLOWED_STATIONS`. A
   * Ministerium or a topic, while the Bund is a source, keeps a Land's
   * draft out too (`landUnavailableOf`). */
  function landUnavailableFor(land: LandCode, st: readonly DraftStation[] = stations): string | null {
    return landUnavailableOf(land, { bund, ministry, thema, stations: st })
  }
  const applyingLaenderAt = (st: readonly DraftStation[]) => chosenLaender.filter((land) => !landUnavailableFor(land, st))

  /**
   * A topic chosen (`?thema=`, 03.12.2026; several, meaning
   * OR — a row stands if it carries any): Parliament's tag on a
   * Ministerialentwurf, and since 15.12.2026 on an open Vorlage and an
   * Initiativantrag (list 101's `THEMEN`, `vorlagenUnderTopic`,
   * `antraegeUnderTopic`). With the Bund only — a Land's draft carries none,
   * and its chip says so (`landUnavailableFor`) — and cleared under „Ohne
   * Entwurf" as the Ministerium is (`coherentFilters`). It leaves every
   * other kind of row out: the RIS half's, the Länder's, treaties and laws
   * without a draft (`TOPIC_SCOPE_DE` says so).
   *
   * The Ministerialentwürfe are filtered HERE, by `topicMatches`, the
   * endpoint's predicate — not by the endpoint, as the search is not since
   * 12.11.2026: so the sentences under a topic count the drafts the other
   * filters leave, the search and a span of the reader's own included, and a
   * new topic costs no request. Only with the map that carries the topics
   * (`topicsAvailable`); without it the rows stand unfiltered and the list
   * says so, the EU filter's rule.
   */
  const topicChosen = bund && thema.length > 0
  const topicsMissing = meData?.topicsAvailable === false
  /* The rows of a kind that carries a topic, under the topics chosen (`?thema=`). */
  function underThema<T extends { topics?: readonly string[] }>(items: T[]): T[] {
    return topicChosen ? items.filter((i) => topicMatches(i.topics, thema)) : items
  }
  /* The Ministerialentwürfe under the topic, where it filters (`available`: that answer's map). */
  function underTopic(me: readonly DraftSummary[], available: boolean): DraftSummary[] {
    return topicChosen && available ? me.filter((d) => topicMatches(d.topics, thema)) : [...me]
  }

  /**
   * „Setzt EU-Recht um", per answer (23.12.2026: filtered HERE, by the
   * endpoints' predicate, `implementsEuLaw`): the rows that do, and apart
   * the rows it is not known of — no document read says it, or none was
   * read yet (`EuMap.read`), so the row carries no mark. Those do not stand
   * in the list, but the note counts them under every other control
   * (`euUnknown`). Without the filter, or without the map (`mapRead`: the
   * note says so), every row stands and none is counted.
   */
  function underEu<T extends { eu?: EuMarker | null }>(items: readonly T[], mapRead: boolean): { standing: T[]; unknown: T[] } {
    if (!eu || !mapRead) return { standing: [...items], unknown: [] }
    return { standing: items.filter((i) => implementsEuLaw(i.eu)), unknown: items.filter((i) => i.eu === undefined) }
  }
  const meUnderEu = underEu(meData?.items ?? [], meData?.euAvailable !== false)
  const risUnderEu = underEu(risData?.items ?? [], risData?.euAvailable !== false)

  /**
   * The Bund halves under the search term, searched HERE since 12.11.2026
   * (`searchBundHalves`): the endpoints are asked without `q`, so a term costs
   * no request and the rows stand instead of fading while it is typed. Same
   * predicates as the endpoints (`shared/utils/searchHaystack.ts`), so a
   * term finds the rows it found.
   */
  const searchedOf = (me: DraftSummary[], ris: RisConsultation[]) =>
    searchBundHalves(meData && { ...meData, items: me }, risData && { ...risData, items: ris }, q)
  const searched = searchedOf(meUnderEu.standing, risUnderEu.standing)

  /* Whether the span in view is an earlier one than the running span — the
   * full text knows only what is open today (`useFullTextSearch`). */
  const pastSpan = (() => {
    const view = periodView
    if (view.mode === 'land') return !!span.gp || (!!span.landtag && span.landtag !== landtagValue(view.land, view.periods[0]!.id))
    const current = availableGps[0] ?? ''
    return !!span.gp && !!current && span.gp !== current
  })()

  /* Which controls stand (18.12.2026, `facetsStanding`): one that cannot
   * apply to the view's rows is not drawn, and its value drops (`coherent`).
   * By the sources and the chosen values only, never by a late answer, so a
   * value is never dropped while its answer is on its way. */
  const standing = facetsStanding({ bund, chosen: chosenView, eu: Boolean(eu) })

  /**
   * The options of „Art", „Entwurf" and the route that cannot be offered
   * here, each with its reason (14.11.2026, `facetReasonsFor`), from the
   * answers that decide them: the Bund's laws, else Salzburg's; the
   * period, and whether its rows carry the chains that name the route.
   * Until an answer is there an option stays enabled: unknown is not
   * unavailable — nor is an answer the page will ask again for.
   */
  const facetAnswers: FacetAnswers = {
    bundLaws: lawsData,
    bundLawsFailed: lawsError,
    bundLawsRetrying: lawsRetrying,
    sbgLaws: landLawsData?.sources.find((src) => src.land === 'sbg'),
    sbgLawsRetrying: landLawsRetrying,
    landLawsFailed: landLawsError,
    /* „als Initiativantrag": the Bund's period in view, and whether its rows
     * carry the chains that name the route — both in the server's render. */
    gp: span.gp || meData?.gp || '',
    chainsMissing: meData?.stationsAvailable === false,
    currentGp: availableGps[0] ?? '',
    routesUnfinished: Boolean(meData?.routesCheckedThrough),
  }
  /* The view that filters (18.12.2026, `appliedViewOf`): each chosen value
   * whose reason stands steps back alone, the others keep filtering, and
   * one note per value says why (`applied.notes`). */
  const applied = appliedViewOf(chosenView, (b) => facetReasonsFor(facetSources, facetAnswers, b), bund ? 'bund' : 'land')
  const appliedView: ArtView = applied.view

  /**
   * „Eingebracht von" (17.12.2026, Klubs only since 18.12.2026,
   * `movers.ts`): a property of the route „Initiativantrag" — it narrows the
   * Initiativanträge to one recorded set of Klubs and leaves the rows of
   * other ticked routes as they are (a committee's motion records no Klub).
   * Beside a Ministerium or „Setzt EU-Recht um" it applies as well, since
   * 18.12.2026: the drafts whose text came as an Antrag carry both. Only on
   * the Bund's list. A set applies where it stands and the Initiativanträge
   * are rows.
   */
  const appliedMovers = bund && eingebracht && moversApplyTo(appliedView) ? eingebracht : ''
  /**
   * „Gesetzestext seit der Einbringung" (18.12.2026, `afterMoving.ts`): a
   * fact of an Initiativantrag's row alone, so a value leaves the Anträge
   * whose fact answers it and no row of another kind — each kind's step
   * below returns none, so the count line, the tabs and the notes count
   * what stands (`afterMovingAdmitsRow`, the rule; `rowsAt` holds it once
   * more over the rows). Applied where it stands: the Bund's list, a view
   * that holds Antrag rows (`afterMovingApplyTo`).
   */
  const appliedAfterMoving = bund && nachher && !eu && afterMovingApplyTo(appliedView) ? nachher : ''
  /* The kinds of row the chosen values leave standing at all
   * (`rowKindsStanding`): each source of rows below asks it before its own
   * view rules, so a value that admits one kind needs no word in each. */
  const kinds = rowKindsStanding(appliedAfterMoving)
  const kindStands = (kind: ListRowKind) => kinds.has(kind)

  /**
   * Where the EU map could not be read, per side, while „Setzt EU-Recht um" is
   * on: the side's rows then stand UNFILTERED and the note above the list says
   * so. A Bund half answers `euAvailable: false`; the Länder answer counts
   * only as `true` (`LaenderResponse.euAvailable` is optional).
   */
  const bundEuMissing = meData?.euAvailable === false || risData?.euAvailable === false
  const laenderEuMissing = !!laenderData && laenderData.euAvailable !== true

  /* Which draft halves the applied view shows rows of (`draftRowsOf`): with a
   * route ticked the Ministerialentwürfe alone, those whose row names it
   * (`viewAdmitsMinisterialentwurf`). Under a topic the RIS half shows no
   * row (`topicChosen`): it is still asked for — its answer decides nothing
   * here, but the next view needs it. */
  const halvesShown = (() => {
    const shown = draftRowsOf(appliedView)
    return { me: shown.me && kindStands('me'), ris: shown.ris && kindStands('ris') && !topicChosen, laender: shown.laender && kindStands('land') }
  })()
  /* The Ministerialentwürfe under every filter but the topic — what the
   * sentences under a topic count (`topicUntaggedNote`, `topicUnknownNote`) —
   * and under the topic too: the rows. Under a set of „Eingebracht von" a
   * draft whose row names its Antrag stands by that Antrag's Klubs. */
  const meInView = (items: readonly DraftSummary[] | null) =>
    (kindStands('me') ? items ?? [] : []).filter((d) => viewAdmitsMinisterialentwurf(appliedView, d, appliedMovers, ministry) && inSpan(meRow(d)))
  const risInView = (items: readonly RisConsultation[] | null) => (halvesShown.ris ? (items ?? []).filter((item) => inSpan(risRow(item))) : [])
  const meBeforeTopic = meInView(searched.me)
  const meOfView = underTopic(meBeforeTopic, !topicsMissing)
  const risOfView = risInView(searched.ris)

  /* „Ohne Entwurf" or „Ohne zugeordneten Entwurf" applies: every draft steps back. */
  const ohneApplied = isWithoutDraft(appliedView.begutachtung)

  /* Under the same controls as everything else, as far as they reach: the
   * Land chosen, the Art by the kind the Land names (`LandDraftKind`), the
   * search the same word rule (`matchesQuery`). Period and status went
   * upstream (`useDraftHalves`). For a given station set (`st`). One test
   * for a Land's draft and for an entry its list names without a number, on
   * what both carry; the station and the EU mark are the draft's alone
   * (`landItemsAt`). */
  function landAdmitsAt(st: readonly DraftStation[]): (item: LandItemFacts) => boolean {
    const applying = applyingLaenderAt(st)
    if (!applying.length || !kindStands('land')) return () => false
    return (item) => applying.includes(item.land) &&
      viewAdmitsDraft(appliedView, item.kind) &&
      matchesQuery(item.title, q) &&
      inSpanOn(landDraftDate(item))
  }
  function landUnderEuAt(st: readonly DraftStation[]) {
    const admits = landAdmitsAt(st)
    /* The station tabs: a row's station is the one its Land recorded, the
     * Begutachtung where nothing came yet; an unread record matches none. */
    const atStation = (item: LandConsultation) => !st.length || (item.stage !== 'unknown' && st.includes(item.stage?.station ?? 'begutachtung'))
    /* „Setzt EU-Recht um" (`underEu`): without the map the rows stand
     * unfiltered and the note above them says so — a filter that silently
     * drops every Land row would read as „no Land implements anything". */
    return underEu((laenderData?.items ?? []).filter((item) => admits(item) && atStation(item)), !laenderEuMissing)
  }
  function landItemsAt(st: readonly DraftStation[]) {
    return landUnderEuAt(st).standing
  }
  const landItems = landItemsAt(stations)

  /* Of how many drafts that would stand under every other control it is not
   * known whether they carry out EU law (`underEu`): the note's number. None
   * while a half the view shows is on its way: a number that grows a moment
   * later was false in the moment it stood. */
  const euUnknown = (() => {
    if (!eu || pendingHalves.some((half) => halvesShown[half])) return 0
    const bund = searchedOf(meUnderEu.unknown, risUnderEu.unknown)
    return underTopic(meInView(bund.me), !topicsMissing).length + risInView(bund.ris).length + landUnderEuAt(stations).unknown.length
  })()

  /* The entries a Land's list names without the Landtag's number
   * (23.12.2026): no row, a sentence above the list (`listNotesOf`), under
   * the rows' own cut. Only what the Land's list says of an entry leaves it
   * out: a running one stands at the Begutachtung, but how far a closed one
   * came (`wayUnknown`), and whether an entry carries out EU law
   * (`euUnknown`), nobody has read, and a control that asks for it would
   * drop the entry in silence. */
  const landEntriesWithoutNumber = (() => {
    if (ohneApplied || !laenderData) return []
    const admits = landAdmitsAt(stations)
    const runningStand = !stations.length || stations.includes('begutachtung')
    const euUnknown = Boolean(eu) && !laenderEuMissing
    return laenderData.sources.flatMap((s) => {
      if (s.state !== 'ok') return []
      const entries = (s.withoutNumber ?? []).filter((e) => (runningStand || !e.active) && admits({ ...e, land: s.land }))
      const wayUnknown = stations.length > 0 && entries.some((e) => !e.active)
      return entries.length ? [{ land: s.land, listUrl: s.listUrl, entries, wayUnknown, euUnknown }] : []
    })
  })()

  /* The entries whose own page did not read (26.12.2026): nobody knows their
   * day or their station, so only the Land, the kind (a page per
   * Gesetzesvorhaben, an archive by its drafts') and the search leave one
   * out. No search leaves out an archive: what its titles are is not known.
   * A station does where none of its drafts can stand: a Verordnung passes
   * no Landtag. */
  const landUnreadEntries = (() => {
    const applying = ohneApplied || !kindStands('land') ? [] : applyingLaenderAt(stations)
    const verordnungStands = !stations.length || stations.includes('begutachtung') || stations.includes('bgbl')
    const admitted = (e: LandUnreadEntry) => viewAdmitsDraft(appliedView, e.archiveOf ?? 'gesetz') &&
      (e.archiveOf ? e.archiveOf !== 'verordnung' || verordnungStands : matchesQuery(e.title, q))
    return (laenderData?.sources ?? []).flatMap((s) => {
      const entries = s.state === 'ok' && applying.includes(s.land) ? (s.unreadEntries ?? []).filter(admitted) : []
      return entries.length ? [{ land: s.land, entries }] : []
    })
  })()

  /**
   * The third row kind, since 18.09.2026: a Regierungsvorlage that never had a
   * Begutachtung — its own row shape, its own count term, a shared order.
   * Under the same controls as everything else, as far as they reach. Status:
   * only where „Stellungnahme möglich" is asked or nothing is filtered — an
   * open window has no business under „Nicht möglich". Station: each stands at
   * its own, the Regierungsvorlage or Parlament (`openVorlageStationOf`). Art:
   * they are no Verordnungsentwürfe. Ressort: `OpenVorlage` carries none, so
   * the row steps back as soon as one is filtered for. Search: the same word
   * rule as above (`matchesQuery`).
   */
  /* Whether the view would show them at all — asked before the answer is
   * there, so the count line can say they are on their way (`vorlagenPending`). */
  function vorlagenInViewAt(st: readonly DraftStation[]): boolean {
    // A Ministerium leaves the Regierungsvorlagen out by their kind (`kindsAdmit`), not the motions beside them.
    if (!bund || statusFilter === 'closed') return false
    if (!kindStands('vorlage')) return false
    /* Only under the views that can hold one (`withoutDraftRowsOf`): no
     * longer under „Gesetzesentwürfe" since 14.11.2026, a Vorlage without a
     * draft being no draft. Under „Mit Entwurf" an answer asked for
     * availability is never shown or announced. */
    if (!withoutDraftRowsOf(appliedView).vorlagen) return false
    /* „Setzt EU-Recht um": a Vorlage carries no EU fact in the list, so it
     * steps back — unless the Bund's map is missing and the list stands
     * unfiltered anyway (`euUnavailable`). */
    if (eu && !bundEuMissing) return false
    /* A Regierungsvorlage stands at „Regierungsvorlage" or, once the
     * Nationalrat is done with it, at „Parlament"; a motion at „Parlament"
     * from the start (`openVorlageStationOf`); each row is filed by its own
     * station below. */
    if (st.length && !st.some((s) => s === 'rv' || s === 'parlament')) return false
    /* They are the running period's: an earlier one chosen holds none. */
    return !pastSpan
  }
  const vorlagenInView = vorlagenInViewAt(stations)
  function openVorlagenBeforeTopicAt(st: readonly DraftStation[]) {
    const list = secondRound
    if (!list || !vorlagenInViewAt(st)) return []
    if (selectedGp && selectedGp !== list.gp) return []
    // Each under the tab of its own station (16.11.2026), as a draft's row,
    // and under „Ohne Entwurf" only the rows that carry one of its two
    // notes (`none`, `committee`): `openVorlagenAtStations`, which `/bund`'s
    // previews of the Parliament tabs share.
    return openVorlagenAtStations(list.items, st, appliedView, ministry)
      .filter((v) => matchesQuery(openVorlageHaystack(v), q))
      .filter((v) => inSpan(vorlageRow(v)))
  }
  function openVorlagenAt(st: readonly DraftStation[]) {
    return underThema(openVorlagenBeforeTopicAt(st))
  }
  const openVorlagenBeforeTopic = openVorlagenBeforeTopicAt(stations)
  const openVorlagen = underThema(openVorlagenBeforeTopic)

  /**
   * The Initiativanträge (18.12.2026: rows of the default view, in every
   * state), under the other controls as far as they reach: „Stellungnahme
   * möglich" holds the rows whose own flag said open, „Nicht möglich" the
   * rest; the station tabs by where each stands (`antragStationOf`); a
   * Ministerium or „Setzt EU-Recht um" leaves them out — they carry neither;
   * the same word rule as every row, over the Antrag's words and its law's.
   * An Antrag whose draft's row already names it (the stated successor of a
   * Beschluss not promulgated, 2/ME → 416/A) is not listed twice.
   *
   * `all` where every Antrag can stand (`antragRowsOf`); `ohne` under „Ohne
   * Entwurf", where an Antrag stands where no draft's row names it: as the
   * law without a draft it became, in that law's place (`joinAntragLaws`),
   * or in every other state where the drafts prove it (`antragStandsIn`,
   * 18.12.2026).
   */
  /* Per kind since 22.12.2026: the Initiativanträge by „Klubs", the
   * committee's motions by „Ausschüsse" (`antragRowsOf`). */
  const antragRowsKindOf = (kind: AntragKind) => (antragRowsOf(appliedView, kind) ? 'all' as const : antragOhneRowsOf(appliedView, kind) ? 'ohne' as const : null)
  const antragRowsKind: Record<AntragKind, 'all' | 'ohne' | null> = { initiativantrag: antragRowsKindOf('initiativantrag'), ausschussantrag: antragRowsKindOf('ausschussantrag') }
  /* The kinds the view holds: the count line's words while they load or fail, and the notes' kinds. */
  const antraegeKinds = ANTRAG_KINDS.filter((kind) => antragRowsKind[kind] !== null)
  /* Not under a Ministerium alone: it implies „Ministerien", and the Anträge stand only where „Klubs" or „Ausschüsse" is ticked too (`antragRowsOf`). */
  const antraegeInView = requests.antraege.wanted && antraegeKinds.length > 0 && !eu && kindStands('antrag')
  /* The second round's items, where they are the period's: the committee's motions there are its rows (`antraegeAtStations`). */
  const secondRoundOfPeriod = (gp: string) => (secondRound?.gp === gp ? secondRound.items : [])
  /* The Anträge of the period, as an answer for the view's period: what the join reads. */
  const antraegeOfPeriod = !antraegeData || antraegeError || (selectedGp && selectedGp !== antraegeData.gp) ? null : antraegeData
  /* The drafts whose rows name an Antrag (`antraegeAtStations`): the
   * period's, before any search, topic or set of „Eingebracht von"
   * (18.12.2026). Such an Antrag is its draft's row in every view, under
   * its Klubs too (`viewAdmitsMinisterialentwurf`); taken from the drafts
   * in view, it stood as a row of its own wherever a search or a set had
   * removed its draft (416/A under „416/A"). */
  const meNamingAntraege = meData?.items ?? []
  /* One row per Antrag (18.12.2026, `joinAntragLaws`): the Anträge that can
   * be rows, and the laws of the period's answer, whatever the view. */
  const antragJoin = (() => {
    const laws = lawsData
    const lawsOfPeriod = laws?.available && (!selectedGp || selectedGp === laws.gp) ? [...laws.withoutDraft, ...laws.others] : null
    const antraege = antraegeOfPeriod ? antraegeAtStations(antraegeOfPeriod.items, [], 'all', meNamingAntraege) : null
    return joinAntragLaws(antraege, lawsOfPeriod)
  })()
  /* Whether the drafts prove of an Antrag that none stands behind it
   * (18.12.2026, `antragDraftsKnownOf`): what „Ohne Entwurf" needs for an
   * Antrag that is no law. */
  const antragDraftsKnown = antragDraftsKnownOf({
    gp: facetAnswers.gp ?? '',
    drafts: halfStates.me === 'ready' ? 'ready' : 'other',
    chainsMissing: !!facetAnswers.chainsMissing,
    routesUnfinished: !!facetAnswers.routesUnfinished,
  })
  /* The Antrag rows stand for their laws: their answer is there and the view holds them. */
  const antragRowsStand = antraegeInView && antraegeOfPeriod !== null
  const lawOfAntrag = (a: AntragRow) => antragJoin.lawOf.get(antragRowKey(a)) ?? null

  /**
   * The laws under the other controls, as far as they reach — the rules
   * written above `openVorlagen`. Status: nothing can be filed any more, so
   * they stand under no filter and under „Nicht möglich". Station: the
   * Bundesgesetzblatt. Art: they are laws — under „Gesetzesentwürfe" too, not
   * under „Verordnungsentwürfe"; under the chip by the item they came as.
   * Ressort: they carry none, so a chosen Ressort leaves them out of the mixed
   * list (and under the chip no Ressort can be chosen). „Setzt EU-Recht um":
   * they carry no EU fact. Search: the same word rule. In the default list
   * and under the chip alike; without the Bund, or while the answer
   * is incomplete, none.
   */
  function lawsInViewAt(st: readonly DraftStation[]): boolean {
    if (!bund) return false
    // A Ministerium leaves out the laws of its kind only (`kindsAdmit`).
    if (statusFilter === 'open' || eu || thema.length) return false
    /* Nor where a law's row cannot stand (`rowKindsStanding`): one that
     * came as an Antrag stands as the Antrag's row, its law read from the
     * answer all the same (`antragJoin`). */
    if (!kindStands('law')) return false
    /* Only under the Arts that can hold one (`withoutDraftRowsOf`) — no
     * longer under „Gesetzesentwürfe" since 14.11.2026: a law is no draft. */
    if (!withoutDraftRowsOf(appliedView).bundLaws) return false
    return !st.length || st.includes('bgbl')
  }
  const lawsInView = lawsInViewAt(stations)
  function lawRowsAt(st: readonly DraftStation[]) {
    const laws = lawsData
    if (!lawsInViewAt(st) || !laws?.available) return []
    if (selectedGp && selectedGp !== laws.gp) return []
    /* Unordered: the list sorts every row by the reader's order (`rows`).
     * A law its Antrag's row stands for is no row of its own (18.12.2026,
     * `joinAntragLaws`); while the Anträge are not there it stands as the
     * law, under the Antrag's key — but not under a set of „Eingebracht
     * von", which a law without its Antrag cannot be judged by. */
    const o = { represented: antragJoin.represented, anträgeStand: antragRowsStand, movers: appliedMovers, ministry }
    return [
      ...laws.withoutDraft.filter((l) => bundLawStandsIn(appliedView, l, 'withoutDraft', o)),
      ...laws.others.filter((l) => bundLawStandsIn(appliedView, l, 'others', o)),
    ]
      .filter((l) => matchesQuery(federalLawHaystack(l), q))
      .filter((l) => inSpan(lawRow(l)))
  }
  const lawRows = lawRowsAt(stations)

  /**
   * The Landtag motions (19.12.2026, `docs/decisions/lists.md`, „A
   * Landtag's Initiativantrag is a row of the Länder lists"). One row per
   * item: a motion that became a law is its law's row (`landLawRowsAt`
   * carries it), one whose law is a draft's is that draft's row; the rest
   * are rows of their own where the view admits them (`landAntragStandsIn`).
   */
  /* The answer for the span in view only, as the laws' (`landLawsOfViewAt`). */
  const landAntraegeOfSpan = (() => {
    const answer = landAntraegeData
    if (!requests.landAntraege.wanted || !answer || landAntraegeError) return null
    const asked = laenderSpan.landtag
    if (asked ? answer.landtag !== asked : answer.landtag || (selectedGp && selectedGp !== answer.gp)) return null
    return answer
  })()
  /* The laws of the span, whatever the view: a motion whose law is among
   * them is that law's row in every view, so it never stands beside it. */
  const landLawsOfSpan = (() => {
    const answer = landLawsData
    if (!answer) return null
    const asked = laenderSpan.landtag
    if (asked ? answer.landtag !== asked : answer.landtag || (selectedGp && selectedGp !== answer.gp)) return null
    return answer.items
  })()
  const landAntragJoin = (() => {
    const answer = landAntraegeOfSpan
    const motions = answer ? answer.sources.filter((s) => chosenLaender.includes(s.land)).flatMap((s) => s.items) : []
    return joinLandAntraege(motions, answer?.joins ?? {}, landLawsOfSpan)
  })()
  /* A law that came as a Landtag motion carries it (19.12.2026,
   * `joinLandAntraege`), and the facets read its route by it where RIS
   * names none (`landLawFacetsOf`). */
  const antragOfLandLaw = (l: Pick<LandLaw, 'land' | 'year' | 'number'>) => landAntragJoin.antragOfLaw.get(landAntragRowKey({ land: l.land, id: '' }, { law: l, draftId: null })) ?? null

  /**
   * The Länder's laws under the other controls, as far as they reach — the
   * rules of `lawRows`: nothing can be filed (no „Stellungnahme möglich"),
   * station Bundesgesetzblatt (the Landesgesetzblatt is that station for a
   * Land), they are laws (not under „Verordnungsentwürfe"), no EU fact, the
   * Land chosen, the same word rule. Under the chip only those that say „ohne
   * Begutachtung", by the item they came as where the Art asks for one.
   */
  function landLawsInViewAt(st: readonly DraftStation[]): boolean {
    if (!applyingLaenderAt(st).length || !kindStands('law')) return false
    /* „Alle Arten" and the group „Ohne Entwurf" only — no draft kind
     * (14.11.2026, `withoutDraftRowsOf`). */
    if (statusFilter === 'open' || !withoutDraftRowsOf(appliedView).landLaws) return false
    if (eu && !laenderEuMissing) return false
    return !st.length || st.includes('bgbl')
  }
  const landLawsInView = landLawsInViewAt(stations)
  /* Every law of the applying Länder for the span in view, before the Art. */
  function landLawsOfViewAt(st: readonly DraftStation[]) {
    const answer = landLawsData
    if (!landLawsInViewAt(st) || !answer) return []
    /* The answer for the span in view only: a Land period's by its `landtag`,
     * a GP's by its code. */
    const asked = laenderSpan.landtag
    if (asked ? answer.landtag !== asked : answer.landtag || (selectedGp && selectedGp !== answer.gp)) return []
    const applying = applyingLaenderAt(st)
    return answer.items
      .filter((l) => applying.includes(l.land))
      .filter((l) => {
        const a = antragOfLandLaw(l)
        return matchesQuery(`${l.title} ${l.shortTitle ?? ''} ${l.nr}${a ? ` ${a.number} ${(a.clubs ?? []).join(' ')}` : ''}`, q)
      })
      .filter((l) => inSpan(lawRow(l)))
  }
  const landLawsOfView = landLawsOfViewAt(stations)
  const landLawRowsAt = (st: readonly DraftStation[]) => landLawsOfViewAt(st).filter((l) => viewAdmitsLandLaw(appliedView, landLawFacetsOf(l, antragOfLandLaw(l))))
  const landLawRows = landLawRowsAt(stations)

  /* For a given station set and the Ministerialentwürfe standing beside them
   * there (`me`), whose rows may already name an Antrag (16.11.2026, `rowsAt`).
   * `me` is the set BEFORE the topic cuts it (15.12.2026): an Antrag a draft
   * names stays out under every topic, as it is out of the list without one,
   * whatever topic that draft carries — so `/bund`'s chip, which leaves it
   * out the same way (`stellungTopicsOf`), counts the rows its link opens. */
  function antragItemsUnmovedAt(st: readonly DraftStation[], me: readonly DraftSummary[]) {
    const period = antraegeOfPeriod
    if (!antraegeInView || !period) return []
    return antraegeAtStations(period.items, st, statusFilter, me, secondRoundOfPeriod(period.gp))
      .filter((a) => antragStandsIn(appliedView, a, lawOfAntrag(a), antragDraftsKnown))
      .filter((a) => {
        const law = lawOfAntrag(a)
        return matchesQuery(antragHaystack(a), q) || (!!law && matchesQuery(federalLawHaystack(law), q))
      })
      .filter((a) => inSpan(antragRow(a, lawOfAntrag(a))))
  }
  function antragItemsBeforeTopicAt(st: readonly DraftStation[], me: readonly DraftSummary[]) {
    return antragItemsUnmovedAt(st, me)
      .filter((a) => moverAdmitsAntrag(appliedMovers, a))
      .filter((a) => antragAfterMovingAdmits(appliedAfterMoving, a))
  }
  function antragItemsAt(st: readonly DraftStation[], me: readonly DraftSummary[]) {
    return underThema(antragItemsBeforeTopicAt(st, me))
  }
  const antragItemsUnmoved = antragItemsUnmovedAt(stations, meNamingAntraege)
  const antragItemsBeforeTopic = antragItemsBeforeTopicAt(stations, meNamingAntraege)
  const antragItems = underThema(antragItemsBeforeTopic)
  /* Rows wait for the Anträge, which are rows of their own under „Ohne
   * Entwurf" too since 18.12.2026; their laws stand meanwhile. */
  const antraegePending = antraegeInView && !antraegeError && !antraegeData
  /* An Antrag that became a classified law counts under that law's term
   * (18.12.2026), so the count line's law terms keep their numbers and keep
   * agreeing with `/zahlen`; the rest under „Initiativanträge". */
  const antragLawsForCount = antragItems.map(lawOfAntrag).filter((l): l is FederalLaw => l !== null)
  /* What the count line is given for them (`draftCountLineDe`). */
  const antraegeForCount = !antraegeInView
    ? undefined
    : antraegeError ? 'failed' as const : antraegePending ? 'pending' as const : antragItems.filter((a) => a.kind === 'initiativantrag' && !lawOfAntrag(a)).length
  /* The committee's motions apart (22.12.2026): a term of their own, beside the open ones'. */
  const ausschussantraegeForCount = typeof antraegeForCount === 'number' ? antragItems.filter((a) => a.kind === 'ausschussantrag' && !lawOfAntrag(a)).length : undefined

  /* The treaties (in the default list and under „Staatsverträge"), under the other controls as far as
   * they reach: none under „Stellungnahme möglich" — Parliament takes none on
   * a treaty —, the station tabs by where each stands (`treatyStationOf`), a
   * Ressort or „Setzt EU-Recht um" leaves them out. */
  const treatiesInView = requests.treaties.wanted && treatyRowsOf(appliedView) && !ministry && !eu && !thema.length && kindStands('treaty')
  function treatyItemsAt(st: readonly DraftStation[]) {
    const answer = treatiesData
    if (!treatiesInView || !answer) return []
    if (selectedGp && selectedGp !== answer.gp) return []
    if (statusFilter === 'open') return []
    return answer.items
      .filter((t) => !st.length || st.includes(treatyStationOf(t.state)))
      .filter((t) => matchesQuery(treatyHaystack(t), q))
      .filter((t) => inSpan(treatyRow(t)))
  }
  const treatyItems = treatyItemsAt(stations)
  const treatiesPending = treatiesInView && !treatiesError && !treatiesData
  const treatiesForCount = !treatiesInView ? undefined : treatiesError ? 'failed' as const : treatiesPending ? 'pending' as const : treatyItems.length

  const landAntragStatusOk = (st: readonly DraftStation[]) => ({ status: statusFilter, stations: st, eu: Boolean(eu) })
  function landAntragItemsAt(st: readonly DraftStation[]) {
    const answer = landAntraegeOfSpan
    if (!answer || !kindStands('landAntrag')) return []
    return landAntragJoin.own
      .filter((a) => landAntragStandsIn(appliedView, a, landAntragStatusOk(st)))
      .filter((a) => matchesQuery(landAntragHaystack(a, answer.joins[a.land]?.[a.id]), q))
      .filter((a) => inSpan(landAntragRow(a, answer.joins[a.land]?.[a.id])))
  }
  const landAntragItems = landAntragItemsAt(stations)
  /* Whether motion rows can stand in the view: their count's term and their gap sentences stand only there. */
  const landAntraegeInView = requests.landAntraege.wanted && kindStands('landAntrag') && appliedView.begutachtung === '' && landAntraegeShownIn(appliedView, landAntragStatusOk(stations))
  /* Only the Länder whose register is read have motions on their way; the answer says the rest as gaps. */
  const landAntraegeAwaited = chosenLaender.filter((land) => LAND_ANTRAEGE_READ.includes(land))
  const landAntraegePending = landAntraegeInView && !landAntraegeError && !landAntraegeOfSpan && landAntraegeAwaited.length > 0
  /* The chosen Länder whose register answered `pending` and is asked again
   * (`landAntraegeRetryLeft`): on their way beside the motions already read,
   * under the stripe and in the hidden line; after the last try a failure
   * (`landAntragNotes`). */
  const landAntraegeRetrying: LandCode[] = (() => {
    const answer = landAntraegeOfSpan
    if (!answer || !landAntraegeInView || !landAntraegeRetryLeft) return []
    return chosenLaender.filter((land) => answer.sources.some((s) => s.land === land && s.state === 'pending'))
  })()
  const landAntraegeForCount = !landAntraegeInView
    ? undefined
    : landAntraegeError ? 'failed' as const : landAntraegePending ? { pending: landAntraegeAwaited } : landAntragItems.length

  /**
   * The laws on their way (14.11.2026): asked for by the view, but the answer
   * not there yet — never on the server (`server: false`), so the SSR HTML is
   * this state — or a `pending` answer the page will ask again
   * (`lawsRetrying`). A failed fetch is no pending: it ends the wait.
   */
  const lawsPending = lawsInView && !lawsError && (!lawsData || lawsRetrying)
  /**
   * The open Regierungsvorlagen without a draft on their way (14.11.2026), as
   * the laws are (`lawsPending`). A failed fetch ends the wait and is said as
   * failed.
   */
  const vorlagenPending = vorlagenInView && !secondRoundError && !secondRound
  const vorlagenFailed = vorlagenInView && secondRoundError
  /* What the count line is given for them (`draftCountLineDe`). */
  const vorlagenForCount = vorlagenPending ? 'pending' as const : vorlagenFailed ? 'failed' as const : openVorlagen
  /* The Vorlagen whose record did not answer (05.12.2026), wherever the view
   * shows Vorlagen: said in the count line, since they may be missing from it. */
  const vorlagenUnread = (() => {
    const list = secondRound
    if (!list || !vorlagenInView) return 0
    if (selectedGp && selectedGp !== list.gp) return 0
    return list.unread
  })()
  /* The Länder whose laws are on their way: those the view counts them for —
   * under the chip only the Länder that can answer it (`OHNE_LANDS`). Once the
   * answer is there, under the group „Ohne Entwurf" also a Land whose
   * statements are still being read and asked again (`landLawsRetrying`,
   * 15.11.2026). Under „Alle Arten" every law is a row either way, so nothing
   * waits there. */
  const landLawsPending: LandCode[] = (() => {
    if (!landLawsInView || landLawsError) return []
    const answer = landLawsData
    if (answer) {
      if (!ohneApplied || !landLawsRetrying) return []
      return answer.sources.filter((s) => s.statements === 'pending' && applyingLaender.includes(s.land)).map((s) => s.land)
    }
    return appliedView.begutachtung === 'ohne'
      ? applyingLaender.filter((land) => OHNE_LANDS.includes(land))
      : applyingLaender
  })()

  /* Every part that joins the list late, by name, while it is on its way: the
   * halves (`pendingHalves`), the Bund's laws, the Länder's laws, the open
   * Vorlagen, the Anträge, the treaties and the Landtag motions — what
   * `listPending` waits for. */
  const latePending: string[] = [
    /* Under „als Initiativantrag" the RIS and Länder halves bring no row
     * (`halvesShown`): not waited for. Where the Anträge stand and the
     * drafts do not (`rowKindsStanding`), the drafts are, though none is a
     * row: they name the Anträge that are their rows (`meNamingAntraege`),
     * which must not stand meanwhile. */
    ...pendingHalves.filter((half) => ohneApplied || halvesShown[half] || (half === 'me' && kindStands('antrag') && !kindStands('me'))),
    ...(lawsPending ? ['laws'] : []),
    ...(landLawsPending.length ? ['landLaws'] : []),
    ...(vorlagenPending ? ['vorlagen'] : []),
    ...(antraegePending ? ['antraege'] : []),
    ...(treatiesPending ? ['treaties'] : []),
    ...(landAntraegePending || landAntraegeRetrying.length ? ['landAntraege'] : []),
  ]

  /* The rows under a given station set (16.11.2026): every row kind through
   * its own station step above, with the Bund's two halves as the server
   * answered for that set (`me`, `ris`; their station filters upstream).
   * Unordered: the caller sorts. A half this `art` excludes was never
   * fetched, and its answer is null. */
  function rowsAt(st: readonly DraftStation[], me: readonly DraftSummary[], ris: readonly RisConsultation[]): DraftListRow[] {
    const laws = lawRowsAt(st)
    const antraege = [
      ...antragItemsAt(st, meNamingAntraege).map((a) => antragRow(a, lawOfAntrag(a))),
      ...landLawRowsAt(st).map((l) => lawRow(l, antragOfLandLaw(l))),
      ...landAntragItemsAt(st).map((a) => landAntragRow(a, landAntraegeOfSpan?.joins[a.land]?.[a.id])),
    ]
    const all = ohneApplied
      ? [...draftRows([], [], openVorlagenAt(st), [], laws), ...antraege]
      : [...draftRows(me, ris, openVorlagenAt(st), landItemsAt(st), laws), ...antraege, ...treatyItemsAt(st).map(treatyRow)]
    return all.filter((row) => afterMovingAdmitsRow(appliedAfterMoving, row))
  }
  /**
   * One comparator per option (`shared/utils/draftOrder.ts`). „Nach Stand":
   * a station's tab orders its closed rows by the day they reached it
   * (`compareRowsAtStation`); „Alle" and „Begutachtung" by the Frist.
   */
  const listOrder = compareRowsForStations(stations)
  const rowComparators: Record<SortKey, (a: DraftListRow, b: DraftListRow, reversed: boolean) => number> = {
    frist: (a, b, rev) => listOrder(a, b, rev),
    // Ties and the uncounted block in the same order (18.12.2026).
    stellungnahmen: (a, b, rev) => compareRowsByStatements(a, b, rev, listOrder),
  }
  const rows = rowsAt(stations, meOfView, risOfView).sort((a, b) => rowComparators[sort](a, b, reversed))

  /* Both are 0 for a half that was not fetched, so the sum is what stands in
   * the list. Counted after the search (12.11.2026): the endpoints' `total`
   * no longer knows the term. */
  const meTotal = meOfView.length
  const risTotal = risOfView.length
  /* The rows by what they are (`rowNounDe`, 18.12.2026): the search field
   * and the phone's count line say one number and one word. */
  const visibleKinds: RowKinds = {
    drafts: ohneApplied ? 0 : meTotal + risTotal + landItems.length,
    motions: openVorlagen.filter((v) => v.kind !== 'regierungsvorlage').length + antragItems.length + landAntragItems.length,
    vorlagen: openVorlagen.filter((v) => v.kind === 'regierungsvorlage').length,
    treaties: ohneApplied ? 0 : treatyItems.length,
    laws: lawRows.length + landLawRows.length,
  }

  /**
   * Only stations selected that a record WITHOUT a Gegenstand at Parliament
   * cannot reach — since 19.09.2026 only two of them: `rv` and `parlament`
   * stay unreachable, and that is not a gap in the data but the procedure.
   */
  const laterStationsOnly = stations.length > 0 && !stations.includes('begutachtung') && !stations.includes('bgbl')

  /* The rows by kind, summed over the sources (`draftCountLineDe`). A half
   * still on its way is said as such (12.11.2026), never counted: a number
   * that grows a moment later was false in the moment it stood. The Länder
   * whose laws the view counts: under „Ohne zugeordneten Entwurf" every
   * applying Land, under „Ohne Entwurf" Salzburg. Each kind in its own term,
   * never added up. */
  const unzugeordnet = appliedView.begutachtung === 'unzugeordnet'
  const landLawsCounted = unzugeordnet ? landsApply : ohneLandsApply
  const countInput: DraftCountInput = ohneApplied
    ? {
        me: null,
        vorlagen: vorlagenForCount,
        vorlagenUnread,
        /* The Anträge that are no law, rows under „Ohne Entwurf" since 18.12.2026. */
        antraege: antraegeForCount,
        ausschussantraege: ausschussantraegeForCount,
        antraegeKinds,
        ris: null,
        laterStationsOnly: false,
        view: appliedView,
        laws: !bund || unzugeordnet ? undefined : lawsPending ? 'pending' : [...lawRows, ...antragLawsForCount],
        landLaws: !landLawsCounted ? undefined : landLawsPending.length ? { pending: landLawsPending } : landLawRows,
      }
    : {
        me: wantsMe && halvesShown.me ? meTotal : null,
        vorlagen: vorlagenForCount,
        vorlagenUnread,
        ris: !wantsRis || !halvesShown.ris
          ? null
          : risError ? 'failed' : pendingHalves.includes('ris') ? 'pending' : countByKind(risOfView),
        laterStationsOnly,
        view: appliedView,
        laender: !landsApply || !halvesShown.laender
          ? null
          : pendingHalves.includes('laender') ? { pending: applyingLaender } : countByKind(landItems),
        /* The laws as the Länder half: on their way never counted
         * (14.11.2026); an answer without rows (`available: false`)
         * stays out of the line, the chip names its reason. The laws its
         * Anträge' rows stand for are counted as laws, in the view where the
         * laws themselves are not (under a topic): a term never grows by
         * narrowing. */
        laws: lawsPending
          ? 'pending'
          : lawsInView && lawsData?.available
            ? [...lawRows, ...antragLawsForCount]
            : antragLawsForCount.length ? antragLawsForCount : undefined,
        landLaws: landLawsPending.length ? { pending: landLawsPending } : landLawsInView && landLawsData ? landLawRows : undefined,
        antraege: antraegeForCount,
        ausschussantraege: ausschussantraegeForCount,
        antraegeKinds,
        landAntraege: landAntraegeForCount,
        landAntraegeRetrying,
        treaties: treatiesForCount,
      }

  const coherent = coherentFiltersOf(filters, { chosenView, standing, ohneApplied })

  return {
    requests,
    span,
    laenderSpan,
    periodView,
    customSpan,
    chosenView,
    standing,
    applyingLaender,
    facetSources,
    landsApply,
    ohneLandsApply,
    halfStates,
    pendingHalves,
    selectedGp,
    availableGps,
    pastSpan,
    searched,
    topicChosen,
    topicsMissing,
    facetAnswers,
    applied,
    appliedView,
    appliedMovers,
    appliedAfterMoving,
    kinds,
    halvesShown,
    ohneApplied,
    bundEuMissing,
    laenderEuMissing,
    meBeforeTopic,
    meOfView,
    risOfView,
    landItems,
    euUnknown,
    landEntriesWithoutNumber,
    landUnreadEntries,
    vorlagenInView,
    openVorlagenBeforeTopic,
    openVorlagen,
    antragRowsKind,
    antraegeKinds,
    antraegeInView,
    secondRoundOfPeriod,
    antraegeOfPeriod,
    meNamingAntraege,
    antragDraftsKnown,
    antragItemsUnmoved,
    antragItemsBeforeTopic,
    antragItems,
    lawsInView,
    lawRows,
    landLawsInView,
    landLawsOfView,
    landLawRows,
    landAntraegeOfSpan,
    landAntraegeInView,
    landAntraegeRetrying,
    landAntragItems,
    treatiesInView,
    treatyItems,
    lawsPending,
    landLawsPending,
    latePending,
    laterStationsOnly,
    rows,
    visibleKinds,
    total: rowTotal(visibleKinds),
    countInput,
    coherent,
    /* The predicates the notes apply to sets of their own. */
    inSpan,
    underThema,
    underTopic,
    lawOfAntrag,
    antragOfLandLaw,
  }
}

export type ListRows = ReturnType<typeof listRowsOf>

/**
 * What the list writes back into its filters, and so into the address:
 * the values the decisions above leave no room for. The page writes them in
 * one watch; a caller that reads a list once (the feed) applies them and
 * reads it again until nothing is left. Three rules, each as the page had
 * them in a watch of its own:
 *
 *  - a control that does not stand drops its value (18.12.2026,
 *    `coherentStanding`): the kinds of „Eingebracht von" it cannot hold,
 *    „Entwurf", the Klub set, „Gesetzestext seit der Einbringung";
 *  - while „Ohne Entwurf" applies, no Ministerium (`coherentFilters`): one
 *    chosen before, or carried by a link, is dropped, and with it the kind
 *    „Ministerien" where only it ticked the kind (`impliedKinds`,
 *    22.12.2026);
 *  - a Ministerium is the value of „Ministerien" (18.12.2026): unticking the
 *    kind where it stands drops it.
 *
 * Each rule reads the state as given and the next one the values the rule
 * before it kept, as the page's watches did within one flush; anything
 * that follows from a dropped value comes at the next reading.
 */
function coherentFiltersOf(
  f: ListRowsFilters,
  o: { chosenView: ArtView; standing: ReturnType<typeof facetsStanding>; ohneApplied: boolean },
): Partial<Pick<DraftFilterValues, 'weg' | 'begutachtung' | 'eingebracht' | 'nachher' | 'ministry'>> {
  const out: Partial<Pick<DraftFilterValues, 'weg' | 'begutachtung' | 'eingebracht' | 'nachher' | 'ministry'>> = {}
  let weg = f.weg
  const kept = coherentStanding(o.chosenView, f.eingebracht, o.standing, f.nachher)
  if (kept.view.weg.length !== weg.length) weg = out.weg = [...kept.view.weg]
  if (kept.view.begutachtung !== f.begutachtung) out.begutachtung = kept.view.begutachtung
  if (kept.movers !== f.eingebracht) out.eingebracht = kept.movers
  if (kept.afterMoving !== f.nachher) out.nachher = kept.afterMoving
  let ministry = f.ministry
  const withoutDraft = coherentFilters({ ministry, weg, impliedKinds: f.impliedKinds ?? [] }, o.ohneApplied)
  if (withoutDraft.weg.length !== weg.length) weg = out.weg = withoutDraft.weg
  if (withoutDraft.ministry !== ministry) ministry = out.ministry = withoutDraft.ministry
  if (ministry && o.standing.weg.includes('ministerien') && !weg.includes('ministerien')) out.ministry = ''
  return out
}
