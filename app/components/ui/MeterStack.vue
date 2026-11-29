<script lang="ts">
import type { MeterRow } from '#shared/utils/bedingungen'
import type { TermKey } from '~/utils/terms'
import { STACK_TONE, type StackTone } from '~/components/ui/StackBar.vue'

/* The tones and their grammar stand in `StackBar`, which draws the bar. */
export type { StackTone }

export interface StackRow extends MeterRow {
  tone: StackTone
  /** The class's definition, opened under its row; the label is the tag. */
  term?: TermKey
  /** Set apart from the rows above by a hairline: the gap of the sources, no class of its own (maintainer, 29.11.2026: the line is needed, space alone was not enough). */
  apart?: boolean
}
</script>

<script setup lang="ts">
/**
 * The parts of one whole as one stacked bar and a list of its classes
 * under it (29.11.2026, maintainer, `/zahlen`: the laws by way, the
 * Vorlagen by what they say they took up). Until then five meters on their
 * own tracks, which made the reader add them up and left small classes as
 * slivers at a track's edge.
 *
 * A STACK, NOT METERS, ONLY WHERE THE ROWS ARE ONE WHOLE: every item in
 * exactly one class, and the question asks about the whole. Where rows are
 * compared with each other, `GenauigkeitMeter` stays (`/genauigkeit`).
 *
 * GREYS AND SHAPES, NO HUE: blue is for what a reader can do, yellow the
 * highlighter, a state never a colour. The fills run from ink to the
 * lightest grey that still keeps 3:1 against the page (WCAG 1.4.11):
 * ink 16.99, `ink-secondary` 8.18, `#8a8981` 3.19:1 on `page`, computed.
 * The two outlines are 2 px of `ink-secondary`. The difference between the
 * classes lies in shape as much as shade: fill, outline, dashed outline,
 * the rail's grammar (the rail's strokes are hairline, which is
 * decoration beside its words; here they must carry 3:1). A 2 px gap of the
 * page's ground separates the segments, so each borders the page and not
 * a neighbouring grey.
 *
 * A class of 0 has no segment, as `MeterBar` draws no bar at 0; its row
 * stays with „0 · 0 %", because a zero can be the finding. The bar is
 * hidden from screen readers; each row prints its label, count and share,
 * and its swatch says which segment is its own.
 */
/* In `<script setup>`, so the template's name is one the setup declares (tests/templateImports.test.ts). */
const TONE = STACK_TONE

withDefaults(defineProps<{
  rows: StackRow[]
  /**
   * Draw the stacked bar; false where another chart already shows the
   * parts in these tones and the rows are its legend (the Frist's columns
   * on `/zahlen`, 29.11.2026).
   */
  bar?: boolean
}>(), { bar: true })
</script>

<template>
  <div>
    <StackBar v-if="bar" :segments="rows" />
    <ul role="list" class="space-y-2 text-sm" :class="bar ? 'mt-4' : ''">
      <!-- Three columns that never wrap into each other: swatch, label,
           figures. A long label wraps inside its own column (a phone,
           „erwähnt die Begutachtung, ohne zu sagen, …"); a wrapping row put
           swatch, label and figures on three lines. The label's column is
           the flex-wrap row `TermNote` needs, so a definition opens under
           the label, as wide as it. -->
      <li
        v-for="r in rows"
        :key="r.key"
        class="flex items-baseline gap-x-2"
        :class="r.apart ? 'mt-4! border-t border-hairline pt-3' : ''"
      >
        <!-- A short piece of the bar, not a square: at 12 px a dashed outline reads as a solid one. On the first line of the label, wherever it wraps. -->
        <span class="mt-1 h-3 w-6 shrink-0 self-start rounded-[2px]" :class="TONE[r.tone]" aria-hidden="true" />
        <div class="flex min-w-0 flex-1 flex-wrap items-baseline">
          <TermNote v-if="r.term" :term="r.term" class="text-ink">{{ r.label }}</TermNote>
          <span v-else class="text-ink">{{ r.label }}</span>
          <p v-if="r.note" class="basis-full text-xs text-ink-secondary">{{ r.note }}</p>
        </div>
        <!-- On one line: Vue drops the space between two elements across a line break. -->
        <span class="shrink-0 tabular-nums"><span v-if="r.count" class="text-ink-muted">{{ r.count }} ·</span> <span class="font-medium text-ink">{{ r.figure }}</span></span>
      </li>
    </ul>
  </div>
</template>
