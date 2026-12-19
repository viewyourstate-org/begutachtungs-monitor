<script setup lang="ts">
import type { LocationQueryRaw } from 'vue-router'
import type { DraftStation, LandCode } from '#shared/types'
import { LAND_NAME } from '#shared/utils/laender'
import { earliestSpanDay, landtagParts, landtagValue, orderedRange, weekStartOf } from '#shared/utils/periodCalendar'
import { formatDateDe, formatNumberDe, todayIso } from '#shared/utils/format'
import { parliamentDocumentSource, risSource } from '#shared/utils/provenance'
import { rankedStatementCount } from '#shared/utils/draftOrder'
import {
  type RouteFilter,
  FACETS_DE,
  ROUTES,
  facetControlsFor,
  facetOptionReasonsFor,
  routeButtonLabelDe,
  rowNounDe,
  type FilterChipKey,
  type SortKey,
  activeFilterChips,
  spanOptionsFor,
  CUSTOM_SPAN_OPTION,
  CUSTOM_SPAN_VALUE,
  listCountsStatements,
  listLevelOf,
  listSortKeys,
  parseAfterMoving,
  SPAN_CLEARED,
  stationTabsFor,
} from '~/utils/draftFilters'
import { MOVER_FILTER_DE } from '~/utils/movers'
import { AFTER_MOVING_DE } from '~/utils/afterMoving'
import { STATEMENTS_WHOSE_DE } from '~/utils/entryView'
import { cutKeeping } from '~/utils/pagedList'
import { fullTextComplete } from '~/utils/fullTextHits'
import { MAX_LIST_QUERY_CHARS } from '#shared/utils/queryParams'
import { gapLabelDe } from '#shared/utils/gaps'
import { DRAFT_LIST_DE } from '~/utils/draftListCopy'
import { TOPIC_DE, topicChipsFor } from '~/utils/topics'
import type { ListBoxStatus } from '~/utils/listState'
import MethodEntwurfsliste from '~/components/method/MethodEntwurfsliste.vue'

/**
 * The list of drafts of one level (10.12.2026): the Bund's on `/bund/entwuerfe`, the
 * nine Länder's on `/laender/alle`, one Land's on `/laender/<slug>`. It was the
 * page `/entwuerfe`, which held the Bund and the Länder behind source chips;
 * split by level, each list's head holds only the controls that apply to its
 * rows, and the page fixes the sources (`bund`, `laender`) instead of
 * reading the reader's choice (a cookie until 10.12.2026). The machinery below takes
 * its sources as parameters already, so one Land, several, or the Bund alone
 * each get their period select, their „Art" options and their notes.
 *
 * What only the Bund's rows have stands only on the Bund's list: „Themen"
 * and „Ministerium" (a Land's draft has neither), the full text (RIS's, the
 * Bund's running Begutachtungen) and the Methode's sentences on Vorlagen and
 * Anträge. The parliament tab says „Parlament" or „Landtag" (`listLevelOf`).
 *
 * The page keeps its title, lede and subscribe links in the `head` slot,
 * which gets the list's `ministry`: choosing a Ministerium is the moment
 * somebody decides to follow it, and its feed joins the subscribe links.
 * And `carried`: the Länder's lists draw the choice „Land" there, whose
 * links keep the reader's filters but not the span.
 *
 * Every Begutachtung of a period, in ONE list — Ministerialentwürfe and the
 * Begutachtungen Parliament has no Gegenstand for.
 *
 * Two pages until 17.09.2026. The objection to merging was to POOLING THE
 * NUMBERS, not to sharing a page, and as an argument about the page it lost:
 * the second list had no way in (the navigation is capped at four items),
 * it forced a name that says nothing („Weitere Entwürfe" — further than
 * what?), and it answered one question in two places.
 *
 * So: one list, one filter, three row shapes — and never a single pooled
 * total. The count line states each kind separately (summed over the
 * sources since 24.10.2026), because a headline "336 Entwürfe" would imply
 * the Stellungnahmen figures cover all of them.
 */
const props = defineProps<{
  /** The Bund's rows are in the list. */
  bund: boolean
  /** The Länder whose rows are in the list, in display order. */
  laender: readonly LandCode[]
}>()

defineSlots<{
  /**
   * The page's head: title, lede, subscribe links — with the list's
   * Ministerium for its feed, and `carried`, the list's filters without its
   * span (`SPAN_CLEARED`): the query a link to the same list over other
   * sources carries (the choice „Land", `LandChoice`).
   */
  head?: (props: { ministry: string; carried: LocationQueryRaw }) => unknown
}>()

/**
 * Two axes, not one.
 *
 * **Where it stands** is the station: Begutachtung, Regierungsvorlage,
 * Parlament, Bundesgesetzblatt — the same vocabulary as the detail page's
 * spine. **What I can do** is the status beside it, and it cuts across the
 * stations: „Stellungnahme möglich" means a running Frist OR an open form on
 * the Regierungsvorlage.
 *
 * Rejected: „Zweite Runde" as a chip of its own beside „Regierungsvorlage" —
 * it is not a station but a property of one, and choosing it would bring
 * along every long-decided Vorlage. As the intersection of both axes it is
 * exactly nameable and stays shareable: `?status=open&station=rv`.
 *
 * **Since 02.10.2026 the stations are the list's tabs and the status is ONE
 * chip, „Stellungnahme möglich".** The status was a three-way segment — Alle
 * · Stellungnahme möglich · Nicht möglich — and stood above the stations as
 * tabs for a day. That put the table-stakes axis above the one the product
 * is about, and „Nicht möglich" was only the negation of the second option
 * (`canParticipate`): of its 119 rows on 24.09.2026, 84 kundgemacht and 35
 * waiting for a Vorlage or in the Nationalrat — which the station tabs now
 * say more precisely. Nothing on the site links to it any more; an old
 * `?status=closed` link keeps working and shows as a removable chip
 * (`activeFilterChips`). The value „open" stays what the homepage's sections
 * link through, so the chip stays in view.
 *
 * Under „Bundesgesetzblatt" the chip is unavailable: after the Kundmachung
 * nothing can be filed, so the combination is empty by what the station
 * means. Not under „Parlament" since 03.10.2026. „Parlament" is the
 * Nationalrat done with the Vorlage (its Beschluss, or list-101 status 5, 4
 * or 3; `stationFor`) — but the window does not close with that Beschluss:
 * it runs to the end of the parliamentary procedure, through the Bundesrat
 * (Parliament's own description of it, § 23b Abs. 1 GOG-NR). That day 4 rows of GP XXVIII stood at
 * Parlament with the form open; until then the chip was unavailable there
 * with the reason „Der Nationalrat hat über die Vorlage schon entschieden",
 * and the measurement „Parlament + open is 0" only held because those
 * Vorlagen were wrongly at „Regierungsvorlage".
 */
/** Why the chip is unavailable at a station, where it is. */
const OPEN_UNAVAILABLE: Partial<Record<DraftStation, string>> = {
  bgbl: 'Nach der Kundmachung ist keine Stellungnahme mehr möglich',
}

/* „Art", „Entwurf" and the route (18.12.2026, one control per question;
 * one select „Art" of fourteen options until then) and the nouns they share
 * with the count line live in `app/utils/draftFilters.ts` (`FACETS_DE`,
 * `KIND_TERM`). Their options are built further down, where the answers
 * that decide which can be offered are read (`facetControls`). */

/**
 * Two orders, and each of them answers a question this page is actually
 * asked.
 *
 * „Nach Stand" is the list's own order and the default everywhere: open
 * first, nearest deadline on top (`compareDrafts`); closed rows by their
 * Frist under „Alle" and „Begutachtung", by the day they reached the
 * station on a station's tab (`compareRowsForStations`, 18.12.2026). „Meiste Stellungnahmen" exists
 * because the homepage's ranking („Wo am meisten mitgeredet wurde") had
 * nowhere to send anyone — its five rows are a window onto an order this
 * page could not produce, so the link would have pointed at the pool
 * instead of at the list. It is the same comparator the ranking uses
 * (`rankByStatements`), so the first five rows here ARE those five rows.
 *
 * No third since 02.10.2026. „Zuletzt dazugekommen" (26.09.2026)
 * went when the column headers took over the sorting: no column fits it.
 * A title order under „Entwurf" replaced it for a day and went too — a third
 * of the titles start with „Änderung" or „Verordnung", and the search finds
 * a law by name faster than an alphabet does.
 */
const SORT_OPTIONS: { key: SortKey; value: string; label: string }[] = [
  // „Nach Stand" (maintainer, 18.12.2026): the column's word, since a
  // station's tab orders its closed rows by the day they reached it
  // (`compareRowsAtStation`), not by the Frist. The value stays `frist`, so
  // shared addresses keep their order.
  { key: 'frist', value: 'frist', label: 'Nach Stand' },
  { key: 'frist', value: reversedOption('frist'), label: 'Nach Stand, umgekehrt' },
  { key: 'stellungnahmen', value: 'stellungnahmen', label: 'Meiste Stellungnahmen' },
  { key: 'stellungnahmen', value: reversedOption('stellungnahmen'), label: 'Wenigste Stellungnahmen' },
]

