<script setup lang="ts">
/**
 * The legend over the questions per station (`VisionStationen`): each mark with its word.
 */
import type { VisionAntwort } from '~/utils/visionBestand'

defineProps<{ eintraege: readonly { mark: VisionAntwort; label: string }[] }>()
</script>

<template>
  <ul role="list" class="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-secondary">
    <li v-for="e in eintraege" :key="e.mark" class="flex items-start gap-2">
      <VisionMark :mark="e.mark" class="mt-1" />
      {{ e.label }}
    </li>
  </ul>
</template>
