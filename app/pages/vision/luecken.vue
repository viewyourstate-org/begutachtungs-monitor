<script setup lang="ts">
/**
 * The vision's second part, „Was noch fehlt" (24.12.2026; until then the
 * middle of `/vision`), for who wants to follow a law, whether to take part
 * or to make one: which stations the ten publish in one data structure
 * already, the seven questions every station should answer, and which
 * answers are missing today, question by question. What each of the ten
 * could do about it is the third part's.
 */
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { VISION_GAPS_PATH, VISION_OVERVIEW_ID } from '#shared/utils/visionAddress'
import { VISION_STATIONEN_DE } from '~/utils/visionStationen'
import { VISION_FRAGEN_DE, VISION_TEILE_DE } from '~/utils/visionTexte'
import { VISION_RIS_DE } from '~/utils/visionZiel'

const DE = VISION_TEILE_DE.luecken
usePageSeo({ title: PAGE_NAME_DE[VISION_GAPS_PATH], description: DE.description })
</script>

<template>
  <VisionRahmen teil="luecken" :lead="[DE.lead]">
    <ProseSection id="ris" :heading="VISION_RIS_DE.heading">
      <p>{{ VISION_RIS_DE.text }}</p>
      <VisionRis />
    </ProseSection>

    <ProseSection id="fragen" :heading="VISION_FRAGEN_DE.heading">
      <p>{{ VISION_FRAGEN_DE.lead }}</p>
      <VisionFragen />
    </ProseSection>

    <ProseSection :id="VISION_OVERVIEW_ID" :heading="VISION_STATIONEN_DE.heading">
      <p v-for="absatz in VISION_STATIONEN_DE.lead" :key="absatz">{{ absatz }}</p>
      <VisionStationen />
    </ProseSection>
  </VisionRahmen>
</template>
