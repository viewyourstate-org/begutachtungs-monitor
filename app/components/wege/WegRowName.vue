<script setup lang="ts">
/**
 * A route's name in its matrix (07.12.2026): the short name under a
 * subgroup's heading for the eye, the full one for a screen reader, which
 * does not reliably announce the heading (`WegMatrix`). Where a row has no
 * short name, the full one for both.
 */
import type { WegMatrixRow } from '~/utils/wege'

defineProps<{
  row: Pick<WegMatrixRow, 'label' | 'short'>
}>()
</script>

<template>
  <template v-if="row.short">
    <span aria-hidden="true">{{ row.short }}</span><span class="sr-only">{{ row.label }}</span>
  </template>
  <template v-else>{{ row.label }}</template>
</template>
