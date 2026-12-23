<script setup lang="ts">
/**
 * A station's dot on the law's way, in the head of a column: over the marks
 * of the two tables (`VisionMatrix`) and over the bars of the changes
 * (`VisionStrecken`). The heads' dots join to one line, so a table reads as
 * the way it follows, in the marks of `/wege` (`WEG_MARK_CLASS`).
 *
 * `weiter`: the line goes on to the next column, which is as wide as this
 * one, so it is one column long from the middle; dashed from a station only
 * some laws pass (`manchmal`), whose dot is grey. `leer`: the space alone,
 * for a column that is no station, so its name stays level with the others.
 * Drawn for the eye: the columns' names say it to a screen reader.
 */
import { WEG_MARK_CLASS } from '~/utils/wegeMarks'

defineProps<{ weiter?: boolean; manchmal?: boolean; leer?: boolean }>()
</script>

<template>
  <!-- As wide as its column: the caller's cell has no padding of its own beside it. -->
  <span class="relative mb-1.5 block h-2.5" aria-hidden="true">
    <template v-if="!leer">
      <span v-if="weiter" class="absolute top-1 left-1/2 w-full border-t-2 border-ink" :class="manchmal && 'border-dashed'" />
      <span class="absolute inset-0 flex justify-center"><span class="ring-3 ring-surface" :class="WEG_MARK_CLASS[manchmal ? 'teils' : 'durch']" /></span>
    </template>
  </span>
</template>
