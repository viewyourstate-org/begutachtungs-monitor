<script setup lang="ts">
/**
 * The ways to follow the corpus without an account, where a page shows
 * its list: per source a deadline calendar (Apple/Outlook, Google) and an
 * RSS feed (25.10.2026: one feed per source, the Bund and each Land, never
 * mixed).
 *
 * Two forms, by what the page shows (11.12.2026, `app/utils/subscribe.ts`):
 * - `source` given (the Bund's list, a Land's list): that source's links in
 *   one line, its label naming the source, nothing to open, and a link to `/abonnieren` for the others
 *   and for what each link does.
 * - no `source` (the home page, `/laender/alle`): one link to `/abonnieren`.
 *   Several sources times three links do not fit a line, and the page says
 *   what a reader who has never subscribed to anything needs to know.
 * Before, one fold with all eleven sources stood on every page: its
 * summary read as „Weiterlesen", black, and opened onto 33 links.
 *
 * `ministry` adds that Ministerium's own calendar in a second line under
 * the Bund's: the filter is the moment somebody decides „dieses
 * Ministerium verfolge ich". Its feed is the selection's link below
 * (22.12.2026, maintainer: one ministry, one feed, exactly the list); the
 * line carried `/feed.xml?ressort=` until then, which still answers for
 * those subscribed to it and is offered nowhere.
 *
 * `feed` adds the list's own feed as it stands (22.12.2026,
 * `listFeedOfferOf`): with filters set, a last line with one link that
 * carries them, or, where the list's span has ended, the sentence that
 * there is none. Here and not under the count line: subscribing belongs to
 * the page's head (02.10.2026, `DraftListView`), outside every live
 * region. The link's text says the whole of it, so it stands without its
 * line's label.
 */
import type { SourceCode } from '#shared/utils/laender'
import type { ListFeedOffer } from '#shared/utils/draftList/feedOffer'
import { feedUrlsOf, listFeedUrlOf } from '~/composables/useFeedUrls'
import { SUBSCRIBE_DE, SUBSCRIBE_PATH, subscribeAnchorOf, subscribeLineLabelDe } from '~/utils/subscribe'

const props = defineProps<{
  source?: SourceCode
  ministry?: string
  feed?: ListFeedOffer
}>()

const { siteUrl } = useRuntimeConfig().public
const urls = computed(() => (props.source ? feedUrlsOf(siteUrl, props.source) : null))
/* The chosen ministry's own calendar (11.12.2026; its feed is the selection's since 22.12.2026). */
const ministryUrls = computed(() => (props.source === 'bund' && props.ministry ? feedUrlsOf(siteUrl, 'bund', props.ministry) : null))
const selectionFeedUrl = computed(() => (props.feed?.kind === 'link' ? listFeedUrlOf(props.feed.query) : null))
</script>

<template>
  <div>
    <!-- One root, the comments inside it: a comment beside the root makes
         a fragment in dev, and the caller's class then reaches the client
         and not the server (a hydration mismatch). -->
    <!-- Links set apart by a gap, not a dot (29.11.2026): the underline
         already marks where a link ends (`docs/decisions/ui.md`); the last,
         „Alle Möglichkeiten →", is quiet and keeps the row's regular
         weight, set apart by the gap and its arrow (11.12.2026). The
         targets are layout, not `tap-target` (29.11.2026): its negative
         margins let a wrapped line's targets cover the lower half of the
         line above and take its clicks. -->
    <!-- The list's form in one <template>: the ministry's line inside it,
         so the `v-else` below answers this condition and not the ministry's
         (11.12.2026: placed between them, it showed the home page's link
         under the Bund's line whenever no ministry was chosen). -->
    <template v-if="source && urls">
      <p class="flex flex-wrap items-center gap-x-4 text-sm">
        <span class="inline-flex min-h-target items-center gap-2 font-medium text-ink">
          <UIcon name="i-lucide-calendar-plus" class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
          {{ subscribeLineLabelDe(source) }}:
        </span>
        <!-- A plain <a>, not ExternalLink: `webcal://` opens no page. The
           operating system hands it to Apple Calendar or Outlook and the tab
           stays here, so `_blank` would only leave an empty tab behind
           (Chrome), and „neues Fenster" and the ↗ would announce a window
           that never opens. Google and RSS are pages. -->
        <a :href="urls.webcalUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.apple }}</a>
        <ExternalLink :href="urls.googleCalUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.google }}</ExternalLink>
        <ExternalLink :href="urls.feedUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.rss }}</ExternalLink>
        <NuxtLink
          :to="{ path: SUBSCRIBE_PATH, hash: `#${subscribeAnchorOf(source)}` }"
          class="inline-flex min-h-target items-center link-quiet"
        >{{ SUBSCRIBE_DE.more }} →</NuxtLink>
      </p>
      <!-- Its own line under the Bund's, with the calendar's two links: the
         filter is the moment somebody decides „dieses Ministerium verfolge
         ich", and one more link at the line's end did not say which. No
         RSS here: the selection's link below is the ministry's feed. -->
      <p v-if="ministryUrls" class="flex flex-wrap items-center gap-x-4 text-sm">
        <span class="inline-flex min-h-target items-center pl-6 font-medium text-ink">{{ SUBSCRIBE_DE.ministryLine }}:</span>
        <a :href="ministryUrls.webcalUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.apple }}</a>
        <ExternalLink :href="ministryUrls.googleCalUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.google }}</ExternalLink>
      </p>
    </template>
    <!-- Blue and standalone: subscribing is something to do (`docs/decisions/ui.md`, two hues). -->
    <NuxtLink
      v-else
      :to="SUBSCRIBE_PATH"
      class="inline-flex min-h-target items-center gap-2 text-sm link-nav"
    >
      <UIcon name="i-lucide-calendar-plus" class="size-4 shrink-0" aria-hidden="true" />
      {{ SUBSCRIBE_DE.link }}
    </NuxtLink>
    <!-- The selection's feed, last and indented like the ministry's line
         (under either form: a Land's line or the link to the page). -->
    <p v-if="selectionFeedUrl" class="flex flex-wrap items-center pl-6 text-sm">
      <ExternalLink :href="selectionFeedUrl" class="inline-flex min-h-target items-center link-inline">{{ feed?.kind === 'link' && feed.whole ? SUBSCRIBE_DE.listFeedWhole : SUBSCRIBE_DE.listFeed }}</ExternalLink>
    </p>
    <!-- No link where nothing new can arrive, and no silence either. -->
    <p v-else-if="feed?.kind === 'closed'" class="pl-6 text-sm text-ink-muted">
      {{ SUBSCRIBE_DE.listFeedClosed }}
    </p>
  </div>
</template>
