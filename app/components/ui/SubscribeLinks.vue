<script setup lang="ts">
/**
 * The ways to follow the corpus without an account, where a page shows
 * its list: per source a deadline calendar (Apple/Outlook, Google) and an
 * RSS feed (25.10.2026: one feed per source, the Bund and each Land, never
 * mixed).
 *
 * Two forms, by what the page shows (11.12.2026, `app/utils/subscribe.ts`):
 * - `source` given (the Bund's list, a Land's list): two lines, by kind,
 *   not by source (22.12.2026, maintainer: the links had grown to seven in
 *   three lines, a line per source with every kind in it). The calendar's
 *   line: its two links, of the chosen ministry where one is chosen
 *   (`ministry`, the moment somebody decides „dieses Ministerium verfolge
 *   ich"), else of the source. The feed's line, built as the calendar's (a
 *   label, then the link „RSS-Feed"; maintainer, 22.12.2026): the list as
 *   it stands (`feed`, `listFeedOfferOf`) where filters are set, „Diese
 *   gefilterte Liste abonnieren", else the source's own feed, „Entwürfe des
 *   Bundes abonnieren". A third, quiet line „Weitere Kalender und Feeds"
 *   leads to `/abonnieren`: it belongs to neither kind.
 *   The feed's link follows what the list shows, so a reader never
 *   chooses between two feeds of nearly the same rows; the calendar's
 *   follows the source or the chosen ministry and opens with „Alle"
 *   where the list is narrower (`feedFiltersBeyondCalendar`).
 * - no `source` (the home page, `/laender/alle`): one link to `/abonnieren`.
 *   Several sources times three links do not fit a line, and the page says
 *   what a reader who has never subscribed to anything needs to know.
 *   `/laender/alle` adds its list's feed line under it, „Diese Liste
 *   abonnieren" (`feed.whole`), or the filtered list's, and its link lands
 *   on the Länder's section (`anchor`).
 * Before 11.12.2026, one fold with all eleven sources stood on every page:
 * its summary read as „Weiterlesen", black, and opened onto 33 links. A
 * fold of this page's links was weighed again on 22.12.2026 and rejected:
 * it hides the selection's feed in the moment a reader has just filtered.
 *
 * Where the list's span has ended, the feed's line says there is none
 * (`feed.kind === 'closed'`): nothing new would arrive. In the page's head,
 * not under the count line: subscribing belongs to the head (02.10.2026,
 * `DraftListView`), outside every live region. `/feed.xml?ressort=`, the
 * ministry's feed until 22.12.2026, still answers for those subscribed to
 * it and is offered nowhere.
 */
import type { SourceCode } from '#shared/utils/laender'
import { feedFiltersBeyondCalendar, type ListFeedOffer } from '#shared/utils/draftList/feedOffer'
import { feedUrlsOf, listFeedUrlOf } from '~/composables/useFeedUrls'
import { SUBSCRIBE_DE, SUBSCRIBE_PATH, subscribeAnchorOf, subscribeFeedLabelDe, subscribeLineLabelDe } from '~/utils/subscribe'

const props = defineProps<{
  source?: SourceCode
  ministry?: string
  feed?: ListFeedOffer
  /** The section of `/abonnieren` the page link lands on, where the page is of one level (`/laender/alle`). */
  anchor?: string
}>()

const { siteUrl } = useRuntimeConfig().public
/* The calendar: the chosen ministry's on the Bund's list (11.12.2026), else the source's. */
const calendarUrls = computed(() =>
  props.source ? feedUrlsOf(siteUrl, props.source, props.source === 'bund' ? props.ministry || undefined : undefined) : null,
)
const selectionFeedUrl = computed(() => (props.feed?.kind === 'link' ? listFeedUrlOf(props.feed.query) : null))
const closed = computed(() => props.feed?.kind === 'closed')
/* A filter the calendar does not follow: its line opens with „Alle" (`subscribeLineLabelDe`). */
const filtered = computed(() => (props.feed ? feedFiltersBeyondCalendar(props.feed, props.ministry || undefined) : false))
/*
 * The feed's line, a label and one link „RSS-Feed", as the calendar's line
 * is (maintainer, 22.12.2026): the selection's feed where filters are set,
 * else on a source's list the source's own, on `/laender/alle` the whole
 * list's. None where the span has ended, and none on the home page.
 */
const feedLine = computed(() => {
  if (closed.value) return null
  if (props.feed?.kind === 'link' && selectionFeedUrl.value) {
    return { href: selectionFeedUrl.value, label: props.feed.whole ? SUBSCRIBE_DE.listFeedWhole : SUBSCRIBE_DE.listFeed }
  }
  if (props.source) return { href: feedUrlsOf(siteUrl, props.source).feedUrl, label: subscribeFeedLabelDe(props.source) }
  return null
})
</script>

