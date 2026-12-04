<script setup lang="ts">
/**
 * A sheet of `/datenlage`: the sources as rows under their levels' bars,
 * the steps as columns under their phases, each cell a mark
 * (`DatenlageMark`). The page passes a sheet
 * (`shared/utils/datenlageSheet.ts`); which mark a cell draws and which
 * words stand for it are the modules' (`datenlageCellMark`,
 * `datenlageCellLabel`), so no page draws a mark of its own. One component
 * draws the three sheets; the rules and their reasons are in
 * `docs/decisions/ui.md` („A grid of states is a matrix of marks", „One
 * sheet per procedure").
 *
 * It composes the legend with its two folds (`DatenlageLegend`), the head,
 * a panel per step (`DatenlageStepPanel`) and, per bar, its rows, each with
 * its panel (`DatenlageRowPanel`) and the rows without marks.
 *
 * ONE TABLE AT EVERY WIDTH, restyled by the sheet's width (`@container`):
 *  - from 44rem a table: the sources' column `TABLE_NAME_COL` with its line
 *    (`TABLE_NAME_LINE`), equal step columns,
 *    a sticky head of the phases over the step heads, a hairline between
 *    the phases (at 650 px the drafts' ten heads had 48.6 px and
 *    „Kundmachung" overran its column; from 44rem the narrowest is 53.2 px);
 *  - below 44rem a block per source, its name on a line of its own and its
 *    marks in one cluster per phase, under a strip that sticks with the
 *    phase names; the step heads are laid flat and invisible, a mark's
 *    hidden text names its step, and the way to a step is the fold „Was
 *    die Schritte heißen";
 *  - below 20rem the marks narrow (`DatenlageMark` `cell`).
 * One markup, not two renderings, so every anchor exists once and works at
 * every width: a row's id (`#tirol`), a step head's (`#kundmachung`), a
 * phase's and a fold's. Container variants are written out in every class,
 * so Tailwind finds them.
 *
 * TWO THINGS OPEN, ONE AT A TIME, from the address (`?quelle=<id>`,
 * `?schritt=<id>`): links that work without JavaScript, render open on the
 * server and can be sent (`replace`; a change of the query alone never
 * scrolls, `app/router.options.ts`). The opened row or step panel carries
 * `data-deep-link`, so a fresh load without a hash brings it into view
 * (`hash-anchor.client.ts`). An opened step's head names its panel
 * (`data-anchor-target`): the head sticks, and a cell of a stuck head is
 * measured where it sticks, so `?schritt=eu-vorhaben#eu-vorhaben` from
 * 44rem left the panel's first lines under the head (the browser's jump
 * went 230 px too far, a correction from the stuck cell came back 39); the
 * panel lands at the head's bottom edge instead. Only the opened step's
 * head stands on the selected ground (`BAND_HEAD`), never its cells: the
 * band, with a row's hover on top, cost the grey of a partial mark its 3:1
 * contrast. Both links answer
 * with the hover ground, in ink, with `Disclosure`'s chevron where there is
 * room; no detail text is part of a link.
 *
 * Copy is `shared/utils/datenlage.ts`'s, the sheets' modules' and
 * `datenlageLinks.ts`'s.
 */
import { DATENLAGE_MATRIX_DE } from '#shared/utils/datenlage'
import { DATENLAGE_SOURCE_PARAM, DATENLAGE_STEP_PARAM } from '#shared/utils/datenlageAddress'
import { datenlageCellLabel, datenlageCellMark, datenlageCellRest } from '#shared/utils/datenlageCell'
import { datenlageAbsentHeaderId, datenlagePanelId, type DatenlageSheet, type DatenlageSheetStep } from '#shared/utils/datenlageSheet'
import { DATENLAGE_HEAD_SCROLL, DATENLAGE_ROW_SCROLL, datenlageToggleTo } from '~/utils/datenlageMatrix'
import { TABLE, TABLE_HEAD, TABLE_NAME_COL, TABLE_NAME_LINE } from '~/utils/table'

const props = defineProps<{
  /** The sheet to draw: its bars and rows, its steps under its phases, its figures (`shared/utils/datenlageSheet.ts`). */
  sheet: DatenlageSheet
  /** The row id `?quelle=` names, or null; a row of another sheet opens nothing here. */
  openSource: string | null
  /** The step id `?schritt=` names, or null. */
  openStep: string | null
}>()

const route = useRoute()
const phases = computed(() => props.sheet.phases)
const groups = computed(() => props.sheet.groups)
const stepsByKey = computed(() => new Map(props.sheet.steps.map((s) => [s.key, s])))
const stepOf = (key: string): DatenlageSheetStep => stepsByKey.value.get(key)!
/** The columns in the phases' order, and where a phase begins among them. */
const columns = computed(() => phases.value.flatMap((p) => p.steps.map(stepOf)))
const phaseStarts = computed(() => {
  const starts = new Set<number>()
  let at = 0
  for (const phase of phases.value) {
    if (at > 0) starts.add(at)
    at += phase.steps.length
  }
  return starts
})
const span = computed(() => columns.value.length + 1)

