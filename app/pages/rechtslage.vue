<script setup lang="ts">
/**
 * Rechtslage (29.11.2026): what constitution and law require of a
 * Begutachtung, for the Bund and the nine Länder. The facts are
 * `shared/utils/rechtslage.ts`; this page only lays them out.
 *
 * Split from `/datenlage`, where the legal question stood as one step of
 * the by-step view („Begutachtung vorgeschrieben"), one row among eleven
 * sources: a reader who followed „Rechtslage" from `/zahlen` or `/wege`
 * landed in the middle of a grid about what sources publish. Here the
 * answer comes first, the Bund in a few sentences and the Länder grouped by
 * whether their law requires one, and the detail under it.
 *
 * Descriptive, never grading: the Länder in the alphabet's order, the
 * texts' own words in quotation marks, and what follows from a missing
 * Begutachtung only as the text says it. A statement in law changes only
 * with the maintainer's decision (CLAUDE.md, „Legal").
 */
import {
  LAND_DUTY_DE,
  LAND_ROW_DE,
  RECHTSLAGE_ANCHOR,
  RECHTSLAGE_BUND,
  RECHTSLAGE_LAENDER,
  RECHTSLAGE_LAENDER_ALL,
  RECHTSLAGE_NOT_COVERED,
  RECHTSLAGE_READ_ON,
  RECHTSLAGE_VORLAGE_TEXTS,
  laenderByDuty,
  type LandRow,
} from '#shared/utils/rechtslage'
import { DATEN_BACK_DE, DATEN_TITLE_DE } from '#shared/utils/daten'
import { ABSTIMMEN_COLUMNS, BEGEHREN_COLUMNS, VOLKSRECHTE_DE, VOLKSRECHTE_LAENDER, VOLKSRECHTE_READ_ON, type VolksrechteLand } from '#shared/utils/volksrechte'
import { formatDateDe } from '#shared/utils/format'

usePageSeo({
  title: DATEN_TITLE_DE.rechtslage,
  description:
    'Was Verfassung und Gesetz über die Begutachtung eines Entwurfs sagen: ob es eine geben muss, wer Stellung nehmen kann, wie lang die Frist ist. Für den Bund und die neun Länder.',
})

const readOn = formatDateDe(RECHTSLAGE_READ_ON)
const volksrechteReadOn = formatDateDe(VOLKSRECHTE_READ_ON)
const begehren = (row: VolksrechteLand) => row.begehren
const abstimmen = (row: VolksrechteLand) => row.abstimmen
const byDuty = laenderByDuty()

/** The rows a Land's block shows, in `LAND_ROW_DE`'s order; a Land without any shows its note alone. */
const ROWS = (Object.keys(LAND_ROW_DE) as (keyof typeof LAND_ROW_DE)[]).filter((k): k is LandRow => k !== 'basis')
</script>

