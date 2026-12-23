<script setup lang="ts">
/**
 * The legend over a table of `/vision`: each mark it draws with its word, in
 * the table's own words. `strich` words the dash of a cell that has no mark.
 */
import type { VisionMarkKind } from '~/utils/visionMarks'

defineProps<{ eintraege: readonly { mark: VisionMarkKind; label: string }[]; strich?: string }>()
</script>

<template>
  <ul role="list" class="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-secondary">
    <li v-for="e in eintraege" :key="e.mark" class="flex items-start gap-2">
      <VisionMark :mark="e.mark" class="mt-1" />
      {{ e.label }}
    </li>
    <li v-if="strich" class="flex items-start gap-2">
      <span aria-hidden="true">–</span>
      {{ strich }}
    </li>
  </ul>
</template>
