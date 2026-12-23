<script setup lang="ts">
/**
 * One way of `/vision`'s picture of the two: its stations as a list along a
 * line, in the marks of `/wege` (`WEG_MARK_CLASS`): a round ink dot for a
 * station, the blue square where one can take part, with its words beside
 * it; a grey dot for a station only some laws pass.
 */
import type { VisionWegStation } from '~/utils/visionTexte'
import { WEG_MARK_CLASS } from '~/utils/wegeMarks'

defineProps<{ stationen: readonly VisionWegStation[]; label: string }>()

const markOf = (s: VisionWegStation) => WEG_MARK_CLASS[s.mitreden ? 'stellungnahme' : s.manchmal ? 'teils' : 'durch']
</script>

<template>
  <ol role="list" :aria-label="label" class="relative">
    <li v-for="(s, i) in stationen" :key="s.name" class="relative flex gap-3 pb-5 last:pb-0">
      <!-- The line runs from mark to mark, never past the last. -->
      <span v-if="i < stationen.length - 1" class="absolute top-3 -bottom-3 left-[0.4375rem] w-px bg-hairline-on-frame" aria-hidden="true" />
      <span class="relative flex h-6 w-3.5 shrink-0 items-center justify-center" aria-hidden="true"><span :class="markOf(s)" /></span>
      <div class="min-w-0">
        <p class="font-medium text-ink">{{ s.name }}</p>
        <p class="text-sm leading-relaxed text-ink-secondary">{{ s.text }}</p>
        <p v-if="s.mitreden" class="mt-1 text-sm leading-relaxed text-ink-secondary">
          <span class="font-medium text-ink">{{ s.mitreden }}</span><template v-if="s.wo">: {{ s.wo }}</template>
        </p>
      </div>
    </li>
  </ol>
</template>
