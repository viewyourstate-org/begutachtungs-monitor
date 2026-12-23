<script setup lang="ts">
/**
 * „Vision für die Gesetzgebung" (23.12.2026), in three parts since
 * 24.12.2026, each a page with one question: here what it is about, how a
 * law comes about, why its way is hard to follow and whom it helps if that
 * gets easier; on `/vision/luecken` what every station should say and what
 * is missing today; on `/vision/aufgaben` who can change what.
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
import { BEDINGUNGEN, lawsWholeDe } from '#shared/utils/bedingungen'
import { formatDateDe } from '#shared/utils/format'
import { BUND_DRAFTS_PATH, LAENDER_DRAFTS_PATH, WEGE_PATH } from '#shared/utils/levelPaths'
import { PAGE_NAME_DE, WEGE_NAME_STEM_DE } from '#shared/utils/pageNames'
import { VISION_PATH } from '#shared/utils/visionAddress'
import { LAW_STACK_SOURCES, lawStackRows } from '~/utils/lawStack'
import { OPEN_BEGUTACHTUNG_QUERY } from '~/utils/levelPages'
import { VISION_DE, VISION_EBENEN_DE, VISION_SCHLUSS_DE, VISION_WARUM_DE, VISION_WEGE_DE } from '~/utils/visionTexte'
import { VISION_NUTZEN_DE } from '~/utils/visionZiel'

usePageSeo({ title: PAGE_NAME_DE[VISION_PATH], description: VISION_DE.description })

/* The laws by their way, as `/zahlen` draws them. */
const laws = lawStackRows()

const TUEREN = [
  { to: `${BUND_DRAFTS_PATH}${OPEN_BEGUTACHTUNG_QUERY}`, label: VISION_SCHLUSS_DE.mitreden.bund },
  { to: `${LAENDER_DRAFTS_PATH}${OPEN_BEGUTACHTUNG_QUERY}`, label: VISION_SCHLUSS_DE.mitreden.laender },
]
</script>

<template>
  <VisionRahmen teil="worum" :lead="VISION_DE.lead">
    <template #titel>{{ VISION_DE.spruch[0] }} <span class="sm:block">{{ VISION_DE.spruch[1] }}</span></template>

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
      <div class="mt-8">
        <h3 class="text-lg font-semibold text-ink">{{ VISION_WEGE_DE.zahl }}</h3>
        <ChartFigure :caption="lawsWholeDe()">
          <StackChart :rows="laws" />
        </ChartFigure>
        <SectionCredits :sources="LAW_STACK_SOURCES" :marked="false" own="Zuordnung" :as-of="formatDateDe(BEDINGUNGEN.laws.readOn)">
          <SourceItems :sources="LAW_STACK_SOURCES" />
        </SectionCredits>
      </div>
    </ProseSection>

    <ProseSection id="warum" :heading="VISION_WARUM_DE.heading">
      <p>{{ VISION_WARUM_DE.lead }}</p>
      <VisionWarum />
    </ProseSection>

    <ProseSection id="nutzen" :heading="VISION_NUTZEN_DE.heading">
      <p>{{ VISION_NUTZEN_DE.lead }}</p>
      <VisionNutzen />
    </ProseSection>

    <!-- What a reader can do today: two doors, as the homepage's tiles. -->
    <template #schluss>
      <section aria-labelledby="mitreden-heading" class="mt-12">
        <h2 id="mitreden-heading" class="text-xl font-semibold text-ink">{{ VISION_SCHLUSS_DE.mitreden.heading }}</h2>
        <p class="mt-1.5 leading-relaxed text-ink-secondary">{{ VISION_SCHLUSS_DE.mitreden.text }}</p>
        <ul role="list" class="mt-4 grid gap-3 sm:grid-cols-2">
          <li v-for="t in TUEREN" :key="t.to" class="group relative flex items-center justify-between gap-3 rounded-2xl border border-hairline bg-surface p-5 hover:border-hover-edge hover:bg-hover-on-surface has-[a:focus-visible]:border-hover-edge">
            <h3 class="text-lg font-semibold">
              <NuxtLink :to="t.to" class="link-quiet after:absolute after:inset-0 after:rounded-2xl group-hover:underline group-hover:decoration-2">{{ t.label }}</NuxtLink>
            </h3>
            <UIcon name="i-lucide-arrow-right" class="size-5 shrink-0 text-link" aria-hidden="true" />
          </li>
        </ul>
      </section>
    </template>
  </VisionRahmen>
</template>
