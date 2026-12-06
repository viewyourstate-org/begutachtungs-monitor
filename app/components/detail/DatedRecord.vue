<script setup lang="ts" generic="T">
/**
 * A dated record, folded at a chapter's end (06.12.2026): „Alle Schritte im
 * Landtag" on a Land's draft and a Land's law, the steps of an EU procedure
 * and a Member State's notified measures (`EuStationSection`). One frame for
 * all of them: the fold, the sheet a list stands on (`ListBox`), one row per
 * entry with its date in a column of its own and its text beside it; on a
 * narrow sheet the date stands over the text.
 *
 * Until that day each page drew it: the Land's draft and the EU on the
 * sheet, the Land's law as a bare list of its own, so the same record of the
 * same Landtag looked different by the page it stood on.
 *
 * The text of a row is the page's (slot `row`): a Landtag's step links only
 * where its record links (`LandStepText`), an EU step has a detail line.
 */
defineProps<{
  heading: string
  rows: readonly T[]
  /** The row's day, ISO; null where the record dates none (then `dateOf` says what stands there). */
  isoOf: (row: T) => string | null
  /** The day as the column shows it: „04.10.2017", or the record's own word for an undated step. */
  dateOf: (row: T) => string
  keyOf: (row: T, index: number) => string | number
  /** What the record leaves out, one sentence under the sheet. */
  note?: string | null
}>()

defineSlots<{ row(props: { row: T }): unknown }>()
</script>

<template>
  <FoldSection :heading="heading">
    <div class="pb-2">
      <ListBox class="@container/list">
        <ol class="divide-y divide-hairline text-sm">
          <li
            v-for="(row, i) in rows"
            :key="keyOf(row, i)"
            class="grid grid-cols-1 items-baseline gap-x-3 gap-y-0.5 px-4 py-2.5 row-cols:grid-cols-[6rem_minmax(0,1fr)]"
          >
            <time v-if="isoOf(row)" :datetime="isoOf(row)!" class="tabular-nums text-ink-muted">{{ dateOf(row) }}</time>
            <span v-else class="text-ink-muted">{{ dateOf(row) }}</span>
            <span class="min-w-0 text-ink"><slot name="row" :row="row" /></span>
          </li>
        </ol>
      </ListBox>
      <p v-if="note" class="mt-3 text-sm text-ink-secondary">
        {{ note }}
      </p>
    </div>
  </FoldSection>
</template>
