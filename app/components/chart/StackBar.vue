<script setup lang="ts">
/**
 * The parts of one whole as one stacked bar (29.11.2026). The bar alone:
 * `StackChart` sets its legend under it, and a table's row draws it `thin`
 * beside its printed figures (the ministries' Vorlagen on `/zahlen`).
 *
 * A 2 px gap of the ground separates the segments, so each borders the
 * ground, never a neighbouring grey. A part of 0 has no segment; a part
 * above 0 keeps at least 4 px, so a single item never vanishes. Hidden from
 * screen readers: the caller prints the figures. The shades and why they
 * are what they are: `app/utils/chart.ts`.
 *
 * `thin`: the height of `MeterBar` (8 px), for a row of a table; the
 * default is the 16 px of a section's chart.
 */
import { STACK_TONE, type StackSegment } from '~/utils/chart'

const props = withDefaults(defineProps<{
  segments: readonly StackSegment[]
  thin?: boolean
}>(), { thin: false })

const shown = computed(() => props.segments.filter((s) => s.part > 0))
</script>

<template>
  <div class="flex gap-0.5" :class="thin ? 'h-2' : 'h-4'" aria-hidden="true">
    <div
      v-for="s in shown"
      :key="s.key"
      class="first:rounded-l-full last:rounded-r-full"
      :class="STACK_TONE[s.tone]"
      :style="{ flexGrow: s.part, flexBasis: 0, minWidth: '4px' }"
    />
  </div>
</template>
