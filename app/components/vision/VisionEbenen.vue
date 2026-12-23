<script setup lang="ts">
/**
 * „Zehn Stellen machen in Österreich Gesetze": the levels as sheets, one
 * under the other in the order a rule passes them, the Bund and the Länder
 * side by side at every width because neither stands above the other. Two
 * arrows lead into the pair and two out of it, one each, for the same
 * reason; beside them stands the sentence that says how one level's law
 * reaches the next. The arrows are that sentence's picture and stay silent
 * for a screen reader. On a phone one arrow stands for both, so the sentence
 * keeps its width.
 */
import { LAND_CODES, LAND_NAME } from '#shared/utils/laender'
import { VISION_EBENEN_DE as DE } from '~/utils/visionTexte'

const SHEET = 'rounded-xl border border-hairline bg-surface px-4 py-4 sm:px-5'
const PAIR = 'grid gap-x-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]'
</script>

<template>
  <div class="mt-6">
    <div :class="SHEET">
      <h3 class="card-heading">{{ DE.eu.name }}</h3>
      <p class="mt-0.5 text-ink">{{ DE.eu.was }}</p>
      <p class="text-sm leading-relaxed text-ink-secondary">{{ DE.eu.wer }}</p>
    </div>
    <div :class="PAIR">
      <VisionPfeil class="hidden sm:block" />
      <div class="flex gap-4">
        <VisionPfeil />
        <p class="py-3 text-sm leading-relaxed text-ink-secondary">{{ DE.euZuBund }}</p>
      </div>
    </div>
    <div class="grid-cols-2" :class="PAIR">
      <div :class="SHEET">
        <h3 class="card-heading">{{ DE.bund.name }}</h3>
        <p class="mt-0.5 text-ink">{{ DE.bund.was }}</p>
        <p class="text-sm leading-relaxed text-ink-secondary">{{ DE.bund.wer }}</p>
      </div>
      <div :class="SHEET">
        <h3 class="card-heading">{{ DE.laender.name }}</h3>
        <p class="mt-0.5 text-ink">{{ DE.laender.was }}</p>
        <p class="text-sm leading-relaxed text-ink-secondary">{{ DE.laender.wer }}</p>
        <!-- Nine to count; on a phone, where a column of them stood 130 px over the Bund's sheet, one after the other. -->
        <ul role="list" class="mt-3 border-t border-hairline pt-3 text-sm leading-relaxed text-ink sm:grid sm:grid-cols-3 sm:gap-x-4">
          <li v-for="land in LAND_CODES" :key="land" class="inline not-last:after:content-[',_'] sm:block sm:after:hidden">{{ LAND_NAME[land] }}</li>
        </ul>
      </div>
    </div>
    <div :class="PAIR">
      <VisionPfeil class="hidden sm:block" />
      <div class="flex gap-4">
        <VisionPfeil />
        <p class="py-3 text-sm leading-relaxed text-ink-secondary">{{ DE.bundZuGemeinde }}</p>
      </div>
    </div>
    <div :class="SHEET">
      <h3 class="card-heading">{{ DE.gemeinde.name }}</h3>
      <p class="mt-0.5 text-ink">{{ DE.gemeinde.was }}</p>
      <p class="text-sm leading-relaxed text-ink-secondary">{{ DE.gemeinde.wer }}</p>
    </div>
  </div>
</template>
