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
 * THREE SHEETS, ONE COMPONENT (`DatenlageMatrix`,
 * `shared/utils/datenlageSheet.ts`): „Entwürfe von Bund und Ländern",
 * „Entwürfe der EU" and „Anliegen", one table per procedure. Rows are who
 * publishes, under level bars (the Bund and the nine Länder in the
 * overview), columns the procedure's own steps under its phases, a mark
 * per cell, so where a step is thin shows at a glance. Two things open in
 * place, one at a time, from the address and rendered by the server: a
 * row (`?quelle=tirol`) to its summary and its words per step, a step's
 * column (`?schritt=frist`) to every source's words for it; every id is
 * unique across the three sheets. A bare `#tirol` lands on the row,
 * closed; old anchors land on their sheet (`formerId`), an old `?ansicht=`
 * is ignored. What the marks mean and what the steps ask are two folds
 * under each sheet's legend (the drafts' `#angaben` and `#schritte`). Every figure stands
 * at its cell, the needs of the text comparison in the panel of their
 * step. The page is as wide as `/wege` and `/zahlen` (`max-w-4xl`,
 * maintainer, 03.12.2026), so ten step columns keep room for their heads.
 * The rules and their reasons: `docs/decisions/ui.md`.
 *
 * States ride on words and shapes, never on colour: blue is for what a
 * reader can do, yellow is the highlighter, and neither means a state.
 */

import { DATENLAGE_MATRIX_DE } from '#shared/utils/datenlage'
import { DATENLAGE_ANLIEGEN_DE, DATENLAGE_ANLIEGEN_SHEET } from '#shared/utils/datenlageAnliegen'
import { DATENLAGE_EU_DE, DATENLAGE_EU_SHEET } from '#shared/utils/datenlageEu'
import { DATENLAGE_ANLIEGEN_CHECKED_ON, DATENLAGE_DRAFT_SHEET, DATENLAGE_SHEETS, DATENLAGE_SHEETS_CHECKED_ON, datenlageSheetsOpenFromQuery } from '#shared/utils/datenlageSheet'
import { DATEN_BACK_DE, DATEN_TITLE_DE } from '#shared/utils/daten'
import { formatDateDe } from '#shared/utils/format'
import { RECHTSLAGE_PATH } from '#shared/utils/rechtslage'

usePageSeo({
  title: DATEN_TITLE_DE.datenlage,
  description:
    'Was die EU, der Bund und die neun Länder zu den Schritten veröffentlichen, die der Monitor verfolgt – und wo etwas fehlt, ob die Quelle es nicht veröffentlicht oder der Monitor es nicht liest.',
})

const route = useRoute()

/** What stands open on the page, from `?quelle=` or `?schritt=` (the row wins), in any of the three sheets; an unknown value opens nothing. */
const open = computed(() => datenlageSheetsOpenFromQuery(route.query, DATENLAGE_SHEETS))
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <BackLink :to="DATEN_BACK_DE.to" :label="DATEN_BACK_DE.label" />
    <h1 class="page-title">
      {{ DATEN_TITLE_DE.datenlage }}
    </h1>
    <p class="mt-3 leading-relaxed text-ink-secondary">
      Was die EU, der Bund und die neun Länder zu den Schritten
      veröffentlichen, die der Monitor verfolgt. Wo etwas fehlt, steht dabei, warum – und ob die Quelle
      es nicht veröffentlicht oder der Monitor es nicht liest.
    </p>
    <!-- The legal question has a page of its own (29.11.2026). An old link
         to `#begutachtung-vorgeschrieben` opens this page at its top (old
         anchors are not mapped, `docs/decisions/foundations.md`), where this
         sentence points there. -->
    <p class="mt-3 leading-relaxed text-ink-secondary">
      Ob Verfassung oder Gesetz eine Begutachtung vorschreiben, steht unter
      <NuxtLink :to="RECHTSLAGE_PATH" class="link-inline">{{ DATEN_TITLE_DE.rechtslage }}</NuxtLink>.
    </p>

    <!-- The overview: the matrix on a white sheet, and under it whose
         summary the cells are. Why the EU is no row needs no sentence: its
         own table follows as the next section (maintainer, 04.12.2026). Old
         anchors of the sections it absorbed land here. -->
    <ProseSection id="uebersicht" :heading="DATENLAGE_MATRIX_DE.heading" :former-id="DATENLAGE_OVERVIEW_FORMER_IDS" first>
      <TableFrame class="mt-4">
        <DatenlageMatrix
          :sheet="DATENLAGE_DRAFT_SHEET"
          :open-source="open.source"
          :open-step="open.step"
        />
      </TableFrame>
      <!-- What a source publishes is the monitor's summary (30.11.2026), so
           the line says whose it is, of which day, and where to report an
           error, as `/rechtslage` does under its sections. A Land that is
           sent this page finds it here. -->
      <SectionCredits :sources="[]" :marked="false" own="Zusammenfassung" :as-of="formatDateDe(DATENLAGE_CHECKED_ON)" />
    </ProseSection>

    <!-- The two other procedures, each a sheet of its own in the matrix's
         grammar: the EU's drafts and the Anliegen. Each opens with its
         table, as the overview does: their own steps show that they walk
         none of the steps above (maintainer, 04.12.2026).
         Under the Anliegen what its Länder rows are and of which day. Under
         each the overview's credit line, with the day its cells were held
         against the code and the memos, and so a way to report an error (a
         first reader's test, 04.12.2026). -->
    <ProseSection :id="DATENLAGE_EU_DE.id" :heading="DATENLAGE_EU_DE.heading" :former-id="DATENLAGE_EU_DE.formerId">
      <TableFrame class="mt-4">
        <DatenlageMatrix :sheet="DATENLAGE_EU_SHEET" :open-source="open.source" :open-step="open.step" />
      </TableFrame>
      <SectionCredits :sources="[]" :marked="false" own="Zusammenfassung" :as-of="formatDateDe(DATENLAGE_SHEETS_CHECKED_ON)" />
    </ProseSection>

    <ProseSection :id="DATENLAGE_ANLIEGEN_DE.id" :heading="DATENLAGE_ANLIEGEN_DE.heading">
      <TableFrame class="mt-4">
        <DatenlageMatrix :sheet="DATENLAGE_ANLIEGEN_SHEET" :open-source="open.source" :open-step="open.step" />
      </TableFrame>
      <p class="text-sm text-ink-secondary">
        {{ DATENLAGE_ANLIEGEN_DE.note }}
      </p>
      <SectionCredits :sources="[]" :marked="false" own="Zusammenfassung" :as-of="formatDateDe(DATENLAGE_ANLIEGEN_CHECKED_ON)" />
    </ProseSection>
  </div>
</template>
