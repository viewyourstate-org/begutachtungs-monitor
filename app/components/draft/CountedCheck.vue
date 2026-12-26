<script setup lang="ts">
/**
 * A check counted elsewhere for a whole period (`/zahlen`), as it stands on
 * a single item's page (29.11.2026, maintainer). One rule for every such
 * check: the question, the fact for this item (the default slot: the fact,
 * a line of who read it where that applies, a fold of passages where there
 * are any), then a CLOSED „Maßstab" fold in the same place every time,
 * holding the yardstick and the way to the section that counts it
 * (`YardstickFrame` `compact`). Question and fact are in `/zahlen`'s own
 * words, from the same constants (`CHECK_DE`). Recognised by the question
 * and the fold alone: no badge, no icon, no hue.
 *
 * Generic: question, fact, yardstick and link come in; nothing here knows
 * which check it is. `question` is optional because a `FactList` row
 * already names it (its `title`); a caller outside one passes it here.
 */
import type { Yardstick } from '~/components/data/YardstickFrame.vue'

defineProps<{
  yardstick: Yardstick
  /** The section that counts the check („/zahlen#vorlage"). */
  to: string
  /** The link's words („Alle Vorlagen: Kam sie vor dem Ende der Begutachtungsfrist?"); the arrow is added. */
  linkText: string
  /** The question, where no row title names it. */
  question?: string
}>()
</script>

<template>
  <div>
    <p v-if="question" class="font-medium text-ink">{{ question }}</p>
    <div :class="question ? 'mt-0.5' : ''">
      <slot />
    </div>
    <YardstickFrame :yardstick="yardstick" compact :link="{ to, text: linkText }" class="mt-1" />
  </div>
</template>
