<script setup lang="ts">
/**
 * The piece of a chart a legend item stands for (29.11.2026, out of
 * `MeterStack` and the head of the ministries' table on `/zahlen`, which
 * drew it twice in two sizes).
 *
 * A short piece of the bar, not a square: at 12 px a dashed or dotted
 * outline reads as a solid one. `sm` for a legend in a table's head, in
 * small type. It stands on the first line of its label, wherever that
 * wraps (`self-start`, `mt-1`): the caller sets it first in a flex row.
 *
 * `cell` (03.12.2026, the matrix of `/datenlage`): a mark alone in a
 * table cell, centred in it, with no label beside it. As `md`, but in a
 * container under 20rem 20 px wide instead of 24, so ten columns on a
 * 320 px phone keep about 8 px between two marks: at 24 px two dashed or
 * striped neighbours ran into one. Not `sm`: at 16 × 8 a dashed and a
 * dotted outline are hard to tell apart. The caller provides the
 * `@container`.
 */
import { STACK_TONE, type StackTone } from '~/utils/chart'

withDefaults(defineProps<{
  tone: StackTone
  size?: 'md' | 'sm' | 'cell'
}>(), { size: 'md' })

const SIZE = {
  md: 'mt-1 self-start h-3 w-6',
  sm: 'mt-1 self-start h-2 w-4',
  cell: 'inline-block self-center align-middle h-3 w-6 @max-[20rem]:w-5',
} as const
</script>

<template>
  <span
    class="shrink-0 rounded-[2px]"
    :class="[STACK_TONE[tone], SIZE[size]]"
    aria-hidden="true"
  />
</template>
