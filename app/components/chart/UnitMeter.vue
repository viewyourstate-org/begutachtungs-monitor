<script setup lang="ts">
import { STACK_TONE } from '~/utils/chart'
/**
 * A few counted things as so many cells, each full or empty: eight of the
 * ten who make laws (`/vision`). For a whole small enough to count, where a
 * bar on a track (`MeterBar`) would read as a share. In the grammar of the
 * stacked bars (`STACK_TONE`): ink is full, the outline is none. A cell
 * struck through is neither, because nobody could look (`closed`, Tirol's
 * register on `/vision`): left empty, it would count as one that is not.
 *
 * The cells keep the order they are given in, so a cell can stand for one
 * of them (the Bund first); where only the number is known, the full ones
 * come first. Hidden from screen readers: the caller prints the figure.
 */
defineProps<{ cells: readonly (boolean | 'closed')[] }>()
</script>

<template>
  <div class="grid auto-cols-fr grid-flow-col gap-1" aria-hidden="true">
    <span
      v-for="(cell, i) in cells"
      :key="i"
      class="relative h-3 rounded-[2px]"
      :class="cell === true ? `${STACK_TONE.ink} forced-colors:bg-[CanvasText]` : STACK_TONE.hollow"
    >
      <svg v-if="cell === 'closed'" viewBox="0 0 11 12" class="absolute -top-0.5 left-1/2 h-3 -translate-x-1/2" focusable="false">
        <path d="M1 11 10 1" class="stroke-ink-secondary" stroke-width="2" />
      </svg>
    </span>
  </div>
</template>
