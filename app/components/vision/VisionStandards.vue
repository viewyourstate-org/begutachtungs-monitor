<script setup lang="ts">
/** The standards of a change on `/vision/aenderungen`, with commas; a name never breaks („Akoma Ntoso"). Inline, so the caller's line decides the type. */
import type { VisionStandardName } from '~/utils/visionAenderungen'

defineProps<{ namen: readonly VisionStandardName[] }>()
</script>

<template>
  <span><template v-for="(n, i) in namen" :key="n"><span class="whitespace-nowrap">{{ n }}{{ i < namen.length - 1 ? ',' : '' }}</span>{{ ' ' }}</template></span>
</template>
