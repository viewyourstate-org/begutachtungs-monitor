<script setup lang="ts">
/**
 * „Länder" (10.12.2026): the Länder's own page. In its head the choice
 * „Land", the chips of the Länder's lists at the place they have there
 * (`LandChoiceLinks`), with what the numbers count, which Länder are not
 * counted in full and which could not be read. Then one preview across
 * all nine, the three open drafts that end next (`draftRows`,
 * `compareRowsByFrist`), and „Zuletzt Gesetz geworden", the Länder's
 * newest Kundmachungen, which stood under „Was daraus wurde" on the
 * homepage until 10.12.2026. Words and rules: `app/utils/levelPages.ts`.
 *
 * The Land is chosen with the lists' chips and not with a row per Land
 * („Nach Land", for a few hours): the Länder's drafts are one list and the
 * Land a choice at its head, and a reader met the same choice in two
 * shapes on neighbouring pages (`docs/decisions/lists.md`).
 *
 * One request for the choice and the preview: the running Begutachtungen
 * of every Land, `/api/laender` without parameters, through `useLateFetch`
 * under this page's key, so the server waits two seconds at most for a
 * cold Land, and the chips' numbers and the rows cannot disagree. The
 * homepage's row counts the same answer by the same function
 * (`laenderOpenCountOf`).
 */
import type { DashboardEnacted, DashboardLaender, DashboardPayload, LaenderResponse } from '#shared/types'
import { compareRowsByFrist, draftRows } from '#shared/utils/draftOrder'
import { LAND_CODES, LAND_NAME } from '#shared/utils/laender'
import { SITE_LEVEL_LABEL_DE } from '#shared/utils/levelPaths'
import { useLateFetch } from '~/composables/useLateFetch'
import { halfState } from '~/utils/draftFilters'
import { viewOfLand, viewOfRow } from '~/utils/entryView'
import { LAND_CHOICE_BUDGET_MS } from '~/utils/landChoice'
import {
  LAENDER_BLOCKS_DE,
  LAENDER_NOT_TO_BGBL_DE,
  LAENDER_RANKED_GAP_DE,
  LAENDER_TO_BGBL,
  LEVEL_PAGES_DE,
  LEVEL_PREVIEW_ROWS,
  isFallbackGp,
  laenderEnactedEmptyDe,
  laenderEnactedHref,
  laenderEnactedLineDe,
  laenderEnactedPreviewOf,
  laenderOpenCountOf,
  laenderOpenEmptyDe,
  laenderOpenTotal,
  unreadLandSources,
} from '~/utils/levelPages'
import { LIST_STATE_DE, type ListBoxStatus } from '~/utils/listState'

const DE = LEVEL_PAGES_DE.laender
const DRAFTS = LAENDER_BLOCKS_DE.drafts
const ENACTED = LAENDER_BLOCKS_DE.enacted

usePageSeo({ title: DE.searchTitle, description: DE.description })

/* The choice's budget, as on the Länder's lists: Salzburg's register needs
 * thirteen seconds cold, and the page shows its loading words that long
 * before it would call the Länder unavailable. */
const { data, error, status, refresh } = useLateFetch<LaenderResponse>('/api/laender', () => ({}), {
  timeout: LAND_CHOICE_BUDGET_MS,
  key: 'level-laender',
})
const state = computed(() => halfState(true, data.value, error.value))

/* The periods „Zuletzt Gesetz geworden" is read over: the Länder's newest
 * laws are read over the window of the Bund's (the running period, or the
 * one before during its fallback), and the fallback is known against the
 * running period. Each kept to its period alone (`transform`). */
const running = useLateFetch<Pick<DashboardPayload, 'gp'>, DashboardPayload>('/api/dashboard', () => ({}), {
  timeout: 10000,
  key: 'level-laender',
  transform: (r) => ({ gp: r.gp }),
})
const bundEnacted = useLateFetch<Pick<DashboardEnacted, 'gp'>, DashboardEnacted>('/api/dashboard/enacted', () => ({}), {
  timeout: 10000,
  key: 'level-laender',
  transform: (r) => ({ gp: r.gp }),
})
await bundEnacted

/* The Länder's newest Kundmachungen (30.10.2026), over the Bund's
 * Kundmachungen' period, so registered after they settled: the period is
 * part of the key, and the key the server rendered under must be the key
 * the browser hydrates with. Where they missed the server's deadline it
 * asks without a period (the endpoint's default, the running one) and asks
 * again once they arrive. 0.5 s warm, a cached cut of the lists behind
 * the link. */
