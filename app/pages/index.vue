<script setup lang="ts">
import type {
  AnliegenListResponse,
  DashboardEnacted,
  DashboardLaender,
  DashboardOutcomes,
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
import { BUND_DRAFTS_PATH } from '#shared/utils/levelPaths'
import { BUND_ADDRESSES } from '#shared/utils/quellenAdressen'
import { HOME_LIST_LENGTH, compareRowsByFrist, draftRows } from '#shared/utils/draftOrder'
import { viewOfDraft, viewOfLand, viewOfOutcome, viewOfRow } from '~/utils/entryView'
import { gpWindow } from '#shared/utils/gp'
import { MAX_LIST_QUERY_CHARS } from '#shared/utils/queryParams'
import { SEARCH_DE } from '~/utils/siteSearch'
import { halfState, pendingHalvesLine } from '~/utils/draftFilters'
import { blockStateLine, settledCount } from '~/utils/lateBlocks'
import { useLateFetch } from '~/composables/useLateFetch'
import { LIST_STATE_DE, type ListBoxStatus } from '~/utils/listState'
import {
  HOME_DE,
  HOME_LIST_DE,
  LAENDER_RANKED_GAP_DE,
  anliegenDoorAnswer,
  euActsAnswer,
  euActsCountOf,
  homeDoorGroups,
  homeFollowGroups,
  homeFollowItemOf,
  laenderEnactedEmptyDe,
  laenderEnactedHref,
  laenderEnactedLineDe,
  laenderNotToBgblDe,
  laenderToBgbl,
  laenderDoorHead,
  laenderInView,
  laenderOpenCounts,
  laenderOpenEmptyDe,
  openDoorHref,
  openDraftsUnder,
  openTopicsEmptyDe,
  doorStatus,
  eciDoorAnswer,
  fensterDoorAnswer,
  parlamentDoorAnswer,
  type DoorAnswer,
  type DoorId,
  type EuActsCount,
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

/* Both fetches are started here and awaited below, so they overlap instead
 * of queueing: the outcomes endpoint shares its cached leaves with
 * /api/dashboard, and awaiting them one after the other would add its
 * latency to the page's instead of hiding inside it.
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

/* Server-rendered on purpose. This section IS the product's point
 * (mechanism 1: shelving visible, mechanism 3: wins equally visible), and
 * client-only kept it out of the SSR HTML entirely — invisible to crawlers
 * and shared previews, absent without JS, and a "Verläufe werden geladen …"
 * flash for everyone else, on the one section the homepage exists for.
 *
 * What this replaces: "resolving the outcome pool can hit ~24 cold upstream
 * fetches — that must never block the first paint." Measured 2026-09-07
 * against a cleared cache: the fan-out is parallel (Promise.all over the
 * pool, then the RV leg), one Gegenstand costs ~100 ms, and the endpoint
 * answers in 0.41 s fully cold — extension probe included — and 5 ms warm.
 * The request count was never the latency.
 *
 * Since 12.11.2026 the server's deadline (`useLateFetch`) is what keeps
 * that judgement safe if upstream turns slow, and the `timeout` is the
 * BROWSER's budget. It was 4 s while it guarded the server's render; in the
 * browser nothing waits for it any more, and this is the block that shows
 * the wins beside the shelving — it must not fall silent because a cold
 * cache took five seconds. 10 s, then the failure is said under the list.
 * No automatic retry beyond the one after hydration — during a real
 * upstream outage that would add one uncached fan-out per visitor and
 * change nothing. */
const outcomesFetch = useLateFetch<DashboardOutcomes>('/api/dashboard/outcomes', () => ({}), {
  timeout: 10000,
  key: 'home',
})

/* The end of the chain, read from the Vorlage side. Server-rendered
 * for the same reason as the outcomes above it: this is the section that
 * shows participation arriving somewhere, and it may not depend on
 * JavaScript. Measured cold on 2026-09-18: 0.93 s for the whole endpoint —
 * one list-101 call plus 30 parallel Gegenstand fetches at 0.54 s — and
 * 14 ms warm, so the 4 s budget is a guard, not a plan. Since 12.11.2026
 * the server waits two seconds at most (`useLateFetch`), and the browser's
 * budget is the outcomes' 10 s, for their reason: the end of the chain is
 * the other half of what the page promises. */
const enactedFetch = useLateFetch<DashboardEnacted>('/api/dashboard/enacted', () => ({}), {
  timeout: 10000,
  key: 'home',
})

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
 * of the period carry out, with the number `/eu-recht` states for that list. The
 * answer holds a few hundred acts; the homepage keeps its count only
 * (`transform`, run where the request is made, so the payload carries
 * `EuActsCount`), under a key of its own that never meets `/eu-recht`'s request.
 * The EU's budget, 20 s, as its two doors. */
const euActsFetch = useLateFetch<EuActsCount, EuActsResponse>('/api/eu-recht', () => ({}), {
  timeout: 20000,
  key: 'home-eu-akte',
  transform: euActsCountOf,
})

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
 * their own under their level heading, and it holds all nine unless the
 * reader narrows it (`laenderInView`). */
const { laender: chosenLaender } = useSourceChoice()
const inView = computed(() => laenderInView(chosenLaender.value))
const { data: laender, error: laenderError, status: laenderStatus, refresh: refreshLaender } = useLateFetch<LaenderResponse>(
  '/api/laender',
  () => ({}),
  { timeout: 6000, key: 'home' },
)

const { data, error, refresh, status } = await dashboardFetch
const { data: outcomes, error: outcomesError } = await outcomesFetch
const { data: enacted, error: enactedError } = await enactedFetch

/* The Länder's newest Kundmachungen (30.10.2026; their own box since
 * 10.12.2026, asked on every load for the Länder in view). Read over the
 * Bund's Kundmachungen' period, so it is registered after they have
 * settled: the period is part of the key, and the key the server rendered
 * under must be the key the browser hydrates with. When the Kundmachungen
 * missed the server's deadline it asks without a period (the endpoint's
 * default, the running one) and asks again once they arrive. So cold, the
 * server may wait two deadlines (12.11.2026). 0.5 s warm, a cached cut of
 * the lists behind the box's link (`/api/dashboard/laender`). */
const { data: landRecent, error: landRecentError, status: landRecentStatus, refresh: refreshLandRecent } = await useLateFetch<DashboardLaender>(
  '/api/dashboard/laender',
  () => ({ gp: enacted.value?.gp }),
  { timeout: 4000, key: 'home' },
)

/* Where each late block stands (`halfState`): not asked for, on its way,
 * there, or failed — never read from the fetch's `status` (see above). */
const risState = computed(() => halfState(true, risOnly.value, risError.value))
const laenderState = computed(() => halfState(true, laender.value, laenderError.value))
const outcomesState = computed(() => halfState(true, outcomes.value, outcomesError.value))
const enactedState = computed(() => halfState(true, enacted.value, enactedError.value))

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
 * Uncapped it would push the accountability section, which is the reason
 * this page exists, past a third viewport on an ordinary week. What sits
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
const risRetryHref = `${BUND_DRAFTS_PATH}?art=verordnung&status=open`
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
 * The volume ranking, each row with the outcome that belongs to it.
 *
 * Two sources on purpose. The rows come from `/api/dashboard`, which is
 * server-rendered and cheap; the outcomes from the deferred endpoint, which
 * pays upstream fetches for them. So the section renders whole either way,
 * and a row whose Gegenstand could not be read simply carries no chip —
 * never "bisher keine Regierungsvorlage", which would be a claim we did not
 * verify. Open drafts are never in the map by construction: they have no
 * outcome yet, and their Frist block is the right aside for them.
 */
const rankedRows = computed(() => {
  const byKey = new Map(
    (outcomes.value?.rankedOutcomes ?? []).map((o) => [`${o.gp}-${o.inr}`, o]),
  )
  return (data.value?.ranked.items ?? []).map((draft) =>
    viewOfDraft(draft, byKey.get(`${draft.gp}-${draft.inr}`) ?? null),
  )
})

/**
 * Five Vorlagen, and the rest on the Bund's list — no longer three with a
 * „weitere anzeigen" button under them.
 *
 * The section has no Frist to rank by — the door closes with the end of the
 * parliamentary procedure, the Bundesrat's Beschluss — so
 * it cannot be cut by urgency the way the open list is, and it sits between
 * the two halves the page promises. What changed on 18.09.2026 is not the
 * cutting but WHERE THE REST IS: the button grew this page for one reader
 * and left the same rows unreachable for everyone arriving from a shared
 * link. The list exists as a filter now, so the way out is a link like
 * every other section's.
 */
/* The outcomes on their way or failed, said under the ranking
 * (12.11.2026). The rows stand without their chips meanwhile, which claims
 * nothing — but the sentence above them promises „was aus ihnen geworden
 * ist", and the wins must not go missing in silence. Only where a closed
 * row is shown: an open draft has no outcome to wait for. */
const outcomesLine = computed(() =>
  (data.value?.ranked.items ?? []).some((d) => !d.active)
    ? blockStateLine('Was aus den Entwürfen wurde,', 'singular', outcomesState.value)
    : null)

/* Uncapped: the endpoint already delivers `HOME_LIST_LENGTH` rows — the cap
 * sits where the Vorlagen are read from list 101, not here. `?? []` does not
 * tell „nichts kundgemacht" from „nicht abrufbar"; that is done by the two
 * sentences in the template, which still ask `enacted` themselves.
 *
 * The Bund's alone since 10.12.2026: the Länder's newest laws, merged in
 * while a Land was chosen (30.10.2026), stand on the Länder's own lists,
 * where every row is a Land's. */
const enactedEntries = computed(() => (enacted.value?.items ?? []).slice(0, HOME_LIST_LENGTH).map(viewOfOutcome))

/**
 * The Gesetzgebungsperiode each accountability section is counted over,
 * spelled out rather than implied — and read PER SECTION, not once for the
 * page.
 *
 * Until 18.09.2026 the page said it once, in a subline, as „in dieser
 * Gesetzgebungsperiode" — a demonstrative pronoun pointing at nothing the
 * reader can see. It names the period now, and the start date with it: a
 * ranking of counts is a ranking over a window, and the window belongs on
 * screen.
 *
 * Until 25.09.2026 that name came from `data.gp`, the RUNNING period, for
 * both sections at once. From the day a new Gesetzgebungsperiode constitutes
 * itself that is the wrong name for either: each section falls back to the
 * period before on its own condition and at its own moment (the ranking
 * needs five rows and a count above zero, the Kundmachungen need one law),
 * so each carries its own period in its own payload and labels itself from
 * it.
 *
 * Why the scope is not WIDENED — one fallback period, never a merge
 * (measured 2026-09-18): across GP XXVII the top five by Stellungnahmen are
 * 106.184 (COVID-19-Impfpflichtgesetz), 35.296, 19.026, 16.534 and 14.334 —
 * four of them Epidemiegesetz-Novellen. A cross-period ranking is a COVID
 * monument that can never change again and says nothing about what is being
 * decided now; GP XXVIII's largest is 846. The period boundary is what keeps
 * this section alive, and the fallback moves it rather than dissolving it.
 */
const currentGp = computed(() => data.value?.gp ?? null)
const rankedGp = computed(() => data.value?.ranked.gp ?? null)
const enactedGp = computed(() => enacted.value?.gp ?? null)

/* „(seit 24.10.2024)" on the ranking, when the table knows the date.
 *
 * It needs no row added on the day of the Wechsel, and that is worth
 * stating: while the fallback is active the label is the PREVIOUS period,
 * which `GP_STARTS` has had a row for since it ended — and once the new
 * period takes the section over, `gpWindow` returns null for it and the
 * template simply omits the parenthesis until someone adds the row. The
 * page never waits for maintenance and never prints a wrong date. */
const rankedGpStart = computed(() => {
  const from = rankedGp.value ? gpWindow(rankedGp.value)?.from : null
  return from ? formatDateDe(from) : null
})

/* Each section's own answer to „is this the running period?". Both are
 * false in the ordinary case and for the whole life of a period; they turn
 * true only in the weeks after a Wechsel, and independently of each other —
 * measured 2026-09-25, the Kundmachungen of GP XXVIII were 201 days behind
 * the period while its ranking was usable after 83. */
function isFallbackGp(sectionGp: string | null): boolean {
  return !!sectionGp && !!currentGp.value && sectionGp !== currentGp.value
}
const rankedIsFallback = computed(() => isFallbackGp(rankedGp.value))
const enactedIsFallback = computed(() => isFallbackGp(enactedGp.value))

/* The section's one way out points at the filter that shows the same list
 * uncut — and during a fallback that filter needs the period
 * spelled into it, because the list defaults to the RUNNING one and
 * would otherwise answer the link with an empty list. Only during the
 * fallback: in the ordinary case the period is already the default, and the
 * parameter would buy nothing but an active-filter chip on arrival. */
const rankedHref = computed(
  () =>
    `${BUND_DRAFTS_PATH}?art=gesetz&sort=stellungnahmen` +
    (rankedIsFallback.value ? `&gp=${rankedGp.value}` : ''),
)
const enactedHref = computed(
  () => `${BUND_DRAFTS_PATH}?station=bgbl` + (enactedIsFallback.value ? `&gp=${enactedGp.value}` : ''),
)

/* The EU map's window (06.11.2026), the page's last section, went on
 * 14.11.2026: the header navigation is the door to the EU's page (its label
 * „EU" and `/eu` since 10.12.2026; docs/decisions/eu.md). */

const enactedLoading = computed(() => enactedState.value === 'loading')

/**
 * THE LÄNDER'S „ZULETZT GESETZ GEWORDEN" (10.12.2026): the newest
 * Kundmachungen of the Länder in view — the same as in the open list's box
 * (`laenderInView`) — that the monitor follows to the Landesgesetzblatt
 * (`laenderToBgbl`); the two it does not are named once
 * (`laenderNotToBgblDe`), and where no Land in view is followed that far
 * that sentence stands in the rows' place. The rows come newest first over
 * all Länder (`newestPerLand`), so a cut of the filtered list keeps the
 * order. Separate from the Bund's box: the Bund's list stays the Bund's.
 */
const landRecentState = computed(() => halfState(true, landRecent.value, landRecentError.value))
const laenderBgbl = computed(() => laenderToBgbl(inView.value))
const notToBgbl = computed(() => laenderNotToBgblDe(inView.value))
const landEnactedRows = computed(() =>
  (landRecent.value?.enacted ?? []).filter((d) => laenderBgbl.value.includes(d.land)).slice(0, HOME_LIST_LENGTH))
const landEnactedEntries = computed(() => landEnactedRows.value.map(viewOfLand))
/* The Länder of the box that could not be read — one the answer does not
 * name counts as unreadable, never as none promulgated; none is named while
 * the answer is on its way or failed as a whole. */
const unreadableRecent = computed(() => {
  if (landRecentState.value !== 'ready') return []
  return laenderBgbl.value
    .map((land): LandSourceState => landRecent.value?.sources.find((s) => s.land === land) ?? { land, state: 'unavailable', listUrl: '' })
    .filter((s): s is LandSourceState & { state: 'unavailable' | 'unreadable' } => s.state !== 'ok')
})
const landRecentRetrying = computed(() => landRecentStatus.value === 'pending')
const landEnactedBoxState = computed<ListBoxStatus>(() => {
  if (!laenderBgbl.value.length) return null
  if (landRecentState.value === 'loading') return { loading: HOME_LIST_DE.laenderEnactedLoading }
  if (landRecentState.value === 'ready' && !landEnactedRows.value.length && unreadableRecent.value.length === laenderBgbl.value.length) {
    return { failed: { text: LIST_STATE_DE.failed } }
  }
  return null
})
const landEnactedEmpty = computed(() =>
  laenderEnactedEmptyDe(chosenLaender.value, laenderBgbl.value, unreadableRecent.value.map((s) => s.land)))
/* The sentence under the heading names the window the rows were read over:
 * the answer's period, else the Bund's. */
const landEnactedLine = computed(() => laenderEnactedLineDe(
  chosenLaender.value,
  landRecent.value?.gp ?? enactedGp.value ?? currentGp.value,
  landEnactedRows.value.some((d) => d.stage && d.stage !== 'unknown' && d.stage.via === 'suche'),
))
const landEnactedHref = computed(() => laenderEnactedHref(chosenLaender.value, enactedIsFallback.value ? enactedGp.value : null))

/**
 * The doors that are rows (16.11.2026): each with where its block stands
 * (`halfState`) and its answer read by the door's own function — the one
 * its list counts with (`app/utils/doors.ts`).
 */
const { data: secondRound, error: secondRoundError } = secondRoundFetch
const { data: anliegen, error: anliegenError } = anliegenFetch
const { data: fenster, error: fensterError } = fensterFetch
const { data: eci, error: eciError } = eciFetch
type DoorBlock = { data: unknown; error: unknown; answer: DoorAnswer | null }
const doorBlocks: Partial<Record<DoorId, () => DoorBlock>> = {
  parlament: () => ({ data: secondRound.value, error: secondRoundError.value, answer: secondRound.value ? parlamentDoorAnswer(secondRound.value) : null }),
  anliegen: () => ({ data: anliegen.value, error: anliegenError.value, answer: anliegen.value ? anliegenDoorAnswer(anliegen.value) : null }),
  'eu-rueckmeldung': () => ({ data: fenster.value, error: fensterError.value, answer: fenster.value ? fensterDoorAnswer(fenster.value) : null }),
  'eu-buergerinitiative': () => ({ data: eci.value, error: eciError.value, answer: eci.value ? eciDoorAnswer(eci.value) : null }),
}
/* Under the header's level words, top down (10.12.2026, `homeDoorGroups`):
 * the expanded doors are the open lists, drawn by the template; each row
 * has its status. A row opens with a hairline where it is the first of its
 * group or follows an open list, so every row is bounded above and below. */
const doorGroups = computed(() => homeDoorGroups().map((group) => ({
  ...group,
  doors: group.doors.map((door, i) => {
    const block = door.expanded ? undefined : doorBlocks[door.id]?.()
    return {
      door,
      lineAbove: i === 0 || group.doors[i - 1]!.expanded === true,
      afterList: i > 0 && group.doors[i - 1]!.expanded === true,
      status: door.expanded ? null : doorStatus(door, halfState(true, block?.data, block?.error), block?.answer ?? null),
    }
  }),
})))

/* „Was daraus wurde" under the same level words (10.12.2026,
 * `homeFollowGroups`): the EU's row with its status, the lists drawn by the
 * template. */
const { data: euActs, error: euActsError } = euActsFetch
const euActsStatus = computed(() => doorStatus(
  homeFollowItemOf('eu-akte'),
  halfState(true, euActs.value, euActsError.value),
  euActs.value ? euActsAnswer(euActs.value) : null,
))
const followGroups = homeFollowGroups()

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
         European Citizens' Initiative. So it opens with ONE chapter whose
         structure is the doors, the ways of taking part that are open today
         (`/wege` made live, `DOORS` in `app/utils/doors.ts`): the first
         expanded into the open list, the others one row each with what is
         open and the list it leads to. Then ONE chapter for the following,
         the ranking and the newest laws. „Beschlossen, noch nicht
         kundgemacht" stays on the Bund's list; the lists „Jetzt im Parlament"
         and „Anliegen an das Parlament" became door rows.

         BY LEVEL since 10.12.2026: the header names the levels, EU · Bund ·
         Länder, and every list holds one of them. This page is the one place
         that crosses them, so „Jetzt mitreden" is grouped under the header's
         own words, top down, each level a heading with its doors under it;
         the Bund and the Länder each have their open list. „Was daraus
         wurde" is the Bund's. -->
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

    <!-- No gate over the sections since 16.11.2026 (a list shows its frame
         while loading): the open list's box stands at once and holds the
         dashboard's loading line or its failure with „Erneut versuchen"
         (`openState`); the doors' rows stand at once with their loading
         words; „Was daraus wurde" comes with the dashboard's answer. -->
    <section class="page-section" aria-labelledby="act-heading">
      <h2 id="act-heading" class="section-heading">
        {{ HOME_DE.actHeading }}
      </h2>
      <!-- THE LEVELS (10.12.2026): one group per header word, top down, its
           heading plain text in the level's words (`SITE_LEVEL_LABEL_DE`),
           no link — the header already leads to each level. Three steps by
           size and weight: the chapter (serif), the level (`text-xl`
           semibold, ink), the door (`text-lg` semibold). A group is set off
           from the one above it by the space that stood between the open
           list and the door rows, `mt-10`. -->
      <div
        v-for="(group, g) in doorGroups"
        :key="group.level"
        :class="g === 0 ? 'mt-6' : 'mt-10'"
      >
        <h3 :id="`level-${group.level}`" class="text-xl font-semibold text-ink">
          {{ group.label }}
        </h3>
        <!-- The doors are a list: one item per way of taking part (16.11.2026),
             the open lists expanded, the others one row each. -->
        <ul role="list" class="mt-3">
          <template v-for="item in group.doors" :key="item.door.id">
            <!-- THE BUND'S OPEN LIST. ONE list, because the question is one:
                 "was läuft gerade, wo kann ich noch mitreden?". Which official
                 register happens to carry a record is plumbing, and plumbing does
                 not belong in the page skeleton — it belongs on the row, which is
                 why both row kinds lead their meta line with the type word.

                 The split cost the page its deadline order: on 17.09.2026 the
                 first row was a Frist ending on the 21st while a Verordnung ended
                 that same day, below a second heading. Urgency is the one thing
                 two lists cannot preserve.

                 The door's label is the list's heading (16.11.2026); it was
                 „Jetzt in Begutachtung", a stage, under a chapter of its own. -->
            <li v-if="item.door.id === 'begutachtung'">
              <ListHeader
                :id="`door-${item.door.id}`"
                :level="4"
                :to="openListHref"
                noun="offenen Entwürfe"
                :total="openState ? undefined : openTotal"
                :visible="visibleOpenRows.length"
              >
                {{ item.door.label }}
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
              <EntryList :entries="visibleOpenRows" :state="openState" :heading-level="5" class="mt-4" @retry="refresh()">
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
            </li>

            <!-- THE LÄNDER'S OPEN LIST (10.12.2026): the Bund's box's grammar,
                 for the Länder in view — all nine unless the reader narrows
                 them in the box's head (`SourceChips laender-only`). Its link
                 and number follow the door's rule (`laenderDoorHead`). -->
            <li v-if="item.door.id === 'laender-begutachtung'">
              <ListHeader
                :id="`door-${item.door.id}`"
                :level="4"
                :to="laenderHead.href"
                :noun="laenderHead.noun"
                :total="laenderHead.total"
                :visible="visibleLaenderRows.length"
              >
                {{ item.door.label }}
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
              <EntryList :entries="visibleLaenderRows" :state="laenderBoxState" :heading-level="5" class="mt-4" @retry="refreshLaender()">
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
            </li>

            <!-- The other doors, one row each (16.11.2026, `DoorRow`). -->
            <DoorRow
              v-if="item.status"
              :label="item.door.label"
              :href="item.door.href"
              :note="item.door.note"
              :status="item.status"
              :class="[item.lineAbove && 'border-t', item.afterList && 'mt-10']"
            />
          </template>
        </ul>
      </div>
      <p class="mt-4">
        <NuxtLink :to="HOME_DE.wegeLink.href" class="tap-target text-sm font-medium link-quiet">
          {{ HOME_DE.wegeLink.label }} →
        </NuxtLink>
      </p>
    </section>

    <!-- WHAT BECAME OF IT (16.11.2026): one chapter for the following.
         BY LEVEL since 10.12.2026 (maintainer), in the grammar of „Jetzt
         mitreden": the EU's one row to the acts drafts carry out, the Bund's
         newest laws and ranking, the Länder's newest laws without a ranking
         (`homeFollowGroups`). -->
    <section v-if="data" class="page-section" aria-labelledby="follow-heading">
      <h2 id="follow-heading" class="section-heading">
        {{ HOME_DE.followHeading }}
      </h2>
      <div
        v-for="(group, g) in followGroups"
        :key="group.level"
        :class="g === 0 ? 'mt-6' : 'mt-10'"
      >
        <h3 :id="`follow-level-${group.level}`" class="text-xl font-semibold text-ink">
          {{ group.label }}
        </h3>
        <ul role="list" class="mt-3">
          <template v-for="item in group.items" :key="item.id">
            <!-- THE EU (10.12.2026): one row in the doors' grammar to the
                 acts the drafts of this period carry out, with the number
                 `/eu-recht` states for that list (`euActsAnswer`). Counts of drafts
                 that carry out an act, never of acts not carried out
                 (docs/decisions/eu.md, D6). -->
            <DoorRow
              v-if="item.id === 'eu-akte'"
              :label="item.label"
              :href="item.href!"
              :status="euActsStatus"
              class="border-t"
            />
            <li v-if="item.id === 'bund-kundgemacht'">
              <!-- The chapter opens with the end of the chain since 17.11.2026
                   (maintainer): participation that arrived somewhere, and the part
                   of „Was daraus wurde" that changes, after every plenary week,
                   where the ranking below spans the whole period. What stood here
                   until 18.09.2026 was the most recently CLOSED Begutachtungen —
                   four rows whose chip said "bisher keine Regierungsvorlage"
                   because they were two weeks old and the median wait is 40 days.
                   Predictable from the date beside it is not an outcome. The
                   shelving half has not left the page; it sits below, on the rows
                   where the wait has become evidence. -->

              <!-- This link pointed at „?status=closed" because the filter „im
                   Bundesgesetzblatt" did not exist: it would have needed a station
                   per row, which was a work package rather than a link.
                   The station map exists since 18.09.2026, so the link now
                   points at exactly the set the heading names. Still without a
                   number: the section shows the newest Kundmachungen, and a number
                   beside it would be the number of all of them. -->
              <ListHeader
                id="enacted-heading"
                :level="4"
                :to="enactedHref"
                :noun="HOME_LIST_DE.enactedNoun"
              >
                {{ item.label }}
              </ListHeader>
              <!-- „… – aus welcher Begutachtung" stood in the heading until
                   18.09.2026 and was a duplicate twice over: the sentence below
                   says it in full, and every row names its Ministerialentwurf.
                   The heading states what the section is, the rows answer it.

                   The rhythm said out loud, because it is the section's one
                   surprise: this list can stand still for two months and then
                   turn over almost completely. Better read as the institution's
                   calendar than as a stale page. -->
              <!-- The Blöcke sentence explains why nothing moves here for weeks,
                   and it is the wrong explanation during a fallback: then the list
                   stands still because the period it belongs to is over. So the
                   fallback replaces it rather than adding to it — one reason per
                   state, and the true one. -->
              <p class="mt-2 text-sm text-ink-secondary">
                <template v-if="enactedIsFallback">Aus der {{ currentGp }}.
                  Gesetzgebungsperiode ist noch kein Entwurf kundgemacht. Hier stehen
                  deshalb die jüngsten Kundmachungen im Bundesgesetzblatt aus der
                  {{ enactedGp }}. Gesetzgebungsperiode – und die Begutachtung, aus der
                  sie hervorgegangen sind.</template>
                <template v-else>Die jüngsten Kundmachungen im Bundesgesetzblatt aus der
                  <template v-if="enactedGp">{{ enactedGp }}. </template>Gesetzgebungsperiode
                  – und die Begutachtung, aus der sie hervorgegangen sind. Der
                  Nationalrat beschließt in Blöcken: zwischen zwei Plenarwochen ändert
                  sich hier nichts.</template>
              </p>
              <!-- Same row and the same chip as the ranking below: the object
                   is the Begutachtung, and what became of it goes in the aside.

                   ALWAYS THE BOX (30.10.2026): the skeleton and both silences
                   stand inside it. -->
              <EntryList :entries="enactedEntries" :heading-level="5" :state="!enactedEntries.length && enactedLoading ? { loading: HOME_LIST_DE.enactedLoading } : null" class="mt-4">
                <template #empty>
                  <!-- Two different silences, said differently: nothing promulgated
                       yet is a fact about the period, an unreachable endpoint is a
                       fact about us. -->
                  <!-- Reached only when the period before has nothing either — the
                       fallback has already run by the time the page sees this. It
                       names the period rather than saying „dieser":
                       a demonstrative here points at nothing the reader
                       can see, and now there are two periods it could mean. -->
                  <p v-if="enacted" class="p-4 text-sm text-ink-muted">
                    Aus der <template v-if="enactedGp">{{ enactedGp }}. </template>Gesetzgebungsperiode
                    ist bisher kein Entwurf im Bundesgesetzblatt kundgemacht worden.
                  </p>
                  <GapNote v-else kind="unavailable" text="die Kundmachungen." class="p-4 text-sm text-ink-muted" />
                </template>
              </EntryList>
            </li>

            <li v-if="item.id === 'bund-mitgeredet' && rankedRows.length" class="mt-12">
              <!-- Below the newest laws since 17.11.2026 (maintainer): it spans the
                   whole period and barely moves between visits. These five rows
                   carry change and standstill with the stakes attached: 707
                   Stellungnahmen that became a Gesetz, 616 that have been waiting
                   since Oktober 2025. Ordered by participation, never by outcome:
                   Nachverfolgung, kein Punktestand. Until 17.11.2026 it opened the
                   chapter, because the list then below it was four rows of
                   „bisher keine Regierungsvorlage" (ME→RV latency, not shelving);
                   that list became the newest laws on 18.09.2026, and the reason
                   went with it. -->
              <!-- The link continues the ranking rather than pointing at the pool
                   it was drawn from: `?sort=stellungnahmen` is the same order,
                   uncut, and `?art=gesetz` keeps the Verordnungen out, which
                   the sort cannot speak about — a draft without a Gegenstand has
                   no Stellungnahmen count and never will. The count is
                   the GP's Ministerialentwürfe: the ranked rows behind the link,
                   ahead of the few law drafts without a Gegenstand that stand
                   unranked after them since 23.10.2026. -->
              <ListHeader
                id="ranked-heading"
                :level="4"
                :to="rankedHref"
                noun="Ministerialentwürfe"
                :total="data.ranked.total"
                :visible="rankedRows.length"
              >
                {{ item.label }}
              </ListHeader>
              <!-- „… – und was daraus wurde" left the heading on 18.09.2026, for
                   the reason the section below it lost its second half: the
                   sentence under the heading says it, and the outcome sits as a
                   chip on every closed row. What made this section stop being a
                   leaderboard was never the heading — it was the chips. -->
              <!-- Volumetric, not "gerade": the ranking spans the whole GP,
                   open and closed — the Frist line under each count says which
                   is which. -->
              <!-- The fallback says itself, in its own sentence and BEFORE the
                   claim it qualifies. Naming the period inside the
                   existing sentence would have been enough to be accurate and not
                   enough to be read: „der XXVIII." where the reader expects
                   „XXIX." is a single changed numeral in the middle of a line.
                   The reason goes first, then the ordinary sentence with the
                   ordinary period in it. -->
              <p class="mt-2 text-sm text-ink-secondary">
                <template v-if="rankedIsFallback">Die {{ currentGp }}. Gesetzgebungsperiode
                  hat dafür noch zu wenige Begutachtungen. Hier stehen deshalb die
                  Entwürfe</template><template v-else>Die Entwürfe</template> mit den
                meisten Stellungnahmen der
                <template v-if="rankedGp">{{ rankedGp }}. </template>Gesetzgebungsperiode<template
                  v-if="rankedGpStart"
                > (seit {{ rankedGpStart }})</template> – offene und abgeschlossene – und
                daneben, was aus ihnen geworden ist.
              </p>
              <!-- The same anatomy as everywhere, and here that is the point: the
                   number that is ranked by stands in THE SAME column as in every
                   other section, and the outcome beside it rather than in its place.

                   Until 18.09.2026 this section promoted the number into the
                   right-hand slot and thereby EVICTED the outcome. But „846
                   Stellungnahmen → Bisher keine Regierungsvorlage" IS the tracking;
                   the pair is the statement, not the number alone (what stopped
                   this section being a leaderboard were the
                   chips). A ranked list shows its key by ORDER — the number needs
                   alignment, not enlargement. An ordered list, because the order
                   carries meaning here. -->
              <EntryList :entries="rankedRows" ordered :heading-level="5" class="mt-4" />
              <p v-if="outcomesLine" class="mt-2 text-sm text-ink-muted">
                {{ outcomesLine }}
              </p>
            </li>

            <!-- THE LÄNDER (10.12.2026): their newest Kundmachungen, for the
                 Länder in view of the open list's box, whose chooser stands
                 here too — a control stands at what it changes, and the two
                 boxes share one choice. -->
            <li v-if="item.id === 'laender-kundgemacht'">
              <ListHeader
                id="laender-enacted-heading"
                :level="4"
                :to="landEnactedHref"
                :noun="HOME_LIST_DE.enactedNoun"
              >
                {{ item.label }}
              </ListHeader>
              <p class="mt-2 text-sm text-ink-secondary">
                {{ landEnactedLine }}
              </p>
              <!-- The request failed while earlier rows still stand: said above
                   them. Without rows the box says it (`#empty`). -->
              <LaenderFailedNote
                v-if="landRecentState === 'failed' && landEnactedEntries.length"
                :laender="laenderBgbl"
                :retrying="landRecentRetrying"
                what="Kundmachungen"
                class="mt-2 text-sm text-ink-muted"
                @retry="refreshLandRecent()"
              />
              <!-- A Land that could not be read is named: its rows are missing,
                   and the box must not read as if it had promulgated nothing. -->
              <GapNote v-for="s in unreadableRecent" :key="s.land" :kind="s.state" class="mt-2 text-sm text-ink-muted">
                {{ LAND_NAME[s.land] }}<template v-if="s.listUrl"> –
                  <ExternalLink :href="s.listUrl" class="link-inline font-medium">beim Land nachsehen</ExternalLink></template>.
              </GapNote>
              <EntryList :entries="landEnactedEntries" :heading-level="5" :state="landEnactedBoxState" class="mt-4" @retry="refreshLandRecent()">
                <template #header>
                  <!-- The same choice as the open list's (`useSourceChoice`), no
                       counts: a Land's rows here are capped, a count would say
                       nothing. Niederösterreich and Vorarlberg stay ordinary
                       chips — an unavailable chip ignores presses, and a Land
                       ticked above must be unticked here too; the sentence
                       below names them. -->
                  <SourceChips laender-only />
                  <GapNote v-if="notToBgbl && laenderBgbl.length" :text="notToBgbl" class="text-sm text-ink-muted" />
                  <LandCoverageNote :lands="laenderBgbl" where="kundgemacht" />
                </template>
                <template #empty>
                  <!-- No Land in view is followed that far: the reason in the
                       rows' place, never an empty box. -->
                  <GapNote v-if="!laenderBgbl.length && notToBgbl" :text="notToBgbl" class="p-4 text-sm text-ink-muted" />
                  <LaenderFailedNote
                    v-else-if="landRecentState === 'failed'"
                    :laender="laenderBgbl"
                    :retrying="landRecentRetrying"
                    what="Kundmachungen"
                    class="p-4 text-sm text-ink-muted"
                    @retry="refreshLandRecent()"
                  />
                  <p v-else-if="landEnactedEmpty" class="p-4 text-sm text-ink-muted">
                    {{ landEnactedEmpty }}
                  </p>
                </template>
              </EntryList>
              <!-- No ranking for the Länder, and why, once (10.12.2026). -->
              <GapNote :text="LAENDER_RANKED_GAP_DE" class="mt-4 text-sm text-ink-muted" />
            </li>
          </template>
        </ul>
      </div>

      <!-- NO credit line of its own (03.10.2026, tried and removed within
           the hour): nothing here is a document and nothing shown is marked
           or classified by us, so the page has no per-section claim to
           make. The per-block lines are the draft page's grammar, where the
           publisher differs per section and our own marking must survive a
           screenshot; here the footer's „Quellen und Lizenzen" link
           (`/quellen`) is the page's attribution — CC BY 4.0 § 3 a (2)
           allows a link to the page carrying it. -->
    </section>
  </div>
</template>
