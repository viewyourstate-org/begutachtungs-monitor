<script setup lang="ts">
/** The proof on `/vision/aufgaben` that it works: the finished laws of all ten in the RIS, and before them the Bund's alone, as ten cells per line, the Bund first. */
import { VISION_STELLEN } from '~/utils/visionBestand'
import { VISION_RIS_DE as DE } from '~/utils/visionZiel'

const ZEILEN = [
  { ...DE.bild.fertig, cells: VISION_STELLEN.map(() => true) },
  { ...DE.bild.davor, cells: VISION_STELLEN.map((s) => s.key === 'bund') },
]
const ROW = 'grid grid-cols-[minmax(0,1fr)_5.5rem] items-center gap-x-4 sm:grid-cols-[14rem_minmax(0,1fr)_5.5rem] sm:gap-x-6'
</script>

<template>
  <ChartFigure :caption="DE.bild.caption">
    <!-- Whose cell is whose: the first the Bund's, the nine after it the Länder's; on a phone a cell is narrower than „Bund". -->
    <div :class="ROW" aria-hidden="true">
      <div class="grid grid-cols-10 gap-x-1 text-xs font-medium text-ink-secondary sm:col-start-2">
        <span class="whitespace-nowrap">{{ DE.bild.bund }}</span>
        <span class="col-span-8 col-start-3 flex items-center gap-2 whitespace-nowrap sm:col-span-9 sm:col-start-2 sm:ml-1">{{ DE.bild.laender }}<span class="h-px grow bg-hairline" /></span>
      </div>
    </div>
    <ul role="list" class="mt-1.5 space-y-4 sm:space-y-3">
      <li v-for="z in ZEILEN" :key="z.name" :class="ROW" class="gap-y-1.5">
        <p class="col-span-full font-medium text-ink sm:col-span-1">{{ z.name }}</p>
        <UnitMeter :cells="z.cells" />
        <p class="text-sm text-ink-secondary">{{ z.wer }}</p>
      </li>
    </ul>
  </ChartFigure>
</template>
