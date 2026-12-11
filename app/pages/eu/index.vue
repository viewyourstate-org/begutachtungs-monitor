<script setup lang="ts">
/**
 * „EU" (10.12.2026): the EU's own page. It names the level's three pages,
 * each with its sentence and the three rows that end next, in the order
 * of `/bund` (11.12.2026): where a reader can take part first,
 * „Rückmeldung geben" (the windows that close next) and „Anliegen
 * unterstützen" (the Citizens' Initiatives in the list's order), then
 * „EU-Recht in Österreich" (the directives whose deadline ends next).
 * Words and rules: `app/utils/levelPages.ts`.
 *
 * The rows are each list's own, under its column header (`EuPreviewBox`,
 * 11.12.2026), as `/bund` and `/laender` show the first rows of their
 * `EntryList`: a preview looks like the list one click later. Until then
 * the site search's short rows (`SearchHitList`), without a header.
 *
 * Every block asks its list's endpoint through `useLateFetch`, so the
 * server waits two seconds at most for a cold source, and keeps only its
 * preview (`transform`), under a key of this page's own.
 */
import type { Ref } from 'vue'
import type { EuBuergerinitiativenResponse, EuFensterResponse, EuUmsetzungResponse } from '#shared/types'
import { todayIso } from '#shared/utils/format'
import { SITE_LEVEL_LABEL_DE } from '#shared/utils/levelPaths'
import { useLateFetch } from '~/composables/useLateFetch'
import { halfState } from '~/utils/draftFilters'
import {
  EU_BLOCKS_DE,
  euBlockDe,
  LEVEL_BUDGET_MS,
  LEVEL_PAGES_DE,
  LEVEL_PREVIEW_ROWS,
  eciPreview,
  fensterPreview,
  previewBoxState,
  previewTotal,
  umsetzungPreview,
  type LevelPreview,
} from '~/utils/levelPages'
import type { EuEciRowView } from '~/utils/euEciList'
import type { EuFensterRowView } from '~/utils/euFenster'
import type { EuUmsetzungRowView } from '~/utils/euUmsetzung'

const DE = LEVEL_PAGES_DE.eu

usePageSeo({ title: DE.searchTitle, description: DE.description })

const umsetzung = useLateFetch<LevelPreview<EuUmsetzungRowView>, EuUmsetzungResponse>('/api/eu-recht/umsetzung', () => ({}), {
  timeout: LEVEL_BUDGET_MS['/api/eu-recht/umsetzung'],
  key: 'level-eu',
  transform: (r) => umsetzungPreview(r, todayIso()),
})
const fenster = useLateFetch<LevelPreview<EuFensterRowView>, EuFensterResponse>('/api/eu-recht/fenster', () => ({}), {
  timeout: LEVEL_BUDGET_MS['/api/eu-recht/fenster'],
  key: 'level-eu',
  transform: fensterPreview,
})
const eci = useLateFetch<LevelPreview<EuEciRowView>, EuBuergerinitiativenResponse>('/api/eu-recht/buergerinitiativen', () => ({}), {
  timeout: LEVEL_BUDGET_MS['/api/eu-recht/buergerinitiativen'],
  key: 'level-eu',
  transform: eciPreview,
})

/* The blocks in the page's order, each with where its answer stands and
 * its rows as its list draws them (`EuPreviewBox`). */
type PreviewFetch<Row> = { data: Ref<LevelPreview<Row> | null | undefined>; error: typeof umsetzung.error; refresh: () => Promise<void> }
function section<Row>(block: (typeof EU_BLOCKS_DE)[number], fetched: PreviewFetch<Row>) {
  const data = fetched.data.value
  const state = halfState(true, data, fetched.error.value)
  const preview = data && data !== 'unread' ? data : null
  return {
    block,
    refresh: fetched.refresh,
    boxState: previewBoxState(state, data, block),
    total: previewTotal(state, data),
    rows: preview?.rows ?? [],
    empty: preview?.empty ?? null,
    notes: preview?.notes ?? [],
  }
}
const sections = computed(() => {
  const f = section<EuFensterRowView>(euBlockDe('eu-vorhaben'), fenster)
  const e = section<EuEciRowView>(euBlockDe('eu-anliegen'), eci)
  const u = section<EuUmsetzungRowView>(euBlockDe('eu-recht'), umsetzung)
  // In `EU_BLOCKS_DE`'s order.
  const byId = {
    'eu-vorhaben': { ...f, list: { kind: 'fenster' as const, rows: f.rows } },
    'eu-anliegen': { ...e, list: { kind: 'eci' as const, rows: e.rows } },
    'eu-recht': { ...u, list: { kind: 'umsetzung' as const, rows: u.rows } },
  }
  return EU_BLOCKS_DE.map((b) => byId[b.id as keyof typeof byId])
})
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
        :visible="Math.min(LEVEL_PREVIEW_ROWS, s.rows.length)"
      >
        {{ s.block.heading }}
      </ListHeader>
      <p class="mt-1 text-sm text-ink-secondary">
        {{ s.block.note }}
      </p>
      <!-- The list's own rows under its column header (`EuPreviewBox`).
           The loading line and the failure stand in the rows' place, with
           the way to ask again (`ListBoxState`); none in the list's words. -->
      <EuPreviewBox
        :list="s.list"
        :state="s.boxState"
        :empty="s.empty"
        :notes="s.notes"
        class="mt-4"
        @retry="s.refresh()"
      />
    </section>

  </div>
</template>
