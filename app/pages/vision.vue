<script setup lang="ts">
/**
 * „Vision für die Gesetzgebung" (23.12.2026): how a law comes about, why
 * its way is hard to follow, what it would take, what the Bund and the nine
 * Länder publish today, and one law from Salzburg as the example, with who
 * could change what.
 *
 * THE ONE PAGE THAT STATES A GOAL. Everywhere else the monitor counts
 * against a yardstick an official body set; here it says what it aims at,
 * in its own voice, and says so in its second sentence. It names no date, no
 * steps and no Land as the bad example, and ranks nothing. The exception and
 * its edge: `docs/decisions/framing.md`, „One page states a goal".
 *
 * It took the place of `/datenlage` („Datenlage der Quellen"), which showed
 * per source what it publishes and what the monitor reads. A gap of the
 * monitor is ours to close, not a reader's to study, so that half left; the
 * other half is the overview here (`docs/decisions/ui.md`). Old addresses
 * that opened a Land there open it here (`visionAddress.ts`).
 *
 * WHAT HOLDS FOR ALL TEN COMES FIRST, the example last, so a second Land can
 * take the example's place without moving anything. The words stand in
 * `app/utils/vision*.ts`, the evidence for every claim in
 * `docs/research/vision-bestandsaufnahme.md`.
 */
import { BEDINGUNGEN, lawsWholeDe } from '#shared/utils/bedingungen'
import { DATEN_BACK_DE } from '#shared/utils/daten'
import { formatDateDe } from '#shared/utils/format'
import { BUND_DRAFTS_PATH, LAENDER_DRAFTS_PATH, WEGE_PATH } from '#shared/utils/levelPaths'
import { PAGE_NAME_DE, WEGE_NAME_STEM_DE } from '#shared/utils/pageNames'
import { VISION_PATH } from '#shared/utils/visionAddress'
import { LAW_STACK_SOURCES, lawStackRows } from '~/utils/lawStack'
import { OPEN_BEGUTACHTUNG_QUERY } from '~/utils/levelPages'
import type { LinkRowItem } from '~/utils/linkRow'
import { VISION_AENDERN_DE } from '~/utils/visionAenderungen'
import { VISION_BEISPIEL_DE } from '~/utils/visionBeispiel'
import {
  VISION_ABSCHNITTE,
  VISION_DE,
  VISION_EBENEN_DE,
  VISION_FRAGEN_DE,
  VISION_NUTZEN_DE,
  VISION_QUELLEN,
  VISION_RIS_DE,
  VISION_SCHLUSS_DE,
  VISION_SCHWER_DE,
  VISION_UEBERBLICK_DE,
  VISION_WARUM_DE,
  VISION_WEGE_DE,
} from '~/utils/visionTexte'

const TITLE = PAGE_NAME_DE[VISION_PATH]
usePageSeo({ title: TITLE, description: VISION_DE.description })

const abschnitte: LinkRowItem[] = VISION_ABSCHNITTE.map(({ id, kurz }) => ({ label: kurz, href: `#${id}` }))

