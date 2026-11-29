<script setup lang="ts">
/**
 * A distribution as one column chart: a column per class on a hairline
 * baseline, its count over it, its tick under it (29.11.2026, maintainer,
 * the Frist of a period's drafts on `/zahlen`; until then seven lying bars
 * and a line of figures under them).
 *
 * THE COLUMNS TAKE THE TONES OF THE STACKED BARS (`app/utils/chart.ts`),
 * and the legend under the chart is the stacked bars' legend
 * (`StackLegend`): swatch, words, count, share. So a chart split by tone —
 * the Frist at the Regelfall — reads as the sections' wholes do. What
 * splits where is the caller's: it carries the yardstick's own boundary.
 *
 * `marker`: one value on the axis, as a dashed rule with its label (the
 * median), no tone, so it never reads as a zone. Its label stands to the
 * right of the rule in the left half and to the left in the right half, so
 * it stays in the frame at phone width. `range`: the smallest and largest
 * value, in a line under the ticks.
 *
 * Every figure is printed text, never a hover. The columns are hidden from
 * screen readers; each column says its class in words („4 bis unter 5
 * Wochen: 36, 22 %"), and marker, range and legend are text where they
 * stand. Square columns, as `MeterColumns` and `StatistikChart`: with
 * rounded tops a short column read as a dot. The plot keeps a band above
 * the tallest column for its count and the marker's label; the scale is the
 * tallest column.
 */
import { STACK_TONE, columnsStyle, type ChartColumn, type StackRow } from '~/utils/chart'

const props = defineProps<{
  columns: readonly ChartColumn[]
  /** One value on the axis, 0 to 100 in percent of the chart's width. */
  marker?: { at: number; text: string }
  range?: { start: string; end: string }
  legend?: readonly StackRow[]
}>()

const max = computed(() => Math.max(0, ...props.columns.map((c) => c.part)))

/** A column's height in percent of the plot's column band. */
function height(part: number): string {
  if (part <= 0 || max.value <= 0) return '0'
  return `${Math.max(1.5, (100 * part) / max.value)}%`
}

const grid = computed(() => columnsStyle(props.columns.length))
const markerRight = computed(() => (props.marker?.at ?? 0) < 50)
</script>

<template>
  <div>
    <div class="relative">
      <ul role="list" class="grid h-40 gap-x-1 border-b border-hairline sm:h-44 sm:gap-x-2" :style="grid">
        <!-- Absolute, so a column's height is exactly its share of the
             tallest: in a flex column the count would squeeze the bars.
             The band above (`pt-10`) holds the marker's label and the
             count over the tallest column. -->
        <li v-for="c in columns" :key="c.label" class="pt-10">
          <span class="relative block h-full">
            <span v-if="c.part > 0" class="absolute inset-x-0 bottom-0 mx-auto box-border max-w-14" :class="STACK_TONE[c.tone ?? 'ink']" :style="{ height: height(c.part) }" aria-hidden="true" />
            <span class="absolute inset-x-0 text-center text-xs tabular-nums" :class="c.part === 0 ? 'text-ink-muted' : 'text-ink'" :style="{ bottom: `calc(${height(c.part)} + 2px)` }"><span class="sr-only">{{ c.label }}: </span>{{ c.count }}<span v-if="c.figure" class="sr-only">, {{ c.figure }}</span></span>
          </span>
        </li>
      </ul>
      <template v-if="marker">
        <div class="pointer-events-none absolute inset-y-0 border-l border-dashed border-ink" :style="{ left: `${marker.at}%` }" aria-hidden="true" />
        <p
          class="absolute top-0 text-xs whitespace-nowrap text-ink"
          :class="markerRight ? 'pl-1.5' : 'pr-1.5 -translate-x-full'"
          :style="{ left: `${marker.at}%` }"
        >
          {{ marker.text }}
        </p>
      </template>
    </div>
    <div class="mt-1 grid gap-x-1 text-center text-xs text-ink-muted tabular-nums sm:gap-x-2" :style="grid" aria-hidden="true">
      <span v-for="c in columns" :key="c.tick">{{ c.tick }}</span>
    </div>
    <p v-if="range" class="mt-1 flex flex-wrap justify-between gap-x-4 text-xs text-ink-secondary">
      <span>{{ range.start }}</span>
      <span class="ml-auto text-right">{{ range.end }}</span>
    </p>
    <StackLegend v-if="legend" class="mt-4" :rows="legend" />
  </div>
</template>
