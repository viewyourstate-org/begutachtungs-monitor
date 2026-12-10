<script setup lang="ts">
/**
 * The ways to follow the corpus without an account: per source a deadline
 * calendar (Apple/Outlook, Google) and an RSS feed (25.10.2026: one feed per
 * source, the Bund and each Land, never mixed).
 *
 * One line closed, a list open. Six sources times three links cannot stand
 * on a line, and a select in front of three links (25.10.2026, the first
 * try) said neither what it chose nor that the links followed it. Open,
 * every row names its source, so nothing has to be inferred; the sources
 * the page shows come first, the one a reader most likely wants on top.
 * The page says which (`first`, 10.12.2026): the Bund's list the Bund, a
 * Land's list that Land, `/laender/alle` the nine Länder. It followed the
 * reader's choice of sources until the lists were split by level.
 *
 * A native <details> (`Disclosure`): opens in place, without hydration, by
 * keyboard. Not inside a <p> — the callers set it in a <div>.
 *
 * `ministry` adds that Ressort's own feed under the Bund: the ressort filter
 * is the moment somebody decides „dieses Ressort verfolge ich".
 */
import { SOURCE_CODES, SOURCE_NAME, type SourceCode } from '#shared/utils/laender'
import { feedUrlsOf } from '~/composables/useFeedUrls'
import Disclosure from '~/components/ui/Disclosure.vue'

const props = withDefaults(defineProps<{
  ministry?: string
  /** The sources the page shows, in the order they come first; the rest follow in theirs. */
  first?: readonly SourceCode[]
}>(), {
  ministry: undefined,
  first: () => ['bund'],
})

const { siteUrl } = useRuntimeConfig().public

/* The page's sources first, in the order given; the others after them. */
const rows = computed(() => {
  const order: SourceCode[] = [...props.first, ...SOURCE_CODES.filter((code) => !props.first.includes(code))]
  return order.map((code) => ({ code, name: code === 'bund' ? 'Bund' : `Land ${SOURCE_NAME[code]}`, ...feedUrlsOf(siteUrl, code) }))
})
</script>

<template>
  <Disclosure>
    <template #summary>
      <UIcon name="i-lucide-calendar-plus" class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
      Fristen abonnieren – als Kalender oder RSS-Feed
    </template>
    <ul class="mt-1 divide-y divide-hairline text-sm">
      <li
        v-for="row in rows"
        :key="row.code"
        class="flex flex-col gap-x-4 gap-y-0.5 py-2 sm:flex-row sm:items-baseline"
      >
        <span class="w-40 shrink-0 font-medium text-ink">{{ row.name }}</span>
        <!-- Links set apart by a gap, not a dot (29.11.2026): the underline
             already marks where a link ends (`docs/decisions/ui.md`).
             The targets are layout, not `tap-target` (29.11.2026): its
             negative margins let a wrapped line's targets cover the lower
             half of the line above and take its clicks. One `-my-2` on the
             row keeps the row's rhythm, as in `AppFooter`. -->
        <span class="-my-2 flex flex-wrap gap-x-4">
          <!-- A plain <a>, not ExternalLink: `webcal://` opens no page. The
               operating system hands it to Apple Calendar or Outlook and the
               tab stays here, so `_blank` would only leave an empty tab
               behind (Chrome), and „neues Fenster" and the ↗ would announce
               a window that never opens. Google and RSS are pages. -->
          <a :href="row.webcalUrl" class="inline-flex min-h-target items-center link-inline">Apple/Outlook-Kalender</a>
          <ExternalLink :href="row.googleCalUrl" class="inline-flex min-h-target items-center link-inline">Google-Kalender</ExternalLink>
          <ExternalLink :href="row.feedUrl" class="inline-flex min-h-target items-center link-inline">RSS</ExternalLink>
          <template v-if="row.code === 'bund' && props.ministry">
            <ExternalLink
              :href="`/feed.xml?ressort=${encodeURIComponent(props.ministry)}`"
              class="inline-flex min-h-target items-center link-inline"
            >RSS nur für dieses Ministerium</ExternalLink>
          </template>
        </span>
      </li>
      <!-- Its own row, after the sources: these items publish no Frist, so a
           feed is all there is to subscribe to (23.11.2026). -->
      <li class="flex flex-col gap-x-4 gap-y-0.5 py-2 sm:flex-row sm:items-baseline">
        <span class="w-40 shrink-0 font-medium text-ink">Im Parlament</span>
        <span>
          <ExternalLink href="/feed.xml?quelle=parlament" class="tap-target link-inline">RSS</ExternalLink>
          – Vorlagen und Anträge, zu denen gerade eine Stellungnahme möglich ist; ohne veröffentlichte Frist, daher kein Kalender
        </span>
      </li>
    </ul>
  </Disclosure>
</template>
