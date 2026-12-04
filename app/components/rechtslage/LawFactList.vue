<!--
  What a text says, with the text under it: the rows of `/rechtslage` that
  hold for the Bund and for all Länder alike (29.11.2026). A quotation
  stands in quotation marks, our own sentence without. Each row names its
  source, so a reader can check the sentence where it comes from.
  `flush` drops the lines above and below, where the list stands in a box
  that draws its own (the strip at the foot of „Begutachtung", 04.12.2026).
-->
<script setup lang="ts">
import type { LawFact } from '#shared/utils/rechtslage'

defineProps<{ facts: readonly LawFact[]; flush?: boolean }>()
</script>

<template>
  <dl :class="['divide-y divide-hairline text-sm', !flush && 'border-y border-hairline']">
    <div v-for="fact in facts" :key="fact.label" class="py-2 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-x-4">
      <dt class="text-ink-secondary">{{ fact.label }}</dt>
      <dd class="mt-0.5 sm:mt-0">
        <span class="block text-ink"><template v-if="fact.quoted">„{{ fact.text }}“</template><template v-else>{{ fact.text }}</template></span>
        <span class="block text-ink-secondary">
          <template v-for="(source, i) in fact.sources" :key="source.href"><template v-if="i">, </template><ExternalLink :href="source.href" class="link-muted">{{ source.label }}</ExternalLink></template>
        </span>
      </dd>
    </div>
  </dl>
</template>
