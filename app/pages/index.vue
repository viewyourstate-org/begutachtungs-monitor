<script setup lang="ts">
import type {
  AnliegenListResponse,
  DashboardPayload,
  DashboardSecondRound,
  EuBuergerinitiativenResponse,
  EuActsResponse,
  EuFensterResponse,
  LaenderResponse,
  LandSourceState,
  RisConsultationsResponse,
} from '#shared/types'
import { LAND_NAME } from '#shared/utils/laender'
import { BUND_PATH, LAENDER_PATH, LEVEL_PAGE_NAME_DE } from '#shared/utils/levelPaths'
import { BUND_ADDRESSES } from '#shared/utils/quellenAdressen'
import { HOME_LIST_LENGTH, compareRowsByFrist, draftRows } from '#shared/utils/draftOrder'
import { viewOfRow } from '~/utils/entryView'
import { MAX_LIST_QUERY_CHARS } from '#shared/utils/queryParams'
import { SEARCH_DE } from '~/utils/siteSearch'
import { halfState, pendingHalvesLine, type HalfState } from '~/utils/draftFilters'
import { settledCount } from '~/utils/lateBlocks'
import { useLateFetch } from '~/composables/useLateFetch'
import { LIST_STATE_DE, type ListBoxStatus } from '~/utils/listState'
import {
  FOLLOW_NO_COUNT,
  HOME_DE,
  HOME_LIST_DE,
  anliegenDoorAnswer,
  bundOpenDoorAnswer,
  bundOpenDoorState,
  euActsAnswer,
  euActsCountOf,
  followStatus,
  homeGrid,
  laenderDoorHead,
  laenderInView,
  laenderOpenCounts,
  laenderOpenDoorAnswer,
  laenderOpenEmptyDe,
  openDoorHref,
  openDraftsUnder,
  openTopicsEmptyDe,
  doorStatus,
  eciDoorAnswer,
  fensterDoorAnswer,
  parlamentDoorAnswer,
  rankedFollowAnswer,
  rankedFollowHref,
  type DoorAnswer,
  type DoorId,
  type EuActsCount,
  type FollowId,
} from '~/utils/doors'
import { topicCounts } from '#shared/utils/topics'
import { TOPIC_DE, TOPIC_SCOPE_DE, topicChipsFor, topicsFromQuery, topicUnknownDe } from '~/utils/topics'

/* The sentence that travels with every shared link (16.11.2026): where one
   can take part, then what became of a draft — the page's order. Until then
   it named the Begutachtung alone, the one door the page had. */
const pageDescription = HOME_DE.description

const { siteUrl } = useRuntimeConfig().public

usePageSeo({
  // The one title that does not follow the template: the home page is what a
  // search for the name finds, and a result reading „Start · …" says
  // nothing about what the site is. Name first, then what it is for.
  title: HOME_DE.title,
  description: pageDescription,
})
// Homepage shares (the demo case) lead with the product name — the
// preview's half overridden after `usePageSeo`, as its doc comment says.
useSeoMeta({ ogTitle: HOME_DE.ogTitle })

useHead({
  titleTemplate: '%s',
  // WebSite markup is what Google reads for the site name above a result —
  // without it the name is guessed from the domain.
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Begutachtungs-Monitor',
      url: `${siteUrl}/`,
      inLanguage: 'de-AT',
      description: pageDescription,
    }),
  }],
})

/* The dashboard carries the page and is awaited below; every other block
 * is started here and fills in as it comes.
 *
 * EVERY FETCH ON THIS PAGE IS `lazy` (04.10.2026). That changes the click:
 * the page appears at once and its sections fill in, instead of the
 * previous page standing still until the slowest endpoint has answered. It
 * changes nothing on the server, where `lazy` is ignored and the render
 * waits for every fetch that is not `server: false`.
 *
 * ONE BLOCK CARRIES THE PAGE, THE REST RACE A DEADLINE (12.11.2026). The
 * render used to wait for all of them, so the slowest addition held the
 * whole HTML: measured cold, 7,7 s on the live site and 6,1 s on a built
 * server — the RIS half's 6 s budget running out, after which the page
 * even said the Verordnungsentwürfe were „nicht abrufbar" when they were
 * only slow (56 s cold, 33 s for the Länder). Warm the page took 0,02–0,04 s
 * and still does. Now only `/api/dashboard` — the open Ministerialentwürfe,
 * the reason the page exists, and the ranking's rows — is awaited in full;
 * every other block goes through `useLateFetch`: the server waits for it two
 * seconds at most, and a block that misses them is rendered in the state a
 * click shows while it loads, and fetched by the browser after hydration.
 *
 * The trade-off: the HTML a crawler, a link preview or a reader without
 * JavaScript gets from a COLD server lacks the late blocks. Cold is rare —
 * the caches serve stale while they refresh, and the watchdog probes every
 * five minutes — and a page that takes six seconds to say anything was the
 * worse answer for every one of those readers too.
 *
 * So a missing block may mean „still on its way" on the server too, and
 * nothing here reads a fetch's `status` for that: a deadline the server
 * missed is `success` with `null`. Every state is read through `halfState`
 * (`… werden noch geladen` vs. `… gerade nicht abrufbar`), and no count
 * stands while a block it sums over is pending (`settledCount`). */
