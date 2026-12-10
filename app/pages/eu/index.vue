<script setup lang="ts">
/**
 * „EU" (10.12.2026): the EU's own page. It names the level's three pages
 * in the order the maintainer chose, each with its sentence and the three
 * rows that end next: „EU-Recht in Österreich" (the directives whose
 * deadline ends next), „Vorhaben der EU" (the windows that close next),
 * „Anliegen an die EU" (the Citizens' Initiatives in the list's order).
 * Words and rules: `app/utils/levelPages.ts`.
 *
 * The rows are the site search's short rows (`SearchHitList` in a
 * `ListBox`, no column line), as approved: the three lists differ in
 * their columns, and a preview names what a row is, not its figures.
 *
 * Every block asks its list's endpoint through `useLateFetch`, so the
 * server waits two seconds at most for a cold source, and keeps only its
 * preview (`transform`), under a key of this page's own.
 */
import type { EuBuergerinitiativenResponse, EuFensterResponse, EuUmsetzungResponse } from '#shared/types'
import { todayIso } from '#shared/utils/format'
import { SITE_LEVEL_LABEL_DE } from '#shared/utils/levelPaths'
import { useLateFetch } from '~/composables/useLateFetch'
import { halfState } from '~/utils/draftFilters'
import {
  EU_BLOCKS_DE,
  LEVEL_PAGES_DE,
  LEVEL_PREVIEW_ROWS,
  eciPreview,
  fensterPreview,
  previewBoxState,
  previewTotal,
  umsetzungPreview,
  type LevelPreview,
} from '~/utils/levelPages'
import type { SearchHit } from '~/utils/siteSearch'

const DE = LEVEL_PAGES_DE.eu

usePageSeo({ title: DE.searchTitle, description: DE.description })

/* The EU's budget, as the homepage's doors: the portal, the register and the Cellar, 20 s. */
const EU_TIMEOUT = 20000
const umsetzung = useLateFetch<LevelPreview<SearchHit>, EuUmsetzungResponse>('/api/eu-recht/umsetzung', () => ({}), {
  timeout: EU_TIMEOUT,
  key: 'level-eu',
  transform: (r) => umsetzungPreview(r, todayIso()),
})
const fenster = useLateFetch<LevelPreview<SearchHit>, EuFensterResponse>('/api/eu-recht/fenster', () => ({}), {
  timeout: EU_TIMEOUT,
  key: 'level-eu',
  transform: fensterPreview,
})
const eci = useLateFetch<LevelPreview<SearchHit>, EuBuergerinitiativenResponse>('/api/eu-recht/buergerinitiativen', () => ({}), {
  timeout: EU_TIMEOUT,
  key: 'level-eu',
  transform: eciPreview,
})

/* The blocks in the page's order, each with where its answer stands. */
const fetches = [umsetzung, fenster, eci] as const
const sections = computed(() => EU_BLOCKS_DE.map((block, i) => {
  const { data, error, refresh } = fetches[i]!
  const state = halfState(true, data.value, error.value)
  const preview = data.value && data.value !== 'unread' ? data.value : null
  return {
    block,
    refresh,
    boxState: previewBoxState(state, data.value, block),
    total: previewTotal(state, data.value),
    hits: preview?.rows ?? [],
    empty: preview?.empty ?? null,
    notes: preview?.notes ?? [],
  }
}))
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <header>
      <h1 class="page-title">
        {{ SITE_LEVEL_LABEL_DE.eu }}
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

    <section
      v-for="(s, i) in sections"
      :key="s.block.id"
      :aria-labelledby="s.block.id"
      :class="i === 0 ? 'mt-10' : 'mt-12'"
    >
      <ListHeader
        :id="s.block.id"
        :to="s.block.to"
        :noun="s.block.noun"
        :total="s.total"
        :visible="Math.min(LEVEL_PREVIEW_ROWS, s.hits.length)"
      >
        {{ s.block.heading }}
      </ListHeader>
      <p class="mt-1 text-sm text-ink-secondary">
        {{ s.block.note }}
      </p>
      <!-- The search's short rows (`SearchHitList`), as approved. The
           loading line and the failure stand in the rows' place, with the
           way to ask again (`ListBoxState`); none in the list's words. -->
      <ListBox class="mt-4">
        <!-- What the list says beside the same count (the portal's page
             cap): in the box's head while rows stand; without rows it
             takes their place. -->
        <template v-if="s.hits.length && s.notes.length" #header>
          <GapNote v-for="n in s.notes" :key="n" :text="n" class="text-sm text-ink-muted" />
        </template>
        <ListBoxState :state="s.boxState" @retry="s.refresh()">
          <SearchHitList v-if="s.hits.length" :hits="s.hits" query="" :heading-level="3" />
          <div v-else class="px-4 py-3 text-sm text-ink-muted">
            <p v-if="s.empty">
              {{ s.empty }}
            </p>
            <GapNote v-for="n in s.notes" :key="n" :text="n" />
          </div>
        </ListBoxState>
      </ListBox>
    </section>

  </div>
</template>
