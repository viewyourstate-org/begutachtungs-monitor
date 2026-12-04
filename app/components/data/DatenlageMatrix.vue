<script setup lang="ts">
/**
 * A sheet of `/datenlage` (03.12.2026): the sources as rows under
 * their levels' bars, the steps as columns under their phases, each cell a
 * mark (`DatenlageMark`, 04.12.2026: the fill is the source, the frame is
 * the monitor; a tone of the charts' `StackSwatch` per state until then).
 * The page passes a sheet (`shared/utils/datenlageSheet.ts`): its bars and
 * rows, steps and phases, figures, and what closes an opened step or row;
 * which mark a cell draws and which words stand for it are the modules'
 * (`datenlageCellMark`, `datenlageCellLabel`, `datenlageSheetLegend`), so
 * no page draws a mark of its own.
 *
 * ONE COMPONENT, THREE SHEETS (04.12.2026). It drew the drafts' matrix
 * alone and called the drafts' module directly; since the blocks
 * „Gesetzgebung der EU" and „Anliegen" became tables in the same grammar it
 * draws any sheet from its data, with one markup. Over each sheet the
 * legend lists the fills and frames that sheet draws, and „Was die Angaben
 * heißen" what its cells use. Every row id and step id is unique on the page, so
 * `?quelle=` and `?schritt=` open one thing in one sheet; the drafts' ids
 * did not change.
 *
 * TURNED THE SAME DAY. The first matrix had the sources as columns under
 * short codes and the steps as rows. Sources grow without bound (more
 * levels, more countries), steps stay near ten, so the sources go down the
 * page and the steps across, as `WegMatrix` has ways down and stations
 * across. The section „Nach Quelle" dissolved into it: opening a row IS
 * opening a source. The EU is no row: its lawmaking walks other steps and
 * has a sheet of its own.
 *
 * TWO THINGS OPEN, ONE AT A TIME, both links that work without JavaScript,
 * render open on the server and can be sent (`replace`, and a change of the
 * query alone never scrolls, `app/router.options.ts`). Sent and loaded
 * afresh, the address brings the opened row, or the opened step's panel,
 * into view under the sticky head, as its anchor would: the opened one is
 * marked `data-deep-link`, which `hash-anchor.client.ts` holds on a first
 * load without a hash (a second reader's test, 04.12.2026). A step's anchor
 * is its head, a cell of the sticky head; once the head sticks, the cell's
 * place is where it sticks, not where it stands, and a load of
 * `?schritt=eu-vorhaben#eu-vorhaben` from 44rem ended with the panel's
 * first lines under the head (the browser's jump went 230 px too far, and
 * a correction measured from the stuck cell came back 39). So an opened
 * step's head names its panel (`data-anchor-target`), which does not
 * stick, and the panel lands with its top at the head's bottom edge, its
 * margin the head's measured height (`ROW_SCROLL`):
 *  - a SOURCE's row, `?quelle=<id>`: in place under the row, its summary
 *    and its ten steps under the phases, each with its mark and words. The
 *    whole line is the link's target, by a stretched `::after` (one link,
 *    no script). Its anchor changes with the width, because a positioned
 *    `table-row` is not reliable in every browser and its overlay would
 *    cover the sheet: below 44rem the line is a grid `<tr>` and holds it;
 *    from 44rem the `<th>` holds it and it reaches the sheet's right edge
 *    (`right: calc(100% - 100cqw)`); a browser without container units
 *    drops that rule and keeps the name alone.
 *  - a STEP's column, `?schritt=<id>`: its head is the link. The column
 *    stands on a ground band, head and cells, and a panel under the head,
 *    above the first bar, says every source's words for the step, grouped
 *    by mark (the combination of the two answers, 04.12.2026; by state
 *    until then), and what the monitor would need for the step.
 * Both answer with the hover ground, not an underline, in ink, not blue,
 * with the chevron of `Disclosure` where there is room for one. No detail
 * text is part of a link.
 *
 * ONE TABLE AT EVERY WIDTH, restyled by the sheet's width (`@container`, as
 * `WegMatrix`): a table from 44rem (10.75rem for the sources, so
 * „Parlament und RIS" stands on one line, equal step columns, a sticky head
 * of the phases over the step names, a hairline between the phases). 40rem
 * until 04.12.2026: at a sheet of 650 px the ten heads of the drafts had
 * 48.6 px and „Kundmachung" overran its column; from 44rem the narrowest
 * column is 53.2 px and every head line fits. Below it each source is a
 * block, its name on a line of its own and its marks under it, one
 * cluster per phase (derived from the sheet's phases), under a strip that
 * sticks to the window with the phase names over their clusters; the step
 * heads are laid flat and invisible there. The step names stood upright
 * over their marks from 03.12.2026 (a first reader could not tell the
 * squares apart on a phone) and went on 04.12.2026: upright text is not
 * readable. The opened row names every step. The phone's way to a step is
 * the second fold under the legend, „Was die Schritte heißen", which also
 * explains the short heads (a column of 27 to 49 px would break the 44 px
 * for touch); an opened step's panel stands at the top of the body, with
 * its name, and its mark in every row on the band. One markup and not
 * two renderings because every anchor must exist once and work at every
 * width: a source's row keeps its id (`#tirol`), a step's head its own
 * (`#kundmachung`). Below 44rem a mark's hidden text names its step, as
 * a block has no column head a screen reader could fall back on. A row's
 * scroll margin is the sticky head's measured height (`ROW_SCROLL`). Below 20rem (a phone
 * of 320 to about 350 px) the marks narrow (`DatenlageMark` `cell`), so
 * two neighbours stay apart. The container variants are written out in
 * every class, so Tailwind finds them.
 *
 * EVERY FIGURE WHERE ITS MARK IS (03.12.2026). A measured figure stands
 * under its cell's words in both things that open (`DatenlageFigureNote`,
 * `datenlageSheetFiguresAt`): in the opened source under the step, in the
 * opened step under the source's entry; a figure of several rows together
 * (the Länder's, the Petitionen's and Bürgerinitiativen's) as a line of its
 * own under the groups, and in each opened row it names. An opened step
 * whose step a need of the text comparison belongs to (`needs`) closes with
 * that block, after its need. Both stood in sections at the page's end
 * until then.
 *
 * ITS NEIGHBOURS (03.12.2026, `shared/utils/datenlageLinks.ts`). An
 * opened source ends with a row of quiet links to its drafts, its
 * Rechtslage and its section on `/quellen`; an opened step names, after
 * its need, the chapters of `/genauigkeit` that measure it, as a list
 * under the page's title, one quiet link per line (as one sentence joined
 * by „und" a heading kept its capital mid-sentence). Both stand in the
 * opened panel, a row below the stretched link of the source's line. „Weg"
 * and „Kundmachung" linked the table „Was der Monitor selbst erschließt"
 * until 04.12.2026; its counts stand at their cells since.
 *
 * TWO TABLES FOLDED IN (04.12.2026). The tables „Was der Monitor selbst
 * erschließt" and „Was wieder verschwindet" stood between the first and
 * the second sheet and said again what the cells say; what they alone
 * said stands here now: a count as a figure at its cell, the Bund's join
 * of RIS and Parliament under its row's summary (the row's `figures`, in
 * no opened step), and whether the monitor keeps what disappears as one
 * sentence in the opened step (`keptByMonitor`), before its need.
 *
 * A ROW WITHOUT MARKS (04.12.2026, `DatenlageSheetAbsentRow`). Where a bar
 * promises a row and the thing its rows stand for does not exist there
 * (Wien under „Länder · Petition an den Landtag"), the row is drawn after
 * the bar's other rows with its name where theirs stand and a sentence,
 * with a gap sentence under it where the monitor leaves something out
 * (`GapNote`), across the step columns, below 44rem under the name. It is
 * no link, has no chevron and no opened panel, and stands in no opened
 * step.
 *
 * Copy is `shared/utils/datenlage.ts`'s, the sheets' modules' and
 * `datenlageLinks.ts`'s.
 */
