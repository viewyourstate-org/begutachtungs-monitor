<script setup lang="ts">
/**
 * Rechtslage (29.11.2026): what constitution and law require of a
 * Begutachtung, for the Bund and the nine Länder, and since 04.12.2026 how
 * people in each Land can demand a law or vote on one. The facts are
 * `shared/utils/rechtslage.ts` and `shared/utils/volksrechte.ts`; this page
 * only lays them out.
 *
 * Split from `/datenlage`, where the legal question stood as one step of
 * the by-step view („Begutachtung vorgeschrieben"), one row among eleven
 * sources: a reader who followed „Rechtslage" from `/zahlen` or `/wege`
 * landed in the middle of a grid about what sources publish.
 *
 * TWO COMPARISON TABLES (04.12.2026, maintainer): „Begutachtung", the Bund
 * and the nine Länder as rows, and „Volksrechte der Länder", one way of
 * reading for the whole page: compare short answers in the table, open a
 * row for the exact wording and its sources (`RechtslageTable`). Until
 * then the Bund stood as a section of its own, the Länder grouped by
 * whether their law requires a Begutachtung, and then as nine blocks with
 * the same rows; a reader had to scroll the page to set one Land's Frist
 * beside another's. The page is as wide as `/vision`, `/wege` and
 * `/zahlen` since (`max-w-4xl`; `max-w-2xl` until then), so a table holds
 * six columns before it stacks. The anchors the other pages link
 * (`#bund`, a Land's slug, `#vorlage`, `#laender`) open their row or land
 * on the section.
 *
 * Descriptive, never grading: the Länder in the alphabet's order, the
 * texts' own words in quotation marks, and what follows from a missing
 * Begutachtung only as the text says it. A statement in law changes only
 * with the maintainer's decision (CLAUDE.md, „Legal").
 */
import {
  BEGUTACHTUNG_COLUMNS,
  BEGUTACHTUNG_DE,
  BEGUTACHTUNG_MARKS,
  LAND_DUTY_DE,
  LAND_ROW_DE,
  RECHTSLAGE_ANCHOR,
  RECHTSLAGE_BUND,
  RECHTSLAGE_LAENDER,
  RECHTSLAGE_LAENDER_ALL,
  RECHTSLAGE_MUTED,
  RECHTSLAGE_READ_ON,
  RECHTSLAGE_VORLAGE_TEXTS,
  begutachtungRows,
  type BegutachtungColumn,
  type LandRow,
} from '#shared/utils/rechtslage'
import { DATEN_BACK_DE, DATEN_TITLE_DE } from '#shared/utils/daten'
import { VOLKSRECHTE_COLUMNS, VOLKSRECHTE_DE, VOLKSRECHTE_MARKS, VOLKSRECHTE_READ_ON, volksrechteFull, volksrechteRowId, volksrechteRows, type VolksrechteColumn } from '#shared/utils/volksrechte'
import { formatDateDe } from '#shared/utils/format'
import { risSource } from '#shared/utils/provenance'
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { VISION_GAPS_PATH, VISION_OVERVIEW_PATH } from '#shared/utils/visionAddress'
import type { LinkRowItem } from '~/utils/linkRow'
import { rechtslageRowLink } from '~/utils/rechtslageTable'

usePageSeo({
  title: DATEN_TITLE_DE.rechtslage,
  description:
    'Was Verfassung und Gesetz über die Begutachtung eines Entwurfs sagen: ob es eine geben muss, wer Stellung nehmen kann, wie lang die Frist ist. Und wie Menschen selbst ein Gesetz verlangen oder über eines abstimmen können. Für den Bund und die neun Länder.',
})

/**
 * Both tables were read at the RIS (CC BY 4.0), so each credit line names it
 * (branch review, 04.12.2026): the lede that said „die meisten im
 * Rechtsinformationssystem" went the same day, and the lines credited no
 * one. Parliament's Fachdossier, which the Bund's row quotes, is linked
 * there as a quotation and not credited as data.
 */
const CREDITS = [risSource('Verfassungen und Gesetze')]

const route = useRoute()
const readOn = formatDateDe(RECHTSLAGE_READ_ON)
const volksrechteReadOn = formatDateDe(VOLKSRECHTE_READ_ON)

