<script setup lang="ts">
/**
 * „Zehn Stellen machen in Österreich Gesetze": the levels as sheets, one
 * under the other in the order a rule passes them. The ten share one sheet,
 * the Bund and the Länder side by side in it at every width because neither
 * stands above the other. So one arrow leads to the ten and one on from
 * them, each with the sentence that says how one level's law reaches the
 * next; with a sheet each, that sentence stood beside one of two arrows and
 * spoke of both (maintainer, 23.12.2026). How the two share the work is said
 * in their sheet, not at an arrow. The arrows are their sentences' picture
 * and stay silent for a screen reader.
 */
import { LAND_CODES, LAND_NAME } from '#shared/utils/laender'
import { VISION_EBENEN_DE as DE } from '~/utils/visionTexte'

const SHEET = 'rounded-xl border border-hairline bg-surface px-4 py-4 sm:px-5'
</script>

<template>
  <div class="mt-6">
    <div :class="SHEET">
      <h3 class="card-heading">{{ DE.eu.name }}</h3>
      <p class="mt-0.5 text-ink">{{ DE.eu.was }}</p>
      <p class="text-sm leading-relaxed text-ink-secondary">{{ DE.eu.wer }}</p>
    </div>
    <div class="flex gap-4">
      <VisionPfeil />
      <p class="py-3 text-sm leading-relaxed text-ink-secondary">{{ DE.euZuZehn }}</p>
    </div>
    <div :class="SHEET">
      <h3 class="card-heading">{{ DE.zehn.name }}</h3>
      <p class="mt-0.5 text-ink">{{ DE.zehn.was }}</p>
      <p class="text-sm leading-relaxed text-ink-secondary">{{ DE.zehn.wer }}</p>
      <div class="mt-4 grid grid-cols-2 divide-x divide-hairline border-t border-hairline pt-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div class="pr-3 sm:pr-5">
          <h4 class="card-heading">{{ DE.bund.name }}</h4>
          <p class="mt-0.5 text-ink">{{ DE.bund.was }}</p>
          <p class="text-sm leading-relaxed text-ink-secondary">{{ DE.bund.wer }}</p>
        </div>
        <div class="pl-3 sm:pl-5">
          <h4 class="card-heading">{{ DE.laender.name }}</h4>
          <p class="mt-0.5 text-ink">{{ DE.laender.was }}</p>
          <p class="text-sm leading-relaxed text-ink-secondary">{{ DE.laender.wer }}</p>
          <!-- Nine to count; on a phone, where a column of them stood 130 px over the Bund's half, one after the other. Each column as wide as its longest name: three equal ones cut „Niederösterreich" in two on a tablet. -->
          <ul role="list" class="mt-3 text-sm leading-relaxed text-ink sm:grid sm:grid-cols-[repeat(3,auto)] sm:gap-x-4">
            <li v-for="land in LAND_CODES" :key="land" class="inline not-last:after:content-[',_'] sm:block sm:after:hidden">{{ LAND_NAME[land] }}</li>
          </ul>
        </div>
      </div>
    </div>
    <div class="flex gap-4">
      <VisionPfeil />
      <p class="py-3 text-sm leading-relaxed text-ink-secondary">{{ DE.zehnZuGemeinde }}</p>
    </div>
    <div :class="SHEET">
      <h3 class="card-heading">{{ DE.gemeinde.name }}</h3>
      <p class="mt-0.5 text-ink">{{ DE.gemeinde.was }}</p>
      <p class="text-sm leading-relaxed text-ink-secondary">{{ DE.gemeinde.wer }}</p>
    </div>
  </div>
</template>
