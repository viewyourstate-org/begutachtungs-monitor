<script setup lang="ts">
/**
 * A Petition an den Bundesrat (`AnliegenPage`): `/bund/bundesratspetitionen/<nr>`. No period in the
 * address, since the Bundesrat has none.
 */
import { anliegenRootOfRoute, canonicalAnliegen } from '~/utils/anliegenAddress'

definePageMeta({
  middleware: [(to) => canonicalAnliegen('petition-bundesrat', to)],
  validate: (route) => anliegenRootOfRoute('petition-bundesrat', route) !== null,
})
const root = anliegenRootOfRoute('petition-bundesrat', useRoute())!
</script>

<template>
  <AnliegenPage :root="root" />
</template>
