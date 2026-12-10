<script setup lang="ts">
/**
 * „Länder" (10.12.2026): the Länder's own page. One preview across all
 * nine, the three open drafts that end next, built as the homepage's
 * Länder box builds them (`draftRows`, `compareRowsByFrist`, its unread
 * Länder and its coverage note), then „Nach Land": a row per Land
 * (`DoorRow`) with what is in Begutachtung there now, each to that Land's
 * list. Words and rules: `app/utils/levelPages.ts`.
 *
 * One request for both parts: the running Begutachtungen of every Land,
 * `/api/laender` without parameters, as the homepage and the choice
 * „Land" ask it, through `useLateFetch` under this page's key, so the
 * server waits two seconds at most for a cold Land.
 */
import type { LaenderResponse, LandSourceState } from '#shared/types'
import { compareRowsByFrist, draftRows } from '#shared/utils/draftOrder'
import { LAND_CODES, LAND_NAME } from '#shared/utils/laender'
import { SITE_LEVEL_LABEL_DE } from '#shared/utils/levelPaths'
import { useLateFetch } from '~/composables/useLateFetch'
import { HOME_LIST_DE, laenderDoorHead, laenderOpenEmptyDe } from '~/utils/doors'
import { halfState } from '~/utils/draftFilters'
import { viewOfRow } from '~/utils/entryView'
import { LAND_CHOICE_DE } from '~/utils/landChoice'
import { LAENDER_BLOCKS_DE, LEVEL_PAGES_DE, LEVEL_PREVIEW_ROWS, landLevelRows } from '~/utils/levelPages'
import { LIST_STATE_DE, type ListBoxStatus } from '~/utils/listState'

const DE = LEVEL_PAGES_DE.laender
const DRAFTS = LAENDER_BLOCKS_DE.drafts
const PER_LAND = LAENDER_BLOCKS_DE.perLand

usePageSeo({ title: DE.searchTitle, description: DE.description })

/* The homepage's budget for the Länder, 6 s. */
const { data, error, status, refresh } = useLateFetch<LaenderResponse>('/api/laender', () => ({}), {
  timeout: 6000,
  key: 'level-laender',
})
const state = computed(() => halfState(true, data.value, error.value))

/* THE OPEN DRAFTS OF ALL NINE, as the homepage's Länder box with none chosen. */
const openRows = computed(() => draftRows([], [], [], data.value?.items ?? []).sort(compareRowsByFrist))
const openShown = computed(() => openRows.value.slice(0, LEVEL_PREVIEW_ROWS).map(viewOfRow))
/* The heading's link and number, by the door's rule (`laenderDoorHead`). */
const head = computed(() => laenderDoorHead([], state.value, openRows.value.length))
/* The Länder that could not be read: one the answer does not name counts
 * as unreadable, never as none open; none is named while the answer is on
 * its way or failed as a whole. */
const unreadable = computed(() => {
  if (state.value !== 'ready') return []
  return LAND_CODES
    .map((land): LandSourceState => data.value?.sources.find((s) => s.land === land) ?? { land, state: 'unavailable', listUrl: '' })
    .filter((s): s is LandSourceState & { state: 'unavailable' | 'unreadable' } => s.state !== 'ok')
})
const retrying = computed(() => status.value === 'pending')
const boxState = computed<ListBoxStatus>(() => {
  if (state.value === 'loading') return { loading: DRAFTS.loading }
  if (state.value === 'ready' && !openRows.value.length && unreadable.value.length === LAND_CODES.length) {
    return { failed: { text: LIST_STATE_DE.failed } }
  }
  return null
})
const empty = computed(() => laenderOpenEmptyDe(LAND_CODES.length, unreadable.value.length))

/* „NACH LAND": a row per Land. */
const rows = computed(() => landLevelRows(state.value, data.value))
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
    </header>

    <section :aria-labelledby="DRAFTS.id" class="mt-10">
      <ListHeader
        :id="DRAFTS.id"
        :level="2"
        :to="head.href"
        :noun="head.noun"
        :total="head.total"
        :visible="openShown.length"
      >
        {{ DRAFTS.heading }}
      </ListHeader>
      <p class="mt-1 text-sm text-ink-secondary">
        {{ DRAFTS.note }}
      </p>
      <!-- As on the homepage: a failed request while earlier rows still
           stand, said above them; a Land that could not be read, named with
           the way to its own list. -->
      <LaenderFailedNote
        v-if="state === 'failed' && openShown.length"
        :laender="LAND_CODES"
        :retrying="retrying"
        class="mt-2 text-sm text-ink-muted"
        @retry="refresh()"
      />
      <GapNote v-for="s in unreadable" :key="s.land" :kind="s.state" class="mt-2 text-sm text-ink-muted">
        {{ LAND_NAME[s.land] }}<template v-if="s.listUrl"> –
          <ExternalLink :href="s.listUrl" class="link-inline font-medium">{{ LAND_CHOICE_DE.lookUp }}</ExternalLink></template>.
      </GapNote>
      <EntryList :entries="openShown" :state="boxState" :heading-level="3" class="mt-4" @retry="refresh()">
        <template #header>
          <!-- The Länder this list does not hold in full (`laufend`). -->
          <LandCoverageNote :lands="LAND_CODES" where="laufend" />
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
            <EmptyState :title="empty" :description="HOME_LIST_DE.openEmptyNext" />
          </div>
        </template>
      </EntryList>
      <p class="mt-3">
        <NuxtLink :to="DRAFTS.all.href" class="link-quiet text-sm font-medium">{{ DRAFTS.all.label }} →</NuxtLink>
      </p>
    </section>

    <section :aria-labelledby="PER_LAND.id" class="mt-12">
      <h2 :id="PER_LAND.id" class="section-heading">
        {{ PER_LAND.heading }}
      </h2>
      <p class="mt-1 text-sm text-ink-secondary">
        {{ PER_LAND.note }}
      </p>
      <ul role="list" class="mt-4">
        <DoorRow
          v-for="(row, i) in rows"
          :key="row.href"
          :label="row.label"
          :href="row.href"
          :status="row.status"
          label-tag="h3"
          :class="i === 0 && 'border-t'"
        />
      </ul>
    </section>

    <p class="mt-8">
      <NuxtLink :to="DE.wegeLink.href" class="link-quiet text-sm font-medium">
        {{ DE.wegeLink.label }} →
      </NuxtLink>
    </p>
  </div>
</template>
