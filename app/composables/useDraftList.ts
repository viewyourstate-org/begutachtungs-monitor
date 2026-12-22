/**
 * The rows of the draft list (`/entwuerfe`) for a filter state, and what
 * the list says about them: which parts are on their way or could not be
 * read, the count line, the notes above the rows.
 *
 * Moved out of the page on 17.11.2026 so that the site search (`/suche`)
 * counts and shows exactly the rows the list shows for the same `?q=` —
 * one code path, never a second reading of the same sources. The page keeps
 * the controls, the pager, the scroll anchor and the full text.
 *
 * Synchronous, as `useDraftHalves`: every fetch starts here and the caller
 * awaits `ready` once, so nothing is built after an `await` outside the
 * component's scope.
 */
import type { Ref } from 'vue'
import type {
  AntraegeResponse,
  AntragKind,
  AntragRow,
  FederalLaw,
  StaatsvertraegeResponse,
  DashboardSecondRound,
  DraftStation,
  DraftSummary,
  LandAntraegeListResponse,
  LandCode,
  LandLaw,
  LandLawsResponse,
  FederalLawsOfPeriod,
  RisConsultation,
  RisConsultationKind,
} from '#shared/types'
import { LAND_CODES, LAND_ROUTE_IN_RIS, landStationsReason } from '#shared/utils/laender'
import { inDateWindow, landtagValue } from '#shared/utils/periodCalendar'
import {
  antragRow,
  landAntragRow,
  treatyRow,
  compareRowsForStations,
  compareRowsByStatements,
  type DraftListRow,
  draftRows,
  landRow,
  lawRow,
  meRow,
  risRow,
  rowDay,
  vorlageRow,
} from '#shared/utils/draftOrder'
import { noSourceReadable } from '~/utils/readableSources'
import { viewOfRow, withStatementGroups } from '~/utils/entryView'
import {
  type ArtView,
  type FacetAnswers,
  type FacetSources,
  ALL_ARTS,
  UNZUGEORDNET_VIEW,
  coherentStanding,
  facetsStanding,
  antragGapNotes,
  ANTRAG_KINDS,
  antragOhneRowsOf,
  antragRowsOf,
  antragStandsIn,
  antragDraftsKnownOf,
  antragOhneGapDe,
  bundLawStandsIn,
  joinAntragLaws,
  moversApplyTo,
  afterMovingAdmitsRow,
  afterMovingApplyTo,
  rowKindsStanding,
  type ListRowKind,
  rowTotal,
  countLineSummary,
  type RowKinds,
  antraegeAtStations,
  appliedViewOf,
  treatyGapNotes,
  treatyRowsOf,
  treatyStationOf,
  coherentView,
  facetReasonsFor,
  isLawNorm,
  isWithoutDraft,
  viewAdmitsDraft,
  viewAdmitsLandLaw,
  viewAdmitsMinisterialentwurf,
  openVorlagenAtStations,
  coherentFilters,
  draftRowsOf,
  ohneSilentNoteDe,
  ohneUnreadCounts,
  ohneUnreadNoteDe,
  routeUnknownCounts,
  routeUnknownNoteDe,
  lawsReachNoteDe,
  registerReachNote,
  type SortKey,
  draftCountLineDe,
  type DraftCountInput,
  searchBundHalves,
  withoutDraftRequests,
  withoutDraftGapDe,
  withoutDraftRowsOf,
} from '~/utils/draftFilters'
import { antragRouteCitation } from '#shared/utils/motionPath'
import { LAND_ANTRAEGE_FOLLOWED, joinLandAntraege, landAntraegeGapNotesDe, landAntragRowKey, type LandAntraegeState } from '#shared/utils/landAntraege'
import { landAntraegeShownIn, landAntraegeWanted, landAntragOhneGapDe, landAntragStandsIn, landLawFacetsOf } from '~/utils/landAntraege'
import { matchesQuery } from '#shared/utils/textMatch'
import { antragMoversGapDe, moverAdmitsAntrag, moverSelectFor, MOVERS_NONE } from '~/utils/movers'
import { afterMovingAsOfDay, afterMovingGapNotes, antragAfterMovingAdmits } from '~/utils/afterMoving'
import { antragHaystack, federalLawHaystack, landAntragHaystack, openVorlageHaystack, treatyHaystack } from '#shared/utils/searchHaystack'
import { TOPIC_NONE, topicMatches } from '#shared/utils/topics'
import { TOPIC_DE, TOPIC_SCOPE_DE, topicMenuOf, topicScopeApplies, topicUnknownDe, topicUntaggedDe } from '~/utils/topics'
import type { DraftFilters } from '~/composables/useDraftFilters'
import { fetchKey } from '~/utils/fetchKey'

