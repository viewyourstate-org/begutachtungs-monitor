<script setup lang="ts">
/**
 * The classes of a chart as rows: a swatch, the label, the count in muted
 * ink and the share last, so the shares line up on the right edge and
 * scan; the counts stay printed (29.11.2026, out of `MeterStack`). Under a
 * stacked bar (`StackChart`) and under a column chart whose columns carry
 * the same tones (`HistogramChart`).
 *
 * Every figure is text, never a hover; the swatch is hidden from screen
 * readers, so each row says its class in words. A class of 0 keeps its row
 * („0 · 0 %"), because a zero can be the finding. A class's definition
 * opens under its row (`TermNote`, the label the tag); a quiet note under
 * the label says what the class means.
 *
 * A row with `to` links its label to the list that holds the class
 * (17.12.2026), an inline link in the label's place: the label is the
 * content, the figures stay text. A row has a `term` or a `to`, never
 * both (`StackRow`).
 *
 * A row without a tone is a part of the class above it (`StackRow`): no
 * swatch, indented by the swatch's width, the label in the secondary ink.
 * A row `apart` is the gap of the sources, set off by a hairline.
 */
import type { StackRow } from '~/utils/chart'

defineProps<{
  rows: readonly StackRow[]
}>()
</script>

<template>
  <ul role="list" class="space-y-2 text-sm">
    <!-- Three columns that never wrap into each other: swatch, label,
         figures. A long label wraps inside its own column (a phone,
         „erwähnt die Begutachtung, ohne zu sagen, …"); a wrapping row put
         swatch, label and figures on three lines. The label's column is the
         flex-wrap row `TermNote` needs, so a definition opens under the
         label, as wide as it. -->
    <li
      v-for="r in rows"
      :key="r.key"
      class="flex items-baseline gap-x-2"
      :class="[r.apart ? 'mt-4! border-t border-hairline pt-3' : '', r.tone ? '' : 'pl-8']"
    >
      <StackSwatch v-if="r.tone" :tone="r.tone" />
      <div class="flex min-w-0 flex-1 flex-wrap items-baseline">
        <TermNote v-if="r.term" :term="r.term" class="text-ink">{{ r.label }}</TermNote>
        <NuxtLink v-else-if="r.to" :to="r.to" class="link-inline">{{ r.label }}</NuxtLink>
        <span v-else :class="r.tone ? 'text-ink' : 'text-ink-secondary'">{{ r.label }}</span>
        <p v-if="r.note" class="basis-full text-xs text-ink-secondary">{{ r.note }}</p>
      </div>
      <!-- On one line: Vue drops the space between two elements across a line break. -->
      <span class="shrink-0 tabular-nums"><span v-if="r.count" class="text-ink-muted">{{ r.count }} ·</span> <span :class="r.tone ? 'font-medium text-ink' : 'text-ink-secondary'">{{ r.figure }}</span></span>
    </li>
  </ul>
</template>