/* Where the rows come from: fixed by the page (10.12.2026), read before
 * the filters since 14.11.2026 — which time spans the list offers depends
 * on it (`periodViewFor`). The address names the sources, so a filter URL
 * carries none (`urlQueryWith`). */
const contact = useContact()
const bund = computed(() => props.bund)
const chosenLaender = computed(() => [...props.laender])
/* Whose words the controls speak: „Parlament" or „Landtag" for the parliament tab. */
const level = computed(() => listLevelOf(props.bund))
/* The orders this list offers and whether it draws the column
 * „Stellungnahmen": a list of Länder only has neither (`listSortKeys`). */
const sortKeys = computed(() => listSortKeys(level.value))
const sortOptions = computed(() => SORT_OPTIONS.filter((o) => sortKeys.value.includes(o.key)))
const countsStatements = computed(() => listCountsStatements(level.value))

/* Filter state, URL binding and the query for both endpoints:
 * `useDraftFilters`, with the pure half in `app/utils/draftFilters.ts`. */
const filters = useDraftFilters({ bund, laender: chosenLaender })
const { statusFilter, norm, gp, landtag, von, bis, customSpan, periodView, span, laenderSpan, ministry, thema, eingebracht, nachher, q, qDebounced, sort, reversed, stations, eu, begutachtung, weg, query, urlQueryWith, onNavigate } = filters
/* What a link to this list over other sources keeps (10.12.2026): every
 * filter but the span, which belongs to this list's calendar. */
const carried = computed(() => urlQueryWith(SPAN_CLEARED))
/* Either column turned round by a second click (`SortHeader`, 06.11.2026). */
const { choose: chooseColumn, selectValue: sortSelect } = useReversibleSort(sort, reversed)

/**
 * „Setzt EU-Recht um": the drafts
 * whose EU fact leads with those words. A chip beside „Stellungnahme
 * möglich", off by default, available under every station and Art — a
 * Verordnung implements directives too. The Bund's halves filter upstream
 * (`eu` in `query`), the Länder's rows here (`landItems`).
 */
function toggleEu(): void {
  eu.value = eu.value ? '' : 'umsetzung'
}

/* The station tabs, one selected at most (`stationTabsFor` says why two
 * stand unavailable under „Verordnungen"), in the level's words. */
const stationTabs = computed(() => stationTabsFor(norm.value, level.value))

const stationTab = computed<string>({
  get: () => stations.value[0] ?? '',
  set: (value) => {
    stations.value = value ? [value as DraftStation] : []
  },
})

/** Why no row of the chosen station can take a Stellungnahme — null where
 *  some can (and under several stations or none). */
const openUnavailable = computed(() =>
  stations.value.length === 1 ? (OPEN_UNAVAILABLE[stations.value[0]!] ?? null) : null,
)

/**
 * What the reader chose, apart from what is applied (03.10.2026).
 *
 * Under „Parlament" and „Bundesgesetzblatt" the chip stands unavailable but
 * KEEPS its state: a reader who looks at the Bundesgesetzblatt and comes
 * back to „Begutachtung" finds the chip as they left it. Applied there it
 * would empty the list by definition, so only the filter steps back — the
 * URL then carries no `status=open`, because the list it describes has none.
 *
 * Stays in the page rather than in `useDraftFilters`: the reasons it is
 * unavailable (`OPEN_UNAVAILABLE`) are this page's copy, and the composable
 * is the URL contract, which knows only the applied value.
 */
const wantsOpen = ref(statusFilter.value === 'open')

function toggleOpen(): void {
  if (openUnavailable.value) return
  wantsOpen.value = !wantsOpen.value
  statusFilter.value = wantsOpen.value ? 'open' : 'all'
}

/* The wish applied wherever the chip is available. An old `?status=closed`
 * link is its own state (its chip clears it); the stations leave it alone. */
function applyWish(): void {
  if (statusFilter.value === 'closed') return
  statusFilter.value = wantsOpen.value && !openUnavailable.value ? 'open' : 'all'
}
watch(openUnavailable, applyWish, { immediate: true })

/* „Ohne Filter" under the full text's hidden hits (10.12.2026): every
 * filter that can cut a hit — status, station, the three facets,
 * Ministerium — back to its default, the period and the term kept. */
function showEveryHit(): void {
  wantsOpen.value = false
  statusFilter.value = 'all'
  stations.value = []
  norm.value = ''
  begutachtung.value = ''
  weg.value = []
  ministry.value = ''
  // A full-text hit is a draft's, which „Gesetzestext seit der Einbringung" leaves out.
  nachher.value = ''
}

/* The route's tick boxes (18.12.2026): several ticked mean OR, none
 * narrows nothing — the grammar of „Themen" (`ChoiceChips`). Unticking
 * „Initiativantrag" clears „Eingebracht von" (`coherentMovers`, in
 * `useDraftFilters`). */
function setRoutes(values: string[]): void {
  weg.value = ROUTES.filter((r) => values.includes(r))
}
function toggleRoute(route: RouteFilter): void {
  setRoutes(weg.value.includes(route) ? weg.value.filter((r) => r !== route) : [...weg.value, route])
}

/* A Klub set is the value of „Klubs": choosing one ticks the kind where it is not ticked. */
function chooseMovers(value: string): void {
  if (value && !weg.value.includes('klubs')) toggleRoute('klubs')
  eingebracht.value = value
}

/* „Gesetzestext seit der Einbringung" (18.12.2026): the select hands back a string. */
function chooseAfterMoving(value: string): void {
  nachher.value = parseAfterMoving(value)
}

/* A navigation to another list sets the filters from its URL
 * (`useDraftFilters`), and the wish follows as at setup: it is what that URL
 * says. The tick stayed across the header's „Entwürfe" until 22.10.2026. */
onNavigate(() => {
  wantsOpen.value = statusFilter.value === 'open'
  applyWish()
  dropBundOnly()
})

/* „Ministerium" and „Themen" are the Bund's (a Land's draft carries
 * neither), so a list without the Bund has no such controls (10.12.2026).
 * A link that names one anyway is read without it, and the write-back takes
 * it out of the address: a filter the page cannot show must not narrow it. */
function dropBundOnly(): void {
  if (props.bund) return
  if (ministry.value) ministry.value = ''
  if (thema.value.length) thema.value = []
  // „Eingebracht von" too (17.12.2026): the Länder record no movers here.
  if (eingebracht.value) eingebracht.value = ''
  // The order by Stellungnahmen too (`listSortKeys`): an old link that
  // names it opens the list by Frist.
  if (!sortKeys.value.includes(sort.value)) {
    sort.value = 'frist'
    reversed.value = false
  }
}
dropBundOnly()

/**
 * The rarer filters — Art, period, Ressort — behind one disclosure, at every
 * width since 02.10.2026.
 *
 * Until then the bar folded away on the phone only (measured 18.09.2026: at
 * 390 px it was 432 px tall and the first viewport showed not one row) and
 * took the station chips with it. Now the three selects go behind „Filter"
 * at every width, and the stations stay out from `md` up — they are the axis
 * the product is about. On a phone they still open with the panel:
 * out there they cost two rows before the first card (measured 02.10.2026).
 *
 * A shared link must never hide an active filter: while the panel is closed,
 * every value it holds stands under the tool row as a chip that removes it
 * (`activeFilterChips`), and the button counts them. A button with
 * `aria-expanded`, not the checkbox-and-`peer` construction of 18.09.2026:
 * that one existed so the panel could open by CSS from a breakpoint up, and
 * there is no breakpoint any more. Without JavaScript nothing here filters
 * anyway — every control writes the URL through Vue.
 */
const moreFilters = computed(
  () => Number(norm.value !== '') + Number(begutachtung.value !== '') + Number(weg.value.length > 0 || ministry.value !== '' || eingebracht.value !== '') + Number(nachher.value !== '') + Number(eu.value !== '') + Number(span.value.gp !== '' || span.value.landtag !== ''),
)
const filtersOpen = ref(false)

/** The closed panel's values; `clearChip` is the press that removes each. */
const activeFilters = computed(() =>
  activeFilterChips({
    status: statusFilter.value,
    norm: norm.value,
    begutachtung: begutachtung.value,
    weg: weg.value,
    ...span.value,
    von: customSpan.value ? von.value : '',
    bis: customSpan.value ? bis.value : '',
    ministry: ministry.value,
    eu: eu.value,
    eingebracht: eingebracht.value,
    nachher: nachher.value,
    level: level.value,
  }, periodView.value),
)
const clearChip: Record<FilterChipKey, () => void> = {
  status: () => { statusFilter.value = 'all' },
  norm: () => { norm.value = '' },
  begutachtung: () => { begutachtung.value = '' },
  // The kinds without a value; a kind with one goes with its value's chip.
  weg: () => { weg.value = weg.value.filter((k) => (k === 'ministerien' && ministry.value) || (k === 'klubs' && eingebracht.value)) },
  eu: () => { eu.value = '' },
  gp: () => { gp.value = '' },
  landtag: () => { landtag.value = '' },
  zeitraum: () => { von.value = ''; bis.value = '' },
  // A value's chip clears the value and its kind (18.12.2026).
  ministry: () => { ministry.value = ''; weg.value = weg.value.filter((k) => k !== 'ministerien') },
  eingebracht: () => { eingebracht.value = ''; weg.value = weg.value.filter((k) => k !== 'klubs') },
  nachher: () => { nachher.value = '' },
}

