<script setup lang="ts">
/**
 * Which stations the ten publish in the common data structure, along a law's
 * way: a line per station, ten marks each, the Bund first
 * (`visionStrukturzeilen`). It opens `/vision/luecken` (24.12.2026): for who
 * makes laws it matters less whether an answer stands somewhere than whether
 * it stands in the same place at all ten. Until then two lines stood here,
 * the finished laws and what comes before them.
 */
import { VISION_RIS_DE as DE } from '~/utils/visionZiel'
import { VISION_STRUKTUR_LEGENDE, visionStrukturzeilen } from '~/utils/visionStationen'

const ZEILEN = visionStrukturzeilen()
/* By the figure's own width: from 44rem name, marks and words side by side.
 * Below it the marks take a line of their own under both, and the row is as
 * wide as they are, so the words end where the marks do. */
const ROW = 'grid max-w-90 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 @[44rem]:max-w-none @[44rem]:grid-cols-[13rem_22.5rem_minmax(0,1fr)] @[44rem]:gap-x-6'
</script>

<template>
  <ChartFigure :caption="DE.bild.caption" class="@container">
    <VisionLegende :eintraege="VISION_STRUKTUR_LEGENDE" class="mb-4" />
    <div :class="ROW"><VisionZehnKopf class="col-span-full @[44rem]:col-start-2 @[44rem]:col-end-3" /></div>
    <ul role="list" class="mt-1.5 space-y-4 @[44rem]:space-y-3">
      <li v-for="z in ZEILEN" :key="z.name" :class="ROW" class="gap-y-1.5">
        <p class="font-medium text-ink">{{ z.name }}</p>
        <p class="text-sm text-ink-secondary @[44rem]:order-last">{{ z.wer }}</p>
        <VisionZehn :marks="z.marks" class="col-span-full @[44rem]:col-span-1" />
      </li>
    </ul>
  </ChartFigure>
</template>