const BEGUTACHTUNG_ROWS = begutachtungRows()
const VOLKSRECHTE_ROWS = volksrechteRows()
/** A Begutachtung row's id → its Volksrechte row, and back: the same Bund or Land in the other table. */
const VOLKSRECHTE_OF = new Map([[RECHTSLAGE_ANCHOR.bund, volksrechteRowId('bund')], ...RECHTSLAGE_LAENDER.map((l) => [l.id, volksrechteRowId(l.land)] as [string, string])])
const BEGUTACHTUNG_OF = new Map([...VOLKSRECHTE_OF].map(([b, v]) => [v, b]))

/** The link from a Land's opened row to the strip at the table's foot, named by what the strip holds. */
const ALL_LAENDER_POINTER = `${BEGUTACHTUNG_DE.allLaender}: ${RECHTSLAGE_LAENDER_ALL.map((f) => f.label).join(', ')}`

/** The ways on at the foot of an opened Begutachtung row: what holds for all nine (a Land's row only), then the same row among the Volksrechte. */
function begutachtungRowLinks(row: { id: string; name: string; data?: unknown }): LinkRowItem[] {
  const other: LinkRowItem = { label: `${BEGUTACHTUNG_DE.otherTable}: ${row.name}`, to: rechtslageRowLink(route.query, VOLKSRECHTE_OF.get(row.id)!) }
  return row.data ? [{ label: ALL_LAENDER_POINTER, href: `#${RECHTSLAGE_ANCHOR.alleLaender}` }, other] : [other]
}

/** The ways on at the foot of an opened Volksrechte row: the Bund's Anliegen (the Bund's row only), then the same row in „Begutachtung". */
function volksrechteRowLinks(row: { id: string; name: string }): LinkRowItem[] {
  const other: LinkRowItem = { label: `${VOLKSRECHTE_DE.otherTable}: ${row.name}`, to: rechtslageRowLink(route.query, BEGUTACHTUNG_OF.get(row.id)!) }
  return row.id === volksrechteRowId('bund') ? [{ label: VOLKSRECHTE_DE.anliegen.label, to: VOLKSRECHTE_DE.anliegen.to }, other] : [other]
}

/** The rows a Land's opened row shows, in `LAND_ROW_DE`'s order; a Land without any shows its note alone. */
const ROWS = (Object.keys(LAND_ROW_DE) as (keyof typeof LAND_ROW_DE)[]).filter((k): k is LandRow => k !== 'basis')

/*
 * Column widths (measured 04.12.2026 in Chrome at the page's 894 px sheet):
 * each column as wide as its longest word plus padding, so „vorgeschrieben",
 * „6 Wochen", „nicht geregelt" and „Landesgesetzblatt" stand whole, and the
 * column left out takes the rest. „Begutachtung"'s first three columns hold
 * marks since 04.12.2026 (`BEGUTACHTUNG_MARKS`) and need little; the room
 * went to „Wer Stellung nehmen kann", where a mark stands beside
 * „Landesbürgerinnen und -bürger". In percent of the table, not rem, so the sum
 * never exceeds the sheet between 44rem and 56rem, where a fixed width
 * would push the table past the frame that clips it. Compounds that must
 * still break carry a soft hyphen at their joint (`SHORT_COMMITTEE`,
 * `VOLKSRECHTE_COLUMNS`).
 */
