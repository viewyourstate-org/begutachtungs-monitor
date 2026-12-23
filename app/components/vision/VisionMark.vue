<script setup lang="ts">
/**
 * A mark of `/vision` (23.12.2026): full in ink, grey for a part, a dotted
 * frame where the answer is missing, a struck-through frame where it stands
 * only where programs are turned away, and full with a dash where a station
 * has no answer of its own and says so. No hue: blue is what a reader can
 * do, yellow the highlighter, and neither means a state.
 *
 * Decoration to a screen reader (`aria-hidden`): the words stand beside it,
 * or hidden in the cell (`VisionMatrix`).
 *
 * Contrast (WCAG 1.4.11, computed): the grey `--color-fill-mid` is 3.61:1 on
 * the white sheet. The dots are round caps on zero-length dashes, spread
 * evenly over the frame, so they read as dots at 12 px and not as a thinner
 * line; a CSS border draws them square and uneven.
 */
import type { VisionMarkKind } from '~/utils/visionMarks'

defineProps<{ mark: VisionMarkKind }>()

const FRAME = { x: 1, y: 1, width: 22, height: 10, rx: 2.6 } as const
/* 58.4 is the frame's length with its rounded corners: seventeen dots. */
const DOTS = { 'stroke-dasharray': '0.01 3.545', 'stroke-linecap': 'round', 'stroke-width': 2 } as const
</script>

<template>
  <svg width="24" height="12" viewBox="0 0 24 12" class="shrink-0" aria-hidden="true" focusable="false">
    <rect v-if="mark === 'teils'" width="24" height="12" rx="3" class="fill-fill-mid" />
    <rect v-else-if="mark === 'fehlt'" v-bind="{ ...FRAME, ...DOTS }" fill="none" class="stroke-ink" />
    <template v-else-if="mark === 'gesperrt'">
      <rect v-bind="FRAME" fill="none" class="stroke-ink" stroke-width="1.7" />
      <path d="M7.5 11 16.5 1" class="stroke-ink" stroke-width="1.7" />
    </template>
    <template v-else>
      <rect width="24" height="12" rx="3" class="fill-ink" />
      <path v-if="mark === 'entfaellt'" d="M8 6h8" class="stroke-surface" stroke-width="2" stroke-linecap="round" />
    </template>
  </svg>
</template>
