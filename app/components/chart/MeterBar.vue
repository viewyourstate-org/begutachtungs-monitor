<script setup lang="ts">
import { STACK_TONE } from '~/utils/chart'
/**
 * One part of a whole as a bar: a track in hairline, the part in ink. The
 * one bar of the site's meters, for rows a reader compares with each other
 * (the ministries' median Frist on `/zahlen`); where the rows are parts of
 * one whole, `StackChart` draws them (`docs/decisions/ui.md`).
 *
 * ONE SERIES, IN INK, as `StatistikChart`: blue is for what a reader can
 * do, yellow is the highlighter, and a state is never a colour. A blind
 * spot is a short bar, not a red one. The bar is hidden from screen
 * readers; the figure beside it is text, and the caller prints it. No
 * hover: every value is printed.
 *
 * A part of 0 has no bar at all — the half-percent sliver that keeps a
 * small part visible would read as „a few" where the measurement says
 * none. Where there is no whole, the caller draws no bar and no track.
 *
 * `tone: 'mid'`: the light grey of the stacked bars' tones (`STACK_TONE`),
 * for a bar split at a yardstick as `/zahlen`'s Frist columns are
 * (`regelfallTone`; a draft's Frist under six weeks, `DraftFristChart`,
 * 29.11.2026). Absent or `ink`, the bar renders as on `/zahlen`, to the
 * byte.
 */
const props = defineProps<{
  part: number
  whole: number
  tone?: 'ink' | 'mid'
}>()

const width = computed(() => (props.part > 0 ? `${Math.max(0.5, (100 * props.part) / props.whole)}%` : '0'))
</script>

<template>
  <div class="h-2 rounded-full bg-hairline" aria-hidden="true">
    <div :class="tone === 'mid' ? `h-2 rounded-full ${STACK_TONE.mid}` : 'h-2 rounded-full bg-ink'" :style="{ width }" />
  </div>
</template>