<template>
  <div>
    <!-- One root, the comments inside it: a comment beside the root makes
         a fragment in dev, and the caller's class then reaches the client
         and not the server (a hydration mismatch). -->
    <!-- Links set apart by a gap, not a dot (29.11.2026): the underline
         already marks where a link ends (`docs/decisions/ui.md`); the last,
         „Weitere Kalender und Feeds →", is quiet and keeps the row's regular
         weight, set apart by the gap and its arrow (11.12.2026). The
         targets are layout, not `tap-target` (29.11.2026): its negative
         margins let a wrapped line's targets cover the lower half of the
         line above and take its clicks. -->
    <!-- The list's form in one <template>, both lines inside it, so the
         `v-else` below answers this condition and not the second line's
         (11.12.2026: a line placed between them showed the home page's
         link under the Bund's line). -->
    <template v-if="source && calendarUrls">
      <!-- Two columns, the icon and the line (22.12.2026): a line that
           wraps on a phone stays under its words, not under its icon. -->
      <div class="grid grid-cols-[auto_1fr] gap-x-2 text-sm">
        <span class="flex min-h-target items-center self-start">
          <UIcon name="i-lucide-calendar-plus" class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
        </span>
        <p class="flex flex-wrap items-center gap-x-4">
          <span class="inline-flex min-h-target items-center font-medium text-ink">{{ subscribeLineLabelDe(source, ministry || undefined, filtered) }}:</span>
          <!-- A plain <a>, not ExternalLink: `webcal://` opens no page. The
             operating system hands it to Apple Calendar or Outlook and the tab
             stays here, so `_blank` would only leave an empty tab behind
             (Chrome), and „neues Fenster" and the ↗ would announce a window
             that never opens. Google and RSS are pages. -->
          <a :href="calendarUrls.webcalUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.apple }}</a>
          <ExternalLink :href="calendarUrls.googleCalUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.google }}</ExternalLink>
        </p>
        <!-- The feed's line: its label says what it follows, its link how. -->
        <span class="flex min-h-target items-center self-start">
          <UIcon name="i-lucide-rss" class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
        </span>
        <p class="flex flex-wrap items-center gap-x-4">
          <template v-if="feedLine">
            <span class="inline-flex min-h-target items-center font-medium text-ink">{{ feedLine.label }}:</span>
            <ExternalLink :href="feedLine.href" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.feedLink }}</ExternalLink>
          </template>
          <!-- No link where nothing new can arrive, and no silence either. -->
          <span v-else class="py-2 text-ink-muted">{{ SUBSCRIBE_DE.listFeedClosed }}</span>
        </p>
        <!-- The way to every other subscription, in the column of the
             lines' words: it belongs to neither kind. -->
        <NuxtLink
          :to="{ path: SUBSCRIBE_PATH, hash: `#${subscribeAnchorOf(source)}` }"
          class="col-start-2 inline-flex min-h-target items-center justify-self-start link-quiet"
        >{{ SUBSCRIBE_DE.more }} →</NuxtLink>
      </div>
    </template>
    <!-- Blue and standalone: subscribing is something to do (`docs/decisions/ui.md`, two hues). -->
    <NuxtLink
      v-else
      :to="anchor ? { path: SUBSCRIBE_PATH, hash: `#${anchor}` } : SUBSCRIBE_PATH"
      class="inline-flex min-h-target items-center gap-2 text-sm link-nav"
    >
      <UIcon name="i-lucide-calendar-plus" class="size-4 shrink-0" aria-hidden="true" />
      {{ SUBSCRIBE_DE.link }}
    </NuxtLink>
    <!-- `/laender/alle`: its whole list's feed, or the selection's, under the link to the page. -->
    <template v-if="!source">
      <p v-if="feedLine" class="flex flex-wrap items-center gap-x-4 text-sm">
        <span class="inline-flex min-h-target items-center gap-2 font-medium text-ink">
          <UIcon name="i-lucide-rss" class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
          {{ feedLine.label }}:
        </span>
        <ExternalLink :href="feedLine.href" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.feedLink }}</ExternalLink>
      </p>
      <p v-else-if="closed" class="flex items-start gap-2 text-sm text-ink-muted">
        <UIcon name="i-lucide-rss" class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {{ SUBSCRIBE_DE.listFeedClosed }}
      </p>
    </template>
  </div>
</template>
