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
 * THE THREE COUNTS COME LATE (`useLateFetch`): the server waits two seconds
 * at most for each, and a row whose answer missed the deadline stands in
 * its loading words until the browser has asked again. Each keeps only its
 * count and its notes (`transform`), so the page's payload carries no
 * list. The budgets are the level pages' own.
 */
import type { DashboardPayload, EuFensterResponse, LaenderResponse, RisConsultationsResponse } from '#shared/types'
import { MAX_LIST_QUERY_CHARS } from '#shared/utils/queryParams'
import { useLateFetch } from '~/composables/useLateFetch'
import { halfState } from '~/utils/draftFilters'
import { HOME_DE, HOME_ROWS, homeBundStatus, homeEuStatus, homeLaenderStatus, homeTopicRedirect } from '~/utils/home'
import { fensterPreview, laenderOpenCountOf, levelCountOf, type LaenderOpenCount, type LevelCount } from '~/utils/levelPages'
import type { DoorStatus } from '~/utils/doors'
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

/* The EU: the Commission's open windows, as `/eu` counts them. */
const fenster = useLateFetch<LevelCount, EuFensterResponse>('/api/eu-recht/fenster', () => ({}), {
  timeout: 20000,
  key: 'home',
  transform: (r) => levelCountOf(fensterPreview(r)),
})
/* The Bund: the open Ministerialentwürfe and the RIS Verordnungsentwürfe,
 * each half's count alone, as `/bund` sums them (`bundOpenTotal`). An
 * object, never a bare number: a zero would read as „not there yet". */
const ministerial = useLateFetch<{ open: number }, DashboardPayload>('/api/dashboard', () => ({}), {
  timeout: 10000,
  key: 'home',
  transform: (r) => ({ open: r.open.length }),
})
const ris = useLateFetch<{ open: number }, RisConsultationsResponse>('/api/ris-drafts', () => ({ status: 'open' }), {
  timeout: 6000,
  key: 'home',
  transform: (r) => ({ open: r.items.length }),
})
/* The Länder: the running Begutachtungen of all nine and the Länder that
 * could not be read, as `/laender` counts them. */
const laender = useLateFetch<LaenderOpenCount, LaenderResponse>('/api/laender', () => ({}), {
  timeout: 6000,
  key: 'home',
  transform: laenderOpenCountOf,
})

const statuses = computed(() => ({
  eu: homeEuStatus(halfState(true, fenster.data.value, fenster.error.value), fenster.data.value),
  bund: homeBundStatus(
    halfState(true, ministerial.data.value, ministerial.error.value),
    halfState(true, ris.data.value, ris.error.value),
    ministerial.data.value?.open ?? 0,
    ris.data.value?.open ?? 0,
  ),
  laender: homeLaenderStatus(halfState(true, laender.data.value, laender.error.value), laender.data.value),
}))
/* Wege and Daten state nothing beside their sentence. */
const NO_STATUS: DoorStatus = { kind: 'answered', text: null, notes: [], open: false }
const rows = computed(() => HOME_ROWS.map((row) => ({
  ...row,
  status: row.id === 'eu' || row.id === 'bund' || row.id === 'laender' ? statuses.value[row.id] : NO_STATUS,
})))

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
           mich das?" once, for a reader arriving cold. -->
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
        <UButton type="submit" color="neutral" variant="outline" class="min-h-target">
          Suchen
        </UButton>
      </form>

      <!-- The account-free alert tier, in the header since 18.09.2026: a
           line about the page, and it touches no endpoint, so no failed
           answer can take it down. -->
      <div class="mt-4">
        <SubscribeLinks />
      </div>
    </header>

    <!-- THE HEADER EXPLAINED (10.12.2026): a row per item, in its order. The
         labels are no headings (`p`): the rows are a list of ways in, and
         the outline is the levels' pages'. -->
    <ul role="list" class="mt-10">
      <DoorRow
        v-for="(row, i) in rows"
        :key="row.id"
        :label="row.label"
        :href="row.href"
        :note="row.note"
        :status="row.status"
        label-tag="p"
        :class="i === 0 && 'border-t'"
      />
    </ul>

    <!-- NO credit line of its own (03.10.2026): nothing here is a document
         and nothing shown is marked or classified by us; the footer's
         „Quellen und Lizenzen" link (`/quellen`) is the page's attribution. -->
  </div>
</template>
