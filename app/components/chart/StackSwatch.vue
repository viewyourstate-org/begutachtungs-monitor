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
 * No size of its own for a column chart's key (`/zahlen#wege`, 07.12.2026):
 * a 40 px piece matched the dashed column's gaps while the key stood apart
 * from its row; once the key stood in the row beside the column, the
 * legends' size read as the same mark (maintainer).
 */
import { STACK_TONE, type StackTone } from '~/utils/chart'

withDefaults(defineProps<{
  tone: StackTone
  size?: 'md' | 'sm'
}>(), { size: 'md' })

const SIZE = { sm: 'h-2 w-4', md: 'h-3 w-6' } as const
</script>

<template>
  <span
    class="mt-1 shrink-0 self-start rounded-[2px]"
    :class="[STACK_TONE[tone], SIZE[size]]"
    aria-hidden="true"
  />
</template>
