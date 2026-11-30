<script setup lang="ts">
/**
 * Begutachtung in Zahlen (28.11.2026): the page that lays out the count of
 * the conditions for taking part — whether there was a Begutachtung, how
 * long the Frist was, whether the Regierungsvorlage came before it ended,
 * and whether it says what it took up — counted once for the period,
 * against the yardsticks official bodies set, and by ministry. The page is
 * named for the reader („Bedingungen" read as terms and conditions); the
 * count's module, record and tests keep the name of what they count, the
 * „Bedingungen" of `docs/decisions/framing.md`.
 *
 * THE FIGURES ARE NEVER TYPED HERE. Every number and every sentence that
 * carries one comes from `shared/utils/bedingungen.ts`, which reads the
 * dated record `shared/data/bedingungen.json`; this page only lays them out.
 * The one outside figure (the APA's share) stands there too, as a typed
 * constant with its source. What may be counted and how it may be worded:
 * `docs/decisions/framing.md` („A figure or a mark may be set against a
 * yardstick only if an official body set it", „The conditions for taking
 * part may be shown; what taking part achieved may not").
 *
 * SCANNED, NOT READ (28.11.2026, restyled after `/genauigkeit`). Each
 * section is a `DataSection`, whose order is the page's order: the
 * yardstick, how to read the figure, the whole once as the caption
 * (`ChartFigure`), its parts as a stacked bar with the rows as its legend
 * (`StackChart`, 29.11.2026, maintainer: name, then the count in muted ink
 * and the percentage last, so the percentages line up on the right edge;
 * rounded by largest remainder, they add up to 100), the evidence folded,
 * the credits. No sentence repeats a figure the rows show. How something was counted is the
 * section's „Methode" (`app/components/method/MethodZahlen*.vue`); the
 * closing chapter „So wurde gezählt" dissolved into them, and the page's
 * own limits went into the lede.
 *
 * TWO LISTS BY MINISTRY, ordered by the displayed name (`ministryShortDe`),
 * a row with bars per ministry (29.11.2026, maintainer's decisions on three
 * mocks; a table until then). Under „Frist" the seven week classes as small
 * upright bars (`MeterColumns`) and the median against the Regelfall; under
 * „Regierungsvorlage" the two Vorlage shares („5 von 24 · 21 %", since N
 * differs from the row's drafts); every figure with its bar. One table of
 * five columns under a two-tier head was „very dense, the headers are not
 * easy to read"; split in two it is „way easier to digest", and the head
 * of one tier stays at phone width too. The share at six weeks or more
 * went the same day: it repeated the last upright bar. In the white table
 * box, each row one link to the ministry's drafts, as a draft's row is
 * (second mock). One markup at every width; no total row and no
 * sorting control. The table of the nine early Vorlagen is a table from
 * `md` and a stacked list below, one of the two `display: none` at any
 * width, so a screen reader meets one.
 *
 * THE SECTION BY MINISTRY IS HELD BACK (30.11.2026, maintainer's decision):
 * `MINISTRIES_SECTION_LIVE`, a switch set by hand. Each ministry is sent its
 * row and has two weeks to report an error before the row is public; why,
 * and what the switch does not hide: `shared/utils/bedingungenSections.ts`.
 *
 * UNTIL THEN A MINISTRY SEES ITS OWN ROW (same day): with its key in the
 * address (`?vorschau=<key>`) the section renders with that one row, the
 * Vorlagen it shares with other ministries, and a note that says what this
 * is. The address stands in the mail to the ministry and is linked nowhere.
 * Read from the route, so the server renders it and a change of the query
 * alone (the page stays mounted) is followed.
 */
import { MINISTRIES_SECTION_LIVE, MINISTRY_PREVIEW_PARAM, previewMinistryOf, previewNoteDe } from '#shared/utils/bedingungenSections'
import { DATEN_BACK_DE, DATEN_TITLE_DE } from '#shared/utils/daten'
import type { Yardstick } from '~/components/data/YardstickFrame.vue'
import { columnsStyle, regelfallTone, type ChartColumn, type StackRow } from '~/utils/chart'
import { fristRangeDe } from '~/utils/deadlines'
import { TABLE, TABLE_BODY, TABLE_HEAD, TABLE_HEAD_CELL, TD, TH } from '~/utils/table'
import { formatDateDe } from '#shared/utils/format'
import { BEDINGUNGEN_MASSSTAB } from '#shared/utils/massstab'
import { BUND_DUTY_DE, RECHTSLAGE_ANCHOR, RECHTSLAGE_PATH } from '#shared/utils/rechtslage'
import { parliamentDocumentSource, parliamentProcedureSource, risSource, type SourceEntry } from '#shared/utils/provenance'
import {
  APA_FRIST_COUNT,
  BEDINGUNGEN,
  CHECK_DE,
  MINISTRY_FIGURES_DE,
  MINISTRY_HEAD_DE,
  MINISTRY_NOTHING_DE,
  ministryLegendDe,
  ministryRestDe,
  SHARED_REASON_DE,
  accountExampleView,
  accountMeters,
  accountScopeDe,
  accountsWholeDe,
  apaComparisonDe,
  bedingungenDescriptionDe,
  bedingungenLedeDe,
  countedLineDe,
  earlySplit,
  earlyRowsByMinistry,
  earlyTableCaptionDe,
  earlyWholeDe,
  endDiffersDe,
  examplesSummaryDe,
  passagesNoteDe,
  readAndCheckedDe,
  fristChart,
  fristExactDe,
  fristStartDe,
  fristWholeDe,
  lawRouteMeters,
  type LawRoute,
  lawsWholeDe,
  leftOutHeadDe,
  leftOutViews,
  ministriesIntroDe,
  ministryRowsByShortName,
  notInListDe,
  readingDe,
  sharedHeadDe,
  sharedViews,
  startComparedDe,
} from '#shared/utils/bedingungen'

