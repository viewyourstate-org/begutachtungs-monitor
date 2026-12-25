<script setup lang="ts">
/**
 * A Landtag motion of a Land (`LandAntragPage`, 19.12.2026):
 * `/laender/<land>/antraege/<id>`, for the Länder whose motions are followed
 * (`isLandAntragId`); a Land without them is a 404.
 */
import { landAntragPath } from '#shared/utils/landAntraege'
import { landOfListSlug } from '#shared/utils/levelPaths'
import { isLandAntragId } from '#shared/utils/pageNumbers'
import { toCanonicalAddress } from '~/composables/toCanonicalAddress'

definePageMeta({
  middleware: [
    (to) => {
      const land = landOfListSlug(String(to.params.land ?? '').toLowerCase())
      const id = String(to.params.id ?? '')
      if (land && isLandAntragId(land, id)) return toCanonicalAddress(to, landAntragPath(land, id))
    },
  ],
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