const BEGUTACHTUNG_WIDTHS: Partial<Record<BegutachtungColumn, string>> = {
  laws: 'w-[12%]',
  ordinances: 'w-[12%]',
  motions: 'w-[14.2%]',
  who: 'w-[19.2%]',
  frist: 'w-[10.5%]',
}
const VOLKSRECHTE_WIDTHS: Partial<Record<VolksrechteColumn, string>> = {
  wer: 'w-[11.2%]',
  unterschreiben: 'w-[13%]',
  folge: 'w-[14.3%]',
  ergebnis: 'w-[16.3%]',
  volksabstimmung: 'w-[13%]',
}
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <BackLink :to="DATEN_BACK_DE.to" :label="DATEN_BACK_DE.label" />
    <h1 class="page-title">
      {{ DATEN_TITLE_DE.rechtslage }}
    </h1>
    <!-- 04.12.2026: the reading date and the sources stand at each table's credit line and in each opened row, not here. -->
    <p class="mt-3 leading-relaxed text-ink-secondary">
      Was Verfassung und Gesetz über die Begutachtung eines Entwurfs sagen,
      und wie Menschen selbst ein Gesetz verlangen oder über eines abstimmen
      können. Was der Bund und die Länder zu einem Gesetzesentwurf
      veröffentlichen, steht unter
      <NuxtLink :to="VISION_OVERVIEW_PATH" class="link-inline">{{ PAGE_NAME_DE[VISION_GAPS_PATH] }}</NuxtLink>.
    </p>

    <ProseSection :id="RECHTSLAGE_ANCHOR.begutachtung" :former-id="RECHTSLAGE_ANCHOR.laender" :heading="BEGUTACHTUNG_DE.heading" first>
      <RechtslageTable
        class="mt-4"
        :caption="BEGUTACHTUNG_DE.caption"
        :row-header="BEGUTACHTUNG_DE.rowHeader"
        :columns="BEGUTACHTUNG_COLUMNS"
        :rows="BEGUTACHTUNG_ROWS"
        :legend="BEGUTACHTUNG_DE.legend"
        :marks="BEGUTACHTUNG_MARKS"
        :widths="BEGUTACHTUNG_WIDTHS"
        :muted="RECHTSLAGE_MUTED"
      >
        <template #detail="{ row }">
          <!-- The Bund: its summary, every fact with its source, and the Vorlage question, which `/zahlen`'s Maßstab „Kein allgemeiner" links (`#vorlage`): the absence of a general rule carries what was read (`docs/decisions/framing.md`). -->
          <template v-if="row.id === RECHTSLAGE_ANCHOR.bund">
            <p class="text-ink">{{ RECHTSLAGE_BUND.summary }}</p>
            <p class="mt-1 text-ink-secondary">
              <template v-for="(source, i) in RECHTSLAGE_BUND.summarySources" :key="source.href"><template v-if="i">, </template><ExternalLink :href="source.href" class="link-muted">{{ source.label }}</ExternalLink></template>
            </p>
            <LawFactList class="mt-3" :facts="RECHTSLAGE_BUND.facts" />
            <section :id="RECHTSLAGE_ANCHOR.vorlage" aria-labelledby="vorlage-heading" class="mt-5 scroll-mt-24">
              <h3 id="vorlage-heading" class="font-semibold text-ink">{{ RECHTSLAGE_BUND.vorlage.heading }}</h3>
              <p class="mt-1 text-ink">{{ RECHTSLAGE_BUND.vorlage.text }}</p>
              <p class="mt-1 text-ink">{{ RECHTSLAGE_BUND.vorlage.read }}</p>
              <ul class="mt-1 list-none space-y-1 pl-0">
                <li v-for="text in RECHTSLAGE_VORLAGE_TEXTS" :key="text.href">
                  <ExternalLink :href="text.href" class="link-inline">{{ text.label }}</ExternalLink>
                </li>
              </ul>
            </section>
          </template>
          <!-- A Land: its state, the note where the state alone would mislead, every row in full, and the texts. -->
          <template v-else-if="row.data">
            <p class="font-medium text-ink">{{ LAND_DUTY_DE[row.data.duty] }}</p>
            <p v-if="row.data.note" class="mt-1 leading-relaxed text-ink-secondary">{{ row.data.note }}</p>
            <dl class="mt-2 divide-y divide-hairline border-y border-hairline">
              <template v-for="key in ROWS" :key="key">
                <div v-if="row.data.rows[key]" class="py-2 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-x-4">
                  <dt class="text-ink-secondary">{{ LAND_ROW_DE[key] }}</dt>
                  <dd class="mt-0.5 text-ink sm:mt-0">{{ row.data.rows[key] }}</dd>
                </div>
              </template>
              <div class="py-2 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-x-4">
                <dt class="text-ink-secondary">{{ LAND_ROW_DE.basis }}</dt>
                <dd class="mt-0.5 sm:mt-0">
                  <span v-for="text in row.data.basis" :key="text.href" class="block">
                    <ExternalLink :href="text.href" class="link-inline">{{ text.label }}</ExternalLink>
                  </span>
                </dd>
              </div>
            </dl>
          </template>
          <!-- A Land's row points to what holds for all nine at the table's foot, so a reader who opens one Land sees that there is more, without the text nine times.
               The opened row's ways on: one line of quiet links set apart by a gap, as every opened row's (11.12.2026, docs/decisions/ui.md). -->
          <LinkRow class="mt-3" :links="begutachtungRowLinks(row)" />
        </template>
        <!-- What all nine Länder must do, once, in the table's sheet (04.12.2026; under the table until then, where it read as a section of its own). -->
        <template #foot>
          <h3 :id="RECHTSLAGE_ANCHOR.alleLaender" class="scroll-mt-24 font-medium text-ink">{{ BEGUTACHTUNG_DE.allLaender }}</h3>
          <LawFactList class="mt-1" :facts="RECHTSLAGE_LAENDER_ALL" flush />
        </template>
      </RechtslageTable>

      <SectionCredits :sources="CREDITS" :marked="false" own="Zusammenfassung" :as-of="readOn">
        <template #method>
          <MethodRechtslageBegutachtung />
        </template>
      </SectionCredits>
    </ProseSection>

    <!-- 04.12.2026 (`shared/utils/volksrechte.ts`): one table, its columns in two groups; a row opens to its texts. -->
    <ProseSection :id="RECHTSLAGE_ANCHOR.volksrechte" :heading="VOLKSRECHTE_DE.heading">
      <p>
        <template v-for="(part, i) in VOLKSRECHTE_DE.intro" :key="i"><NuxtLink v-if="'to' in part" :to="part.to" class="link-inline">{{ part.text }}</NuxtLink><template v-else>{{ part.text }}</template></template>
      </p>
      <RechtslageTable
        class="mt-4"
        :caption="VOLKSRECHTE_DE.caption"
        :row-header="VOLKSRECHTE_DE.rowHeader"
        :columns="VOLKSRECHTE_COLUMNS"
        :rows="VOLKSRECHTE_ROWS"
        :legend="VOLKSRECHTE_DE.legend"
        :marks="VOLKSRECHTE_MARKS"
        :widths="VOLKSRECHTE_WIDTHS"
        :muted="RECHTSLAGE_MUTED"
      >
        <!-- Every answer in full under its column's longer name, the texts, and the same Bund or Land in „Begutachtung"; the Bund's row leads to its Anliegen too. -->
        <template #detail="{ row }">
          <!-- No line above the list: the opened row's own line stands right over it (maintainer, 04.12.2026). -->
          <dl class="divide-y divide-hairline border-b border-hairline">
            <div v-for="col in VOLKSRECHTE_COLUMNS" :key="col.key" class="py-2 sm:grid sm:grid-cols-[14rem_1fr] sm:gap-x-4">
              <dt class="text-ink-secondary">{{ col.detail }}</dt>
              <dd class="mt-0.5 text-ink sm:mt-0">{{ volksrechteFull(row.data)[col.key] }}</dd>
            </div>
            <div class="py-2 sm:grid sm:grid-cols-[14rem_1fr] sm:gap-x-4">
              <dt class="text-ink-secondary">{{ VOLKSRECHTE_DE.basisHeading }}</dt>
              <dd class="mt-0.5 sm:mt-0">
                <span v-for="text in row.data.basis" :key="text.href" class="block">
                  <ExternalLink :href="text.href" class="link-inline">{{ text.label }}</ExternalLink>
                </span>
              </dd>
            </div>
          </dl>
          <!-- The opened row's ways on, as in the table above. -->
          <LinkRow class="mt-3" :links="volksrechteRowLinks(row)" />
        </template>
      </RechtslageTable>
      <!-- Below the sheet, not in its foot: the foot says what holds for every row, and this is what the table leaves out (maintainer). -->
      <GapNote kind="outOfScope" as="p" class="text-sm">
        {{ VOLKSRECHTE_DE.notFollowed.text }}<NuxtLink :to="VOLKSRECHTE_DE.notFollowed.link.to" class="link-inline">{{ VOLKSRECHTE_DE.notFollowed.link.text }}</NuxtLink>{{ VOLKSRECHTE_DE.notFollowed.after }}
      </GapNote>
      <SectionCredits :sources="CREDITS" :marked="false" own="Zusammenfassung" :as-of="volksrechteReadOn">
        <template #method>
          <MethodRechtslageVolksrechte />
        </template>
      </SectionCredits>
    </ProseSection>
  </div>
</template>
