<script setup lang="ts">
/** A Petition an den Nationalrat (`AnliegenPage`): `/bund/petitionen/<GP>/<nr>`. */
import { anliegenRootOfRoute, canonicalAnliegen } from '~/utils/anliegenAddress'

definePageMeta({
  middleware: [(to) => canonicalAnliegen('petition', to)],
  validate: (route) => anliegenRootOfRoute('petition', route) !== null,
})
const root = anliegenRootOfRoute('petition', useRoute())!
</script>

<template>
  <AnliegenPage :root="root" />
</template>
