<script setup lang="ts">
/**
 * One draft of a Land (`LandDraftPage`): `/laender/<land>/entwuerfe/<number>`,
 * the number as the Land's reader builds it (`isLandDraftNumber`). One file
 * for the nine Länder since 25.12.2026; under `/entwuerfe/<land>/…` each
 * needed its own, because only a static segment won over `[gp]/[inr]`.
 */
import { landOfListSlug } from '#shared/utils/levelPaths'
import { isLandDraftNumber } from '#shared/utils/pageNumbers'

definePageMeta({
  validate: (route) => {
    const land = landOfListSlug(String(route.params.land ?? '').toLowerCase())
    return land !== null && isLandDraftNumber(land, String(route.params.id ?? ''))
  },
})
const route = useRoute()
const land = landOfListSlug(String(route.params.land).toLowerCase())!
</script>

<template>
  <LandDraftPage :land="land" :number="String(route.params.id)" />
</template>