/* The carrying block's bound (12.11.2026): it had none, so a hanging list 81
 * held the page for the upstream's worst case, three attempts of 8 s. Cold
 * it answers in 0,15 s. Past 10 s the gate shows its failure and the way to
 * retry — the state it already had for an error. */
const dashboardFetch = useFetch<DashboardPayload>('/api/dashboard', { lazy: true, timeout: 10000 })

/* The outcomes of the ranking (`/api/dashboard/outcomes`), the Bund's newest
 * Kundmachungen (`/api/dashboard/enacted`) and the Länder's
 * (`/api/dashboard/laender`) are no longer asked here (10.12.2026): their
 * lists left the homepage for rows in the grid, and the lists those rows
 * lead to show them. */

/* „Beschlossen, noch nicht kundgemacht" left the homepage on 16.11.2026: it
 * is a station of one object, and the page is no longer organised along a
 * draft's stations. The set stays on the Bund's list (the Parlament tab,
 * `status=closed`); its endpoint went the same day. */

/* THE DOORS' COUNTS (16.11.2026, `app/utils/doors.ts`). Each door that is
 * a row reads the endpoint its own list reads, through `useLateFetch` with
 * the page's key like every other addition: the server waits two seconds at
 * most, so no door can hold the render, and a door that missed the deadline
 * stands in its loading words until the browser has asked again. Each
 * browser budget is its list's patience, so a slow answer is not called a
 * failure the list itself would not call one: the Anliegen wait up to 20 s
 * for lists and records together (`getAnliegenRows`), so 30 s here, as the
 * homepage's Anliegen section had; the EU's two answer from the portal and
 * the register, 20 s.
 *
 * The open Regierungsvorlagen were asked in the browser only (`server:
 * false`) while they were a section that could be absent; as a door they
 * state „derzeit keine" in the HTML when the server had the answer in time. */
const secondRoundFetch = useLateFetch<DashboardSecondRound>('/api/dashboard/zweite-runde', () => ({}), {
  timeout: 10000,
  key: 'home',
})
const anliegenFetch = useLateFetch<AnliegenListResponse>('/api/anliegen', () => ({}), {
  timeout: 30000,
  key: 'home',
})
const fensterFetch = useLateFetch<EuFensterResponse>('/api/eu-recht/fenster', () => ({}), {
  timeout: 20000,
  key: 'home',
})
const eciFetch = useLateFetch<EuBuergerinitiativenResponse>('/api/eu-recht/buergerinitiativen', () => ({}), {
  timeout: 20000,
  key: 'home',
})

/* „Was daraus wurde" for the EU (10.12.2026): one row to the acts drafts
 * of the period carry out, with the number `/eu` states for that list. The
 * answer holds a few hundred acts; the homepage keeps its count only
 * (`transform`, run where the request is made, so the payload carries
 * `EuActsCount`), under a key of its own that never meets `/eu`'s request.
 * The EU's budget, 20 s, as its two doors. */
const euActsFetch = useLateFetch<EuActsCount, EuActsResponse>('/api/eu-recht', () => ({}), {
  timeout: 20000,
  key: 'home-eu-akte',
  transform: euActsCountOf,
})
/* The directives whose deadline runs, the EU's first row of „Was daraus
 * wurde": the request and the count of the link row „EU-Recht in
 * Österreich" on the level pages (`useDoorAnswer`), so both state one
 * number. */
const umsetzungDoor = useDoorAnswer('umsetzung')

/* The Begutachtungen Parliament has no Gegenstand for — mostly
 * Verordnungsentwürfe.
 *
 * SERVER-RENDERED, and that is the point. This is not a bonus block:
 * without it the Bund's open list („Stellung nehmen zu einem
 * Entwurf") names a fraction of what is open and says nothing about the
 * rest — 4 of 8 on
 * 2026-09-17. A correction to a claim the page makes cannot be the one part
 * of the page that needs JavaScript to appear.
 *
 * It costs no upstream request the page does not already pay: the RIS corpus
 * and the GP's join map are the same cached leaves the draft pages read.
 *
 * Server-rendered when it is warm, that is — since 12.11.2026 it races the
 * server's deadline (`useLateFetch`), and the open list stands with the
 * Ministerialentwürfe meanwhile and says under the box that these rows are
 * still on their way (`pendingHalvesLine`), as the list does. Until
 * then the list waited for this half, and on a cold server its 6 s budget
 * was the page's delivery time. */
const { data: risOnly, error: risError } = useLateFetch<RisConsultationsResponse>(
  '/api/ris-drafts',
  () => ({ status: 'open' }),
  // The browser's budget. This one sits on the RIS corpus — 46 upstream
  // requests with a politeness pause, warmed nightly by the prewarm unit and
  // held for 20 h. Warm it is milliseconds; cold it is a minute.
  { timeout: 6000, key: 'home' },
)

/* The Länder's open drafts (10.12.2026: always asked, for the Länder in
 * view). Server-rendered like the RIS half, through the server's two-second
 * deadline (`useLateFetch`); a box that misses it shows its loading line
 * until the browser has asked again. One answer carries every Land — the
 * running Begutachtungen, `/api/laender` without parameters —, and the
 * choice is applied below, so a switch between Länder asks nothing.
 *
 * Until 10.12.2026 it was asked only when a Land was chosen, because the
 * Länder's rows sorted in among the Bund's. Now the Länder have a box of
 * their own, and it holds all nine unless the reader narrows it
 * (`laenderInView`); the grid's row counts all nine from the same answer. */
