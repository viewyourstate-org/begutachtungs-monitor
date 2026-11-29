<script setup lang="ts">
/**
 * The parts of one whole as small upright bars side by side: a ministry's
 * drafts by the week class of their Frist on `/zahlen` (29.11.2026). The
 * row is a link, so the distribution stands in it rather than behind a
 * disclosure, which a link may not hold; seven columns fit where seven
 * horizontal bars would not.
 *
 * ONE SCALE FOR EVERY ROW: a bar is its share of the whole, 100 % at the
 * full height (`h-9`, 36 px), so the rows of a list compare by eye. In ink
 * on one hairline baseline, as `MeterBar`, unless `inkColumn` names the one
 * column in ink and greys the rest (the Regelfall's split). A
 * part of 0 has no bar; a part above 0 gets at least 2 px, the same promise
 * as the meter's half-percent sliver, so a single draft never vanishes.
 * Square columns, as those of `StatistikChart` (maintainer, 29.11.2026):
 * with rounded tops a short bar read as a dot. The lying `MeterBar` keeps
 * its rounded ends.
 *
 * Under each bar its count as text (a 0 in the muted ink); the bars are
 * hidden from screen readers, and each column gives them its class in words
 * („1 bis unter 2 Wochen: 7"). The ticks („< 2") are for the eye, once in
 * the head row above (the caller lines that row up with `COLUMNS` and the
 * same gap; under the bars of every row until the table's head stood at
 * every width, 29.11.2026). Spans and no list: the
 * columns stand inside a link, whose text a screen reader reads in one go.
 */
const props = withDefaults(defineProps<{
  columns: readonly { label: string; tick: string; part: number; count: string }[]
  whole: number
  /**
   * The one column in ink, the others in the light grey of `MeterStack`
   * (3.51:1 on the white table, WCAG 1.4.11): the Regelfall in the
   * ministries' rows, split as the Frist's chart above them (29.11.2026,
   * maintainer). Absent, every column is ink.
   */
  inkColumn?: number
}>(), { inkColumn: undefined })

function tone(i: number): string {
  return props.inkColumn === undefined || i === props.inkColumn ? 'bg-ink' : 'bg-[#8a8981]'
}

/** Full height in px, the `h-9` of the plot. */
const FULL = 36

const heights = computed(() =>
  props.columns.map((c) => (c.part > 0 && props.whole > 0 ? `${Math.max(2, Math.round((FULL * c.part) / props.whole))}px` : '0')),
)
</script>

<script lang="ts">
/** The columns' grid, for a head row that names them in line with the bars. */
export const COLUMNS = 'grid grid-cols-7 gap-x-0.5'
</script>

<template>
  <span :class="COLUMNS">
    <span v-for="(c, i) in columns" :key="c.label" class="flex flex-col items-center">
      <span class="flex h-9 w-full items-end justify-center border-b border-hairline" aria-hidden="true">
        <span v-if="c.part > 0" class="w-3.5" :class="tone(i)" :style="{ height: heights[i] }" />
      </span>
      <span class="mt-0.5 text-xs tabular-nums" :class="c.part === 0 ? 'text-ink-muted' : 'text-ink'"><span class="sr-only">{{ c.label }}: </span>{{ c.count }}<span class="sr-only">;</span></span>
    </span>
  </span>
</template>
