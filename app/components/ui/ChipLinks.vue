<script setup lang="ts">
/**
 * A choice whose values are pages, drawn as chips (15.12.2026, out of
 * `LandChoiceLinks`): real links in a labelled `nav`, each with the number
 * of what it opens. Two choices draw it: „Land" on the Länder's page and
 * lists, „Themen" on `/bund` (`TopicChoiceLinks`). One component, so the
 * two cannot drift apart.
 *
 * Links, not buttons: each leads to a page or a list of its own, and its
 * address can be handed on. Chips, the grammar of the lists' other
 * choices (`ToggleChip`, `TopicChips`): an outline, and the current value
 * the ticked chip's ink ring on its tinted ground, without the box, as one
 * value is chosen and not several. Ink, not blue: selection is ink
 * (`docs/decisions/ui.md`, „Two hues, one meaning each"). Chips wrap by
 * nature; every one keeps the minimum target size, and none is wider
 * than its line.
 *
 * A number is shown, never spoken: the link's name carries it in words
 * for a screen reader („Salzburg, 5 Entwürfe in Begutachtung"). What the
 * numbers count and what is missing is the caller's, under the chips.
 */
import { formatNumberDe } from '#shared/utils/format'
import type { ChipLink } from '~/utils/chipLinks'

defineProps<{
  /** The choice's name for a screen reader: the axis its links are values of. */
  label: string
  links: readonly ChipLink[]
}>()
</script>

<template>
  <nav :aria-label="label">
    <ul class="flex flex-wrap gap-2">
      <li v-for="link in links" :key="link.key" class="max-w-full">
        <!-- `exact`: a link to a whole list is a prefix of its parts'
             addresses and must not count as the current page there. -->
        <UButton
          :to="link.to"
          exact
          color="neutral"
          :variant="link.current ? 'subtle' : 'outline'"
          :aria-current="link.current ? 'page' : undefined"
          class="min-h-target max-w-full text-left"
          :class="link.current && 'ring-ink'"
        >
          <span class="min-w-0">{{ link.name }}<template v-if="link.count !== null">&nbsp;<span class="tabular-nums" aria-hidden="true">{{ formatNumberDe(link.count) }}</span></template><span v-if="link.spoken" class="sr-only">, {{ link.spoken }}</span></span>
        </UButton>
      </li>
    </ul>
  </nav>
</template>