const { laender: chosenLaender } = useSourceChoice()
const inView = computed(() => laenderInView(chosenLaender.value))
const { data: laender, error: laenderError, status: laenderStatus, refresh: refreshLaender } = useLateFetch<LaenderResponse>(
  '/api/laender',
  () => ({}),
  { timeout: 6000, key: 'home' },
)

const { data, error, refresh, status } = await dashboardFetch

/* Where each late block stands (`halfState`): not asked for, on its way,
 * there, or failed — never read from the fetch's `status` (see above). */
const risState = computed(() => halfState(true, risOnly.value, risError.value))
const laenderState = computed(() => halfState(true, laender.value, laenderError.value))

/**
 * THE BUND'S OPEN LIST (10.12.2026): the Ministerialentwürfe and the RIS
 * Verordnungsentwürfe, never a Land's row. The levels are separated, so
 * each list's controls apply to all its rows: the „Themen" button is this
 * box's, and no source chips stand here any more.
 */

/**
 * THE TOPICS OF THE OPEN LIST (03.12.2026, `TopicChips` in the Bund box's
 * head): tick a topic and the box shows the open Ministerialentwürfe that
 * carry it, in place; the Verordnungsentwürfe step back, as on the list
 * under a topic, and the head says so. Only this box: the others do not
 * react to the choice, so they carry no chips.
 *
 * The choice lives in the address alone, `/?thema=…` read as the list reads
 * it (`topicsFromQuery`), so the server renders the filtered box and nothing
 * flashes; written with `router.replace`, which keeps `quellen` and never
 * scrolls (`router.options.ts`). Nothing stores it — no cookie, no browser
 * storage: a stored narrowing would by default hide the drafts not tagged
 * yet, the newest, and every Verordnungsentwurf. The canonical address is
 * the path alone (`app.vue`), so it never carries the choice.
 */
const route = useRoute()
const router = useRouter()
const chosenTopics = computed<string[]>({
  get: () => topicsFromQuery(route.query.thema),
  set: (topics) => {
    const query = { ...route.query }
    if (topics.length) query.thema = topics.length === 1 ? topics[0]! : [...topics]
    else delete query.thema
    void router.replace({ query })
  },
})
const topicApplies = computed(() => chosenTopics.value.length > 0)
/* The topics at hand: the dashboard answered with the map that carries them. */
const topicsAtHand = computed(() => data.value?.topicsAvailable === true)
/* The chips: the open drafts' topics with their counts (`topicCounts`, the
 * list menu's function), „Noch ohne Thema" while one is untagged. Without
 * the topics only what the address chose, ticked, without a number — a
 * choice is never hidden. */
const topicChips = computed(() => {
  if (!topicsAtHand.value) return topicChipsFor([], 0, chosenTopics.value)
  const counts = topicCounts(data.value?.open ?? [])
  return topicChipsFor(counts.options, counts.untagged, chosenTopics.value, true)
})
/* Under a topic, where the topics are at hand: the open drafts whose topics
 * could not be read, said and not dropped in silence (the list's rule). */
const topicUnknown = computed(() =>
  topicApplies.value && topicsAtHand.value ? topicUnknownDe((data.value?.open ?? []).filter((d) => d.topics === undefined).length) : null)
/* The heading's link: the door's own list with the same topics, so its
 * total is the number of rows the list shows (`openDoorHref`). */
const openListHref = computed(() => openDoorHref(topicApplies.value ? chosenTopics.value : []))

/**
 * What is open right now at the Bund, both kinds, in ONE deadline-ordered list.
 *
 * Same rows as the Bund's list (`draftRows`): two row types, one order,
 * never a pooled total. What differs is the cap — this is the front door,
 * not the corpus view.
 *
 * Five rows, then out to the filter — `HOME_LIST_LENGTH`, the same length
 * every list on this page is cut to.
 *
 * Measured 2026-09-17 over 2025-01-01 → today: 6 Ministerialentwürfe are
 * open at the median (p90 10, max 15) and 7 RIS-only records (p90 18, max
 * 25) — so the merged list runs at ~13 rows typically and has touched 40.
 * Uncapped it pushed the accountability section, then below it, past a
 * third viewport on an ordinary week; since 10.12.2026 the grid above holds
 * that, and the cap keeps the Länder's box in reach. What sits
 * behind the cap is named in the link above the list, and only there.
 */
/* Under a topic (03.12.2026) the Ministerialentwürfe that carry one of the
 * chosen, by the list's predicate (`openDraftsUnder`) — unfiltered while
 * the topics are not at hand —, and no row of another kind. */
const openRows = computed(() =>
  draftRows(
    openDraftsUnder(data.value?.open ?? [], topicApplies.value ? chosenTopics.value : [], topicsAtHand.value),
    topicApplies.value ? [] : (risOnly.value?.items ?? []),
  ).sort(compareRowsByFrist),
)
/* A choice no open draft carries: said in the empty box, only with proof. */
const openTopicsEmpty = computed(() =>
  topicApplies.value && topicsAtHand.value && !openRows.value.length ? openTopicsEmptyDe(chosenTopics.value.length) : null)

/* The mapping onto the anatomy happens HERE, not in the template:
 * `EntryList` receives finished `EntryView`s, and every section of the page
 * says in one line which adapter is responsible for its kind. */
