<script setup lang="ts">
/**
 * The homepage (10.12.2026): the header explained. The head as before —
 * the promise, the search, the ways to follow —, then one row per header
 * item in its order (EU, Bund, Länder, Wege, Daten), each with its
 * sentence, and for the three levels what is open there now, the number
 * the level's page states (`app/utils/home.ts`).
 *
 * Until then the page had two chapters by level, „Jetzt mitreden" and „Was
 * daraus wurde", with the open lists, the doors and the newest laws: the
 * three levels stood twice, on a page 5,139 px tall at 1,280 px and
 * 9,168 px on a phone. Each list now stands on its level's page, one click
 * away, with the same words and rules (`app/utils/levelPages.ts`).
 *
 * WHAT A LEVEL'S ROW CARRIES (11.12.2026): under its number and sentence
 * the first row of the level's own list, in the box its page draws, by
 * the same component (`EuPreviewBox`, `BundOpenBox`, `LaenderOpenBox`):
 * the homepage looks like the list one click later. The box stands in the
 * page's words while the answer is on its way or after a failure, and the
 * row's head then says nothing (`homeHeadStatus`): one place for each
 * fact. The Bund's row carries its topics line above the box. Wege and
 * Daten stand apart under the levels, as background.
 *
 * THE ANSWERS COME LATE (`useLateFetch`): the server waits two seconds at
 * most for each, and a box whose answer missed the deadline stands in its
 * loading words until the browser has asked again. Each keeps only its
 * count, its notes and the row that ends next (`transform`, `homeFensterOf`,
 * `homeMinisterialOf`, `homeRisOf`, `homeLaenderOf`), so the page's
 * payload carries no list. The budgets are the level pages' own.
 */
import type { DashboardPayload, EuFensterResponse, LaenderResponse, LandConsultation, RisConsultation, RisConsultationsResponse } from '#shared/types'
import { MAX_LIST_QUERY_CHARS } from '#shared/utils/queryParams'
import { useLateFetch } from '~/composables/useLateFetch'
import { halfState } from '~/utils/draftFilters'
import { viewOfRow } from '~/utils/entryView'
import type { EuFensterRowView } from '~/utils/euFenster'
import {
  HOME_DE,
  HOME_LEVEL_ROWS,
  HOME_MORE_ROWS,
  HOME_TOPICS_LEAD_DE,
  homeBundStatus,
  homeEuStatus,
  homeFensterOf,
  homeFirstRows,
  homeHeadStatus,
  homeLaenderOf,
  homeLaenderStatus,
  homeMinisterialOf,
  homeRisOf,
  homeTopicRedirect,
  type HomeMinisterial,
} from '~/utils/home'
import { EU_BLOCKS_DE, levelCountOf, previewBoxState, type LaenderOpenCount, type LevelPreview } from '~/utils/levelPages'
import { SEARCH_DE } from '~/utils/siteSearch'

definePageMeta({
  middleware: [
    // The Bund's box under topics (`/?thema=…`, 03.12.2026) left with the
    // box: an old link lands on the list it led to, with its topics.
    (to) => {
      const target = homeTopicRedirect(to.query.thema)
      if (target) return navigateTo(target, { redirectCode: 301 })
    },
  ],
})

const { siteUrl } = useRuntimeConfig().public

usePageSeo({
  // The one title that does not follow the template: the home page is what a
  // search for the name finds, and a result reading „Start · …" says
  // nothing about what the site is. Name first, then what it is for.
  title: HOME_DE.title,
  description: HOME_DE.description,
})
// Homepage shares (the demo case) lead with the product name — the
// preview's half overridden after `usePageSeo`, as its doc comment says.
useSeoMeta({ ogTitle: HOME_DE.ogTitle })

useHead({
  titleTemplate: '%s',
  // WebSite markup is what Google reads for the site name above a result —
  // without it the name is guessed from the domain.
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Begutachtungs-Monitor',
      url: `${siteUrl}/`,
      inLanguage: 'de-AT',
      description: HOME_DE.description,
    }),
  }],
})

/* The EU: the Commission's open windows, as `/eu` counts them, and the
 * one that closes next, as „Vorhaben der EU" draws it. */
