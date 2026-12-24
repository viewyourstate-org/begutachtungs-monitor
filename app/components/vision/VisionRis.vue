<script setup lang="ts">
/** The proof on `/vision/aenderungen` that it works: the finished laws of all ten in the RIS, and before them the Bund's alone, as ten marks per line, the Bund first. */
import { VISION_STELLEN } from '~/utils/visionBestand'
import { VISION_RIS_DE as DE } from '~/utils/visionZiel'

const ZEILEN = [
  { ...DE.bild.fertig, marks: VISION_STELLEN.map(() => 'ja' as const) },
  { ...DE.bild.davor, marks: VISION_STELLEN.map((s) => (s.key === 'bund' ? 'ja' as const : 'fehlt' as const)) },
]
/* By the figure's own width: from 44rem name, marks and words side by side.
 * Below it the marks take a line of their own under both, and the row is as
 * wide as they are, so the words end where the marks do. */
const ROW = 'grid max-w-90 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 @[44rem]:max-w-none @[44rem]:grid-cols-[13rem_22.5rem_minmax(0,1fr)] @[44rem]:gap-x-6'
</script>

<template>
  <ChartFigure :caption="DE.bild.caption" class="@container">
    <!-- Whose mark is whose: the first the Bund's, the nine after it the Länder's, whose line starts over the second (where the marks stand closer than „Bund" is wide, over the third). -->
    <div :class="ROW" aria-hidden="true">
      <div class="col-span-full flex text-xs font-medium text-ink-secondary @[44rem]:col-start-2 @[44rem]:col-end-3">
        <span class="w-[calc((100%-1.5rem)*2/9)] shrink-0 @[22.5rem]:w-[calc((100%-1.5rem)/9)]">{{ DE.bild.bund }}</span>
        <span class="flex grow items-center gap-2 whitespace-nowrap">{{ DE.bild.laender }}<span class="h-px grow bg-hairline" /></span>
      </div>
    </div>
    <ul role="list" class="mt-1.5 space-y-4 @[44rem]:space-y-3">
      <li v-for="z in ZEILEN" :key="z.name" :class="ROW" class="gap-y-1.5">
        <p class="font-medium text-ink">{{ z.name }}</p>
        <p class="text-sm text-ink-secondary @[44rem]:order-last">{{ z.wer }}</p>
        <VisionZehn :marks="z.marks" class="col-span-full @[44rem]:col-span-1" />
      </li>
    </ul>
  </ChartFigure>
</template>