const recent = useLateFetch<ReturnType<typeof laenderEnactedPreviewOf>, DashboardLaender>(
  '/api/dashboard/laender',
  () => ({ gp: bundEnacted.data.value?.gp }),
  { timeout: 4000, key: 'level-laender', transform: laenderEnactedPreviewOf },
)

/* THE OPEN DRAFTS OF ALL NINE. */
const openRows = computed(() => draftRows([], [], [], data.value?.items ?? []).sort(compareRowsByFrist))
const openShown = computed(() => openRows.value.slice(0, LEVEL_PREVIEW_ROWS).map(viewOfRow))
/* The heading's number, the homepage's row's (`laenderOpenCountOf`), only
 * once the Länder answered; and the Länder that could not be read — one
 * the answer does not name counts as unreadable, never as none open; none
 * while the answer is on its way or failed as a whole. The choice in the
 * page's head names each of them; here they decide the box's own words. */
const count = computed(() => (data.value ? laenderOpenCountOf(data.value) : null))
const openTotal = computed(() => laenderOpenTotal(state.value, count.value?.open ?? 0))
const unreadable = computed(() => (state.value === 'ready' ? count.value?.unread ?? [] : []))
const retrying = computed(() => status.value === 'pending')
const boxState = computed<ListBoxStatus>(() => {
  if (state.value === 'loading') return { loading: DRAFTS.loading }
  if (state.value === 'ready' && !openRows.value.length && unreadable.value.length === LAND_CODES.length) {
    return { failed: { text: LIST_STATE_DE.failed } }
  }
  return null
})
const empty = computed(() => laenderOpenEmptyDe(unreadable.value.length))

/* „ZULETZT GESETZ GEWORDEN": the newest Kundmachungen of the Länder the
 * monitor follows to the Landesgesetzblatt (`LAENDER_TO_BGBL`); the two it
 * does not are named once (`LAENDER_NOT_TO_BGBL_DE`). */
const recentState = computed(() => halfState(true, recent.data.value, recent.error.value))
const recentShown = computed(() => (recent.data.value?.rows ?? []).map(viewOfLand))
const recentUnreadable = computed(() => (recentState.value === 'ready' ? unreadLandSources(LAENDER_TO_BGBL, recent.data.value?.sources) : []))
const recentRetrying = computed(() => recent.status.value === 'pending')
const recentBox = computed<ListBoxStatus>(() => {
  if (!LAENDER_TO_BGBL.length) return null
  if (recentState.value === 'loading') return { loading: ENACTED.loading }
  if (recentState.value === 'ready' && !recentShown.value.length && recentUnreadable.value.length === LAENDER_TO_BGBL.length) {
    return { failed: { text: LIST_STATE_DE.failed } }
  }
  return null
})
const recentEmpty = computed(() => laenderEnactedEmptyDe(recentUnreadable.value.map((s) => s.land)))
/* The sentence names the window the rows were read over: the answer's
 * period, else the Bund's, else the running one. */
