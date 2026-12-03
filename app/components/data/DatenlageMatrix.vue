<script setup lang="ts">
/**
 * The overview of `/datenlage` (03.12.2026): the sources as columns, the
 * steps as rows under their phases' bars, each cell a swatch of the charts'
 * grammar (`StackSwatch`, `app/utils/chart.ts`). The page passes sources,
 * steps and phases; which mark a state draws is the module's
 * (`DATENLAGE_MARK_OF`), which tone a mark takes is this component's
 * (`MARK_TONE`), so no page draws a mark of its own.
 *
 * A ROW OPENS IN PLACE to the words of its cells, grouped by state, each
 * state under its mark, and the step's target. Its label is a link to
 * `?schritt=<id>` (`replace`, and a change of the query alone never
 * scrolls, `app/router.options.ts`): it works without JavaScript, the
 * server renders the row open, and the address can be sent. One row at a
 * time; the open row's line closes it.
 * It opens in place, so it answers with the hover ground, not an
 * underline, in ink, not blue, with the chevron of `Disclosure`.
 * The whole line is the link's target, by a stretched `::after` (one link,
 * no script). Its anchor changes with the width, because a positioned
 * `table-row` is not reliable in every browser and its overlay would cover
 * the sheet: below 40rem the line is a grid `<tr>` and holds it; from 40rem
 * the `<th>` holds it and it reaches the sheet's right edge
 * (`right: calc(100% - 100cqw)`); a browser without container units drops
 * that rule and keeps the label alone, as before.
 *
 * ONE TABLE AT EVERY WIDTH, restyled by the sheet's width (`@container`,
 * as `WegMatrix`): a table from 40rem (13.5rem for the steps, ten columns
 * of at least 2.6rem for the swatches); below it each step is a block, its
 * label on a line of its own and the ten swatches under it in ten equal
 * columns, under the codes in a strip that sticks to the window. One
 * markup and not two renderings because every step's anchor
 * (`#kundmachung`) must exist once and work at every width. Below 40rem a
 * swatch's hidden text names its source too, since a block has no column
 * head a screen reader could fall back on. Below 20rem (a phone of 320 to
 * about 350 px; at 360 px the sheet is 326 px) the codes are set in 11 px
 * and the swatches narrow (`StackSwatch` `cell`), so a code never wraps
 * and two neighbouring outlines stay apart. The container variants are
 * written out in every class, so Tailwind finds them.
 *
 * Copy is `shared/utils/datenlage.ts`'s.
 */
import { DATENLAGE_STEP_PARAM, DATENLAGE_MARKS, DATENLAGE_MATRIX_DE, DATENLAGE_STATE_GROUPS, DATENLAGE_STATE_META, datenlageByState, datenlageCellText, datenlageMark, type DatenlageMark, type DatenlageMatrixSource, type DatenlageStep, type DatenlageStepInfo } from '#shared/utils/datenlage'
import type { StackTone } from '~/utils/chart'
import { TABLE, TABLE_HEAD, TABLE_HEAD_CELL } from '~/utils/table'

const props = defineProps<{
  sources: readonly DatenlageMatrixSource[]
  steps: readonly DatenlageStepInfo[]
  phases: readonly { id: string; label: string; steps: readonly DatenlageStep[] }[]
  /** The step id `?schritt=` names, or null. */
  open: string | null
}>()

/* The six marks in the charts' tones: full, part, inferred (the one
 * texture), and the three gaps as outlines — the source's dashed, the
 * monitor's hollow, nobody's dotted. */
const MARK_TONE: Record<DatenlageMark, StackTone> = {
  published: 'ink',
  partial: 'mid',
  inferred: 'hatch',
  notPublished: 'dashed',
  notRead: 'hollow',
  notSurveyed: 'dotted',
}

const route = useRoute()
const stepsByKey = computed(() => new Map(props.steps.map((s) => [s.key, s])))
const stepOf = (key: DatenlageStep) => stepsByKey.value.get(key)!