import {
  DATENLAGE_BEDARF_DE,
  DATENLAGE_MATRIX_DE,
  DATENLAGE_NAMES_DE,
  DATENLAGE_SOURCE_PARAM,
  DATENLAGE_STEP_PARAM,
  datenlageBedarfIntro,
  datenlageCellLabel,
  datenlageCellMark,
  datenlageCellRest,
} from '#shared/utils/datenlage'
import {
  datenlageSheetByMark,
  datenlageSheetFiguresAt,
  datenlageSheetJointFiguresAt,
  datenlageSheetKey,
  datenlageSheetLegend,
  datenlageSheetRowFiguresAt,
  type DatenlageSheet,
  type DatenlageSheetFigure,
  type DatenlageSheetStep,
} from '#shared/utils/datenlageSheet'
import { TABLE, TABLE_HEAD } from '~/utils/table'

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

/** The legend: the fills and frames this sheet draws; the fold: what its cells use. */
const legend = computed(() => datenlageSheetLegend(props.sheet))
const keyGroups = computed(() => datenlageSheetKey(props.sheet))

/** An opened step's joint figures, one line per name. */
function jointLines(step: string): { name: string; figures: DatenlageSheetFigure[] }[] {
  const lines = new Map<string, DatenlageSheetFigure[]>()
  for (const f of datenlageSheetJointFiguresAt(props.sheet, step)) lines.set(f.joint!, [...(lines.get(f.joint!) ?? []), f])
  return [...lines].map(([name, figures]) => ({ name, figures }))
}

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

