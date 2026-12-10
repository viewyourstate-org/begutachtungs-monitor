<script setup lang="ts">
/**
 * „Bund" (10.12.2026): the Bund's own page. It names the level's two
 * lists, each with its sentence and three rows: „Entwürfe des Bundes",
 * the open drafts that end next, Ministerialentwürfe and the RIS
 * Verordnungsentwürfe together, built as the homepage's Bund box builds
 * them (`draftRows`, `compareRowsByFrist`); „Anliegen an das Parlament",
 * three open ones in the list's own order. Words and rules:
 * `app/utils/levelPages.ts`.
 *
 * The rows are the lists' own (`EntryList` with its column line), as
 * approved. Every block asks through `useLateFetch` under this page's key,
 * so the server waits two seconds at most for a cold source; the
 * Ministerialentwürfe too, which carry the homepage and are awaited there.
 */
import type { AnliegenListResponse, DashboardPayload, DraftSummary, RisConsultationsResponse } from '#shared/types'
import { compareRowsByFrist, draftRows } from '#shared/utils/draftOrder'
import { SITE_LEVEL_LABEL_DE } from '#shared/utils/levelPaths'
import { BUND_ADDRESSES } from '#shared/utils/quellenAdressen'
import { useLateFetch } from '~/composables/useLateFetch'
import { HOME_LIST_DE } from '~/utils/doors'
import { halfState, pendingHalvesLine } from '~/utils/draftFilters'
import { viewOfRow, type EntryView } from '~/utils/entryView'
import { settledCount } from '~/utils/lateBlocks'
import {
  BUND_BLOCKS_DE,
  LEVEL_PAGES_DE,
  LEVEL_PREVIEW_ROWS,
  anliegenPreview,
  bundOpenBoxState,
  previewBoxState,
  previewTotal,
  type LevelPreview,
} from '~/utils/levelPages'

const DE = LEVEL_PAGES_DE.bund
const DRAFTS = BUND_BLOCKS_DE.drafts
const ANLIEGEN = BUND_BLOCKS_DE.anliegen

usePageSeo({ title: DE.searchTitle, description: DE.description })

/* The open Ministerialentwürfe, kept of the dashboard's answer alone
 * (`transform`); the homepage's budget, 10 s. */
const ministerial = useLateFetch<DraftSummary[], DashboardPayload>('/api/dashboard', () => ({}), {
  timeout: 10000,
  key: 'level-bund',
  transform: (r) => r.open,
})
/* The RIS half, the homepage's request with its budget (6 s, the RIS
 * corpus; warm it is milliseconds). */
const ris = useLateFetch<RisConsultationsResponse>('/api/ris-drafts', () => ({ status: 'open' }), {
  timeout: 6000,
  key: 'level-bund',
})
/* The Anliegen: lists and records together, up to 20 s on the server's
 * side, so 30 s, as the homepage's door. */
const anliegen = useLateFetch<LevelPreview<EntryView>, AnliegenListResponse>('/api/anliegen', () => ({}), {
  timeout: 30000,
  key: 'level-bund',
  transform: anliegenPreview,
})

/* THE OPEN DRAFTS, as the homepage's Bund box (`openRows`, `openState`). */
const meState = computed(() => halfState(true, ministerial.data.value, ministerial.error.value))
const risState = computed(() => halfState(true, ris.data.value, ris.error.value))
const openRows = computed(() => draftRows(ministerial.data.value ?? [], ris.data.value?.items ?? []).sort(compareRowsByFrist))
const openShown = computed(() => openRows.value.slice(0, LEVEL_PREVIEW_ROWS).map(viewOfRow))
const openState = computed(() => bundOpenBoxState(meState.value, risState.value, openShown.value.length))
/* The number waits for both halves, as on the homepage (`settledCount`). */
const openTotal = computed(() => (meState.value === 'ready' ? settledCount(openRows.value.length, [risState.value]) : undefined))
/* The RIS half on its way while rows stand: said under the box. */
const openPendingLine = computed(() => (openShown.value.length ? pendingHalvesLine(risState.value === 'loading', null) : null))

/* THE ANLIEGEN. */
const anliegenState = computed(() => halfState(true, anliegen.data.value, anliegen.error.value))
const anliegenAnswer = computed(() => (anliegen.data.value && anliegen.data.value !== 'unread' ? anliegen.data.value : null))
const anliegenShown = computed(() => anliegenAnswer.value?.rows ?? [])
const anliegenBox = computed(() => previewBoxState(anliegenState.value, anliegen.data.value, ANLIEGEN))
const anliegenTotal = computed(() => previewTotal(anliegenState.value, anliegen.data.value))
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
    </header>

    <section :aria-labelledby="DRAFTS.id" class="mt-10">
      <ListHeader
        :id="DRAFTS.id"
        :level="2"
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
      <!-- The RIS half failed: under the heading, as on the homepage, so the
           rows are not read as all that is open. Not where the
           Ministerialentwürfe failed too: the box then says that the open
           drafts cannot be shown, which holds for both halves. -->
      <GapNote v-if="risState === 'failed' && meState !== 'failed'" kind="unavailable" class="mt-2 text-sm text-ink-muted">
        {{ DRAFTS.risGap.object }} –
        <NuxtLink :to="DRAFTS.risGap.retry.href" class="link-inline font-medium">{{ DRAFTS.risGap.retry.label }}</NuxtLink>
        oder
        <ExternalLink :href="BUND_ADDRESSES.ris.href" class="link-inline font-medium">{{ DRAFTS.risGap.lookUp }}</ExternalLink>.
      </GapNote>
      <EntryList :entries="openShown" :state="openState" :heading-level="3" class="mt-4" @retry="ministerial.refresh()">
        <template #empty>
          <!-- None open, said only when the RIS half is known to be empty too. -->
          <div v-if="ris.data.value" class="p-4">
            <EmptyState :title="HOME_LIST_DE.bundOpenEmpty" :description="HOME_LIST_DE.openEmptyNext" />
          </div>
        </template>
      </EntryList>
      <p v-if="openPendingLine" class="mt-2 text-sm text-ink-muted">
        {{ openPendingLine }}
      </p>
      <p class="mt-3">
        <NuxtLink :to="DRAFTS.all.href" class="link-quiet text-sm font-medium">{{ DRAFTS.all.label }} →</NuxtLink>
      </p>
    </section>

    <section :aria-labelledby="ANLIEGEN.id" class="mt-12">
      <ListHeader
        :id="ANLIEGEN.id"
        :level="2"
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
      <!-- A kind whose list did not arrive, rows whose participation was
           not read: the list's own gap sentences, beside the rows. -->
      <template v-if="anliegenShown.length">
        <GapNote v-for="n in anliegenAnswer?.notes ?? []" :key="n" :text="n" class="mt-2 text-sm text-ink-muted" />
      </template>
      <EntryList
        :entries="anliegenShown"
        :state="anliegenBox"
        :lead="ANLIEGEN.columns.lead"
        :second-column="ANLIEGEN.columns.support"
        :heading-level="3"
        class="mt-4"
        @retry="anliegen.refresh()"
      >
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

    <p class="mt-8">
      <NuxtLink :to="DE.wegeLink.href" class="link-quiet text-sm font-medium">
        {{ DE.wegeLink.label }} →
      </NuxtLink>
    </p>
  </div>
</template>