/* With the panel open its selects state their own values; the status chip
 * has no select, so it stands either way. */
const shownFilterChips = computed(() =>
  filtersOpen.value ? activeFilters.value.filter((f) => f.key === 'status') : activeFilters.value,
)

/**
 * The two orders as the column header carries them (`EntryList`,
 * `SortHeader`): Frist is the Stand column, the ranking the Stellungnahmen
 * column. The Entwurf column orders nothing. Below `md` the page
 * offers the same two as a select. A list of Länder only has the Stand
 * column's alone (`countsStatements`).
 */
const SORT_COLUMNS = {
  count: { key: 'stellungnahmen', order: 'meiste zuerst', reverseOrder: 'wenigste zuerst' },
  state: { key: 'frist', order: 'nächste Frist zuerst', reverseOrder: 'späteste Frist zuerst' },
} as const
const sortColumns = computed(() => (countsStatements.value ? SORT_COLUMNS : { state: SORT_COLUMNS.state }))

/* The header hands back one of `SORT_COLUMNS`' keys. */
function chooseSort(key: string) {
  chooseColumn(key as SortKey)
}

/* The rows for the filters as they stand, and what the list says about
 * them (`useDraftList`, 17.11.2026): shared with the site search, so its
 * counts are this list's. */
/* The two sides the count „Gesetzestext seit der Einbringung" reads: each with its own
 * licence (`docs/decisions/comparison.md`, „Each side of a comparison
 * carries its own licence credit"). */
const AFTER_MOVING_SOURCES = [parliamentDocumentSource('Gesetzestexte des Antrags, des Ausschusses und des Nationalrates', 'antrag'), risSource('Bundesgesetzblatt')]

const list = useDraftList(filters, { bund, laender: chosenLaender })
const {
  afterMovingAsOf,
  antragNotes,
  landAntragNotes,
  appliedMovers,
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
  countSummary,
  entries,
  euUnavailable,
  gateData,
  gateStatus,
  laenderData,
  landsApply,
  latePending,
  lawsReachNote,
  lawsUnreadable,
  listPending,
  ministriesFetched,
  ohneApplied,
  ohneSilentNote,
  ohneUnreadNote,
  othersInView,
  bundGpInView,
  refreshing,
  retry,
  rows,
  selectedGp,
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
  unreadableLandLaws,
  visibleKinds,
  withoutDraftGap,
} = list
await list.ready

/* While the RIS half is still on its way, a Ressort only it knows would
 * stand as a blank select (12.11.2026): the chosen one stands as its code
 * meanwhile — the period menu's rule (`gpOptions`). */
const ministries = computed(() =>
  ministry.value && !ministriesFetched.value.some((m) => m.code === ministry.value)
    ? [...ministriesFetched.value, { code: ministry.value, name: '' }]
    : ministriesFetched.value,
)
/* Before the first answer the menu is not there yet: the chosen period
 * stands alone meanwhile, or „Zeitraum …" where none is chosen and the server
 * has not said which is current — never a blank select.
 *
 * Which spans, and how they are named, follows the sources (14.11.2026,
 * `spanOptionsFor`): the Bund's periods, one Land's own (`?landtag=`), or the
 * Bund's spans by their dates alone. */
/* „Eigener Zeitraum" first (18.11.2026, maintainer's decision): at the end
 * of some fifteen periods back to 1975 nobody found it. */
const spanOptions = computed(() => [CUSTOM_SPAN_OPTION, ...spanOptionsFor(periodView.value, availableGps.value, selectedGp.value)])
/* The select's one value over both kinds: a Land period's `sbg-17`, else the
 * GP. In a Land's view nothing chosen is that Land's running period — the
 * default, as the running GP is the Bund's (`laenderSpanQuery`). */
/* „Eigener Zeitraum" (18.11.2026) is one more value of the same select: a
 * span by two dates instead of a period's name, so a period and a span of
 * the reader's own can never be chosen at once and intersect into an empty
 * list. Choosing it opens the date fields with the running calendar week;
 * choosing a period again drops the dates. */
const spanSelect = computed<string>({
  get: () => {
    if (customSpan.value) return CUSTOM_SPAN_VALUE
    const view = periodView.value
    if (view.mode !== 'land') return selectedGp.value
    return span.value.landtag || span.value.gp || landtagValue(view.land, view.periods[0]!.id)
  },
  set: (value) => {
    if (value === CUSTOM_SPAN_VALUE) {
      bis.value = ''
      von.value = weekStartOf(todayIso())
      return
    }
    von.value = ''
    bis.value = ''
    if (landtagParts(value)) {
      landtag.value = value
      gp.value = ''
    } else {
      selectedGp.value = value
      landtag.value = ''
    }
  },
})
/* The span the calendar hands back (`DateRangeButton`): both ends at once,
 * `bis` '' for open-ended. Ends the wrong way round are turned round
 * (`orderedRange`), as a link's are; without a start nothing changes, since
 * leaving the span is the select's job. */
const SPAN_MIN_DAY = earliestSpanDay()
function setSpan(span: { von: string; bis: string }): void {
  const next = orderedRange(span.von, span.bis)
  if (!next.von) return
  von.value = next.von
  bis.value = next.bis
}
/* The part of the span before the period it is shown in (`CustomSpan.cut`):
 * named and linked, never dropped in silence (`SpanCutNote`). */
const spanCut = computed(() => {
  const c = customSpan.value
  if (!c?.cut) return null
  return { span: { ...c, cut: c.cut }, to: { query: urlQueryWith({ von: c.cut.from, bis: c.cut.to ?? '' }) } }
})
/* The three facets' options and chips in the state the list is in
 * (`facetControlsFor`): a value that cannot apply stands disabled with its
 * short reason; the route's reasons follow the value of „Entwurf" that
 * applies. */
const facetControls = computed(() => facetControlsFor({
  chosen: chosenView.value,
  others: othersInView.value,
  landSelected: landsApply.value,
  standing: standing.value,
  reasons: facetOptionReasonsFor(facetSources.value, facetAnswers.value, appliedView.value.begutachtung),
}))

/* „Eingebracht von" (18.12.2026, maintainer's decision): the kinds as tick
 * boxes in the button, and in a row under it a select per ticked kind that has
 * values — the ministries under „Ministerien", the Klub sets under
 * „Klubs" —, each only where its values can apply: no Ministerium under
 * „Ohne Entwurf" or among the treaties, whose rows carry none. Where only
 * one kind can hold a row (a Land's list under „Ohne Entwurf" aside: the
 * norms that are no law) no button, and the ministries' select stands
 * alone. */
const kindsButton = computed(() => facetControls.value.weg.length > 1)
const ministrySelectStands = computed(() => bund.value && !ohneApplied.value && norm.value !== 'staatsvertrag' &&
  (kindsButton.value ? weg.value.includes('ministerien') : true))
const klubSelectStands = computed(() => standing.value.movers && weg.value.includes('klubs'))
/* „Gesetzestext seit der Einbringung" (18.12.2026, maintainer's decision): a fact of
 * an Initiativantrag's row alone, so drawn only where such rows can stand
 * (`facetsStanding`); its options each say the question
 * (`AFTER_MOVING_DE.select`), „alle" first, which narrows nothing. */
const afterMovingOptions = Object.entries(AFTER_MOVING_DE.select).map(([value, label]) => ({ value, label }))
/* The tick boxes „Themen" (03.12.2026, `TopicChips`): the period's topics
 * from the Ministerialentwürfe and, since 15.12.2026, those the open
 * Vorlagen and the Initiativanträge add (`topicMenu`), „Noch ohne Thema" last while one is
 * untagged, a chosen value the menu lacks drawn ticked all the same
 * (`topicChipsFor`). No counts: the menu is the whole period's before any
 * filter, and a number beside a chip would not be the rows below it.
 * Usable under „Ohne Entwurf" too since 15.12.2026, when the Vorlagen
 * without a draft took topics; it stays out of the „Filter" count and the
 * closed panel's chips — its own button, always in view, says what is
 * chosen. */
