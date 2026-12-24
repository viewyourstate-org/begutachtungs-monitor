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
 *
 * Which rows stand, in which order, and what the list writes back into its
 * filters is `listRowsOf` since 22.12.2026 (`shared/utils/draftList/rows.ts`),
 * which the filtered feed calls too; this composable makes the requests,
 * maps their answers onto it, retries, and says the notes and the count.
 */
import type { ComputedRef, Ref } from 'vue'
import type {
  AntraegeResponse,
  StaatsvertraegeResponse,
  DashboardSecondRound,
  DraftStation,
  LandAntraegeListResponse,
  LandCode,
  LandLawsResponse,
  FederalLawsOfPeriod,
} from '#shared/types'
import { LAND_CODES } from '#shared/utils/laender'
import { landUnavailableOf } from '#shared/utils/draftList/requests'
import { viewOfRow, withStatementGroups } from '~/utils/entryView'
import { type FacetSources, ALL_ARTS, countLineSummary, openVorlagenAtStations, draftCountLineDe } from '~/utils/draftFilters'
import { antragRouteCitation } from '#shared/utils/motionPath'
import { moverAdmitsAntrag, moverSelectFor, MOVERS_NONE } from '~/utils/movers'
import { afterMovingAsOfDay } from '~/utils/afterMoving'
import { topicMenuOf } from '~/utils/topics'
import type { DraftFilters } from '~/composables/useDraftFilters'
import { useListRequests } from '~/composables/useListRequests'
import { fetchKey } from '~/utils/fetchKey'
import type { HalfState } from '#shared/utils/draftList/halves'
import { type ListAnswer, type ListRows, type ListRowsData, type ListRowsFilters, listRowsOf } from '#shared/utils/draftList/rows'
import { type ListNotes, listNotesOf } from '#shared/utils/draftList/listNotes'

