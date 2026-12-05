<script setup lang="ts">
/**
 * A distribution of a length as a histogram: columns that touch on a
 * hairline baseline, each with its count over it, and the axis values at
 * the columns' EDGES, not under their middles (30.11.2026, maintainer, the
 * Frist of a period's drafts on `/zahlen`; separate columns with „< 5"
 * under each for a day before). Every column is one step of the axis wide;
 * no open class, since it would draw a range of any width as one step.
 *
 * THE COLUMNS TAKE THE TONES OF THE STACKED BARS (`app/utils/chart.ts`),
 * and the legend under the chart is the stacked bars' legend
 * (`StackLegend`): swatch, words, count, share. So a chart split by tone —
 * the Frist at the Regelfall — reads as the sections' wholes do. What
 * splits where is the caller's: it carries the yardstick's own boundary.
 *
 * `edges`: the axis values, one more than columns; `unit` names them once
 * under the axis. `marker`: one value on the axis, as a dashed rule with
 * its label (the median), no tone, so it never reads as a zone; a ring of
 * the ground cuts it out of a column (`docs/decisions/ui.md`). Its label
 * stands to the right of the rule in the left half and to the left in the
 * right half, so it stays in the frame at phone width. A column's count
 * stands over the rule, on the ground, so a median inside a column cuts no
 * digit (06.12.2026). Over a dozen columns, the phone names every other
 * edge. `range`: the
 * smallest and largest value, in a line under the axis.
 *
 * Every figure is printed text, never a hover. The columns are hidden from
 * screen readers; each column says its class in words („4 bis unter 5
 * Wochen: 36, 22 %"), and marker, range and legend are text where they
 * stand. Square columns, as `MeterColumns` and `ZugriffeChart`, 2 px of the
 * page between two, centred on the edge, so the edge stays visible where
 * two columns share a tone. The plot keeps a band above the tallest column
 * for its count and the marker's label; the scale is the tallest column.
 */
import { STACK_TONE, columnsStyle, type ChartColumn, type StackRow } from '~/utils/chart'

const props = defineProps<{
  columns: readonly ChartColumn[]
  /** The axis values at the columns' edges, one more than columns. */
  edges: readonly string[]
  /** What the axis counts: „Wochen". */
  unit: string
  /** One value on the axis, 0 to 100 in percent of the chart's width. */
  marker?: { at: number; text: string }
  range?: { start: string; end: string }
  legend?: readonly StackRow[]
}>()

const max = computed(() => Math.max(0, ...props.columns.map((c) => c.part)))

/** A column's height in percent of the plot's column band. */
function height(part: number): string {
  // '0%', not '0': a unitless 0 in `calc(0 + 2px)` voids the count's `bottom`, and a zero's count stood at the top (06.12.2026).
  if (part <= 0 || max.value <= 0) return '0%'
  return `${Math.max(1.5, (100 * part) / max.value)}%`
}

const grid = computed(() => columnsStyle(props.columns.length))
const markerRight = computed(() => (props.marker?.at ?? 0) < 50)
/* Over a dozen columns a phone cannot hold a number at every edge: below `sm` only the even ones stand (06.12.2026, the time in Parliament, 19 columns). */
const thinEdges = computed(() => props.columns.length > 12)
</script>

<template>
  <div>
    <div class="relative">
      <ul role="list" class="grid h-40 border-b border-hairline sm:h-44" :style="grid">
        <!-- Absolute, so a column's height is exactly its share of the
             tallest: in a flex column the count would squeeze the bars.
             The band above (`pt-10`) holds the marker's label and the
             count over the tallest column. -->
        <li v-for="c in columns" :key="c.label" class="pt-10">
          <span class="relative block h-full">
            <span v-if="c.part > 0" class="absolute inset-x-px bottom-0 box-border" :class="STACK_TONE[c.tone ?? 'ink']" :style="{ height: height(c.part) }" aria-hidden="true" />
            <span class="absolute inset-x-0 z-10 text-center text-xs tabular-nums" :class="c.part === 0 ? 'text-ink-muted' : 'text-ink'" :style="{ bottom: `calc(${height(c.part)} + 2px)` }"><span class="bg-(--ground)"><span class="sr-only">{{ c.label }}: </span>{{ c.count }}<span v-if="c.figure" class="sr-only">, {{ c.figure }}</span></span></span>
          </span>
        </li>
      </ul>
      <template v-if="marker">
        <div class="pointer-events-none absolute inset-y-0 -translate-x-1/2 border-l border-dashed border-ink ring-2 ring-(--ground)" :style="{ left: `${marker.at}%` }" aria-hidden="true" />
        <p
          class="absolute top-0 text-xs whitespace-nowrap text-ink"
          :class="markerRight ? 'pl-1.5' : 'pr-1.5 -translate-x-full'"
          :style="{ left: `${marker.at}%` }"
        >
          {{ marker.text }}
        </p>
      </template>
    </div>
    <div class="text-xs text-ink-muted" aria-hidden="true">
      <!-- The first and the last value align inward, so they stay in the frame. -->
      <div class="relative mt-1 h-4 tabular-nums">
        <span
          v-for="(e, i) in edges"
          :key="i"
          class="absolute"
          :class="[i === 0 ? '' : i === edges.length - 1 ? '-translate-x-full' : '-translate-x-1/2', thinEdges && i % 2 ? 'max-sm:hidden' : '']"
          :style="{ left: `${(100 * i) / columns.length}%` }"
        >{{ e }}</span>
      </div>
      <p class="text-center">{{ unit }}</p>
    </div>
    <p v-if="range" class="mt-1 flex flex-wrap justify-between gap-x-4 text-xs text-ink-secondary">
      <span>{{ range.start }}</span>
      <span class="ml-auto text-right">{{ range.end }}</span>
    </p>
    <StackLegend v-if="legend" class="mt-4" :rows="legend" />
  </div>
</template>
