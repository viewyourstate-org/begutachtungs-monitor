<script setup lang="ts">
/**
 * One gap sentence in pieces, where a word is stressed or a piece is a
 * link (`ListGap`): `GapNotes` draws each of a place's gaps through it,
 * the lists' (`listNotesOf`, the words the filtered feed prints) and the
 * other pages' alike. With a lead word through `GapNote`;
 * without one a plain line. A word the sentence stresses is medium, in the
 * text's own ink inside a gap sentence (`docs/decisions/ui.md`), in the
 * darker ink in a line without a lead word. A link to the same list under
 * other filters takes its address from `queryOf`; a button sets them in
 * place (`patch`).
 *
 * The Länder's request failed as a whole stays `LaenderFailedNote`, which
 * keeps its own wording while the Länder are asked again.
 */
import type { LocationQueryRaw, RouteLocationRaw } from 'vue-router'
import type { DraftFilterValues } from '#shared/utils/draftList/filters'
import type { ListGap, ListGapPatch } from '#shared/utils/draftList/notes'
// Used only in the template, through `<component :is>`: imported by hand (`tests/templateImports.test.ts`).
import GapNote from '~/components/ui/GapNote.vue'

const props = defineProps<{
  gap: Pick<ListGap, 'kind' | 'parts'>
  /** The address of the same list with `patch` applied (`urlQueryWith`); only a list's own page has one. */
  queryOf?: (patch: Partial<DraftFilterValues>) => LocationQueryRaw
}>()
const emit = defineEmits<{ patch: [ListGapPatch] }>()

type Piece =
  | { as: 'text'; text: string }
  | { as: 'strong'; text: string }
  | { as: 'external'; text: string; href: string }
  | { as: 'page'; text: string; to: RouteLocationRaw; medium: boolean }
  | { as: 'button'; text: string; patch: ListGapPatch }

/* Each part by what it is, so the template stays flat. */
const pieces = computed<Piece[]>(() => props.gap.parts.map((p): Piece => {
  const l = p.link
  if (!l) return p.strong ? { as: 'strong', text: p.text } : { as: 'text', text: p.text }
  if ('href' in l) return l.external ? { as: 'external', text: p.text, href: l.href } : { as: 'page', text: p.text, to: l.href, medium: !l.regular }
  if ('query' in l) return l.button ? { as: 'button', text: p.text, patch: l.query } : { as: 'page', text: p.text, to: { query: props.queryOf?.(l.query) }, medium: true }
  return { as: 'text', text: p.text }
}))
const strongClass = computed(() => (props.gap.kind ? 'font-medium' : 'font-medium text-ink'))
</script>

<template>
  <!-- With a lead word through `GapNote`, without one a plain line: one loop for both. -->
  <component :is="gap.kind ? GapNote : 'p'" v-bind="gap.kind ? { kind: gap.kind } : {}">
    <template v-for="(p, i) in pieces" :key="i">
      <span v-if="p.as === 'strong'" :class="strongClass">{{ p.text }}</span>
      <ExternalLink v-else-if="p.as === 'external'" :href="p.href" class="link-inline font-medium">{{ p.text }}</ExternalLink>
      <NuxtLink v-else-if="p.as === 'page'" :to="p.to" class="link-inline" :class="p.medium && 'font-medium'">{{ p.text }}</NuxtLink>
      <button v-else-if="p.as === 'button'" type="button" class="tap-target link-inline font-medium" @click="emit('patch', p.patch)">{{ p.text }}</button>
      <template v-else>{{ p.text }}</template>
    </template>
  </component>
</template>
