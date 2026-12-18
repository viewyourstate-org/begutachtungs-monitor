<script setup lang="ts">
/**
 * „Bund" (10.12.2026): the Bund's own page. It names the level's lists,
 * each with its sentence and three rows, in three blocks (11.12.2026):
 * „Stellung nehmen" with its stations as sub-headings, „Begutachtung" (the
 * open drafts that end next, Ministerialentwürfe and the RIS
 * Verordnungsentwürfe together, `draftRows`, `compareRowsByFrist`),
 * „Regierungsvorlage" and „Parlament" (the first rows of the list's two
 * Parliament tabs under „Stellungnahme möglich", `parlamentTabPreview`);
 * „Anliegen unterstützen", three open ones in the list's own order; and
 * „Was aus den Entwürfen wurde", the two lists that stood under „Was daraus
 * wurde" on the homepage until 10.12.2026: „Zuletzt Gesetz geworden", the
 * newest Kundmachungen, and „Wo am meisten mitgeredet wurde", the period's
 * drafts by Stellungnahmen with their outcomes. Words and rules:
 * `app/utils/levelPages.ts`.
 *
 * The rows are the lists' own (`EntryList` with its column line), as
 * approved. Every block asks through `useLateFetch` under this page's key,
 * so the server waits two seconds at most for a cold source.
 */
import type {
  AnliegenListResponse,
  AntraegeResponse,
  DashboardEnacted,
  DashboardOutcomes,
  DashboardPayload,
  DashboardSecondRound,
  DraftsResponse,
  RisConsultation,
  RisConsultationsResponse,
} from '#shared/types'
import { compareRowsByFrist, draftRows } from '#shared/utils/draftOrder'
import { SITE_LEVEL_LABEL_DE } from '#shared/utils/levelPaths'
import { todayIso } from '#shared/utils/format'
import { governingGpOf, governingKlubsOf } from '#shared/utils/governingKlubs'
import { useLateFetch } from '~/composables/useLateFetch'
import { halfState } from '~/utils/draftFilters'
import { viewOfOutcome, viewOfRow, type EntryView } from '~/utils/entryView'
import {
  BUND_BLOCKS_DE,
  LEVEL_BUDGET_MS,
  LEVEL_PAGES_DE,
  LEVEL_PREVIEW_ROWS,
  anliegenPreview,
  bundDashboardPreviewOf,
  bundEnactedBoxState,
  bundEnactedEmptyDe,
  bundEnactedHref,
  bundEnactedLineDe,
  bundOpenBoxState,
  bundOpenTotal,
  enactedPreviewOf,
  meAtTabOf,
  openAntraegeOf,
  openMotionsPreview,
  parlamentTabPreview,
  previewBoxState,
  previewTotal,
  rankedHref,
  rankedLineDe,
  rankedBoxState,
  rankedOutcomesLine,
  rankedRowsView,
  risPreviewOf,
  stellungTopicsOf,
  vorlagenAtTabsOf,
  type BundDashboardPreview,
  type LevelPreview,
  type MeAtTab,
  type OpenAntraege,
  type OpenPreview,
  type ParlamentSources,
  type ParlamentTab,
  type VorlagenAtTabs,
} from '~/utils/levelPages'

const DE = LEVEL_PAGES_DE.bund
const STELLUNG = BUND_BLOCKS_DE.stellung
const DRAFTS = BUND_BLOCKS_DE.drafts
const PARLAMENT = BUND_BLOCKS_DE.parlament
const MOTIONS = BUND_BLOCKS_DE.motions
const PARLAMENT_TABS: readonly ParlamentTab[] = ['rv', 'parlament']
const ANLIEGEN = BUND_BLOCKS_DE.anliegen
const ENACTED = BUND_BLOCKS_DE.enacted
const RANKED = BUND_BLOCKS_DE.ranked
const OUTCOMES = BUND_BLOCKS_DE.outcomes

usePageSeo({ title: DE.searchTitle, description: DE.description })

