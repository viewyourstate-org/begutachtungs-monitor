<script setup lang="ts">
/**
 * One part of a whole as a row: a name, its figure, and a bar against the
 * whole — the §§ that end at a step of the way, or the share of injected
 * faults a check caught (19.11.2026). A meter and not a stacked bar or a
 * donut: the reader compares the rows with each other and reads their
 * figures, and bars on one baseline do that better than segments laid end
 * to end. Where the rows are parts of one whole that the question asks
 * about, `MeterStack` draws them (`docs/decisions/ui.md`).
 *
 * The bar is `MeterBar`, where its rules stand (ink only, hidden from
 * screen readers, no bar at 0); the figure beside the name is text.
 */
defineProps<{
  label: string
  /** The figure as printed: „1.085 · 23,0 %", „99,8 %". */
  figure: string
  /**
   * Quiet text before the figure, in muted ink and normal weight: the
   * counts a percentage is taken from („43 von 165" before „26 %",
   * `/zahlen`, 29.11.2026). The figure stays last on the line, so the
   * figures of the rows line up on the right edge. Printed text, never a
   * hover. Without it the row is as before.
   */
  hint?: string
  part: number
  whole: number
  /** A quiet line under the bar: what the figure is of. */
  note?: string
}>()
</script>

<template>
  <div>
    <div class="flex items-baseline justify-between gap-4 text-sm">
      <span class="text-ink">{{ label }}</span>
      <!-- The middle dot separates two figures, here as everywhere
           (docs/decisions/ui.md); it belongs to the quiet part. -->
      <span v-if="hint" class="shrink-0 tabular-nums"><span class="text-ink-muted">{{ hint }} ·</span> <span class="font-medium text-ink">{{ figure }}</span></span>
      <span v-else class="shrink-0 font-medium tabular-nums text-ink">{{ figure }}</span>
    </div>
    <MeterBar class="mt-1" :part="part" :whole="whole" />
    <p v-if="note" class="mt-1 text-xs text-ink-secondary">{{ note }}</p>
  </div>
</template>
