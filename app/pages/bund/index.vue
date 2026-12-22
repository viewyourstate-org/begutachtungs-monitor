<script setup lang="ts">
/**
 * „Bund" (10.12.2026): the Bund's own page. It names the level's lists,
 * each with its sentence and three rows, in three blocks (11.12.2026):
 * „Stellung nehmen" with its stations as sub-headings, „Begutachtung" (the
 * open drafts that end next, Ministerialentwürfe and the RIS
 * Verordnungsentwürfe together, `draftRows`, `compareRowsByFrist`),
 * „Regierungsvorlage" and „Parlament" (the first rows of the list's two
 * Parliament tabs under „Stellungnahme möglich", `parlamentTabPreview`);
 * „Anliegen unterstützen", three open ones in the list's own order;
 * „Zuletzt Gesetz geworden" (its own section since 19.12.2026), every new
 * law whichever way it came, the first rows of the list's tab
 * „Bundesgesetzblatt" under „Gesetze" (`bundEnactedPreview`), and under
 * them the Initiativanträge decided and not yet promulgated; and „Wo am
 * meisten mitgeredet wurde" (its own section since 19.12.2026), the
 * period's drafts by Stellungnahmen with their outcomes. Words and rules:
 * `app/utils/levelPages.ts`.
 *
 * The rows are the lists' own (`EntryList` with its column line), as
 * approved. Every block asks through `useLateFetch` under this page's key,
 * so the server waits two seconds at most for a cold source.
 */
import type {
  AnliegenListResponse,
  AntraegeResponse,
  DashboardOutcomes,
  DashboardPayload,
  DashboardSecondRound,
  DraftsResponse,
  FederalLawsOfPeriod,
  RisConsultation,
  RisConsultationsResponse,
} from '#shared/types'
import type { Ref } from 'vue'
import { compareRowsByFrist, draftRows } from '#shared/utils/draftOrder'
import { formatDateDe } from '#shared/utils/format'
import { previousGp } from '#shared/utils/gp'
import { motionRouteCitation } from '#shared/utils/motionPath'
import { SITE_LEVEL_LABEL_DE } from '#shared/utils/levelPaths'
import { useLateFetch } from '~/composables/useLateFetch'
import { AFTER_MOVING_SOURCES } from '~/utils/afterMoving'
import { halfState } from '~/utils/draftFilters'
import { viewOfRow, type EntryView } from '~/utils/entryView'
import {
  BUND_BLOCKS_DE,
  LEVEL_BUDGET_MS,
  LEVEL_PAGES_DE,
  LEVEL_PREVIEW_ROWS,
  PARLAMENT_TAB_VIEW,
  anliegenPreview,
  bgblDraftsOf,
  bgblLawsOf,
  bundDashboardPreviewOf,
  bundDecidedRows,
  bundEnactedEmptyDe,
  bundEnactedHref,
  bundEnactedLineDe,
  bundEnactedPreview,
  bundOpenBoxState,
  bundOpenTotal,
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
  type BgblDrafts,
  type BgblLaws,
  type BundDashboardPreview,
  type LevelPreview,
  type MeAtTab,
  type OpenAntraege,
  type OpenPreview,
  type PageSource,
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
  // Each tab's first rows under its view (`PARLAMENT_TAB_VIEW`), in the tab's order.
  transform: (r) => meAtTabOf(r, PARLAMENT_TAB_VIEW[station], station),
})
const meRv = meAt('rv')
const meParlament = meAt('parlament')
/* The Anträge a draft at „Parlament" names, open or not (branch review,
 * 19.12.2026): after the Bundesrat a draft's Stellungnahme closes, but the
 * decided Antrag stays its row in the list, so it is no row of its own
 * under „Im Nationalrat beschlossen" either. Only the citations are kept. */