/* The dashboard's answer: the open Ministerialentwürfe's first rows and
 * their number, the running period and the ranking's first rows, nothing
 * else (`transform`). */
const ministerial = useLateFetch<BundDashboardPreview, DashboardPayload>('/api/dashboard', () => ({}), {
  timeout: LEVEL_BUDGET_MS['/api/dashboard'],
  key: 'level-bund',
  transform: bundDashboardPreviewOf,
})
/* The RIS half, the homepage's request with its budget: its first rows and their number. */
const ris = useLateFetch<OpenPreview<RisConsultation>, RisConsultationsResponse>('/api/ris-drafts', () => ({ status: 'open' }), {
  timeout: LEVEL_BUDGET_MS['/api/ris-drafts'],
  key: 'level-bund',
  transform: risPreviewOf,
})
/* „Stellung nehmen im Parlament": the sources of the list's two Parliament
 * tabs under „Stellungnahme möglich" (`ParlamentSources`). The
 * Ministerialentwürfe per tab, as the list asks for them (the server places
 * a draft at its station); the Vorlagen open for a Stellungnahme; the
 * Initiativanträge. Each keeps what the tabs need. */
const meAt = (station: ParlamentTab) => useLateFetch<MeAtTab, DraftsResponse>('/api/drafts', () => ({ status: 'open', station }), {
  timeout: LEVEL_BUDGET_MS['/api/drafts'],
  key: 'level-bund',
  transform: (r) => meAtTabOf(r, station),
})
const meRv = meAt('rv')
const meParlament = meAt('parlament')
const secondRound = useLateFetch<VorlagenAtTabs, DashboardSecondRound>('/api/dashboard/zweite-runde', () => ({}), {
  timeout: LEVEL_BUDGET_MS['/api/dashboard/zweite-runde'],
  key: 'level-bund',
  transform: vorlagenAtTabsOf,
})
const antraege = useLateFetch<OpenAntraege, AntraegeResponse>('/api/antraege', () => ({}), {
  timeout: LEVEL_BUDGET_MS['/api/antraege'],
  key: 'level-bund',
  transform: openAntraegeOf,
})
/* The Anliegen: lists and records together. */
const anliegen = useLateFetch<LevelPreview<EntryView>, AnliegenListResponse>('/api/anliegen', () => ({}), {
  timeout: LEVEL_BUDGET_MS['/api/anliegen'],
  key: 'level-bund',
  transform: anliegenPreview,
})
/* The newest Kundmachungen: the period and the rows shown. */
const enacted = useLateFetch<DashboardEnacted>('/api/dashboard/enacted', () => ({}), {
  timeout: LEVEL_BUDGET_MS['/api/dashboard/enacted'],
  key: 'level-bund',
  transform: enactedPreviewOf,
})
/* The ranking's outcomes: an upstream fan-out of its own, so the rows
 * stand without their chips while it is on its way. */
const outcomes = useLateFetch<DashboardOutcomes>('/api/dashboard/outcomes', () => ({}), {
  timeout: LEVEL_BUDGET_MS['/api/dashboard/outcomes'],
  key: 'level-bund',
})

/* THE OPEN DRAFTS. */
const meState = computed(() => halfState(true, ministerial.data.value, ministerial.error.value))
const risState = computed(() => halfState(true, ris.data.value, ris.error.value))
const openRows = computed(() => draftRows(ministerial.data.value?.open.first ?? [], ris.data.value?.first ?? []).sort(compareRowsByFrist))
const openShown = computed(() => openRows.value.slice(0, LEVEL_PREVIEW_ROWS).map(viewOfRow))
/* No number in the heading while the box stands in its loading or failure words. */
const openState = computed(() => bundOpenBoxState(meState.value, risState.value, openShown.value.length))
/* The number waits for both halves; the homepage's row states the same
 * one (`bundOpenTotal`). */
