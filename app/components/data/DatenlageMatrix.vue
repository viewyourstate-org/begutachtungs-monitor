<script setup lang="ts">
/**
 * The overview of `/datenlage` (03.12.2026): the sources as rows under
 * their levels' bars, the steps as columns under their phases, each cell a
 * swatch of the charts' grammar (`StackSwatch`, `app/utils/chart.ts`). The
 * page passes the level groups, steps and phases; which mark a state draws
 * is the module's (`DATENLAGE_MARK_OF`), which tone a mark takes is this
 * component's (`MARK_TONE`), so no page draws a mark of its own.
 *
 * TURNED THE SAME DAY. The first matrix had the sources as columns under
 * short codes and the steps as rows. Sources grow without bound (more
 * levels, more countries), steps stay near ten, so the sources go down the
 * page and the steps across, as `WegMatrix` has ways down and stations
 * across. The section „Nach Quelle" dissolved into it: opening a row IS
 * opening a source. The EU is no row (its lawmaking walks other steps; the
 * sentence under the sheet says so).
 *
 * TWO THINGS OPEN, ONE AT A TIME, both links that work without JavaScript,
 * render open on the server and can be sent (`replace`, and a change of the
 * query alone never scrolls, `app/router.options.ts`):
 *  - a SOURCE's row, `?quelle=<id>`: in place under the row, its summary
 *    and its ten steps under the phases, each with its mark and words. The
 *    whole line is the link's target, by a stretched `::after` (one link,
 *    no script). Its anchor changes with the width, because a positioned
 *    `table-row` is not reliable in every browser and its overlay would
 *    cover the sheet: below 40rem the line is a grid `<tr>` and holds it;
 *    from 40rem the `<th>` holds it and it reaches the sheet's right edge
 *    (`right: calc(100% - 100cqw)`); a browser without container units
 *    drops that rule and keeps the name alone.
 *  - a STEP's column, `?schritt=<id>`: its head is the link. The column
 *    stands on a ground band, head and cells, and a panel under the head,
 *    above the first bar, says every source's words for the step, grouped
 *    by state, and the step's target.
 * Both answer with the hover ground, not an underline, in ink, not blue,
 * with the chevron of `Disclosure` where there is room for one. No detail
 * text is part of a link.
 *
 * ONE TABLE AT EVERY WIDTH, restyled by the sheet's width (`@container`, as
 * `WegMatrix`): a table from 40rem (10.25rem for the sources, ten equal
 * columns, a sticky head of the phases over the step names, a hairline
 * between the phases). Below it each source is a block, its name on a line
 * of its own and its ten swatches under it in three clusters, under a strip
 * that sticks to the window with the phase names over their clusters. No
 * step names and no step links there: ten targets of 29 to 36 px would
 * break the 44 px for touch. The phone's way to a step is the second fold
 * under the legend, „Was die Schritte heißen", which also explains the
 * short heads; an opened step's panel stands at the top of the body and
 * its swatch in every strip on the band. One markup and not two renderings
 * because every anchor must exist once and work at every width: a source's
 * row keeps its id (`#tirol`), a step's head its own (`#kundmachung`; below
 * 40rem the head row is laid flat and invisible, so the anchor still lands
 * at the strip). Below 40rem a swatch's hidden text names its step, since a
 * block has no column head a screen reader could fall back on. Below 20rem
 * (a phone of 320 to about 350 px) the swatches narrow (`StackSwatch`
 * `cell`), so two neighbours stay apart. The container variants are written
 * out in every class, so Tailwind finds them.
 *
 * EVERY FIGURE WHERE ITS MARK IS (03.12.2026). A measured figure stands
 * under its cell's words in both things that open (`DatenlageFigureNote`,
 * `datenlageFiguresAt`): in the opened source under the step, in the
 * opened step under the source's entry, the Länder's together as a line
 * of their own under the groups. An opened step whose step a need of the
 * text comparison belongs to (`datenlageBedarfAt`) closes with that block,
 * after its target. Both stood in sections at the page's end until then.
 *
 * ITS NEIGHBOURS (03.12.2026, `shared/utils/datenlageLinks.ts`). An
 * opened source ends with a row of quiet links to its drafts, its
 * Rechtslage and its section on `/quellen`; an opened step names, after
 * its target, the chapters of `/genauigkeit` that measure it, as a list
 * under the page's title, one quiet link per line (as one sentence joined
 * by „und" a heading kept its capital mid-sentence), or the table
 * „Was der Monitor selbst erschließt". Both stand in the opened panel, a
 * row below the stretched link of the source's line.
 *
 * Copy is `shared/utils/datenlage.ts`'s and `datenlageLinks.ts`'s.
 */