/* Below 44rem, a strip of the sheet's columns in one cluster per phase,
 * the gap between clusters a column of its own; the first cell of every
 * cluster after the first is placed after its gap, the rest follow. The
 * phase names in the strip span their clusters the same way. Derived from
 * the sheet's phases (four, three and three columns for the drafts), as
 * inline grid lines: a `table-row` or `table-cell` from 44rem ignores them.
 * The strip and every row of marks have side padding (a first reader's
 * test, 04.12.2026: at 320 px a row's first and last mark nearly touched
 * the card's rounded border); a row's name keeps its place under the
 * bar's. Below 20rem only until a second reader's test the same night: at
 * 390 px „Danach" touched the card's right edge, at 360 px a row's first
 * mark stood 4.5 px from its border. So at every width below 44rem. */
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
 * stands, and only there. On every head it cost the long names a line
 * („Textgegenüberstellung" in three, 04.12.2026); a head with no hairline
 * beside it may use its whole column. */
const headPad = (i: number) => [phaseStarts.value.has(i) && 'pl-1', phaseStarts.value.has(i + 1) && 'pr-1']

/* The opened step's column: one step stronger than the hover ground, so a
 * hovered row still shows across it; in the sticky head laid on the white,
 * so no row shows through. Grey, no hue. */
const BAND = 'bg-[color-mix(in_srgb,var(--color-ink)_8%,transparent)]'
const BAND_HEAD = 'bg-[color-mix(in_srgb,var(--color-ink)_8%,var(--color-surface))]'

/* The link's hit area over its whole line (below 44rem the <tr>, from
 * 44rem the <th> plus the sheet's width), and its focus ring there, inside
 * the line so the frame's clipping cannot cut it (`railLink.ts` for the two
 * halves of the ring). */
const STRETCH = [
  'after:absolute after:inset-0 @[44rem]:after:right-[calc(100%_-_100cqw)] after:rounded-lg',
  'focus-ring-off focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent',
].join(' ')

/* A bar of the sheet, the levels' and before them the phases'. Its padding
 * and bottom hairline are set where it is drawn: a bar with a note
 * (`group.note`, 04.12.2026) hands both to the note's row, so the two read
 * as one band. */
const BAR = 'block bg-page px-4 text-left text-[0.8125rem] font-semibold text-ink @[44rem]:table-cell'

/* The two folds under the legend (04.12.2026, maintainer): their toggles
 * side by side, one open at a time, the opened one's text under both at the
 * legend's full width. Two native <details> could not do that: a fold's
 * text stands inside its <details>, so the second toggle sat under the
 * first one's open text. So buttons in the disclosure pattern
 * (`aria-expanded`), in `Disclosure`'s look, and panels shown by state.
 * The price: without JavaScript a fold does not open, and the browser's
 * find-in-page no longer opens a closed one (`hidden="until-found"` would,
 * but Vue renders `hidden` on the server as a plain switch). An old link
 * to a fold's anchor (`#angaben`) opens it. */
type Fold = 'meanings' | 'steps'
const FOLDS: readonly Fold[] = ['meanings', 'steps']
const openFold = ref<Fold | null>(null)
const toggleFold = (fold: Fold) => {
  openFold.value = openFold.value === fold ? null : fold
}
const foldLabel = (fold: Fold) => (fold === 'meanings' ? DATENLAGE_MATRIX_DE.meanings : DATENLAGE_NAMES_DE.stepsFold)
const foldPanelId = (fold: Fold) => `${props.sheet.folds[fold]}-text`
onMounted(() => {
  const fold = FOLDS.find((f) => route.hash === `#${props.sheet.folds[f]}`)
  if (fold) openFold.value = fold
})

/* The scroll margin of a head and a fold: the sticky head's height and air. */
const SCROLL = 'scroll-mt-16'

/* A row's scroll margin is the sticky head's own height, measured
 * (`--datenlage-head`), so a row followed by its address (`#tirol`) lands
 * with its top edge at the head's bottom edge, and nothing of the row above
 * shows. The head's height differs by sheet and width (phase names that
 * break on a phone's strip, the heads that break in the table); a fixed
 * margin until a first reader's test (04.12.2026) left half-cut marks of
 * the row above under a phone's strip and set a row's name against the
 * Anliegen's taller head. Without JavaScript the fixed margin stays. */
const ROW_SCROLL = 'scroll-mt-[var(--datenlage-head,4rem)]'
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
    <!-- The legend: the marks this sheet draws, and under them two folds, what each
         mark means and what each step asks. Open, they are help text, so
         they stand behind the help rule (`TermNote`). `#angaben` was a
         section's anchor until 03.12.2026; an old link opens the fold. -->
    <div class="border-b border-hairline px-4 pt-3 pb-0.5">
      <!-- A line for the fill and a line for the frame, each under its
           lead, and the dot alone (04.12.2026). From 32rem the leads stand
           in a column of their own and every line's marks start at the
           same indent, a wrapped entry under the first one, the dot's line
           too (maintainer, 04.12.2026: flowing on after the lead, a
           wrapped fill started under „Füllung" and read as a line of its
           own). Below 32rem a lead stands over its marks, and the dot's line keeps
           the air of a new lead, so it does not read as a frame. -->
      <div class="grid gap-y-1 text-sm text-ink-secondary @[32rem]:grid-cols-[auto_1fr] @[32rem]:gap-x-4">
        <div v-for="line in legend" :key="line.key" class="contents">
          <span v-if="line.lead" class="font-medium text-ink not-first:mt-1 @[32rem]:col-start-1 @[32rem]:not-first:mt-0">{{ line.lead }}</span>
          <ul role="list" :aria-label="line.lead ?? undefined" :class="[!line.lead && 'mt-1 @[32rem]:mt-0', 'flex list-none flex-wrap items-start gap-x-4 gap-y-1 pl-0 @[32rem]:col-start-2']">
            <li v-for="entry in line.entries" :key="entry.key" class="flex items-start gap-1.5">
              <DatenlageMark :mark="entry.mark" />
              <span>{{ entry.label }}</span>
            </li>
          </ul>
        </div>
      </div>
      <div class="mt-0.5 flex flex-wrap gap-x-6">
        <button
          v-for="fold in FOLDS"
          :id="sheet.folds[fold]"
          :key="fold"
          type="button"
          :aria-expanded="openFold === fold"
          :aria-controls="foldPanelId(fold)"
          :class="[SCROLL, '-mx-2 flex min-h-target cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm font-medium text-ink-secondary hover:bg-hover']"
          @click="toggleFold(fold)"
        >
          <UIcon
            name="i-lucide-chevron-down"
            class="size-4 shrink-0 text-ink-muted transition-transform"
            :class="openFold === fold && 'rotate-180'"
            aria-hidden="true"
          />
          {{ foldLabel(fold) }}
        </button>
      </div>
      <div
        v-show="openFold === 'meanings'"
        :id="foldPanelId('meanings')"
      >
        <div class="mt-1 mb-3 border-l-4 border-baseline pl-4">
          <!-- Three short lists, not one: the fill and the frame are the
               two answers the page exists for. Each entry with the mark
               the table draws for it; a frame drawn around the dark fill. -->
          <div class="grid gap-x-8 gap-y-5 text-sm @[32rem]:grid-cols-2">
            <section v-for="group in keyGroups" :key="group.key" :aria-label="group.heading">
              <h3 class="font-semibold text-ink">{{ group.heading }}</h3>
              <dl class="mt-1 space-y-2">
                <div v-for="entry in group.entries" :key="entry.key" class="grid grid-cols-[1.5rem_1fr] gap-x-1.5">
                  <dt class="col-span-2 flex gap-1.5 font-medium text-ink">
                    <DatenlageMark :mark="entry.mark" />
                    <span>{{ entry.label }}</span>
                  </dt>
                  <dd class="col-start-2 text-ink-secondary">{{ entry.meaning }}</dd>
                </div>
              </dl>
            </section>
          </div>
        </div>
      </div>
      <!-- What each step asks (03.12.2026): the short heads in full, and on
           a phone, where the strip has no step links, the way to a step.
           Each name opens its step and brings its column into view. -->
      <div
        v-show="openFold === 'steps'"
        :id="foldPanelId('steps')"
      >
        <div class="mt-1 mb-3 grid gap-x-6 gap-y-4 border-l-4 border-baseline pl-4 text-sm @[44rem]:grid-cols-3">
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
      </div>
    </div>

    <table :class="[TABLE, 'block @[44rem]:table @[44rem]:table-fixed']">
      <caption class="sr-only">
        {{ sheet.caption }}
      </caption>
      <colgroup class="hidden @[44rem]:table-column-group">
        <col class="w-[10.75rem]">
      </colgroup>
      <colgroup v-for="phase in phases" :key="phase.id" :span="phase.steps.length" class="hidden @[44rem]:table-column-group" />

      <thead ref="head" :class="[TABLE_HEAD, 'block @[44rem]:table-header-group']">
        <!-- The phases over their steps; below 44rem over their clusters of
             marks, the strip's hairline drawn by the row, so it runs
             through the gaps between the clusters. -->
        <tr :class="[STRIP, 'shadow-[inset_0_-1px_0_var(--color-hairline)] @[44rem]:table-row @[44rem]:shadow-none']" :style="stripStyle">
          <th rowspan="2" scope="col" class="hidden border-b border-hairline bg-surface @[44rem]:table-cell">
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
              SCROLL,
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
             strip names the phases only (04.12.2026), and a phone opens a
             step from the fold „Was die Schritte heißen". -->
        <tr :class="[STRIP, 'invisible h-0 overflow-hidden @[44rem]:visible @[44rem]:table-row @[44rem]:h-auto']" :style="stripStyle">
          <th
            v-for="(step, i) in columns"
            :id="step.id"
            :key="step.key"
            scope="col"
            :data-anchor-target="openStep === step.id ? detailId(step.id) : undefined"
            :style="stripCellStyle(i)"
            :class="[
              SCROLL,
              edgeAt(i),
              openStep === step.id ? BAND_HEAD : 'bg-surface',
              'block border-b border-hairline p-0 align-bottom font-medium @[44rem]:table-cell',
            ]"
          >
            <NuxtLink
              :to="toggleTo(DATENLAGE_STEP_PARAM, step.id, openStep === step.id)"
              replace
              :aria-expanded="openStep === step.id ? 'true' : 'false'"
              :aria-controls="detailId(step.id)"
              :class="['focus-ring-off flex min-h-target w-full items-end justify-center px-0 pt-1 pb-1.5 text-center text-[0.6875rem] leading-tight text-ink hyphens-manual hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent', headPad(i)]"
            >
              {{ step.head }}
            </NuxtLink>
          </th>
        </tr>
      </thead>

      <!-- An opened step: its panel under the head, above the first bar. -->
      <tbody class="block @[44rem]:table-row-group">
        <tr
          v-for="step in columns"
          :id="detailId(step.id)"
          :key="step.key"
          :hidden="openStep !== step.id"
          :data-deep-link="openStep === step.id || undefined"
          :class="[ROW_SCROLL, 'block @[44rem]:table-row']"
        >
          <td :colspan="span" class="block border-b border-hairline px-4 pt-2 pb-4 text-sm leading-relaxed text-ink-secondary @[44rem]:table-cell @[44rem]:pt-3">
            <template v-if="openStep === step.id">
              <!-- Below 44rem the strip has no step head: the step's name
                   stands here, and closes it as the head does. -->
              <NuxtLink
                :to="toggleTo(DATENLAGE_STEP_PARAM, step.id, true)"
                replace
                aria-expanded="true"
                :aria-controls="detailId(step.id)"
                class="-mx-2 mb-1 flex min-h-target w-fit items-center gap-2 rounded px-2 font-semibold text-ink hover:bg-hover @[44rem]:hidden"
              >
                <UIcon name="i-lucide-chevron-down" class="size-4 shrink-0 rotate-180 text-ink-muted" aria-hidden="true" />
                <span>{{ step.label }}</span>
              </NuxtLink>
              <p>{{ step.question }}</p>
              <dl class="mt-3 space-y-3">
                <div v-for="group in datenlageSheetByMark(sheet, step.key)" :key="group.mark">
                  <dt class="flex items-start gap-1.5 font-medium text-ink">
                    <DatenlageMark :mark="group.mark" />
                    <span>{{ group.label }}</span>
                  </dt>
                  <dd>
                    <ul class="mt-1 list-none space-y-1 pl-0">
                      <li v-for="entry in group.entries" :key="entry.row.key">
                        <span class="text-ink">{{ entry.row.name }}</span>{{ datenlageCellRest(entry.cell) }}
                        <DatenlageFigureNote :figures="datenlageSheetRowFiguresAt(sheet, entry.row.key, step.key)" />
                      </li>
                    </ul>
                  </dd>
                </div>
              </dl>
              <!-- A figure of several rows together (the Länder's): no
                   row's entry, a line of its own under the groups. -->
              <div v-for="line in jointLines(step.key)" :key="line.name" class="mt-3">
                <span class="text-ink">{{ line.name }}</span>
                <DatenlageFigureNote :figures="line.figures" />
              </div>
              <!-- Whether the monitor keeps what a source takes offline
                   at this step (04.12.2026; a column of „Was wieder
                   verschwindet" until then). -->
              <p v-if="step.keptByMonitor" class="mt-3">
                {{ step.keptByMonitor }}
              </p>
              <p v-if="step.needed" class="mt-3">
                <span class="font-medium text-ink">{{ DATENLAGE_MATRIX_DE.needed }}:</span> {{ step.needed }}
              </p>
              <!-- How the monitor's own reading of this step is measured
                   (03.12.2026): the chapters of `/genauigkeit` as a list
                   under the page's title, each a quiet link of the row of
                   links at the end of an opened source. -->
              <div v-if="step.measured" class="mt-3">
                <p :id="`${step.id}-genauigkeit`" class="font-medium text-ink">{{ step.measured.title }}</p>
                <ul :aria-labelledby="`${step.id}-genauigkeit`" class="list-none pl-0">
                  <li v-for="link in step.measured.chapters" :key="link.href">
                    <NuxtLink :to="link.href" class="inline-flex min-h-target items-center link-quiet">{{ link.label }}</NuxtLink>
                  </li>
                </ul>
              </div>
              <!-- What the text comparison would need for this step: the
                   section of that name at the page's end until 03.12.2026,
                   its heading, intro and groups unchanged. Folded under its
                   heading: open, it made the step's panel a third longer and
                   pushed the rows a screen and a half down. It is content,
                   not help, so it stands behind no help rule. -->
              <Disclosure v-if="step.needs?.length" class="mt-2">
                <template #summary>{{ DATENLAGE_BEDARF_DE.heading }}</template>
                <p class="mt-1">
                  {{ bedarfIntro.before }}<NuxtLink :to="bedarfIntro.link.href" class="link-inline">{{ bedarfIntro.link.label }}</NuxtLink>{{ bedarfIntro.after }}
                </p>
                <dl class="mt-2 space-y-3">
                  <div v-for="group in step.needs" :key="group.from">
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

      <tbody v-for="(group, gi) in groups" :key="group.key" class="block @[44rem]:table-row-group">
        <tr class="block @[44rem]:table-row">
          <th :colspan="span" scope="rowgroup" :class="[BAR, group.note ? 'pt-1.5 pb-0.5' : 'border-b border-hairline py-1.5', gi > 0 && 'border-t border-hairline']">
            {{ group.label }}<span v-if="group.of" class="font-normal"> · {{ group.of }}</span>
          </th>
        </tr>
        <!-- The bar's note: a row of its own, not part of the row group's
             header, which a screen reader repeats at every cell of the
             group. Bar and note read as one band; the note keeps the
             bar's hairline. -->
        <tr v-if="group.note" class="block @[44rem]:table-row">
          <td :colspan="span" class="block border-b border-hairline bg-page px-4 pb-1.5 text-[0.8125rem] leading-snug text-ink-secondary @[44rem]:table-cell">
            {{ group.note }}
          </td>
        </tr>
        <template v-for="(source, si) in group.rows" :key="source.key">
          <tr
            :id="source.id"
            :data-deep-link="openSource === source.id || undefined"
            :class="[ROW_SCROLL, STRIP, 'relative hover:bg-hover @[44rem]:static @[44rem]:table-row']"
            :style="stripStyle"
          >
            <th
              scope="row"
              :class="[si > 0 && 'border-t border-hairline', 'col-span-full block p-0 text-left font-normal @[44rem]:relative @[44rem]:table-cell']"
            >
              <NuxtLink
                :to="toggleTo(DATENLAGE_SOURCE_PARAM, source.id, openSource === source.id)"
                replace
                :aria-expanded="openSource === source.id ? 'true' : 'false'"
                :aria-controls="detailId(source.id)"
                :class="['flex min-h-target w-full items-center gap-2 py-2 pr-2 pl-4 text-sm leading-snug font-medium text-ink @max-[44rem]:pl-2', STRETCH]"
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
                openStep === step.id && BAND,
                'flex h-8 items-center justify-center p-0 @[44rem]:table-cell @[44rem]:h-10 @[44rem]:text-center @[44rem]:align-middle',
              ]"
            >
              <DatenlageMark :mark="datenlageCellMark(source.cells[step.key]!)" size="cell" />
              <span class="sr-only"><span class="@[44rem]:hidden">{{ step.label }}: </span>{{ datenlageCellLabel(source.cells[step.key]!) }}{{ datenlageCellRest(source.cells[step.key]!) }}</span>
            </td>
          </tr>
          <!-- An opened source: its summary, then its steps under the
               phases, each with its mark and words; from 44rem in two
               columns, the words starting where the marks do. The
               names' column keeps its width for that, so a long name
               („Textgegenüberstellung") breaks at its soft hyphens
               (`head`) instead of running into the marks. -->
          <tr :id="detailId(source.id)" :hidden="openSource !== source.id" class="block @[44rem]:table-row">
            <td :colspan="span" class="block px-4 pt-1 pb-4 text-sm leading-relaxed text-ink-secondary @[44rem]:table-cell">
              <template v-if="openSource === source.id">
                <p>{{ source.summary }}</p>
                <!-- A gap of the row as a whole (04.12.2026, the Steiermark's
                     source cannot be reached): typed and dated, no live
                     status; the cells keep what the source publishes. -->
                <GapNote v-if="source.gap" :text="source.gap" class="mt-2" />
                <!-- A figure of the row as a whole (the Bund's join of
                     its two sources): under the summary, in no step. -->
                <DatenlageFigureNote v-if="source.figures" :figures="source.figures" />
                <section v-for="phase in phases" :key="phase.id" :aria-label="phase.label" class="mt-3">
                  <h3 class="text-[0.8125rem] font-semibold text-ink">{{ phase.label }}</h3>
                  <dl class="mt-1 space-y-2 @[44rem]:space-y-1">
                    <div v-for="key in phase.steps" :key="key" class="@[44rem]:grid @[44rem]:grid-cols-[9.75rem_1fr]">
                      <dt class="text-ink hyphens-manual @[44rem]:pr-2">{{ stepOf(key).head }}</dt>
                      <dd class="flex gap-1.5">
                        <DatenlageMark :mark="datenlageCellMark(source.cells[key]!)" />
                        <div>
                          <span class="font-medium text-ink">{{ datenlageCellLabel(source.cells[key]!) }}</span>{{ datenlageCellRest(source.cells[key]!) }}
                          <DatenlageFigureNote :figures="datenlageSheetFiguresAt(sheet, source.key, key)" />
                        </div>
                      </dd>
                    </div>
                  </dl>
                </section>
                <!-- Its neighbours (03.12.2026): its drafts, its law, its
                     licence, each named by where it lands. Below the
                     opened row, so no part of the row's stretched link. -->
                <ul v-if="source.links.length" class="mt-3 flex list-none flex-wrap gap-x-4 pl-0">
                  <li v-for="link in source.links" :key="link.href">
                    <NuxtLink :to="link.href" class="inline-flex min-h-target items-center link-quiet">{{ link.label }}</NuxtLink>
                  </li>
                </ul>
              </template>
            </td>
          </tr>
        </template>
        <!-- A row without marks (04.12.2026): a row the bar promises where
             the thing its rows stand for does not exist, a sentence and
             its gap sentence (`GapNote`) in place of its marks; it opens
             nothing. `headers` ties the cell to its row header alone, so
             a screen reader does not announce a step's column head for
             it. -->
        <tr
          v-for="row in group.absent"
          :id="row.id"
          :key="row.key"
          :class="[ROW_SCROLL, STRIP, '@[44rem]:table-row']"
          :style="stripStyle"
        >
          <th :id="`${row.id}-zeile`" scope="row" :class="[group.rows.length > 0 && 'border-t border-hairline', 'col-span-full block p-0 text-left font-normal @[44rem]:table-cell']">
            <span class="flex min-h-target w-full items-center gap-2 py-2 pr-2 pl-4 text-sm leading-snug font-medium text-ink @max-[44rem]:pl-2">
              <span class="size-4 shrink-0" aria-hidden="true" />
              <span>{{ row.rowName }}</span>
            </span>
          </th>
          <td
            :colspan="columns.length"
            :headers="`${row.id}-zeile`"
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