const openTotal = computed(() => bundOpenTotal(meState.value, risState.value, ministerial.data.value?.open.count ?? 0, ris.data.value?.count ?? 0))

/* „STELLUNG NEHMEN IM PARLAMENT": each tab's first rows, no figure. */
const meOf = { rv: meRv, parlament: meParlament }
function parlamentSources(tab: ParlamentTab): ParlamentSources {
  const me = meOf[tab]
  return {
    me: { state: halfState(true, me.data.value, me.error.value), data: me.data.value ?? null },
    vorlagen: { state: halfState(true, secondRound.data.value, secondRound.error.value), data: secondRound.data.value ?? null },
    antraege: { state: halfState(true, antraege.data.value, antraege.error.value), data: antraege.data.value ?? null },
  }
}
/* The topics of „Stellung nehmen" (15.12.2026): every station's rows, each once. */
const stellungTopics = computed(() => stellungTopicsOf({
  begutachtung: { state: meState.value, data: ministerial.data.value?.topics ?? null },
  meRv: { state: halfState(true, meRv.data.value, meRv.error.value), data: meRv.data.value?.topics ?? null },
  meParlament: { state: halfState(true, meParlament.data.value, meParlament.error.value), data: meParlament.data.value?.topics ?? null },
  vorlagen: { state: halfState(true, secondRound.data.value, secondRound.error.value), data: secondRound.data.value ?? null },
  antraege: { state: halfState(true, antraege.data.value, antraege.error.value), data: antraege.data.value ?? null },
}))
const parlamentTabs = computed(() => PARLAMENT_TABS.map((tab) => ({ tab, de: PARLAMENT.tabs[tab], preview: parlamentTabPreview(tab, parlamentSources(tab)) })))
/* „OFFENE ANTRÄGE VON … UND DER AUSSCHÜSSE" (17.12.2026): the governing
 * Klubs of the running period — the one place the government's table is
 * read (18.12.2026): it only chooses the set the block and its link collect —, by the Anträge's answer once it is there and
 * by the calendar's day before it (`governingGpOf`), so the heading stands from the first paint. A period the
 * configuration holds no Klubs for keeps the committees' motions and says
 * why the Klubs' are missing (`BUND_BLOCKS_DE.motions.unconfigured`). */
const motionsKlubs = computed(() => governingKlubsOf(governingGpOf({ answered: antraege.data.value?.gp, today: todayIso() })))
const motions = computed(() => {
  const klubs = motionsKlubs.value
  return {
    klubs,
    preview: openMotionsPreview(klubs, {
      vorlagen: { state: halfState(true, secondRound.data.value, secondRound.error.value), data: secondRound.data.value ?? null },
      antraege: { state: halfState(true, antraege.data.value, antraege.error.value), data: antraege.data.value ?? null },
      me: [meRv, meParlament].map((me) => ({ state: halfState(true, me.data.value, me.error.value), data: me.data.value ?? null })),
    }),
  }
})
function retryMotions() {
  if (ministerial.error.value) ministerial.refresh()
  if (meRv.error.value) meRv.refresh()
  if (meParlament.error.value) meParlament.refresh()
  if (secondRound.error.value) secondRound.refresh()
  if (antraege.error.value) antraege.refresh()
}
/* „Erneut versuchen" asks each source of the tab that failed again. */
function retryParlament(tab: ParlamentTab) {
  const me = meOf[tab]
  if (me.error.value) me.refresh()
  if (secondRound.error.value) secondRound.refresh()
  if (tab === 'parlament' && antraege.error.value) antraege.refresh()
}
/* The box, its states and what its rows do not hold: `BundOpenBox`, which
 * the homepage's Bund row draws too. „Erneut versuchen" in the rows' place
 * asks each half that failed again. */
function retryOpen() {
  if (meState.value === 'failed') ministerial.refresh()
  if (risState.value === 'failed') ris.refresh()
}