const visibleOpenRows = computed(() => openRows.value.slice(0, HOME_LIST_LENGTH).map(viewOfRow))

/**
 * The open list's late half (12.11.2026): the Ministerialentwürfe carry the
 * list, and the RIS half sorts in when it comes — said under the box
 * meanwhile, never counted as none. The rows' number in the header waits
 * for it, like the count line of the list.
 */
/* Under a topic the RIS half is not part of the view: nothing waits for it
 * and nothing is said about it — decided by the choice, not by the
 * answers, so no line comes and goes while it loads. */
const openRisPending = computed(() => !topicApplies.value && risState.value === 'loading')
const openWaiting = computed(() => !visibleOpenRows.value.length && openRisPending.value)
/*
 * The open list's box before it has rows (`ListBoxState`): the dashboard
 * carries the list, so its wait and its failure stand in the rows' place
 * (`FetchGate`'s rule: pending or idle without data is loading, a refresh
 * keeps the rows); then the late half (`openWaiting`).
 */
const openState = computed<ListBoxStatus>(() => {
  if (!data.value) {
    if (status.value === 'pending' || status.value === 'idle') return { loading: HOME_LIST_DE.openLoading }
    if (error.value) return { failed: { text: LIST_STATE_DE.failed } }
  }
  return openWaiting.value ? { loading: HOME_LIST_DE.openLoading } : null
})
const openPendingLine = computed(() => pendingHalvesLine(openRisPending.value, null))
/* The RIS half's own list, to ask again where it failed. */
const risRetryHref = `${BUND_PATH}?art=verordnung&status=open`
const openTotal = computed(() => settledCount(openRows.value.length, [topicApplies.value ? 'off' : risState.value]))

/**
 * THE LÄNDER'S OPEN LIST (10.12.2026): the open drafts of the Länder in
 * view, by Frist, cut like every list here, built with the rows the Bund
 * and the Länder shared until then (`draftRows`, `viewOfRow`) — one
 * definition of „open", the endpoint's. Its chooser (`SourceChips
 * laender-only`) narrows the nine; no Land chosen is all of them.
 */
const laenderItems = computed(() => (laender.value?.items ?? []).filter((item) => inView.value.includes(item.land)))
const laenderRows = computed(() => draftRows([], [], [], laenderItems.value).sort(compareRowsByFrist))
const visibleLaenderRows = computed(() => laenderRows.value.slice(0, HOME_LIST_LENGTH).map(viewOfRow))
/* Each Land's open drafts in its chip, once the Länder answered. */
const laenderCounts = computed(() => (laender.value ? laenderOpenCounts(laender.value.items, laender.value.sources) : undefined))

/* The Länder in view that could not be read — a Land the answer does not
 * name counts as unreadable, never as none open; while the answer is on
 * its way (12.11.2026: that includes the server's missed deadline,
 * `success` with `null`) or failed as a whole, none is named. */
const unreadableLaender = computed(() => {
  if (laenderState.value !== 'ready') return []
  return inView.value
    .map((land): LandSourceState => laender.value?.sources.find((s) => s.land === land) ?? { land, state: 'unavailable', listUrl: '' })
    .filter((s): s is LandSourceState & { state: 'unavailable' | 'unreadable' } => s.state !== 'ok')
})
/* A failed request stays `failed` while it is asked again (Nuxt keeps the
 * error until an answer); the status tells (`LaenderFailedNote`). */
const laenderRetrying = computed(() => laenderStatus.value === 'pending')
/* The box before it has rows: its loading line while the Länder are on
 * their way, the failure where no Land in view could be read. A request
 * that failed as a whole is said by `LaenderFailedNote` in the empty box,
 * one sentence with its retry. */
const laenderBoxState = computed<ListBoxStatus>(() => {
  if (laenderState.value === 'loading') return { loading: HOME_LIST_DE.laenderLoading }
  if (laenderState.value === 'ready' && !laenderRows.value.length && unreadableLaender.value.length === inView.value.length) {
    return { failed: { text: LIST_STATE_DE.failed } }
  }
  return null
})
const laenderEmpty = computed(() => laenderOpenEmptyDe(inView.value.length, unreadableLaender.value.length))
/* The heading's link and number (`laenderDoorHead`): the number only once
 * the Länder answered and where the linked list holds the same Länder. */
const laenderHead = computed(() => laenderDoorHead(chosenLaender.value, laenderState.value, laenderRows.value.length))

/**
 * NO count line on this page, unlike the lists it leads to.
 *
 * There it states a corpus nobody can see (336 rows behind filters); here
 * the list is a handful of rows and every one of them says in its own
 * Kennung which kind it is, so "4 Ministerialentwürfe · 4 Verordnungsentwürfe und andere"
 * only restates what is visible — and a figure inside a line of prose is
 * the hardest place to find one when you are scanning for exactly that.
 *
 * The one thing the line did carry that the rows cannot is the ABSENCE of
 * the RIS half; that became its own line, rendered only when the half is
 * actually missing (template below).
 */

/**
 * THE GRID'S ROWS (10.12.2026, `homeGrid`): every door and every item of
 * „Was daraus wurde" is a row, each with where its block stands
 * (`halfState`) and its answer read by its own function — the one its list
 * counts with (`app/utils/doors.ts`). The two open lists are rows too, with
 * their counts for the whole level: the Bund's with no topic, the Länder's
 * for all nine, whatever the reader chose in the boxes below — the grid is
 * the site's overview, the boxes the reader's view.
 */