usePageSeo({
  title: DATEN_TITLE_DE.zahlen,
  description: bedingungenDescriptionDe(),
})

const r = BEDINGUNGEN

/*
 * The yardstick of each section (`DataSection`, `YardstickFrame`). The
 * Begutachtung: our sentence on the legal position (`BUND_DUTY_DE`, the
 * words of `/rechtslage`), no single text sets it, so nothing is quoted
 * (29.11.2026); „Maßstab: keiner" was rejected, the circulars of the
 * Verfassungsdienst are a yardstick of the administration
 * (`docs/decisions/framing.md`). The Vorlage's timing (`CHECK_DE.vorlage`):
 * no text read sets it in general; the box says what is ruled in part and
 * links the texts read on `/rechtslage`, so the absence carries its proof.
 */
const YARDSTICK_LAWS: Yardstick = {
  text: `${BUND_DUTY_DE} Rundschreiben des Verfassungsdienstes setzen sie voraus.`,
  source: 'Rechtslage',
  to: `${RECHTSLAGE_PATH}#${RECHTSLAGE_ANCHOR.bund}`,
}
// The two checks a draft's Vorlage shows too: question and yardstick from
// one place (`CHECK_DE`, 29.11.2026).
const YARDSTICK_VORLAGE: Yardstick = CHECK_DE.vorlage.yardstick
const YARDSTICK_UEBERNOMMEN: Yardstick = CHECK_DE.uebernommen.yardstick

/** The list of the period's laws without a Ministerialentwurf: the Bund's laws under „Alle ohne Entwurf" at the Bundesgesetzblatt. */
const lawsWithoutLink = { path: '/entwuerfe', query: { begutachtung: 'ohne', station: 'bgbl', gp: r.gp, quellen: 'bund' } }

/*
 * The two sections whose classes make one whole, as one stacked bar each
 * (`StackChart`, 29.11.2026). One grammar for both, the station rail's:
 * the fullest class in ink, the in-between ones in grey, the class where
 * nothing took place or nothing is said hollow, the gap of the sources
 * dashed and set apart. The order is the record's (`LAW_ROUTES`,
 * `ACCOUNT_CLASS_DE`): ways and statements, never actors.
 */
const LAW_STACK: Record<LawRoute, Pick<StackRow, 'tone' | 'term' | 'apart'>> = {
  consulted: { tone: 'ink' },
  committee: { tone: 'dark', term: 'bedingungen-ausschussbegutachtung' },
  exempt: { tone: 'mid', term: 'bedingungen-budgetverfahren' },
  none: { tone: 'hollow', term: 'bedingungen-ohne-begutachtung' },
  unknown: { tone: 'dashed', term: 'bedingungen-nicht-feststellbar', apart: true },
}
const ACCOUNT_STACK: Record<string, Pick<StackRow, 'tone' | 'apart'>> = {
  k1: { tone: 'ink' },
  k2: { tone: 'dark' },
  k3: { tone: 'mid' },
  k4: { tone: 'hollow' },
  k5: { tone: 'dashed', apart: true },
}
const lawStack: StackRow[] = lawRouteMeters().map((m) => ({ ...m, ...LAW_STACK[m.key as LawRoute] }))

/*
 * THE FRIST SPLIT AT THE REGELFALL (29.11.2026, maintainer: the columns
 * read faster as zones than under a bracket alone). The columns under six
 * weeks in the light grey, the Regelfall in ink: the tones carry the
 * yardstick's own split, so the chart's clearest boundary is the official
 * one. Grey is no colour of alarm (`docs/decisions/framing.md`). Rejected
 * the same day: three zones with the median as a boundary. Its
 * light-to-dark step was the strongest in the chart and fell on our own
 * statistic, while the Regelfall's step (dark grey to ink, about 2:1) was
 * the faintest. The median keeps its dashed rule and label, no tone. The
 * ministries' small columns take the same split (`weekColumns`).
 */