/* THE ANLIEGEN. */
const anliegenState = computed(() => halfState(true, anliegen.data.value, anliegen.error.value))
const anliegenAnswer = computed(() => (anliegen.data.value && anliegen.data.value !== 'unread' ? anliegen.data.value : null))
const anliegenShown = computed(() => anliegenAnswer.value?.rows ?? [])
const anliegenBox = computed(() => previewBoxState(anliegenState.value, anliegen.data.value, ANLIEGEN))
const anliegenTotal = computed(() => previewTotal(anliegenState.value, anliegen.data.value))

/* WHAT BECAME OF THE DRAFTS. Each block carries its own period, and each
 * falls back to the period before on its own condition (`isFallbackGp`);
 * the running one is the dashboard's. */
const currentGp = computed(() => ministerial.data.value?.gp ?? null)
const enactedGp = computed(() => enacted.data.value?.gp ?? null)
const enactedState = computed(() => halfState(true, enacted.data.value, enacted.error.value))
const enactedShown = computed(() => (enacted.data.value?.items ?? []).map(viewOfOutcome))
const enactedBox = computed(() => bundEnactedBoxState(enactedState.value, enactedShown.value.length > 0))

/* The ranking: its rows come with the dashboard, their outcomes on their
 * own; a row whose outcome is not read carries no chip. */
const ranked = computed(() => ministerial.data.value?.ranked ?? null)
const outcomesState = computed(() => halfState(true, outcomes.data.value, outcomes.error.value))
const rankedShown = computed(() => rankedRowsView(ranked.value?.items ?? [], outcomes.data.value?.rankedOutcomes))
const outcomesLine = computed(() => rankedOutcomesLine(ranked.value?.items ?? [], outcomesState.value))
/* The ranking's box waits and fails with the dashboard's answer, and the
 * block is left out only where that answer came with no rows to rank. */
