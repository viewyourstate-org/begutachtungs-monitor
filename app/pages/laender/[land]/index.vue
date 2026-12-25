<script setup lang="ts">
/**
 * One Land's drafts and laws (10.12.2026), at `/laender/<slug>`: the list
 * of the Länder's drafts with that Land as its only source, so its period
 * select offers the Land's own Landtag periods, and the address can be
 * handed to someone in that Land. The structure is `/laender/alle`'s,
 * drawn by the same component (`LaenderListPage`): the choice „Land" with
 * this Land current stands at the list's head, and „Alle Länder" there
 * leads to every Land's drafts (`/laender/alle`). The back link above the
 * title leads to the Länder's own page, as on every list of a level
 * (10.12.2026). An address whose slug names no Land is a 404.
 *
 * The pages of one of its drafts, motions and laws stand below it:
 * `/laender/<slug>/entwuerfe|antraege|gesetze/…` (`landPagePath`).
 */
import type { LandCode } from '#shared/types'
import { landOfListSlug } from '#shared/utils/levelPaths'
import { landListDescriptionDe, landListSearchTitleDe } from '~/utils/draftListCopy'

const route = useRoute()
const found = landOfListSlug(String(route.params.land))
if (found === null) throw createError({ statusCode: 404, statusMessage: 'Land nicht gefunden', fatal: true })
const land: LandCode = found

usePageSeo({
  title: landListSearchTitleDe(land),
  description: landListDescriptionDe(land),
})
</script>

<template>
  <LaenderListPage :land="land" />
</template>
