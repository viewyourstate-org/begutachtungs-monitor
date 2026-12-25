<script setup lang="ts">
/** A Volksbegehren in the Nationalrat (`AnliegenPage`): `/bund/volksbegehren/<GP>/<nr>`, by its d.B. number. */
import { anliegenRootOfRoute, canonicalAnliegen } from '~/utils/anliegenAddress'

definePageMeta({
  middleware: [(to) => canonicalAnliegen('volksbegehren', to)],
  validate: (route) => anliegenRootOfRoute('volksbegehren', route) !== null,
})
const root = anliegenRootOfRoute('volksbegehren', useRoute())!
</script>

<template>
  <AnliegenPage :root="root" />
</template>
