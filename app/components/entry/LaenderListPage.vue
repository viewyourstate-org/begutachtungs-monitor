<script setup lang="ts">
/**
 * A list of the Länder's drafts as its page draws it (11.12.2026): every
 * Land's at `/laender/alle` (`land` null), one Land's at `/laender/<slug>`.
 * Both have one structure: the back link to the Länder's own page
 * (`LAENDER_PATH`), which names every Land's list; the head with the
 * list's name, its lede and the ways to follow it; the choice „Land"
 * (`LandChoice`) with the page's Land or „Alle Länder" current, directly
 * above the list it changes (`DraftListView` with that Land or the nine
 * as its sources); and the closing lines on what a list of the Länder
 * does not have at all, its count of Stellungnahmen and the Anliegen.
 * Each page keeps its address, its search title and its 404.
 */
import type { LandCode } from '#shared/types'
import { LAND_CODES, LAND_DRAFTS_CLOSED } from '#shared/utils/laender'
import { LAENDER_DRAFTS_PATH, landListNameDe, levelBackDe } from '#shared/utils/levelPaths'
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { LAENDER_ANLIEGEN_GAP_DE, LAENDER_COUNT_GAP_DE, LAENDER_LIST_DE, landListLedeDe } from '~/utils/draftListCopy'
import { SUBSCRIBE_LAENDER_ANCHOR } from '~/utils/subscribe'

const props = defineProps<{
  /** The page's Land, null for every Land's list. */
  land: LandCode | null
}>()

const BACK = levelBackDe('laender')

/* One array per Land: a new one per render would be a new source set. */
const laender = computed<readonly LandCode[]>(() => (props.land ? [props.land] : LAND_CODES))
/* A Land's own calendar and feed carry its drafts: none where those are not read. */
const subscribable = computed(() => (props.land && !LAND_DRAFTS_CLOSED.includes(props.land) ? props.land : undefined))
const heading = computed(() => (props.land ? landListNameDe(props.land) : PAGE_NAME_DE[LAENDER_DRAFTS_PATH]))
const lede = computed(() => (props.land ? landListLedeDe(props.land) : LAENDER_LIST_DE.lede))
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <DraftListView :bund="false" :laender="laender">
      <template #head="{ carried, feed }">
        <BackLink :to="BACK.to" :label="BACK.label" />
        <header>
          <h1 class="page-title">
            {{ heading }}
          </h1>
          <p class="mt-2 text-ink-secondary">
            {{ lede }}
          </p>
          <div class="mt-2">
            <!-- A Land's list: its own calendar and feed; every Land's, and one whose drafts are not read: the way to `/abonnieren`. -->
            <SubscribeLinks :source="subscribable" :feed="feed" :anchor="SUBSCRIBE_LAENDER_ANCHOR" />
          </div>
        </header>
        <LandChoice :current="land" :carried="carried" class="mt-6" />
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
