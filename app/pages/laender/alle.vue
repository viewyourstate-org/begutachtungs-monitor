<script setup lang="ts">
/**
 * The Länder's drafts (10.12.2026), at `/laender/alle`, one step below the
 * Länder's own page (`LAENDER_PATH`), to which the back link leads: every
 * Land's drafts in one list (`DraftListView` with the nine as its
 * sources), and at its head the choice „Land" (`LandChoice`) with „Alle
 * Länder" current, each Land a link to its own list with what is in
 * Begutachtung there now. One list, the Land a choice at its head; the
 * pages per Land stay for their Landtag periods and their address. A
 * Land's list (`[land].vue`) has the same structure. No Anliegen: the
 * monitor follows none in the Länder, and the page says so under the list.
 */
import { LAND_CODES, type SourceCode } from '#shared/utils/laender'
import { LAENDER_DRAFTS_PATH, levelBackDe } from '#shared/utils/levelPaths'
import { PAGE_NAME_DE, PAGE_SEARCH_TITLE_DE } from '#shared/utils/pageNames'
import { LAENDER_ANLIEGEN_GAP_DE, LAENDER_COUNT_GAP_DE, LAENDER_LIST_DE } from '~/utils/draftListCopy'

usePageSeo({
  title: PAGE_SEARCH_TITLE_DE[LAENDER_DRAFTS_PATH],
  description: LAENDER_LIST_DE.description,
})

const BACK = levelBackDe('laender')

/* The nine Länder's feeds first, the Bund's last (`SubscribeLinks`). */
const FEEDS_FIRST: readonly SourceCode[] = LAND_CODES
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <DraftListView :bund="false" :laender="LAND_CODES">
      <template #head="{ carried }">
        <!-- Back to the level's page (10.12.2026), which names every Land's list. -->
        <BackLink :to="BACK.to" :label="BACK.label" />
        <header>
          <h1 class="page-title">
            {{ PAGE_NAME_DE['/laender/alle'] }}
          </h1>
          <p class="mt-2 text-ink-secondary">
            {{ LAENDER_LIST_DE.lede }}
          </p>
          <div class="mt-2">
            <SubscribeLinks :first="FEEDS_FIRST" />
          </div>
        </header>
        <LandChoice :current="null" :carried="carried" class="mt-6" />
      </template>
    </DraftListView>
    <!-- The page's closing lines: what a list of the Länder does not
         have at all, its count of Stellungnahmen and the Anliegen. -->
    <div class="mt-8 space-y-2 text-sm text-ink-secondary">
      <GapNote :text="LAENDER_COUNT_GAP_DE" />
      <GapNote kind="outOfScope">
        {{ LAENDER_ANLIEGEN_GAP_DE.before }}
        <NuxtLink :to="LAENDER_ANLIEGEN_GAP_DE.link.href" class="link-inline">{{ LAENDER_ANLIEGEN_GAP_DE.link.label }}</NuxtLink>{{ LAENDER_ANLIEGEN_GAP_DE.after }}
      </GapNote>
    </div>
  </div>
</template>