const namedAtParlament = useLateFetch<string[], DraftsResponse>('/api/drafts', () => ({ status: 'all', station: 'parlament' }), {
  timeout: LEVEL_BUDGET_MS['/api/drafts'],
  key: 'level-bund',
  transform: (r) => r.items.map(motionRouteCitation).filter((c): c is string => c !== null),
})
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
/* „Zuletzt Gesetz geworden" (19.12.2026): the sources of the list's tab
 * „Bundesgesetzblatt" under „Gesetze", of a period (`null`: the running
 * one, as the list asks): the Ministerialentwürfe at the station and the
 * laws no draft's row holds. The Anträge are the request above. */
const gazetteDrafts = (gp: () => string | null, wanted?: Ref<boolean>) =>
  useLateFetch<BgblDrafts, DraftsResponse>('/api/drafts', () => ({ station: 'bgbl', ...(gp() ? { gp: gp() } : {}) }), {
    timeout: LEVEL_BUDGET_MS['/api/drafts'],
    key: 'level-bund',
    transform: bgblDraftsOf,
    wanted,
  })
const gazetteLaws = (gp: () => string | null, wanted?: Ref<boolean>) =>
  useLateFetch<BgblLaws, FederalLawsOfPeriod>('/api/bundesgesetze', () => (gp() ? { gp: gp() } : {}), {
    timeout: LEVEL_BUDGET_MS['/api/bundesgesetze'],
    key: 'level-bund',
    transform: bgblLawsOf,
    wanted,
  })
const enactedDrafts = gazetteDrafts(() => null)
const enactedLaws = gazetteLaws(() => null)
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
/* „OFFENE ANTRÄGE" (18.12.2026): every open Initiativantrag and committee's
 * motion, the first rows of the list its link opens; no government named
 * or chosen by (`BUND_BLOCKS_DE.motions`). */
const motions = computed(() => openMotionsPreview({
  vorlagen: { state: halfState(true, secondRound.data.value, secondRound.error.value), data: secondRound.data.value ?? null },
  antraege: { state: halfState(true, antraege.data.value, antraege.error.value), data: antraege.data.value ?? null },
  me: [meRv, meParlament].map((me) => ({ state: halfState(true, me.data.value, me.error.value), data: me.data.value ?? null })),
}))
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

/* ZULETZT GESETZ GEWORDEN and WHAT BECAME OF THE DRAFTS. Each block
 * carries its own period, and each falls back to the period before on its
 * own condition (`isFallbackGp`); the running one is the dashboard's. */
const currentGp = computed(() => ministerial.data.value?.gp ?? null)
function source<T>(f: { data: { value: T | null | undefined }; error: { value: unknown } }): PageSource<T> {
  return { state: halfState(true, f.data.value, f.error.value), data: f.data.value ?? null }
}
const enactedRunning = computed(() => bundEnactedPreview({ drafts: source(enactedDrafts), laws: source(enactedLaws), antraege: source(antraege) }))
/* The fallback: the running period answered and holds no law yet, so the
 * period before is asked, its own three sources (a new period promulgates
 * nothing for months, `getRecentlyEnacted`). */
const fallbackGp = computed(() => (enactedRunning.value.empty && enactedRunning.value.gp ? previousGp(enactedRunning.value.gp) : null))
const fallbackWanted = computed(() => fallbackGp.value !== null)
const fallbackDrafts = gazetteDrafts(() => fallbackGp.value, fallbackWanted)
const fallbackLaws = gazetteLaws(() => fallbackGp.value, fallbackWanted)
const fallbackAntraege = useLateFetch<OpenAntraege, AntraegeResponse>('/api/antraege', () => (fallbackGp.value ? { gp: fallbackGp.value } : {}), {
  timeout: LEVEL_BUDGET_MS['/api/antraege'],
  key: 'level-bund',
  transform: openAntraegeOf,
  wanted: fallbackWanted,
})
const enactedFallback = computed(() => (fallbackWanted.value
  ? bundEnactedPreview({ drafts: source(fallbackDrafts), laws: source(fallbackLaws), antraege: source(fallbackAntraege) })
  : null))
