<script setup lang="ts">
/**
 * One source's row on `/abonnieren` (11.12.2026): its name, then its
 * calendar for Apple/Outlook, for Google, and its feed.
 *
 * From `sm` the links stand at the row's right end in three columns of
 * fixed width, so each kind of link lies at the same place in every row
 * and group, whatever the name's length (maintainer, 11.12.2026: „align
 * all links to the right"; the ministries' names run to two lines). A
 * source without a calendar (Parliament's open items, which publish no
 * Frist) keeps the two calendar columns empty, so its RSS stands under
 * the others'. Below `sm` the name stands over its links.
 *
 * A plain <a> for `webcal://`, which opens an app, not a page
 * (`SubscribeLinks`); links set apart by a gap, no dot
 * (`docs/decisions/ui.md`).
 */
import { SUBSCRIBE_DE } from '~/utils/subscribe'

defineProps<{
  /** `null` for a source that publishes no Frist: no calendar to offer. */
  webcalUrl: string | null
  googleCalUrl: string | null
  feedUrl: string
}>()
</script>

<template>
  <li class="flex scroll-mt-24 flex-col gap-x-6 sm:flex-row sm:items-center">
    <span class="flex-1 pt-2 text-ink sm:py-2"><slot /></span>
    <span class="flex shrink-0 flex-wrap gap-x-4 sm:flex-nowrap sm:gap-x-0">
      <!-- An empty column holds its place from `sm`; below it, it would only add a gap. -->
      <span class="sm:w-44" :class="{ 'max-sm:hidden': !webcalUrl }">
        <a v-if="webcalUrl" :href="webcalUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.apple }}</a>
      </span>
      <span class="sm:w-36" :class="{ 'max-sm:hidden': !googleCalUrl }">
        <ExternalLink v-if="googleCalUrl" :href="googleCalUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.google }}</ExternalLink>
      </span>
      <span class="sm:w-12">
        <ExternalLink :href="feedUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.rss }}</ExternalLink>
      </span>
    </span>
  </li>
</template>
