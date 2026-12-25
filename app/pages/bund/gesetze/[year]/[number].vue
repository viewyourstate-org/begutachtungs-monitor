<script setup lang="ts">
/**
 * One Grundsatzgesetz by its Kundmachung — `/bund/gesetze/2025/44` — and the
 * Land drafts of the window that carry it out. The EU act page's anatomy (`/eu/<kind>/<year>/<number>`):
 * the detail pages' head, then the drafts — one chart with the Kundmachung
 * as the mark over the lanes (`EuTimelineChart`), then the drafts as the
 * lists' rows (`EntryList`).
 *
 * THE FRIST IN THE ACT'S OWN WORDS (rule D6): „Die Ausführungsgesetze der
 * Länder sind binnen eines Jahres zu erlassen." quoted, never a computed
 * date, a countdown, „überfällig" or a day count — the clause counts from a
 * day the act sets itself, and a Land's draft may be a second step.
 * Counts are drafts, never Länder.
 *
 * THE SKELETON of every detail page (`DetailPage`), without a state card:
 * a Grundsatzgesetz has no procedure the page follows, only the drafts
 * that carry it out, one chapter (`DetailSection`, `#laender`).
 *
 * NO OVERVIEW, NO NAV ENTRY: about five Grundsatzgesetze a year — an index
 * would look empty. The pages are reached from the Land drafts' fact and
 * from the Ministerialentwurf's line.
 */
import { EXCEPT_CLOSED_DE } from '#shared/utils/laender'
import { BUND_BACK_DE } from '#shared/utils/levelPaths'
import { isGazetteNumber } from '#shared/utils/pageNumbers'
import { bundPagePath } from '#shared/utils/pagePaths'
import type { BundLandActResponse } from '#shared/types'
import { toCanonicalAddress } from '~/composables/toCanonicalAddress'
import { bundLandActPageView } from '~/utils/bundesrecht'

definePageMeta({
  middleware: [
    (to) => {
      const { year, number } = to.params as Record<string, unknown>
      if (isGazetteNumber(String(year ?? ''), String(number ?? ''))) return toCanonicalAddress(to, bundPagePath('gesetz', String(year), String(number)))
    },
  ],
  validate: (route) => isGazetteNumber(String(route.params.year ?? ''), String(route.params.number ?? '')),
})

const route = useRoute()
/* `lazy` (12.11.2026), as on the draft pages: a click shows this page at
 * once, in `FetchGate`'s loading state, instead of holding the previous one
 * until the answer is there. The server waits all the same, so the status
 * below is still set where the answer is known. */
const { data, status, error, refresh } = await useFetch<BundLandActResponse>(`/api/bundesrecht/${route.params.year}/${route.params.number}`, { lazy: true })
const view = computed(() => (data.value ? bundLandActPageView(data.value) : null))

/* An act the map does not hold (404) and a map not built yet (503) are no
 * failure to retry — each is said in the page, as on the EU act page. */
const answer = computed<'unbekannt' | 'ungebaut' | null>(() => {
  const code = (error.value as { statusCode?: number } | null)?.statusCode
  return code === 404 ? 'unbekannt' : code === 503 ? 'ungebaut' : null
})
if (import.meta.server && answer.value) {
  const event = useRequestEvent()
  if (event) setResponseStatus(event, answer.value === 'unbekannt' ? 404 : 503)
}

usePageSeo({
  title: () => view.value?.title ?? 'Grundsatzgesetz',
  description: () => (view.value
    ? `${view.value.title}${view.value.subject ? ` – ${view.value.subject}` : ''}: welche Entwürfe der Länder das Grundsatzgesetz ausführen.`
    : 'Welche Entwürfe der Länder ein Grundsatzgesetz des Bundes ausführen.'),
})

const citation = computed(() => (view.value ? `${view.value.subject ? `${view.value.subject}, ` : ''}${view.value.title}` : ''))
</script>

