<script setup lang="ts">
/**
 * A station on a way of `/vision` (`VisionWege`): its mark on the line, its
 * name and what happens there, in the marks of `/wege` (`WEG_MARK_CLASS`):
 * a round ink dot, the blue square where one can take part, outlined where
 * that holds in some places only (the parliament: the Bund's, not every
 * Landtag), with its words beside it, a grey dot for a station only some
 * laws pass, whose line is dashed for the same reason.
 *
 * The line starts in the mark's middle; the item fills its row, so the line
 * reaches the next mark however long the text beside it is.
 */
import type { VisionWegStation } from '~/utils/visionTexte'
import { WEG_MARK_CLASS } from '~/utils/wegeMarks'

const props = defineProps<{
  station: VisionWegStation
  /** The line goes on from here: to the next mark, or to the item's end, where the page draws on. */
  weiter?: 'station' | 'ende'
}>()
const mark = computed(() => {
  const { mitreden, wo, manchmal } = props.station
  if (mitreden) return WEG_MARK_CLASS[wo ? 'stellungnahme-teils' : 'stellungnahme']
  return WEG_MARK_CLASS[manchmal ? 'teils' : 'durch']
})
</script>

<template>
  <li class="relative flex gap-3" :class="weiter && 'pb-5'">
    <span
      v-if="weiter"
      class="absolute top-3 left-1.5 border-l-2 border-ink"
      :class="[weiter === 'station' ? '-bottom-3' : 'bottom-0', station.manchmal && 'border-dashed']"
      aria-hidden="true"
    />
    <!-- On the sheet's own ground, so the line keeps clear of the mark. -->
    <span class="relative flex h-6 w-3.5 shrink-0 items-center justify-center" aria-hidden="true"><span class="ring-3 ring-surface" :class="mark" /></span>
    <div class="min-w-0">
      <!-- Hyphenated where it does not fit, as a heading is: on a phone „Regierungsvorlage" is wider than its half of the two ways. -->
      <p class="font-medium text-ink hyphens-auto [hyphenate-limit-chars:10_4_4]">{{ station.name }}</p>
      <p class="text-sm leading-relaxed text-ink-secondary">{{ station.text }}</p>
      <p v-if="station.mitreden" class="mt-1 text-sm leading-relaxed text-ink-secondary">
        <span class="font-medium text-ink">{{ station.mitreden }}</span><template v-if="station.wo">: {{ station.wo }}</template>
      </p>
    </div>
  </li>
</template>
