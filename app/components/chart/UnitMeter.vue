<script setup lang="ts">
import { STACK_TONE } from '~/utils/chart'
/**
 * A few counted things as so many cells, each full or empty: eight of the
 * ten who make laws (`/vision`). For a whole small enough to count, where a
 * bar on a track (`MeterBar`) would read as a share. In the grammar of the
 * stacked bars (`STACK_TONE`): ink is full, the outline is none.
 *
 * The cells keep the order they are given in, so a cell can stand for one
 * of them (the Bund first); where only the number is known, the full ones
 * come first. Hidden from screen readers: the caller prints the figure.
 */
defineProps<{ cells: readonly boolean[] }>()
</script>

<template>
  <div class="grid auto-cols-fr grid-flow-col gap-1" aria-hidden="true">
    <span v-for="(full, i) in cells" :key="i" class="h-3 rounded-[2px]" :class="full ? `${STACK_TONE.ink} forced-colors:bg-[CanvasText]` : STACK_TONE.hollow" />
  </div>
</template>