const fenster = useLateFetch<LevelPreview<EuFensterRowView>, EuFensterResponse>('/api/eu-recht/fenster', () => ({}), {
  timeout: 20000,
  key: 'home',
  transform: homeFensterOf,
})
/* The Bund: the open Ministerialentwürfe and the RIS Verordnungsentwürfe,
 * each half's count, as `/bund` sums them (`bundOpenTotal`), and its row
 * that ends next; the Ministerialentwürfe bring the topics line. An
 * object, never a bare number: a zero would read as „not there yet". */
const ministerial = useLateFetch<HomeMinisterial, DashboardPayload>('/api/dashboard', () => ({}), {
  timeout: 10000,
  key: 'home',
  transform: homeMinisterialOf,
})
const ris = useLateFetch<{ open: number; rows: RisConsultation[] }, RisConsultationsResponse>('/api/ris-drafts', () => ({ status: 'open' }), {
  timeout: 6000,
  key: 'home',
  transform: homeRisOf,
})
/* The Länder: the running Begutachtungen of all nine and the Länder that
 * could not be read, as `/laender` counts them, and the row that ends next. */
const laender = useLateFetch<LaenderOpenCount & { rows: LandConsultation[] }, LaenderResponse>('/api/laender', () => ({}), {
  timeout: 6000,
  key: 'home',
  transform: homeLaenderOf,
})

const euState = computed(() => halfState(true, fenster.data.value, fenster.error.value))
const meState = computed(() => halfState(true, ministerial.data.value, ministerial.error.value))
const risState = computed(() => halfState(true, ris.data.value, ris.error.value))
const laenderState = computed(() => halfState(true, laender.data.value, laender.error.value))

/* The heads: the number only; the box says the rest (`homeHeadStatus`).
 * The Länder not read stay in the row's notes — their page names them
 * under its choice „Land", which the homepage does not have. */
const statuses = computed(() => ({
  eu: homeHeadStatus(homeEuStatus(euState.value, fenster.data.value ? levelCountOf(fenster.data.value) : null), false),
  bund: homeHeadStatus(homeBundStatus(meState.value, risState.value, ministerial.data.value?.open ?? 0, ris.data.value?.open ?? 0), false),
  laender: homeHeadStatus(homeLaenderStatus(laenderState.value, laender.data.value), true),
}))

/* THE BOXES, each its level page's, with the row that ends next. */
const EU_WINDOWS = EU_BLOCKS_DE.find((b) => b.id === 'eu-vorhaben')!
const euBox = computed(() => {
  const preview = fenster.data.value && fenster.data.value !== 'unread' ? fenster.data.value : null
  return {
    list: { kind: 'fenster' as const, rows: preview?.rows ?? [] },
    state: previewBoxState(euState.value, fenster.data.value, EU_WINDOWS),
    empty: preview?.empty ?? null,
    notes: preview?.notes ?? [],
  }
})
const bundShown = computed(() => homeFirstRows(ministerial.data.value?.rows ?? [], ris.data.value?.rows ?? [], []).map(viewOfRow))
const laenderShown = computed(() => homeFirstRows([], [], laender.data.value?.rows ?? []).map(viewOfRow))
const laenderRetrying = computed(() => laender.status.value === 'pending')
const laenderUnreadable = computed(() => (laenderState.value === 'ready' ? laender.data.value?.unread.length ?? 0 : 0))
/* „Erneut versuchen" in the Bund's box asks each half that failed again, as on `/bund`. */
function retryBund() {
  if (meState.value === 'failed') ministerial.refresh()
  if (risState.value === 'failed') ris.refresh()
}
/* The topics line: only where the dashboard had the topics at hand (`homeMinisterialOf`). */
const topics = computed(() => ministerial.data.value?.topics ?? [])

/* The way in for whoever arrives with a subject, not a date: the site
 * search (`/suche`, 17.11.2026), which answers per list. A plain GET form,
 * so it works before hydration; with JavaScript the submit becomes a
 * client-side navigation. */