/** The address that opens a row, or closes it when it is the open one; the hash goes, so nothing scrolls. */
function toggleTo(id: string) {
  const { [DATENLAGE_STEP_PARAM]: _old, ...rest } = route.query
  return { query: props.open === id ? rest : { ...rest, [DATENLAGE_STEP_PARAM]: id } }
}

const detailId = (id: string) => `${id}-angaben`

/* The link's hit area over its whole line (below 40rem the <tr>, from
 * 40rem the <th> plus the sheet's width), and its focus ring there, inside
 * the line so the frame's clipping cannot cut it (`railLink.ts` for the two
 * halves of the ring). */
const STRETCH = [
  'after:absolute after:inset-0 @[40rem]:after:right-[calc(100%_-_100cqw)] after:rounded-lg',
  'focus-ring-off focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent',
].join(' ')

/* The scroll margin of a row and a bar: the sticky head's height and air. */
const SCROLL = 'scroll-mt-16'
</script>

<template>
  <div class="@container">
    <!-- The legend: the six marks, in the order of the table above, and
         under them what each state means, folded (03.12.2026; a section of
         its own further down the page until then). Open, it is help text,
         so it stands behind the help rule (`TermNote`). `#angaben` was the
         section's anchor; an old link lands on the fold, closed. -->
    <div class="border-b border-hairline px-4 pt-3 pb-0.5">
      <ul class="flex list-none flex-wrap gap-x-4 gap-y-1 text-sm text-ink-secondary">
        <li v-for="mark in DATENLAGE_MARKS" :key="mark.key" class="flex items-start gap-1.5">
          <StackSwatch :tone="MARK_TONE[mark.key]" />
          <span>{{ mark.label }}</span>
        </li>
      </ul>
      <Disclosure id="angaben" tone="secondary" :class="[SCROLL, 'mt-0.5']">
        <template #summary>{{ DATENLAGE_MATRIX_DE.meanings }}</template>
        <div class="mt-1 mb-3 border-l-4 border-baseline pl-4">
          <!-- Three short lists, not one: the first two halves are the
               distinction the page exists for. Each state with the mark
               the table draws for it. -->
          <div class="grid gap-x-8 gap-y-5 text-sm @[32rem]:grid-cols-2">
            <section v-for="group in DATENLAGE_STATE_GROUPS" :key="group.heading" :aria-label="group.heading">
              <h3 class="font-semibold text-ink">{{ group.heading }}</h3>
              <dl class="mt-1 space-y-2">
                <div v-for="state in group.states" :key="state" class="grid grid-cols-[1.5rem_1fr] gap-x-1.5">
                  <dt class="col-span-2 flex gap-1.5 font-medium text-ink">
                    <StackSwatch :tone="MARK_TONE[datenlageMark(state)]" />
                    <span>{{ DATENLAGE_STATE_META[state].label }}</span>
                  </dt>
                  <dd class="col-start-2 text-ink-secondary">{{ DATENLAGE_STATE_META[state].meaning }}</dd>
                </div>
              </dl>
            </section>
          </div>
        </div>
      </Disclosure>
    </div>

    <table :class="[TABLE, 'block @[40rem]:table @[40rem]:table-fixed']">
      <caption class="sr-only">
        {{ DATENLAGE_MATRIX_DE.caption }}
      </caption>
      <thead :class="[TABLE_HEAD, 'block @[40rem]:table-header-group']">
        <tr class="grid grid-cols-10 @[40rem]:table-row">
          <th scope="col" :class="[TABLE_HEAD_CELL, 'hidden @[40rem]:table-cell @[40rem]:w-[13.5rem]']">
            <span class="sr-only">{{ DATENLAGE_MATRIX_DE.stepColumn }}</span>
          </th>
          <th
            v-for="source in sources"
            :key="source.key"
            scope="col"
            :class="[TABLE_HEAD_CELL, 'block px-0 py-1.5 text-center text-xs font-medium whitespace-nowrap text-ink @max-[20rem]:text-[0.6875rem] @[40rem]:table-cell @[40rem]:py-2 @[40rem]:text-[0.8125rem]']"
          >
            <span aria-hidden="true">{{ source.code }}</span><span class="sr-only">{{ source.name }}</span>
          </th>
        </tr>
      </thead>

      <tbody v-for="(phase, pi) in phases" :key="phase.id" class="block @[40rem]:table-row-group">
        <tr class="block @[40rem]:table-row">
          <th
            :id="phase.id"
            :colspan="sources.length + 1"
            scope="rowgroup"
            :class="[SCROLL, pi > 0 && 'border-t border-hairline', 'block border-b border-hairline bg-page px-4 py-1.5 text-left text-[0.8125rem] font-semibold text-ink @[40rem]:table-cell']"
          >
            {{ phase.label }}
          </th>
        </tr>
        <template v-for="(key, si) in phase.steps" :key="key">
          <tr
            :id="stepOf(key).id"
            :class="[SCROLL, 'relative grid grid-cols-10 hover:bg-hover @[40rem]:static @[40rem]:table-row']"
          >
            <th
              scope="row"
              :class="[si > 0 && 'border-t border-hairline', 'col-span-full block p-0 text-left font-normal @[40rem]:relative @[40rem]:table-cell']"
            >
              <NuxtLink
                :to="toggleTo(stepOf(key).id)"
                replace
                :aria-expanded="open === stepOf(key).id ? 'true' : 'false'"
                :aria-controls="detailId(stepOf(key).id)"
                :class="['flex min-h-target w-full items-center gap-2 px-4 py-2 text-sm leading-snug font-medium text-ink', STRETCH]"
              >
                <UIcon
                  name="i-lucide-chevron-down"
                  class="size-4 shrink-0 text-ink-muted transition-transform"
                  :class="open === stepOf(key).id && 'rotate-180'"
                  aria-hidden="true"
                />
                <span>{{ stepOf(key).label }}</span>
              </NuxtLink>
            </th>
            <td
              v-for="source in sources"
              :key="source.key"
              :class="[si > 0 && '@[40rem]:border-t @[40rem]:border-hairline', 'flex h-8 items-center justify-center p-0 @[40rem]:table-cell @[40rem]:h-10 @[40rem]:text-center @[40rem]:align-middle']"
            >
              <StackSwatch :tone="MARK_TONE[datenlageMark(source.cells[key].state)]" size="cell" />
              <span class="sr-only"><span class="@[40rem]:hidden">{{ source.name }}: </span>{{ DATENLAGE_STATE_META[source.cells[key].state].label }}<template v-if="source.cells[key].reason">: {{ source.cells[key].reason }}</template></span>
            </td>
          </tr>
          <tr :id="detailId(stepOf(key).id)" :hidden="open !== stepOf(key).id" class="block @[40rem]:table-row">
            <td :colspan="sources.length + 1" class="block px-4 pt-1 pb-4 text-sm leading-relaxed text-ink-secondary @[40rem]:table-cell">
              <p>{{ stepOf(key).question }}</p>
              <dl class="mt-3 space-y-3">
                <div v-for="group in datenlageByState(key, sources)" :key="group.state">
                  <dt class="flex items-start gap-1.5 font-medium text-ink">
                    <StackSwatch :tone="MARK_TONE[datenlageMark(group.state)]" />
                    <span>{{ DATENLAGE_STATE_META[group.state].label }}</span>
                  </dt>
                  <dd>
                    <ul class="mt-1 list-none space-y-1 pl-0">
                      <li v-for="entry in group.entries" :key="entry.source.key">
                        <span class="text-ink">{{ entry.source.name }}</span><template v-if="datenlageCellText(entry.cell)">: {{ datenlageCellText(entry.cell) }}</template><template v-if="entry.cell.reason">{{ datenlageCellText(entry.cell) ? ' – ' : ': ' }}{{ entry.cell.reason }}</template>
                      </li>
                    </ul>
                  </dd>
                </div>
              </dl>
              <p v-if="stepOf(key).target" class="mt-3">
                <span class="font-medium text-ink">{{ DATENLAGE_MATRIX_DE.target }}:</span> {{ stepOf(key).target }}
              </p>
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>
