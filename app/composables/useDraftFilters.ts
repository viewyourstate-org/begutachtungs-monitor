/**
 * The corpus list's filter state: read from the URL, written back to it, and
 * turned into the query both list endpoints are asked with.
 *
 * The parsing and serialising half is `shared/utils/draftList/filters.ts`, where it
 * is tested. What is left here is the reactivity — which refs there are, when
 * the search term settles, when the URL is rewritten, and when a navigation
 * rewrites the state.
 */
import type { ComputedRef, Ref } from 'vue'
import type { LocationQueryRaw } from 'vue-router'
import type { DraftStation, DraftStatus, LandCode } from '#shared/types'
import type { AfterMovingFilter } from '#shared/utils/antragAfterMoving'
import {
  type BegutachtungFilter,
  type DraftFilterValues,
  type EuFilter,
  type NormFilter,
  type RouteFilter,
  type SortKey,
  AFTER_MOVING_PARAM,
  coherentAfterMoving,
  coherentMovers,
  draftApiQuery,
  kindsOnlyImplied,
  draftUrlQuery,
  isLawNorm,
  sameDraftFilters,
  VON_KIND_PARAM,
} from '~/utils/draftFilters'
import { type CustomSpan, type PeriodView, customSpanOf, laenderSpanQuery, periodViewFor } from '#shared/utils/periodCalendar'
import { appliedSpanOf } from '#shared/utils/draftList/requests'
import { impliedKindsIn, spanFiltersOfQuery } from '#shared/utils/draftList/pageFilters'

export interface DraftFilters {
  statusFilter: Ref<DraftStatus>
  /** „Art" (`?norm=`, 18.12.2026): the kind of norm. */
  norm: Ref<NormFilter>
  gp: Ref<string>
  /** A Land's own period, `sbg-17` (`?landtag=`), or '' — see `span` for what applies. */
  landtag: Ref<string>
  /** A span of the reader's own (`?von=&bis=`, 18.11.2026): ISO days, '' when unset; `bis` '' runs to today. */
  von: Ref<string>
  bis: Ref<string>
  /**
   * That span held against the Bund's calendar (`customSpanOf`): the period
   * its rows are fetched for, the days they are cut to, the part a
   * Periodenwechsel cuts off. Null while no such span applies.
   */
  customSpan: ComputedRef<CustomSpan | null>
  /** Which calendar names the span, by the sources (`periodViewFor`, 14.11.2026). */
  periodView: ComputedRef<PeriodView>
  /**
   * The span that APPLIES: `gp` and `landtag` held against the sources
   * (`coherentSpan`) — or, while a span of the reader's own applies, the
   * Bund period it is fetched for (`customSpan`), so every fetch and every
   * check of an answer's period works as for a chosen period. Read this,
   * never the refs, for anything that
   * filters — between a source toggle and the navigation it starts the refs
   * may still hold a span the control no longer offers.
   */
  span: ComputedRef<{ gp: string; landtag: string }>
  /** What the Länder endpoints are asked for (`laenderSpanQuery`). */
  laenderSpan: ComputedRef<{ gp?: string; landtag?: string }>
  ministry: Ref<string>
  /** What is in the search box right now. */
  q: Ref<string>
  /** The same term 300 ms later, trimmed — what actually filters, on the
   *  page and not upstream (`searchBundHalves`, 12.11.2026). */
  qDebounced: Ref<string>
  sort: Ref<SortKey>
  reversed: Ref<boolean>
  stations: Ref<DraftStation[]>
  /** „Setzt EU-Recht um" — goes to both Bund endpoints; the Länder rows are filtered on the page. */
  eu: Ref<EuFilter>
  /** „Entwurf" (`?begutachtung=`) — the page's own filter, no endpoint takes it (`BegutachtungFilter`). */
  begutachtung: Ref<BegutachtungFilter>
  /** The kinds of „Eingebracht von" ticked (`?wer=` repeated, 18.12.2026), in `ROUTES`' order. */
  weg: Ref<RouteFilter[]>
  /**
   * The kinds of `weg` the arrival's address ticked only through a value
   * (`kindsOnlyImplied`, 22.12.2026): read from the address the page
   * arrived with, since the write-back names the kind. A kind leaves it once
   * it leaves `weg`; dropping the value drops such a kind (`coherentFilters`).
   */
  impliedKinds: Ref<RouteFilter[]>
  /** `?thema=A&thema=B` (03.12.2026, several): labels and `ohne`, in the menu's order; empty for none — filtered on the page, never sent (`DraftFilterValues.thema`). */
  thema: Ref<string[]>
  /** The Klub set (`?eingebracht=`, 17.12.2026), the value of the kind „Klubs": filtered on the page, never sent (`coherentMovers`). */
  eingebracht: Ref<string>
  /** „Gesetzestext seit der Einbringung" (`?nachher=`, 18.12.2026): filtered on the page, never sent (`coherentAfterMoving`). */
  nachher: Ref<AfterMovingFilter>
  query: ComputedRef<ReturnType<typeof draftApiQuery>>
  /** The filters as the address carries them, the settled search term among them: what the list's feed takes (`listFeedOfferOf`). */
  values: ComputedRef<DraftFilterValues>
  /**
   * The URL query of the filters as they stand, with `patch` applied — what
   * the page's own write-back puts in the address, so a link built with it
   * changes exactly the patched filter and keeps every other (16.11.2026,
   * the pointer to the other Parliament tab).
   */
  urlQueryWith: (patch: Partial<DraftFilterValues>) => LocationQueryRaw
  /** Runs `handler` after a navigation has set the filters from its URL —
   *  for state the page keeps beside them. */
  onNavigate: (handler: () => void) => void
}