export function useDraftList(filters: DraftFilters, sources: {
  /** The Bund is among the list's sources (the page fixes them, `DraftListView`). */
  bund: Ref<boolean>
  laender: Ref<LandCode[]>
}) {
  const { bund, laender: chosenLaender } = sources
  const { statusFilter, periodView, span, laenderSpan, ministry, qDebounced, sort, reversed, stations, eu, begutachtung, weg, impliedKinds, thema, eingebracht, nachher } = filters

  /* What the list asks its sources for (`listRequestsOf`, 22.12.2026): the
   * halves and the late answers below read it, so the filtered feed asks
   * what the page asks. */
  const listRequests = useListRequests(filters, sources)
  /* The three facets as the reader chose them (18.12.2026): „Art", „Entwurf"
   * and the route, held coherent (`coherentView`). What filters is
   * `appliedView` further down, where the answers that decide each value's
   * availability are read. */
  const chosenView = listRequests.basis.chosenView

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
  /* A Ministerium or a topic, while the Bund is a source, keeps a Land's
   * draft out too (`landUnavailableOf`). */
  function landUnavailableFor(land: LandCode, st: readonly DraftStation[] = stations.value): string | null {
    return landUnavailableOf(land, { bund: bund.value, ministry: ministry.value, thema: thema.value, stations: st })
  }
  const applyingLaender = listRequests.basis.applyingLaender
  /* The reason the count line gives when no chosen source applies at all. */
  const landUnavailable = computed(() => (chosenLaender.value.length ? landUnavailableFor(chosenLaender.value[0]!) : null))
  /* What the sources alone say about the three facets — before any answer. */
  const facetSources: ComputedRef<FacetSources> = listRequests.basis.facetSources
  const landsApply = computed(() => facetSources.value.landsApply)
  const sourceUnavailable = computed(() =>
    Object.fromEntries(LAND_CODES.map((land) => [land, landUnavailableFor(land)])))

  /* The halves the sources and `art` ask for, the gate over them, the period
   * and Ressort menus: `useDraftHalves`. */
  const halves = useDraftHalves({ gp: filters.gp, span, requests: listRequests })
  const {
    meData,
    risData,
    laenderData,
    laenderStatus,
    states: halfStates,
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
  /* Which of the late answers this view asks for, by the view the sources
   * leave applied (`listRequestsOf`; `appliedView` further down adds the
   * answers' reasons). The three without a draft (`withoutDraftRequests`):
   * the rows the view shows, and under every view the answers that decide
   * whether „Ohne Entwurf" can be offered, so that is known before it is
   * chosen. The open Vorlagen decide nothing and are asked only where they
   * are rows. */
  const vorlagenWanted = listRequests.vorlagen.wanted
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
  const lawsWanted = listRequests.bundLaws.wanted
  const lawsQuery = listRequests.bundLaws.query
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
  const landLawsWanted = listRequests.landLaws.wanted
  const landLawsQuery = listRequests.landLaws.query
  const landLawsFetch = useFetch<LandLawsResponse>('/api/laender/gesetze', {
    key: () => fetchKey('gesetze-laender', landLawsWanted.value, '/api/laender/gesetze', landLawsQuery.value),
    query: landLawsQuery,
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
  const landAntraegeOn = listRequests.landAntraege.wanted
  const landAntraegeQuery = listRequests.landAntraege.query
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
  const antraegeWanted = listRequests.antraege.wanted
  const antraegeQuery = listRequests.antraege.query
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
  const treatiesWanted = listRequests.treaties.wanted
  const treatiesQuery = listRequests.treaties.query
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
   * The rows and what the list decided on the way (`listRowsOf`,
   * 22.12.2026): one pure function the filtered feed calls too, so the feed
   * carries exactly these rows. The page maps its fetch handles onto the
   * answers' states; what it will ask again for counts as on its way
   * (`retrying`). A failed fetch carries no answer: Nuxt resets `data` to
   * its default on an error.
   */
  function answerOf<T>(wanted: boolean, value: T | null | undefined, error: unknown, retrying = false): ListAnswer<T> {
    if (!wanted) return { state: 'off' }
    if (error) return { state: 'failed' }
    return value ? { state: 'ok', value, retrying } : { state: 'loading' }
  }
  /* A half as its state says (`halfState`): its answer only where it is `ready`. */
  const halfAnswer = <T>(state: HalfState, value: T | null | undefined): ListAnswer<T> =>
    state === 'ready' && value ? { state: 'ok', value } : { state: state === 'off' || state === 'failed' ? state : 'loading' }
  const listData = computed<ListRowsData>(() => ({
    drafts: halfAnswer(halfStates.value.me, meData.value),
    ris: halfAnswer(halfStates.value.ris, risData.value),
    laender: halfAnswer(halfStates.value.laender, laenderData.value),
    vorlagen: answerOf(vorlagenWanted.value, secondRound.value, secondRoundError.value),
    bundLaws: answerOf(lawsWanted.value, lawsData.value, lawsError.value, lawsRetrying.value),
    landLaws: answerOf(landLawsWanted.value, landLawsData.value, landLawsError.value, landLawsRetrying.value),
    landAntraege: answerOf(landAntraegeOn.value, landAntraegeData.value, landAntraegeError.value, landAntraegeRetries.value < LAWS_RETRIES),
    antraege: answerOf(antraegeWanted.value, antraegeData.value, antraegeError.value),
    treaties: answerOf(treatiesWanted.value, treatiesData.value, treatiesError.value),
  }))
  /* The filters as the list reads them: the settled search term as `q`. */
  const listFilters = computed<ListRowsFilters>(() => ({
    status: statusFilter.value,
    stations: stations.value,
    gp: filters.gp.value,
    landtag: filters.landtag.value,
    von: filters.von.value,
    bis: filters.bis.value,
    ministry: ministry.value,
    q: qDebounced.value,
    sort: sort.value,
    reversed: reversed.value,
    eu: eu.value,
    norm: filters.norm.value,
    begutachtung: begutachtung.value,
    weg: weg.value,
    thema: thema.value,
    eingebracht: eingebracht.value,
    nachher: nachher.value,
    impliedKinds: impliedKinds.value,
  }))
  const list = computed(() => listRowsOf(listFilters.value, { bund: bund.value, laender: chosenLaender.value }, listData.value))
  /* One part of it, under the name the notes below read. */
  const part = <K extends keyof ListRows>(name: K) => computed(() => list.value[name])

  /* What the list writes back into its filters (`coherent`): a control
   * that does not stand drops its value, „Ohne Entwurf" drops the
   * Ministerium, unticking „Ministerien" drops it too. One watch, written
   * until nothing is left. */
  watch(() => list.value.coherent, (patch) => {
    if (patch.weg !== undefined) weg.value = patch.weg
    if (patch.begutachtung !== undefined) begutachtung.value = patch.begutachtung
    if (patch.eingebracht !== undefined) eingebracht.value = patch.eingebracht
    if (patch.nachher !== undefined) nachher.value = patch.nachher
    if (patch.ministry !== undefined) ministry.value = patch.ministry
  }, { immediate: true })

  const searched = part('searched')
  const pastSpan = part('pastSpan')
  const standing = part('standing')
  const landItems = part('landItems')
  const facetAnswers = part('facetAnswers')
  const appliedView = part('appliedView')
  const appliedMovers = part('appliedMovers')
  const appliedAfterMoving = part('appliedAfterMoving')
  const ohneApplied = part('ohneApplied')
  const antraegeInView = part('antraegeInView')
  const antraegeOfPeriod = part('antraegeOfPeriod')
  const latePending = part('latePending')
  const rows = part('rows')
  const visibleKinds = part('visibleKinds')
  const visibleTotal = part('total')
  const rowsCountInput = part('countInput')

  /* What the list says about what it cannot show (`listNotesOf`,
   * 22.12.2026): every sentence with its lead word, in the page's order,
   * and the states beside them — the filtered feed says the same. */
  const notes = computed(() => listNotesOf(list.value, listFilters.value, { bund: bund.value, laender: chosenLaender.value }, listData.value))
  const note = <K extends keyof ListNotes>(name: K) => computed(() => notes.value[name])
  const gaps = note('gaps')
  const euUnavailable = note('euUnavailable')
  const unreadStageCount = note('unreadStageCount')
  const unreadableLaender = note('unreadableLaender')
  const laenderFailed = note('laenderFailed')
  /* A failed half stays `failed` while it is asked again (Nuxt keeps the
   * error until an answer), so `laenderRetrying` tells the two apart: the
   * page's own wording while it asks (`LaenderFailedNote`). */
  const laenderRetrying = computed(() => laenderFailed.value && laenderStatus.value === 'pending')
  const listedUnreadableLaender = note('listedUnreadableLaender')
  const landWithoutNumberGaps = note('landWithoutNumberGaps')
  const nothingReadable = note('nothingReadable')
  const nothingRead = note('nothingRead')
  const ohneSilentLaender = note('ohneSilentLaender')
  const landLawsBeyondReach = note('landLawsBeyondReach')
  const unreadableLandLaws = note('unreadableLandLaws')
  const landLawsRead = note('landLawsRead')
  const lawsUnreadable = note('lawsUnreadable')
  const chainUnlinkedPeriod = note('chainUnlinkedPeriod')
  const stationsUnavailable = note('stationsUnavailable')
  const stationConflict = note('stationConflict')
  const carriedOverFrom = note('carriedOverFrom')
  const topicsUnavailable = note('topicsUnavailable')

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
  /* „Andere" is offered while the view holds one (`facetControlsFor`):
   * known only where the RIS half came unnarrowed or narrowed to them. */
  const othersInView = computed(() => (searched.value.ris ?? []).some((c) => c.kind === 'unbestimmt'))

  /* Rows still to come, from any half or the laws: the list body then shows
   * its loading state rather than „Keine Entwürfe gefunden", and the search
   * field names no count. */
  const listPending = computed(() => latePending.value.length > 0)

  /* The day the Anträge' „Gesetzestext seit der Einbringung" lines were counted, where
   * the list shows Antrag rows that carry one: the list's credit line then
   * names the count as ours and dates it (18.12.2026, `SectionCredits`) —
   * the newest count, a live one's day where a row's came live (22.12.2026). */
  const afterMovingAsOf = computed(() => {
    const data = antraegeInView.value ? antraegeOfPeriod.value : null
    return data ? afterMovingAsOfDay(data.afterMovingMeasured, data.items) : null
  })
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
  /* What is on its way is no term of the line (20.12.2026, maintainer): the
   * stripe runs over the rows (`listPending`), and `countPending` says it
   * to a screen reader. With nothing at all to say, the Länder's failure. */
  const countLine = computed(() => draftCountLineDe(rowsCountInput.value))
  const rowsCountLabel = computed(() => countLine.value.shown || (!countLine.value.pending && !ohneApplied.value ? landUnavailable.value ?? '' : ''))
  /* No „0 Entwürfe" for sources nobody could ask (`nothingReadable`), nor for
   * ones that are not read (`nothingRead`): the list says it in the rows' place. */
  const uncounted = computed(() => (nothingReadable.value || nothingRead.value) && !entries.value.length)
  const countLabel = computed(() => (uncounted.value ? '' : rowsCountLabel.value))
  const countPending = computed(() => (nothingReadable.value && !entries.value.length ? '' : countLine.value.pending))
  /* The line folded to its total and word, or null where it stands whole
   * (`countLineSummary`, 18.12.2026): the list and `/suche` read this one. */
  const countSummary = computed(() => countLineSummary(countLabel.value, visibleKinds.value, listPending.value))

  /** Every fetch settled — on the server, the late ones at their deadline at most. */
  const ready: Promise<void> = Promise.all([halves.ready, secondRoundFetch, lawsFetch, landLawsFetch, antraegeFetch, treatiesFetch, landAntraegeFetch]).then(() => {})

  return {
    ready,
    afterMovingAsOf,
    appliedMovers,
    appliedAfterMoving,
    moverOptions,
    appliedView,
    chosenView,
    standing,
    applyingLaender,
    facetAnswers,
    facetSources,
    gaps,
    availableGps,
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
    lawsUnreadable,
    listPending,
    ministriesFetched,
    ohneApplied,
    ohneSilentLaender,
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
    topicsUnavailable,
    unreadStageCount,
    nothingReadable,
    nothingRead,
    laenderFailed,
    laenderRetrying,
    listedUnreadableLaender,
    landWithoutNumberGaps,
    retryLaender,
    unreadableLaender,
    unreadableLandLaws,
    landLawsRead,
    visibleKinds,
    visibleTotal,
  }
}
