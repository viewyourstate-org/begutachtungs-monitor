<script setup lang="ts">
/**
 * The site search (17.11.2026): one field for every list, an answer per
 * list (`app/utils/siteSearch.ts` holds the rule and the words).
 *
 * `/suche` was a page from 19. to 22.09.2026 and then a 301 onto
 * `/entwuerfe`: while the drafts were the only list, a second address for
 * their search answered one question twice. With the Anliegen and the EU's
 * lists beside them the homepage's field reached one list in three, and the
 * argument turned: the question „where does this come up?" has its own
 * address again, and each list keeps its own search.
 *
 * A plain GET form, so it works before hydration; with JavaScript the
 * submit is a client-side navigation. The term lives in the address (`?q=`)
 * — the page can be shared and Back returns to it — and is not indexed:
 * result pages of a search are no content of their own.
 *
 * THE ANSWERS FOLLOW THE TYPING (17.11.2026), 400 ms after the last
 * keystroke, as the Anliegen list's search: they change in place and the
 * cursor stays in the word, so no change of context (WCAG 3.2.2) — which is
 * why the homepage's field, whose submit leaves the page, keeps its button.
 * Every group filters what it already holds, so a term costs no request.
 * The address is replaced, not pushed: Back leaves the page in one step
 * instead of walking back through the words typed; Enter still pushes, an
 * act of its own. Below two characters the page shows the hint: one letter
 * matches half of every list and says nothing.
 *
 * BY LEVEL (10.12.2026): a heading per level, EU · Bund · Länder as the
 * header has them, and under it its lists' answers (`SEARCH_LEVELS`). The
 * page reads no choice of sources: the Bund's and the Länder's drafts are
 * two answers now, as they are two pages, so an old link's `?quellen=` is
 * neither read nor carried on, and every answer stands.
 *
 * BEFORE A TERM (11.12.2026): under the hint, the lists the answers come
 * from, a column per level in the answers' order, each a link to its list
 * (`searchGroupPlainLink`). The empty page was the homepage's field
 * without its tiles; now it shows where the answers will come from and
 * says the one search it does not do, the Bund's full text. Links only, no
 * counts: nothing to load, so nothing that can fail.
 */
import { MAX_LIST_QUERY_CHARS, firstQueryValue } from '#shared/utils/queryParams'
import { SEARCH_DE, SEARCH_DRAFT_SOURCES, SEARCH_LEVELS, SEARCH_MIN_LEN, SEARCH_TYPING_MS, searchGroup, searchGroupPlainLink } from '~/utils/siteSearch'

const route = useRoute()

const termOf = (raw: unknown) => (firstQueryValue(raw) ?? '').slice(0, MAX_LIST_QUERY_CHARS).trim()
const asked = computed(() => termOf(route.query.q))
/* The term the answers are for: none below the minimum. */
const query = computed(() => (asked.value.length >= SEARCH_MIN_LEN ? asked.value : ''))
const term = ref(asked.value)

function addressFor(q: string) {
  return { path: '/suche', query: q ? { q } : {} }
}

/* What this page wrote last: its own replace coming back through the route
 * must not overwrite a field the reader has typed on in the meantime. Any
 * other navigation — Back, a link, the header — sets the field. */
let written: string | null = null
watch(asked, (q) => {
  if (q === written) return
  term.value = q
})

let timer: ReturnType<typeof setTimeout> | undefined
watch(term, (value) => {
  clearTimeout(timer)
  const q = value.trim()
  if (q === asked.value) return
  timer = setTimeout(() => {
    written = q
    void navigateTo(addressFor(q), { replace: true })
  }, SEARCH_TYPING_MS)
})
onBeforeUnmount(() => clearTimeout(timer))

function submit() {
  clearTimeout(timer)
  const q = term.value.trim()
  written = q
  return navigateTo(addressFor(q))
}

usePageSeo({
  title: () => (query.value ? `${SEARCH_DE.title}: „${query.value}“` : SEARCH_DE.title),
  description: SEARCH_DE.lede,
})
useSeoMeta({ robots: () => (query.value ? 'noindex' : undefined) })
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <header>
      <h1 class="page-title">{{ SEARCH_DE.title }}</h1>
      <p class="mt-2 text-ink-secondary">{{ SEARCH_DE.lede }}</p>
      <form action="/suche" method="get" role="search" class="mt-6 flex gap-2" @submit.prevent="submit">
        <UInput
          v-model="term"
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
          {{ SEARCH_DE.submit }}
        </UButton>
      </form>
      <p v-if="!query" class="mt-4 text-sm text-ink-muted">{{ SEARCH_DE.hint }}</p>
    </header>

    <section v-if="!query" aria-labelledby="suche-listen" class="mt-12">
      <h2 id="suche-listen" class="text-lg font-semibold">{{ SEARCH_DE.lists.heading }}</h2>
      <div class="mt-4 grid gap-6 md:grid-cols-3">
        <div v-for="{ level, heading, groups } in SEARCH_LEVELS" :key="level">
          <h3 class="font-semibold text-ink">{{ heading }}</h3>
          <ul role="list" class="mt-1 space-y-1 text-sm">
            <li v-for="group in groups" :key="group.id">
              <NuxtLink :to="searchGroupPlainLink(group)" class="inline-flex min-h-target items-center py-1 link-quiet">{{ group.heading }}</NuxtLink>
              <p v-if="group.id === 'bund-entwuerfe'" class="mb-2 text-ink-muted">{{ SEARCH_DE.lists.fullText }}</p>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <template v-if="query">
      <section v-for="{ level, heading } in SEARCH_LEVELS" :key="level" :aria-labelledby="`suche-${level}`" class="page-section">
        <h2 :id="`suche-${level}`" class="section-heading">{{ heading }}</h2>
        <SearchEuGroup v-if="level === 'eu'" :query="query" />
        <template v-else-if="level === 'bund'">
          <SearchDraftsGroup :query="query" :group="searchGroup('bund-entwuerfe')" :sources="SEARCH_DRAFT_SOURCES['bund-entwuerfe']" />
          <SearchAnliegenGroup :query="query" />
        </template>
        <SearchDraftsGroup v-else :query="query" :group="searchGroup('laender-entwuerfe')" :sources="SEARCH_DRAFT_SOURCES['laender-entwuerfe']" />
      </section>
    </template>
  </div>
</template>
