<script setup lang="ts">
/**
 * A counted figure under the words of a cell of `/datenlage` (03.12.2026):
 * in an opened source under the step's words, in an opened step under the
 * source's entry or the Länder's line. The two lines the list „Gemessen"
 * at the page's end gave it until then (the text; the population and the
 * day), under the label word the object blocks give their figures
 * (`DATENLAGE_OBJECT_DE.counted`, „Gezählt").
 *
 * Quiet: secondary ink and a step smaller than the words it explains, a
 * hairline on its left that ties it to its line. No colour of its own.
 * Nothing renders where a cell has no figure.
 */
import { DATENLAGE_OBJECT_DE, type DatenlageFigure } from '#shared/utils/datenlage'

defineProps<{
  figures: readonly DatenlageFigure[]
}>()
</script>

<template>
  <p
    v-for="figure in figures"
    :key="figure.text"
    class="mt-1 border-l-2 border-hairline pl-2.5 text-[0.8125rem] leading-snug text-ink-secondary"
  >
    <span class="block font-medium">{{ DATENLAGE_OBJECT_DE.counted }}</span>
    <span class="block">{{ figure.text }}</span>
    <span class="block">{{ figure.population }}, {{ figure.date }}</span>
  </p>
</template>
