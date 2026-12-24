<script setup lang="ts">
/**
 * The vision's second part, „Was noch fehlt" (24.12.2026; until then the
 * middle of `/vision`): the seven questions every station should answer,
 * what the Bund and the nine Länder publish today, and in what form, with
 * Salzburg as the example, today and in the goal. What holds for all ten
 * comes first, the example last, so a second Land can take its place without
 * moving anything.
 */
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { VISION_GAPS_PATH } from '#shared/utils/visionAddress'
import { VISION_BEISPIEL_DE } from '~/utils/visionBeispiel'
import { VISION_FRAGEN_DE, VISION_TEILE_DE, VISION_UEBERBLICK_DE } from '~/utils/visionTexte'

const DE = VISION_TEILE_DE.luecken
usePageSeo({ title: PAGE_NAME_DE[VISION_GAPS_PATH], description: DE.description })
</script>

<template>
  <VisionRahmen teil="luecken" :lead="[DE.lead]">
    <ProseSection id="fragen" :heading="VISION_FRAGEN_DE.heading">
      <p>{{ VISION_FRAGEN_DE.lead }}</p>
      <VisionFragen />
    </ProseSection>

    <ProseSection id="uebersicht" :heading="VISION_UEBERBLICK_DE.heading">
      <p>{{ VISION_UEBERBLICK_DE.lead }}</p>
      <VisionUeberblick />
    </ProseSection>

    <ProseSection id="beispiel" :heading="VISION_BEISPIEL_DE.heading">
      <p>{{ VISION_BEISPIEL_DE.einstieg }}</p>
      <VisionBeispiel />
    </ProseSection>
  </VisionRahmen>
</template>