const { data: secondRound, error: secondRoundError } = secondRoundFetch
const { data: anliegen, error: anliegenError } = anliegenFetch
const { data: fenster, error: fensterError } = fensterFetch
const { data: eci, error: eciError } = eciFetch
const { data: euActs, error: euActsError } = euActsFetch
const dashboardState = computed(() => halfState(true, data.value, error.value))
const bundOpenCount = computed(() => draftRows(data.value?.open ?? [], risOnly.value?.items ?? []).length)
const laenderOpenCount = computed(() => draftRows([], [], [], laender.value?.items ?? []).length)

type RowBlock = { state: HalfState; answer: DoorAnswer | null }
/* A block read through its door's function once it is there. */
function blockOf<T>(answer: T | null | undefined, error: unknown, read: (a: T) => DoorAnswer): RowBlock {
  return { state: halfState(true, answer, error), answer: answer ? read(answer) : null }
}
/* One entry per door: a door without its block is a type error, not a row that loads for ever. */
const doorBlocks: Record<DoorId, () => RowBlock> = {
  'eu-rueckmeldung': () => blockOf(fenster.value, fensterError.value, fensterDoorAnswer),
  'eu-buergerinitiative': () => blockOf(eci.value, eciError.value, eciDoorAnswer),
  begutachtung: () => ({
    state: bundOpenDoorState(dashboardState.value, risState.value),
    answer: data.value ? bundOpenDoorAnswer(bundOpenCount.value, risState.value === 'failed') : null,
  }),
  parlament: () => blockOf<DashboardSecondRound>(secondRound.value, secondRoundError.value, parlamentDoorAnswer),
  anliegen: () => blockOf(anliegen.value, anliegenError.value, anliegenDoorAnswer),
  'laender-begutachtung': () => blockOf(laender.value, laenderError.value, (r) => laenderOpenDoorAnswer(laenderOpenCount.value, r.sources)),
}
/* The items of „Was daraus wurde" with a number of their own; the others
 * stand answered without one (`FOLLOW_NO_COUNT`). The ranking's number and
 * period come with the dashboard, so it asks for nothing more; during a
 * Periodenwechsel its link names the period (`rankedFollowHref`). */
const followBlocks: Partial<Record<FollowId, () => RowBlock & { href?: string }>> = {
  'eu-umsetzung': () => ({ state: umsetzungDoor.state.value, answer: umsetzungDoor.answer.value }),
  'eu-akte': () => blockOf<EuActsCount>(euActs.value, euActsError.value, euActsAnswer),
  'bund-mitgeredet': () => ({
    ...blockOf(data.value, error.value, (d) => rankedFollowAnswer(d.ranked.total)),
    href: rankedFollowHref(data.value?.ranked.gp ?? null, data.value?.gp ?? null),
  }),
}
const grid = computed(() => homeGrid().map((row) => ({
  ...row,
  doors: row.doors.map((door) => {
    const block = doorBlocks[door.id]()
    return { id: door.id, label: door.label, href: door.href, note: door.note, status: doorStatus(door, block.state, block.answer) }
  }),
  follow: row.follow.map((item) => {
    const block = followBlocks[item.id]?.() ?? { state: 'ready' as const, answer: FOLLOW_NO_COUNT }
    return { id: item.id, label: item.label, href: block.href ?? item.href, status: followStatus(item, block.state, block.answer) }
  }),
})))
/* The grid's three columns from `md`: the level's word, then the two
 * questions, equal. Shared by the column heads and every level's row. */
const GRID_COLUMNS = 'md:grid-cols-[7rem_minmax(0,1fr)_minmax(0,1fr)] md:gap-x-8'

/* The way in for whoever arrives with a subject, not a date: the site
 * search (`/suche`, 17.11.2026), which answers per list — the drafts, the
 * Anliegen, the EU's lists. Until then the field led onto `/entwuerfe?q=`
 * and reached one list in three. A plain GET form, so it works before
 * hydration; with JavaScript the submit becomes a client-side navigation.
 * No choice of sources since 10.12.2026: the search answers per level. */
const searchTerm = ref('')
function submitSearch() {
  const q = searchTerm.value.trim()
  return navigateTo({ path: '/suche', query: q ? { q } : {} })
}
</script>

