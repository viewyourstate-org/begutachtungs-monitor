<script setup lang="ts">
/**
 * A distribution in a table's row: small upright bars side by side, a
 * ministry's drafts by the week class of their Frist on `/zahlen`
 * (29.11.2026). The row is a link, so the distribution stands in it rather
 * than behind a disclosure, which a link may not hold; seven columns fit
 * where seven lying bars would not. `ColumnChart` is the same picture at a
 * section's size.
 *
 * ONE SCALE FOR EVERY ROW: a bar is its share of the whole, 100 % at the
 * full height (`h-9`, 36 px), so the rows of a list compare by eye. On one
 * hairline baseline, each column in its tone (`app/utils/chart.ts`; ink
 * where it has none): the Regelfall in ink and the rest in the light grey,
 * split as the Frist's chart above the table (29.11.2026, maintainer). A
 * part of 0 has no bar; a part above 0 gets at least 2 px, so a single
 * draft never vanishes. Square columns, as `ColumnChart`.
 *
 * Under each bar its count as text (a 0 in the muted ink); the bars are
 * hidden from screen readers, and each column gives them its class in words
 * („1 bis unter 2 Wochen: 7"). The ticks („< 2") are for the eye, once in
 * the head row above, which lines up with these columns through
 * `columnsStyle` and the same gap (`gap-x-0.5`). Spans and no list: the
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
  <span class="grid gap-x-0.5" :style="columnsStyle(columns.length)">
    <span v-for="(c, i) in columns" :key="c.label" class="flex flex-col items-center">
      <span class="flex h-9 w-full items-end justify-center border-b border-hairline" aria-hidden="true">
        <span v-if="c.part > 0" class="box-border w-3.5" :class="STACK_TONE[c.tone ?? 'ink']" :style="{ height: heights[i] }" />
      </span>
      <span class="mt-0.5 text-xs tabular-nums" :class="c.part === 0 ? 'text-ink-muted' : 'text-ink'"><span class="sr-only">{{ c.label }}: </span>{{ c.count }}<span class="sr-only">;</span></span>
    </span>
  </span>
</template>
