<script setup lang="ts">
import type { LandCode } from '#shared/types'
import { laenderFailedTerm } from '~/utils/draftFilters'
import { LIST_STATE_DE } from '~/utils/listState'

/**
 * The chosen Länder's request failed as a whole (06.12.2026): one gap
 * sentence for all of them, with the way to ask again.
 *
 * Without an answer no Land's own state is known, so the page must not say
 * of each Land that it could not be reached. Asking again usually works:
 * the browser gives up after its budget, the server goes on reading and
 * fills its cache meanwhile.
 */
defineProps<{
  laender: readonly LandCode[]
  /** What the half brings, in the plural: „Entwürfe", „Kundmachungen". */
  what?: string
}>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <GapNote kind="unavailable">
    {{ laenderFailedTerm(laender, what) }} –
    <button type="button" class="link-inline font-medium" @click="$emit('retry')">{{ LIST_STATE_DE.retryInline }}</button>.
  </GapNote>
</template>
