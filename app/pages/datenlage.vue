<script setup lang="ts">
/**
 * Datenlage (14.11.2026): what the EU, the Bund and each Land publish for
 * each step of following a law, and the reason where something is missing.
 * The facts are `shared/utils/datenlage.ts`; this page only lays them out.
 *
 * Two readers. Someone who wonders why a draft page shows a gap, and a Land
 * the maintainer sends the link to — `/datenlage?quelle=tirol#tirol` — so it
 * sees its own state, the other Länder's, and what would close a gap. So the
 * page describes and never grades: no totals, no order but the levels and
 * the alphabet, and every missing piece says in words whether the source
 * does not publish it or the monitor does not read it yet. Only the first
 * is the source's.
 *
 * THE OVERVIEW IS A MATRIX (03.12.2026, `DatenlageMatrix`): the Bund and
 * the nine Länder down the page under their levels' bars, the steps across
 * under their phases, a mark per cell, so where a step is thin shows at a
 * glance. Turned the same day, sources down and steps across, because
 * sources grow and steps do not. Two things open in place, one at a time,
 * from the address and rendered by the server: a source's row
 * (`?quelle=tirol`) to its summary and its words per step, a step's column
 * (`?schritt=frist`) to every source's words for it. The section „Nach
 * Quelle" said the words per source a second time and went: opening a row
 * is opening a source. A bare `#tirol` lands on the row, closed; the old
 * section's `#nach-quelle` on the overview, the EU's old block `#eu` on
 * „Gesetzgebung der EU" (`formerId`). The EU is no row, its lawmaking
 * walks other steps, which the line under the sheet says. What the states
 * mean and what the steps ask are two folds under the matrix's legend, on
 * the sheet (`#angaben`, a section of its own until 03.12.2026;
 * `#schritte`). The two views in `?ansicht=` the matrix replaced made a
 * reader read the cells to see their pattern; an old `?ansicht=` is
 * ignored.
 *
 * TWO TABLES OF THE COUNT (03.12.2026) stand under the overview: what the
 * monitor finds itself where a source names nothing, and what a source
 * takes offline again, read from the dated count of the monitor's own lists
 * (`shared/data/datenlage.json`, `DatenlageTable`).
 *
 * EVERY FIGURE WHERE ITS MARK IS (03.12.2026): the measured figures stand
 * in the opened source and the opened step, the needs of the text
 * comparison in the panel of their step. The page ends with the matrix, the
 * two tables and the object blocks; the sections „Gemessen" and „Was der
 * Textvergleich bräuchte" went, and their anchors land on the overview.
 *
 * States ride on words and shapes, never on colour: blue is for what a
 * reader can do, yellow is the highlighter, and neither means a state.
 */
import {
  DATENLAGE_CHECKED_ON,
  DATENLAGE_EU,
  DATENLAGE_LEVEL_GROUPS,
  DATENLAGE_OBJECT_DE,
  DATENLAGE_OBJECTS,
  DATENLAGE_OVERVIEW_FORMER_IDS,
  DATENLAGE_PHASES,
  DATENLAGE_STEPS,
  datenlageCountDateDe,
  datenlageErschlossen,
  datenlageEuNote,
  datenlageOpenFromQuery,
  datenlageVerschwindet,
  type DatenlageTable,
} from '#shared/utils/datenlage'
import { DATEN_BACK_DE, DATEN_TITLE_DE } from '#shared/utils/daten'
import { formatDateDe } from '#shared/utils/format'
import { RECHTSLAGE_PATH } from '#shared/utils/rechtslage'

usePageSeo({
  title: DATEN_TITLE_DE.datenlage,
  description:
    'Was die EU, der Bund und die neun Länder zu den Schritten veröffentlichen, die der Monitor verfolgt – und wo etwas fehlt, ob die Quelle es nicht veröffentlicht oder der Monitor es noch nicht liest.',
})

const route = useRoute()

/** What stands open in the matrix, from `?quelle=` or `?schritt=` (the source wins); an unknown value opens nothing. */
const open = computed(() => datenlageOpenFromQuery(route.query))

/** Why the EU is no row, its block's name a link. */
const euNote = datenlageEuNote()

/** The two tables of the count, in the page's order. */
const countTables: DatenlageTable<string>[] = [datenlageErschlossen(), datenlageVerschwindet()]
</script>

