<script setup lang="ts">
/**
 * A mark of `/vision` (23.12.2026): full in ink, an empty frame where the
 * answer is missing in whole or in part, and a struck-through frame where it
 * stands only where programs are turned away: the three states of the
 * checklist's boxes (`VisionKaestchen`), drawn as they are there, so that one
 * frame means one thing on all three parts (maintainer, 24.12.2026). Until
 * then the missing one was dotted, next to a dashed box that means waiting.
 * A grey one for „teilweise" went with the table it summed cells in. No hue:
 * blue is what a reader can do, yellow the highlighter, and neither means a
 * state.
 *
 * Decoration to a screen reader (`aria-hidden`): the words stand beside it.
 */
import type { VisionAntwort } from '~/utils/visionBestand'

defineProps<{ mark: VisionAntwort }>()
</script>

<template>
  <svg width="24" height="12" viewBox="0 0 24 12" class="shrink-0" aria-hidden="true" focusable="false">
    <rect v-if="mark === 'ja'" width="24" height="12" rx="3" class="fill-ink" />
    <template v-else>
      <rect x="1" y="1" width="22" height="10" rx="2.6" fill="none" class="stroke-ink" stroke-width="1.5" />
      <path v-if="mark === 'gesperrt'" d="M7.5 11 16.5 1" class="stroke-ink" stroke-width="1.5" />
    </template>
  </svg>
</template>
