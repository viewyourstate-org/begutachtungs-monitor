<script setup lang="ts">
/**
 * The homepage (11.12.2026, „H"): search first. The promise, who may take
 * part, the search, a tile per level with what is open there now, the door
 * to what the monitor aims at (23.12.2026), and one quiet line with the
 * background pages; nothing else. Why, and what it replaced: `app/utils/home.ts`.
 *
 * THE ANSWERS COME LATE (`useLateFetch`): the server waits two seconds at
 * most for each, and a tile whose answer missed the deadline stands in its
 * loading words until the browser has asked again. Each keeps only its
 * count and its notes (`transform`), so the page's payload carries no
 * list. The budgets are the level pages' own (`LEVEL_BUDGET_MS`).
 */
import type { DashboardPayload, EuFensterResponse, LaenderResponse, RisConsultationsResponse } from '#shared/types'
import { MAX_LIST_QUERY_CHARS } from '#shared/utils/queryParams'
import { SITE_NAME, SITE_NAME_ALTERNATES } from '#shared/utils/siteName'
import { useLateFetch } from '~/composables/useLateFetch'
import { halfState } from '~/utils/draftFilters'
import { HOME_DE, HOME_MORE_LINKS, HOME_TILES, HOME_VISION, HOME_VISION_SHOWN, homeBundStatus, homeEuStatus, homeLaenderStatus, homeTopicRedirect } from '~/utils/home'
import { LEVEL_BUDGET_MS, fensterPreview, laenderOpenCountOf, levelCountOf, type LaenderOpenCount, type LevelCount } from '~/utils/levelPages'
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
      name: SITE_NAME,
      alternateName: SITE_NAME_ALTERNATES,
      url: `${siteUrl}/`,
      inLanguage: 'de-AT',
      description: HOME_DE.description,
    }),
  }],
})

/* The EU: the Commission's open windows, as `/eu` counts them. */
const fenster = useLateFetch<LevelCount, EuFensterResponse>('/api/eu-recht/fenster', () => ({}), {
  timeout: LEVEL_BUDGET_MS['/api/eu-recht/fenster'],
  key: 'home',
  transform: (r) => levelCountOf(fensterPreview(r)),
})
/* The Bund: the open Ministerialentwürfe and the RIS Verordnungsentwürfe,
 * each half's count alone, as `/bund` sums them (`bundOpenTotal`). An
 * object, never a bare number: a zero would read as „not there yet". */
const ministerial = useLateFetch<{ open: number }, DashboardPayload>('/api/dashboard', () => ({}), {
  timeout: LEVEL_BUDGET_MS['/api/dashboard'],
  key: 'home',
  transform: (r) => ({ open: r.open.length }),
})
const ris = useLateFetch<{ open: number }, RisConsultationsResponse>('/api/ris-drafts', () => ({ status: 'open' }), {
  timeout: LEVEL_BUDGET_MS['/api/ris-drafts'],
  key: 'home',
  transform: (r) => ({ open: r.items.length }),
})
/* The Länder: the running Begutachtungen of all nine and the Länder that
 * could not be read, as `/laender` counts them. */
const laender = useLateFetch<LaenderOpenCount, LaenderResponse>('/api/laender', () => ({}), {
  timeout: LEVEL_BUDGET_MS['/api/laender'],
  key: 'home',
  transform: laenderOpenCountOf,
})

