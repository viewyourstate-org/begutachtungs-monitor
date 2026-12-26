<script setup lang="ts">
/**
 * The one line naming the chosen Länder a list does not hold in full, each
 * linked to its own list, which says what is missing (`landCoverageNote`), and nothing while
 * every chosen Land is complete („A list's notes state, they do not
 * explain", docs/decisions/ui.md). Judged per list (`landsIncompleteFor`): a
 * Land can be whole in one list and not in the next, so each box on
 * `/laender` has its own, and the choice „Land" the one about its counts.
 */
import type { LandCode } from '#shared/types'
import { type HomeListScope, landCoverageNote } from '~/utils/draftFilters'

const props = defineProps<{
  lands: readonly LandCode[]
  where: HomeListScope
  /**
   * Other opening words than the note's own „Nicht vollständig in dieser
   * Liste: " (10.12.2026): under the choice „Land" the note is about the
   * numbers in the chips, and a list stands right below it.
   */
  lead?: string
  /** `span` where the note runs on in a paragraph of its own page (under the choice „Land"); `p` on its own line. */
  as?: 'p' | 'span'
}>()

const parts = computed(() => {
  const built = landCoverageNote(props.lands, props.where)
  return built && props.lead ? [{ ...built[0]!, text: props.lead }, ...built.slice(1)] : built
})
</script>

<template>
  <component :is="as ?? 'p'" v-if="parts" class="text-sm text-ink-muted">
    <template v-for="(part, i) in parts" :key="i">
      <NuxtLink v-if="part.href" :to="part.href" class="link-inline">{{ part.text }}</NuxtLink>
      <template v-else>{{ part.text }}</template>
    </template>
  </component>
</template>
