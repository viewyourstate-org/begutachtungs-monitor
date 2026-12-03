<script setup lang="ts">
/** A text with the words a warning points at under the highlighter. Plain text only: no markup of a stranger's text is ever rendered. */
import { computed } from 'vue'
import { splitMarks } from '../marks'

const props = defineProps<{ text: string; marks?: readonly string[] }>()
const parts = computed(() => splitMarks(props.text, props.marks ?? []))
</script>

<template>
  <span><template v-for="(part, i) in parts" :key="i"><mark v-if="part.mark">{{ part.text }}</mark><template v-else>{{ part.text }}</template></template></span>
</template>
