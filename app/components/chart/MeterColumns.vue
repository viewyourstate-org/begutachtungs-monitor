<script setup lang="ts">
/**
 * A distribution in a table's row: small upright bars side by side, a
 * ministry's drafts by the week class of their Frist on `/zahlen`
 * (29.11.2026). The row is a link, so the distribution stands in it rather
 * than behind a disclosure, which a link may not hold; seven columns fit
 * where seven lying bars would not. `HistogramChart` draws the period's at a
 * section's size.
 *
 * THE CALLER SETS THE SCALE (`whole`): a bar is its share of it, 100 % at
 * the full height (`h-9`, 36 px). The ministries' table passes each row's
 * drafts, so the rows of the list compare by eye; `/zahlen#wege` passes
 * each row's own highest rate, so its rows are NOT compared by height
 * (07.12.2026, `shared/utils/wegeNutzung.ts`). On one
 * hairline baseline, each column in its tone (`app/utils/chart.ts`; ink
 * where it has none): the Regelfall in ink and the rest in the light grey,
 * split as the Frist's chart above the table (29.11.2026, maintainer). A
 * part of 0 has no bar; a part above 0 gets at least 2 px, so a single
 * draft never vanishes. Square columns that touch, 2 px of the ground
 * between two, as `HistogramChart` (30.11.2026, maintainer; narrow bars on
 * a broken baseline until then, which drew one distribution in two ways).
 * The class stays under the middle, not at the edges: the last one is open.
 *
 * Under each bar its count as text (a 0 in the muted ink); the bars are
 * hidden from screen readers, and each column gives them its class in words
 * („1 bis unter 2 Wochen: 7"), and its `figure` after the count where it
 * has one („…: 442, 154,1 je Jahr"). The ticks („1") are for the eye, once in
 * the head row above, which lines up with these columns through
 * `columnsStyle`, both without a gap. Spans and no list: the
 * columns stand inside a link, whose text a screen reader reads in one go.
 */
import { STACK_TONE, columnsStyle, type ChartColumn } from '~/utils/chart'

const props = defineProps<{
  columns: readonly ChartColumn[]
  whole: number
}>()

/** Full height in px, the `h-9` of the plot. */
const FULL = 36

const heights = computed(() =>
  props.columns.map((c) => (c.part > 0 && props.whole > 0 ? `${Math.max(2, Math.round((FULL * c.part) / props.whole))}px` : '0')),
)
</script>

<template>
  <span class="grid" :style="columnsStyle(columns.length)">
    <span v-for="(c, i) in columns" :key="c.label" class="flex flex-col items-center">
      <span class="flex h-9 w-full items-end border-b px-px border-hairline" aria-hidden="true">
        <span v-if="c.part > 0" class="box-border w-full" :class="STACK_TONE[c.tone ?? 'ink']" :style="{ height: heights[i] }" />
      </span>
      <span class="mt-0.5 text-xs tabular-nums" :class="c.part === 0 ? 'text-ink-muted' : 'text-ink'"><span class="sr-only">{{ c.label }}: </span>{{ c.count }}<span class="sr-only">{{ c.figure ? `, ${c.figure}` : '' }};</span></span>
    </span>
  </span>
</template>