/* The period before holds none either: the running period's „keine". */
const enacted = computed(() => (enactedFallback.value && !enactedFallback.value.empty ? enactedFallback.value : enactedRunning.value))
const enactedGp = computed(() => enacted.value.gp ?? currentGp.value)
/* The decided Anträge of the running period, whatever the block falls back to. */
const decided = computed(() => bundDecidedRows(source(antraege), [...(meRv.data.value?.topics.named ?? []), ...(namedAtParlament.data.value ?? [])]))
const decidedShown = computed(() => decided.value.rows)
/* The link to the Anträge with new provisions, only where the period's count exists:
 * before the script has run for a new period its list holds no row (branch review, 20.12.2026). */
const newProvisionsCounted = computed(() => !!antraege.data.value?.afterMovingMeasured)
/* The count's day, where a shown row carries the line (`afterMovingLineDe`): the file's, or a live count's (`bundDecidedRows`). */
const decidedAsOf = computed(() => decided.value.asOf)
function retryEnacted() {
  for (const f of fallbackWanted.value ? [fallbackDrafts, fallbackLaws, fallbackAntraege] : [enactedDrafts, enactedLaws, antraege]) {
    if (f.error.value) f.refresh()
  }
}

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
      <!-- „Offene Anträge" (18.12.2026, maintainer's decision;
           `openMotionsPreview`): every open Initiativantrag and committee's
           motion, its link the Bund's list with both routes ticked. After
           the stations, since „Parlament" above shows the Vorlagen. -->
      <div class="mt-6">
        <ListHeader :id="MOTIONS.id" :to="MOTIONS.to" :noun="MOTIONS.noun" :level="3">
          {{ MOTIONS.heading }}
        </ListHeader>
        <p class="mt-1 text-sm text-ink-secondary">
          {{ MOTIONS.note }}
        </p>
        <EntryList
          :entries="motions.rows"
          :state="motions.box"
          :heading-level="4"
          class="mt-3"
          @retry="retryMotions()"
        >
          <template v-if="motions.rows.length && motions.notes.length" #header>
            <GapNote v-for="n in motions.notes" :key="n" :text="n" class="text-sm text-ink-muted" />
          </template>
          <template #empty>
            <div class="p-4 text-sm text-ink-muted">
              <p v-if="motions.empty">
                {{ motions.empty }}
              </p>
              <GapNote v-for="n in motions.notes" :key="n" :text="n" />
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

    <!-- „Zuletzt Gesetz geworden" (19.12.2026, maintainer's decision): a
         section of its own, every new law whichever way it came, the first
         rows of the list's tab „Bundesgesetzblatt" under „Gesetze"
         (`bundEnactedPreview`). After the Anliegen, where a reader can take
         part, and before „Wo am meisten mitgeredet wurde": what changes after
         every plenary week stands above what spans the whole period. The
         link without a number: the block shows the newest, a number would
         be that of all of them. -->
    <section :aria-labelledby="ENACTED.id" class="mt-12">
      <ListHeader :id="ENACTED.id" :to="bundEnactedHref(enactedGp, currentGp)" :noun="ENACTED.noun">
        {{ ENACTED.heading }}
      </ListHeader>
      <p class="mt-1 text-sm text-ink-secondary">
        {{ bundEnactedLineDe(enactedGp, currentGp) }}
      </p>
      <EntryList :entries="enacted.rows" :state="enacted.box" lead="Gesetz" :heading-level="3" class="mt-4" @retry="retryEnacted()">
        <!-- A source that failed beside the others' rows, a period whose
             laws are not whole: the list's gap sentences, in the box's head
             while rows stand; without rows they take the rows' place. -->
        <template v-if="enacted.rows.length && enacted.notes.length" #header>
          <GapNote v-for="n in enacted.notes" :key="n" :text="n" class="text-sm text-ink-muted" />
        </template>
        <!-- Nothing promulgated is a fact about the period, said only where
             every source answered whole (`empty`). -->
        <template #empty>
          <div class="p-4 text-sm text-ink-muted">
            <p v-if="enacted.empty">
              {{ bundEnactedEmptyDe(enactedGp) }}
            </p>
            <GapNote v-for="n in enacted.notes" :key="n" :text="n" />
          </div>
        </template>
      </EntryList>

      <!-- „Im Nationalrat beschlossen, noch nicht kundgemacht" (19.12.2026):
           the decided motions (Initiativanträge, and committee's motions
           since 22.12.2026), each with its line; left out where
           there is none and while the Anträge are on their way. The first
           three, as every preview; the heading's link leads to the tab
           where all stand, among others, so it names no number. -->
      <div v-if="decidedShown.length || decided.notes.length" class="mt-8">
        <ListHeader :id="ENACTED.decided.id" :to="ENACTED.decided.to" :noun="ENACTED.decided.noun" :level="3">
          {{ ENACTED.decided.heading }}
        </ListHeader>
        <EntryList v-if="decidedShown.length" :entries="decidedShown" lead="Antrag" :heading-level="4" class="mt-3" />
        <!-- The committee's motions missing where the item list was not read
             (22.12.2026), and why a shown row has no line, in the list's
             words (22.12.2026). -->
        <GapNote v-for="n in decided.notes" :key="n" :text="n" class="mt-3 text-sm text-ink-muted" />
        <!-- The list by the rows' line (20.12.2026): every Antrag of the
             period, decided or promulgated, with new provisions since it
             was moved; a set wider than the block's, so its own link. -->
        <p v-if="newProvisionsCounted" class="mt-3 text-sm">
          <NuxtLink :to="ENACTED.decided.newProvisions.to" class="inline-flex min-h-target items-center link-nav">{{ ENACTED.decided.newProvisions.label }} →</NuxtLink>
        </p>
        <!-- The line's credit and Methode, as under the list (branch
             review, 19.12.2026: CLAUDE.md, credit at the content), where a
             shown row carries a count. -->
        <SectionCredits
          v-if="decidedAsOf"
          :sources="AFTER_MOVING_SOURCES"
          :marked="false"
          own="Zählung"
          :as-of="formatDateDe(decidedAsOf)"
        >
          <SourceItems :sources="AFTER_MOVING_SOURCES" />
          <template #method>
            <dl>
              <MethodAfterMoving />
            </dl>
          </template>
        </SectionCredits>
      </div>
    </section>

    <!-- „Wo am meisten mitgeredet wurde": ordered by participation, never by
         outcome; the outcome beside the count on every closed row is what
         keeps it from being a leaderboard. A section of its own since
         19.12.2026: „Zuletzt Gesetz geworden" left „Was aus den Entwürfen
         wurde", and a heading over one list is decoration (`ui.md`). -->
    <section v-if="rankedStands" :aria-labelledby="RANKED.id" class="mt-12">
      <ListHeader
        :id="RANKED.id"
        :to="rankedHref(ranked?.gp, currentGp)"
        :noun="RANKED.noun"
        :total="rankedBox ? undefined : ranked?.total"
        :visible="rankedShown.length"
      >
        {{ RANKED.heading }}
      </ListHeader>
      <p class="mt-1 text-sm text-ink-secondary">
        {{ rankedLineDe(ranked?.gp, currentGp) }}
      </p>
      <EntryList :entries="rankedShown" :state="rankedBox" ordered :heading-level="3" class="mt-3" @retry="ministerial.refresh()">
        <!-- The outcomes on their way or failed: the rows stand without
             their chips meanwhile, said in the box's head. -->
        <template v-if="outcomesLine" #header>
          <GapNote :text="outcomesLine" class="text-sm text-ink-muted" />
        </template>
      </EntryList>
    </section>
  </div>
</template>
