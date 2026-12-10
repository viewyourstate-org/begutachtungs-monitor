<script setup lang="ts">
/**
 * „Bund" (10.12.2026): the Bund's own page. It names the level's lists,
 * each with its sentence and three rows: „Entwürfe des Bundes", the open
 * drafts that end next, Ministerialentwürfe and the RIS
 * Verordnungsentwürfe together (`draftRows`, `compareRowsByFrist`), with
 * the door „Stellung nehmen im Parlament" under them; „Anliegen an das
 * Parlament", three open ones in the list's own order; then what became of
 * the drafts, the two lists that stood under „Was daraus wurde" on the
 * homepage until 10.12.2026: „Zuletzt Gesetz geworden", the newest
 * Kundmachungen, and „Wo am meisten mitgeredet wurde", the period's drafts
 * by Stellungnahmen with their outcomes. Words and rules:
 * `app/utils/levelPages.ts`.
 *
 * The rows are the lists' own (`EntryList` with its column line), as
 * approved. Every block asks through `useLateFetch` under this page's key,
 * so the server waits two seconds at most for a cold source.
 */
import type {
  AnliegenListResponse,
  DashboardEnacted,
  DashboardOutcomes,
  DashboardPayload,
  DashboardSecondRound,
  RisConsultationsResponse,
} from '#shared/types'
import { compareRowsByFrist, draftRows } from '#shared/utils/draftOrder'
import { SITE_LEVEL_LABEL_DE } from '#shared/utils/levelPaths'
import { BUND_ADDRESSES } from '#shared/utils/quellenAdressen'
import { useLateFetch } from '~/composables/useLateFetch'
import { doorStatus, parlamentDoorAnswer, type DoorAnswer } from '~/utils/doors'
import { halfState, pendingHalvesLine } from '~/utils/draftFilters'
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
  previewBoxState,
  previewTotal,
  rankedHref,
  rankedLineDe,
  rankedOutcomesLine,
  rankedRowsView,
  type LevelPreview,
} from '~/utils/levelPages'

const DE = LEVEL_PAGES_DE.bund
const DRAFTS = BUND_BLOCKS_DE.drafts
const PARLAMENT = BUND_BLOCKS_DE.drafts.parlament
const ANLIEGEN = BUND_BLOCKS_DE.anliegen
const ENACTED = BUND_BLOCKS_DE.enacted
const RANKED = BUND_BLOCKS_DE.ranked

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
/* The Vorlagen open for a Stellungnahme, the door's answer alone; 10 s, as
 * on the homepage. */
