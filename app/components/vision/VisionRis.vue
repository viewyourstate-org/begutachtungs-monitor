<script setup lang="ts">
/** The proof on `/vision/aenderungen` that it works: the finished laws of all ten in the RIS, and before them the Bund's alone, as ten marks per line, the Bund first. */
import { VISION_STELLEN } from '~/utils/visionBestand'
import { VISION_RIS_DE as DE } from '~/utils/visionZiel'

const ZEILEN = [
  { ...DE.bild.fertig, marks: VISION_STELLEN.map(() => 'ja' as const) },
  { ...DE.bild.davor, marks: VISION_STELLEN.map((s) => (s.key === 'bund' ? 'ja' as const : 'fehlt' as const)) },
]
const ROW = 'grid grid-cols-[minmax(0,1fr)_5.5rem] items-center gap-x-4 sm:grid-cols-[13rem_minmax(0,22.5rem)_minmax(0,1fr)] sm:gap-x-6'
</script>

<template>
  <ChartFigure :caption="DE.bild.caption">
    <!-- Whose mark is whose: the first the Bund's, the nine after it the Länder's, whose line starts over the second (on a phone over the third, as „Bund" is wider than a mark there). -->
    <div :class="ROW" aria-hidden="true">
      <div class="flex text-xs font-medium text-ink-secondary sm:col-start-2">
        <span class="w-[calc((100%-1.5rem)*2/9)] shrink-0 sm:w-[calc((100%-1.5rem)/9)]">{{ DE.bild.bund }}</span>
        <span class="flex grow items-center gap-2 whitespace-nowrap">{{ DE.bild.laender }}<span class="h-px grow bg-hairline" /></span>
      </div>
    </div>
    <ul role="list" class="mt-1.5 space-y-4 sm:space-y-3">
      <li v-for="z in ZEILEN" :key="z.name" :class="ROW" class="gap-y-1.5">
        <p class="col-span-full font-medium text-ink sm:col-span-1">{{ z.name }}</p>
        <VisionZehn :marks="z.marks" />
        <p class="text-sm text-ink-secondary">{{ z.wer }}</p>
      </li>
    </ul>
  </ChartFigure>
</template>
