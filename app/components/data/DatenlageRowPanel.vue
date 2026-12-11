<script setup lang="ts">
/**
 * An opened row of a `/datenlage` sheet (`?quelle=<id>`): a row of the
 * sheet under the source's line, rendered for every row and hidden but for
 * the open one, so the line's `aria-controls` always names it. It holds the
 * source's summary, its gap sentence (`GapNote`), a figure of the row as a
 * whole, then its steps under the phases, each with its mark, words and
 * counted figure, and last the source's own pages (`ExternalLink`) and its
 * neighbours (`datenlageLinks.ts`): below the line, so no part of the
 * line's stretched link.
 * `docs/decisions/ui.md`, „A grid of states is a matrix of marks".
 */
import { datenlageCellLabel, datenlageCellMark, datenlageCellRest } from '#shared/utils/datenlageCell'
import {
  datenlagePanelId,
  datenlageSheetFiguresAt,
  type DatenlageSheet,
  type DatenlageSheetRow,
  type DatenlageSheetStep,
} from '#shared/utils/datenlageSheet'
import { DATENLAGE_FOCUS_SCROLL } from '~/utils/datenlageMatrix'

const props = defineProps<{
  sheet: DatenlageSheet
  source: DatenlageSheetRow
  /** Whether `?quelle=` names this row. */
  open: boolean
  /** The sheet's columns and the names' column: the panel's cell spans them all. */
  span: number
}>()

const phases = computed(() => props.sheet.phases)
const stepsByKey = computed(() => new Map(props.sheet.steps.map((s) => [s.key, s])))
const stepOf = (key: string): DatenlageSheetStep => stepsByKey.value.get(key)!
</script>

<template>
  <tr :id="datenlagePanelId(source.id)" :hidden="!open" class="block @[44rem]:table-row">
    <td :colspan="span" :class="[DATENLAGE_FOCUS_SCROLL, 'block px-4 pt-1 pb-4 text-sm leading-relaxed text-ink-secondary @[44rem]:table-cell']">
      <template v-if="open">
        <p>{{ source.summary }}</p>
        <!-- A gap of the row as a whole (the Steiermark's source cannot be
             reached): typed and dated, no live status; the cells keep what
             the source publishes. -->
        <GapNote v-if="source.gap" :text="source.gap" class="mt-2" />
        <!-- A figure of the row as a whole (the Bund's join of
             its two sources): under the summary, in no step. -->
        <DatenlageFigureNote v-if="source.figures" :figures="source.figures" />
        <!-- From 44rem in two columns, the words starting where the marks
             do. The names' column keeps its width for that, so a long name
             („Textgegenüberstellung") breaks at its soft hyphens (`head`)
             instead of running into the marks. -->
        <div v-for="phase in phases" :key="phase.id" class="mt-3">
          <h3 class="text-[0.8125rem] font-semibold text-ink">{{ phase.label }}</h3>
          <dl class="mt-1 space-y-2 @[44rem]:space-y-1">
            <div v-for="key in phase.steps" :key="key" class="@[44rem]:grid @[44rem]:grid-cols-[9.75rem_1fr]">
              <dt class="text-ink hyphens-manual @[44rem]:pr-2">{{ stepOf(key).head }}</dt>
              <!-- Every row has a cell at every step (`tests/datenlageSheets.test.ts`), so the `!`s hold. -->
              <dd class="flex gap-1.5">
                <DatenlageMark :mark="datenlageCellMark(source.cells[key]!)" />
                <div>
                  <span class="font-medium text-ink">{{ datenlageCellLabel(source.cells[key]!) }}</span>{{ datenlageCellRest(source.cells[key]!) }}
                  <DatenlageFigureNote :figures="datenlageSheetFiguresAt(sheet, source.key, key)" />
                </div>
              </dd>
            </div>
          </dl>
        </div>
        <!-- The source's own pages, each under the name /quellen gives it
             (`quellenAdressen.ts`), then its neighbours: its drafts, its
             law, its licence, each named by where it lands. One line of
             quiet links; the source's leave the site and say so. -->
        <ul v-if="source.sources?.length || source.links.length" class="mt-3 flex list-none flex-wrap gap-x-4 pl-0">
          <li v-for="address in source.sources ?? []" :key="address.href">
            <ExternalLink :href="address.href" class="inline-flex min-h-target items-center link-quiet">{{ address.label }}</ExternalLink>
          </li>
          <li v-for="link in source.links" :key="link.href">
            <NuxtLink :to="link.href" class="inline-flex min-h-target items-center link-quiet">{{ link.label }}</NuxtLink>
          </li>
        </ul>
      </template>
    </td>
  </tr>
</template>