const frist = fristChart()
const fristColumns: ChartColumn[] = frist.columns.map((c, week) => ({ ...c, tone: regelfallTone(week) }))
const fristSides: StackRow[] = [
  { key: 'under', ...frist.under, tone: 'mid' },
  { key: 'regelfall', ...frist.regelfall, tone: 'ink' },
]
const weekColumns = (weeks: readonly Omit<ChartColumn, 'tone'>[]): ChartColumn[] =>
  weeks.map((w, week) => ({ ...w, tone: regelfallTone(week) }))
const earlyWhole = earlyWholeDe()
/* The Frist as a span, as a draft's page writes it, so a reader sees whether the Vorlage came before it began, on its first day or while it ran. */
const split = earlySplit()
/*
 * After the end of the Frist in ink, the side the ministries' column
 * „nach Fristende im Parlament" counts; the early ones in the light grey,
 * not hollow: a Vorlage tabled early is a fact of time, not a step that
 * did not take place (`docs/decisions/framing.md`, „The label stays a
 * statement of time").
 */
const splitStack: StackRow[] = [
  { key: 'after', ...split.after, part: split.part, tone: 'ink' },
  { key: 'early', ...split.early, part: split.whole - split.part, tone: 'mid' },
]
const earlyRows = earlyRowsByMinistry().map((e) => ({ ...e, frist: fristRangeDe(e.fristStart, e.fristEnd) }))
const accounts: StackRow[] = accountMeters().map((m) => ({ ...m, ...(ACCOUNT_STACK[m.key] ?? { tone: 'mid' }) }))
const examples = r.accounts.examples.map(accountExampleView)
/* A ministry's preview of its own row (header). `previewRow` is the record's
 * row behind the key in the address, if there is one and the section is not
 * live yet; the two tables and the Vorlagen of several ministries then hold
 * that ministry alone. The Vorlagen left out name no ministry and stay whole. */
const route = useRoute()
const previewRow = computed(() => {
  const code = previewMinistryOf(route.query[MINISTRY_PREVIEW_PARAM])
  return code ? r.ministries.rows.find((row) => row.code === code) ?? null : null
})
const previewNote = computed(() => (previewRow.value ? previewNoteDe(previewRow.value.name) : null))
const showMinistries = computed(() => MINISTRIES_SECTION_LIVE || previewRow.value !== null)
/* Not for a search engine: one ministry's row is not the page (`suche.vue` does the same for a query). */
useSeoMeta({ robots: () => (previewRow.value ? 'noindex' : undefined) })

const allMinistries = ministryRowsByShortName()
const ministries = computed(() => (previewRow.value ? allMinistries.filter((m) => m.code === previewRow.value?.code) : allMinistries))
const shared = computed(() => sharedViews(r, previewRow.value?.name))
const leftOut = leftOutViews()

/* Each section names who published what it counts; the licence follows
 * from publisher and kind (`shared/utils/provenance.ts`) and stands on
 * `/quellen`, never here. The Begutachtung's own data of Parliament carries
 * no grant; its lists of the stations after it are CC BY. */
/* Each item links the publisher's list it was counted from (29.11.2026):
 * the page counts whole lists, so a reader checks a figure there, not in
 * one document. The lists themselves, not a search filtered to the
 * period: Parliament's search keeps its filter in a script, and an
 * address that relies on it cannot be checked to filter. */
const PARLIAMENT_ME_LIST = 'https://www.parlament.gv.at/recherchieren/gegenstaende/ministerialentwuerfe/'
const PARLIAMENT_RV_LIST = 'https://www.parlament.gv.at/recherchieren/gegenstaende/gesetzesinitiativen/'
const RIS_BGBL = 'https://www.ris.bka.gv.at/Bgbl-Auth/'
const RIS_BEGUT = 'https://www.ris.bka.gv.at/Begut/'
const at = (source: SourceEntry, href: string): SourceEntry => ({ ...source, href })

const MINISTERIALENTWUERFE: SourceEntry = { what: 'Ministerialentwürfe', publisher: 'parlament', terms: 'keine-lizenz', href: PARLIAMENT_ME_LIST }
const REGIERUNGSVORLAGEN = at(parliamentProcedureSource('Regierungsvorlagen'), PARLIAMENT_RV_LIST)
const BEGUTACHTUNGEN = at(risSource('Begutachtungen'), RIS_BEGUT)
const SOURCES_LAWS: SourceEntry[] = [MINISTERIALENTWUERFE, at(parliamentProcedureSource('Gesetzesvorschläge'), PARLIAMENT_RV_LIST), at(risSource('Bundesgesetzblatt'), RIS_BGBL), BEGUTACHTUNGEN]
const SOURCES_FRIST: SourceEntry[] = [MINISTERIALENTWUERFE, BEGUTACHTUNGEN]
// RIS since 29.11.2026: the table of the nine shows each Frist from its
// start, and the start is RIS's (`fristStart`), a CC BY record to be named.
const SOURCES_VORLAGE: SourceEntry[] = [MINISTERIALENTWUERFE, REGIERUNGSVORLAGEN, at(risSource('Beginn der Frist'), RIS_BEGUT)]
const SOURCES_ACCOUNTS: SourceEntry[] = [at(parliamentDocumentSource('Erläuterungen der Regierungsvorlagen', 'rv'), PARLIAMENT_RV_LIST)]
const SOURCES_MINISTRIES: SourceEntry[] = [MINISTERIALENTWUERFE, REGIERUNGSVORLAGEN, BEGUTACHTUNGEN]

