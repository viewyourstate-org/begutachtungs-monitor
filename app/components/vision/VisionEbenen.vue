<script setup lang="ts">
/**
 * „Zehn Stellen machen in Österreich Gesetze": the levels as sheets, one
 * under the other in the order a rule passes them, the Bund and the Länder
 * side by side because neither stands above the other. Between them the
 * sentence that says how one level's law reaches the next; the arrow beside
 * it is that sentence's picture and stays silent for a screen reader.
 */
import { LAND_CODES, LAND_NAME } from '#shared/utils/laender'
import { VISION_EBENEN_DE as DE } from '~/utils/visionTexte'

const LAENDER = LAND_CODES.map((land) => LAND_NAME[land]).join(', ')
const SHEET = 'rounded-xl border border-hairline bg-surface px-5 py-4'
</script>

<template>
  <div class="mt-6">
    <div :class="SHEET">
      <h3 class="text-lg font-semibold text-ink">{{ DE.eu.name }}</h3>
      <p class="mt-0.5 text-ink">{{ DE.eu.was }}</p>
      <p class="text-sm text-ink-secondary">{{ DE.eu.wer }}</p>
    </div>
    <div class="flex items-center gap-4 px-5 py-3">
      <UIcon name="i-lucide-arrow-down" class="size-5 shrink-0 text-ink" aria-hidden="true" />
      <p class="max-w-prose text-sm leading-relaxed text-ink-secondary">{{ DE.euZuBund }}</p>
    </div>
    <div class="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div :class="SHEET">
        <h3 class="text-lg font-semibold text-ink">{{ DE.bund.name }}</h3>
        <p class="mt-0.5 text-ink">{{ DE.bund.was }}</p>
        <p class="text-sm text-ink-secondary">{{ DE.bund.wer }}</p>
      </div>
      <div :class="SHEET">
        <h3 class="text-lg font-semibold text-ink">{{ DE.laender.name }}</h3>
        <p class="mt-0.5 text-ink">{{ DE.laender.was }}</p>
        <p class="text-sm text-ink-secondary">{{ DE.laender.wer }}</p>
        <p class="mt-2 text-sm text-ink-secondary">{{ LAENDER }}</p>
      </div>
    </div>
    <div class="flex items-center gap-4 px-5 py-3">
      <UIcon name="i-lucide-arrow-down" class="size-5 shrink-0 text-ink" aria-hidden="true" />
      <p class="max-w-prose text-sm leading-relaxed text-ink-secondary">{{ DE.bundZuGemeinde }}</p>
    </div>
    <div :class="SHEET">
      <h3 class="text-lg font-semibold text-ink">{{ DE.gemeinde.name }}</h3>
      <p class="mt-0.5 text-ink">{{ DE.gemeinde.was }}</p>
      <p class="text-sm text-ink-secondary">{{ DE.gemeinde.wer }}</p>
    </div>
  </div>
</template>