<template>
  <DetailPage
    :status="status"
    :error="error"
    :data="view"
    loading-label="Grundsatzgesetz wird geladen …"
    :back="BUND_BACK_DE"
    :replaced="answer !== null"
    @retry="refresh()"
  >
    <template #replacement>
      <h1 class="page-title">
        Grundsatzgesetz des Bundes
      </h1>
      <EmptyState
        class="mt-10"
        :title="answer === 'unbekannt' ? 'Unter dieser Nummer kennt der Monitor kein Grundsatzgesetz.' : 'Gerade nicht abrufbar: Die Übersicht wird gerade erstellt.'"
        :description="answer === 'unbekannt' ? 'Weder ein Entwurf der Länder im Fenster dieser Gesetzgebungsperiode noch die Suche im Bundesgesetzblatt nennt es.' : 'Sobald der Monitor die Entwürfe der Länder einmal gelesen hat, steht das Gesetz hier mit seinen Entwürfen.'"
      >
        <NuxtLink :to="BUND_BACK_DE.to" class="link-nav">{{ BUND_BACK_DE.label }}</NuxtLink>
      </EmptyState>
    </template>
    <template #header="{ data: page }">
      <DraftHeader :title="page.title">
        <template #source>
          <span class="inline-flex flex-wrap items-center gap-x-4">
            <ExternalLink :href="page.risUrl" class="link-inline tap-target">Im RIS ansehen</ExternalLink>
            <CiteButton :text="citation" subject="Das Gesetz" />
          </span>
        </template>
        <template #identity>
          <span class="text-sm font-medium text-ink-muted">Grundsatzgesetz des Bundes</span>
        </template>
        <p v-if="page.subject" class="mt-1 text-sm text-ink-secondary">
          {{ page.subject }}
        </p>
        <p class="mt-2 text-sm text-ink-secondary">
          <template v-if="page.kundmachung">{{ page.kundmachung }}</template><template v-if="page.vorlage"><template v-if="page.kundmachung"> ·&nbsp;</template>Vorlage {{ page.vorlage }}</template><template v-if="page.me"> ·&nbsp;Ministerialentwurf <NuxtLink :to="page.me.path" class="link-inline">{{ page.me.citation }}</NuxtLink></template>
        </p>
        <!-- The Frist as the act sets it, in its own words (D6). -->
        <p v-if="page.fristClause" class="mt-2 text-sm text-ink-secondary">
          Laut Grundsatzgesetz: „{{ page.fristClause }}“
        </p>
      </DraftHeader>
    </template>
    <template #default="{ data: page }">
      <DetailSection id="laender" heading="Entwürfe der Länder, die es ausführen">
        <!-- One block: the count introduces the list it counts, the chart
             and the rows read as one figure, and the credit line belongs to
             the list, close under it (`SectionCredits`'s own margin). -->
        <div>
          <p v-if="page.count" class="text-sm text-ink-secondary">
            {{ page.count }}
          </p>
          <EuTimelineChart v-if="page.chart" :chart="page.chart" :class="page.count ? 'mt-4' : ''" />
          <EntryList v-if="page.entries.length" :entries="page.entries" :class="page.count || page.chart ? 'mt-6' : ''">
            <!-- What could not be read, in the box's head: a gap sentence, its lead word set apart. -->
            <template v-if="page.incomplete.length" #header>
              <GapNote v-for="note in page.incomplete" :key="note" :text="note" class="text-sm text-ink-muted" />
            </template>
            <template #evidence="{ entry }">
              <span v-if="page.partial[entry.key]" class="text-sm text-ink-muted">{{ page.partial[entry.key] }}</span>
              <span v-if="page.said[entry.key]" class="sr-only">{{ page.said[entry.key] }}</span>
            </template>
          </EntryList>
          <template v-else>
            <GapNote v-for="(note, i) in page.incomplete" :key="note" :text="note" class="text-sm text-ink-muted" :class="page.count && !i ? 'mt-4' : ''" />
            <!-- A state, no gap (`docs/decisions/ui.md`): no draft carries
                 it out yet; what could not be read is the gap above. -->
            <p class="text-ink-secondary" :class="page.count || page.incomplete.length ? 'mt-4' : ''">
              Noch kein Entwurf der Länder{{ EXCEPT_CLOSED_DE }} im Fenster führt es aus.
            </p>
          </template>
          <SectionCredits :sources="[]" :marked="false">
            <span>Quellen:</span>
            <span>Bundesgesetzblatt (RIS)</span>
            <span v-if="page.entries.length">Dokumente der Länder</span>
            <template #method>
              <MethodBundLand />
            </template>
          </SectionCredits>
        </div>
      </DetailSection>
    </template>
  </DetailPage>
</template>