/*
 * The two ministries' tables, one grid each for head and rows. On the phone
 * the name stands across the row and the two figures side by side under
 * it, so the head stays at every width and no figure repeats its label;
 * from lg the name takes the first column. From lg both tables share one
 * set of columns (`MINISTRY_COLUMNS_LG`, maintainer, 29.11.2026): the same
 * thirteen ministries stand in the same order in two boxes one under the
 * other, so name, first and second figure start at the same places and the
 * eye moves straight down from a ministry's Frist to its Vorlagen. The two
 * figure columns are equally wide, so the Vorlage shares' bars compare at
 * one length. Until then 1fr : 15rem : 9rem and 1.2 : 1 : 1, and nothing
 * lined up.
 */
const MINISTRY_COLUMNS_LG = 'lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]'
const FRIST_GRID = `grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-x-6 ${MINISTRY_COLUMNS_LG}`
const VORLAGE_GRID = `grid grid-cols-2 gap-x-6 ${MINISTRY_COLUMNS_LG}`
/* The head: sticks to the window, for the eye only (each figure names itself to a screen reader); its name cell only where the name has a column. */
/* The head's cells stretch: each name starts at the top, its info (the week ticks, a bar's legend) stands at the bottom, so names and infos each line up across the table (maintainer, 29.11.2026; bottom-aligned until then, which set wrapping names at different heights). */
const MINISTRY_HEAD = 'sticky top-0 z-10 items-stretch border-b border-hairline bg-surface px-3 pt-3 pb-2 font-medium text-ink'
const MINISTRY_ROW = 'group gap-y-2 px-3 py-3 hover:bg-hover'
const MINISTRY_NAME = 'col-span-full lg:col-span-1'
/* A share's line: the count at the left end, the percentage at the right, so the percentages of a column line up on one edge. */
const SHARE_LINE = 'flex items-baseline justify-between gap-2 whitespace-nowrap tabular-nums'
/* The two Vorlage shares of a row, in the head row's order; the keys are literals (`as const`) so `MINISTRY_NOTHING_DE[f.key]` is typed. */
/*
 * Each share as the sections above draw its whole (29.11.2026, maintainer;
 * `StackBar`, the height of `MeterBar`): „nach Fristende im Parlament" in
 * ink, the early ones in light grey, as section 3; „nennt übernommene
 * Anregungen" in ink, those that only mention the Begutachtung in light grey,
 * those that say nothing hollow, as section 4. The head's share is ink in
 * both columns, so the two read alike; the record keeps „im Ganzen" and „bei
 * einzelnen Bestimmungen" together per ministry, so section 4's two tones
 * for them do not apply here.
 */
/* The head's columns: each name with the parts of its bar, in the bars' tones. */
const legend = ministryLegendDe()
const vorlageHead = [
  {
    key: 'afterFrist',
    name: MINISTRY_HEAD_DE.vorlage.afterFrist,
    parts: [
      { key: 'after', label: legend.afterFrist.after, tone: 'ink' as const },
      { key: 'early', label: legend.afterFrist.early, tone: 'mid' as const },
    ],
  },
  {
    key: 'says',
    name: MINISTRY_HEAD_DE.vorlage.says,
    parts: [
      { key: 'says', label: legend.says.says, tone: 'ink' as const },
      { key: 'mentions', label: legend.says.mentions, tone: 'mid' as const },
      { key: 'nothing', label: legend.says.nothing, tone: 'hollow' as const },
    ],
  },
]

const shareFigures = (m: (typeof allMinistries)[number]) => [
  {
    key: 'afterFrist' as const,
    label: MINISTRY_FIGURES_DE.afterFrist,
    share: m.afterFrist,
    rest: ministryRestDe('afterFrist', m),
    segments: [
      { key: 'after', part: m.afterFrist?.part ?? 0, tone: 'ink' as const },
      { key: 'early', part: m.early, tone: 'mid' as const },
    ],
  },
  {
    key: 'says' as const,
    label: MINISTRY_FIGURES_DE.says,
    share: m.says,
    rest: ministryRestDe('says', m),
    segments: [
      { key: 'says', part: m.says?.part ?? 0, tone: 'ink' as const },
      { key: 'mentions', part: m.mentions, tone: 'mid' as const },
      { key: 'nothing', part: m.nothing, tone: 'hollow' as const },
    ],
  },
]

