<script setup lang="ts">
/**
 * „Vision für die Gesetzgebung" (23.12.2026): how a law comes about, why
 * its way is hard to follow, what it would take, what the Bund and the nine
 * Länder publish today, and one law from Salzburg as the example, with who
 * could change what.
 *
 * THE ONE PAGE THAT STATES A GOAL. Everywhere else the monitor counts
 * against a yardstick an official body set; here it says what it aims at,
 * in its own voice, and is called a vision for it. It names no date, no
 * steps and no Land as the bad example, and ranks nothing. The exception and
 * its edge: `docs/decisions/framing.md`, „One page states a goal".
 *
 * It took the place of `/datenlage` („Datenlage der Quellen"), which showed
 * per source what it publishes and what the monitor reads. A gap of the
 * monitor is ours to close, not a reader's to study, so that half left; the
 * other half is the overview here (`docs/decisions/ui.md`). Old addresses
 * that opened a Land there open it here (`visionAddress.ts`).
 *
 * WHAT HOLDS FOR ALL TEN AND THE EXAMPLE STAY APART: the example has its
 * section and the second half of „Wer was ändern kann", so a second Land can
 * take its place without moving anything. The words stand in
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
import { VISION_AENDERN_DE } from '~/utils/visionAenderungen'
import { VISION_BEISPIEL_DE } from '~/utils/visionBeispiel'
import {
  VISION_ABSCHNITTE,
  VISION_DE,
  VISION_EBENEN_DE,
  VISION_FRAGEN_DE,
  VISION_QUELLEN,
  VISION_SCHLUSS_DE,
  VISION_UEBERBLICK_DE,
  VISION_WARUM_DE,
  VISION_WEGE_DE,
} from '~/utils/visionTexte'
import { VISION_BEGONNEN_DE, VISION_EINWAENDE_DE, VISION_NUTZEN_DE, VISION_WER_WAS_DE } from '~/utils/visionZiel'

const TITLE = PAGE_NAME_DE[VISION_PATH]
usePageSeo({ title: TITLE, description: VISION_DE.description })

/* The list of the sections stands in two columns, the first the longer one. */
const JE_SPALTE = Math.ceil(VISION_ABSCHNITTE.length / 2)

/* The laws by their way, as `/zahlen` draws them. */
const laws = lawStackRows()

const TUEREN = [
  { to: `${BUND_DRAFTS_PATH}${OPEN_BEGUTACHTUNG_QUERY}`, label: VISION_SCHLUSS_DE.mitreden.bund },
  { to: `${LAENDER_DRAFTS_PATH}${OPEN_BEGUTACHTUNG_QUERY}`, label: VISION_SCHLUSS_DE.mitreden.laender },
]
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <BackLink :to="DATEN_BACK_DE.to" :label="DATEN_BACK_DE.label" />
    <!-- One h1: the page's name small, and large under it what the page
         stands for (maintainer, 23.12.2026). The name stays in it, because
         the doors and the window's title call the page by it, and the large
         line alone does not say that this is about laws. -->
    <h1 class="page-title leading-tight sm:text-[2.6rem]">
      <span class="mb-2 block text-[0.6em] text-ink-secondary">{{ TITLE }}</span>
      {{ VISION_DE.spruch[0] }} <span class="sm:block">{{ VISION_DE.spruch[1] }}</span>
    </h1>
    <!-- The goal in the reading size over the whole column, and under it the
         page's sections in two columns at every width (maintainer,
         23.12.2026), read down the first and then the second. The lines
         stand between two entries, as in every list, so none is on top. -->
    <div class="mt-6 leading-relaxed text-ink-secondary">
      <p class="text-lg leading-relaxed text-ink sm:text-xl sm:leading-relaxed">{{ VISION_DE.lead[0] }}</p>
      <p class="mt-5">{{ VISION_DE.lead[1] }}</p>
    </div>
    <nav :aria-label="VISION_DE.abschnitte" class="mt-5 text-sm">
      <ul role="list" class="grid grid-flow-col grid-cols-2 gap-x-6" :style="{ gridTemplateRows: `repeat(${JE_SPALTE}, auto)` }">
        <li v-for="(a, i) in VISION_ABSCHNITTE" :key="a.id" class="border-hairline" :class="{ 'border-t': i % JE_SPALTE }">
          <a :href="`#${a.id}`" class="flex min-h-target items-center py-1 link-quiet">{{ a.kurz }}</a>
        </li>
      </ul>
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
        <SectionCredits :sources="LAW_STACK_SOURCES" :marked="false" own="Zuordnung" :as-of="formatDateDe(BEDINGUNGEN.laws.readOn)">
          <SourceItems :sources="LAW_STACK_SOURCES" />
        </SectionCredits>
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
      <p>{{ VISION_NUTZEN_DE.lead }}</p>
      <VisionNutzen />
    </ProseSection>

    <ProseSection id="beispiel" :heading="VISION_BEISPIEL_DE.heading">
      <VisionBeispiel />
    </ProseSection>

    <ProseSection id="aendern" :heading="VISION_WER_WAS_DE.heading">
      <p>{{ VISION_WER_WAS_DE.ris }}</p>
      <VisionAufgaben />
      <h3 class="mt-10 text-lg font-semibold text-ink">{{ VISION_AENDERN_DE.heading }}</h3>
      <p class="mt-2 leading-relaxed text-ink-secondary">{{ VISION_AENDERN_DE.lead }}</p>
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

    <!-- What a reader can do today, before the sources: two doors, as the homepage's tiles. -->
    <section aria-labelledby="mitreden-heading" class="mt-14 border-t border-hairline pt-8">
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

    <div class="mt-8">
      <p class="leading-relaxed text-ink-secondary">
        {{ VISION_SCHLUSS_DE.fragen.before }}<NuxtLink :to="VISION_SCHLUSS_DE.fragen.link.href" class="link-inline">{{ VISION_SCHLUSS_DE.fragen.link.label }}</NuxtLink>{{ VISION_SCHLUSS_DE.fragen.after }}
      </p>
      <Disclosure tone="secondary" class="mt-4">
        <template #summary>{{ VISION_SCHLUSS_DE.quellen }}</template>
        <div class="text-sm leading-relaxed text-ink-secondary">
          <p v-for="(absatz, i) in VISION_QUELLEN" :key="i" class="mt-2">
            <template v-for="(teil, ti) in absatz" :key="ti"><template v-if="typeof teil === 'string'">{{ teil }}</template><NuxtLink v-else-if="teil.href.startsWith('/')" :to="teil.href" class="link-inline">{{ teil.label }}</NuxtLink><ExternalLink v-else :href="teil.href" class="link-inline">{{ teil.label }}</ExternalLink></template>
          </p>
        </div>
      </Disclosure>
    </div>
  </div>
</template>