<template>
  <div class="mx-auto w-full max-w-2xl">
    <BackLink :to="DATEN_BACK_DE.to" :label="DATEN_BACK_DE.label" />
    <h1 class="page-title">
      {{ DATEN_TITLE_DE.datenlage }}
    </h1>
    <p class="mt-3 leading-relaxed text-ink-secondary">
      Was die EU, der Bund und die neun Länder zu den Schritten
      veröffentlichen, die der Monitor verfolgt. Wo etwas fehlt, steht dabei, warum – und ob die Quelle
      es nicht veröffentlicht oder der Monitor es noch nicht liest.
    </p>
    <!-- 29.11.2026: the legal question left the grid for a page of its own.
         An old link to `#begutachtung-vorgeschrieben` opens this page at
         its top (old anchors are not mapped, `docs/decisions/foundations.md`),
         where this sentence says where it went. -->
    <p class="mt-3 leading-relaxed text-ink-secondary">
      Ob Verfassung oder Gesetz eine Begutachtung vorschreiben, steht unter
      <NuxtLink :to="RECHTSLAGE_PATH" class="link-inline">{{ DATEN_TITLE_DE.rechtslage }}</NuxtLink>.
    </p>

    <!-- The overview (03.12.2026): the matrix on a white sheet, and under
         it why the EU is no row and whose summary the cells are. The
         sections it absorbed stood at `#nach-quelle`, `#gemessen` and
         `#vergleich-bedarf`; an old link lands here. -->
    <ProseSection id="uebersicht" heading="Quelle für Quelle, Schritt für Schritt" :former-id="DATENLAGE_OVERVIEW_FORMER_IDS" first>
      <TableFrame class="mt-4">
        <DatenlageMatrix
          :groups="DATENLAGE_LEVEL_GROUPS"
          :steps="DATENLAGE_STEPS"
          :phases="DATENLAGE_PHASES"
          :open-source="open.source"
          :open-step="open.step"
        />
      </TableFrame>
      <p class="text-sm text-ink-secondary">
        {{ euNote.before }}<NuxtLink :to="{ query: route.query, hash: `#${DATENLAGE_EU.id}` }" class="link-muted">{{ euNote.name }}</NuxtLink>{{ euNote.after }}
      </p>
      <!-- What a source publishes is the monitor's summary (30.11.2026), so
           the line says whose it is, of which day, and where to report an
           error, as `/rechtslage` does under its sections. A Land that is
           sent this page finds it here. -->
      <SectionCredits :sources="[]" :marked="false" own="Zusammenfassung" :as-of="formatDateDe(DATENLAGE_CHECKED_ON)" />
    </ProseSection>

    <!-- Two tables out of the count of the monitor's own lists (03.12.2026,
         `shared/data/datenlage.json`): the links the monitor makes itself,
         with how often they hold, and what a source takes offline again.
         No sentence above a table; the credit line says whose count and of
         which day. -->
    <ProseSection v-for="table in countTables" :id="table.id" :key="table.id" :heading="table.heading">
      <TableFrame class="mt-4">
        <DatenlageTable :caption="table.heading" :columns="table.columns" :rows="table.rows" />
      </TableFrame>
      <SectionCredits :sources="[]" :marked="false" own="Zählung" :as-of="datenlageCountDateDe()" />
    </ProseSection>

    <!-- The objects that are no drafts — the EU's lawmaking (16.11.2026)
         and the Anliegen an das Parlament (15.11.2026): no cells, but what
         is covered, from which source, and each gap with its reason, in the
         sources' grammar. Their figures stand here and not in the matrix,
         whose figures are keyed by the draft's steps, which these objects
         do not walk; the EU's second came from the list „Gemessen" when
         that went (03.12.2026). -->
    <ProseSection v-for="object in DATENLAGE_OBJECTS" :id="object.id" :key="object.id" :heading="object.name" :former-id="object.formerId">
      <p>{{ object.summary }}</p>
      <dl class="mt-4 divide-y divide-hairline border-y border-hairline text-sm">
        <div class="py-2 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-x-4">
          <dt class="text-ink-secondary">{{ DATENLAGE_OBJECT_DE.covered }}</dt>
          <dd class="mt-0.5 sm:mt-0">
            <span v-for="line in object.covered" :key="line" class="block text-ink">{{ line }}</span>
          </dd>
        </div>
        <div class="py-2 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-x-4">
          <dt class="text-ink-secondary">{{ DATENLAGE_OBJECT_DE.sources }}</dt>
          <dd class="mt-0.5 sm:mt-0">
            <span v-for="line in object.sources" :key="line" class="block text-ink">{{ line }}</span>
          </dd>
        </div>
        <div class="py-2 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-x-4">
          <dt class="text-ink-secondary">{{ DATENLAGE_OBJECT_DE.notCovered }}</dt>
          <dd class="mt-0.5 sm:mt-0">
            <ul class="list-none space-y-2 pl-0">
              <li v-for="gap in object.notCovered" :key="gap.what">
                <span class="block text-ink">{{ gap.what }}</span>
                <span class="block text-ink-secondary">{{ gap.why }}</span>
              </li>
            </ul>
          </dd>
        </div>
      </dl>
      <ul class="mt-4 list-none space-y-3 pl-0 text-sm">
        <li v-for="figure in object.figures" :key="figure.text">
          <span class="font-medium text-ink">{{ DATENLAGE_OBJECT_DE.measured }}</span>
          <span class="block text-ink-secondary">{{ figure.text }}</span>
          <span class="block text-ink-secondary">{{ figure.population }}, {{ figure.date }}</span>
        </li>
      </ul>
      <p class="mt-4 text-sm">
        <NuxtLink :to="object.link.href" class="link-inline">{{ object.link.label }}</NuxtLink>
      </p>
    </ProseSection>
  </div>
</template>