<template>
  <div class="mx-auto w-full max-w-5xl">
    <!-- ACT FIRST, THEN FOLLOW (16.11.2026). The page was organised along one
         object's stations — a draft's Begutachtung, its Regierungsvorlage, the
         Beschluss, the Kundmachung — while four objects with four rails now
         take part: a draft, an Anliegen an das Parlament, an EU act, a
         European Citizens' Initiative. So it is organised by the ways of
         taking part that are open today (`/wege` made live, `DOORS` in
         `app/utils/doors.ts`), and by what became of a draft after.

         ONE GRID since 10.12.2026: the levels as its rows, in the header's
         words, „Jetzt mitreden" and „Was daraus wurde" as its columns, every
         way in one row with its count. Two chapters times three levels had
         made six groups, each level heading twice, and on a phone the second
         chapter began four screens down. The grid says level and question
         for every way in at one glance; the lists under it are the open
         drafts only, the Bund's and the Länder's. -->
    <header>
      <h1 class="page-title">
        {{ HOME_DE.h1 }}
      </h1>
      <!-- NO LINK in this sentence, since 18.09.2026. It carried an anchor
           to the accountability section, inherited from the stat tile's
           "Was wurde daraus? ↓" that had been the only pointer above the
           fold. Two reasons it goes: a promise is not navigation — underlined
           in the middle of the lede, "Regierungsvorlage, Bundesgesetzblatt"
           reads as a glossary link to a definition that does not exist — and
           the reorder took the distance away that an anchor was saving. The
           sentence still makes the promise; the sections below keep it.

           „abgeben kann sie jede und jeder" (14.11.2026) answers „Betrifft
           mich das?", which stood on /so-funktionierts until that page was
           dissolved: a reader arriving cold has to learn here, once, that a
           Stellungnahme needs no organisation, training or form. One
           paragraph, not three: the header already offers the feeds, and the
           Verordnungen half shows itself in the list below.

           Since 16.11.2026 the first sentence says where in one line —
           Bund, Länder and EU — and leaves the doors to name themselves
           below (`HOME_DE.lede`); the claim about who may take part stays
           with the Stellungnahme, the one it is true of for every door that
           takes one. -->
      <p class="mt-3 text-ink-secondary">
        {{ HOME_DE.lede.join(' ') }}
      </p>

      <!-- On submit, not on input: a page change per keystroke takes the
           cursor out of the word (WCAG 3.2.2). One line in the header, not a
           hero field — the page's questions are „wo kann ich mitreden?" and
           „was wird daraus?". Full
           width like the search page's field it leads into, on the lede's
           edges, and in its words (`SEARCH_DE.field`). The placeholder names
           what is searched and counts nothing: the answers come per list. -->
      <form
        action="/suche"
        method="get"
        role="search"
        class="mt-6 flex gap-2"
        @submit.prevent="submitSearch"
      >
        <UInput
          v-model="searchTerm"
          name="q"
          type="search"
          :maxlength="MAX_LIST_QUERY_CHARS"
          icon="i-lucide-search"
          :placeholder="`${SEARCH_DE.field} …`"
          :aria-label="SEARCH_DE.field"
          class="min-w-0 flex-1"
          :ui="{ base: 'min-h-target' }"
        />
        <UButton type="submit" color="neutral" variant="outline" class="min-h-target">
          Suchen
        </UButton>
      </form>

      <!-- The account-free alert tier, IN the header since 18.09.2026, not
           between it and the first section. It stood at `mt-8` with the
           80px section boundary under it — 1:3, too little to read as its
           own thing and too much to read as part of the lede, so it
           belonged to nothing. Its old comment called it "directly above
           the list of Fristen it applies to"; it was a heading and a
           section boundary away from that list.

           It is a line about the page, and the header is where the page
           speaks about itself. The move also takes it out of
           `v-else-if="data"`: `useFeedUrls()` touches no endpoint, so a
           failed `/api/dashboard` used to take the one still-working offer
           down with the data. Footer keeps the full version with the
           manual URL. -->
      <!-- `leading-7`: the links are `tap-target` boxes of 28 px in the line,
           so a text-sm line of 20 px made every wrapped line a different
           height on a phone. -->
      <div class="mt-4">
        <SubscribeLinks />
        <!-- „Wie vollständig die Länder-Entwürfe sind" stood here as a fold
             until 14.11.2026; each list box now names, under its chips, the
             chosen Länder it does not hold in full (`LandCoverageNote`). -->
      </div>
    </header>

    <!-- THE GRID (10.12.2026). Sections with headings, not a table: a cell
         holds a list of rows with notes, a heading is announced while a
         screen reader reads on, where a table's headers are announced only
         in its table mode, and one markup serves both widths. Each level is
         an h3, each cell opens with its question as an h4, so a row's level
         and question are said once each, at every width. From `md` the
         questions stand once on top as the columns' heads, hidden from
         assistive technology, and the cells' h4 are visually hidden; on a
         phone the column heads go and the h4 show, a small label above each
         cell's rows. The grid's name is an h2 for assistive technology
         (`HOME_DE.gridHeading`). The level words are plain text: the header
         links the levels. -->
    <section class="mt-10 sm:mt-12 md:border-b md:border-hairline" aria-labelledby="grid-heading">
      <h2 id="grid-heading" class="sr-only">
        {{ HOME_DE.gridHeading }}
      </h2>
      <div aria-hidden="true" :class="GRID_COLUMNS" class="hidden pb-3 md:grid">
        <span />
        <p class="font-heading text-2xl font-semibold text-ink">
          {{ HOME_DE.actHeading }}
        </p>
        <p class="font-heading text-2xl font-semibold text-ink">
          {{ HOME_DE.followHeading }}
        </p>
      </div>
      <!-- A level: its word, then its two cells. ONE SYSTEM OF LINES per
           width, never two lines a few pixels apart: on a phone each row
           carries its hairline above and below, as door rows do, and the
           levels are set apart by space; from `md` one hairline spans each
           level, the rows are divided inside their cell, a cell's last row
           is closed by the next level's line (the grid's own at the end) —
           its own line stays where a gap sentence follows, which is no part
           of the row's link —
           and the three first lines of a level share one baseline. -->
      <div
        v-for="row in grid"
        :key="row.level"
        :class="GRID_COLUMNS"
        class="pb-8 md:grid md:items-baseline md:border-t md:border-hairline md:pb-0"
      >
        <h3 :id="`grid-${row.level}`" class="pt-4 text-xl font-semibold text-ink md:pt-3">
          {{ row.label }}
        </h3>
        <div>
          <h4 :id="`grid-${row.level}-act`" class="mt-3 text-sm font-semibold text-ink md:sr-only">
            {{ HOME_DE.actHeading }}
          </h4>
          <ul role="list" class="mt-2 border-t border-hairline md:mt-0 md:border-t-0 md:[&>li:last-child]:border-b-0">
            <DoorRow
              v-for="door in row.doors"
              :key="door.id"
              :label="door.label"
              :href="door.href"
              :note="door.note"
              :status="door.status"
              label-tag="p"
              compact
            />
          </ul>
        </div>
        <div>
          <h4 :id="`grid-${row.level}-follow`" class="mt-6 text-sm font-semibold text-ink md:sr-only">
            {{ HOME_DE.followHeading }}
          </h4>
          <ul
            role="list"
            class="mt-2 border-t border-hairline md:mt-0 md:border-t-0"
            :class="row.followGaps.length ? '' : 'md:[&>li:last-child]:border-b-0'"
          >
            <DoorRow
              v-for="item in row.follow"
              :key="item.id"
              :label="item.label"
              :href="item.href"
              :status="item.status"
              label-tag="p"
              compact
            />
          </ul>
          <!-- What the level's cell cannot show, said in it: the Länder's
               missing ranking (`LAENDER_RANKED_GAP_DE`). -->
          <GapNote v-for="gap in row.followGaps" :key="gap" :text="gap" class="mt-3 text-sm text-ink-muted md:pb-4" />
        </div>
      </div>
    </section>

    <!-- THE OPEN DRAFTS (10.12.2026): the two boxes that stood under „Bund"
         and „Länder" in „Jetzt mitreden", under a chapter of their own and
         their pages' names, unchanged in content, controls, states and
         notes. No gate over them (16.11.2026): a box shows its frame while
         loading, with the dashboard's loading line or its failure with
         „Erneut versuchen" (`openState`). -->
    <section class="page-section" aria-labelledby="open-heading">
      <h2 id="open-heading" class="section-heading">
        {{ HOME_DE.openHeading }}
      </h2>
      <!-- THE BUND'S OPEN LIST. ONE list, because the question is one:
           "was läuft gerade, wo kann ich noch mitreden?". Which official
           register happens to carry a record is plumbing, and plumbing does
           not belong in the page skeleton — it belongs on the row, which is
           why both row kinds lead their meta line with the type word.

           The split cost the page its deadline order: on 17.09.2026 the
           first row was a Frist ending on the 21st while a Verordnung ended
           that same day, below a second heading. Urgency is the one thing
           two lists cannot preserve.

           The door's label was the list's heading from 16.11.2026; it was
           „Jetzt in Begutachtung", a stage, under a chapter of its own. Since
           10.12.2026 the door is a row of the grid, „Jetzt in Begutachtung"
           the chapter again, and the box carries its page's name
           (`LEVEL_PAGE_NAME_DE`), where its link leads. -->
      <div class="mt-6">
        <ListHeader
          id="open-bund"
          :level="3"
          :to="openListHref"
          noun="offenen Entwürfe"
          :total="openState ? undefined : openTotal"
          :visible="visibleOpenRows.length"
        >
          {{ LEVEL_PAGE_NAME_DE[BUND_PATH] }}
        </ListHeader>
        <!-- Directly under the heading, not under the list: this one is
             not provenance but a correction to what the list claims, and a
             reader who learns at the bottom that rows are missing has
             already read it as complete. Rendered only when they are.
             Names the missing rows by what they are, not by the register
             that does not carry them. Not under a topic (03.12.2026): the
             RIS half is not part of that view. -->
        <GapNote v-if="!topicApplies && risState === 'failed'" kind="unavailable" class="mt-2 text-sm text-ink-muted">
          die Verordnungsentwürfe aus dem RIS –
          <NuxtLink
            :to="risRetryHref"
            class="link-inline font-medium"
          >noch einmal versuchen</NuxtLink>
          oder
          <ExternalLink
            :href="BUND_ADDRESSES.ris.href"
            class="link-inline font-medium"
          >im RIS nachsehen</ExternalLink>.
        </GapNote>

        <!-- Always the box (22.10.2026): a list that vanished when empty
             would take the control that could fill it with it. For the
             same reason the loading state stands inside it (`#state`)
             rather than in its place. -->
        <EntryList :entries="visibleOpenRows" :state="openState" :heading-level="4" class="mt-4" @retry="refresh()">
          <template #header>
            <!-- The topics (03.12.2026, `TopicChips`): the list's
                 button, its panel open from the start — a tick box per
                 topic of the open drafts, each with the rows it holds;
                 this box narrows in place. Folded, the button still names
                 the choice. What the choice cannot hold stands under it,
                 one sentence per gap and open or folded alike, as on the
                 list: the rows of other kinds, the topics not at hand
                 (the rows then unfiltered), the drafts whose topics could
                 not be read. -->
            <TopicChips v-if="topicChips.length" v-model="chosenTopics" :options="topicChips" start-open />
            <GapNote v-if="topicApplies" :text="TOPIC_SCOPE_DE" class="text-sm text-ink-muted" />
            <GapNote v-if="topicApplies && data && !topicsAtHand" kind="unavailable" class="text-sm text-ink-muted">
              {{ TOPIC_DE.unavailable.before }}<span class="font-medium">{{ TOPIC_DE.unavailable.strong }}</span>{{ TOPIC_DE.unavailable.after }}
            </GapNote>
            <GapNote v-if="topicUnknown" :text="topicUnknown" class="text-sm text-ink-muted" />
          </template>
          <!-- Until 12.11.2026 the list waited here for every half, because
               the RIS rows sort in between the others by Frist and a list
               drawn from one half reorders when they come. On the server
               that wait was the page's delivery time, so the
               Ministerialentwürfe stand now, and the half on its way
               is said under the box (`openPendingLine`). The skeleton
               stays where nothing could stand yet — never „keine offen". -->
          <template #empty>
            <!-- A choice no open draft carries (03.12.2026): said, never an
                 empty box — and only while the topics are at hand. -->
            <div v-if="openTopicsEmpty" class="p-4">
              <EmptyState :title="openTopicsEmpty" />
            </div>
            <!-- The no-open moment is exactly the moment to subscribe. Said
                 only when the RIS half is known to be empty too — with it
                 missing this would be a claim the page cannot make. -->
            <div v-else-if="!topicApplies && risOnly" class="p-4">
              <EmptyState :title="HOME_LIST_DE.bundOpenEmpty" :description="HOME_LIST_DE.openEmptyNext">
                <!-- The header's own links (`SubscribeLinks`) rather than a
                     second set built here: one wording for the same ways
                     to follow, wherever they stand. -->
                <div>
                  <SubscribeLinks />
                </div>
              </EmptyState>
            </div>
          </template>
        </EntryList>
        <!-- UNDER the box, not above it (12.11.2026): the line goes when the
             rows come, and above the list it would pull the list up with it. -->
        <p v-if="openPendingLine && !openWaiting" class="mt-2 text-sm text-ink-muted">
          {{ openPendingLine }}
        </p>
      </div>

      <!-- THE LÄNDER'S OPEN LIST (10.12.2026): the Bund's box's grammar,
           for the Länder in view — all nine unless the reader narrows
           them in the box's head (`SourceChips laender-only`). Its link
           and number follow the door's rule (`laenderDoorHead`). -->
      <div class="mt-12">
        <ListHeader
          id="open-laender"
          :level="3"
          :to="laenderHead.href"
          :noun="laenderHead.noun"
          :total="laenderHead.total"
          :visible="visibleLaenderRows.length"
        >
          {{ LEVEL_PAGE_NAME_DE[LAENDER_PATH] }}
        </ListHeader>
        <!-- A Land in view that could not be read, named with the way to
             its own list: its rows are missing, and the list must not
             read as if that Land had nothing open. -->
        <!-- A failed request while earlier rows still stand: said above
             them, so they do not read as the answer. Without rows the
             box itself says it (`#empty`). -->
        <LaenderFailedNote
          v-if="laenderState === 'failed' && visibleLaenderRows.length"
          :laender="inView"
          :retrying="laenderRetrying"
          class="mt-2 text-sm text-ink-muted"
          @retry="refreshLaender()"
        />
        <GapNote v-for="s in unreadableLaender" :key="s.land" :kind="s.state" class="mt-2 text-sm text-ink-muted">
          {{ LAND_NAME[s.land] }}<template v-if="s.listUrl"> –
            <ExternalLink :href="s.listUrl" class="link-inline font-medium">beim Land nachsehen</ExternalLink></template>.
        </GapNote>
        <EntryList :entries="visibleLaenderRows" :state="laenderBoxState" :heading-level="4" class="mt-4" @retry="refreshLaender()">
          <template #header>
            <SourceChips laender-only :counts="laenderCounts" />
            <!-- The Länder in view this list does not hold in full
                 (`landsIncompleteFor`, `laufend`). -->
            <LandCoverageNote :lands="inView" where="laufend" />
          </template>
          <template #empty>
            <!-- The request failed as a whole (06.12.2026): one sentence
                 with the way to ask again, not one per Land — no Land's
                 state is known then. -->
            <LaenderFailedNote
              v-if="laenderState === 'failed'"
              :laender="inView"
              :retrying="laenderRetrying"
              class="p-4 text-sm text-ink-muted"
              @retry="refreshLaender()"
            />
            <!-- None open, in words true for the Länder in view; where
                 some could not be read, of the others. -->
            <div v-else-if="laenderEmpty" class="p-4">
              <EmptyState :title="laenderEmpty" :description="HOME_LIST_DE.openEmptyNext">
                <div>
                  <SubscribeLinks />
                </div>
              </EmptyState>
            </div>
          </template>
        </EntryList>
      </div>
      <!-- NO credit line of its own (03.10.2026, tried and removed within
           the hour): nothing here is a document and nothing shown is marked
           or classified by us, so the page has no per-section claim to
           make. The per-block lines are the draft page's grammar, where the
           publisher differs per section and our own marking must survive a
           screenshot; here the footer's „Quellen und Lizenzen" link
           (`/quellen`) is the page's attribution — CC BY 4.0 § 3 a (2)
           allows a link to the page carrying it. -->
      <p class="mt-10">
        <NuxtLink :to="HOME_DE.wegeLink.href" class="tap-target text-sm font-medium link-quiet">
          {{ HOME_DE.wegeLink.label }} →
        </NuxtLink>
      </p>
    </section>
  </div>
</template>
