<script setup lang="ts">
/**
 * The EU's lists on `/suche`, under the level's heading „EU" (10.12.2026):
 * the windows of the Commission's portal, the directives to transpose, the
 * acts drafts implement, the acts drafts only restate — the four lists of
 * `/eu/vorhaben` and `/eu-recht` — and the European Citizens' Initiatives, a page of their own
 * (`/eu/anliegen`). Each stays an answer of its own, by its list's view
 * function and `haystack` (`siteSearch.ts`), each link onto its list with
 * the term set (`?q=`, read by every list there on arrival).
 *
 * The two act lists count with every source, the Bund and all nine Länder,
 * as `/eu-recht` shows them: there is no choice of sources to follow any more
 * (`actSearch`).
 *
 * A list with hits stands as a box; the lists without a hit share one line;
 * the lists whose source could not be read share one gap sentence, and one
 * still loading says so on a line of its own — a gap is never folded into
 * „nothing found".
 */
import type { EuActsResponse, EuBuergerinitiativenResponse, EuFensterResponse, EuUmsetzungResponse } from '#shared/types'
import { todayIso } from '#shared/utils/format'
import { gapDe } from '#shared/utils/gaps'
import { euEciListView } from '~/utils/euEciList'
import { euFensterView } from '~/utils/euFenster'
import { euUmsetzungView } from '~/utils/euUmsetzung'
import { SEARCH_DE, SEARCH_HITS_SHOWN, actSearch, eciSearch, fensterSearch, searchGroupLink, umsetzungSearch, type EuSearchAnswer } from '~/utils/siteSearch'

const props = defineProps<{ query: string }>()

const today = todayIso()
const fenster = useFetch<EuFensterResponse>('/api/eu-recht/fenster', { lazy: true })
const eci = useFetch<EuBuergerinitiativenResponse>('/api/eu-recht/buergerinitiativen', { lazy: true })
const umsetzung = useFetch<EuUmsetzungResponse>('/api/eu-recht/umsetzung', { lazy: true })
const akte = useFetch<EuActsResponse>('/api/eu-recht', { lazy: true })

type Answer = EuSearchAnswer & { loading: boolean }
/* Loading while no answer came and no error; a failed request is a list
 * that could not be read (`hits: null`), as an answer that says so. */
const loadingOf = (f: { data: Ref<unknown>; error: Ref<unknown> }) => !f.data.value && !f.error.value
/* In `SEARCH_GROUPS`' order: the drafts' lists, then the initiatives. */
const answers = computed<Answer[]>(() => {
  const q = props.query
  const [acts, restating] = actSearch(akte.data.value ?? null, q, today)
  return [
    { ...fensterSearch(fenster.data.value ? euFensterView(fenster.data.value) : null, q), loading: loadingOf(fenster) },
    { ...umsetzungSearch(umsetzung.data.value ? euUmsetzungView(umsetzung.data.value, today) : null, q), loading: loadingOf(umsetzung) },
    { ...acts, loading: loadingOf(akte) },
    { ...restating, loading: loadingOf(akte) },
    { ...eciSearch(eci.data.value ? euEciListView(eci.data.value) : null, q), loading: loadingOf(eci) },
  ]
})
const withHits = computed(() => answers.value.filter((a) => a.hits?.length))
const loading = computed(() => answers.value.filter((a) => a.loading))
const unread = computed(() => answers.value.filter((a) => !a.loading && a.hits === null))
const none = computed(() => answers.value.filter((a) => a.hits?.length === 0))
</script>

<template>
  <div>
    <section v-for="{ group, hits } in withHits" :key="group.id" :aria-labelledby="`suche-${group.id}`" class="mt-6">
      <h3 :id="`suche-${group.id}`" class="font-semibold text-ink">{{ group.heading }}</h3>
      <ListBox class="mt-2">
        <template #header>
          <p class="text-sm text-ink-muted">{{ SEARCH_DE.count(hits!.length) }}</p>
        </template>
        <SearchHitList :hits="hits!.slice(0, SEARCH_HITS_SHOWN)" :query="query" :heading-level="4" />
      </ListBox>
      <p class="mt-3 text-sm">
        <NuxtLink :to="searchGroupLink(group, query)" class="inline-flex min-h-target items-center link-nav">{{ SEARCH_DE.allIn(hits!.length, group.list) }}<span aria-hidden="true">&nbsp;→</span></NuxtLink>
      </p>
    </section>
    <div class="mt-6 flex flex-col gap-2 text-sm text-ink-muted" aria-live="polite">
      <p v-for="{ group } in loading" :key="group.id">{{ group.heading }}: wird geladen …</p>
      <GapNotes :notes="unread.map(({ group }) => gapDe('unavailable', `${group.heading}.`))" />
      <p v-if="none.length">{{ SEARCH_DE.eu.noneIn(none.map((a) => a.group.heading)) }}</p>
    </div>
  </div>
</template>
