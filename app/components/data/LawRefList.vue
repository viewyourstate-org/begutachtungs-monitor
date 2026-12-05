<script setup lang="ts" generic="T extends LawRefView">
/**
 * The laws of a figure, one row each (06.12.2026, out of the two folds of
 * `/zahlen` „Die 62 Gesetze im Einzelnen"): the Kundmachung as the term, then
 * the title and, under it, the carrying item linked to its page with the
 * facts the figure counted after it („· eingelangt …", „· ohne
 * Begutachtung"), which the caller sets in the slot `facts`. In the order the
 * caller gives, never sorted here.
 */
import type { LawRefView } from '#shared/utils/bedingungenGesetze'

defineProps<{ laws: readonly T[] }>()
defineSlots<{ facts(props: { law: T }): unknown }>()
</script>

<template>
  <dl class="divide-y divide-hairline border-y border-hairline text-sm">
    <div v-for="l in laws" :key="l.nummer" class="py-2 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-x-4">
      <dt class="text-ink">{{ l.nummer }}</dt>
      <dd class="mt-0.5 sm:mt-0">
        <span class="block text-ink">{{ l.title }}</span>
        <!-- On one line: Vue drops the space between two elements across a line break. -->
        <span class="block text-ink-secondary"><NuxtLink :to="l.path" class="link-inline">{{ l.citation }}</NuxtLink> ·&nbsp;<slot name="facts" :law="l" /></span>
      </dd>
    </div>
  </dl>
</template>
