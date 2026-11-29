<script setup lang="ts">
/**
 * The parts of one whole as one stacked bar and its legend under it
 * (29.11.2026, maintainer, `/zahlen`: the laws by way, the Vorlagen by
 * what they say they took up; `/genauigkeit`: what a § can be on a draft's
 * page, how many are written out whole). Until then five meters on their
 * own tracks on `/zahlen`, which made the reader add them up and left small
 * classes as slivers at a track's edge, and squares of 100 on
 * `/genauigkeit`, a second picture for the same kind of figure.
 *
 * A STACK, NOT METERS, ONLY WHERE THE ROWS ARE ONE WHOLE: every item in
 * exactly one class, and the question asks about the whole. Where rows are
 * compared with each other, each gets its own `MeterBar`.
 *
 * The bar draws the rows that carry a tone; a row without one is a part of
 * the class above it and stands only in the legend (`StackRow`).
 */
import type { StackRow } from '~/utils/chart'

const props = defineProps<{
  rows: readonly StackRow[]
}>()

const segments = computed(() => props.rows.flatMap((r) => (r.tone ? [{ key: r.key, part: r.part, tone: r.tone }] : [])))
</script>

<template>
  <div>
    <StackBar :segments="segments" />
    <StackLegend class="mt-4" :rows="rows" />
  </div>
</template>