export function useDraftFilters(sources: {
  /** The Bund is among the list's sources (the page fixes them, `DraftListView`). */
  bund: Ref<boolean>
  laender: Ref<LandCode[]>
}, options: {
  /**
   * Write the filters back into the address (default). Off where another
   * page reads the list's state from its own URL without owning it — the
   * site search (`/suche`, 17.11.2026) takes `?q=` and must not have its
   * address rewritten into the list's.
   */
  syncUrl?: boolean
} = {}): DraftFilters {
  const syncUrl = options.syncUrl ?? true
  const route = useRoute()
  const router = useRouter()

  /* Which spans the sources offer (14.11.2026): the Bund's periods, one
   * Land's own, or the Bund's by their dates (`periodViewFor`). */
  const periodView = computed(() => periodViewFor(sources.bund.value, sources.laender.value))
  /* The URL's filters with a span the sources do not offer dropped — the
   * running span of the calendar in view instead (`coherentSpan`). */
  /* A span of the reader's own the calendar cannot place (wholly before it)
   * is dropped like a period the sources do not offer. */
  const fromQuery = (routeQuery: Record<string, unknown>): DraftFilterValues => spanFiltersOfQuery(routeQuery, periodView.value)

  // Filter state, initialized from the URL so links are shareable.
  const initial = fromQuery(route.query)
  const statusFilter = ref<DraftStatus>(initial.status)
  const norm = ref<NormFilter>(initial.norm)
  const gp = ref(initial.gp)
  const landtag = ref(initial.landtag)
  const von = ref(initial.von)
  const bis = ref(initial.bis)
  const customSpan = computed(() => customSpanOf(von.value, bis.value))
  /* The rule `listRequestsOf` fetches by (`appliedSpanOf`), so the page and
   * the feed hold one span. */
  const span = computed(() => appliedSpanOf({ gp: gp.value, landtag: landtag.value }, customSpan.value, periodView.value))
  const laenderSpan = computed(() => laenderSpanQuery(span.value, periodView.value))
  const ministry = ref(initial.ministry)
  const q = ref(initial.q)
  const qDebounced = ref(initial.q)
  /* Client-side, unlike the filters above: both endpoints already ship the
   * whole filtered set, so reordering it costs no request — and the merge of
   * the two halves happens in the page anyway (`rows`). */
  const sort = ref<SortKey>(initial.sort)
  const reversed = ref(initial.reversed)
  const stations = ref<DraftStation[]>(initial.stations)
  const eu = ref<EuFilter>(initial.eu)
  const begutachtung = ref<BegutachtungFilter>(initial.begutachtung)
  const weg = ref<RouteFilter[]>(initial.weg)
  const impliedKinds = ref<RouteFilter[]>(impliedKindsIn(kindsOnlyImplied(route.query), initial.weg))
  watch(weg, (w) => {
    if (impliedKinds.value.some((k) => !w.includes(k))) impliedKinds.value = impliedKindsIn(impliedKinds.value, w)
  })
  const thema = ref<string[]>(initial.thema)
  const eingebracht = ref<string>(initial.eingebracht)
  const nachher = ref<AfterMovingFilter>(initial.nachher)

  let qTimer: ReturnType<typeof setTimeout> | undefined
  watch(q, (value) => {
    clearTimeout(qTimer)
    qTimer = setTimeout(() => {
      qDebounced.value = value.trim()
    }, 300)
  })
  onUnmounted(() => clearTimeout(qTimer))

  /* Only the five the endpoints are asked with. `sort` must not be in this
   * computed, or reordering would hand `useFetch` a new object and refetch
   * both lists for something the browser does. The three facets stay out
   * for a different reason: no endpoint takes them in this vocabulary —
   * they decide which halves the page asks at all, and the page watches
   * them for that. And `qDebounced` since 12.11.2026, for `sort`'s reason: the
   * page searches the halves itself (`searchBundHalves`), so a term is no
   * request; `eu` since 23.12.2026 (`draftApiQuery`). */
  const query = computed(() =>
    draftApiQuery({
      status: statusFilter.value,
      stations: stations.value,
      gp: span.value.gp,
      ministry: ministry.value,
    }),
  )

  /* The filters as the URL carries them: the settled search term, not the
   * one still being typed. */
  const current = (): DraftFilterValues => ({
    status: statusFilter.value,
    stations: stations.value,
    norm: norm.value,
    weg: weg.value,
    ...span.value,
    von: customSpan.value ? von.value : '',
    bis: customSpan.value ? bis.value : '',
    ministry: ministry.value,
    q: qDebounced.value,
    sort: sort.value,
    reversed: reversed.value,
    eu: eu.value,
    begutachtung: begutachtung.value,
    thema: thema.value,
    eingebracht: eingebracht.value,
    nachher: nachher.value,
  })

  /* A control that does not stand drops its value (18.12.2026,
   * `coherentView`): under a norm that is no law „Entwurf" and the route;
   * and „Eingebracht von" once „Initiativantrag" is no longer ticked
   * (`coherentMovers`). */
  watch(norm, (n) => {
    if (isLawNorm(n)) return
    if (begutachtung.value) begutachtung.value = ''
    if (weg.value.length) weg.value = []
  })
  watch([norm, begutachtung, weg], ([n, b, w]) => {
    const kept = coherentMovers(eingebracht.value, { norm: n, begutachtung: b, weg: w })
    if (kept !== eingebracht.value) eingebracht.value = kept
    // „Gesetzestext seit der Einbringung" where no Antrag row can stand any more (`coherentAfterMoving`).
    const keptAfter = coherentAfterMoving(nachher.value, { norm: n, begutachtung: b, weg: w })
    if (keptAfter !== nachher.value) nachher.value = keptAfter
  })

  // Keep the URL in sync with the filters (defaults stay out of the URL).
  /* Nothing but the filters: the page fixes the list's sources and its
   * address names them (10.12.2026), so an old link's `?quellen=` is not
   * written back; it is read where the old address is sent on
   * (`listPathOfSources`). */
  const values = computed(current)

  function urlQueryWith(patch: Partial<DraftFilterValues>): LocationQueryRaw {
    return draftUrlQuery({ ...current(), ...patch })
  }
  function writeUrl(): void {
    if (!syncUrl) return
    router.replace({ query: urlQueryWith({}) })
  }
  /* The refs, not `query`: the URL carries every filter the reader set
   * (`current`), and `query` only the five the endpoints are asked with. */
  const rawQuery = computed(() =>
    JSON.stringify([statusFilter.value, stations.value, gp.value, landtag.value, von.value, bis.value, ministry.value, eu.value]))
  watch([rawQuery, qDebounced, norm, sort, reversed, begutachtung, weg, thema, eingebracht, nachher], writeUrl)

  /* An old address (`art`, 18.12.2026) is read as the view it meant
   * (`viewOfOldAddress`) and rewritten into the new parameters, so the
   * address says what the list shows — as a value the state does not hold
   * leaves it (10.11.2026): `begutachtung` and `weg` under a norm that is
   * no law, `eingebracht` without „Initiativantrag", `nachher` where no
   * Antrag row can stand (`coherentView`, `coherentMovers`,
   * `coherentAfterMoving`). Since 14.11.2026 the span too: a `gp` or `landtag`
   * the sources do not offer (`coherentSpan`) — after a source toggle as
   * well, which is a navigation. Nothing else is rewritten. */
  const STRAY_KEYS = ['art', 'norm', 'begutachtung', 'weg', VON_KIND_PARAM, 'eingebracht', AFTER_MOVING_PARAM, 'gp', 'landtag', 'von', 'bis'] as const
  const strayParam = (routeQuery: Record<string, unknown>): boolean => {
    const url = draftUrlQuery(fromQuery(routeQuery))
    if (STRAY_KEYS.some((key) => routeQuery[key] !== undefined && url[key] === undefined)) return true
    /* A value's kind written in (18.12.2026, `withImpliedKinds`): `?ministry=`
     * alone gains „Ministerien", `?eingebracht=` alone „Klubs". */
    return JSON.stringify(url[VON_KIND_PARAM] ?? null) !== JSON.stringify(routeQuery[VON_KIND_PARAM] ?? null)
  }
  onMounted(() => {
    if (strayParam(route.query)) writeUrl()
  })

  /**
   * And the other way round: the filters follow a navigation that changes
   * only the query.
   *
   * Nuxt keys a page by its path, so the header's „Entwürfe" from a list the
   * homepage opened filtered, and Back or Forward between two such lists,
   * keep this component — and until 22.10.2026 its filters, which were read
   * once. The address said `/entwuerfe` under a list still filtered by chip,
   * tab and count. Remounting on every query (a `pageKey` of the full path)
   * would cure that and drop the search field's focus on each debounced
   * keystroke, because the write-back above is a navigation too.
   *
   * That write-back arrives here like any other navigation and is told apart
   * by what it says: the state it was written from (`sameDraftFilters`). Any
   * other query sets every filter as at setup — the typed and the settled
   * term together, so the debounce cannot bring the old term back.
   */
  const navigateHandlers: (() => void)[] = []
  watch(() => route.query, (routeQuery) => {
    const next = fromQuery(routeQuery)
    if (sameDraftFilters(next, current())) {
      /* The refs take the applied span: a span the new sources do not offer
       * is dropped, not kept to come back with an older selection. */
      gp.value = next.gp
      landtag.value = next.landtag
      von.value = next.von
      bis.value = next.bis
      // Same state, but a stray `art` or span in the address: take it out.
      if (strayParam(routeQuery)) writeUrl()
      return
    }
    clearTimeout(qTimer)
    statusFilter.value = next.status
    norm.value = next.norm
    weg.value = next.weg
    impliedKinds.value = impliedKindsIn(kindsOnlyImplied(routeQuery), next.weg)
    gp.value = next.gp
    landtag.value = next.landtag
    von.value = next.von
    bis.value = next.bis
    ministry.value = next.ministry
    q.value = next.q
    qDebounced.value = next.q
    sort.value = next.sort
    reversed.value = next.reversed
    stations.value = next.stations
    eu.value = next.eu
    begutachtung.value = next.begutachtung
    thema.value = next.thema
    eingebracht.value = next.eingebracht
    nachher.value = next.nachher
    for (const handler of navigateHandlers) handler()
  })

  return {
    statusFilter,
    norm,
    weg,
    impliedKinds,
    gp,
    landtag,
    von,
    bis,
    customSpan,
    periodView,
    span,
    laenderSpan,
    ministry,
    q,
    qDebounced,
    sort,
    reversed,
    stations,
    eu,
    begutachtung,
    thema,
    eingebracht,
    nachher,
    query,
    values,
    urlQueryWith,
    onNavigate: (handler) => {
      navigateHandlers.push(handler)
    },
  }
}