import {
  DATENLAGE_BEDARF_DE,
  DATENLAGE_MARKS,
  DATENLAGE_MATRIX_DE,
  DATENLAGE_NAMES_DE,
  DATENLAGE_SOURCE_PARAM,
  DATENLAGE_STATE_GROUPS,
  DATENLAGE_STATE_META,
  DATENLAGE_STEP_PARAM,
  datenlageBedarfAt,
  datenlageBedarfIntro,
  datenlageByState,
  datenlageCellRest,
  datenlageFigureSourceName,
  datenlageFiguresAt,
  datenlageMark,
  datenlageRowName,
  type DatenlageMark,
  type DatenlageSource,
  type DatenlageStep,
  type DatenlageStepInfo,
} from '#shared/utils/datenlage'
import { datenlageSourceLinks, datenlageStepLinks } from '#shared/utils/datenlageLinks'
import type { Level } from '#shared/utils/levels'
import type { StackTone } from '~/utils/chart'
import { TABLE, TABLE_HEAD } from '~/utils/table'

const props = defineProps<{
  groups: readonly { level: Level; label: string; sources: readonly DatenlageSource[] }[]
  steps: readonly DatenlageStepInfo[]
  phases: readonly { id: string; label: string; steps: readonly DatenlageStep[] }[]
  /** The source id `?quelle=` names, or null. */
  openSource: string | null
  /** The step id `?schritt=` names, or null. */
  openStep: string | null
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
const toneOf = (state: DatenlageSource['cells'][DatenlageStep]['state']) => MARK_TONE[datenlageMark(state)]

const route = useRoute()
const stepsByKey = computed(() => new Map(props.steps.map((s) => [s.key, s])))
const stepOf = (key: DatenlageStep) => stepsByKey.value.get(key)!
/** The columns in the phases' order, and where a phase begins among them. */
const columns = computed(() => props.phases.flatMap((p) => p.steps.map(stepOf)))
const phaseStarts = computed(() => {
  const starts = new Set<number>()
  let at = 0
  for (const phase of props.phases) {
    if (at > 0) starts.add(at)
    at += phase.steps.length
  }
  return starts
})
const span = computed(() => columns.value.length + 1)

/** The query without what opens something: one thing at a time, and the hash goes, so nothing scrolls. */
function restOfQuery() {
  const { [DATENLAGE_SOURCE_PARAM]: _source, [DATENLAGE_STEP_PARAM]: _step, ...rest } = route.query
  return rest
}
/** The address that opens a source or a step, or closes it when it is the open one. */
function toggleTo(param: string, id: string, isOpen: boolean) {
  const rest = restOfQuery()
  return { query: isOpen ? rest : { ...rest, [param]: id } }
}
/** The fold's link to a step: opens it and brings its column into view. */
const stepLink = (id: string) => ({ query: { ...restOfQuery(), [DATENLAGE_STEP_PARAM]: id }, hash: `#${id}` })

const detailId = (id: string) => `${id}-angaben`

/** The intro of „Was der Textvergleich bräuchte", the same in every step that has a need. */
const bedarfIntro = datenlageBedarfIntro()

/** Where an opened step leads, once per step: the chapters of `/genauigkeit` that measure it, or this page's table. */
const stepLinks = computed(() => new Map(props.steps.map((s) => [s.key, datenlageStepLinks(s.key)])))
/** The table on this page, with what stands open kept in the address. */
const onPage = (id: string) => ({ query: route.query, hash: `#${id}` })

/* Below 40rem, a strip of ten columns in three clusters, the gap between
 * clusters a column of its own; the first cell of the second and the third
 * cluster is placed after its gap, the rest follow. The phase names in the
 * strip span their clusters the same way. */
const STRIP = 'grid grid-cols-[repeat(4,minmax(0,1fr))_0.5rem_repeat(3,minmax(0,1fr))_0.5rem_repeat(3,minmax(0,1fr))]'
const STRIP_CELL: Record<number, string> = { 4: 'col-start-6', 7: 'col-start-10' }
const STRIP_PHASE = ['col-span-4', 'col-start-6 col-span-3', 'col-start-10 col-span-3']
/* From 40rem, a hairline before the first column of a phase. */
const PHASE_EDGE = '@[40rem]:border-l @[40rem]:border-hairline'
const edgeAt = (i: number) => phaseStarts.value.has(i) && PHASE_EDGE

/* The opened step's column: one step stronger than the hover ground, so a
 * hovered row still shows across it; in the sticky head laid on the white,
 * so no row shows through. Grey, no hue. */
const BAND = 'bg-[color-mix(in_srgb,var(--color-ink)_8%,transparent)]'
const BAND_HEAD = 'bg-[color-mix(in_srgb,var(--color-ink)_8%,var(--color-surface))]'

/* The link's hit area over its whole line (below 40rem the <tr>, from
 * 40rem the <th> plus the sheet's width), and its focus ring there, inside
 * the line so the frame's clipping cannot cut it (`railLink.ts` for the two
 * halves of the ring). */
const STRETCH = [
  'after:absolute after:inset-0 @[40rem]:after:right-[calc(100%_-_100cqw)] after:rounded-lg',
  'focus-ring-off focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent',
].join(' ')

/* A bar of the sheet, the levels' and before them the phases'. */
const BAR = 'block border-b border-hairline bg-page px-4 py-1.5 text-left text-[0.8125rem] font-semibold text-ink @[40rem]:table-cell'

/* The scroll margin of a row and a head: the sticky head's height and air. */
const SCROLL = 'scroll-mt-16'
</script>

<template>
  <div class="@container">
    <!-- The legend: the six marks, and under them two folds, what each
         state means and what each step asks. Open, they are help text, so
         they stand behind the help rule (`TermNote`). `#angaben` was a
         section's anchor until 03.12.2026; an old link lands on the fold,
         closed. -->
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
                    <StackSwatch :tone="toneOf(state)" />
                    <span>{{ DATENLAGE_STATE_META[state].label }}</span>
                  </dt>
                  <dd class="col-start-2 text-ink-secondary">{{ DATENLAGE_STATE_META[state].meaning }}</dd>
                </div>
              </dl>
            </section>
          </div>
        </div>
      </Disclosure>
      <!-- What each step asks (03.12.2026): the short heads in full, and on
           a phone, where the strip has no step links, the way to a step.
           Each name opens its step and brings its column into view. -->
      <Disclosure id="schritte" tone="secondary" :class="SCROLL">
        <template #summary>{{ DATENLAGE_NAMES_DE.stepsFold }}</template>
        <div class="mt-1 mb-3 grid gap-x-6 gap-y-4 border-l-4 border-baseline pl-4 text-sm @[40rem]:grid-cols-3">
          <section v-for="phase in phases" :key="phase.id" :aria-label="phase.label">
            <h3 class="font-semibold text-ink">{{ phase.label }}</h3>
            <ul class="mt-0.5 list-none space-y-1 pl-0">
              <li v-for="key in phase.steps" :key="key">
                <NuxtLink
                  :to="stepLink(stepOf(key).id)"
                  replace
                  class="-mx-2 flex min-h-target items-center rounded px-2 font-medium text-ink hover:bg-hover"
                >
                  {{ stepOf(key).label }}
                </NuxtLink>
                <p class="text-ink-secondary">{{ stepOf(key).question }}</p>
              </li>
            </ul>
          </section>
        </div>
      </Disclosure>
    </div>

    <table :class="[TABLE, 'block @[40rem]:table @[40rem]:table-fixed']">
      <caption class="sr-only">
        {{ DATENLAGE_MATRIX_DE.caption }}
      </caption>
      <colgroup class="hidden @[40rem]:table-column-group">
        <col class="w-[10.25rem]">
      </colgroup>
      <colgroup v-for="phase in phases" :key="phase.id" :span="phase.steps.length" class="hidden @[40rem]:table-column-group" />

      <thead :class="[TABLE_HEAD, 'block @[40rem]:table-header-group']">
        <!-- The phases over their steps; below 40rem over their clusters of
             swatches, the strip's hairline drawn by the row, so it runs
             through the gaps between the clusters. -->
        <tr :class="[STRIP, 'shadow-[inset_0_-1px_0_var(--color-hairline)] @[40rem]:table-row @[40rem]:shadow-none']">
          <th rowspan="2" scope="col" class="hidden border-b border-hairline bg-surface @[40rem]:table-cell">
            <span class="sr-only">{{ DATENLAGE_MATRIX_DE.sourceColumn }}</span>
          </th>
          <th
            v-for="(phase, pi) in phases"
            :id="phase.id"
            :key="phase.id"
            :colspan="phase.steps.length"
            scope="colgroup"
            :class="[
              SCROLL,
              STRIP_PHASE[pi],
              pi > 0 && PHASE_EDGE,
              'flex items-end justify-center px-0.5 pt-2 pb-1.5 text-center text-[0.6875rem] leading-tight font-semibold text-ink @[40rem]:table-cell @[40rem]:px-1 @[40rem]:pt-2 @[40rem]:pb-0.5 @[40rem]:align-bottom @[40rem]:text-xs',
            ]"
          >
            {{ phase.label }}
          </th>
        </tr>
        <!-- The step names, each the link that opens its column. Below 40rem
             laid flat and invisible (out of the tab order and the
             accessibility tree), so `#frist` still lands at the strip. -->
        <tr :class="[STRIP, 'invisible h-0 overflow-hidden @[40rem]:visible @[40rem]:table-row @[40rem]:h-auto']">
          <th
            v-for="(step, i) in columns"
            :id="step.id"
            :key="step.key"
            scope="col"
            :class="[
              SCROLL,
              STRIP_CELL[i],
              edgeAt(i),
              openStep === step.id ? BAND_HEAD : 'bg-surface',
              'block border-b border-hairline p-0 align-bottom font-medium @[40rem]:table-cell',
            ]"
          >
            <NuxtLink
              :to="toggleTo(DATENLAGE_STEP_PARAM, step.id, openStep === step.id)"
              replace
              :aria-expanded="openStep === step.id ? 'true' : 'false'"
              :aria-controls="detailId(step.id)"
              class="focus-ring-off flex min-h-target w-full items-end justify-center px-0 pt-1 pb-1.5 text-center text-[0.6875rem] leading-tight text-ink hyphens-manual hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
            >
              {{ step.head }}
            </NuxtLink>
          </th>
        </tr>
      </thead>

      <!-- An opened step: its panel under the head, above the first bar. -->
      <tbody class="block @[40rem]:table-row-group">
        <tr v-for="step in columns" :id="detailId(step.id)" :key="step.key" :hidden="openStep !== step.id" class="block @[40rem]:table-row">
          <td :colspan="span" class="block border-b border-hairline px-4 pt-2 pb-4 text-sm leading-relaxed text-ink-secondary @[40rem]:table-cell @[40rem]:pt-3">
            <template v-if="openStep === step.id">
              <!-- Below 40rem the strip has no step head: the step's name
                   stands here, and closes it as the head does. -->
              <NuxtLink
                :to="toggleTo(DATENLAGE_STEP_PARAM, step.id, true)"
                replace
                aria-expanded="true"
                :aria-controls="detailId(step.id)"
                class="-mx-2 mb-1 flex min-h-target w-fit items-center gap-2 rounded px-2 font-semibold text-ink hover:bg-hover @[40rem]:hidden"
              >
                <UIcon name="i-lucide-chevron-down" class="size-4 shrink-0 rotate-180 text-ink-muted" aria-hidden="true" />
                <span>{{ step.label }}</span>
              </NuxtLink>
              <p>{{ step.question }}</p>
              <dl class="mt-3 space-y-3">
                <div v-for="group in datenlageByState(step.key, groups.flatMap((g) => g.sources))" :key="group.state">
                  <dt class="flex items-start gap-1.5 font-medium text-ink">
                    <StackSwatch :tone="toneOf(group.state)" />
                    <span>{{ DATENLAGE_STATE_META[group.state].label }}</span>
                  </dt>
                  <dd>
                    <ul class="mt-1 list-none space-y-1 pl-0">
                      <li v-for="entry in group.entries" :key="entry.source.key">
                        <span class="text-ink">{{ entry.source.name }}</span>{{ datenlageCellRest(entry.cell) }}
                        <DatenlageFigureNote :figures="datenlageFiguresAt(entry.source.key, step.key)" />
                      </li>
                    </ul>
                  </dd>
                </div>
              </dl>
              <!-- A figure of the Länder together: no source's entry, a
                   line of its own under the groups. -->
              <div v-if="datenlageFiguresAt('laender', step.key).length > 0" class="mt-3">
                <span class="text-ink">{{ datenlageFigureSourceName('laender') }}</span>
                <DatenlageFigureNote :figures="datenlageFiguresAt('laender', step.key)" />
              </div>
              <p v-if="step.target" class="mt-3">
                <span class="font-medium text-ink">{{ DATENLAGE_MATRIX_DE.target }}:</span> {{ step.target }}
              </p>
              <!-- How the monitor's own reading of this step is measured
                   (03.12.2026): the chapters of `/genauigkeit` as a list
                   under the page's title, each a quiet link of the row of
                   links at the end of an opened source; for the links the
                   monitor makes itself, the table that counts them. -->
              <div v-if="stepLinks.get(step.key)?.genauigkeit" class="mt-3">
                <p :id="`${step.id}-genauigkeit`" class="font-medium text-ink">{{ stepLinks.get(step.key)!.genauigkeit!.title }}</p>
                <ul :aria-labelledby="`${step.id}-genauigkeit`" class="list-none pl-0">
                  <li v-for="link in stepLinks.get(step.key)!.genauigkeit!.chapters" :key="link.href">
                    <NuxtLink :to="link.href" class="inline-flex min-h-target items-center link-quiet">{{ link.label }}</NuxtLink>
                  </li>
                </ul>
              </div>
              <p v-if="stepLinks.get(step.key)?.erschlossen" class="mt-3">
                <NuxtLink :to="onPage(stepLinks.get(step.key)!.erschlossen!.id)" class="inline-flex min-h-target items-center link-quiet">{{ stepLinks.get(step.key)!.erschlossen!.label }}</NuxtLink>
              </p>
              <!-- What the text comparison would need for this step: the
                   section of that name at the page's end until 03.12.2026,
                   its heading, intro and groups unchanged. Folded under its
                   heading: open, it made the step's panel a third longer and
                   pushed the rows a screen and a half down. It is content,
                   not help, so it stands behind no help rule. -->
              <Disclosure v-if="datenlageBedarfAt(step.key).length > 0" class="mt-2">
                <template #summary>{{ DATENLAGE_BEDARF_DE.heading }}</template>
                <p class="mt-1">
                  {{ bedarfIntro.before }}<NuxtLink :to="bedarfIntro.link.href" class="link-inline">{{ bedarfIntro.link.label }}</NuxtLink>{{ bedarfIntro.after }}
                </p>
                <dl class="mt-2 space-y-3">
                  <div v-for="group in datenlageBedarfAt(step.key)" :key="group.from">
                    <dt class="font-medium text-ink">{{ group.from }}</dt>
                    <dd>
                      <ul class="mt-1 list-none space-y-2 pl-0">
                        <li v-for="need in group.needs" :key="need.what">
                          <span class="block text-ink">{{ need.what }}</span>
                          <span class="block">{{ need.today }}</span>
                        </li>
                      </ul>
                    </dd>
                  </div>
                </dl>
              </Disclosure>
            </template>
          </td>
        </tr>
      </tbody>

      <tbody v-for="(group, gi) in groups" :key="group.level" class="block @[40rem]:table-row-group">
        <tr class="block @[40rem]:table-row">
          <th :colspan="span" scope="rowgroup" :class="[BAR, gi > 0 && 'border-t border-hairline']">
            {{ group.label }}
          </th>
        </tr>
        <template v-for="(source, si) in group.sources" :key="source.key">
          <tr
            :id="source.id"
            :class="[SCROLL, STRIP, 'relative hover:bg-hover @[40rem]:static @[40rem]:table-row']"
          >
            <th
              scope="row"
              :class="[si > 0 && 'border-t border-hairline', 'col-span-full block p-0 text-left font-normal @[40rem]:relative @[40rem]:table-cell']"
            >
              <NuxtLink
                :to="toggleTo(DATENLAGE_SOURCE_PARAM, source.id, openSource === source.id)"
                replace
                :aria-expanded="openSource === source.id ? 'true' : 'false'"
                :aria-controls="detailId(source.id)"
                :class="['flex min-h-target w-full items-center gap-2 py-2 pr-2 pl-4 text-sm leading-snug font-medium text-ink', STRETCH]"
              >
                <UIcon
                  name="i-lucide-chevron-down"
                  class="size-4 shrink-0 text-ink-muted transition-transform"
                  :class="openSource === source.id && 'rotate-180'"
                  aria-hidden="true"
                />
                <span>{{ datenlageRowName(source) }}</span>
              </NuxtLink>
            </th>
            <td
              v-for="(step, i) in columns"
              :key="step.key"
              :class="[
                STRIP_CELL[i],
                edgeAt(i),
                si > 0 && '@[40rem]:border-t @[40rem]:border-hairline',
                openStep === step.id && BAND,
                'flex h-8 items-center justify-center p-0 @[40rem]:table-cell @[40rem]:h-10 @[40rem]:text-center @[40rem]:align-middle',
              ]"
            >
              <StackSwatch :tone="toneOf(source.cells[step.key].state)" size="cell" />
              <span class="sr-only"><span class="@[40rem]:hidden">{{ step.label }}: </span>{{ DATENLAGE_STATE_META[source.cells[step.key].state].label }}{{ datenlageCellRest(source.cells[step.key]) }}</span>
            </td>
          </tr>
          <!-- An opened source: its summary, then its steps under the
               phases, each with its mark and words; from 40rem in two
               columns, the words starting where the swatches do. The
               names' column keeps its width for that, so a long name
               („Textgegenüberstellung") breaks at its soft hyphens
               (`head`) instead of running into the marks. -->
          <tr :id="detailId(source.id)" :hidden="openSource !== source.id" class="block @[40rem]:table-row">
            <td :colspan="span" class="block px-4 pt-1 pb-4 text-sm leading-relaxed text-ink-secondary @[40rem]:table-cell">
              <template v-if="openSource === source.id">
                <p>{{ source.summary }}</p>
                <section v-for="phase in phases" :key="phase.id" :aria-label="phase.label" class="mt-3">
                  <h3 class="text-[0.8125rem] font-semibold text-ink">{{ phase.label }}</h3>
                  <dl class="mt-1 space-y-2 @[40rem]:space-y-1">
                    <div v-for="key in phase.steps" :key="key" class="@[40rem]:grid @[40rem]:grid-cols-[9.25rem_1fr]">
                      <dt class="text-ink hyphens-manual @[40rem]:pr-2">{{ stepOf(key).head }}</dt>
                      <dd class="flex gap-1.5">
                        <StackSwatch :tone="toneOf(source.cells[key].state)" />
                        <div>
                          <span class="font-medium text-ink">{{ DATENLAGE_STATE_META[source.cells[key].state].label }}</span>{{ datenlageCellRest(source.cells[key]) }}
                          <DatenlageFigureNote :figures="datenlageFiguresAt(source.key, key)" />
                        </div>
                      </dd>
                    </div>
                  </dl>
                </section>
                <!-- Its neighbours (03.12.2026): its drafts, its law, its
                     licence, each named by where it lands. Below the
                     opened row, so no part of the row's stretched link. -->
                <ul class="mt-3 flex list-none flex-wrap gap-x-4 pl-0">
                  <li v-for="link in datenlageSourceLinks(source.key)" :key="link.href">
                    <NuxtLink :to="link.href" class="inline-flex min-h-target items-center link-quiet">{{ link.label }}</NuxtLink>
                  </li>
                </ul>
              </template>
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>
