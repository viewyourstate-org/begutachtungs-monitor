<script setup lang="ts">
/**
 * A Landtag motion of a Land (`LandAntragPage`, 19.12.2026):
 * `/laender/<land>/antraege/<id>`, for the Länder whose motions are followed
 * (`isLandAntragId`); a Land without them is a 404.
 */
import { landOfListSlug } from '#shared/utils/levelPaths'
import { isLandAntragId } from '#shared/utils/pageNumbers'

definePageMeta({
  validate: (route) => {
    const land = landOfListSlug(String(route.params.land ?? '').toLowerCase())
    return land !== null && isLandAntragId(land, String(route.params.id ?? ''))
  },
})
const route = useRoute()
const land = landOfListSlug(String(route.params.land).toLowerCase())!
</script>

<template>
  <LandAntragPage :land="land" :antrag-id="String(route.params.id)" />
</template>
