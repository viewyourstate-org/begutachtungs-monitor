<script setup lang="ts">
/**
 * A Landesgesetz without a draft in the register (`LandLawPage`):
 * `/laender/<land>/gesetze/<year>/<nr>`, the Landesgesetzblatt's year and
 * number.
 */
import { landOfListSlug } from '#shared/utils/levelPaths'
import { isGazetteNumber } from '#shared/utils/pageNumbers'

definePageMeta({
  validate: (route) =>
    landOfListSlug(String(route.params.land ?? '').toLowerCase()) !== null &&
    isGazetteNumber(String(route.params.year ?? ''), String(route.params.nr ?? '')),
})
const route = useRoute()
const land = landOfListSlug(String(route.params.land).toLowerCase())!
</script>

<template>
  <LandLawPage :land="land" :year="String(route.params.year)" :nr="String(route.params.nr)" />
</template>