const searchTerm = ref('')
function submitSearch() {
  const q = searchTerm.value.trim()
  return navigateTo({ path: '/suche', query: q ? { q } : {} })
}
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <header>
      <h1 class="page-title">
        {{ HOME_DE.h1 }}
      </h1>
      <!-- No link in the lede (18.09.2026): a promise is not navigation.
           „abgeben kann sie jede und jeder" (14.11.2026) answers „Betrifft
           mich das?" once, for a reader arriving cold. What became of the
           drafts, its third sentence until 11.12.2026, the rows below
           show. -->
      <p class="mt-3 text-ink-secondary">
        {{ HOME_DE.lede.join(' ') }}
      </p>

      <!-- On submit, not on input: a page change per keystroke takes the
           cursor out of the word (WCAG 3.2.2). Full width, in the search
           page's words (`SEARCH_DE.field`); the placeholder counts nothing,
           the answers come per list. -->
      <form
        action="/suche"
        method="get"
        role="search"
        class="mt-6 flex gap-2"
        @submit.prevent="submitSearch"
      >
        <UInput
          v-model="searchTerm"
          name="q"
          type="search"
          :maxlength="MAX_LIST_QUERY_CHARS"
          icon="i-lucide-search"
          :placeholder="`${SEARCH_DE.field} …`"
          :aria-label="SEARCH_DE.field"
          class="min-w-0 flex-1"
          :ui="{ base: 'min-h-target' }"
        />
        <!-- Below `sm` the search's sign alone, square, so the field keeps
             the width; the word stays the button's name at every width. -->
        <UButton type="submit" color="neutral" variant="outline" class="min-h-target justify-center max-sm:min-w-11">
          <UIcon name="i-lucide-search" class="size-5 sm:hidden" aria-hidden="true" />
          <span class="max-sm:sr-only">{{ SEARCH_DE.submit }}</span>
        </UButton>
      </form>

      <!-- The account-free alert tier, in the header since 18.09.2026: a
           line about the page, and it touches no endpoint, so no failed
           answer can take it down. -->
      <div class="mt-4">
        <SubscribeLinks />
      </div>
    </header>

    <!-- THE HEADER EXPLAINED (10.12.2026): a row per item, in its order.
         The levels' labels are headings (`h2`, 11.12.2026): each row now
         carries a box whose rows are `h3`, as on the level's page. -->
    <ul role="list" class="mt-10">
      <DoorRow
        v-for="(row, i) in HOME_LEVEL_ROWS"
        :key="row.id"
        :label="row.label"
        :href="row.href"
        :note="row.note"
        :status="statuses[row.id]"
        label-tag="h2"
        :class="i === 0 && 'border-t'"
      >
        <!-- The first row of the level's own list, in its page's box. -->
        <EuPreviewBox
          v-if="row.id === 'eu'"
          :list="euBox.list"
          :state="euBox.state"
          :empty="euBox.empty"
          :notes="euBox.notes"
          @retry="fenster.refresh()"
        />
        <template v-else-if="row.id === 'bund'">
          <!-- Above the box, under the sentence: under the box it read as
               the first draft's topics. Only the Ministerialentwürfe carry
               Parliament's topics, so the line is the Bund's, and needs
               no label of its own. -->
          <p v-if="topics.length" class="mb-3 text-sm text-ink-secondary">
            {{ HOME_TOPICS_LEAD_DE }}
            <template v-for="(t, k) in topics" :key="t.label">
              <NuxtLink :to="t.to" class="link-inline">{{ t.label }}</NuxtLink>&nbsp;<span class="tabular-nums">{{ t.count }}</span><template v-if="k < topics.length - 1"> · </template>
            </template>
          </p>
          <BundOpenBox :entries="bundShown" :ministerial="meState" :ris="risState" :heading-level="3" @retry="retryBund()" />
        </template>
        <LaenderOpenBox
          v-else
          :entries="laenderShown"
          :state="laenderState"
          :unreadable="laenderUnreadable"
          :retrying="laenderRetrying"
          :heading-level="3"
          @retry="laender.refresh()"
        />
      </DoorRow>
    </ul>

    <!-- Wege and Daten (11.12.2026): background to the levels, not a level,
         so apart under them and quieter — no rule, no number, two columns
         from `md`. Words and addresses from the header's registry. -->
    <ul role="list" class="mt-8 grid gap-x-8 gap-y-4 md:grid-cols-2">
      <li v-for="row in HOME_MORE_ROWS" :key="row.id">
        <NuxtLink :to="row.href" class="link-quiet font-semibold">{{ row.label }}</NuxtLink>
        <p class="mt-0.5 text-sm text-ink-secondary">
          {{ row.note }}
        </p>
      </li>
    </ul>

    <!-- NO credit line of its own (03.10.2026): nothing here is a document
         and nothing shown is marked or classified by us; the footer's
         „Quellen und Lizenzen" link (`/quellen`) is the page's attribution. -->
  </div>
</template>