/*
 * The tables stand on the white sheet of every table (`TableFrame`). The
 * table of the nine fits its column from the breakpoint at which it shows
 * (`md`), so its head can stick to the window; below it the stacked form
 * stands, which has no head. Its classes: `app/utils/table.ts`.
 */
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <BackLink :to="DATEN_BACK_DE.to" :label="DATEN_BACK_DE.label" />
    <h1 class="page-title">
      {{ DATEN_TITLE_DE.zahlen }}
    </h1>
    <p class="mt-3 leading-relaxed text-ink-secondary">
      {{ bedingungenLedeDe() }}
    </p>
    <p class="mt-2 text-sm text-ink-secondary">
      {{ countedLineDe() }}
    </p>

    <!-- 1. A plain fact: there is no general duty, so „ohne Begutachtung", never „umgangen". -->
    <!-- The legal position first (29.11.2026): it is what makes the count
         readable, „ohne" is no breach. Then the whole as one bar, each
         class's definition under its own row. -->
    <DataSection id="begutachtung" heading="Gab es eine Begutachtung?" first :yardstick="YARDSTICK_LAWS">
      <ChartFigure :caption="lawsWholeDe()">
        <StackChart :rows="lawStack" />
      </ChartFigure>
      <!-- A sentence, not linked counts (maintainer, 29.11.2026): a blue
           number did not say where it led. The list holds the 60 and the
           8 together; its count line prints each apart. -->
      <p class="text-sm">
        <NuxtLink :to="lawsWithoutLink" class="link-inline">Die Gesetze ohne Begutachtung und mit Ausschussbegutachtung in der Liste</NuxtLink>
      </p>
      <template #credits>
        <SectionCredits :as-of="formatDateDe(r.laws.readOn)" :sources="SOURCES_LAWS" :marked="false" own="Zuordnung">
          <SourceItems :sources="SOURCES_LAWS" />
        </SectionCredits>
      </template>
    </DataSection>

    <!-- 2. Against § 9 Abs. 3 WFA-Grundsatz-Verordnung, the yardstick first. -->
    <DataSection id="frist" heading="Wie lang war die Frist?" :yardstick="BEDINGUNGEN_MASSSTAB.frist">
      <ChartFigure :caption="fristWholeDe()">
        <HistogramChart
          :columns="fristColumns"
          :edges="frist.edges"
          unit="Wochen"
          :marker="{ at: frist.median.at, text: frist.median.text }"
          :range="{ start: frist.shortest, end: frist.longest }"
          :legend="fristSides"
        />
        <p class="mt-4 text-sm text-ink-secondary">{{ fristExactDe() }}</p>
      </ChartFigure>
      <template #credits>
        <SectionCredits :as-of="formatDateDe(r.countedOn)" :sources="SOURCES_FRIST" :marked="false" own="Zählung">
          <SourceItems :sources="SOURCES_FRIST" />
          <template #method>
            <MethodZahlenFrist :start="fristStartDe()" :compared="startComparedDe()" :end-differs="endDiffersDe()" :apa="{ text: apaComparisonDe(), source: APA_FRIST_COUNT.source, href: APA_FRIST_COUNT.href }" />
          </template>
        </SectionCredits>
      </template>
    </DataSection>

    <!-- 3. A plain fact, temporal: never read as whether statements were taken into account. -->
    <DataSection :id="CHECK_DE.vorlage.anchor" :heading="CHECK_DE.vorlage.question" :yardstick="YARDSTICK_VORLAGE">
      <!-- How to read the figure stands before it (maintainer, 29.11.2026;
           under the bar until then): seen first, 93 % invites a conclusion
           the data does not carry. Outside the box: the box holds the
           yardstick, this line the reading. -->
      <template #reading>
        <p>
          Gezählt wird, wann die Regierungsvorlage eingebracht wurde. Ob
          Stellungnahmen, die danach einlangten, noch berücksichtigt wurden,
          sagt die Zahl nicht.
        </p>
      </template>
      <!-- The two parts of the 127 as the other wholes of the page draw
           theirs (29.11.2026; until then one bar with both ends named on a
           line above it). -->
      <ChartFigure>
        <template #caption><FactLine :parts="earlyWhole" /></template>
        <StackChart :rows="splitStack" />
      </ChartFigure>

      <!-- The drafts behind the bar, folded (29.11.2026, maintainer): the
           bar answers the question, the rows are its evidence, as the
           examples of #uebernommen. Grouped by ministry, so they read
           beside the „nach Fristende im Parlament" column of #ministerien; the rows
           stay here, as that column's rows are one link each. -->
      <template #evidence>
        <Disclosure size="sm" tone="secondary" class="mt-4">
          <template #summary>{{ earlyTableCaptionDe() }}</template>
          <!-- From md: the table. Below: one row per draft. In both the draft
               is named as a list row names it (`EntryItem`): citation and title,
               the ministry as the muted line under it. The two things a reader
               compares stand side by side: the day the Vorlage was tabled, and
               the Frist as a span from its start (29.11.2026), so it shows
               whether the Vorlage came before the Frist began or while it ran. -->
          <TableFrame class="mt-3 hidden md:block">
            <table :class="TABLE">
              <!-- The fold's summary says it to the eye; the caption names the table to a screen reader. -->
              <caption class="sr-only">{{ earlyTableCaptionDe() }}</caption>
              <thead :class="TABLE_HEAD" class="text-left">
                <tr>
                  <th scope="col" :class="[TH, TABLE_HEAD_CELL]">Entwurf</th>
                  <th scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right whitespace-nowrap">Regierungsvorlage</th>
                  <th scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right whitespace-nowrap">eingebracht am</th>
                  <th scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right whitespace-nowrap">Frist</th>
                </tr>
              </thead>
              <tbody :class="TABLE_BODY" class="text-ink">
                <tr v-for="e in earlyRows" :key="e.key" class="align-top">
                  <th scope="row" :class="TD" class="text-left font-normal">
                    <span class="block">
                      <NuxtLink :to="e.path" class="link-inline font-medium">{{ e.citation }}</NuxtLink>
                      {{ e.title }}
                    </span>
                    <span class="mt-0.5 block text-ink-secondary">{{ e.ministry }}</span>
                  </th>
                  <td :class="TD" class="text-right whitespace-nowrap tabular-nums">{{ e.rv }}</td>
                  <td :class="TD" class="text-right whitespace-nowrap tabular-nums">{{ e.rvDate }}</td>
                  <td :class="TD" class="text-right whitespace-nowrap tabular-nums">{{ e.frist }}</td>
                </tr>
              </tbody>
            </table>
          </TableFrame>
          <!-- The same white frame as the table: one object, one ground at every width. -->
          <TableFrame class="mt-3 md:hidden">
            <ul role="list" class="divide-y divide-hairline text-sm" :aria-label="earlyTableCaptionDe()">
              <li v-for="e in earlyRows" :key="e.key" class="px-3 py-3">
                <p class="text-ink">
                  <NuxtLink :to="e.path" class="link-inline font-medium">{{ e.citation }}</NuxtLink>
                  {{ e.title }}
                </p>
                <p class="mt-0.5 text-ink-secondary">{{ e.ministry }}</p>
                <p class="mt-0.5 text-ink-secondary tabular-nums">
                  <FactLine :parts="[`${e.rv} eingebracht am ${e.rvDate}`, `Frist ${e.frist}`]" />
                </p>
              </li>
            </ul>
          </TableFrame>
        </Disclosure>
      </template>
      <template #credits>
        <SectionCredits :as-of="formatDateDe(r.countedOn)" :sources="SOURCES_VORLAGE" :marked="false" own="Zählung">
          <SourceItems :sources="SOURCES_VORLAGE" />
        </SectionCredits>
      </template>
    </DataSection>

    <!-- 4. Against the Nationalrat's Entschließung of 2017, the yardstick first; read by hand. -->
    <DataSection :id="CHECK_DE.uebernommen.anchor" :heading="CHECK_DE.uebernommen.question" :yardstick="YARDSTICK_UEBERNOMMEN">
      <ChartFigure :caption="accountsWholeDe()">
        <StackChart :rows="accounts" />
      </ChartFigure>
      <!-- Who read is said, because `/ueber` says no language model
           produces what the monitor shows about a draft and names this
           page as the exception. What a person checked is said with
           its numbers, and never more than was checked (30.11.2026). -->
      <p class="text-sm">{{ readAndCheckedDe() }}</p>
      <template #evidence>
        <Disclosure size="sm" tone="secondary" class="mt-4">
          <template #summary>{{ examplesSummaryDe() }}</template>
          <!-- The note in the words a draft's page uses too
               (`passagesNoteDe`, 29.11.2026). -->
          <p class="mt-2 text-sm text-ink-secondary">{{ passagesNoteDe(examples.map((e) => e.quote)) }}</p>
          <ul role="list" class="mt-2 divide-y divide-hairline border-y border-hairline">
            <li v-for="e in examples" :key="e.citation" class="py-4">
              <p class="text-ink">
                <NuxtLink v-if="e.path" :to="e.path" class="link-inline font-medium">{{ e.citation }}</NuxtLink>
                <span v-else class="font-medium">{{ e.citation }}</span>
                {{ e.title }}
              </p>
              <p class="mt-0.5 text-sm text-ink-secondary">
                {{ e.classLabel }}<template v-if="!e.begutachtungNamed">. Nennt die Begutachtung nicht.</template>
              </p>
              <figure class="mt-2">
                <blockquote class="text-ink">„{{ e.quote }}“</blockquote>
                <figcaption class="mt-1 text-xs text-ink-muted">
                  <ExternalLink :href="e.sourceUrl" class="link-muted">{{ e.sourceLabel }}</ExternalLink>
                </figcaption>
              </figure>
            </li>
          </ul>
        </Disclosure>
      </template>
      <template #credits>
        <SectionCredits :as-of="formatDateDe(r.accounts.readOn)" :sources="SOURCES_ACCOUNTS" :marked="false" own="Lesung">
          <SourceItems :sources="SOURCES_ACCOUNTS" />
          <template #method>
            <MethodZahlenUebernommen :reading="readingDe()" :scope="accountScopeDe()" />
          </template>
        </SectionCredits>
      </template>
    </DataSection>

    <!-- 5. By the body responsible: one row per ministry, by name, never a ranking.
         Not rendered until the switch is set (`MINISTRIES_SECTION_LIVE`),
         except as a ministry's preview of its own row (`previewRow`). -->
    <DataSection v-if="showMinistries" id="ministerien" heading="Nach Ministerium">
      <template #reading>
        <!-- The lead word in semibold and the text's own ink, as a gap
             sentence's (`GapNote`): weight carries it, no colour and no box. -->
        <p v-if="previewNote"><span class="font-semibold">{{ previewNote.lead }}</span> {{ previewNote.rest }}</p>
        <p>{{ ministriesIntroDe() }}</p>
      </template>

      <!-- Two tables in the white table box (29.11.2026, maintainer on a
           mock; one table of five columns until then): rows lead on, so the
           box is white (`docs/decisions/ui.md`, „A box says what one does
           with it"). Each row is ONE link to the ministry's drafts, in the
           idiom of a draft's row (`EntryItem`): the row is the link, it
           answers with the hover ground, the name underlines; nothing else
           in it is interactive. Every figure with its bar (maintainer). The
           head is one tier at every width, for the eye only; each figure
           carries its own label for a screen reader, so it hears „Median
           der Frist 3,0 Wochen" in every row. The head sticks to the
           window: the frame clips (`overflow-clip`) without scrolling. -->
      <h3 class="mt-8 text-lg font-semibold text-ink">{{ MINISTRY_HEAD_DE.frist.heading }}</h3>
      <p class="mt-1 text-sm text-ink-secondary">{{ MINISTRY_HEAD_DE.frist.lead }}</p>
      <TableFrame class="mt-3 text-sm">
        <div :class="[FRIST_GRID, MINISTRY_HEAD]" aria-hidden="true">
          <span class="hidden lg:block">{{ MINISTRY_HEAD_DE.frist.name }}</span>
          <span class="flex flex-col">
            {{ MINISTRY_HEAD_DE.frist.weeks }}
            <span class="mt-auto grid pt-1 text-center text-xs font-normal text-ink-muted" :style="columnsStyle(ministries[0]?.weeks.length ?? 0)">
              <span v-for="w in ministries[0]?.weeks" :key="w.tick">{{ w.tick }}</span>
            </span>
          </span>
          <span>{{ MINISTRY_HEAD_DE.frist.median }}</span>
        </div>
        <ul role="list" class="divide-y divide-hairline" :aria-label="`Frist der Ministerialentwürfe seit ${formatDateDe(r.ministries.since)} nach Ministerium, nach dem Namen geordnet`">
          <li v-for="m in ministries" :key="m.code">
            <NuxtLink :to="{ path: '/entwuerfe', query: m.query }" :class="[FRIST_GRID, MINISTRY_ROW]">
              <span :class="MINISTRY_NAME">
                <span class="block text-base font-medium text-ink group-hover:underline group-hover:decoration-2">{{ m.name }}</span>
                <span class="mt-0.5 block text-ink-muted">{{ m.drafts }}</span>
              </span>
              <!-- All weeks first, the last small bar the Regelfall, then the
                   median as the summary (maintainer, 29.11.2026). -->
              <span class="block">
                <span class="sr-only">{{ MINISTRY_FIGURES_DE.weeks }}</span>
                <MeterColumns :columns="weekColumns(m.weeks)" :whole="m.weeks[0]?.whole ?? 0" />
              </span>
              <span class="block">
                <span class="sr-only">{{ MINISTRY_FIGURES_DE.median }} </span>
                <span class="block font-medium whitespace-nowrap tabular-nums text-ink">{{ m.median.text }}</span>
                <MeterBar class="mt-1" :part="m.median.part" :whole="m.median.whole" />
              </span>
            </NuxtLink>
          </li>
        </ul>
      </TableFrame>

      <h3 class="mt-8 text-lg font-semibold text-ink">{{ MINISTRY_HEAD_DE.vorlage.heading }}</h3>
      <p class="mt-1 text-sm text-ink-secondary">{{ MINISTRY_HEAD_DE.vorlage.lead }}</p>
      <TableFrame class="mt-3 text-sm">
        <div :class="[VORLAGE_GRID, MINISTRY_HEAD]" aria-hidden="true">
          <span class="hidden lg:block">{{ MINISTRY_HEAD_DE.vorlage.name }}</span>
          <!-- Each column's name, and under it what the parts of its bar
               stand for (29.11.2026, maintainer): the head sticks, so the
               legend stays over every row. -->
          <span v-for="col in vorlageHead" :key="col.key" class="flex flex-col">
            {{ col.name }}
            <span class="mt-auto flex flex-wrap gap-x-3 gap-y-0.5 pt-1 text-xs font-normal text-ink-muted">
              <!-- An item may wrap; its swatch keeps to the first line. -->
              <span v-for="p in col.parts" :key="p.key" class="inline-flex items-start gap-1.5"><StackSwatch :tone="p.tone" size="sm" />{{ p.label }}</span>
            </span>
          </span>
        </div>
        <ul role="list" class="divide-y divide-hairline" :aria-label="`Regierungsvorlagen der Ministerialentwürfe seit ${formatDateDe(r.ministries.since)} nach Ministerium, nach dem Namen geordnet`">
          <li v-for="m in ministries" :key="m.code">
            <NuxtLink :to="{ path: '/entwuerfe', query: m.query }" :class="[VORLAGE_GRID, MINISTRY_ROW]">
              <span :class="MINISTRY_NAME" class="text-base font-medium text-ink group-hover:underline group-hover:decoration-2">{{ m.name }}</span>
              <span v-for="f in shareFigures(m)" :key="f.key" class="block">
                <span class="sr-only">{{ f.label }} </span>
                <template v-if="f.share">
                  <!-- On one line: Vue drops the space between two elements across a line break. -->
                  <span :class="SHARE_LINE"><span class="text-ink-muted">{{ f.share.count }}</span> <span class="font-medium text-ink">{{ f.share.percent }}</span></span>
                  <span v-if="f.rest" class="sr-only">; {{ f.rest }}</span>
                  <StackBar class="mt-1" :segments="f.segments" thin />
                </template>
                <span v-else class="text-ink-muted">{{ MINISTRY_NOTHING_DE[f.key] }}</span>
              </span>
            </NuxtLink>
          </li>
        </ul>
      </TableFrame>

      <!-- No legend under the box (maintainer, 29.11.2026): what the two
           shares of the Vorlagen count stands in „Methode", and a cell with
           nothing to count says so in words (`MINISTRY_NOTHING_DE`). -->

      <!-- Nothing dropped: the Vorlagen in no row, one click down, in the
           rows of `/genauigkeit`'s „Im Einzelnen". -->
      <template #evidence>
        <Disclosure size="sm" tone="secondary" class="mt-4">
          <template #summary>{{ notInListDe(r, previewRow?.name) }}</template>
          <!-- A preview of a ministry without a shared Vorlage has none to list. -->
          <template v-if="shared.length">
            <p class="mt-2 text-sm font-medium text-ink">{{ sharedHeadDe(r, previewRow?.name) }}</p>
            <p class="mt-0.5 text-sm text-ink-secondary">{{ SHARED_REASON_DE }}</p>
            <dl class="mt-1 divide-y divide-hairline border-y border-hairline text-sm">
              <div v-for="s in shared" :key="s.citation" class="py-2 sm:grid sm:grid-cols-[9rem_1fr] sm:gap-x-4">
                <dt><NuxtLink :to="s.path" class="link-inline">{{ s.citation }}</NuxtLink></dt>
                <dd class="mt-0.5 sm:mt-0">
                  <span class="block text-ink">{{ s.title }}</span>
                  <span class="block text-ink-secondary">{{ s.classLabel }} ·&nbsp;{{ s.ministries }}</span>
                </dd>
              </div>
            </dl>
          </template>
          <p class="text-sm font-medium text-ink" :class="shared.length ? 'mt-4' : 'mt-2'">{{ leftOutHeadDe() }}</p>
          <dl class="mt-1 divide-y divide-hairline border-y border-hairline text-sm">
            <div v-for="l in leftOut" :key="l.citation" class="py-2 sm:grid sm:grid-cols-[9rem_1fr] sm:gap-x-4">
              <dt class="text-ink">{{ l.citation }}</dt>
              <dd class="mt-0.5 text-ink-secondary sm:mt-0">
                {{ l.reason }}:
                <template v-for="(d, i) in l.drafts" :key="d.citation"><template v-if="i">, </template><NuxtLink v-if="d.path" :to="d.path" class="link-inline">{{ d.citation }}</NuxtLink><template v-else>{{ d.citation }}</template></template>
              </dd>
            </div>
          </dl>
        </Disclosure>
      </template>
      <template #credits>
        <SectionCredits :as-of="formatDateDe(r.countedOn)" :sources="SOURCES_MINISTRIES" :marked="false" own="Zählung">
          <SourceItems :sources="SOURCES_MINISTRIES" />
          <template #method>
            <MethodZahlenMinisterien />
          </template>
        </SectionCredits>
      </template>
    </DataSection>
  </div>
</template>
