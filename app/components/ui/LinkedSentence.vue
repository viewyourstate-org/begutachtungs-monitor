<!--
  A sentence with internal links in it, the links read as a German
  enumeration („A, B und C"; `LinkedSentence`, `listSeparatorDe`): the
  drafts a motion carries, on its frame row and in a draft's „Methode"
  (05.12.2026). Inline, so the caller's paragraph decides the type.
-->
<template>
  <span>{{ sentence.before }}<template v-for="(link, i) in sentence.links" :key="link.href">{{ listSeparatorDe(i, sentence.links.length) }}<NuxtLink :to="link.href" class="link-inline">{{ link.label }}</NuxtLink></template>{{ sentence.after }}</span>
</template>

<script setup lang="ts">
import type { LinkedSentence } from '~/utils/entwurfFrame'
import { listSeparatorDe } from '~/utils/geltendeFassung'

defineProps<{ sentence: LinkedSentence }>()
</script>