const topicChips = computed(() => topicChipsFor(topicMenu.value.options, topicMenu.value.untagged, thema.value))
/** What the list's box says before it has rows (`ListBoxState`). */
const LIST_DE = {
  loading: 'Entwürfe werden geladen …',
  failed: { text: gapLabelDe('Entwürfe', 'unavailable'), description: 'Die Quelle hat nicht geantwortet.' },
} as const
/*
 * The gate's two answers before there are rows, in the sheet's grammar
 * (`ListBoxState`): `status === pending && !data` as in `FetchGate`, so a
 * refresh keeps the rows the reader is looking at. And while the rows that
 * came are none but a half is still on its way (12.11.2026; the laws count
 * as one since 14.11.2026, `listPending`): „Keine Entwürfe gefunden" would
 * be a claim the late half may falsify a second later.
 */
const listState = computed<ListBoxStatus>(() => {
  if (nothingReadable.value && !entries.value.length) return { failed: LIST_DE.failed }
  if (gateData.value && (entries.value.length || !listPending.value)) return null
  if (gateData.value || gateStatus.value === 'pending' || gateStatus.value === 'idle') return { loading: LIST_DE.loading }
  return { failed: LIST_DE.failed }
})

/**
 * How much of the list stands on the page (`ListMore` belongs where
 * a list is worked through).
 *
 * All rows stood in the SSR HTML until 30.09.2026, and each of them twice —
 * `EntryList` renders both densities and lets CSS pick. Over a whole period
 * that was 1,24 MB of HTML and 12.142 DOM nodes, 0,6 s of server render per
 * request and 0,95 s of main thread on a 4× throttled phone (homepage: 0,28
 * s). The rows are cut in the render only: counts, the Ressort menu and the
 * full-text hits keep reading `entries` whole.
 *
 * Cut under a search query too, since 12.11.2026. It stood uncut there,
 * the rule of the Stellungnahmen lists — whoever searches gets the whole
 * result — and so typing „S", „St", „Str" put hundreds of rows on the page
 * per settled step. A query is a new first page like any other filter
 * (`qDebounced`, beside `query`, which no longer carries it); the full-text block's „stehen schon in der Liste
 * oben" is checked against every matching row, not the cut, so it holds for
 * a row behind „Weitere" as well (`splitByListed`). Not in the URL, like the
 * panel's count: a link shares the filter, not how far somebody scrolled.
 */
const LIST_PAGE_SIZE = 50
const {
  visible: visibleCount,
  shown: shownEntries,
  more: showMore,
  all: showAll,
} = usePagedList(entries, LIST_PAGE_SIZE, [query, laenderSpan, qDebounced, norm, begutachtung, weg, eingebracht, nachher, sort, reversed])

/**
 * A late half's rows sort in (12.11.2026) — once per page load, between
 * the rows the reader may be looking at. Two things keep that from costing
 * the reader their place, and nothing is animated:
 *
 *  - the cut keeps every row it showed (`cutKeeping`), so none of them
 *    drops behind the pager; an opened „Alle" stays open;
 *  - the row at the top of the viewport stays where it stood. Browsers with
 *    scroll anchoring (`overflow-anchor: auto`, nowhere switched off here)
 *    do this themselves, and then the measured shift below is 0; the
 *    others are moved by it. Only once the reader is inside the list —
 *    above it, rows coming in below move nothing they are reading.
 *
 * Only on an arrival: a filter that changes the rows starts a new first
 * page (`usePagedList`) and is not held.
 */
function viewportAnchor(): { key: string; top: number } | null {
  if (!import.meta.client) return null
  const rows = document.querySelectorAll<HTMLElement>('[data-entry-key]')
  if (!rows.length || rows[0]!.getBoundingClientRect().top >= 0) return null
  for (const row of rows) {
    const rect = row.getBoundingClientRect()
    if (rect.bottom > 0) return { key: row.dataset.entryKey!, top: rect.top }
  }
  return null
}

/* Every late part, not only the halves (14.11.2026, `latePending`): the
 * laws and the open Vorlagen sort in between the drafts by Frist too. */
watch(
  [entries, () => latePending.value.join()],
  async ([next, nowPending], [before, wasPending]) => {
    const arrived = wasPending.split(',').some((half) => half && !nowPending.split(',').includes(half))
    if (!arrived || next === before) return
    visibleCount.value = cutKeeping(before.map((e) => e.key), next.map((e) => e.key), visibleCount.value)
    const anchor = viewportAnchor()
    if (!anchor) return
    await nextTick()
    const row = document.querySelector<HTMLElement>(`[data-entry-key="${CSS.escape(anchor.key)}"]`)
    const shift = row ? row.getBoundingClientRect().top - anchor.top : 0
    if (Math.abs(shift) >= 1) window.scrollBy({ top: shift, behavior: 'instant' })
  },
)

/**
 * … but in the history entry, since 22.10.2026: Back returns to the page as
 * it was left. A reader who had opened 150 rows, read a draft and came back
 * found 50, and the position the router restores (`router.options.ts`) lay
 * beyond the end of the list — it waited out its window and dropped
 * the reader at the pager. A new visit has an entry of its own and starts at
 * the first page; so does hydration, because the server rendered that one
 * (and a reload therefore writes it back).
 */
const PAGER_STATE_KEY = 'entwuerfeVisible'
if (import.meta.client) {
  const kept: unknown = useNuxtApp().isHydrating ? null : window.history.state?.[PAGER_STATE_KEY]
  if (typeof kept === 'number' && kept > visibleCount.value) visibleCount.value = kept
  watch(visibleCount, (count) => {
    window.history.replaceState({ ...window.history.state, [PAGER_STATE_KEY]: count }, '')
  }, { immediate: true })
}

/* ------------------------------------------------------------------ *
 * The search's second half: the full text
 *
 * Its own debounce, its own fetch, its own counts — all in
 * `useFullTextSearch`, because it is a second, differently cut answer to the
 * same field and not one more filter.
 * ------------------------------------------------------------------ */
const {
  FULLTEXT_MIN_LEN,
  fullText,
  fullTextApplies,
  fullTextActive,
  fullTextPending,
  fullTextError,
  hitByKey,
  fullTextExtraEntries,
  fullTextInList,
  fullTextFilteredOut,
  fullTextCorpus,
} = await useFullTextSearch(
  filters,
  /* The Bund's period in view (10.12.2026). Under a span of the reader's own
   * the period's hits would stand beside a list that excludes some of them,
   * so only the titles are searched there, and the list says so. */
  computed(() => (customSpan.value ? '' : bundGpInView.value)),
  entries,
  appliedView,
  /* RIS's full text is the Bund's: never on a list of the Länder alone. */
  bund,
  /* Under „Eingebracht von" the list holds motions alone, which it does not search. */
  appliedMovers,
)
/** Whether the full text quotes a passage anywhere on the page, its own rows or the list's: then its credit line stands. */
const fullTextQuotes = computed(() => [...hitByKey.value.values()].some((h) => h.snippet !== null))

const searchPlaceholder = computed(() => {
  /* No count while a half is on its way (12.11.2026): the number would
   * grow under the reader's cursor. */
  if (!gateData.value || listPending.value || (nothingReadable.value && !entries.value.length)) return 'Entwürfe durchsuchen …'
  /* The view's word, no number (18.12.2026, maintainer): the count line
   * right below says it and stays while the reader types. „Einträge
   * durchsuchen …", „Anträge durchsuchen …" (`rowNounDe`). */
  return `${rowNounDe(visibleKinds.value, 'nom')[1]} durchsuchen …`
})

/* What „Meiste Stellungnahmen" does with the rows it cannot rank: a
 * Ministerialentwurf, an open Vorlage and an Initiativantrag carry a count
 * in this list (`rankedStatementCount`, the last two since 15.12.2026).
 * Keyed to the rows, not to the Art since 23.10.2026 — „Gesetzesentwürfe"
 * holds unranked rows too (the RIS half's, the Länder's), and a list of
 * nothing but counted rows needs no caveat. */
/* Whose Stellungnahmen the counts are, where the rows count both kinds
 * (19.12.2026, `STATEMENTS_WHOSE_DE`): a draft's Begutachtung and a
 * Vorlage's or an Antrag's to the Nationalrat stand in one column. */
const statementsWhoseNote = computed(() => {
  const counted = rows.value.filter((row) => rankedStatementCount(row) !== null)
  const both = counted.some((row) => row.kind === 'me') && counted.some((row) => row.kind === 'vorlage' || row.kind === 'antrag')
  if (!both) return null
  return sort.value === 'stellungnahmen' ? STATEMENTS_WHOSE_DE.sorted : STATEMENTS_WHOSE_DE.mixed
})

const statementsSortNote = computed(() => {
  if (sort.value !== 'stellungnahmen' || rows.value.every((row) => rankedStatementCount(row) !== null)) return null
  return rows.value.some((row) => rankedStatementCount(row) !== null)
    ? 'Gereiht sind nur die Zeilen mit gezählten Stellungnahmen; die übrigen stehen am Ende.'
    : 'Diese Zeilen sind nach Stand geordnet: Für keine von ihnen nennt die Liste gezählte Stellungnahmen.'
})

/* Selects are TokenSelect (native <select> in token styling with the
 * page-wide chevron) — see that component for why not USelect. */
</script>

