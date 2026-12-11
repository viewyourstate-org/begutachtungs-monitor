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
  DraftSummary,
  RisConsultationsResponse,
} from '#shared/types'
import { compareRowsByFrist, draftRows } from '#shared/utils/draftOrder'
import { SITE_LEVEL_LABEL_DE } from '#shared/utils/levelPaths'
import { useLateFetch } from '~/composables/useLateFetch'
import { halfState } from '~/utils/draftFilters'
import { viewOfOutcome, viewOfRow, type EntryView } from '~/utils/entryView'
import {
  BUND_BLOCKS_DE,
  LEVEL_PAGES_DE,
  LEVEL_PREVIEW_ROWS,
  anliegenPreview,
  bundEnactedEmptyDe,
  bundEnactedHref,
  bundEnactedLineDe,
  bundOpenBoxState,
  bundOpenTotal,
  enactedPreviewOf,
  openAntraegeOf,
  parlamentTabPreview,
  previewBoxState,
  previewTotal,
  rankedHref,
  rankedLineDe,
  rankedOutcomesLine,
  rankedRowsView,
  type LevelPreview,
  type OpenAntraege,
  type ParlamentSources,
  type ParlamentTab,
} from '~/utils/levelPages'

const DE = LEVEL_PAGES_DE.bund
const STELLUNG = BUND_BLOCKS_DE.stellung
const DRAFTS = BUND_BLOCKS_DE.drafts
const PARLAMENT = BUND_BLOCKS_DE.parlament
const PARLAMENT_TABS: readonly ParlamentTab[] = ['rv', 'parlament']
const ANLIEGEN = BUND_BLOCKS_DE.anliegen
const ENACTED = BUND_BLOCKS_DE.enacted
const RANKED = BUND_BLOCKS_DE.ranked
const OUTCOMES = BUND_BLOCKS_DE.outcomes

usePageSeo({ title: DE.searchTitle, description: DE.description })

/* The dashboard's answer: the open Ministerialentwürfe, the running period
 * and the ranking's first rows, nothing else (`transform`); 10 s, the
 * budget it had on the homepage. */
const ministerial = useLateFetch<Pick<DashboardPayload, 'gp' | 'open' | 'ranked'>, DashboardPayload>('/api/dashboard', () => ({}), {
  timeout: 10000,
  key: 'level-bund',
  transform: (r) => ({ gp: r.gp, open: r.open, ranked: { ...r.ranked, items: r.ranked.items.slice(0, LEVEL_PREVIEW_ROWS) } }),
})
/* The RIS half, the homepage's request with its budget (6 s, the RIS
 * corpus; warm it is milliseconds). */
const ris = useLateFetch<RisConsultationsResponse>('/api/ris-drafts', () => ({ status: 'open' }), {
  timeout: 6000,
  key: 'level-bund',
})
/* „Stellung nehmen im Parlament": the sources of the list's two Parliament
 * tabs under „Stellungnahme möglich" (`ParlamentSources`). The
 * Ministerialentwürfe per tab, as the list asks for them (the server places
 * a draft at its station); the Vorlagen open for a Stellungnahme, 10 s as on
 * the homepage; the Initiativanträge, up to a hundred records read on a cold
 * cache, so 30 s, as the Anliegen. Each keeps what the tabs need. */
const meAt = (station: ParlamentTab) => useLateFetch<DraftSummary[], DraftsResponse>('/api/drafts', () => ({ status: 'open', station }), {
  timeout: 10000,
  key: 'level-bund',
  transform: (r) => r.items,
})
const meRv = meAt('rv')
const meParlament = meAt('parlament')
const secondRound = useLateFetch<Pick<DashboardSecondRound, 'items' | 'unread'>, DashboardSecondRound>('/api/dashboard/zweite-runde', () => ({}), {
  timeout: 10000,
  key: 'level-bund',
  transform: (r) => ({ items: r.items, unread: r.unread }),
})
const antraege = useLateFetch<OpenAntraege, AntraegeResponse>('/api/antraege', () => ({}), {
  timeout: 30000,
  key: 'level-bund',
  transform: openAntraegeOf,
})
/* The Anliegen: lists and records together, up to 20 s on the server's
 * side, so 30 s, as the homepage's door. */
const anliegen = useLateFetch<LevelPreview<EntryView>, AnliegenListResponse>('/api/anliegen', () => ({}), {
  timeout: 30000,
  key: 'level-bund',
  transform: anliegenPreview,
})
/* The newest Kundmachungen: the period and the rows shown. 10 s, the
 * budget they had on the homepage: the end of the chain is half of what
 * the monitor promises, and a cold cache must not silence it. */
