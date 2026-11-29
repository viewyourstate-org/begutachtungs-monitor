<script setup lang="ts">
/**
 * The Frist of a period's drafts as one column chart on `/zahlen`
 * (29.11.2026, maintainer; until then seven lying bars and a line of
 * figures under them). What stands where, and why, is `fristChart` in
 * `shared/utils/bedingungen.ts`; this draws it.
 *
 * On a hairline baseline, the columns under six weeks light grey and the
 * Regelfall in ink (below, `tone`; all ink until 29.11.2026; the ministries'
 * small columns in `MeterColumns` take the same split). The two sides stand under
 * the chart as the legend rows of the page's stacked bars (`MeterStack`
 * without its bar, 29.11.2026, maintainer): swatch, words, count, share.
 * Until then a line over two brackets named them; the swatches took the
 * brackets' job once the columns carried the tones. Every
 * figure is printed text, never a hover. The columns are hidden from
 * screen readers; each column says its class in words
 * („4 bis unter 5 Wochen: 36, 22 %"), and the sides, the median and the
 * spread are text where they stand.
 *
 * Square columns, as `MeterColumns` and `StatistikChart`. The plot keeps a
 * band above the tallest column for its count and the median's label.
 */
import type { fristChart } from '#shared/utils/bedingungen'
import type { StackRow } from '~/components/ui/MeterStack.vue'

const props = defineProps<{
  chart: ReturnType<typeof fristChart>
}>()

/** A column's height in percent of the plot's column band. */
function height(part: number): string {
  if (part <= 0 || props.chart.max <= 0) return '0'
  return `${Math.max(1.5, (100 * part) / props.chart.max)}%`
}

/** The median's label beside its rule: to the right in the left half, to the left in the right half, so it stays in the frame at phone width. */
const medianRight = computed(() => props.chart.median.at < 50)

/*
 * TWO TONES, SPLIT AT THE REGELFALL (29.11.2026, maintainer: the columns
 * read faster as zones than under a bracket alone). The columns under six
 * weeks in the light grey of `MeterStack` (3.19:1 on the page, WCAG
 * 1.4.11), the Regelfall in ink: the tones carry the yardstick's own split, so the chart's clearest boundary is the official
 * one. Grey is no colour of alarm (`docs/decisions/framing.md`).
 * Rejected the same day: three zones with the median as a boundary. Its
 * light-to-dark step was the strongest in the chart and fell on our own
 * statistic, while the Regelfall's step (dark grey to ink, about 2:1) was
 * the faintest. The median keeps its dashed rule and label, no tone.
 */
function tone(i: number): string {
  return i === props.chart.columns.length - 1 ? 'bg-ink' : 'bg-[#8a8981]'
}

/* The two sides as legend rows, in the tones of their columns. */
const sides = computed<StackRow[]>(() => {
  const whole = props.chart.under.part + props.chart.regelfall.part
  return [
    { key: 'under', ...props.chart.under, whole, tone: 'mid' },
    { key: 'regelfall', ...props.chart.regelfall, whole, tone: 'ink' },
  ]
})
</script>

<template>
  <div>
    <div class="relative">
      <ul role="list" class="grid h-40 grid-cols-7 gap-x-1 border-b border-hairline sm:h-44 sm:gap-x-2">
        <!-- Absolute, so a column's height is exactly its share of the
             tallest: in a flex column the count would squeeze the bars.
             The band above (`pt-10`) holds the median's label and the
             count over the tallest column. -->
        <li v-for="(c, i) in chart.columns" :key="c.label" class="pt-10">
          <span class="relative block h-full">
            <span v-if="c.part > 0" class="absolute inset-x-0 bottom-0 mx-auto max-w-14" :class="tone(i)" :style="{ height: height(c.part) }" aria-hidden="true" />
            <span class="absolute inset-x-0 text-center text-xs tabular-nums" :class="c.part === 0 ? 'text-ink-muted' : 'text-ink'" :style="{ bottom: `calc(${height(c.part)} + 2px)` }"><span class="sr-only">{{ c.label }}: </span>{{ c.count }}<span class="sr-only">, {{ c.figure }}</span></span>
          </span>
        </li>
      </ul>
      <!-- The median, at its place on the axis of weeks. -->
      <div class="pointer-events-none absolute inset-y-0 border-l border-dashed border-ink" :style="{ left: `${chart.median.at}%` }" aria-hidden="true" />
      <p
        class="absolute top-0 text-xs whitespace-nowrap text-ink"
        :class="medianRight ? 'pl-1.5' : 'pr-1.5 -translate-x-full'"
        :style="{ left: `${chart.median.at}%` }"
      >
        {{ chart.median.text }}
      </p>
    </div>
    <div class="mt-1 grid grid-cols-7 gap-x-1 text-center text-xs text-ink-muted tabular-nums sm:gap-x-2" aria-hidden="true">
      <span v-for="c in chart.columns" :key="c.tick">{{ c.tick }}</span>
    </div>
    <p class="mt-1 flex flex-wrap justify-between gap-x-4 text-xs text-ink-secondary">
      <span>{{ chart.shortest }}</span>
      <span class="ml-auto text-right">{{ chart.longest }}</span>
    </p>
    <!-- The two sides of the Regelfall in the legend rows of the page's stacked bars. -->
    <MeterStack class="mt-4" :rows="sides" :bar="false" />
  </div>
</template>