const secondRound = useLateFetch<DoorAnswer, DashboardSecondRound>('/api/dashboard/zweite-runde', () => ({}), {
  timeout: 10000,
  key: 'level-bund',
  transform: parlamentDoorAnswer,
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
const openState = computed(() => bundOpenBoxState(meState.value, risState.value, openShown.value.length))
/* The number waits for both halves; the homepage's row states the same
 * one (`bundOpenTotal`). */
const openTotal = computed(() => bundOpenTotal(meState.value, risState.value, ministerial.data.value?.open.length ?? 0, ris.data.value?.items.length ?? 0))

/* THE DOOR „STELLUNG NEHMEN IM PARLAMENT": what it says, no figure. */
const parlamentStatus = computed(() => doorStatus(PARLAMENT, halfState(true, secondRound.data.value, secondRound.error.value), secondRound.data.value ?? null))
/* WHAT THE ROWS DO NOT HOLD stands in the box's head (`docs/decisions/ui.md`,
 * „Where a list says what it lacks"): the RIS half on its way while rows
 * stand, or failed beside Ministerialentwürfe that stand or are on their
 * way. With none of them open the failure takes the rows' place
 * (`bundOpenBoxState`), and where the Ministerialentwürfe failed too the
 * box says that the open drafts cannot be shown, which holds for both. */
const openPendingLine = computed(() => (openShown.value.length ? pendingHalvesLine(risState.value === 'loading', null) : null))
const risGapBeside = computed(() => risState.value === 'failed' && (openShown.value.length > 0 || meState.value === 'loading'))
/* „Erneut versuchen" in the rows' place asks each half that failed again. */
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
      <!-- How a law comes about on this level, with the intro that says
           what the level is: the level's group on `/wege`. -->
      <p class="mt-3">
        <NuxtLink :to="DE.wegeLink.href" class="link-quiet text-sm font-medium">
          {{ DE.wegeLink.label }} →
        </NuxtLink>
      </p>
    </header>

    <section :aria-labelledby="DRAFTS.id" class="mt-10">
      <ListHeader
        :id="DRAFTS.id"
        :to="DRAFTS.to"
        :noun="DRAFTS.noun"
        :total="openState ? undefined : openTotal"
        :visible="openShown.length"
      >
        {{ DRAFTS.heading }}
      </ListHeader>
      <p class="mt-1 text-sm text-ink-secondary">
        {{ DRAFTS.note }}
      </p>
      <EntryList :entries="openShown" :state="openState" :heading-level="3" class="mt-4" @retry="retryOpen()">
        <!-- The RIS half failed or on its way: in the box's head, so the
             rows are not read as all that is open. -->
        <template v-if="risGapBeside || openPendingLine" #header>
          <GapNote v-if="risGapBeside" kind="unavailable" class="text-sm text-ink-muted">
            {{ DRAFTS.risGap.object }} –
            <NuxtLink :to="DRAFTS.risGap.retry.href" class="link-inline font-medium">{{ DRAFTS.risGap.retry.label }}</NuxtLink>
            oder
            <ExternalLink :href="BUND_ADDRESSES.ris.href" class="link-inline font-medium">{{ DRAFTS.risGap.lookUp }}</ExternalLink>.
          </GapNote>
          <p v-else class="text-sm text-ink-muted">
            {{ openPendingLine }}
          </p>
        </template>
        <template #empty>
          <!-- None open, said only when the RIS half is known to be empty too. -->
          <div v-if="ris.data.value" class="p-4">
            <EmptyState :title="DRAFTS.empty" :description="DRAFTS.emptyNext" />
          </div>
        </template>
      </EntryList>
      <p class="mt-3">
        <NuxtLink :to="DRAFTS.all.href" class="link-quiet text-sm font-medium">{{ DRAFTS.all.label }} →</NuxtLink>
      </p>
      <!-- The door the homepage led with until 10.12.2026, its one home now:
           a Stellungnahme to a Regierungsvorlage, said without a figure. -->
      <ul role="list" class="mt-4">
        <DoorRow
          :label="PARLAMENT.label"
          :href="PARLAMENT.href"
          :note="PARLAMENT.note"
          :status="parlamentStatus"
          label-tag="h3"
          class="border-t"
        />
      </ul>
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

    <!-- „Zuletzt Gesetz geworden": the end of the chain, participation that
         arrived somewhere. The link without a number: the block shows the
         newest, a number would be that of all of them. -->
    <section :aria-labelledby="ENACTED.id" class="mt-12">
      <ListHeader :id="ENACTED.id" :to="bundEnactedHref(enactedGp, currentGp)" :noun="ENACTED.noun">
        {{ ENACTED.heading }}
      </ListHeader>
      <p class="mt-1 text-sm text-ink-secondary">
        {{ bundEnactedLineDe(enactedGp, currentGp) }}
      </p>
      <EntryList :entries="enactedShown" :state="enactedBox" :heading-level="3" class="mt-4">
        <template #empty>
          <!-- Two silences, said differently: nothing promulgated is a fact
               about the period, an answer that failed one about us. -->
          <p v-if="enacted.data.value" class="p-4 text-sm text-ink-muted">
            {{ bundEnactedEmptyDe(enactedGp) }}
          </p>
          <GapNote v-else kind="unavailable" :text="ENACTED.failedObject" class="p-4 text-sm text-ink-muted" />
        </template>
      </EntryList>
    </section>

    <!-- „Wo am meisten mitgeredet wurde": ordered by participation, never by
         outcome; the outcome beside the count on every closed row is what
         keeps it from being a leaderboard. -->
    <section v-if="ranked && rankedShown.length" :aria-labelledby="RANKED.id" class="mt-12">
      <ListHeader
        :id="RANKED.id"
        :to="rankedHref(ranked.gp, currentGp)"
        :noun="RANKED.noun"
        :total="ranked.total"
        :visible="rankedShown.length"
      >
        {{ RANKED.heading }}
      </ListHeader>
      <p class="mt-1 text-sm text-ink-secondary">
        {{ rankedLineDe(ranked.gp, currentGp) }}
      </p>
      <EntryList :entries="rankedShown" ordered :heading-level="3" class="mt-4">
        <!-- The outcomes on their way or failed: the rows stand without
             their chips meanwhile, said in the box's head. -->
        <template v-if="outcomesLine" #header>
          <GapNote :text="outcomesLine" class="text-sm text-ink-muted" />
        </template>
      </EntryList>
    </section>

  </div>
</template>
