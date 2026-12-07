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
 * `column` for the key of one dashed column of a column chart, set beside
 * it (`/zahlen#wege`, maintainer, 07.12.2026: at `md` the swatch showed one
 * gap a side, the column about four, and did not read as the same mark). A
 * dashed border's gaps come at a fixed length, so only a longer piece shows
 * as many: 40 px, the gaps of a column about as wide on a phone.
 */
import { STACK_TONE, type StackTone } from '~/utils/chart'

withDefaults(defineProps<{
  tone: StackTone
  size?: 'md' | 'sm' | 'column'
}>(), { size: 'md' })

const SIZE = { sm: 'h-2 w-4', md: 'h-3 w-6', column: 'h-4 w-10' } as const
</script>

<template>
  <span
    class="mt-1 shrink-0 self-start rounded-[2px]"
    :class="[STACK_TONE[tone], SIZE[size]]"
    aria-hidden="true"
  />
</template>
