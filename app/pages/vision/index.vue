<script setup lang="ts">
/**
 * „Vision für die Gesetzgebung" (23.12.2026), in three parts since
 * 24.12.2026, each a page with one question: here what it is about, how a
 * law comes about, why its way is hard to follow and whom it helps if that
 * gets easier; on `/vision/luecken` what every station should say and what
 * is missing today; on `/vision/aenderungen` who can change what.
 *
 * THE ONE PLACE THAT STATES A GOAL. Everywhere else the monitor counts
 * against a yardstick an official body set; here it says what it aims at,
 * in its own voice, and is called a vision for it. It names no date, no
 * steps and no Land as the bad example, and ranks nothing. The exception and
 * its edge: `docs/decisions/framing.md`, „One place states a goal".
 *
 * It took the place of `/datenlage` („Datenlage der Quellen"), which showed
 * per source what it publishes and what the monitor reads. A gap of the
 * monitor is ours to close, not a reader's to study, so that half left; the
 * other half is the overview on the second part (`docs/decisions/vision.md`).
 * Old addresses that opened a Land there open it here (`visionAddress.ts`).
 *
 * The words stand in `app/utils/vision*.ts`, the evidence for every claim in
 * `docs/research/vision-bestandsaufnahme.md`.
 */
import { WEGE_PATH } from '#shared/utils/levelPaths'
import { PAGE_NAME_DE, WEGE_NAME_STEM_DE } from '#shared/utils/pageNames'
import { VISION_PATH } from '#shared/utils/visionAddress'
import { VISION_DE, VISION_EBENEN_DE, VISION_WARUM_DE, VISION_WEGE_DE } from '~/utils/visionTexte'
import { VISION_NUTZEN_DE } from '~/utils/visionZiel'

usePageSeo({ title: PAGE_NAME_DE[VISION_PATH], description: VISION_DE.description })
</script>

<template>
  <VisionRahmen teil="worum" :spruch="VISION_DE.spruch" :lead="VISION_DE.lead">
    <ProseSection id="ebenen" :heading="VISION_EBENEN_DE.heading">
      <p>{{ VISION_EBENEN_DE.lead }}</p>
      <VisionEbenen />
    </ProseSection>

    <ProseSection id="wege" :heading="VISION_WEGE_DE.heading">
      <p>{{ VISION_WEGE_DE.lead }}</p>
      <VisionWege />
      <p>
        {{ VISION_WEGE_DE.mehr.before }}<NuxtLink :to="WEGE_PATH" class="link-inline">{{ WEGE_NAME_STEM_DE }}</NuxtLink>{{ VISION_WEGE_DE.mehr.after }}
      </p>
    </ProseSection>

    <ProseSection id="warum" :heading="VISION_WARUM_DE.heading">
      <p>{{ VISION_WARUM_DE.lead }}</p>
      <VisionWarum />
    </ProseSection>

    <ProseSection id="nutzen" :heading="VISION_NUTZEN_DE.heading">
      <p>{{ VISION_NUTZEN_DE.lead }}</p>
      <VisionNutzen />
    </ProseSection>
  </VisionRahmen>
</template>
