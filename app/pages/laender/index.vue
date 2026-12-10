<script setup lang="ts">
/**
 * The Länder's drafts (10.12.2026): every Land's drafts in one list
 * (`DraftListView` with the nine as its sources), and at its head the
 * choice „Land" (`LandChoice`) with „Alle Länder" current, each Land a link to
 * its own list with what is in Begutachtung there now. One list, the Land
 * a choice at its head; the pages per Land stay for their Landtag periods
 * and their address. A Land's list (`[land].vue`) has the same structure.
 * Under the header one link row, to „EU-Recht in Österreich"
 * (`LevelDoors`): its lists count the Länder's drafts too. None to
 * Anliegen: the monitor follows none in the Länder, and the page says so
 * under the list.
 */
import { LAND_CODES, type SourceCode } from '#shared/utils/laender'
import { LAENDER_PATH } from '#shared/utils/levelPaths'
// Used only in the template: imported explicitly (a template-only helper is not auto-imported at runtime).
import { LEVEL_DOORS_OF } from '~/utils/levelDoors'
import { PAGE_NAME_DE, PAGE_SEARCH_TITLE_DE } from '#shared/utils/pageNames'
import { LAENDER_ANLIEGEN_GAP_DE, LAENDER_LIST_DE } from '~/utils/draftListCopy'

usePageSeo({
  title: PAGE_SEARCH_TITLE_DE[LAENDER_PATH],
  description: LAENDER_LIST_DE.description,
})

/* The nine Länder's feeds first, the Bund's last (`SubscribeLinks`). */
const FEEDS_FIRST: readonly SourceCode[] = LAND_CODES
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <DraftListView :bund="false" :laender="LAND_CODES">
      <template #head="{ carried }">
        <header>
          <h1 class="page-title">
            {{ PAGE_NAME_DE['/laender'] }}
          </h1>
          <p class="mt-2 text-ink-secondary">
            {{ LAENDER_LIST_DE.lede }}
          </p>
          <div class="mt-2">
            <SubscribeLinks :first="FEEDS_FIRST" />
          </div>
        </header>
        <!-- What else concerns the Länder: the lists of EU law count their drafts too. -->
        <LevelDoors :doors="LEVEL_DOORS_OF[LAENDER_PATH]" />
        <LandChoice :current="null" :carried="carried" class="mt-6" />
      </template>
    </DraftListView>
    <GapNote kind="outOfScope" class="mt-8 text-sm text-ink-secondary">
      {{ LAENDER_ANLIEGEN_GAP_DE.before }}
      <NuxtLink :to="LAENDER_ANLIEGEN_GAP_DE.link.href" class="link-inline">{{ LAENDER_ANLIEGEN_GAP_DE.link.label }}</NuxtLink>{{ LAENDER_ANLIEGEN_GAP_DE.after }}
    </GapNote>
  </div>
</template>
