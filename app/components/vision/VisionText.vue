<script setup lang="ts">
/**
 * A text of the vision with links in it (`VisionLinkText`): a page of the
 * site opens in place, an address outside in a window of its own. No element
 * around it, so it stands in whatever paragraph uses it.
 */
import type { VisionLinkText } from '~/utils/visionTexte'

defineProps<{ text: VisionLinkText }>()
</script>

<template>
  <template v-for="(stueck, i) in text" :key="i"><template v-if="typeof stueck === 'string'">{{ stueck }}</template><NuxtLink v-else-if="stueck.href.startsWith('/')" :to="stueck.href" class="link-inline">{{ stueck.label }}</NuxtLink><ExternalLink v-else :href="stueck.href" class="link-inline">{{ stueck.label }}</ExternalLink></template>
</template>