const rankedBox = computed(() => rankedBoxState(meState.value))
const rankedStands = computed(() => meState.value !== 'ready' || rankedShown.value.length > 0)
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <header>
      <h1 class="page-title">
        {{ SITE_LEVEL_LABEL_DE.bund }}
      </h1>
      <p class="mt-2 text-ink-secondary">
        {{ DE.lede }}
      </p>
      <!-- The whole list, closed drafts included (11.12.2026): it spans
           every block below, from Begutachtung to Bundesgesetzblatt, so it
           stands in the page's head rather than under one of them, first:
           the level's own list before the explainer. -->
      <p class="mt-3">
        <NuxtLink :to="DRAFTS.all.href" class="link-nav text-sm">{{ DRAFTS.all.label }} →</NuxtLink>
      </p>
      <!-- How a law comes about on this level, with the intro that says
           what the level is: the level's group on `/wege`. -->
      <p class="mt-1">
        <NuxtLink :to="DE.wegeLink.href" class="link-nav text-sm">
          {{ DE.wegeLink.label }} →
        </NuxtLink>
      </p>
    </header>

    <!-- „Stellung nehmen" (11.12.2026): one block for one thing a reader
         does, its stations as h3 in the order a law goes, each named as the
         list's tab its link opens: the open drafts in Begutachtung, then
         the first rows of the list's two Parliament tabs. -->
    <section :aria-labelledby="STELLUNG.id" class="mt-10">
      <ListHeader :id="STELLUNG.id" :to="STELLUNG.to" :noun="STELLUNG.noun">
        {{ STELLUNG.heading }}
      </ListHeader>
      <p class="mt-1 text-sm text-ink-secondary">
        {{ STELLUNG.note }}
      </p>
      <!-- The topics of everything open for a Stellungnahme (15.12.2026),
           each a way into the list under „Stellungnahme möglich" with that
           topic: under the block's sentence, above the three stations they
           count. -->
      <TopicChoiceLinks :topics="stellungTopics" class="mt-4" />
      <div class="mt-6">
        <ListHeader
          :id="DRAFTS.id"
          :to="DRAFTS.to"
          :noun="DRAFTS.noun"
          :total="openState ? undefined : openTotal"
          :visible="openShown.length"
          :level="3"
        >
          {{ DRAFTS.heading }}
        </ListHeader>
        <p class="mt-1 text-sm text-ink-secondary">
          {{ DRAFTS.note }}
        </p>
        <BundOpenBox :entries="openShown" :ministerial="meState" :ris="risState" :heading-level="4" class="mt-3" @retry="retryOpen()" />
      </div>
      <!-- The Parliament's two stations, each linking its tab alone: the
           strip selects one station at most. No number in a link: the
           list's count line splits the set by kind. -->
      <div v-for="t in parlamentTabs" :key="t.tab" class="mt-6">
        <ListHeader :id="t.de.id" :to="t.de.to" :noun="t.de.noun" :level="3">
          {{ t.de.heading }}
        </ListHeader>
        <p class="mt-1 text-sm text-ink-secondary">
          {{ t.de.note }}
        </p>
        <EntryList
          :entries="t.preview.rows"
          :state="t.preview.box"
          :heading-level="4"
          class="mt-3"
          @retry="retryParlament(t.tab)"
        >
          <!-- A source that failed beside the others' rows, Vorlagen or
               Anträge not read: the list's gap sentences, in the box's head
               while rows stand; without rows they take the rows' place. -->
          <template v-if="t.preview.rows.length && t.preview.notes.length" #header>
            <GapNote v-for="n in t.preview.notes" :key="n" :text="n" class="text-sm text-ink-muted" />
          </template>
          <template #empty>
            <div class="p-4 text-sm text-ink-muted">
              <p v-if="t.preview.empty">
                {{ t.preview.empty }}
              </p>
              <GapNote v-for="n in t.preview.notes" :key="n" :text="n" />
            </div>
          </template>
        </EntryList>
      </div>
      <!-- The open motions of the governing Klubs and of the committees
           (17.12.2026, maintainer's decision; `openMotionsPreview`): one
           list, the Klubs named in the heading, its link the Bund's list
           with the same „Eingebracht von". After the stations it draws
           from, since its rows stand under „Parlament" too. -->
      <div class="mt-6">
        <ListHeader :id="MOTIONS.id" :to="MOTIONS.to(motions.klubs)" :noun="MOTIONS.noun" :level="3">
          {{ MOTIONS.heading(motions.klubs) }}
        </ListHeader>
        <!-- The note, and where Klubs are configured who they are and by
             which source, its page linked (`MOTIONS.source`, 18.12.2026). -->
        <p class="mt-1 text-sm text-ink-secondary">
          {{ MOTIONS.note(motions.klubs) }}<template v-if="motions.klubs">
            {{ ` ${MOTIONS.source(motions.klubs).before}` }}<ExternalLink :href="MOTIONS.source(motions.klubs).link.href" class="link-inline">{{ MOTIONS.source(motions.klubs).link.label }}</ExternalLink>{{ MOTIONS.source(motions.klubs).after }}</template>
        </p>
        <EntryList
          :entries="motions.preview.rows"
          :state="motions.preview.box"
          :heading-level="4"
          class="mt-3"
          @retry="retryMotions()"
        >
          <template v-if="motions.preview.rows.length && motions.preview.notes.length" #header>
            <GapNote v-for="n in motions.preview.notes" :key="n" :text="n" class="text-sm text-ink-muted" />
          </template>
          <template #empty>
            <div class="p-4 text-sm text-ink-muted">
              <p v-if="motions.preview.empty">
                {{ motions.preview.empty }}
              </p>
              <GapNote v-for="n in motions.preview.notes" :key="n" :text="n" />
            </div>
          </template>
        </EntryList>
      </div>
    </section>

    <section :aria-labelledby="ANLIEGEN.id" class="mt-12">
      <ListHeader
        :id="ANLIEGEN.id"
        :to="ANLIEGEN.to"
        :noun="ANLIEGEN.noun"
        :total="anliegenTotal"
        :visible="anliegenShown.length"
      >
        {{ ANLIEGEN.heading }}
      </ListHeader>
      <p class="mt-1 text-sm text-ink-secondary">
        {{ ANLIEGEN.note }}
      </p>
      <EntryList
        :entries="anliegenShown"
        :state="anliegenBox"
        :lead="ANLIEGEN.columns.lead"
        :second-column="ANLIEGEN.columns.support"
        :heading-level="3"
        class="mt-4"
        @retry="anliegen.refresh()"
      >
        <!-- A kind whose list did not arrive, rows whose participation was
             not read: the list's own gap sentences, in the box's head
             while rows stand; without rows they take the rows' place. -->
        <template v-if="anliegenShown.length && anliegenAnswer?.notes.length" #header>
          <GapNote v-for="n in anliegenAnswer?.notes ?? []" :key="n" :text="n" class="text-sm text-ink-muted" />
        </template>
        <template #empty>
          <div v-if="anliegenAnswer" class="p-4 text-sm text-ink-muted">
            <p v-if="anliegenAnswer.empty">
              {{ anliegenAnswer.empty }}
            </p>
            <GapNote v-for="n in anliegenAnswer.notes" :key="n" :text="n" />
          </div>
        </template>
      </EntryList>
    </section>

    <!-- „Was aus den Entwürfen wurde" (11.12.2026): the follow-up on the
         drafts, its subject named since the Anliegen stand between it and
         „Stellung nehmen"; its two lists as h3. -->
    <section :aria-labelledby="OUTCOMES.id" class="mt-12">
      <h2 :id="OUTCOMES.id" class="section-heading">
        {{ OUTCOMES.heading }}
      </h2>

      <!-- „Zuletzt Gesetz geworden": the end of the chain, participation that
           arrived somewhere. The link without a number: the block shows the
           newest, a number would be that of all of them. -->
      <div class="mt-6">
        <ListHeader :id="ENACTED.id" :to="bundEnactedHref(enactedGp, currentGp)" :noun="ENACTED.noun" :level="3">
          {{ ENACTED.heading }}
        </ListHeader>
        <p class="mt-1 text-sm text-ink-secondary">
          {{ bundEnactedLineDe(enactedGp, currentGp) }}
        </p>
        <EntryList :entries="enactedShown" :state="enactedBox" :heading-level="4" class="mt-3" @retry="enacted.refresh()">
          <!-- Nothing promulgated is a fact about the period; an answer that
               failed is said by the box's state (`bundEnactedBoxState`). -->
          <template #empty>
            <p v-if="enacted.data.value" class="p-4 text-sm text-ink-muted">
              {{ bundEnactedEmptyDe(enactedGp) }}
            </p>
          </template>
        </EntryList>
      </div>

      <!-- „Wo am meisten mitgeredet wurde": ordered by participation, never by
           outcome; the outcome beside the count on every closed row is what
           keeps it from being a leaderboard. -->
      <div v-if="rankedStands" class="mt-6">
        <ListHeader
          :id="RANKED.id"
          :to="rankedHref(ranked?.gp, currentGp)"
          :noun="RANKED.noun"
          :total="rankedBox ? undefined : ranked?.total"
          :visible="rankedShown.length"
          :level="3"
        >
          {{ RANKED.heading }}
        </ListHeader>
        <p class="mt-1 text-sm text-ink-secondary">
          {{ rankedLineDe(ranked?.gp, currentGp) }}
        </p>
        <EntryList :entries="rankedShown" :state="rankedBox" ordered :heading-level="4" class="mt-3" @retry="ministerial.refresh()">
          <!-- The outcomes on their way or failed: the rows stand without
               their chips meanwhile, said in the box's head. -->
          <template v-if="outcomesLine" #header>
            <GapNote :text="outcomesLine" class="text-sm text-ink-muted" />
          </template>
        </EntryList>
      </div>
    </section>
  </div>
</template>