/** The address that opens a source or a step, or closes it when it is the open one. */
const toggleTo = (param: string, id: string, isOpen: boolean) => datenlageToggleTo(route.query, param, id, isOpen)

/* Below 44rem, a strip of the sheet's columns in one cluster per phase,
 * the gap between clusters a column of its own; the first cell of every
 * cluster after the first is placed after its gap, the rest follow. The
 * phase names in the strip span their clusters the same way. Derived from
 * the sheet's phases, as inline grid lines: a `table-row` or `table-cell`
 * from 44rem ignores them. The strip and every row of marks have side
 * padding, so no mark nears the card's rounded border; a row's name keeps
 * its place under the bar's. */
const STRIP = 'grid @max-[44rem]:px-2'
const stripStyle = computed(() => ({
  gridTemplateColumns: phases.value.map((p) => `repeat(${p.steps.length},minmax(0,1fr))`).join(' 0.5rem '),
}))
/** Where each phase's cluster starts in the strip's grid lines. */
const clusterStarts = computed(() => {
  let line = 1
  return phases.value.map((p) => {
    const start = line
    line += p.steps.length + 1
    return start
  })
})
const stripPhaseStyle = (pi: number) => ({ gridColumn: `${clusterStarts.value[pi]} / span ${phases.value[pi]!.steps.length}` })
/** The first cell of a later cluster is placed after its gap; the others follow. */
const stripCellStyle = (i: number) => {
  if (!phaseStarts.value.has(i)) return undefined
  let at = 0
  for (const [pi, p] of phases.value.entries()) {
    if (at === i) return { gridColumnStart: clusterStarts.value[pi] }
    at += p.steps.length
  }
  return undefined
}
/* From 44rem, a hairline before the first column of a phase. */
const PHASE_EDGE = '@[44rem]:border-l @[44rem]:border-hairline'
const edgeAt = (i: number) => phaseStarts.value.has(i) && PHASE_EDGE
/* A step head keeps off a phase's hairline: padding on the side a hairline
 * stands, and only there, since on every head it cost the long names a
 * line („Textgegenüberstellung" in three). */
const headPad = (i: number) => [phaseStarts.value.has(i) && 'pl-1', phaseStarts.value.has(i + 1) && 'pr-1']

/* The opened step's head: the selected ground, one step stronger than the
 * hover ground and laid on the white, so no row shows through the sticky
 * head. Grey, no hue. The head alone: under a band down the column, with a
 * row's hover on top, the grey of a partial mark fell below the 3:1 a
 * graphic needs against its ground (WCAG 1.4.11), 2.76:1 on the sheet's
 * white. A row's hover alone keeps it at 3.26:1 (3.61:1 on the white), so
 * the hover tints the whole line, marks included. */
const BAND_HEAD = 'bg-selected-on-surface'

/* A row's one link covers its whole line by a stretched `::after` (one
 * link, no script), with its focus ring there, inside the line so the
 * frame's clipping cannot cut it (`railLink.ts` for the two halves of the
 * ring). Its anchor changes with the width, because a positioned
 * `table-row` is not reliable in every browser and its overlay would cover
 * the sheet: below 44rem the line is a grid `<tr>` and holds it; from 44rem
 * the `<th>` holds it and it reaches the sheet's right edge
 * (`right: calc(100% - 100cqw)`); a browser without container units drops
 * that rule and keeps the name alone. */
const STRETCH = [
  'after:absolute after:inset-0 @[44rem]:after:right-[calc(100%_-_100cqw)] after:rounded-lg',
  'focus-ring-off focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent',
].join(' ')

/* A bar of the sheet, the levels' and before them the phases'. Its padding
 * and bottom hairline are set where it is drawn: a bar with a note
 * (`group.note`) hands both to the note's row, so the two read as one band. */
const BAR = 'block bg-page px-4 text-left text-[0.8125rem] font-semibold text-ink @[44rem]:table-cell'

/* The sticky head's height, measured, for the rows' and panels' scroll
 * margin (`DATENLAGE_ROW_SCROLL`): a fixed margin left half-cut marks of
 * the row above under a phone's strip and set a row's name against the
 * Anliegen's taller head (a first reader's test, 04.12.2026). */