const tiles = computed(() => {
  const status = {
    eu: homeEuStatus(halfState(true, fenster.data.value, fenster.error.value), fenster.data.value),
    bund: homeBundStatus(
      halfState(true, ministerial.data.value, ministerial.error.value),
      halfState(true, ris.data.value, ris.error.value),
      ministerial.data.value?.open ?? 0,
      ris.data.value?.open ?? 0,
    ),
    laender: homeLaenderStatus(halfState(true, laender.data.value, laender.error.value), laender.data.value),
  }
  return HOME_TILES.map((tile) => ({ ...tile, status: status[tile.id] }))
})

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
  <div class="mx-auto w-full max-w-4xl pt-4 sm:pt-12">
    <header class="text-center">
      <!-- One h1 in two lines (11.12.2026), so a screen reader and a search
           engine read the whole sentence; the second smaller, in the
           h1's weight and the secondary ink (8.2:1 on the page). -->
      <h1 class="page-title leading-tight sm:text-[2.6rem]">
        {{ HOME_DE.h1.promise }}
        <span class="mt-2 block text-[0.6em] text-ink-secondary">{{ HOME_DE.h1.more }}</span>
      </h1>
      <!-- No link in the lede (18.09.2026): a promise is not navigation.
           „abgeben kann sie jede und jeder" (14.11.2026) answers „Betrifft
           mich das?" once, for a reader arriving cold. -->
      <p class="mx-auto mt-4 max-w-prose text-ink-secondary sm:text-lg">
        {{ HOME_DE.lede }}
      </p>
    </header>

    <!-- On submit, not on input: a page change per keystroke takes the
         cursor out of the word (WCAG 3.2.2). Full width, in the search
         page's words (`SEARCH_DE.field`); the placeholder counts nothing,
         the answers come per list. The height of every field of the site
         (`min-h-target`), not larger (variant „J", 11.12.2026): the search
         page has fewer than one view per twelve of the homepage's since
         counting began (/zugriffe), so the tiles, not the field, carry the
         page. The corners of every field too (a pill was tried the same
         day and dropped by the maintainer). An edge, no shadow: the site's
         one shadow is for what floats over the page
         (`SiteFeedbackButton`). -->
    <form
      action="/suche"
      method="get"
      role="search"
      class="mt-8 flex gap-2"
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
      <UButton type="submit" color="neutral" variant="outline" class="min-h-target justify-center max-sm:w-11 max-sm:px-0">
        <UIcon name="i-lucide-search" class="size-5 sm:hidden" aria-hidden="true" />
        <span class="max-sm:sr-only">{{ SEARCH_DE.submit }}</span>
      </UButton>
    </form>

    <!-- The ways to follow (`SubscribeLinks`) directly under the search,
         visible, as before the tiles: the feed and the calendar are
         fetched some 12,000 times since counting began (/zugriffe). Centred,
         as the column (maintainer, 11.12.2026): at the field's start it read
         as an option of the search. It stood there while it was a fold whose
         list opened under it; since it is one link to /abonnieren nothing
         opens. It touches no endpoint, so no failed answer can take it down. -->
    <SubscribeLinks class="mt-3 text-center" />

    <!-- A TILE PER LEVEL (11.12.2026), in the header's order. One `<a>`:
         the name's link is stretched over the tile by its `::after`, so the
         sentence and the count lie under it while the link's name stays
         the level's (as `DoorRow`). The arrow says the tile leads on: as a
         row of a list a bare name in blue read as a door, as a name over a
         sheet it no longer did (`docs/decisions/ui.md`). From `md` the
         tiles share their rows (`subgrid`), so the three counts stand on
         one line whatever the sentences' length; a note stands under its
         count. -->
    <ul role="list" class="mt-10 grid gap-3 md:grid-cols-3 md:gap-y-0">
      <li
        v-for="tile in tiles"
        :key="tile.id"
        class="group relative rounded-2xl border border-hairline bg-surface p-5 hover:border-hover-edge hover:bg-hover-on-surface has-[a:focus-visible]:border-hover-edge md:row-span-4 md:grid md:grid-rows-subgrid md:gap-y-0"
      >
        <h2 class="flex items-center justify-between gap-3 text-2xl font-semibold">
          <NuxtLink :to="tile.href" class="link-quiet after:absolute after:inset-0 after:rounded-2xl group-hover:underline group-hover:decoration-2">
            {{ tile.label }}
          </NuxtLink>
          <UIcon name="i-lucide-arrow-right" class="size-5 shrink-0 text-link" aria-hidden="true" />
        </h2>
        <p class="mt-1.5 text-sm text-ink-secondary">
          {{ tile.note }}
        </p>
        <!-- What is open there now, at the tile's foot: the count as the
             lists' chip (`EntryState`, as `DoorRow` draws it), the loading
             words, or the gap sentence. „Derzeit kein …" is plain text:
             nothing to act on. -->
        <div class="pt-4 text-sm">
          <GapNote v-if="tile.status.kind === 'failed'" :text="tile.status.text" class="text-ink-muted" />
          <p v-else-if="tile.status.kind === 'loading'" class="text-ink-muted">
            {{ tile.status.text }}
          </p>
          <div v-else-if="tile.status.open && tile.status.text" class="w-fit">
            <EntryState :state="{ label: tile.status.text, detail: null, tone: 'neutral', actionable: true }" />
          </div>
          <p v-else-if="tile.status.text" class="tabular-nums text-ink-secondary">
            {{ tile.status.text }}
          </p>
        </div>
        <div v-if="tile.status.kind === 'answered' && tile.status.notes.length" class="text-sm">
          <GapNote v-for="n in tile.status.notes" :key="n" :text="n" class="mt-1 text-ink-muted" />
        </div>
      </li>
    </ul>

    <!-- WHAT THE MONITOR AIMS AT (23.12.2026): a door of its own under the
         levels, one link stretched over the sheet as a tile's. Set apart
         by the gap and its smaller name, so it does not read as a fourth
         level; it counts nothing and names no Land (`app/utils/home.ts`).
         Hidden for now (`HOME_VISION_SHOWN`). -->
    <section v-if="HOME_VISION_SHOWN" class="group relative mt-8 rounded-2xl border border-hairline bg-surface p-5 hover:border-hover-edge hover:bg-hover-on-surface has-[a:focus-visible]:border-hover-edge">
      <h2 class="flex items-center justify-between gap-3 text-xl font-semibold">
        <NuxtLink :to="HOME_VISION.href" class="link-quiet after:absolute after:inset-0 after:rounded-2xl group-hover:underline group-hover:decoration-2">
          {{ HOME_VISION.label }}
        </NuxtLink>
        <UIcon name="i-lucide-arrow-right" class="size-5 shrink-0 text-link" aria-hidden="true" />
      </h2>
      <p class="mt-1.5 text-sm text-ink-secondary">
        {{ HOME_VISION.note }}
      </p>
    </section>

    <!-- The background to the levels, quiet: how a law comes about and the
         data, links set apart by a gap, not a dot (`docs/decisions/ui.md`). -->
    <ul role="list" class="mt-8 flex flex-wrap justify-center gap-x-6 text-sm">
      <li v-for="link in HOME_MORE_LINKS" :key="link.href">
        <NuxtLink :to="link.href" class="inline-flex min-h-target items-center link-nav">{{ link.label }}</NuxtLink>
      </li>
    </ul>

    <!-- NO credit line of its own (03.10.2026): nothing here is a document
         and nothing shown is marked or classified by us; the footer's
         „Quellen und Lizenzen" link (`/quellen`) is the page's attribution. -->
  </div>
</template>
