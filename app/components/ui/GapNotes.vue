<script setup lang="ts">
/**
 * Gap sentences that stand together, each lead word once (maintainer,
 * 25.12.2026; the rule and what it asks of the words:
 * `shared/utils/mergeGaps.ts`). Wherever a place can hold more than one
 * gap, it hands them here instead of drawing a `GapNote` each: finished
 * sentences with their lead word, or gaps in pieces where one carries a
 * link (`ListGap`). What does not apply (null, false) is left out, so a
 * caller lists its notes in their order and tests none of them.
 *
 * The lists' own notes come merged from `listNotesOf`, for the feed too.
 *
 * Only the elements: every attribute (a class) goes to each note, as on
 * `GapNote`.
 */
import type { LocationQueryRaw } from 'vue-router'
import type { DraftFilterValues } from '#shared/utils/draftList/filters'
import type { ListGap } from '#shared/utils/draftList/notes'
import { gapInPartsOf, mergeGaps } from '#shared/utils/mergeGaps'

defineOptions({ inheritAttrs: false })
const props = defineProps<{
  notes: readonly (string | Pick<ListGap, 'kind' | 'parts'> | false | null | undefined)[]
  /** The address of the same list with other filters, for a gap whose link sets them (`ListGapNote`). */
  queryOf?: (patch: Partial<DraftFilterValues>) => LocationQueryRaw
}>()

const merged = computed(() => mergeGaps(
  props.notes.flatMap((n): Pick<ListGap, 'kind' | 'parts'>[] => (n ? [typeof n === 'string' ? gapInPartsOf(n) : n] : [])),
  (kind, parts) => ({ kind, parts }),
))
</script>

<template>
  <ListGapNote v-for="(g, i) in merged" :key="g.kind ?? `ohne-${i}`" :gap="g" :query-of="queryOf" v-bind="$attrs" />
</template>
