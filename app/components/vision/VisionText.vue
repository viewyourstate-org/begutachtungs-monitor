<script setup lang="ts">
/** A text of the changes on `/vision`, its „Nr. 10" a link to that change (`visionTeile`). Inline, so the caller's paragraph decides the type. */
import { visionAenderungTo, visionTeile } from '~/utils/visionAenderungen'

const props = defineProps<{ text: string }>()
const teile = computed(() => visionTeile(props.text))
</script>

<template>
  <span><template v-for="(t, i) in teile" :key="i"><NuxtLink v-if="t.nr" :to="visionAenderungTo(t.nr)" replace class="link-inline">{{ t.text }}</NuxtLink><template v-else>{{ t.text }}</template></template></span>
</template>
