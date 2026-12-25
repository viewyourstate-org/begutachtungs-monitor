<script setup lang="ts">
/** A parlamentarische Bürgerinitiative (`AnliegenPage`): `/bund/buergerinitiativen/<GP>/<nr>`. */
import { anliegenRootOfRoute, canonicalAnliegen } from '~/utils/anliegenAddress'

definePageMeta({
  middleware: [(to) => canonicalAnliegen('buergerinitiative', to)],
  validate: (route) => anliegenRootOfRoute('buergerinitiative', route) !== null,
})
const root = anliegenRootOfRoute('buergerinitiative', useRoute())!
</script>

<template>
  <AnliegenPage :root="root" />
</template>