export function useDraftList(filters: DraftFilters, sources: {
  /** The Bund is among the list's sources (the page fixes them, `DraftListView`). */
  bund: Ref<boolean>
  laender: Ref<LandCode[]>
}) {
  const { bund, laender: chosenLaender } = sources
  const { statusFilter, norm, periodView, span, customSpan, laenderSpan, ministry, qDebounced, sort, reversed, stations, eu, begutachtung, weg, thema, eingebracht, nachher, urlQueryWith } = filters

  /**
   * A span of the reader's own (`?von=&bis=`, 18.11.2026) cuts every row set
   * where the search term cuts it, so the counts, the pointer and the
   * placeholder count what the list shows. The halves are fetched for the
   * Bund period the span lies in (`customSpan`, `span`); each row stays if
   * its day lies in the span (`rowDay`). Without such a span every row stays.
   */
  function inSpan(row: DraftListRow): boolean {
    const w = customSpan.value?.window
    return !w || inDateWindow(rowDay(row), w)
  }
  /**
   * One comparator per option, so adding an order is a line here rather
   * than another branch inside `rows`. The comparators live in
   * `shared/utils/draftOrder.ts`, next to the row kinds they order and where
   * vitest can reach them.
   */
  /* „Nach Stand": a station's tab orders its closed rows by the day they
   * reached it (`compareRowsAtStation`); „Alle" and „Begutachtung" by the Frist. */
  const listOrder = computed(() => compareRowsForStations(stations.value))
  const rowComparators: Record<SortKey, (a: DraftListRow, b: DraftListRow, reversed: boolean) => number> = {
    frist: (a, b, reversed) => listOrder.value(a, b, reversed),
    // Ties and the uncounted block in the same order (18.12.2026).
    stellungnahmen: (a, b, reversed) => compareRowsByStatements(a, b, reversed, listOrder.value),
  }

  /* The three facets as the reader chose them (18.12.2026): „Art", „Entwurf"
   * and the route, held coherent (`coherentView`). What filters is
   * `appliedView` further down, where the answers that decide each value's
   * availability are read. */
  const chosenView = computed<ArtView>(() => coherentView({ norm: norm.value, begutachtung: begutachtung.value, weg: weg.value }))

  /**
   * Where the rows come from (22.10.2026; fixed by the page since
   * 10.12.2026, `DraftListView`): the Bund, or the Länder — all nine, or
   * one Land alone.
   *
   * The Länder's drafts come running and closed, for the period used as a
   * TIME WINDOW: a draft belongs to GP XXVIII when its Begutachtung began
   * within that period's dates (`readLaenderInWindow`); the sentence under the
   * chips says so. What the Länder rows cannot answer, the chips say as their
   * reason, and they keep their state for the view that can: a later station
   * (the monitor follows a Land's draft no further than its Begutachtung)
   * and a Ressort while the Bund is on. The Art is no reason since
   * 23.10.2026: a Land's draft is a Gesetz or a Verordnung like the Bund's.
   */
  /* The stations each Land is followed to: `LAND_FOLLOWED_STATIONS`. For a
   * given station set (`st`, the tab's by default): the pointer to the other
   * Parliament tab asks for that tab's (16.11.2026, `rowsAt`). */
  function landUnavailableFor(land: LandCode, st: readonly DraftStation[] = stations.value): string | null {
    const byStation = landStationsReason(land, st)
    if (byStation) return byStation
    if (bund.value && ministry.value) return 'Länder-Entwürfe haben kein Ministerium'
    /* A topic is Parliament's, given to a Ministerialentwurf: a Land's draft
     * stands under none (03.12.2026), the Ministerium's rule. */
    if (bund.value && thema.value.length) return TOPIC_DE.laenderReason
    return null
  }
  const applyingLaenderAt = (st: readonly DraftStation[]) => chosenLaender.value.filter((land) => !landUnavailableFor(land, st))
  const applyingLaender = computed(() => applyingLaenderAt(stations.value))
  /* The reason the count line gives when no chosen source applies at all. */
  const landUnavailable = computed(() => (chosenLaender.value.length ? landUnavailableFor(chosenLaender.value[0]!) : null))
  const landsApply = computed(() => applyingLaender.value.length > 0)
  const sourceUnavailable = computed(() =>
    Object.fromEntries(LAND_CODES.map((land) => [land, landUnavailableFor(land)])))

  /* The halves the sources and `art` ask for, the gate over them, the period
   * and Ressort menus: `useDraftHalves`. */
  const halves = useDraftHalves({ ...filters, bund, wantsLaender: landsApply })
  const {
    wantsMe,
    wantsRis,
    meData,
    risData,
    risError,
    laenderData,
    laenderStatus,
    states: halfStates,
    pendingHalves,
    gateStatus,
    gateData,
    refreshing,
    retry,
    retryLaender,
    selectedGp,
    availableGps,
    ministries: ministriesFetched,
    topicOptions,
    topicsUntagged,
  } = halves

  /* The rows of a kind that carries a topic, under the topics chosen (`?thema=`). */
  function underThema<T extends { topics?: readonly string[] }>(items: T[]): T[] {
    return topicChosen.value ? items.filter((i) => topicMatches(i.topics, thema.value)) : items
  }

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
  const topicChosen = computed(() => bund.value && thema.value.length > 0)
  const topicsMissing = computed(() => meData.value?.topicsAvailable === false)
  /* The Ministerialentwürfe under the topic, where it filters — for the rows
   * of this tab and those the pointer counts on the other (`available`: that
   * answer's map). */
  function underTopic(me: readonly DraftSummary[], available: boolean): DraftSummary[] {
    return topicChosen.value && available ? me.filter((d) => topicMatches(d.topics, thema.value)) : [...me]
  }

  /**
   * The Bund halves under the search term, searched HERE since 12.11.2026
   * (`searchBundHalves`): the endpoints are asked without `q`, so a term costs
   * no request and the rows stand instead of fading while it is typed — the
   * Länder rows, the open Vorlagen and the laws below were already searched on
   * the page, now every row kind is. Same predicates as the endpoints
   * (`shared/utils/searchHaystack.ts`), so a term finds the rows it found.
   *
   * A `?q=` link renders the same rows on the server: its render fetches the
   * unsearched halves and filters in setup, the payload carries them whole and
   * the browser hydrates into the same cut. The price: under a term the
   * payload holds the whole period instead of the matches — exactly what the
   * page ships without a term, so no page grows past its unsearched size.
   */
  const searched = computed(() => searchBundHalves(meData.value, risData.value, qDebounced.value))

  /* Whether the span in view is an earlier one than the running span — the
   * full text knows only what is open today (`useFullTextSearch`). */
  const pastSpan = computed(() => {
    const view = periodView.value
    if (view.mode === 'land') return !!span.value.gp || (!!span.value.landtag && span.value.landtag !== landtagValue(view.land, view.periods[0]!.id))
    const current = availableGps.value[0] ?? ''
    return !!span.value.gp && !!current && span.value.gp !== current
  })

  /* The Bund's period in view, the one the full text searches (10.12.2026,
   * `useFullTextSearch`); '' where one Land is chosen alone and its own
   * calendar names the span. */
  const bundGpInView = computed(() => (periodView.value.mode === 'bund' ? span.value.gp || availableGps.value[0] || '' : ''))

  /**
   * The second open window — and since 18.09.2026 these are rows, not a section.
   *
   * Whoever lands here under „Stellungnahme möglich" is asking where they can
   * say something now, and a Regierungsvorlage in the Nationalrat is such a
   * place. The draft behind it is already a row — station „Regierungsvorlage",
   * chip „Zweite Runde". What this fetch adds are the Vorlagen with NO draft
   * behind them (about a quarter,
   * `docs/research/begutachtung-uebersprungen.md`): they have no row that could carry
   * them, so they become one themselves (`openVorlagen`).
   *
   * Two earlier attempts put them in a section under the list, and both failed
   * on the same thing: the homepage shows six open Vorlagen, the section then
   * showed one — „six there, one here" reads as a defect whatever the heading
   * says. A list answering „wo kann ich etwas sagen" must not split the answer
   * across two places.
   *
   * Client-side and lazy: nothing above this fetch depends on it, an empty
   * result is the normal case, and what may be missing must not hold the first
   * paint. Started before the halves are awaited, so the three overlap.
   */
  /* The Länder whose sources carry the statement „ohne Begutachtung" per law: Salzburg. */
  const OHNE_LANDS: readonly LandCode[] = ['sbg']
  const ohneLandsApply = computed(() => applyingLaender.value.some((land) => OHNE_LANDS.includes(land)))
  /* Which controls stand (18.12.2026, `facetsStanding`): one that cannot
   * apply to the view's rows is not drawn, and its value drops — from the
   * state, and so from the address — as „Ohne Entwurf" drops the
   * Ministerium. By the sources and the chosen values only, never by a late
   * answer, so a value is never dropped while its answer is on its way. */
  /* Salzburg among the list's Länder — by the page, not by the station tab,
   * so choosing a tab never drops the route. */
  const standing = computed(() => facetsStanding({ bund: bund.value, chosen: chosenView.value, eu: Boolean(eu.value) }))
  watch([standing, chosenView, eingebracht, nachher], () => {
    const kept = coherentStanding(chosenView.value, eingebracht.value, standing.value, nachher.value)
    if (kept.view.weg.length !== weg.value.length) weg.value = [...kept.view.weg]
    if (kept.view.begutachtung !== begutachtung.value) begutachtung.value = kept.view.begutachtung
    if (kept.movers !== eingebracht.value) eingebracht.value = kept.movers
    if (kept.afterMoving !== nachher.value) nachher.value = kept.afterMoving
  }, { immediate: true })
  /* What the sources alone say about the three facets — before any answer. */
  const facetSources = computed<FacetSources>(() => ({ bund: bund.value, landsApply: landsApply.value, ohneLandsApply: ohneLandsApply.value, routeLandsApply: applyingLaender.value.some((land) => LAND_ROUTE_IN_RIS.includes(land) || LAND_ANTRAEGE_FOLLOWED.includes(land)) }))
  /* The view the sources leave applied: a value they rule out steps back
   * (`appliedView` further down adds the answers' reasons). */
  const viewBySources = computed<ArtView>(() => appliedViewOf(chosenView.value, (b) => facetReasonsFor(facetSources.value, {}, b), bund.value ? 'bund' : 'land').view)
  /* Which of the three late answers this view asks for (`withoutDraftRequests`):
   * the rows the view shows, and under every view the answers that decide
   * whether „Ohne Entwurf" can be offered, so that is known before it is
   * chosen. The open Vorlagen decide nothing and are asked only where they
   * are rows. */
  const requests = computed(() => withoutDraftRequests(viewBySources.value, facetSources.value))
  const vorlagenWanted = computed(() => requests.value.vorlagen)
  /* Each late request below is keyed by whether it is wanted (`fetchKey`,
   * 10.12.2026): a list that does not want it — the Bund's list for the
   * Länder's laws, the other instance on the site search — must not hold the
   * entry a list that wants it needs, or that list's request is never made.
   * A flip is a key change and fetches once, so nothing watches the flag. */
  const secondRoundFetch = useFetch<DashboardSecondRound>(
    '/api/dashboard/zweite-runde',
    {
      key: () => fetchKey('zweite-runde', vorlagenWanted.value, '/api/dashboard/zweite-runde'),
      lazy: true,
      server: false,
      enabled: vorlagenWanted,
    },
  )

  /**
   * The enacted laws of the period without a Ministerialentwurf —
   * rows of the default list since 10.11.2026, next to the drafts,
   * and what the chip „Ohne Entwurf" narrows to. Fetched like the
   * open Vorlagen above: on the client, lazily, so the drafts never wait for
   * them, and for the period in view (the chosen one, else the running one),
   * whenever the Bund is among the sources. An answer that is `pending` or
   * `unread` brings no row and no statement; the drafts stand as they are and
   * the laws join when the answer is complete (`lawsRetries`). Asked under
   * every option while the Bund is a source: the same answer decides whether
   * „Ohne Entwurf" can be offered (`facetReasonsFor`).
   */
  const lawsWanted = computed(() => requests.value.bundLaws)
  const lawsQuery = computed(() => ({ gp: span.value.gp || undefined }))
  const lawsFetch = useFetch<FederalLawsOfPeriod>('/api/bundesgesetze', {
    key: () => fetchKey('gesetze-bund', lawsWanted.value, '/api/bundesgesetze', lawsQuery.value),
    query: lawsQuery,
    lazy: true,
    server: false,
    enabled: lawsWanted,
  })

  /**
   * The Länder's laws without a draft in their register: rows by
   * default, next to the Länder's drafts, for the period in view — fetched
   * like the Bund's laws, on the client and lazily, so the drafts never wait
   * for them; only while a Land applies. The window is the Länder half's
   * (`laenderSpan`): a GP, or the one chosen Land's own period — Salzburg's
   * laws under „Ohne Entwurf" answer for the span its drafts are listed in.
   * Under the draft options only where Salzburg alone decides whether „Ohne
   * Entwurf" can be offered (`withoutDraftRequests`).
   */
  const landLawsWanted = computed(() => requests.value.landLaws)
  const landLawsFetch = useFetch<LandLawsResponse>('/api/laender/gesetze', {
    key: () => fetchKey('gesetze-laender', landLawsWanted.value, '/api/laender/gesetze', laenderSpan.value),
    query: laenderSpan,
    lazy: true,
    server: false,
    enabled: landLawsWanted,
  })

  /**
   * The Landtag motions that carry a draft law (19.12.2026,
   * `/api/laender/antraege`): rows of the Länder lists, and the facts of
   * the law rows they became. Fetched like the Länder's laws, on the
   * client and lazily, for the chosen Länder only (each Land's register is
   * paced, and a Land's own list asks its own) and the Länder half's span.
   * Wanted where a motion or a law row carrying one can stand
   * (`landAntraegeWanted`).
   */
  const landAntraegeOn = computed(() => !bund.value && chosenLaender.value.length > 0 && landAntraegeWanted(viewBySources.value))
  const landAntraegeQuery = computed(() => ({ ...laenderSpan.value, land: chosenLaender.value.join(',') }))
  const landAntraegeFetch = useFetch<LandAntraegeListResponse>('/api/laender/antraege', {
    key: () => fetchKey('antraege-laender', landAntraegeOn.value, '/api/laender/antraege', landAntraegeQuery.value),
    query: landAntraegeQuery,
    lazy: true,
    server: false,
    enabled: landAntraegeOn,
  })

  /**
   * Every Initiativantrag of the period in view, with its state — rows of
   * the default list since 18.12.2026 (`antragRowsOf`; until then only under
   * their own option, decision 1 of 14.11.2026, and the open ones under
   * „Stellungnahme möglich", 16.11.2026). On the client and lazily,
   * as the laws: up to a hundred records are read for the running period.
   */
  /* Asked wherever an Antrag can be a row (18.12.2026): with „Entwurf" all,
   * and under „Ohne Entwurf", where the laws that came as an Antrag stand as
   * their Anträge' rows (`joinAntragLaws`); the select „Eingebracht von"
   * takes its options from the same answer. */
  const antraegeWanted = computed(() => bund.value && isLawNorm(viewBySources.value.norm) &&
    (viewBySources.value.begutachtung === '' || viewBySources.value.begutachtung === 'ohne'))
  const antraegeQuery = computed(() => ({ gp: span.value.gp || undefined }))
  const antraegeFetch = useFetch<AntraegeResponse>('/api/antraege', {
    key: () => fetchKey('antraege', antraegeWanted.value, '/api/antraege', antraegeQuery.value),
    query: antraegeQuery,
    lazy: true,
    server: false,
    enabled: antraegeWanted,
  })

  /**
   * Every treaty's Vorlage of the period in view — rows of the default list
   * and of „Staatsverträge" since 18.12.2026 (`treatyRowsOf`; only under their
   * own option until then, decision 3 of 14.11.2026). List rows and cached Jahrgänge, no
   * detail records (`/api/staatsvertraege`).
   */
  const treatiesWanted = computed(() => bund.value && treatyRowsOf(viewBySources.value))
  const treatiesQuery = computed(() => ({ gp: span.value.gp || undefined }))
  const treatiesFetch = useFetch<StaatsvertraegeResponse>('/api/staatsvertraege', {
    key: () => fetchKey('staatsvertraege', treatiesWanted.value, '/api/staatsvertraege', treatiesQuery.value),
    query: treatiesQuery,
    lazy: true,
    server: false,
    enabled: treatiesWanted,
  })

  const { data: secondRound, error: secondRoundError } = secondRoundFetch
  const { data: lawsData, error: lawsError, refresh: refreshLaws } = lawsFetch
  const { data: landLawsData, error: landLawsError, refresh: refreshLandLaws } = landLawsFetch
  const { data: antraegeData, error: antraegeError } = antraegeFetch
  const { data: treatiesData, error: treatiesError } = treatiesFetch
  const { data: landAntraegeData, error: landAntraegeError, refresh: refreshLandAntraege } = landAntraegeFetch

  /**
   * `gap: 'pending'`: after a cold start the station maps are still being
   * built, and the answer changes within a minute. Ask again, a
   * bounded number of times with a pause, so the chip does not stay
   * unavailable until a reload — no loop without an end, stopped on unmount.
   */
  const LAWS_RETRY_MS = 20_000
  const LAWS_RETRIES = 6
  let lawsRetries = 0
  let lawsTimer: ReturnType<typeof setTimeout> | undefined
  /* `unread` too (12.11.2026), with a longer pause and fewer tries: a read
     that failed after a restart was often only the start-up's load, and the
     chip stood unavailable until a reload. */
  const LAWS_UNREAD_RETRY_MS = 60_000
  const LAWS_UNREAD_RETRIES = 3
  let lawsUnreadRetries = 0
  /* A `pending` answer the page will ask again: the laws are on their way, not
   * absent (`lawsPending`). */
  const lawsRetrying = ref(false)
  watch(lawsData, (laws) => {
    clearTimeout(lawsTimer)
    const retryPending = laws?.gap === 'pending' && lawsRetries < LAWS_RETRIES
    const retryUnread = laws?.gap === 'unread' && lawsUnreadRetries < LAWS_UNREAD_RETRIES
    /* Both count as on their way (15.11.2026): the options of „Ohne Entwurf"
       stay enabled (`bundLawsRetrying`) and the list counts them on their way —
       only the answer after the last retry says „nicht abrufbar". */
    lawsRetrying.value = retryPending || retryUnread
    if (retryPending) {
      lawsRetries++
      lawsTimer = setTimeout(() => void refreshLaws(), LAWS_RETRY_MS)
    } else if (retryUnread) {
      lawsUnreadRetries++
      lawsTimer = setTimeout(() => void refreshLaws(), LAWS_UNREAD_RETRY_MS)
    }
  }, { immediate: true })
  watch(span, () => { lawsRetries = 0; lawsUnreadRetries = 0 })
  onUnmounted(() => clearTimeout(lawsTimer))

  /* Salzburg's statements wait for the Landtag documents after a cold start
     (`LandLawSource.statements: 'pending'`): asked again as the Bund's laws
     are, a bounded number of times. While a retry is due the statements count
     as on their way (15.11.2026, `landLawsRetrying`): the options of „Ohne
     Entwurf" stay enabled and the Land's laws count as on their way
     (`landLawsPending`), as the Bund's do. */
  let landLawsRetries = 0
  let landLawsTimer: ReturnType<typeof setTimeout> | undefined
  const landLawsRetrying = ref(false)
  watch(landLawsData, (laws) => {
    clearTimeout(landLawsTimer)
    landLawsRetrying.value = !!laws?.sources.some((s) => s.statements === 'pending') && landLawsRetries < LAWS_RETRIES
    if (!landLawsRetrying.value) return
    landLawsRetries++
    landLawsTimer = setTimeout(() => void refreshLandLaws(), LAWS_RETRY_MS)
  })
  watch(laenderSpan, () => { landLawsRetries = 0 })
  onUnmounted(() => clearTimeout(landLawsTimer))

  /* A Landtag's register read past the server's budget answers `pending`
     and goes on filling the cache (review, 19.12.2026): asked again a
     bounded number of times, as the Länder's laws are, while the list says
     the motions are still being loaded. A failure (`unavailable`) is not
     asked again. */
  const landAntraegeRetries = ref(0)
  let landAntraegeTimer: ReturnType<typeof setTimeout> | undefined
  watch(landAntraegeData, (answer) => {
    clearTimeout(landAntraegeTimer)
    if (!answer?.sources.some((s) => s.state === 'pending') || landAntraegeRetries.value >= LAWS_RETRIES) return
    landAntraegeRetries.value++
    landAntraegeTimer = setTimeout(() => void refreshLandAntraege(), LAWS_RETRY_MS)
  })
  watch(landAntraegeQuery, () => { landAntraegeRetries.value = 0 })
  onUnmounted(() => clearTimeout(landAntraegeTimer))

  /**
   * Where the EU map could not be read, per side, while „Setzt EU-Recht um" is
   * on: the side's rows then stand UNFILTERED and the note above the list says
   * so — the stations' rule (`stationsUnavailable`), for the same reason: a
   * list standing unfiltered under an active filter is the one variant nobody
   * notices. A Bund half answers `euAvailable: false`; the Länder answer
   * counts only as `true` (`LaenderResponse.euAvailable` is optional).
   */
  const bundEuMissing = computed(() =>
    meData.value?.euAvailable === false || risData.value?.euAvailable === false,
  )
  const laenderEuMissing = computed(() => !!laenderData.value && laenderData.value.euAvailable !== true)
  const euUnavailable = computed<'alle' | 'bund' | 'laender' | null>(() => {
    if (!eu.value || ohneApplied.value) return null
    const bundMissing = bund.value && bundEuMissing.value
    const landMissing = landsApply.value && laenderEuMissing.value
    if (bundMissing && (landMissing || !landsApply.value)) return 'alle'
    if (landMissing && !bund.value) return 'alle'
    return bundMissing ? 'bund' : landMissing ? 'laender' : null
  })

  /* Under the same controls as everything else, as far as they reach: the
   * Land chosen, the Art by the kind the Land names (`LandDraftKind`), the
   * search the same word rule (`matchesQuery`). Period and status went
   * upstream (`useDraftHalves`). */
  /* For a given station set (`st`): the tab's below, the other Parliament
   * tab's for the pointer (16.11.2026, `rowsAt`). */
  function landItemsAt(st: readonly DraftStation[]) {
    const applying = applyingLaenderAt(st)
    if (!applying.length || !kindStands('land')) return []
    return (laenderData.value?.items ?? [])
      .filter((item) => applying.includes(item.land))
      /* The station tabs: a row's station is the one its Land recorded, the
       * Begutachtung where nothing came yet; an unread record matches none. */
      .filter((item) => {
        if (!st.length) return true
        if (item.stage === 'unknown') return false
        return st.includes(item.stage?.station ?? 'begutachtung')
      })
      .filter((item) => viewAdmitsDraft(appliedView.value, item.kind))
      /* „Setzt EU-Recht um": the two markers the fact leads with those words.
       * Without the map (`laenderEuMissing`) the rows stand unfiltered and the
       * note above them says so — a filter that silently drops every Land
       * row would read as „no Land implements anything". */
      .filter((item) => !eu.value || laenderEuMissing.value || item.eu === 'umsetzung' || item.eu === 'ueber-umsetzung')
      .filter((item) => matchesQuery(item.title, qDebounced.value))
      .filter((item) => inSpan(landRow(item)))
  }
  const landItems = computed(() => landItemsAt(stations.value))
  /* The station tabs: a row whose further way could not be read matches no
   * station. A correction of what the list shows now, so it stays at the list. */
  const unreadStageCount = computed(() => {
    if (!landsApply.value || laenderStatus.value !== 'success' || !stations.value.length) return 0
    return (laenderData.value?.items ?? []).filter((i) => applyingLaender.value.includes(i.land) && i.stage === 'unknown').length
  })

  /* A chosen Land that could not be read — a failed fetch counts as every
   * chosen Land unreadable, never as none open. A half the server's render
   * did not wait for (12.11.2026) is `success` with no answer: on its way,
   * not unreadable. */
  const unreadableLaender = computed(() => {
    if (!landsApply.value || laenderStatus.value === 'pending' || laenderStatus.value === 'idle') return []
    if (halfStates.value.laender === 'loading') return []
    const sources = laenderData.value?.sources
    return chosenLaender.value
      .map((land) => sources?.find((s) => s.land === land) ?? { land, state: 'unavailable' as const, listUrl: null })
      .filter((s): s is typeof s & { state: 'unavailable' | 'unreadable' } => s.state !== 'ok')
  })
  /* The Länder's request failed as a whole (06.12.2026): the list says so
   * in one sentence (`LaenderFailedNote`), not once per Land — beside the
   * Bund's rows only: without the Bund the list box says it (`nothingReadable`).
   * A failed half stays `failed` while it is asked again (Nuxt keeps the
   * error until an answer), so `laenderRetrying` tells the two apart. */
  const laenderFailed = computed(() => bund.value && landsApply.value && halfStates.value.laender === 'failed')
  const laenderRetrying = computed(() => laenderFailed.value && laenderStatus.value === 'pending')
  /* A sentence per Land only where an answer named the Land unreadable. */
  const listedUnreadableLaender = computed(() => (halfStates.value.laender === 'failed' ? [] : unreadableLaender.value))
  /* Every source the list asked failed (30.11.2026): it has no rows because
   * nobody could be asked, and neither a zero nor „Keine Entwürfe gefunden" says that. */
  const nothingReadable = computed(() => noSourceReadable(bund.value, chosenLaender.value, unreadableLaender.value))

  /**
   * The third row kind, since 18.09.2026: a Regierungsvorlage that never had a
   * Begutachtung. It stood in a section under the list until then, and the
   * homepage's six open Vorlagen against the section's one read as a defect
   * whatever the heading said.
   *
   * So it belongs in the same list. That does not soften „two row
   * shapes, never a pooled total", it applies the same rule a third time: its
   * own row shape, its own count term, a shared order. The row shape and both
   * orders are in `shared/utils/draftOrder.ts`, next to the comparator they
   * call.
   *
   * Under the same controls as everything else, as far as they reach. Status:
   * only where „Stellungnahme möglich" is asked or nothing is filtered — an
   * open window has no business under „Nicht möglich". Station: each stands at
   * its own, the Regierungsvorlage or Parlament (`openVorlageStationOf`). Art: they are no Verordnungsentwürfe. Ressort:
   * `OpenVorlage` carries none, so the row steps back as soon as one is
   * filtered for. Search: the same word rule as above (`matchesQuery`).
   */
  /* Whether the view would show them at all — asked before the answer is
   * there, so the count line can say they are on their way (`vorlagenPending`). */
  function vorlagenInViewAt(st: readonly DraftStation[]): boolean {
    // A Ministerium leaves the Regierungsvorlagen out by their kind (`kindsAdmit`), not the motions beside them.
    if (!bund.value || statusFilter.value === 'closed') return false
    if (!kindStands('vorlage')) return false
    /* Only under the views that can hold one (`withoutDraftRowsOf`): no
     * longer under „Gesetzesentwürfe" since 14.11.2026, a Vorlage without a
     * draft being no draft. Under „Mit Entwurf" an answer asked for
     * availability is never shown or announced. */
    if (!withoutDraftRowsOf(appliedView.value).vorlagen) return false
    /* „Setzt EU-Recht um": a Vorlage carries no EU fact in the list, so it
     * steps back — unless the Bund's map is missing and the list stands
     * unfiltered anyway (`euUnavailable`). */
    if (eu.value && !bundEuMissing.value) return false
    /* A Regierungsvorlage stands at „Regierungsvorlage" or, once the
     * Nationalrat is done with it, at „Parlament"; a motion at „Parlament"
     * from the start (`openVorlageStationOf`); each row is filed by its own
     * station below. */
    if (st.length && !st.some((s) => s === 'rv' || s === 'parlament')) return false
    /* They are the running period's: an earlier one chosen holds none. */
    return !pastSpan.value
  }
  const vorlagenInView = computed(() => vorlagenInViewAt(stations.value))
  function openVorlagenBeforeTopicAt(st: readonly DraftStation[]) {
    const list = secondRound.value
    if (!list || !vorlagenInViewAt(st)) return []
    if (selectedGp.value && selectedGp.value !== list.gp) return []
    // Each under the tab of its own station (16.11.2026), as a draft's row,
    // and under „Ohne Entwurf" only the rows that carry one of its two
    // notes (`none`, `committee`): `openVorlagenAtStations`, which `/bund`'s
    // previews of the Parliament tabs share.
    return openVorlagenAtStations(list.items, st, appliedView.value, ministry.value)
      .filter((v) => matchesQuery(openVorlageHaystack(v), qDebounced.value))
      .filter((v) => inSpan(vorlageRow(v)))
  }
  function openVorlagenAt(st: readonly DraftStation[]) {
    return underThema(openVorlagenBeforeTopicAt(st))
  }
  const openVorlagen = computed(() => openVorlagenAt(stations.value))

  /**
   * „Ohne Entwurf": the list shows ONLY the procedures no draft preceded.
   * For the Bund, those without a Ministerialentwurf: the period's enacted
   * laws from `/api/bundesgesetze` (station Bundesgesetzblatt) and the
   * open Vorlagen that say „ohne Begutachtung" or „Ausschussbegutachtung"
   * (station Regierungsvorlage). For the Länder, the laws that say „ohne
   * Begutachtung" — Salzburg's only (`OHNE_LANDS`); the other chosen Länder
   * are named above the rows (`ohneSilentNote`). Every draft — the
   * Ministerialentwürfe, the RIS records, the Länder's — steps back. A
   * procedural fact per row, never a ranking.
   *
   * Unavailable — with its reason, keeping its state, like „Stellungnahme
   * möglich" under „Bundesgesetzblatt" — without the Bund, and where the
   * period cannot carry the claim (`FederalLawsOfPeriod.gap`): then the
   * filter steps back and the list is what it is without it.
   */
  /**
   * The options of the select „Art" that cannot be offered here, each with its
   * reason (14.11.2026, `facetReasonsFor`). What the sources alone rule out
   * stands disabled on the first render, on the server too: „Andere Entwürfe"
   * without the Bund, the three Bund-and-Salzburg options of „Ohne Entwurf"
   * with neither, „Landesgesetze ohne zugeordneten Entwurf" without a Land.
   * The rest waits for the answers, asked under every option
   * (`withoutDraftRequests`) — the Bund's laws, else Salzburg's: a period that
   * cannot carry the claim, an answer not read or a failed fetch. Until an
   * answer is there the option stays enabled: unknown is not unavailable —
   * nor is an answer the page will ask again for (`lawsRetrying`, 15.11.2026).
   * Such an option stands disabled, its reason after its label
   * (`artOptionReasonsFor`); a link that asks for it keeps it chosen, the list
   * is not cut by that value (`appliedView`) and one line says why
   * (`facetNotes`) — never a silent fallback.
   */
  const facetAnswers = computed<FacetAnswers>(() => ({
    bundLaws: lawsData.value,
    bundLawsFailed: !!lawsError.value,
    bundLawsRetrying: lawsRetrying.value,
    sbgLaws: landLawsData.value?.sources.find((src) => src.land === 'sbg'),
    sbgLawsRetrying: landLawsRetrying.value,
    landLawsFailed: !!landLawsError.value,
    /* „als Initiativantrag": the Bund's period in view, and whether its rows
     * carry the chains that name the route — both in the server's render. */
    gp: span.value.gp || meData.value?.gp || '',
    chainsMissing: meData.value?.stationsAvailable === false,
    currentGp: availableGps.value[0] ?? '',
    routesUnfinished: Boolean(meData.value?.routesCheckedThrough),
  }))
  /* The view that filters (18.12.2026, `appliedViewOf`): each chosen value
   * whose reason stands steps back alone, the others keep filtering, and
   * one note per value says why (`facetNotes`). */
  const applied = computed(() => appliedViewOf(chosenView.value, (b) => facetReasonsFor(facetSources.value, facetAnswers.value, b), bund.value ? 'bund' : 'land'))
  const appliedView = computed<ArtView>(() => applied.value.view)

  /**
   * „Eingebracht von" (17.12.2026, Klubs only since 18.12.2026,
   * `shared/utils/draftList/movers.ts`): a property of the route „Initiativantrag" — it
   * narrows the Initiativanträge to one recorded set of Klubs and leaves the
   * rows of other ticked routes as they are (a committee's motion records no
   * Klub). Choosing a set ticks the route; unticking the route clears the set
   * (`coherentMovers`). It is drawn only where the Initiativanträge can be
   * rows of the view (`facetsStanding`). Beside a Ministerium or „Setzt
   * EU-Recht um" it applies as well, since 18.12.2026: the drafts whose
   * text came as an Antrag carry both (91/ME: BMF, and NEOS, ÖVP und SPÖ),
   * so the two narrow together like any two filters. Only on the Bund's list.
   */
  /* A set applies where it stands and the Initiativanträge are rows. */
  const appliedMovers = computed(() =>
    bund.value && eingebracht.value && moversApplyTo(appliedView.value) ? eingebracht.value : '')
  /**
   * „Gesetzestext seit der Einbringung" (18.12.2026, `shared/utils/draftList/afterMoving.ts`): a
   * fact of an Initiativantrag's row alone, so a value leaves the Anträge
   * whose fact answers it and no row of another kind — each kind's step
   * below returns none, so the count line, the tabs and the notes count
   * what stands (`afterMovingAdmitsRow`, the rule; `rowsAt` holds it once
   * more over the rows). Applied where it stands: the Bund's list, a view
   * that holds Antrag rows (`afterMovingApplyTo`).
   */
  const appliedAfterMoving = computed(() =>
    bund.value && nachher.value && !eu.value && afterMovingApplyTo(appliedView.value) ? nachher.value : '')
  /* The kinds of row the chosen values leave standing at all
   * (`rowKindsStanding`): each source of rows below asks it before its own
   * view rules, so a value that admits one kind needs no word in each. */
  const rowKinds = computed(() => rowKindsStanding(appliedAfterMoving.value))
  const kindStands = (kind: ListRowKind) => rowKinds.value.has(kind)
  /* The options: every set the period's Anträge record (all of them, before
   * any filter: the menu is the period's, as the topics'), as they arrive. */
  const periodAntraege = computed(() => antraegeData.value && (!selectedGp.value || selectedGp.value === antraegeData.value.gp) ? antraegeData.value.items : [])
  const moverOptions = computed(() => moverSelectFor({
    chosen: eingebracht.value,
    sets: [
      ...periodAntraege.value.map((a) => a.moverClubs ?? []),
      // The Anträge a draft's row stands for (18.12.2026): their Klubs are a set too.
      ...(meData.value?.items ?? []).map((d) => (antragRouteCitation(d) !== null ? d.chain?.motionClubs ?? [] : [])),
    ],
    // „Kein Klub genannt" while an Initiativantrag of the period names none
    // (19.12.2026); a committee's motion names none by its nature.
    unnamed: periodAntraege.value.some((a) => a.kind === 'initiativantrag' && moverAdmitsAntrag(MOVERS_NONE, a)),
  }))
  /* Which draft halves the applied view shows rows of (`draftRowsOf`): with a
   * route ticked the Ministerialentwürfe alone, those whose row names it
   * (`viewAdmitsMinisterialentwurf`). Under a topic the RIS half shows no
   * row (`topicChosen`): it is still asked for — its answer decides nothing
   * here, but the next view needs it. */
  const halvesShown = computed(() => {
    const shown = draftRowsOf(appliedView.value)
    return { me: shown.me && kindStands('me'), ris: shown.ris && kindStands('ris') && !topicChosen.value, laender: shown.laender && kindStands('land') }
  })
  /* The Ministerialentwürfe under every filter but the topic — what the
   * sentences under a topic count (`topicUntaggedNote`, `topicUnknownNote`) —
   * and under the topic too: the rows. Under a set of „Eingebracht von" a
   * draft whose row names its Antrag stands by that Antrag's Klubs. */
  const meBeforeTopic = computed(() => (kindStands('me') ? searched.value.me ?? [] : []).filter((d) => viewAdmitsMinisterialentwurf(appliedView.value, d, appliedMovers.value, ministry.value) && inSpan(meRow(d))))
  const meOfView = computed(() => underTopic(meBeforeTopic.value, !topicsMissing.value))
  const risOfView = computed(() => (halvesShown.value.ris ? (searched.value.ris ?? []).filter((item) => inSpan(risRow(item))) : []))
  /* One note per chosen value that could not apply (`appliedViewOf`). */
  const facetNotes = computed(() => applied.value.notes)
  /* „Andere" is offered while the view holds one (`facetControlsFor`):
   * known only where the RIS half came unnarrowed or narrowed to them. */
  const othersInView = computed(() => (searched.value.ris ?? []).some((c) => c.kind === 'unbestimmt'))

  /* „Ohne Entwurf" or „Ohne zugeordneten Entwurf" applies: every draft steps back. */
  const ohneApplied = computed(() => isWithoutDraft(appliedView.value.begutachtung))
  /* The chosen Länder whose sources cannot answer the question of „Ohne
   * Entwurf": their laws step back (`landLawRows`) as every draft does, so
   * the page names them instead of letting their rows vanish in silence. Not
   * under „Ohne zugeordneten Entwurf", which every Land answers as far as its
   * register reaches (`landLawsBeyondReach`). */
  const ohneSilentLaender = computed(() =>
    appliedView.value.begutachtung === 'ohne'
      ? applyingLaender.value.filter((land) => !OHNE_LANDS.includes(land))
      : [])
  const ohneSilentNote = computed(() => ohneSilentNoteDe(ohneSilentLaender.value))

  /* While „Ohne Entwurf" applies, no Ministerium (`coherentFilters`): one
   * chosen before, or carried by a link, is dropped — from the state, and so
   * from the URL. */
  watch([ohneApplied, ministry], ([applies]) => {
    ministry.value = coherentFilters({ ministry: ministry.value }, applies).ministry
  }, { immediate: true })
  /* A Ministerium is the value of „Ministerien" (18.12.2026): unticking the
   * kind where it stands drops it, from the state and the address. */
  watch([weg, standing, ministry], () => {
    if (ministry.value && standing.value.weg.includes('ministerien') && !weg.value.includes('ministerien')) ministry.value = ''
  }, { immediate: true })

  /* The chip's count: the rows it would show for the period in view, once
   * the laws are there. */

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
    if (!bund.value) return false
    // A Ministerium leaves out the laws of its kind only (`kindsAdmit`).
    if (statusFilter.value === 'open' || eu.value || thema.value.length) return false
    /* Nor where a law's row cannot stand (`rowKindsStanding`): one that
     * came as an Antrag stands as the Antrag's row, its law read from the
     * answer all the same (`antragJoin`). */
    if (!kindStands('law')) return false
    /* Only under the Arts that can hold one (`withoutDraftRowsOf`) — no
     * longer under „Gesetzesentwürfe" since 14.11.2026: a law is no draft. */
    if (!withoutDraftRowsOf(appliedView.value).bundLaws) return false
    return !st.length || st.includes('bgbl')
  }
  const lawsInView = computed(() => lawsInViewAt(stations.value))
  function lawRowsAt(st: readonly DraftStation[]) {
    const laws = lawsData.value
    if (!lawsInViewAt(st) || !laws?.available) return []
    if (selectedGp.value && selectedGp.value !== laws.gp) return []
    /* Unordered: the list sorts every row by the reader's order (`rows`).
     * A law its Antrag's row stands for is no row of its own (18.12.2026,
     * `joinAntragLaws`); while the Anträge are not there it stands as the
     * law, under the Antrag's key — but not under a set of „Eingebracht
     * von", which a law without its Antrag cannot be judged by. */
    const o = { represented: antragJoin.value.represented, anträgeStand: antragRowsStand.value, movers: appliedMovers.value, ministry: ministry.value }
    return [
      ...laws.withoutDraft.filter((l) => bundLawStandsIn(appliedView.value, l, 'withoutDraft', o)),
      ...laws.others.filter((l) => bundLawStandsIn(appliedView.value, l, 'others', o)),
    ]
      .filter((l) => matchesQuery(federalLawHaystack(l), qDebounced.value))
      .filter((l) => inSpan(lawRow(l)))
  }
  const lawRows = computed(() => lawRowsAt(stations.value))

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
    if (statusFilter.value === 'open' || !withoutDraftRowsOf(appliedView.value).landLaws) return false
    if (eu.value && !laenderEuMissing.value) return false
    return !st.length || st.includes('bgbl')
  }
  const landLawsInView = computed(() => landLawsInViewAt(stations.value))
  /* Every law of the applying Länder for the span in view, before the Art. */
  function landLawsOfViewAt(st: readonly DraftStation[]) {
    const data = landLawsData.value
    if (!landLawsInViewAt(st) || !data) return []
    /* The answer for the span in view only: a Land period's by its `landtag`,
     * a GP's by its code. */
    const asked = laenderSpan.value.landtag
    if (asked ? data.landtag !== asked : data.landtag || (selectedGp.value && selectedGp.value !== data.gp)) return []
    const applying = applyingLaenderAt(st)
    return data.items
      .filter((l) => applying.includes(l.land))
      .filter((l) => {
        const a = antragOfLandLaw(l)
        return matchesQuery(`${l.title} ${l.shortTitle ?? ''} ${l.nr}${a ? ` ${a.number} ${(a.clubs ?? []).join(' ')}` : ''}`, qDebounced.value)
      })
      .filter((l) => inSpan(lawRow(l)))
  }
  const landLawsOfView = computed(() => landLawsOfViewAt(stations.value))
  /* A law that came as a Landtag motion carries it (19.12.2026,
   * `joinLandAntraege`), and the facets read its route by it where RIS
   * names none (`landLawFacetsOf`). */
  const antragOfLandLaw = (l: Pick<LandLaw, 'land' | 'year' | 'number'>) => landAntragJoin.value.antragOfLaw.get(landAntragRowKey({ land: l.land, id: '' }, { law: l, draftId: null })) ?? null
  const landLawRowsAt = (st: readonly DraftStation[]) => landLawsOfViewAt(st).filter((l) => viewAdmitsLandLaw(appliedView.value, landLawFacetsOf(l, antragOfLandLaw(l))))
  const landLawRows = computed(() => landLawRowsAt(stations.value))
  /* Under „Landesgesetze ohne zugeordneten Entwurf": the laws left out because
   * their Land's register does not reach back far enough to rule a draft out —
   * the plain „Landesgesetz" of the count line. Counted per Land and said
   * (`registerReachNote`): a gap never reads as an empty result. */
  const landLawsBeyondReach = computed(() => {
    if (appliedView.value.begutachtung !== 'unzugeordnet') return {}
    const counts: Partial<Record<LandCode, number>> = {}
    for (const l of landLawsOfView.value) if (!viewAdmitsLandLaw(UNZUGEORDNET_VIEW, l)) counts[l.land] = (counts[l.land] ?? 0) + 1
    return counts
  })
  const beyondReachNote = computed(() => registerReachNote(landLawsBeyondReach.value))
  /* Under a kind of „Eingebracht von" (18.12.2026): the laws whose route RIS
   * does not name, counted per Land and said (`routeUnknownNoteDe`). */
  const routeUnknownNote = computed(() => (bund.value ? null : routeUnknownNoteDe(routeUnknownCounts(appliedView.value, landLawsOfView.value.map((l) => landLawFacetsOf(l, antragOfLandLaw(l)))))))
  /* Under „Ohne Entwurf": the laws whose „ohne Begutachtung" could not be read
   * (`ohneUnreadCounts`), said instead of dropped — not for a Land still „noch
   * geladen" (`landLawsPending`), whose wait already says the rows are short. */
  const ohneUnreadNote = computed(() => ohneUnreadNoteDe(ohneUnreadCounts(
    appliedView.value,
    landLawsOfView.value.filter((l) => !landLawsPending.value.includes(l.land)),
  )))
  /* A chosen Land whose drafts came but whose laws could not be read: said, as an unreadable Land is —
   * only while the view would show its laws, as `lawsUnreadable` (a kept answer outlives its fetch). */
  const unreadableLandLaws = computed(() =>
    landLawsInView.value && landLawsData.value
      ? landLawsData.value.sources.filter((src) => src.state === 'unavailable' && applyingLaender.value.includes(src.land) && !unreadableLaender.value.some((u) => u.land === src.land))
      : [])

  /**
   * The laws on their way (14.11.2026): asked for by the view, but the answer
   * not there yet — never on the server (`server: false`), so the SSR HTML is
   * this state — or a `pending` answer the page will ask again
   * (`lawsRetrying`). Until 14.11.2026 they counted as none, and under „Ohne
   * Entwurf" the line said „0 Entwürfe" over a list that was only loading. A
   * failed fetch is no pending: it ends the wait.
   */
  const lawsPending = computed(() =>
    lawsInView.value && !lawsError.value && (!lawsData.value || lawsRetrying.value))
  /**
   * The Bund's laws that did not come (14.11.2026): asked for by the view, but
   * the fetch failed or the answer says it could not read them — `unread`, or
   * `pending` once the retries ran out. In the default list they stood out
   * without a word; now said where an unreadable Land's laws are
   * (`unreadableLandLaws`). Under „Ohne Entwurf" the chip steps back with the
   * same reason (`facetReasonsFor`), and this sentence then stands in the list
   * it steps back to.
   */
  const lawsUnreadable = computed(() => {
    if (!lawsInView.value) return false
    if (lawsError.value) return true
    const laws = lawsData.value
    return laws?.available === false && (laws.gap === 'unread' || laws.gap === 'pending') && !lawsRetrying.value
  })

  /**
   * How far the source of the Bund's laws reaches (15.11.2026,
   * `lawsReachNoteDe`): a period wholly before the Bundesgesetzblatt in RIS
   * says so, a period that began before it says which laws its list lacks.
   * Only while the view would show the laws, and not twice: where a chosen
   * „Ohne Entwurf" stepped back, `facetNotes` already carries the
   * reason.
   */
  const lawsReachNote = computed(() => {
    const laws = lawsData.value
    if (!lawsInView.value || !laws) return null
    if (selectedGp.value && selectedGp.value !== laws.gp) return null
    if (chosenView.value.begutachtung === 'ohne' && appliedView.value.begutachtung !== 'ohne') return null
    return lawsReachNoteDe(laws)
  })

  /**
   * The open Regierungsvorlagen without a draft on their way (14.11.2026), as
   * the laws are (`lawsPending`): never on the server (`server: false`), so
   * the SSR HTML is this state. Until then the count line could stand without
   * them for a moment, and under „Ohne Entwurf" print a total they were
   * missing from. A failed fetch ends the wait and is said as failed.
   */
  const vorlagenPending = computed(() => vorlagenInView.value && !secondRoundError.value && !secondRound.value)
  const vorlagenFailed = computed(() => vorlagenInView.value && !!secondRoundError.value)
  /* What the count line is given for them (`draftCountLineDe`). */
  const vorlagenForCount = computed(() =>
    vorlagenPending.value ? 'pending' as const : vorlagenFailed.value ? 'failed' as const : openVorlagen.value)
  /* The Vorlagen whose record did not answer (05.12.2026), wherever the view
   * shows Vorlagen: said in the count line, since they may be missing from it. */
  const vorlagenUnread = computed(() => {
    const list = secondRound.value
    if (!list || !vorlagenInView.value) return 0
    if (selectedGp.value && selectedGp.value !== list.gp) return 0
    return list.unread
  })

  /* The Länder whose laws are on their way: those the view counts them for —
   * under the chip only the Länder that can answer it (`OHNE_LANDS`). Once the
   * answer is there, under the group „Ohne Entwurf" also a Land whose
   * statements are still being read and asked again (`landLawsRetrying`,
   * 15.11.2026): its options pick laws by „ohne Begutachtung", which a row
   * without its statement cannot say yet — until then the list showed the
   * laws decided so far as if they were all. Under „Alle Arten" every law is
   * a row either way, so nothing waits there. */
  const landLawsPending = computed<LandCode[]>(() => {
    if (!landLawsInView.value || landLawsError.value) return []
    const data = landLawsData.value
    if (data) {
      if (!ohneApplied.value || !landLawsRetrying.value) return []
      return data.sources.filter((s) => s.statements === 'pending' && applyingLaender.value.includes(s.land)).map((s) => s.land)
    }
    return appliedView.value.begutachtung === 'ohne'
      ? applyingLaender.value.filter((land) => OHNE_LANDS.includes(land))
      : applyingLaender.value
  })
  /* Rows still to come, from any half or the laws: the list body then shows
   * its loading state rather than „Keine Entwürfe gefunden", and the search
   * field names no count. */
  const listPending = computed(() => latePending.value.length > 0)

  /* Every part that joins the list late, by name, while it is on its way: the
   * halves (`pendingHalves`), the Bund's laws, the Länder's laws and the open
   * Vorlagen — what `listPending` waits for and the scroll anchor below holds
   * the reader's place against. */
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
  const antragRowsKind = computed<Record<AntragKind, 'all' | 'ohne' | null>>(() => {
    const v = appliedView.value
    const of = (kind: AntragKind) => (antragRowsOf(v, kind) ? 'all' as const : antragOhneRowsOf(v, kind) ? 'ohne' as const : null)
    return { initiativantrag: of('initiativantrag'), ausschussantrag: of('ausschussantrag') }
  })
  /* The kinds the view holds: the count line's words while they load or fail, and the notes' kinds. */
  const antraegeKinds = computed(() => ANTRAG_KINDS.filter((kind) => antragRowsKind.value[kind] !== null))
  /* Not under a Ministerium alone: it implies „Ministerien", and the Anträge stand only where „Klubs" or „Ausschüsse" is ticked too (`antragRowsOf`). */
  const antraegeInView = computed(() => antraegeWanted.value && antraegeKinds.value.length > 0 && !eu.value && kindStands('antrag'))
  /* The second round's items, where they are the period's: the committee's motions there are its rows (`antraegeAtStations`). */
  const secondRoundOfPeriod = (gp: string) => (secondRound.value?.gp === gp ? secondRound.value.items : [])
  /* The Anträge of the period, as an answer for the view's period: what the join reads. */
  const antraegeOfPeriod = computed(() => {
    const data = antraegeData.value
    if (!data || antraegeError.value || (selectedGp.value && selectedGp.value !== data.gp)) return null
    return data
  })
  /* The day the Anträge' „Gesetzestext seit der Einbringung" lines were counted, where
   * the list shows Antrag rows that carry one: the list's credit line then
   * names the count as ours and dates it (18.12.2026, `SectionCredits`) —
   * the newest count, a live one's day where a row's came live (22.12.2026). */
  const afterMovingAsOf = computed(() => {
    const data = antraegeInView.value ? antraegeOfPeriod.value : null
    return data ? afterMovingAsOfDay(data.afterMovingMeasured, data.items) : null
  })
  /* The drafts whose rows name an Antrag (`antraegeAtStations`): the
   * period's, before any search, topic or set of „Eingebracht von"
   * (18.12.2026). Such an Antrag is its draft's row in every view, under
   * its Klubs too (`viewAdmitsMinisterialentwurf`); taken from the drafts
   * in view, it stood as a row of its own wherever a search or a set had
   * removed its draft (416/A under „416/A"). */
  const meNamingAntraege = computed(() => meData.value?.items ?? [])
  /* One row per Antrag (18.12.2026, `joinAntragLaws`): the Anträge that can
   * be rows, and the laws of the period's answer, whatever the view. */
  const antragJoin = computed(() => {
    const laws = lawsData.value
    const lawsOfPeriod = laws?.available && (!selectedGp.value || selectedGp.value === laws.gp) ? [...laws.withoutDraft, ...laws.others] : null
    const antraege = antraegeOfPeriod.value ? antraegeAtStations(antraegeOfPeriod.value.items, [], 'all', meNamingAntraege.value) : null
    return joinAntragLaws(antraege, lawsOfPeriod)
  })
  /* Whether the drafts prove of an Antrag that none stands behind it
   * (18.12.2026, `antragDraftsKnownOf`): what „Ohne Entwurf" needs for an
   * Antrag that is no law. */
  const antragDraftsKnown = computed(() => antragDraftsKnownOf({
    gp: facetAnswers.value.gp ?? '',
    drafts: halfStates.value.me === 'ready' ? 'ready' : 'other',
    chainsMissing: !!facetAnswers.value.chainsMissing,
    routesUnfinished: !!facetAnswers.value.routesUnfinished,
  }))
  /* The Antrag rows stand for their laws: their answer is there and the view holds them. */
  const antragRowsStand = computed(() => antraegeInView.value && antraegeOfPeriod.value !== null)
  const lawOfAntrag = (a: AntragRow) => antragJoin.value.lawOf.get(antragRowKey(a)) ?? null
  /* For a given station set and the Ministerialentwürfe standing beside them
   * there (`me`), whose rows may already name an Antrag (16.11.2026, `rowsAt`).
   * `me` is the set BEFORE the topic cuts it (15.12.2026): an Antrag a draft
   * names stays out under every topic, as it is out of the list without one,
   * whatever topic that draft carries — so `/bund`'s chip, which leaves it
   * out the same way (`stellungTopicsOf`), counts the rows its link opens. */
  function antragItemsUnmovedAt(st: readonly DraftStation[], me: readonly DraftSummary[]) {
    const data = antraegeOfPeriod.value
    if (!antraegeInView.value || !data) return []
    return antraegeAtStations(data.items, st, statusFilter.value, me, secondRoundOfPeriod(data.gp))
      .filter((a) => antragStandsIn(appliedView.value, a, lawOfAntrag(a), antragDraftsKnown.value))
      .filter((a) => {
        const law = lawOfAntrag(a)
        return matchesQuery(antragHaystack(a), qDebounced.value) || (!!law && matchesQuery(federalLawHaystack(law), qDebounced.value))
      })
      .filter((a) => inSpan(antragRow(a, lawOfAntrag(a))))
  }
  function antragItemsBeforeTopicAt(st: readonly DraftStation[], me: readonly DraftSummary[]) {
    return antragItemsUnmovedAt(st, me)
      .filter((a) => moverAdmitsAntrag(appliedMovers.value, a))
      .filter((a) => antragAfterMovingAdmits(appliedAfterMoving.value, a))
  }
  function antragItemsAt(st: readonly DraftStation[], me: readonly DraftSummary[]) {
    return underThema(antragItemsBeforeTopicAt(st, me))
  }
  const antragItems = computed(() => antragItemsAt(stations.value, meNamingAntraege.value))
  /* Rows wait for the Anträge, which are rows of their own under „Ohne
   * Entwurf" too since 18.12.2026; their laws stand meanwhile. */
  const antraegePending = computed(() => antraegeInView.value && !antraegeError.value && !antraegeData.value)
  /* An Antrag that became a classified law counts under that law's term
   * (18.12.2026), so the count line's law terms keep their numbers and keep
   * agreeing with `/zahlen`; the rest under „Initiativanträge". */
  const antragLawsForCount = computed(() => antragItems.value.map(lawOfAntrag).filter((l): l is FederalLaw => l !== null))
  /* What the count line is given for them (`draftCountLineDe`). */
  const antraegeForCount = computed(() =>
    !antraegeInView.value
      ? undefined
      : antraegeError.value ? 'failed' as const : antraegePending.value ? 'pending' as const : antragItems.value.filter((a) => a.kind === 'initiativantrag' && !lawOfAntrag(a)).length)
  /* The committee's motions apart (22.12.2026): a term of their own, beside the open ones'. */
  const ausschussantraegeForCount = computed(() =>
    typeof antraegeForCount.value === 'number' ? antragItems.value.filter((a) => a.kind === 'ausschussantrag' && !lawOfAntrag(a)).length : undefined)
  /* Where they did not come whole: one sentence per gap (`antragGapNotes`).
   * And where the Klub select stands („Klubs" ticked under „Eingebracht
   * von"), the Anträge whose Klubs were not read (`antragMoversGapDe`): only
   * there, and
   * counted over the rows the view holds under every other filter — those
   * a value of the select would leave out. The Ministerialentwürfe whose
   * text came as an Initiativantrag count with them (18.12.2026): they
   * stand under a set by their Antrag's Klubs, and not where those are not
   * known (`viewAdmitsMinisterialentwurf`). */
  const meMoversUnread = computed(() => underTopic((kindStands('me') ? searched.value.me ?? [] : [])
    .filter((d) => antragRouteCitation(d) !== null && !d.chain?.motionClubs?.length)
    .filter((d) => viewAdmitsMinisterialentwurf(appliedView.value, d) && inSpan(meRow(d))), !topicsMissing.value)
    .map(() => ({ kind: 'initiativantrag' as const, moverClubs: null })))
  const antragNotes = computed(() => {
    const anträge = antraegeInView.value ? underThema(antragItemsUnmovedAt(stations.value, meNamingAntraege.value)) : []
    const unread = bund.value && standing.value.movers && appliedView.value.weg.includes('klubs') ? antragMoversGapDe([...anträge, ...meMoversUnread.value]) : null
    /* Under „Ohne Entwurf", where the Anträge that are no law cannot be
     * proven without a draft (18.12.2026). */
    const ohne = antraegeInView.value && ANTRAG_KINDS.some((kind) => antragRowsKind.value[kind] === 'ohne')
      ? antragOhneGapDe(antragDraftsKnown.value, { gp: facetAnswers.value.gp ?? '', draftsFailed: halfStates.value.me === 'failed' || !!facetAnswers.value.chainsMissing, routesUnfinished: !!facetAnswers.value.routesUnfinished })
      : null
    /* Under a value of „Gesetzestext seit der Einbringung", the decided Anträge the
     * file holds no comparison for (`afterMovingGapNotes`): they stand under
     * no value, and are said rather than dropped in silence. Counted among
     * the Anträge the view holds under every other control, so the note
     * never names rows the tab, search or Klub would not show anyway. */
    const period = antraegeOfPeriod.value
    const afterMoving = antraegeInView.value && appliedAfterMoving.value && period
      ? afterMovingGapNotes({ gp: period.gp, afterMovingMeasured: period.afterMovingMeasured, items: anträge.filter((a) => moverAdmitsAntrag(appliedMovers.value, a)) })
      : []
    /* Of the kinds the view holds, over the rows it can hold (`antragGapNotes`). */
    const data = antraegeData.value
    const gaps = antraegeInView.value && data
      ? antragGapNotes({ ...data, items: antraegeAtStations(data.items, [], 'all', meNamingAntraege.value, secondRoundOfPeriod(data.gp)) }, antraegeKinds.value)
      : []
    return [...gaps, ...(ohne ? [ohne] : []), ...(unread ? [unread] : []), ...afterMoving]
  })

  /* The treaties (in the default list and under „Staatsverträge"), under the other controls as far as
   * they reach: none under „Stellungnahme möglich" — Parliament takes none on
   * a treaty —, the station tabs by where each stands (`treatyStationOf`), a
   * Ressort or „Setzt EU-Recht um" leaves them out. */
  const treatiesInView = computed(() => treatiesWanted.value && treatyRowsOf(appliedView.value) && !ministry.value && !eu.value && !thema.value.length && kindStands('treaty'))
  function treatyItemsAt(st: readonly DraftStation[]) {
    const data = treatiesData.value
    if (!treatiesInView.value || !data) return []
    if (selectedGp.value && selectedGp.value !== data.gp) return []
    if (statusFilter.value === 'open') return []
    return data.items
      .filter((t) => !st.length || st.includes(treatyStationOf(t.state)))
      .filter((t) => matchesQuery(treatyHaystack(t), qDebounced.value))
      .filter((t) => inSpan(treatyRow(t)))
  }
  const treatyItems = computed(() => treatyItemsAt(stations.value))
  const treatiesPending = computed(() => treatiesInView.value && !treatiesError.value && !treatiesData.value)
  const treatiesForCount = computed(() =>
    !treatiesInView.value ? undefined : treatiesError.value ? 'failed' as const : treatiesPending.value ? 'pending' as const : treatyItems.value.length)
  const treatyNotes = computed(() => (treatiesInView.value ? treatyGapNotes(treatiesData.value) : []))
  /* The Bund's items without a draft between their open window and their law
   * (16.11.2026, `withoutDraftGapDe`): no source of the list holds them, so
   * the tabs they would stand under say so instead of showing nothing. Only
   * where their kinds can stand (`rowKindsStanding`): a Vorlage's or a law's.
   * The sentence names both; today they stand or fall together. */
  const withoutDraftGap = computed(() => {
    if (!kindStands('vorlage') && !kindStands('law')) return null
    return withoutDraftGapDe({
      bund: bund.value,
      status: statusFilter.value,
      stations: stations.value,
      view: appliedView.value,
      ministry: ministry.value,
      eu: Boolean(eu.value),
    })
  })

  /**
   * The Landtag motions (19.12.2026, `docs/decisions/lists.md`, „A
   * Landtag's Initiativantrag is a row of the Länder lists"). One row per
   * item: a motion that became a law is its law's row (`landLawRowsAt`
   * carries it), one whose law is a draft's is that draft's row; the rest
   * are rows of their own where the view admits them (`landAntragStandsIn`).
   */
  /* The answer for the span in view only, as the laws' (`landLawsOfViewAt`). */
  const landAntraegeOfSpan = computed(() => {
    const data = landAntraegeData.value
    if (!landAntraegeOn.value || !data || landAntraegeError.value) return null
    const asked = laenderSpan.value.landtag
    if (asked ? data.landtag !== asked : data.landtag || (selectedGp.value && selectedGp.value !== data.gp)) return null
    return data
  })
  /* The laws of the span, whatever the view: a motion whose law is among
   * them is that law's row in every view, so it never stands beside it. */
  const landLawsOfSpan = computed(() => {
    const data = landLawsData.value
    if (!data) return null
    const asked = laenderSpan.value.landtag
    if (asked ? data.landtag !== asked : data.landtag || (selectedGp.value && selectedGp.value !== data.gp)) return null
    return data.items
  })
  const landAntragJoin = computed(() => {
    const data = landAntraegeOfSpan.value
    const motions = data ? data.sources.filter((s) => chosenLaender.value.includes(s.land)).flatMap((s) => s.items) : []
    return joinLandAntraege(motions, data?.joins ?? {}, landLawsOfSpan.value)
  })
  const landAntragStatusOk = (st: readonly DraftStation[]) => ({ status: statusFilter.value, stations: st, eu: Boolean(eu.value) })
  function landAntragItemsAt(st: readonly DraftStation[]) {
    const data = landAntraegeOfSpan.value
    if (!data || !kindStands('landAntrag')) return []
    return landAntragJoin.value.own
      .filter((a) => landAntragStandsIn(appliedView.value, a, landAntragStatusOk(st)))
      .filter((a) => matchesQuery(landAntragHaystack(a, data.joins[a.land]?.[a.id]), qDebounced.value))
      .filter((a) => inSpan(landAntragRow(a, data.joins[a.land]?.[a.id])))
  }
  const landAntragItems = computed(() => landAntragItemsAt(stations.value))
  /* Whether motion rows can stand in the view: their count's term and their gap sentences stand only there. */
  const landAntraegeInView = computed(() => landAntraegeOn.value && kindStands('landAntrag') && appliedView.value.begutachtung === '' && landAntraegeShownIn(appliedView.value, landAntragStatusOk(stations.value)))
  const landAntraegePending = computed(() => landAntraegeInView.value && !landAntraegeError.value && !landAntraegeOfSpan.value)
  /* The chosen Länder whose register answered `pending` and is asked again
   * (`landAntraegeRetries`): on their way beside the motions already read,
   * under the stripe and in the hidden line; after the last try a failure
   * (`landAntragNotes`). */
  const landAntraegeRetrying = computed<LandCode[]>(() => {
    const data = landAntraegeOfSpan.value
    if (!data || !landAntraegeInView.value || landAntraegeRetries.value >= LAWS_RETRIES) return []
    return chosenLaender.value.filter((land) => data.sources.some((s) => s.land === land && s.state === 'pending'))
  })
  const landAntraegeForCount = computed(() =>
    !landAntraegeInView.value
      ? undefined
      : landAntraegeError.value ? 'failed' as const : landAntraegePending.value ? { pending: chosenLaender.value } : landAntragItems.value.length)
  /* What the list says of them (`landAntraegeGapNotesDe`): each chosen
   * Land whose motions are not read, not followed or did not answer, once;
   * under „Ohne Entwurf" and „Ohne zugeordneten Entwurf" why the motions
   * that are no law stand under neither (`landAntragOhneGapDe`). */
  const landAntragNotes = computed(() => {
    const data = landAntraegeOfSpan.value
    if (!data) return []
    const states: Partial<Record<LandCode, LandAntraegeState>> = {}
    // Still `pending` after the last retry: said as a failure from then on, never on its way for good (`landAntraegeRetrying`).
    const retrying = landAntraegeRetries.value < LAWS_RETRIES
    for (const s of data.sources) if (chosenLaender.value.includes(s.land)) states[s.land] = s.state === 'pending' && !retrying ? 'unavailable' : s.state
    const read = chosenLaender.value.filter((l) => states[l] === 'ok')
    const ohne = landAntragOhneGapDe(appliedView.value, read)
    if (ohne) return [ohne]
    return landAntraegeInView.value ? landAntraegeGapNotesDe(states, data.reasons) : []
  })

  const latePending = computed<string[]>(() => [
    /* Under „als Initiativantrag" the RIS and Länder halves bring no row
     * (`halvesShown`): not waited for. Where the Anträge stand and the
     * drafts do not (`rowKindsStanding`), the drafts are, though none is a
     * row: they name the Anträge that are their rows (`meNamingAntraege`),
     * which must not stand meanwhile. */
    ...pendingHalves.value.filter((half) => ohneApplied.value || halvesShown.value[half] || (half === 'me' && kindStands('antrag') && !kindStands('me'))),
    ...(lawsPending.value ? ['laws'] : []),
    ...(landLawsPending.value.length ? ['landLaws'] : []),
    ...(vorlagenPending.value ? ['vorlagen'] : []),
    ...(antraegePending.value ? ['antraege'] : []),
    ...(treatiesPending.value ? ['treaties'] : []),
    ...(landAntraegePending.value || landAntraegeRetrying.value.length ? ['landAntraege'] : []),
  ])

  /* A half that this `art` excludes was never fetched, and `meData`/`risData`
   * are null for it; „als Initiativantrag" cuts the halves it asks for
   * (`meOfView`, `risOfView`; `landItems` by `viewAdmitsDraft`). */
  /* The rows under a given station set (16.11.2026): every row kind through
   * its own station step above, with the Bund's two halves as the server
   * answered for that set (`me`, `ris`; their station filters upstream).
   * Unordered: the caller sorts. */
  function rowsAt(st: readonly DraftStation[], me: readonly DraftSummary[], ris: readonly RisConsultation[]): DraftListRow[] {
    const laws = lawRowsAt(st)
    const antraege = [
      ...antragItemsAt(st, meNamingAntraege.value).map((a) => antragRow(a, lawOfAntrag(a))),
      ...landLawRowsAt(st).map((l) => lawRow(l, antragOfLandLaw(l))),
      ...landAntragItemsAt(st).map((a) => landAntragRow(a, landAntraegeOfSpan.value?.joins[a.land]?.[a.id])),
    ]
    const all = ohneApplied.value
      ? [...draftRows([], [], openVorlagenAt(st), [], laws), ...antraege]
      : [...draftRows(me, ris, openVorlagenAt(st), landItemsAt(st), laws), ...antraege, ...treatyItemsAt(st).map(treatyRow)]
    return all.filter((row) => afterMovingAdmitsRow(appliedAfterMoving.value, row))
  }
  const rows = computed<DraftListRow[]>(() =>
    rowsAt(stations.value, meOfView.value, risOfView.value)
      .sort((a, b) => rowComparators[sort.value](a, b, reversed.value)),
  )

  /**
   * The ordered rows, put through one anatomy.
   *
   * The split is deliberate and it is the lesson of the six components this
   * replaced: `rows` decides WHAT stands in which order — with three row kinds
   * that keep their own types — and the adapter decides HOW each kind
   * falls onto the four zones. Both used to live in two components per kind,
   * which is why the same number could stand in six places in one list.
   */
  // Under „Meiste Stellungnahmen" each group headed where it starts
  // (19.12.2026, `withStatementGroups`): the order explains itself.
  const entries = computed(() => {
    const views = rows.value.map(viewOfRow)
    return sort.value === 'stellungnahmen' ? withStatementGroups(rows.value, views) : views
  })

  /* Both are 0 for a half that was not fetched, so the sum is what stands in
   * the list — the search placeholder may name it (never the count line,
   * `draftCountLineDe`). Counted after the search (12.11.2026): the endpoints'
   * `total` no longer knows the term. */
  const meTotal = computed(() => meOfView.value.length)
  const risTotal = computed(() => risOfView.value.length)
  /* The rows by what they are (`rowNounDe`, 18.12.2026): the search field
   * and the phone's count line say one number and one word. */
  const visibleKinds = computed<RowKinds>(() => ({
    drafts: ohneApplied.value ? 0 : meTotal.value + risTotal.value + landItems.value.length,
    motions: openVorlagen.value.filter((v) => v.kind !== 'regierungsvorlage').length + antragItems.value.length + landAntragItems.value.length,
    vorlagen: openVorlagen.value.filter((v) => v.kind === 'regierungsvorlage').length,
    treaties: ohneApplied.value ? 0 : treatyItems.value.length,
    laws: lawRows.value.length + landLawRows.value.length,
  }))
  const visibleTotal = computed(() => rowTotal(visibleKinds.value))

  /**
   * Only stations selected that a record WITHOUT a Gegenstand at Parliament
   * cannot reach — and since 19.09.2026 there are only two of them.
   *
   * „Everything but Begutachtung" was the rule while the Verordnung half
   * appeared nowhere after the Frist. But it is kundgemacht, in part II of the
   * Bundesgesetzblatt, and „Bundesgesetzblatt"
   * now carries 159 rows of the running period. The note „Diese Auswahl passt
   * nicht zu Verordnungsentwürfen" stood above exactly those rows for one
   * version.
   *
   * `rv` and `parlament` stay unreachable, and that is not a gap in the data
   * but the procedure.
   */
  const laterStationsOnly = computed(
    () =>
      stations.value.length > 0 &&
      !stations.value.includes('begutachtung') &&
      !stations.value.includes('bgbl'),
  )
  /* Stations and „Verordnungsentwürfe" exclude one another: the one half has no
   * Gegenstand at Parliament, the other half is the question about it. Instead
   * of „Keine Entwürfe gefunden" — which sounds like too narrow a search term —
   * the page says in that case that the combination itself is empty, and offers
   * the way out. */
  const stationConflict = computed(() => laterStationsOnly.value && appliedView.value.norm === 'verordnung')

  /* Two reasons why the rows carry no station, and they say fundamentally
   * different things: the map was not reachable just now (temporary, our
   * fault) — or the period does not link its drafts to Vorlagen at all
   * (permanent, the archive's). Only the second case needs the
   * explanation without an active station filter too, because a whole column
   * would otherwise vanish wordlessly. */
  const chainUnlinkedPeriod = computed(() => meData.value?.chainCoverage === 'unlinked')

  /* Zeilen der Vorperiode, deren Frist noch läuft — beide Hälften
   * melden das für sich, und gemeldet wird nur, was das Filtern überlebt hat.
   *
   * Die Liste MUSS das sagen. Sie trägt einen sichtbaren Periodenwähler, der
   * in diesen Wochen die laufende Periode zeigt, während ein paar Zeilen aus
   * der davor stammen. Die Endpunkte lesen nur mit, wenn der
   * Aufruf gar keine Periode genannt hat — sobald jemand oben eine auswählt,
   * ist die Antwort wieder periodenrein und dieser Satz verschwindet von
   * selbst. */
  /* Nach der Suche festgestellt (12.11.2026, `searchBundHalves`): die
   * Endpunkte kennen den Suchbegriff nicht mehr. */
  const carriedOverFrom = computed(() => {
    if (ohneApplied.value) return null
    /* Under a topic or a route only the rows they left stand; a row of the
     * period before is always a Ministerialentwurf (Vorlagen and Anträge are
     * the running period's): said only where one survived them. */
    if (topicChosen.value || appliedView.value.weg.length || !kindStands('me')) return meOfView.value.find((d) => d.gp !== meData.value?.gp)?.gp ?? null
    return searched.value.carriedOverFrom
  })

  /* The station map costs hundreds of fetches on a cold build and can fail
   * (`server/utils/parliament/stationMap.ts`). The page then says that nothing
   * was filtered — a list standing unfiltered under an active filter is the
   * one variant nobody notices. */
  const stationsMissing = computed(
    () => meData.value?.stationsAvailable === false && !chainUnlinkedPeriod.value,
  )

  /* A THIRD case since 24.09.2026, and the only one where the missing map does
   * not cost a column but cuts the SET wrong: „Nicht möglich" excludes a draft
   * whose Regierungsvorlage parliament still takes Stellungnahmen on, and that
   * is known from the station map alone. Without it those rows fall in here
   * and say „Begutachtung abgeschlossen" over an open window — 13 of the
   * running period's 132 expired drafts on 24.09.2026. Rare (the deploy waits
   * for the prewarm since the same day, `deploy/deploy.sh`) and therefore
   * worth one sentence rather than a second data path. */
  const stationsUnavailable = computed(
    () => !ohneApplied.value && kindStands('me') && stationsMissing.value && (stations.value.length > 0 || statusFilter.value === 'closed'),
  )

  /**
   * WHAT A TOPIC CANNOT HOLD (03.12.2026), one sentence per gap above the
   * rows, never two gaps in one and never an empty list in silence:
   *
   *  - the drafts in view Parliament has not tagged yet — counted under the
   *    same other filters, with the way to them („Noch ohne Thema"); not
   *    under „ohne" itself, whose rows they are;
   *  - the rows of other kinds the view would hold, which stand under no
   *    topic — by what the view asks for, so the sentence does not come and
   *    go with a late half (`topicScopeApplies`);
   *  - the map that carries the topics, not at hand: the
   *    Ministerialentwürfe stand unfiltered;
   *  - drafts whose topics could not be read although the map was there:
   *    they match no topic and are counted, not dropped.
   */
  /* Not where „ohne" is among the chosen: they stand in the list then. The
   * link opens „Noch ohne Thema" alone. */
  /* Every kind that carries a topic, before the topic cuts it: the
   * Ministerialentwürfe (only with their map), the open Vorlagen and the
   * Initiativanträge (15.12.2026). */
  const taggedKindsBeforeTopic = computed<{ topics?: readonly string[] }[]>(() => [
    ...(topicsMissing.value ? [] : meBeforeTopic.value),
    ...openVorlagenBeforeTopicAt(stations.value),
    ...antragItemsBeforeTopicAt(stations.value, meNamingAntraege.value),
  ])
  const topicUntaggedCount = computed(() =>
    topicChosen.value && !thema.value.includes(TOPIC_NONE) ? taggedKindsBeforeTopic.value.filter((d) => d.topics?.length === 0).length : 0)
  const topicUntaggedNote = computed(() => {
    const text = topicUntaggedDe(topicUntaggedCount.value)
    return text ? { text, to: { query: urlQueryWith({ thema: [TOPIC_NONE] }) } } : null
  })
  const topicScopeNote = computed(() => {
    const withoutDraft = withoutDraftRowsOf(appliedView.value)
    return topicScopeApplies({
      topic: topicChosen.value,
      ris: wantsRis.value && draftRowsOf(appliedView.value).ris,
      laender: chosenLaender.value.some((land) => landUnavailableFor(land) === TOPIC_DE.laenderReason),
      treaties: treatyRowsOf(appliedView.value),
      withoutDraft: withoutDraft.bundLaws,
    })
      ? TOPIC_SCOPE_DE
      : null
  })
  /* Only where a Ministerialentwurf can stand in the view. */
  const topicsUnavailable = computed(() => topicChosen.value && topicsMissing.value && halvesShown.value.me)
  /**
   * The menu „Themen" (15.12.2026): the period's topics of the
   * Ministerialentwürfe (`topicOptions`, from `/api/drafts`) and those of
   * the period's other rows that carry one, as their answers arrive: the
   * open Vorlagen without a draft (the only Vorlagen that stand as rows,
   * `openVorlagenAtStations` under „Alle Arten") and the Initiativanträge.
   * Of the period chosen only: an earlier one holds neither (`topicMenuOf`).
   */
  const topicMenu = computed(() => {
    const ofPeriod = <T>(d: { gp: string; items: T[] } | null | undefined) => (d && (!selectedGp.value || selectedGp.value === d.gp) ? d.items : [])
    const list = secondRound.value
    return topicMenuOf(topicOptions.value, topicsUntagged.value, [
      ...(list ? ofPeriod({ gp: list.gp, items: openVorlagenAtStations(list.items, [], ALL_ARTS) }) : []),
      ...ofPeriod(antraegeData.value),
    ])
  })
  const topicUnknownNote = computed(() =>
    topicChosen.value ? topicUnknownDe(taggedKindsBeforeTopic.value.filter((d) => d.topics === undefined).length) : null)

  /* Rows per kind — each set is the filtered one as it stands in the list. */
  function countByKind(items: readonly { kind: RisConsultationKind }[]) {
    const counts: Partial<Record<RisConsultationKind, number>> = {}
    for (const item of items) counts[item.kind] = (counts[item.kind] ?? 0) + 1
    return counts
  }

  /* The rows by kind, summed over the sources (`draftCountLineDe`). A half
   * still on its way is said as such (12.11.2026), never counted: a number
   * that grows a moment later was false in the moment it stood. */
  /* The Länder whose laws the view counts: under „Ohne zugeordneten
   * Entwurf" every applying Land, under „Ohne Entwurf" Salzburg. */
  const unzugeordnet = computed(() => appliedView.value.begutachtung === 'unzugeordnet')
  const landLawsCounted = computed(() => (unzugeordnet.value ? landsApply.value : ohneLandsApply.value))
  /* Each kind in its own term, never added up — the Anträge and the
   * committees' motions under „Eingebracht von" too (18.12.2026; a count
   * line of their own until then). */
  const rowsCountInput = computed<DraftCountInput>(() =>
    ohneApplied.value
      ? ({
          me: null,
          vorlagen: vorlagenForCount.value,
          vorlagenUnread: vorlagenUnread.value,
          /* The Anträge that are no law, rows under „Ohne Entwurf" since 18.12.2026. */
          antraege: antraegeForCount.value,
          ausschussantraege: ausschussantraegeForCount.value,
          antraegeKinds: antraegeKinds.value,
          ris: null,
          laterStationsOnly: false,
          view: appliedView.value,
          laws: !bund.value || unzugeordnet.value ? undefined : lawsPending.value ? 'pending' : [...lawRows.value, ...antragLawsForCount.value],
          landLaws: !landLawsCounted.value ? undefined : landLawsPending.value.length ? { pending: landLawsPending.value } : landLawRows.value,
        })
      : ({
          me: wantsMe.value && halvesShown.value.me ? meTotal.value : null,
          vorlagen: vorlagenForCount.value,
          vorlagenUnread: vorlagenUnread.value,
          ris: !wantsRis.value || !halvesShown.value.ris
            ? null
            : risError.value ? 'failed' : pendingHalves.value.includes('ris') ? 'pending' : countByKind(risOfView.value),
          laterStationsOnly: laterStationsOnly.value,
          view: appliedView.value,
          laender: !landsApply.value || !halvesShown.value.laender
            ? null
            : pendingHalves.value.includes('laender') ? { pending: applyingLaender.value } : countByKind(landItems.value),
          /* The laws as the Länder half: on their way never counted
           * (14.11.2026); an answer without rows (`available: false`)
           * stays out of the line, the chip names its reason. */
          /* The laws its Anträge' rows stand for are counted as laws, in the
           * view where the laws themselves are not (under a topic): a term
           * never grows by narrowing. */
          laws: lawsPending.value
            ? 'pending'
            : lawsInView.value && lawsData.value?.available
              ? [...lawRows.value, ...antragLawsForCount.value]
              : antragLawsForCount.value.length ? antragLawsForCount.value : undefined,
          landLaws: landLawsPending.value.length ? { pending: landLawsPending.value } : landLawsInView.value && landLawsData.value ? landLawRows.value : undefined,
          antraege: antraegeForCount.value,
          ausschussantraege: ausschussantraegeForCount.value,
          antraegeKinds: antraegeKinds.value,
          landAntraege: landAntraegeForCount.value,
          landAntraegeRetrying: landAntraegeRetrying.value,
          treaties: treatiesForCount.value,
        }),
  )
  /* What is on its way is no term of the line (20.12.2026, maintainer): the
   * stripe runs over the rows (`listPending`), and `countPending` says it
   * to a screen reader. With nothing at all to say, the Länder's failure. */
  const countLine = computed(() => draftCountLineDe(rowsCountInput.value))
  const rowsCountLabel = computed(() => countLine.value.shown || (!countLine.value.pending && !ohneApplied.value ? landUnavailable.value ?? '' : ''))
  /* No „0 Entwürfe" for sources nobody could ask (`nothingReadable`): the list's failed state says it. */
  const countLabel = computed(() => (nothingReadable.value && !entries.value.length ? '' : rowsCountLabel.value))
  const countPending = computed(() => (nothingReadable.value && !entries.value.length ? '' : countLine.value.pending))
  /* The line folded to its total and word, or null where it stands whole
   * (`countLineSummary`, 18.12.2026): the list and `/suche` read this one. */
  const countSummary = computed(() => countLineSummary(countLabel.value, visibleKinds.value, listPending.value))

  /** Every fetch settled — on the server, the late ones at their deadline at most. */
  const ready: Promise<void> = Promise.all([halves.ready, secondRoundFetch, lawsFetch, landLawsFetch, antraegeFetch, treatiesFetch, landAntraegeFetch]).then(() => {})

  return {
    ready,
    afterMovingAsOf,
    antragNotes,
    landAntragNotes,
    appliedMovers,
    appliedAfterMoving,
    moverOptions,
    appliedView,
    chosenView,
    standing,
    applyingLaender,
    facetAnswers,
    facetNotes,
    facetSources,
    availableGps,
    beyondReachNote,
    routeUnknownNote,
    carriedOverFrom,
    chainUnlinkedPeriod,
    countLabel,
    countPending,
    countSummary,
    entries,
    euUnavailable,
    gateData,
    gateStatus,
    laenderData,
    landItems,
    landLawsBeyondReach,
    landsApply,
    latePending,
    lawsReachNote,
    lawsUnreadable,
    listPending,
    ministriesFetched,
    ohneApplied,
    ohneSilentLaender,
    ohneSilentNote,
    ohneUnreadNote,
    othersInView,
    pastSpan,
    bundGpInView,
    refreshing,
    retry,
    rows,
    searched,
    selectedGp,
    sourceUnavailable,
    stationConflict,
    stationsUnavailable,
    topicMenu,
    topicScopeNote,
    topicsUnavailable,
    topicUnknownNote,
    topicUntaggedNote,
    treatyNotes,
    unreadStageCount,
    nothingReadable,
    laenderFailed,
    laenderRetrying,
    listedUnreadableLaender,
    retryLaender,
    unreadableLaender,
    unreadableLandLaws,
    visibleKinds,
    visibleTotal,
    withoutDraftGap,
  }
}
