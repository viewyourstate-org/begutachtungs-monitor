<script setup lang="ts">
/**
 * One Land's drafts and laws (10.12.2026), at `/laender/<slug>`: the list
 * of the Länder's drafts with that Land as its only source
 * (`DraftListView`), so its period select offers the Land's own Landtag
 * periods, and the address can be handed to someone in that Land. The
 * structure is `/laender`'s: the choice „Land" (`LandChoice`) with this
 * Land current stands at the list's head, and „Alle" there leads back to
 * every Land's drafts, so the page needs no back link. An address whose
 * slug names no Land is a 404.
 *
 * The pages of one of its drafts or laws keep their addresses under
 * `/entwuerfe/<slug>/…`.
 */
import type { LandCode } from '#shared/types'
import type { SourceCode } from '#shared/utils/laender'
import { landListNameDe, landOfListSlug } from '#shared/utils/levelPaths'
import {
  LAENDER_ANLIEGEN_GAP_DE,
  landListDescriptionDe,
  landListLedeDe,
  landListSearchTitleDe,
} from '~/utils/draftListCopy'

const route = useRoute()
const found = landOfListSlug(String(route.params.land))
if (found === null) throw createError({ statusCode: 404, statusMessage: 'Land nicht gefunden', fatal: true })
const land: LandCode = found

usePageSeo({
  title: landListSearchTitleDe(land),
  description: landListDescriptionDe(land),
})

/* One array each for the page's life: a new one per render would be a new source set. */
const LAENDER: readonly LandCode[] = [land]
/* This Land's feeds first (`SubscribeLinks`). */
const FEEDS_FIRST: readonly SourceCode[] = [land]
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <DraftListView :bund="false" :laender="LAENDER">
      <template #head="{ carried }">
        <header>
          <h1 class="page-title">
            {{ landListNameDe(land) }}
          </h1>
          <p class="mt-2 text-ink-secondary">
            {{ landListLedeDe(land) }}
          </p>
          <div class="mt-2">
            <SubscribeLinks :first="FEEDS_FIRST" />
          </div>
        </header>
        <LandChoice :current="land" :carried="carried" class="mt-6" />
        <!-- Where `/laender` has it: this Land, where the monitor does not
             hold its open drafts in full. -->
        <LandCoverageNote :lands="LAENDER" where="laufend" class="mt-3" />
      </template>
    </DraftListView>
    <GapNote kind="outOfScope" class="mt-8 text-sm text-ink-secondary">
      {{ LAENDER_ANLIEGEN_GAP_DE.before }}
      <NuxtLink :to="LAENDER_ANLIEGEN_GAP_DE.link.href" class="link-inline">{{ LAENDER_ANLIEGEN_GAP_DE.link.label }}</NuxtLink>{{ LAENDER_ANLIEGEN_GAP_DE.after }}
    </GapNote>
  </div>
</template>
