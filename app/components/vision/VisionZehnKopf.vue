<script setup lang="ts">
/**
 * Over a column of ten marks (`VisionZehn`), whose mark is whose: the first
 * the Bund's, the nine after it the Länder's, whose line starts over the
 * second (where the marks stand closer than „Bund" is wide, over the third).
 * Hidden from screen readers with the marks.
 */
import { VISION_RIS_DE } from '~/utils/visionZiel'

const { bund, laender } = VISION_RIS_DE.bild
</script>

<template>
  <div class="@container max-w-90 text-xs font-medium text-ink-secondary" aria-hidden="true">
    <div class="flex">
      <span class="w-[calc((100%-1.5rem)*2/9)] shrink-0 @[20rem]:w-[calc((100%-1.5rem)/9)]">{{ bund }}</span>
      <span class="flex grow items-center gap-2 whitespace-nowrap">{{ laender }}<span class="h-px grow bg-hairline" /></span>
    </div>
  </div>
</template>