const enacted = useLateFetch<DashboardEnacted>('/api/dashboard/enacted', () => ({}), {
  timeout: 10000,
  key: 'level-bund',
  transform: enactedPreviewOf,
})
/* The ranking's outcomes: an upstream fan-out of its own, so the rows
 * stand without their chips while it is on its way. */
const outcomes = useLateFetch<DashboardOutcomes>('/api/dashboard/outcomes', () => ({}), {
  timeout: 10000,
  key: 'level-bund',
})

/* THE OPEN DRAFTS. */
const meState = computed(() => halfState(true, ministerial.data.value, ministerial.error.value))
const risState = computed(() => halfState(true, ris.data.value, ris.error.value))
const openRows = computed(() => draftRows(ministerial.data.value?.open ?? [], ris.data.value?.items ?? []).sort(compareRowsByFrist))
const openShown = computed(() => openRows.value.slice(0, LEVEL_PREVIEW_ROWS).map(viewOfRow))
/* No number in the heading while the box stands in its loading or failure words. */
const openState = computed(() => bundOpenBoxState(meState.value, risState.value, openShown.value.length))
/* The number waits for both halves; the homepage's row states the same
 * one (`bundOpenTotal`). */
const openTotal = computed(() => bundOpenTotal(meState.value, risState.value, ministerial.data.value?.open.length ?? 0, ris.data.value?.items.length ?? 0))

/* „STELLUNG NEHMEN IM PARLAMENT": each tab's first rows, no figure. */
const meOf = { rv: meRv, parlament: meParlament }
function parlamentSources(tab: ParlamentTab): ParlamentSources {
  const me = meOf[tab]
  return {
    me: { state: halfState(true, me.data.value, me.error.value), items: me.data.value ?? [] },
    vorlagen: { state: halfState(true, secondRound.data.value, secondRound.error.value), data: secondRound.data.value ?? null },
    antraege: { state: halfState(true, antraege.data.value, antraege.error.value), data: antraege.data.value ?? null },
  }
}
const parlamentTabs = computed(() => PARLAMENT_TABS.map((tab) => ({ tab, de: PARLAMENT.tabs[tab], preview: parlamentTabPreview(tab, parlamentSources(tab)) })))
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
const enactedBox = computed(() => (!enactedShown.value.length && enactedState.value === 'loading' ? { loading: ENACTED.loading } : null))

/* The ranking: its rows come with the dashboard, their outcomes on their
 * own; a row whose outcome is not read carries no chip. Shown only where
 * it has rows, as on the homepage. */
const ranked = computed(() => ministerial.data.value?.ranked ?? null)
const outcomesState = computed(() => halfState(true, outcomes.data.value, outcomes.error.value))
const rankedShown = computed(() => rankedRowsView(ranked.value?.items ?? [], outcomes.data.value?.rankedOutcomes))
const outcomesLine = computed(() => rankedOutcomesLine(ranked.value?.items ?? [], outcomesState.value))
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
        <NuxtLink :to="DRAFTS.all.href" class="link-quiet text-sm font-medium">{{ DRAFTS.all.label }} →</NuxtLink>
      </p>
      <!-- How a law comes about on this level, with the intro that says
           what the level is: the level's group on `/wege`. -->
      <p class="mt-1">
        <NuxtLink :to="DE.wegeLink.href" class="link-quiet text-sm font-medium">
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
        <EntryList :entries="enactedShown" :state="enactedBox" :heading-level="4" class="mt-3">
          <template #empty>
            <!-- Two silences, said differently: nothing promulgated is a fact
                 about the period, an answer that failed one about us. -->
            <p v-if="enacted.data.value" class="p-4 text-sm text-ink-muted">
              {{ bundEnactedEmptyDe(enactedGp) }}
            </p>
            <GapNote v-else kind="unavailable" :text="ENACTED.failedObject" class="p-4 text-sm text-ink-muted" />
          </template>
        </EntryList>
      </div>

      <!-- „Wo am meisten mitgeredet wurde": ordered by participation, never by
           outcome; the outcome beside the count on every closed row is what
           keeps it from being a leaderboard. -->
      <div v-if="ranked && rankedShown.length" class="mt-6">
        <ListHeader
          :id="RANKED.id"
          :to="rankedHref(ranked.gp, currentGp)"
          :noun="RANKED.noun"
          :total="ranked.total"
          :visible="rankedShown.length"
          :level="3"
        >
          {{ RANKED.heading }}
        </ListHeader>
        <p class="mt-1 text-sm text-ink-secondary">
          {{ rankedLineDe(ranked.gp, currentGp) }}
        </p>
        <EntryList :entries="rankedShown" ordered :heading-level="4" class="mt-3">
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