const root = ref<HTMLElement | null>(null)
const head = ref<HTMLElement | null>(null)
let headObserver: ResizeObserver | null = null
onMounted(() => {
  const measure = () => {
    if (root.value && head.value) root.value.style.setProperty('--datenlage-head', `${head.value.getBoundingClientRect().height}px`)
  }
  measure()
  if (typeof ResizeObserver === 'undefined' || !head.value) return
  headObserver = new ResizeObserver(measure)
  headObserver.observe(head.value)
})
onBeforeUnmount(() => headObserver?.disconnect())
</script>

<template>
  <div ref="root" class="@container">
    <DatenlageLegend :sheet="sheet" />

    <table :class="[TABLE, 'block @[44rem]:table @[44rem]:table-fixed']">
      <caption class="sr-only">
        {{ sheet.caption }}
      </caption>
      <colgroup class="hidden @[44rem]:table-column-group">
        <col :class="TABLE_NAME_COL">
      </colgroup>
      <colgroup v-for="phase in phases" :key="phase.id" :span="phase.steps.length" class="hidden @[44rem]:table-column-group" />

      <thead ref="head" :class="[TABLE_HEAD, 'block @[44rem]:table-header-group']">
        <!-- The phases over their steps; below 44rem over their clusters of
             marks, the strip's hairline drawn by the row, so it runs
             through the gaps between the clusters. -->
        <tr :class="[STRIP, 'shadow-[inset_0_-1px_0_var(--color-hairline)] @[44rem]:table-row @[44rem]:shadow-none']" :style="stripStyle">
          <th rowspan="2" scope="col" class="hidden border-r border-b border-hairline bg-surface @[44rem]:table-cell">
            <span class="sr-only">{{ DATENLAGE_MATRIX_DE.sourceColumn }}</span>
          </th>
          <th
            v-for="(phase, pi) in phases"
            :id="phase.id"
            :key="phase.id"
            :colspan="phase.steps.length"
            scope="colgroup"
            :style="stripPhaseStyle(pi)"
            :class="[
              DATENLAGE_HEAD_SCROLL,
              pi > 0 && PHASE_EDGE,
              'flex items-end justify-center text-center px-0.5 pt-2 pb-1.5 text-[0.6875rem] leading-tight font-semibold text-ink @[44rem]:table-cell @[44rem]:px-1 @[44rem]:pt-2 @[44rem]:pb-0.5 @[44rem]:align-bottom @[44rem]:text-xs',
            ]"
          >
            <span class="hyphens-manual">{{ phase.label }}</span>
          </th>
        </tr>
        <!-- The step names, each the link that opens its column. Below 44rem
             laid flat and invisible (out of the tab order and the
             accessibility tree), so `#frist` still lands at the strip: the
             strip names the phases only, and a phone opens a
             step from the fold „Was die Schritte heißen". -->
        <tr :class="[STRIP, 'invisible h-0 overflow-hidden @[44rem]:visible @[44rem]:table-row @[44rem]:h-auto']" :style="stripStyle">
          <th
            v-for="(step, i) in columns"
            :id="step.id"
            :key="step.key"
            scope="col"
            :data-anchor-target="openStep === step.id ? datenlagePanelId(step.id) : undefined"
            :style="stripCellStyle(i)"
            :class="[
              DATENLAGE_HEAD_SCROLL,
              edgeAt(i),
              openStep === step.id ? BAND_HEAD : 'bg-surface',
              'block border-b border-hairline p-0 align-bottom font-medium @[44rem]:table-cell',
            ]"
          >
            <NuxtLink
              :to="toggleTo(DATENLAGE_STEP_PARAM, step.id, openStep === step.id)"
              replace
              :aria-expanded="openStep === step.id ? 'true' : 'false'"
              :aria-controls="datenlagePanelId(step.id)"
              :class="['focus-ring-off flex min-h-target w-full items-end justify-center px-0 pt-1 pb-1.5 text-center text-[0.6875rem] leading-tight text-ink hyphens-manual hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent', headPad(i)]"
            >
              {{ step.head }}
            </NuxtLink>
          </th>
        </tr>
      </thead>

      <!-- An opened step: its panel under the head, above the first bar. -->
      <tbody class="block @[44rem]:table-row-group">
        <DatenlageStepPanel
          v-for="step in columns"
          :key="step.key"
          :sheet="sheet"
          :step="step"
          :open="openStep === step.id"
          :span="span"
        />
      </tbody>

      <tbody v-for="(group, gi) in groups" :key="group.key" class="block @[44rem]:table-row-group">
        <tr class="block @[44rem]:table-row">
          <th :colspan="span" scope="rowgroup" :class="[BAR, group.note ? 'pt-1.5 pb-0.5' : 'border-b border-hairline py-1.5', gi > 0 && 'border-t border-hairline']">
            {{ group.label }}<span v-if="group.of" class="font-normal"> · {{ group.of }}</span>
          </th>
        </tr>
        <!-- The bar's note: a row of its own, not part of the row group's
             header, which a screen reader repeats at every cell of the
             group. Bar and note read as one band; the note keeps the
             bar's hairline. A note that is a gap sentence sets its lead
             word apart (`GapNote`; any other note renders as it is). -->
        <tr v-if="group.note" class="block @[44rem]:table-row">
          <td :colspan="span" class="block border-b border-hairline bg-page px-4 pb-1.5 text-[0.8125rem] leading-snug text-ink-secondary @[44rem]:table-cell">
            <GapNote :text="group.note" as="span" />
          </td>
        </tr>
        <template v-for="(source, si) in group.rows" :key="source.key">
          <tr
            :id="source.id"
            :data-deep-link="openSource === source.id || undefined"
            :class="[DATENLAGE_ROW_SCROLL, STRIP, 'relative hover:bg-hover @[44rem]:static @[44rem]:table-row']"
            :style="stripStyle"
          >
            <th
              scope="row"
              :class="[si > 0 && 'border-t border-hairline', 'col-span-full block p-0 text-left font-normal @[44rem]:relative @[44rem]:table-cell', TABLE_NAME_LINE]"
            >
              <NuxtLink
                :to="toggleTo(DATENLAGE_SOURCE_PARAM, source.id, openSource === source.id)"
                replace
                :aria-expanded="openSource === source.id ? 'true' : 'false'"
                :aria-controls="datenlagePanelId(source.id)"
                :class="[DATENLAGE_ROW_SCROLL, 'flex min-h-target w-full items-center gap-2 py-2 pr-2 pl-4 text-sm leading-snug font-medium text-ink @max-[44rem]:pl-2', STRETCH]"
              >
                <UIcon
                  name="i-lucide-chevron-down"
                  class="size-4 shrink-0 text-ink-muted transition-transform"
                  :class="openSource === source.id && 'rotate-180'"
                  aria-hidden="true"
                />
                <span>{{ source.rowName }}</span>
              </NuxtLink>
            </th>
            <td
              v-for="(step, i) in columns"
              :key="step.key"
              :style="stripCellStyle(i)"
              :class="[
                edgeAt(i),
                si > 0 && '@[44rem]:border-t @[44rem]:border-hairline',
                'flex h-8 items-center justify-center p-0 @[44rem]:table-cell @[44rem]:h-10 @[44rem]:text-center @[44rem]:align-middle',
              ]"
            >
              <!-- Every row has a cell at every step (`tests/datenlageSheets.test.ts`, „draws three, … each row with a cell for every step in a phase"), so the `!`s here and in `DatenlageRowPanel` hold. -->
              <DatenlageMark :mark="datenlageCellMark(source.cells[step.key]!)" size="cell" />
              <span class="sr-only"><span class="@[44rem]:hidden">{{ step.label }}: </span>{{ datenlageCellLabel(source.cells[step.key]!) }}{{ datenlageCellRest(source.cells[step.key]!) }}</span>
            </td>
          </tr>
          <DatenlageRowPanel :sheet="sheet" :source="source" :open="openSource === source.id" :span="span" />
        </template>
        <!-- A row without marks: a row the bar promises where
             the thing its rows stand for does not exist, a sentence and
             its gap sentence (`GapNote`) in place of its marks; it opens
             nothing. `headers` ties the cell to its row header alone, so
             a screen reader does not announce a step's column head for
             it. -->
        <tr
          v-for="row in group.absent"
          :id="row.id"
          :key="row.key"
          :class="[DATENLAGE_ROW_SCROLL, STRIP, '@[44rem]:table-row']"
          :style="stripStyle"
        >
          <th :id="datenlageAbsentHeaderId(row.id)" scope="row" :class="[group.rows.length > 0 && 'border-t border-hairline', TABLE_NAME_LINE, 'col-span-full block p-0 text-left font-normal @[44rem]:table-cell']">
            <span class="flex min-h-target w-full items-center gap-2 py-2 pr-2 pl-4 text-sm leading-snug font-medium text-ink @max-[44rem]:pl-2">
              <span class="size-4 shrink-0" aria-hidden="true" />
              <span>{{ row.rowName }}</span>
            </span>
          </th>
          <td
            :colspan="columns.length"
            :headers="datenlageAbsentHeaderId(row.id)"
            :class="[group.rows.length > 0 && '@[44rem]:border-t @[44rem]:border-hairline', 'col-span-full -mt-1 block pr-2 pb-2.5 pl-8 text-left text-[0.8125rem] leading-snug text-ink-secondary @[44rem]:mt-0 @[44rem]:table-cell @[44rem]:py-1.5 @[44rem]:pr-4 @[44rem]:pl-2.5 @[44rem]:align-middle']"
          >
            <p>{{ row.text }}</p>
            <GapNote v-if="row.gap" :text="row.gap" class="mt-0.5" />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
