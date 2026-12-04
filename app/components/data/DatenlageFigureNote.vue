<script setup lang="ts">
/**
 * A counted figure under the words of a cell of `/datenlage` (03.12.2026):
 * in an opened source under the step's words, in an opened step under the
 * source's entry or the Länder's line. Two lines (the text; the population
 * and the day), under the page's one word over a figure
 * (`DATENLAGE_FIGURE_DE.counted`, „Gezählt"). Every sheet of the page
 * uses it, the tables „Gesetzgebung der EU" and „Anliegen" too.
 *
 * Quiet: secondary ink and a step smaller than the words it explains, a
 * hairline on its left that ties it to its line. No colour of its own.
 * Nothing renders where a cell has no figure. A figure the count could not
 * take is a gap sentence and renders through `GapNote`.
 */
import { DATENLAGE_FIGURE_DE } from '#shared/utils/datenlageCell'
import type { DatenlageSheetFigure } from '#shared/utils/datenlageSheet'

defineProps<{
  figures: readonly Pick<DatenlageSheetFigure, 'text' | 'population' | 'date'>[]
}>()
</script>

<template>
  <p
    v-for="figure in figures"
    :key="figure.text"
    class="mt-1 border-l-2 border-hairline pl-2.5 text-[0.8125rem] leading-snug text-ink-secondary"
  >
    <span class="block font-medium">{{ DATENLAGE_FIGURE_DE.counted }}</span>
    <GapNote as="span" :text="figure.text" class="block" />
    <span class="block">{{ figure.population }}, {{ figure.date }}</span>
  </p>
</template>
