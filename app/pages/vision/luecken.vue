<script setup lang="ts">
/**
 * The vision's second part, „Was noch fehlt" (24.12.2026; until then the
 * middle of `/vision`): the seven questions every station should answer,
 * the station where all ten share one data structure already, and what the
 * Bund and the nine Länder answer today.
 */
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { VISION_GAPS_PATH } from '#shared/utils/visionAddress'
import { VISION_FRAGEN_DE, VISION_TEILE_DE, VISION_UEBERBLICK_DE } from '~/utils/visionTexte'
import { VISION_RIS_DE } from '~/utils/visionZiel'

const DE = VISION_TEILE_DE.luecken
usePageSeo({ title: PAGE_NAME_DE[VISION_GAPS_PATH], description: DE.description })
</script>

<template>
  <VisionRahmen teil="luecken" :lead="[DE.lead]">
    <ProseSection id="fragen" :heading="VISION_FRAGEN_DE.heading">
      <p>{{ VISION_FRAGEN_DE.lead }}</p>
      <VisionFragen />
    </ProseSection>

    <ProseSection id="ris" :heading="VISION_RIS_DE.heading">
      <p>{{ VISION_RIS_DE.text }}</p>
      <VisionRis />
    </ProseSection>

    <ProseSection id="uebersicht" :heading="VISION_UEBERBLICK_DE.heading">
      <p>{{ VISION_UEBERBLICK_DE.lead }}</p>
      <VisionUeberblick />
    </ProseSection>
  </VisionRahmen>
</template>
