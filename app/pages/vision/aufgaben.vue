<script setup lang="ts">
/**
 * The vision's third part, „Wer was ändern kann" (24.12.2026; until then
 * the end of `/vision`): the proof that it works, the tasks with their
 * standards for the Bund and every Land, the thirteen changes at the example,
 * the worries with their answers, and what has been decided already. The
 * page to send to a Ministerium, a Land or a Landtag: it says what they
 * could do without the two parts before it.
 */
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { VISION_GAPS_PATH, VISION_TASKS_PATH } from '#shared/utils/visionAddress'
import { VISION_AENDERN_DE } from '~/utils/visionAenderungen'
import { VISION_SCHLUSS_DE, VISION_TEILE_DE } from '~/utils/visionTexte'
import { VISION_AUFGABEN_DE, VISION_BEGONNEN_DE, VISION_EINWAENDE_DE, VISION_RIS_DE } from '~/utils/visionZiel'

const DE = VISION_TEILE_DE.aufgaben
usePageSeo({ title: PAGE_NAME_DE[VISION_TASKS_PATH], description: DE.description })
</script>

<template>
  <VisionRahmen teil="aufgaben" :lead="[DE.lead]">
    <ProseSection id="ris" :heading="VISION_RIS_DE.heading">
      <p>{{ VISION_RIS_DE.text }}</p>
      <VisionRis />
    </ProseSection>

    <ProseSection id="aufgaben" :heading="VISION_AUFGABEN_DE.heading">
      <p>{{ VISION_AUFGABEN_DE.lead }}</p>
      <VisionAufgaben />
    </ProseSection>

    <ProseSection id="aendern" :heading="VISION_AENDERN_DE.heading">
      <p>
        {{ VISION_AENDERN_DE.gesetz.before }}<NuxtLink :to="`${VISION_GAPS_PATH}#beispiel`" class="link-inline">{{ VISION_AENDERN_DE.gesetz.link }}</NuxtLink>{{ VISION_AENDERN_DE.gesetz.after }} {{ VISION_AENDERN_DE.lead }}
      </p>
      <VisionStrecken />
    </ProseSection>

    <ProseSection id="einwaende" :heading="VISION_EINWAENDE_DE.heading">
      <p>{{ VISION_EINWAENDE_DE.lead }}</p>
      <VisionEinwaende />
    </ProseSection>

    <ProseSection id="begonnen" :heading="VISION_BEGONNEN_DE.heading">
      <p>{{ VISION_BEGONNEN_DE.lead }}</p>
      <VisionBegonnen />
    </ProseSection>

    <template #schluss>
      <p class="mt-10 leading-relaxed text-ink-secondary">
        {{ VISION_SCHLUSS_DE.fragen.before }}<NuxtLink :to="VISION_SCHLUSS_DE.fragen.link.href" class="link-inline">{{ VISION_SCHLUSS_DE.fragen.link.label }}</NuxtLink>{{ VISION_SCHLUSS_DE.fragen.after }}
      </p>
    </template>
  </VisionRahmen>
</template>
