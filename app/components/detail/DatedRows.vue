<script setup lang="ts" generic="T">
/**
 * Dated rows on the white sheet a list stands on (`ListBox`): one row per
 * entry, its date in a column of its own and its text beside it; on a narrow
 * sheet the date stands over the text. Taken out of `DatedRecord`
 * (08.12.2026), which folds it at a chapter's end, so the articles of the
 * Parlamentskorrespondenz stand in the same frame open (maintainer: „behind
 * a frame like the Länder steps").
 */
const props = defineProps<{
  rows: readonly T[]
  /** The row's day, ISO; null where the record dates none. */
  isoOf: (row: T) => string | null
  /** The day as the column shows it: „04.10.2017". */
  dateOf: (row: T) => string
  keyOf: (row: T, index: number) => string | number
}>()

defineSlots<{ row(props: { row: T }): unknown }>()

const entries = computed(() => props.rows.map((row, i) => ({ row, iso: props.isoOf(row), date: props.dateOf(row), key: props.keyOf(row, i) })))
</script>

<template>
  <ListBox class="@container/list">
    <ol class="divide-y divide-hairline text-sm">
      <li
        v-for="e in entries"
        :key="e.key"
        class="grid grid-cols-1 items-baseline gap-x-3 gap-y-0.5 px-4 py-2.5 row-cols:grid-cols-[6rem_minmax(0,1fr)]"
      >
        <time v-if="e.iso" :datetime="e.iso" class="tabular-nums text-ink-muted">{{ e.date }}</time>
        <span v-else class="text-ink-muted">{{ e.date }}</span>
        <span class="min-w-0 text-ink"><slot name="row" :row="e.row" /></span>
      </li>
    </ol>
  </ListBox>
</template>
