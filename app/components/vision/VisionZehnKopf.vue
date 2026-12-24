<script setup lang="ts">
/**
 * Over a column of ten marks (`VisionZehn`), whose mark is whose: a short
 * name over each, so that a reader finds a Land without opening a line (two
 * readers in different roles looked for it, 24.12.2026). Where the marks
 * stand too close for the names, on phones under 375 px, it says only which
 * is the Bund's and which are the Länder's.
 * Hidden from screen readers with the marks: an opened line has the names.
 */
import { LAND_CODES, LAND_SHORT } from '#shared/utils/laender'
import { VISION_RIS_DE } from '~/utils/visionZiel'

const { bund, laender } = VISION_RIS_DE.bild
const NAMEN = [bund, ...LAND_CODES.map((land) => LAND_SHORT[land])]
</script>

<template>
  <div class="@container max-w-90 text-xs font-medium whitespace-nowrap text-ink-secondary" aria-hidden="true">
    <div class="hidden justify-between @[18.5rem]:flex">
      <span v-for="name in NAMEN" :key="name" class="flex w-6 justify-center">{{ name }}</span>
    </div>
    <div class="flex @[18.5rem]:hidden">
      <span class="w-[calc((100%-1.5rem)*2/9)] shrink-0">{{ bund }}</span>
      <span class="flex grow items-center gap-2">{{ laender }}<span class="h-px grow bg-hairline" /></span>
    </div>
  </div>
</template>
