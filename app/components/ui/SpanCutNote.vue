<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import { spanCutParts } from '#shared/utils/draftList/notes'
import type { CustomSpan } from '#shared/utils/periodCalendar'

/**
 * A span of the reader's own over a Periodenwechsel (18.11.2026,
 * `customSpanOf`): the list shows its part in the later period, and the
 * part before is named here and one press away (`to`, the same list with
 * that part as its span) — never dropped in silence. Shared by every list
 * with a „Zeitraum" (`SpanSelect`); the words are `spanCutParts`, which the
 * lists of drafts say through their gaps (`listNotesOf`).
 */
const props = defineProps<{
  span: CustomSpan & { cut: NonNullable<CustomSpan['cut']> }
  to: RouteLocationRaw
}>()
const parts = computed(() => spanCutParts(props.span, { href: '' }))
</script>

<template>
  <GapNote kind="outOfScope">
    <template v-for="(part, i) in parts" :key="i">
      <NuxtLink v-if="part.link" :to="to" class="link-inline font-medium">{{ part.text }}</NuxtLink>
      <template v-else>{{ part.text }}</template>
    </template>
  </GapNote>
</template>
