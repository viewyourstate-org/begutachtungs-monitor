<script setup lang="ts">
/**
 * A mark of `/vision` (23.12.2026): full in ink, a dotted frame where the
 * answer is missing in whole or in part, and a struck-through frame where it
 * stands only where programs are turned away: the three states of the
 * checklist's boxes (`VisionKaestchen`). A grey one for „teilweise" went with
 * the table it summed cells in (24.12.2026). No hue: blue is what a reader can
 * do, yellow the highlighter, and neither means a state.
 *
 * Decoration to a screen reader (`aria-hidden`): the words stand beside it.
 *
 * The dots are round caps on zero-length dashes, spread evenly over the
 * frame, so they read as dots at 12 px and not as a thinner line; a CSS
 * border draws them square and uneven.
 */
import type { VisionAntwort } from '~/utils/visionBestand'

defineProps<{ mark: VisionAntwort }>()

const FRAME = { x: 1, y: 1, width: 22, height: 10, rx: 2.6 } as const
/* 58.4 is the frame's length with its rounded corners: seventeen dots. */
const DOTS = { 'stroke-dasharray': '0.01 3.545', 'stroke-linecap': 'round', 'stroke-width': 2 } as const
</script>

<template>
  <svg width="24" height="12" viewBox="0 0 24 12" class="shrink-0" aria-hidden="true" focusable="false">
    <rect v-if="mark === 'fehlt'" v-bind="{ ...FRAME, ...DOTS }" fill="none" class="stroke-ink" />
    <template v-else-if="mark === 'gesperrt'">
      <rect v-bind="FRAME" fill="none" class="stroke-ink" stroke-width="1.7" />
      <path d="M7.5 11 16.5 1" class="stroke-ink" stroke-width="1.7" />
    </template>
    <rect v-else width="24" height="12" rx="3" class="fill-ink" />
  </svg>
</template>