<template>
  <div>
    <!-- The page's head (title, lede, subscribe links). Subscribing belongs
         to the page, not to the list's controls (02.10.2026): between the
         count line and the rows it split the list from its head. It still
         follows the Ressort filter — choosing one is the moment somebody
         decides „dieses Ressort verfolge ich" — and stays outside every live
         region, so a screen reader does not read it out on each keystroke. -->
    <slot name="head" :ministry="ministry" :carried="carried" />

    <!-- NO FetchGate around the list since 23.10.2026: the box, its controls
         and its column header stand while the rows load, and the loading and
         failure states take the rows' place inside the sheet (`#state`
         below). Behind a gate a changed filter took the filters themselves
         away until the answer came. -->

    <!-- THREE LAYERS, the grammar of every list box (`ListBox`,
         02.10.2026), in the list's own sheet: „was kann ich
         tun" as tabs, a tool row that narrows (stations, the rarer filters
         behind „Filter") and searches, and the order in the column header.
         Until then five zones stood above the list — chips, three selects,
         segment and search, count and sort, subscribe links — and on a
         phone not one row was in the first viewport.
         The rule of the two zones still holds inside the head: everything
         that fixes the SET stands above the count line, the search last
         among it, because the count line counts what the controls before
         it left over. -->
    <h2 class="sr-only">
      Ergebnisse
    </h2>
    <EntryList
      :entries="shownEntries"
      class="mt-6"
      :sortable="sortColumns"
      :count-column="countsStatements ? undefined : null"
      :sort="sort"
      :reversed="reversed"
      :query="qDebounced"
      :stale="refreshing"
      :state="listState"
      @update:sort="chooseSort"
      @retry="retry()"
    >
      <!-- WHERE IT STANDS as the tabs (02.10.2026): the stations are the
             axis this product is about — what became of a draft — and the
             most prominent control in the box belongs to it. Single-select,
             a reversal of the earlier multi-select chips: tabs that hold
             several values are no tabs. A shared link naming several
             stations still works and says so as a tab of its own. No counts,
             unlike the Stellungnahmen: each would be one pooled total over
             Ministerialentwürfe and Verordnungsentwürfe. Five tabs
             do not fit a phone, so below `sm` they are a select. Gone where
             the period cannot answer the question: the slot
             itself goes, so the box draws no empty tab row. -->
      <template v-if="!chainUnlinkedPeriod" #tabs>
        <ListTabs
          v-model="stationTab"
          :options="stationTabs"
          group-label="Wo steht es"
          collapse
        />
      </template>
      <!-- The tool row, `ListBox`'s `header`: it brings the column, the
           gaps and the inset the head drew here itself until 03.10.2026. -->
      <template #header>
        <!-- No source chips since 10.12.2026: the page is the source (the
             Bund's list, the Länder's, one Land's). -->
        <GapNote v-if="lawsUnreadable" kind="unavailable" text="die Gesetze des Bundes ohne Entwurf." class="text-sm text-ink-muted" />
        <p v-if="lawsReachNote" class="text-sm text-ink-muted">
          {{ lawsReachNote }}
        </p>
        <GapNote
          v-for="s in unreadableLandLaws"
          :key="`gesetze-${s.land}`"
          kind="unavailable"
          :text="'die Gesetze ' + (s.land === 'w' ? 'Wiens' : 'des Landes ' + LAND_NAME[s.land]) + ' ohne zugeordneten Entwurf.'"
          class="text-sm text-ink-muted"
        />
        <LaenderFailedNote
          v-if="laenderFailed"
          :laender="applyingLaender"
          :retrying="laenderRetrying"
          class="text-sm text-ink-muted"
          @retry="retryLaender()"
        />
        <GapNote v-for="s in listedUnreadableLaender" :key="s.land" :kind="s.state" class="text-sm text-ink-muted">
          {{ LAND_NAME[s.land] }}<template v-if="s.listUrl"> –
            <ExternalLink :href="s.listUrl" class="link-inline font-medium">beim Land nachsehen</ExternalLink></template>.
        </GapNote>
        <div class="flex flex-wrap items-center gap-2">
          <!-- The topics (03.12.2026, `TopicChips`): a tick box per topic
               behind one button that says what is chosen, in this row
               because a topic narrows. FIRST in the row, at every width:
               its panel opens at the row's left edge with its rule, so the
               button stands directly above it; and each panel follows its
               own button in the DOM, so the keyboard reaches the topics
               right after „Themen" and the „Filter" panel right after
               „Filter". The order: „Themen", its panel, „Stellungnahme
               möglich", „Setzt EU-Recht um" (from `md` up), „Filter" (phone),
               the „Filter" panel — no `order` utility. On a phone the
               topics take the whole first line (`basis-full`), the panel
               under the button, and „Stellungnahme möglich" and „Filter"
               keep their one line below (25.11.2026). From `md` up the button
               is an item of the row (`md:contents`): closed, the three
               controls share one line; open, the panel takes a line of its
               own (`basis-full`) and the two chips follow under it. -->
          <TopicChips
            v-if="bund"
            v-model="thema"
            :options="topicChips"
            class="basis-full md:contents"
          />
          <!-- „Was kann ich tun", reduced to its one value that matters:
               the question people arrive with, and the filter
               the homepage's sections link through
               (`?status=open&station=begutachtung`, `…&station=rv`).
               „Nicht möglich" was only the rest; it survives as a chip
               for old links (`activeFilterChips`). Unavailable, not hidden,
               under „Bundesgesetzblatt", where the combination is empty
               by what the station means (`OPEN_UNAVAILABLE`; under
               „Parlament" no longer since 03.10.2026, the window runs
               through the Bundesrat). How on, off and unavailable are
               drawn: `ToggleChip`, shared with the Länder since
               22.10.2026. -->
          <ToggleChip :pressed="wantsOpen" :unavailable="openUnavailable" @toggle="toggleOpen">
            Stellungnahme möglich
          </ToggleChip>
          <!-- What the draft does with EU law: the same kind of
               control, beside it — a property of the draft that narrows the
               set. Never unavailable: every station and Art can hold a
               draft that implements a directive. -->
          <!-- From `md` up only (25.11.2026): on a phone it stands first in
               the panel below, so „Stellungnahme
               möglich" and „Filter" share one line. The phone's copy is
               the same control, and the closed panel states it as a chip. -->
          <div class="hidden md:contents">
            <ToggleChip :pressed="eu === 'umsetzung'" @toggle="toggleEu">
              Setzt EU-Recht um
            </ToggleChip>
          </div>
          <!-- „Ohne Entwurf" stood here as a third chip until 14.11.2026;
               a value of the select „Entwurf" since 18.12.2026. -->
          <!-- Art, period and Ressort stand in the same line from `md`
               up (03.10.2026), each select stating its own value; on a
               phone four selects cannot share a line, so they open with
               „Filter" and state their values as chips below while
               closed — a shared link never hides an active filter. -->
          <UButton
            color="neutral"
            :variant="moreFilters ? 'subtle' : 'outline'"
            class="shrink-0 md:hidden"
            :class="moreFilters && 'ring-ink'"
            :aria-expanded="filtersOpen"
            aria-controls="filter-more-panel"
            @click="filtersOpen = !filtersOpen"
          >
            <!-- The „Länder" button's grammar (25.11.2026): drawn as a
                 ticked chip while something is chosen (tinted ground and
                 ink ring, 26.11.2026), a chevron that turns when open,
                 no leading icon. Before, open and closed looked alike; and
                 with the chevron the sliders icon pushed the button off the
                 line of „Stellungnahme möglich" at 390 px. -->
            Filter
            <span
              v-if="moreFilters"
              class="rounded-full bg-ink px-2 py-0.5 text-xs font-medium text-surface"
            >{{ moreFilters }}<span class="sr-only"> aktiv</span></span>
            <UIcon
              name="i-lucide-chevron-down"
              class="size-4 shrink-0 text-ink-muted transition-transform"
              :class="filtersOpen && 'rotate-180'"
              aria-hidden="true"
            />
          </UButton>
          <!-- Set widths and `block` selects: a native <select> sizes
               itself by its LONGEST option, so the widths are set here.
               From `md` up the selects take a line of their own (since
               09.11.2026): with two chips beside them the old shared line
               needed ~740 px before the Ressort got any, and the panel —
               flex-1, basis 0 — overflowed the box instead of wrapping.
               Now 240 + 288 px, and the Ressort fills the rest, so the
               line ends where the search below ends. The 288 px hold the
               longest span label („23.10.2019 – 23.10.2024 (GP XXVII)",
               230 px of text at 14 px plus the select's 50 px of padding
               and border, measured 14.11.2026) — and the same 288 px is
               the whole line of a 320 px phone, where the panel stacks.
               Since 18.12.2026: „Zeitraum" 288 px, „Art" and „Entwurf"
               sharing the rest of the first line (at least 176 px each, so
               the three hold one line from 768 px); the route's line with
               „Eingebracht von"; the Ministerium last, the whole line. -->

          <div
            id="filter-more-panel"
            class="w-full gap-2 md:flex md:flex-wrap md:items-center"
            :class="filtersOpen ? 'grid grid-cols-1' : 'hidden'"
          >
            <!-- The phone's „Setzt EU-Recht um", first in the panel, right
                 under „Stellungnahme möglich" (25.11.2026): chips together,
                 then the selects — a chip between full-width selects broke
                 the column. A wrapper so the grid cell does not stretch it. -->
            <div class="md:hidden">
              <ToggleChip :pressed="eu === 'umsetzung'" @toggle="toggleEu">
                Setzt EU-Recht um
              </ToggleChip>
            </div>
            <!-- A time span with a name (14.11.2026): the Bund's GP, one
                 Land's own period, or the dates alone — the sources decide
                 (`spanOptionsFor`). The Länder rows fall into it by the day
                 their Begutachtung began, so every option states the dates
                 the filter uses instead of a note explaining the rule.
                 Values: the GP code (`?gp=`), a Land period's `sbg-17`
                 (`?landtag=`).
                 „Eigener Zeitraum" turns this cell into the range editor in
                 place (18.11.2026, `SpanSelect`, shared with /anliegen).
                 First of the panel since 25.11.2026: it fixes which rows
                 exist (the list is fetched per period, and the sources
                 decide its options), while Art and Ministerium narrow them. -->
            <SpanSelect
              id="filter-gp"
              v-model="spanSelect"
              label="Zeitraum"
              :options="spanOptions"
              :span="customSpan ? { von, bis } : null"
              :min="SPAN_MIN_DAY"
              class="min-w-0 md:w-72 md:shrink-0"
              @span="setSpan"
            />
            <!-- „Art" (18.12.2026): what kind of norm a row is about. „Andere"
                 only while the view holds one or it is chosen; a value that
                 cannot apply stands disabled and names its reason after its
                 label (`facetControlsFor`), and a link that asks for it gets
                 one note above the rows (`facetNotes`). On the first line with
                 „Zeitraum" and „Entwurf": the three fix which rows exist. -->
            <div class="min-w-0 md:min-w-44 md:flex-1">
              <label for="filter-norm" class="sr-only">{{ FACETS_DE.norm.label }}</label>
              <TokenSelect id="filter-norm" v-model="norm" block>
                <TokenOption v-for="opt in facetControls.norm" :key="opt.value" :value="opt.value" :disabled="opt.disabled">
                  {{ opt.label }}
                </TokenOption>
              </TokenSelect>
            </div>
            <!-- „Entwurf": whether a draft went through a Begutachtung. Not
                 drawn under a norm that is no law, whose rows it asks nothing
                 of (`facetsStanding`, maintainer 18.12.2026). -->
            <div v-if="standing.begutachtung" class="min-w-0 md:min-w-44 md:flex-1">
              <label for="filter-begutachtung" class="sr-only">{{ FACETS_DE.begutachtung.label }}</label>
              <TokenSelect id="filter-begutachtung" v-model="begutachtung" block>
                <TokenOption v-for="opt in facetControls.begutachtung" :key="opt.value" :value="opt.value" :disabled="opt.disabled">
                  {{ opt.label }}
                </TokenOption>
              </TokenSelect>
            </div>
            <!-- „Eingebracht von" (18.12.2026, maintainer's decision): one
                 button in the grammar of „Themen" (`ChoiceChips`),
                 „Eingebracht von: alle", the kinds as tick boxes in place
                 below it, several meaning OR, none narrowing nothing; a
                 select per ticked kind that has values in the row below.
                 Drawn where more than one kind can hold a row
                 (`facetsStanding`); a kind the data keeps from applying
                 stands disabled with its reason after its label. -->
            <ChoiceChips
              v-if="kindsButton"
              :model-value="weg"
              :label="routeButtonLabelDe(weg, level)"
              :group-label="FACETS_DE.weg.label"
              :options="facetControls.weg"
              wrap-label
              class="md:basis-full"
              @update:model-value="setRoutes"
            />
            <!-- The value selects of „Eingebracht von" (18.12.2026,
                 maintainer): in a row of their own under the button and its
                 tick boxes, in the tick boxes' order, standing while the
                 boxes are closed too, so a closed control never hides a
                 choice. Each one third of the panel, on the columns of the
                 first line („Zeitraum", „Art", „Entwurf"): the first as wide
                 as „Zeitraum", the rest as the others, an empty cell
                 filling the line. Without the button (a norm that is no
                 law) the ministries' select alone, on the same column. On
                 a phone they stack at full width. -->
            <div v-if="ministrySelectStands || klubSelectStands" class="grid min-w-0 grid-cols-1 gap-2 md:flex md:basis-full md:items-center">
              <div v-if="ministrySelectStands" class="min-w-0 md:w-72 md:shrink-0">
                <label for="filter-ministry" class="sr-only">Ministerium</label>
                <TokenSelect id="filter-ministry" v-model="ministry" block>
                  <TokenOption value="">Alle Ministerien</TokenOption>
                  <TokenOption v-for="m in ministries" :key="m.code" :value="m.code">
                    {{ m.name || m.code }}
                  </TokenOption>
                </TokenSelect>
              </div>
              <div v-if="klubSelectStands" class="min-w-0" :class="ministrySelectStands ? 'md:min-w-44 md:flex-1' : 'md:w-72 md:shrink-0'">
                <label for="filter-eingebracht" class="sr-only">{{ MOVER_FILTER_DE.label }}</label>
                <TokenSelect id="filter-eingebracht" :model-value="eingebracht" block @update:model-value="chooseMovers">
                  <TokenOption v-for="opt in moverOptions" :key="opt.value" :value="opt.value">
                    {{ opt.label }}
                  </TokenOption>
                </TokenSelect>
              </div>
              <div v-if="!(ministrySelectStands && klubSelectStands)" class="hidden md:block md:min-w-44 md:flex-1" aria-hidden="true" />
              <div class="hidden md:block md:min-w-44 md:flex-1" aria-hidden="true" />
            </div>
            <!-- „Gesetzestext seit der Einbringung" (18.12.2026, maintainer's
                 decision): after „Eingebracht von", whose Initiativanträge
                 it asks; flush with „Zeitraum", as wide as its longest
                 option says itself („Gesetzestext seit der Einbringung: unverändert"), never cut:
                 the fixed column of „Zeitraum" cut it to „mit neu…". Only
                 where Antrag rows can stand (`standing.afterMoving`); a
                 value leaves every other row out. -->
            <div v-if="standing.afterMoving" class="min-w-0 md:w-auto md:max-w-full md:shrink-0">
              <label for="filter-nachher" class="sr-only">{{ AFTER_MOVING_DE.label }}</label>
              <TokenSelect id="filter-nachher" :model-value="nachher" block @update:model-value="chooseAfterMoving">
                <TokenOption v-for="opt in afterMovingOptions" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </TokenOption>
              </TokenSelect>
            </div>
          </div>
        </div>
        <!-- A span over a Periodenwechsel shows its part in the later period
             (`customSpanOf`); the part before is named and one press away. -->
        <SpanCutNote v-if="spanCut" :span="spanCut.span" :to="spanCut.to" class="text-sm text-ink-muted" />
        <GapNote
          v-if="unreadStageCount"
          kind="unavailable"
          :text="`der weitere Weg bei ${formatNumberDe(unreadStageCount)} Länder-${unreadStageCount === 1 ? 'Entwurf' : 'Entwürfen'}; nach Station sind sie hier nicht eingeordnet.`"
          class="text-sm text-ink-muted"
        />
        <!-- What the closed panel holds, each removable in one press —
             on a phone; from `md` up the selects state it themselves,
             and only the status chip of an old link stands here. -->
        <div
          v-if="shownFilterChips.length"
          class="flex flex-wrap items-center gap-2"
          :class="!shownFilterChips.some((f) => f.key === 'status') && 'md:hidden'"
        >
          <UButton
            v-for="f in shownFilterChips"
            :key="f.key"
            size="sm"
            color="neutral"
            variant="subtle"
            trailing-icon="i-lucide-x"
            class="rounded-full"
            :class="f.key !== 'status' && 'md:hidden'"
            @click="clearChip[f.key]()"
          >
            {{ f.label }}<span class="sr-only"> – Filter entfernen</span>
          </UButton>
        </div>
        <!-- The search on a line of its own, the whole width, last among
             what fixes the set: the count line counts what the controls
             above it left over. -->
        <UInput
          v-model="q"
          type="search"
          :maxlength="MAX_LIST_QUERY_CHARS"
          icon="i-lucide-search"
          :placeholder="searchPlaceholder"
          aria-label="Entwürfe durchsuchen"
          class="w-full"
          :ui="{ base: 'min-h-target' }"
        />
        <!-- On a phone, where no column header is drawn, the order is a
             select right under the search (25.11.2026): with the controls,
             not after the count line, which could push it five lines down.
             No visible „Sortieren": the column headers' sort arrows say it,
             so the phone and the desktop draw the order alike; the hidden
             label still names the control. -->
        <div class="md:hidden">
          <label for="filter-sort" class="sr-only">Sortieren</label>
          <!-- Full width, like every control above it on a phone. -->
          <TokenSelect id="filter-sort" v-model="sortSelect" icon="i-lucide-arrow-up-down" block>
            <TokenOption v-for="opt in sortOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </TokenOption>
          </TokenSelect>
        </div>
        <!-- The count line, the boundary between the zones: above it what
             fixes the set, here how it is read. Fades with the rows while
             they refresh: it counts the same stale answer. The live region
             announces the new count. It folds at every width (18.12.2026,
             maintainer's decision; on a phone only, past two terms, since
             25.11.2026): two or more terms stand as the total and its word
             („463 Einträge") and open to the breakdown; one term stands as
             it is; a line that says part of the list is missing, or a
             pending list, never folds (`countSummary`, `countLineSummary`). -->
        <div class="stale-fade text-sm text-ink-muted" aria-live="polite" :data-stale="refreshing || undefined">
          <template v-if="gateData">
            <Disclosure v-if="countSummary" tone="muted">
              <template #summary>
                {{ countSummary }}<span class="sr-only"> – nach Art aufschlüsseln</span>
              </template>
              <p class="pb-1">
                {{ countLabel }}
              </p>
            </Disclosure>
            <p v-else>
              {{ countLabel }}
            </p>
          </template>
        </div>
        <!-- Above the rows, like every other statement about what the list is
               doing: read afterwards it is worthless. -->
        <!-- THE NOTES ABOVE THE ROWS state, they do not explain
             (14.11.2026, docs/decisions.md „The list's notes"): each says,
             in one sentence, what is true of the list now and differs from
             what its controls claim. What a row's label means opens on that
             row's page, at the term; what the list leaves out by design is
             its „Methode" at the foot. The paragraphs on what „ohne
             Begutachtung" rests on (Bund, Salzburg) went that day: to the
             Vorlage's and the Landesgesetz's pages (`TERMS`), the Budgetgesetze
             to the Methode. -->
        <!-- A value of „Art", „Entwurf" or the route a link asked for that
             cannot apply here: one note each (`appliedViewOf`). -->
        <p v-for="note in facetNotes" :key="note" class="text-sm text-ink-muted">
          {{ note }}
        </p>
        <p v-if="carriedOverFrom" class="text-sm text-ink-muted">
          Darunter Entwürfe der {{ carriedOverFrom }}. Gesetzgebungsperiode, deren
          Begutachtungsfrist noch läuft.
        </p>
        <!-- The chosen Länder that cannot answer the question, by name:
             their laws are gone from the rows, and a gap never reads as an
             empty result (`ohneSilentLaender`, `landLawsBeyondReach`). -->
        <GapNote v-if="ohneSilentNote" :text="ohneSilentNote" class="text-sm text-ink-muted" />
        <p v-if="beyondReachNote" class="text-sm text-ink-muted">
          {{ beyondReachNote }}
        </p>
        <GapNote v-if="ohneUnreadNote" kind="unavailable" :text="ohneUnreadNote" class="text-sm text-ink-muted" />
        <GapNote v-if="routeUnknownNote" :text="routeUnknownNote" class="text-sm text-ink-muted" />
        <GapNote v-for="note in antragNotes" :key="note" :text="note" class="text-sm text-ink-muted" />
        <!-- The Landtag motions (19.12.2026): each chosen Land whose motions
             are not read or did not answer, once (`landAntraegeGapNotesDe`). -->
        <GapNote v-for="note in landAntragNotes" :key="note" :text="note" class="text-sm text-ink-muted" />
        <GapNote v-for="note in treatyNotes" :key="note" :text="note" class="text-sm text-ink-muted" />
        <GapNote v-if="withoutDraftGap" :text="withoutDraftGap" class="text-sm text-ink-muted" />
        <!-- The applying Länder the list does not hold in full, each linked
             to its opened row on /datenlage (`LandCoverageNote`, the homepage's
             too), Kärnten's undated drafts by their live count. -->
        <LandCoverageNote :lands="applyingLaender" :undated-ktn="laenderData?.undated?.ktn" />
        <!-- Like the sort caveat below it: a statement about what the list is
               NOT doing stands above the rows — read afterwards it is
               worthless. -->
        <GapNote v-if="stationsUnavailable" kind="unavailable" class="text-sm text-ink-muted">
          <template v-if="stations.length">wo die Entwürfe stehen; die Liste ist <span class="font-medium">nicht</span>
            nach Station gefiltert.</template><template v-else>wo die Entwürfe
            stehen.</template><template v-if="statusFilter === 'closed'">
            „Nicht möglich“ heißt hier nur: Frist abgelaufen – zu einzelnen
            Regierungsvorlagen ist im Nationalrat noch eine Stellungnahme möglich.</template>
        </GapNote>
        <!-- The EU map's gap, in the stations' register and place: the list
             stands unfiltered and says so (`euUnavailable`). -->
        <GapNote v-if="euUnavailable" kind="unavailable" class="text-sm text-ink-muted">
          welche Entwürfe<template v-if="euUnavailable === 'bund'"> des Bundes</template><template
            v-else-if="euUnavailable === 'laender'"
          > der Länder</template> EU-Recht umsetzen;
          <template v-if="euUnavailable === 'alle'">die Liste ist <span class="font-medium">nicht</span> danach gefiltert.</template><template
            v-else
          >sie stehen <span class="font-medium">ungefiltert</span> in der Liste.</template>
        </GapNote>
        <!-- What a topic cannot hold (03.12.2026, `useDraftList`), one
             sentence per gap: the untagged drafts in view with the way to
             them, the drafts whose topics could not be read, the map that
             carries the topics, and the kinds that stand under none. -->
        <GapNote v-if="topicUntaggedNote" kind="notPublished" class="text-sm text-ink-muted">
          {{ topicUntaggedNote.text }}
          <NuxtLink :to="topicUntaggedNote.to" class="link-inline font-medium">{{ TOPIC_DE.untaggedLink }}</NuxtLink>
        </GapNote>
        <GapNote v-if="topicUnknownNote" :text="topicUnknownNote" class="text-sm text-ink-muted" />
        <GapNote v-if="topicsUnavailable" kind="unavailable" class="text-sm text-ink-muted">
          {{ TOPIC_DE.unavailable.before }}<span class="font-medium">{{ TOPIC_DE.unavailable.strong }}</span>{{ TOPIC_DE.unavailable.after }}
        </GapNote>
        <GapNote v-if="topicScopeNote" :text="topicScopeNote" class="text-sm text-ink-muted" />
        <!-- The gap is named rather than passed off as a finding: without this
               sentence a list without stations would read as if nothing had ever
               become of any of these drafts. -->
        <p v-if="chainUnlinkedPeriod" class="text-sm text-ink-muted">
          Für diese Gesetzgebungsperiode ist nicht erfasst, welche
          Regierungsvorlage auf welchen Entwurf folgte, die Zeilen zeigen deshalb
          keine Station – dass es keine Regierungsvorlagen gab, folgt daraus
          <span class="font-medium text-ink">nicht</span>.<template v-if="stations.length">
            Nach Station ist die Liste <span class="font-medium text-ink">nicht</span>
            gefiltert.</template>
        </p>
        <!-- Only for the combination that leaves NO row: „Verordnungsentwürfe"
             with a station they cannot reach. The tabs no longer offer it
             (unavailable, with this reason), so only an old link lands
             here, and an empty list must say why.
             The sentence that stood under the later stations at every Art
             („Verordnungsentwürfe stehen hier nicht …") went on 03.10.2026:
             the unavailable tabs carry it, and the count line names only
             the kinds that are in the list. -->
        <p v-else-if="stationConflict" class="text-sm text-ink-muted">
          <span class="font-medium text-ink">Verordnungsentwürfe erreichen diese
            Station nicht</span> – „Alle Arten" oder
          <button
            type="button"
            class="tap-target link-inline font-medium"
            @click="stations = []"
          >alle Stationen</button>
          zeigen wieder Zeilen.
        </p>
        <!-- What the sort order does with the half it cannot sort — above the
               list, not below it: a caveat on what the order claims has to be read
               before the rows are. -->
        <p v-if="statementsSortNote" class="text-sm text-ink-muted">
          {{ statementsSortNote }}
        </p>
        <p v-if="statementsWhoseNote" class="text-sm text-ink-muted">
          {{ statementsWhoseNote }}
        </p>
        <!-- THE SEARCH'S LIMIT, at the place where it affects somebody: under
               these filters ONLY the title was searched, because the full text
               knows only the Bund's documents of one period
               (`fullTextApplies`). Above the list, like every other statement
               about what it is not doing. -->
        <p
          v-if="bund && qDebounced.length >= FULLTEXT_MIN_LEN && !fullTextApplies"
          class="text-sm text-ink-muted"
        >
          Unter diesen Filtern ist <span class="font-medium text-ink">nicht</span>
          in den Dokumenten gesucht, nur in Titel, Zitat, Debattennamen und
          Kürzel des Ministeriums.
        </p>
        <!-- The Länder's lists have no full text at all (`useFullTextSearch`):
             said once a term is long enough for the Bund's to have answered. -->
        <GapNote
          v-else-if="!bund && qDebounced.length >= FULLTEXT_MIN_LEN"
          :text="DRAFT_LIST_DE.laenderTitlesOnly"
          class="text-sm text-ink-muted"
        />
      </template>
      <!-- Only the rows hit by the full text TOO carry evidence: the gain
           on a row that is there anyway („das Wort steht in § 6") instead of
           a second row for the same draft. -->
      <template #evidence="{ entry }">
        <SearchEvidence :hit="hitByKey.get(entry.key)" />
      </template>
      <!-- Not under a station conflict: the sentence in the head already
           says that the combination itself is empty, and how out. -->
      <!-- EMPTY LIST, BUT NOT AN EMPTY PAGE: while the full text below is
           still answering, the „Keine Entwürfe gefunden" notice would be a
           claim about an answer that does not exist yet. One line then says
           what the title search returned (the notice without a title), and
           the block below says the rest.
           The description names the four fields instead of saying „Titel":
           „Klimaschutz" returns nine rows here, all of them through the
           RESSORT NAME (BMK) and none through a document — whoever believes
           the title is searched takes that for a title hit. -->
      <template v-if="!stationConflict" #empty>
        <ListBoxNotice
          :title="fullTextActive ? undefined : 'Keine Entwürfe gefunden'"
          :description="fullTextActive ? undefined : qDebounced
            ? (bund ? DRAFT_LIST_DE.searchFieldsBund : DRAFT_LIST_DE.searchFieldsLaender)
            : 'Andere Filter oder einen anderen Suchbegriff versuchen.'"
        >
          <p v-if="fullTextActive" class="text-base text-ink-secondary">
            Kein Titel, kein Zitat, kein Debattenname und kein Kürzel eines Ministeriums
            trägt „{{ qDebounced }}“.
          </p>
          <!-- The one place the question arises (30.09.2026): it stood under
               every draft page, where nobody who found the draft needs it.
               Here it answers a search that found nothing. -->
          <p v-if="qDebounced" class="mt-3 text-ink-secondary">
            Heißt der Entwurf in der Debatte anders? Hinweise an
            <a :href="contact.mailto" class="link-inline">{{ contact.email }}</a>
            – die Suche findet ihn dann auch unter diesem Namen.
          </p>
        </ListBoxNotice>
      </template>
      <!-- The pager as the sheet's foot row, as in the Stellungnahmen
           panel (03.10.2026). -->
      <template #foot>
        <ListMore
          v-if="entries.length"
          :visible="visibleCount"
          :total="entries.length"
          :step="LIST_PAGE_SIZE"
          @more="showMore()"
          @all="showAll()"
        />
      </template>
    </EntryList>
    <!-- NO source line of its own, for the homepage's reason (03.10.2026):
         rows are facts, not documents, nothing is marked by us here, and the
         footer's „Quellen und Lizenzen" link (`/quellen`) is the page's
         attribution. A full-text passage on a row is credited by the
         full-text block's own line below. But the list's „Methode" (14.11.2026): what it leaves
         out by design and how a row gets its span — the credit line's last
         item, alone, so it opens in place as on every other section
         (`SectionCredits` with no sources and nothing marked). Right under
         the list it belongs to, above the full-text block. -->
    <!-- Since 18.12.2026 a row of the Bund's Anträge may carry a count of
         ours, „Gesetzestext seit der Einbringung" (`afterMovingLineDe`): then the line
         names its two sources — the texts at Parliament's stations, free
         works, and the Kundmachung in RIS, CC BY 4.0 — and the count as the
         monitor's, with the day it was counted, as `/zahlen` dates its
         counts. -->
    <SectionCredits
      :sources="afterMovingAsOf ? AFTER_MOVING_SOURCES : []"
      :marked="false"
      :own="afterMovingAsOf ? 'Zählung' : undefined"
      :as-of="afterMovingAsOf ? formatDateDe(afterMovingAsOf) : undefined"
    >
      <SourceItems v-if="afterMovingAsOf" :sources="AFTER_MOVING_SOURCES" />
      <template #method>
        <MethodEntwurfsliste :bund="bund" :laender="laender" />
      </template>
    </SectionCredits>
    <!-- THE SAME FIELD'S SECOND ANSWER. Its
         own section with its own heading, never mixed into the list: the
         list searches a whole Gesetzgebungsperiode by title, this block the
         documents of the Bund's drafts and Regierungsvorlagen of that period
         (10.12.2026; what was open today until then). -->
    <!-- `#volltext`: where the site search's „Alle … in der Liste" for the
         full text lands (11.12.2026). -->
    <section v-if="gateData && fullTextActive" id="volltext" class="mt-8">
      <!-- An h2 in the outline, the sub-heading's face on the page
           (02.10.2026): it heads a block under the results, as the h3 of a
           draft page's section does. In the serif it was a third heading
           style. -->
      <h2 class="font-sans text-base font-semibold text-ink">
        Außerdem im Volltext der Entwürfe und Regierungsvorlagen des Bundes
      </h2>
      <!-- The asterisk is explained here and not at the field: it applies
           to THIS half — RIS searches whole words, the list above searches
           substrings. A usage note belongs with what it changes. -->
      <p class="mt-1 text-sm text-ink-muted">
        Alle Dokumente der Entwürfe, die der Bund in dieser
        Gesetzgebungsperiode in Begutachtung geschickt hat – Text,
        Erläuterungen, Gegenüberstellung, Anhänge –, und seiner
        Regierungsvorlagen mit ihren Erläuterungen. Gesucht werden ganze
        Wörter, <code>Klima*</code> findet auch zusammengesetzte.
      </p>

      <!-- While RIS searches: the list's own loading state, the words under
           the stripe where the hits will be (`ListBoxState`, 02.12.2026; a
           centred spinner until then, the one list that loaded otherwise). -->
      <EntryList v-if="fullTextPending" :entries="[]" :state="{ loading: 'Im Volltext wird gesucht …' }" loaded="Die Suche im Volltext ist abgeschlossen." class="mt-3" />
      <!-- AN ERROR IS NOT AN ANSWER: „kommt
           nicht vor" would be this product's most expensive lie. -->
      <GapNote v-else-if="fullTextError" kind="unavailable" text="die Volltextsuche im RIS. Die Liste oben ist davon nicht betroffen." class="mt-3 text-sm text-ink-secondary" />
      <template v-else-if="fullText">
        <EntryList v-if="fullTextExtraEntries.length" :entries="fullTextExtraEntries" :query="qDebounced" class="mt-3">
          <template #evidence="{ entry }">
            <SearchEvidence :hit="hitByKey.get(entry.key)" />
          </template>
        </EntryList>
        <p v-else-if="fullTextInList" class="mt-3 text-sm text-ink-secondary">
          Alle Volltext-Treffer stehen schon in der Liste oben – jeder mit
          seiner Fundstelle.
        </p>
        <!-- TWO THINGS AT ONCE: the empty answer names what was searched —
             „nichts gefunden" means something different over 9 Verfahren
             than over 700 — and „kommt nicht vor" is a statement about it, so
             it stands only where RIS really had nothing and every part was
             searched: not where the Vorlagen did not answer or the
             Begutachtungen were cut (the gap lines below). What the filters
             took away is said by the line below. -->
        <p
          v-else-if="!fullTextFilteredOut && fullTextComplete(fullText)"
          class="mt-3 text-sm text-ink-secondary"
        >
          „{{ qDebounced }}“ kommt in den Dokumenten {{ fullTextCorpus }}
          nicht vor. Frühere Perioden bis 2004 durchsucht das
          <ExternalLink href="https://www.ris.bka.gv.at/Begut/">RIS selbst</ExternalLink>.
        </p>
        <p v-if="fullTextFilteredOut" class="mt-3 text-sm text-ink-secondary">
          <span class="font-medium text-ink">Ausgeblendet:</span>
          {{ countLabelDe(fullTextFilteredOut, 'Treffer', 'Treffer') }}
          im Volltext – die Filter der Liste schließen
          {{ fullTextFilteredOut === 1 ? 'ihn' : 'sie' }} aus.
          <button
            type="button"
            class="tap-target link-inline font-medium"
            @click="showEveryHit()"
          >Ohne Filter</button>
          {{ fullTextFilteredOut === 1 ? 'zeigt ihn' : 'zeigt sie' }}.
        </p>
        <!-- What the full text could not search, or found and cannot show:
             the gap lines the site search's Bund answer says too. -->
        <FullTextGapNotes v-if="fullText" :full-text="fullText" />
        <!-- The passages are RIS's documents, the highlighting ours
             (10.12.2026, maintainer): the line covers the passages on the
             list's rows above as well, which the list's own line, about
             rows and not documents, does not. -->
        <SectionCredits v-if="fullTextQuotes" :sources="[risSource('Fundstellen')]" />
      </template>
    </section>

  </div>
</template>