/* The laws by their way, as `/zahlen` draws them. */
const laws = lawStackRows()
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <BackLink :to="DATEN_BACK_DE.to" :label="DATEN_BACK_DE.label" />
    <!-- One h1 in two lines, as on the homepage: the page's name, and under
         it what it is a vision of. -->
    <h1 class="page-title leading-tight">
      {{ TITLE }}
      <span class="mt-1 block text-[0.6em] text-ink-secondary">{{ VISION_DE.more }}</span>
    </h1>
    <p class="mt-4 max-w-prose leading-relaxed text-ink-secondary sm:text-lg">{{ VISION_DE.lead[0] }}</p>
    <p class="mt-3 max-w-prose leading-relaxed font-medium text-ink sm:text-lg">{{ VISION_DE.wessen }}</p>
    <p class="mt-3 max-w-prose leading-relaxed text-ink-secondary sm:text-lg">{{ VISION_DE.lead[1] }}</p>
    <nav :aria-label="VISION_DE.abschnitte" class="mt-6 text-sm">
      <LinkRow :links="abschnitte" />
    </nav>

    <ProseSection id="ebenen" :heading="VISION_EBENEN_DE.heading" first>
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
        <p class="mt-4 leading-relaxed text-ink-secondary">{{ VISION_WEGE_DE.zahlText }}</p>
        <SectionCredits :sources="LAW_STACK_SOURCES" :marked="false" own="Zuordnung" :as-of="formatDateDe(BEDINGUNGEN.laws.readOn)">
          <SourceItems :sources="LAW_STACK_SOURCES" />
        </SectionCredits>
        <p class="mt-6 leading-relaxed text-ink-secondary">{{ VISION_WEGE_DE.laender }}</p>
      </div>
    </ProseSection>

    <ProseSection id="warum" :heading="VISION_WARUM_DE.heading">
      <p>{{ VISION_WARUM_DE.lead }}</p>
      <VisionWarum />
    </ProseSection>

    <ProseSection id="fragen" :heading="VISION_FRAGEN_DE.heading">
      <p>{{ VISION_FRAGEN_DE.lead }}</p>
      <VisionFragen />
    </ProseSection>

    <ProseSection id="uebersicht" :heading="VISION_UEBERBLICK_DE.heading">
      <p>{{ VISION_UEBERBLICK_DE.lead }}</p>
      <VisionUeberblick />
    </ProseSection>

    <ProseSection id="nutzen" :heading="VISION_NUTZEN_DE.heading">
      <VisionNutzen />
    </ProseSection>

    <ProseSection id="schwer" :heading="VISION_SCHWER_DE.heading">
      <p>{{ VISION_SCHWER_DE.lead }}</p>
      <VisionSchwer />
    </ProseSection>

    <ProseSection id="ris" :heading="VISION_RIS_DE.heading">
      <VisionRis />
    </ProseSection>

    <ProseSection id="beispiel" :heading="VISION_BEISPIEL_DE.heading">
      <VisionBeispiel />
    </ProseSection>

    <ProseSection id="aendern" :heading="VISION_AENDERN_DE.heading">
      <p>{{ VISION_AENDERN_DE.lead }}</p>
      <div>
        <h3 class="mt-8 text-lg font-semibold text-ink">{{ VISION_AENDERN_DE.ueberblick }}</h3>
        <p class="mt-1 text-sm text-ink-secondary">{{ VISION_AENDERN_DE.ueberblickText }}</p>
        <VisionStrecken />
      </div>
      <VisionAenderungen />
      <VisionOrte />
    </ProseSection>

    <div class="mt-14 border-t border-hairline pt-6">
      <p class="leading-relaxed text-ink-secondary">
        <span class="font-medium text-ink">{{ VISION_SCHLUSS_DE.mitreden.lead }}</span>
        {{ VISION_SCHLUSS_DE.mitreden.before }}<NuxtLink :to="`${BUND_DRAFTS_PATH}${OPEN_BEGUTACHTUNG_QUERY}`" class="link-inline">{{ VISION_SCHLUSS_DE.mitreden.bund }}</NuxtLink>{{ VISION_SCHLUSS_DE.mitreden.und }}<NuxtLink :to="`${LAENDER_DRAFTS_PATH}${OPEN_BEGUTACHTUNG_QUERY}`" class="link-inline">{{ VISION_SCHLUSS_DE.mitreden.laender }}</NuxtLink>{{ VISION_SCHLUSS_DE.mitreden.after }}
      </p>
      <p class="mt-2 leading-relaxed text-ink-secondary">
        {{ VISION_SCHLUSS_DE.fragen.before }}<NuxtLink :to="VISION_SCHLUSS_DE.fragen.link.href" class="link-inline">{{ VISION_SCHLUSS_DE.fragen.link.label }}</NuxtLink>{{ VISION_SCHLUSS_DE.fragen.after }}
      </p>
      <Disclosure tone="secondary" class="mt-4">
        <template #summary>{{ VISION_SCHLUSS_DE.quellen }}</template>
        <div class="max-w-prose text-sm leading-relaxed text-ink-secondary">
          <p v-for="(absatz, i) in VISION_QUELLEN" :key="i" class="mt-2">
            <template v-for="(teil, ti) in absatz" :key="ti"><template v-if="typeof teil === 'string'">{{ teil }}</template><NuxtLink v-else-if="teil.href.startsWith('/')" :to="teil.href" class="link-inline">{{ teil.label }}</NuxtLink><ExternalLink v-else :href="teil.href" class="link-inline">{{ teil.label }}</ExternalLink></template>
          </p>
        </div>
      </Disclosure>
    </div>
  </div>
</template>