const enactedGp = computed(() => bundEnacted.data.value?.gp ?? null)
const recentLine = computed(() => laenderEnactedLineDe(
  recent.data.value?.gp ?? enactedGp.value ?? running.data.value?.gp ?? null,
  (recent.data.value?.rows ?? []).some((d) => d.stage && d.stage !== 'unknown' && d.stage.via === 'suche'),
))
const recentHref = computed(() => laenderEnactedHref(isFallbackGp(enactedGp.value, running.data.value?.gp) ? enactedGp.value : null))
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <header>
      <h1 class="page-title">
        {{ SITE_LEVEL_LABEL_DE.laender }}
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
      <!-- The choice „Land", at the place it has on the Länder's lists,
           from this page's own request. None of the ten is this page. -->
      <LandChoiceLinks
        :current="null"
        overview
        :carried="{}"
        :state="state"
        :answer="data"
        :retrying="retrying"
        class="mt-6"
        @retry="refresh()"
      />
    </header>

    <section :aria-labelledby="DRAFTS.id" class="mt-10">
      <ListHeader
        :id="DRAFTS.id"
        :to="DRAFTS.to"
        :noun="DRAFTS.noun"
        :total="openTotal"
        :visible="openShown.length"
      >
        {{ DRAFTS.heading }}
      </ListHeader>
      <p class="mt-1 text-sm text-ink-secondary">
        {{ DRAFTS.note }}
      </p>
      <!-- No column „Stellungnahmen", as on every list of the Länder
           (`listSortKeys`): the page's closing line says why. -->
      <EntryList :entries="openShown" :state="boxState" :count-column="null" :heading-level="3" class="mt-4" @retry="refresh()">
        <!-- A failed request while earlier rows still stand: in the box's
             head. Which Länder are not held in full and which could not be
             read stands once, under the choice in the page's head, a few
             lines up, and is not repeated at the box. -->
        <template v-if="state === 'failed' && openShown.length" #header>
          <LaenderFailedNote
            :laender="LAND_CODES"
            :retrying="retrying"
            class="text-sm text-ink-muted"
            @retry="refresh()"
          />
        </template>
        <template #empty>
          <LaenderFailedNote
            v-if="state === 'failed'"
            :laender="LAND_CODES"
            :retrying="retrying"
            class="p-4 text-sm text-ink-muted"
            @retry="refresh()"
          />
          <div v-else-if="empty" class="p-4">
            <EmptyState :title="empty" :description="DRAFTS.emptyNext" />
          </div>
        </template>
      </EntryList>
      <p class="mt-3">
        <NuxtLink :to="DRAFTS.all.href" class="link-quiet text-sm font-medium">{{ DRAFTS.all.label }} →</NuxtLink>
      </p>
    </section>

    <!-- „Zuletzt Gesetz geworden": the Bund's grammar, for the Länder. -->
    <section :aria-labelledby="ENACTED.id" class="mt-12">
      <ListHeader :id="ENACTED.id" :to="recentHref" :noun="ENACTED.noun">
        {{ ENACTED.heading }}
      </ListHeader>
      <p class="mt-1 text-sm text-ink-secondary">
        {{ recentLine }}
      </p>
      <EntryList :entries="recentShown" :state="recentBox" :count-column="null" :heading-level="3" class="mt-4" @retry="recent.refresh()">
        <!-- What the rows do not hold, in the box's head: first what
             failed just now, then what the monitor never holds. -->
        <template #header>
          <!-- The request failed while earlier rows still stand. Without
               rows the box says it in their place (`#empty`). -->
          <LaenderFailedNote
            v-if="recentState === 'failed' && recentShown.length"
            :laender="LAENDER_TO_BGBL"
            :retrying="recentRetrying"
            :what="ENACTED.what"
            class="text-sm text-ink-muted"
            @retry="recent.refresh()"
          />
          <!-- A Land that could not be read is named: its rows are missing,
               and the box must not read as if it had promulgated nothing. -->
          <GapNote v-for="s in recentUnreadable" :key="s.land" :kind="s.state" class="text-sm text-ink-muted">
            {{ LAND_NAME[s.land] }}<template v-if="s.listUrl"> –
              <ExternalLink :href="s.listUrl" class="link-inline font-medium">{{ LAND_CHOICE_DE.lookUp }}</ExternalLink></template>.
          </GapNote>
          <GapNote v-if="LAENDER_NOT_TO_BGBL_DE && LAENDER_TO_BGBL.length" :text="LAENDER_NOT_TO_BGBL_DE" class="text-sm text-ink-muted" />
          <LandCoverageNote :lands="LAENDER_TO_BGBL" where="kundgemacht" />
        </template>
        <template #empty>
          <!-- No Land is followed that far: the reason in the rows' place. -->
          <GapNote v-if="!LAENDER_TO_BGBL.length && LAENDER_NOT_TO_BGBL_DE" :text="LAENDER_NOT_TO_BGBL_DE" class="p-4 text-sm text-ink-muted" />
          <LaenderFailedNote
            v-else-if="recentState === 'failed'"
            :laender="LAENDER_TO_BGBL"
            :retrying="recentRetrying"
            :what="ENACTED.what"
            class="p-4 text-sm text-ink-muted"
            @retry="recent.refresh()"
          />
          <p v-else-if="recentEmpty" class="p-4 text-sm text-ink-muted">
            {{ recentEmpty }}
          </p>
        </template>
      </EntryList>
    </section>

    <!-- No ranking for the Länder, and why, once: a list the page does not
         have, so the page's closing line and not a note of the box above
         it; set as the Länder lists' closing line (`/laender/alle`). -->
    <GapNote :text="LAENDER_RANKED_GAP_DE" class="mt-8 text-sm text-ink-secondary" />

  </div>
</template>
