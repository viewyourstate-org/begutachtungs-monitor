<script setup lang="ts">
/**
 * The ten who make laws as ten marks in a row, in the signs of the page's
 * tables (`VisionMark`): ink is there, dotted is missing, struck through is
 * where nobody could look. Until 24.12.2026 a meter with signs of its own
 * stood here, and there ink was the gap: the same black cell meant „da" in
 * the table and „fehlt" right under it.
 *
 * Where ten marks at full size do not fit, they shrink and keep their gap: on
 * a phone they touched, and at 320 px they pushed the page sideways.
 *
 * Hidden from screen readers with its marks: the caller prints the figure.
 */
import type { VisionMarkKind } from '~/utils/visionMarks'

defineProps<{ marks: readonly VisionMarkKind[] }>()
</script>

<template>
  <div class="flex max-w-90 min-w-0 justify-between gap-1 *:min-w-0 *:shrink" aria-hidden="true">
    <VisionMark v-for="(m, i) in marks" :key="i" :mark="m" />
  </div>
</template>
