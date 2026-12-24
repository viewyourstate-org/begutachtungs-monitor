<script setup lang="ts">
/**
 * A mark of `/vision` (23.12.2026): full in ink, an empty frame where the
 * answer is missing in whole or in part, a dashed one where it waits for
 * something all ten need first, and a struck-through frame where it stands
 * only where programs are turned away: the signs of the checklist's boxes
 * (`VisionKaestchen`), drawn as they are there, so that one frame means one
 * thing on all three parts (maintainer, 24.12.2026).
 * A grey one for „teilweise" went with the table it summed cells in. No hue:
 * blue is what a reader can do, yellow the highlighter, and neither means a
 * state.
 *
 * Decoration to a screen reader (`aria-hidden`): the words stand beside it.
 */
import type { VisionZeichen } from '~/utils/visionHaekchen'

defineProps<{ mark: VisionZeichen }>()

const FRAME = { x: 1, y: 1, width: 22, height: 10, rx: 2.6, fill: 'none', 'stroke-width': 1.5 } as const
/* Twelve dashes on a frame 59.5 long: one round each corner, three on a long side, one on a short. */
const DASHED = { 'stroke-dasharray': '2.9 2.061', 'stroke-dashoffset': -1.99 } as const
</script>

<template>
  <svg width="24" height="12" viewBox="0 0 24 12" class="shrink-0" aria-hidden="true" focusable="false">
    <rect v-if="mark === 'ja'" width="24" height="12" rx="3" class="fill-ink" />
    <template v-else>
      <rect v-bind="mark === 'wartet' ? { ...FRAME, ...DASHED } : FRAME" class="stroke-ink" />
      <path v-if="mark === 'gesperrt'" d="M7.5 11 16.5 1" class="stroke-ink" stroke-width="1.5" />
    </template>
  </svg>
</template>