<template>
  <div class="mx-auto w-full max-w-2xl">
    <BackLink :to="DATEN_BACK_DE.to" :label="DATEN_BACK_DE.label" />
    <h1 class="page-title">
      {{ DATEN_TITLE_DE.rechtslage }}
    </h1>
    <p class="mt-3 leading-relaxed text-ink-secondary">
      Was Verfassung und Gesetz über die Begutachtung eines Entwurfs sagen: ob
      es eine geben muss, wer Stellung nehmen kann, wie lang die Frist ist und
      was folgt, wenn sie unterbleibt, soweit die Texte es regeln. Für den
      Bund und die neun Länder, am {{ readOn }} an den Quellen gelesen, die
      meisten im Rechtsinformationssystem. Was die Quellen zu jedem Schritt
      veröffentlichen, steht unter
      <NuxtLink to="/datenlage" class="link-inline">Datenlage</NuxtLink>.
      Dazu, wie Menschen in jedem Land selbst ein Gesetz verlangen oder über
      eines abstimmen können.
    </p>

    <ProseSection :id="RECHTSLAGE_ANCHOR.bund" heading="Bund" first>
      <p>{{ RECHTSLAGE_BUND.summary }}</p>
      <p class="mt-1 text-sm text-ink-secondary">
        <template v-for="(source, i) in RECHTSLAGE_BUND.summarySources" :key="source.href"><template v-if="i">, </template><ExternalLink :href="source.href" class="link-muted">{{ source.label }}</ExternalLink></template>
      </p>
      <LawFactList class="mt-4" :facts="RECHTSLAGE_BUND.facts" />

      <!-- `/zahlen`'s Maßstab „Kein allgemeiner" links here: the absence of
           a general rule carries what was read (`docs/decisions/framing.md`). -->
      <section :id="RECHTSLAGE_ANCHOR.vorlage" aria-labelledby="vorlage-heading" class="mt-8 scroll-mt-6">
        <h3 id="vorlage-heading" class="text-lg font-semibold text-ink">{{ RECHTSLAGE_BUND.vorlage.heading }}</h3>
        <p class="mt-2">{{ RECHTSLAGE_BUND.vorlage.text }}</p>
        <p class="mt-2">{{ RECHTSLAGE_BUND.vorlage.read }}</p>
        <ul class="mt-2 list-none space-y-1 pl-0 text-sm">
          <li v-for="text in RECHTSLAGE_VORLAGE_TEXTS" :key="text.href">
            <ExternalLink :href="text.href" class="link-inline">{{ text.label }}</ExternalLink>
          </li>
        </ul>
      </section>
      <SectionCredits :sources="[]" :marked="false" own="Zusammenfassung" :as-of="readOn" />
    </ProseSection>

    <ProseSection :id="RECHTSLAGE_ANCHOR.laender" heading="Länder">
      <p>
        Jedes Land regelt die Begutachtung seiner Entwürfe selbst, die meisten
        in der Landesverfassung. Ob sie für Gesetzesentwürfe der
        Landesregierung vorgeschrieben ist:
      </p>
      <dl class="mt-4 space-y-3 text-sm">
        <div v-for="group in byDuty" :key="group.duty">
          <dt class="font-medium text-ink">{{ LAND_DUTY_DE[group.duty] }}</dt>
          <dd class="mt-0.5">
            <template v-for="(l, i) in group.laender" :key="l.land"><template v-if="i">, </template><a :href="`#${l.id}`" class="link-inline">{{ l.name }}</a></template>
          </dd>
        </div>
      </dl>

      <p class="mt-6">Dazu gilt für alle neun Länder:</p>
      <LawFactList class="mt-2" :facts="RECHTSLAGE_LAENDER_ALL" />

      <div class="mt-8 space-y-10">
        <section
          v-for="l in RECHTSLAGE_LAENDER"
          :id="l.id"
          :key="l.land"
          :aria-labelledby="`${l.id}-heading`"
          class="scroll-mt-6"
        >
          <h3 :id="`${l.id}-heading`" class="text-lg font-semibold text-ink">{{ l.name }}</h3>
          <p class="mt-1 text-sm font-medium text-ink">{{ LAND_DUTY_DE[l.duty] }}</p>
          <p v-if="l.note" class="mt-1 text-sm leading-relaxed text-ink-secondary">{{ l.note }}</p>
          <dl class="mt-3 divide-y divide-hairline border-y border-hairline text-sm">
            <template v-for="row in ROWS" :key="row">
              <div v-if="l.rows[row]" class="py-2 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-x-4">
                <dt class="text-ink-secondary">{{ LAND_ROW_DE[row] }}</dt>
                <dd class="mt-0.5 text-ink sm:mt-0">{{ l.rows[row] }}</dd>
              </div>
            </template>
            <div class="py-2 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-x-4">
              <dt class="text-ink-secondary">{{ LAND_ROW_DE.basis }}</dt>
              <dd class="mt-0.5 sm:mt-0">
                <span v-for="text in l.basis" :key="text.href" class="block">
                  <ExternalLink :href="text.href" class="link-inline">{{ text.label }}</ExternalLink>
                </span>
              </dd>
            </div>
          </dl>
        </section>
      </div>
      <SectionCredits :sources="[]" :marked="false" own="Zusammenfassung" :as-of="readOn" />
    </ProseSection>

    <!-- 04.12.2026 (`shared/utils/volksrechte.ts`): two tables, one per
         question a reader has, the bases per Land under them. -->
    <ProseSection :id="RECHTSLAGE_ANCHOR.volksrechte" :heading="VOLKSRECHTE_DE.heading">
      <p>
        {{ VOLKSRECHTE_DE.intro }}<NuxtLink :to="VOLKSRECHTE_DE.introLink.to" class="link-inline">{{ VOLKSRECHTE_DE.introLink.label }}</NuxtLink>{{ VOLKSRECHTE_DE.introAfter }}
      </p>

      <h3 class="mt-8 text-lg font-semibold text-ink">{{ VOLKSRECHTE_DE.begehren.heading }}</h3>
      <VolksrechteTable class="mt-3" :caption="VOLKSRECHTE_DE.begehren.caption" :columns="BEGEHREN_COLUMNS" :rows="VOLKSRECHTE_LAENDER" :cells="begehren" />

      <h3 class="mt-8 text-lg font-semibold text-ink">{{ VOLKSRECHTE_DE.abstimmen.heading }}</h3>
      <VolksrechteTable class="mt-3" :caption="VOLKSRECHTE_DE.abstimmen.caption" :columns="ABSTIMMEN_COLUMNS" :rows="VOLKSRECHTE_LAENDER" :cells="abstimmen" />

      <h3 class="mt-8 text-lg font-semibold text-ink">{{ VOLKSRECHTE_DE.basisHeading }}</h3>
      <dl class="mt-3 divide-y divide-hairline border-y border-hairline text-sm">
        <div v-for="row in VOLKSRECHTE_LAENDER" :key="row.land" class="py-2 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-x-4">
          <dt class="text-ink-secondary">{{ row.name }}</dt>
          <dd class="mt-0.5 sm:mt-0">
            <span v-for="text in row.basis" :key="text.href" class="block">
              <ExternalLink :href="text.href" class="link-inline">{{ text.label }}</ExternalLink>
            </span>
          </dd>
        </div>
      </dl>
      <SectionCredits :sources="[]" :marked="false" own="Zusammenfassung" :as-of="volksrechteReadOn" />
    </ProseSection>

    <ProseSection id="grenzen" heading="Was diese Seite nicht sagt">
      <ul class="mt-2 list-disc space-y-2 pl-5">
        <li v-for="line in RECHTSLAGE_NOT_COVERED" :key="line.text">
          {{ line.text }}<NuxtLink v-if="line.link" :to="line.link.to" class="link-inline">{{ line.link.label }}</NuxtLink>{{ line.after }}
        </li>
      </ul>
    </ProseSection>
  </div>
</template>
