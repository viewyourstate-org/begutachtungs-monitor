<script setup lang="ts">
/** When an entry arrived, and the page and claim the site knows as its own. */
import { computed } from 'vue'
import { dayAndMonth, T } from '../text'
import type { ReadingEntry } from '../../../types'

const props = defineProps<{ entry: ReadingEntry }>()
const facts = computed(() => [
  dayAndMonth(props.entry.at),
  ...(props.entry.page ? [`${T.page}: ${props.entry.page}`] : []),
  ...(props.entry.claim ? [`${T.claim}: ${props.entry.claim}`] : []),
])
</script>

<template>
  <!-- The dot is bound to the fact after it, so no line ends on one. -->
  <p class="text-sm break-words text-ink-secondary">
    <span v-for="(fact, i) in facts" :key="i">{{ i ? ' ·\u00A0' : '' }}{{ fact }}</span>
  </p>
</template>
