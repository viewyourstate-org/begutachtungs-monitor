<script setup lang="ts">
/**
 * The Länder's drafts (10.12.2026), at `/laender/alle`, one step below the
 * Länder's own page (`LAENDER_PATH`), to which the back link leads: every
 * Land's drafts in one list, and at its head the choice „Land" with „Alle
 * Länder" current, each Land a link to its own list with what is in
 * Begutachtung there now. One list, the Land a choice at its head; the
 * pages per Land stay for their Landtag periods and their address. A
 * Land's list (`[land].vue`) has the same structure, drawn by the same
 * component (`LaenderListPage`). No Anliegen: the monitor follows none in
 * the Länder, and the page says so under the list.
 */
import { LAENDER_DRAFTS_PATH } from '#shared/utils/levelPaths'
import { PAGE_SEARCH_TITLE_DE } from '#shared/utils/pageNames'
import { LAENDER_LIST_DE } from '~/utils/draftListCopy'

usePageSeo({
  title: PAGE_SEARCH_TITLE_DE[LAENDER_DRAFTS_PATH],
  description: LAENDER_LIST_DE.description,
})
</script>

<template>
  <LaenderListPage :land="null" />
</template>
