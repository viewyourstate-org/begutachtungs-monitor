<script lang="ts">
export interface StatTile {
  key: string
  value: string
  label: string
  /** After the value in body type: „von 1.000". */
  unit?: string
  /** A quiet line under the label: what the figure is of. */
  note?: string
}
</script>

<script setup lang="ts">
/**
 * Figures that stand alone, as tiles (29.11.2026, out of `/genauigkeit`,
 * where four kinds of tile had grown: the four shares „Auf einen Blick",
 * a kind's few figures, the whole § against the law, and the pair „von
 * 1.000"). Where figures are parts of one whole they are a `StackChart`;
 * a tile is for a figure with no whole beside it.
 *
 * Facts to consult, so the grey frame (`docs/decisions/ui.md`, „A box says
 * what one does with it"). The value in the serif at heading size, which
 * carries a figure on this site; `unit` after it in body type („von
 * 1.000"). The value stands on top for the eye, the label comes first for a
 * screen reader („Regelverstöße in 519 Vergleichen: 0"): `order-first`,
 * not a reversed column, so a note can follow the label. A note is a quiet
 * line under the label, what the figure is of.
 *
 * One column on a phone, two from `sm`; a single tile keeps the full width,
 * so no second one seems to be missing.
 */
defineProps<{
  tiles: readonly StatTile[]
}>()
</script>

<template>
  <div>
    <!-- In a div: a <dl> right under a section takes the prose's term style (`prose-flow`). -->
    <dl class="grid gap-3" :class="{ 'sm:grid-cols-2': tiles.length > 1 }">
      <div v-for="t in tiles" :key="t.key" class="flex flex-col rounded-xl border border-hairline bg-frame px-4 py-4">
        <dt class="mt-2 text-sm leading-snug text-ink">{{ t.label }}</dt>
        <dd class="order-first text-ink">
          <span class="font-heading text-4xl leading-none">{{ t.value }}</span><template v-if="t.unit">{{ ' ' }}<span class="text-sm">{{ t.unit }}</span></template>
        </dd>
        <dd v-if="t.note" class="mt-1 text-xs text-ink-secondary">{{ t.note }}</dd>
      </div>
    </dl>
  </div>
</template>
