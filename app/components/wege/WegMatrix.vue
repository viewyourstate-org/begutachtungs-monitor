<script setup lang="ts">
/**
 * One matrix of „Wege der Gesetzgebung" (16.11.2026, out of the page when
 * the EU act, the European Citizens' Initiative and the Anliegen got
 * matrices of their own, `WEG_MATRICES`): the stations of one rail as
 * columns, its paths as rows. Drawn inside a box of its own (`ListBox`, in
 * `WegeView`) under a heading that names it: the level's word, and the
 * table's title where the level holds several. A note links where its
 * words name another level's part of the page (`noteHref`, the seam).
 *
 * NO TITLE BAR SINCE 11.12.2026. Until then one card held all five tables,
 * and each opened with a grey bar inside the table that named it („EU",
 * „Bund", „Anliegen an das Parlament"…); a level's word was such a bar.
 * The heading above the box says it now, so neither form draws a bar.
 *
 * A real table while the card is wide enough — caption, column and row
 * headers — so a screen reader announces „Begutachtung: Stellungnahme
 * möglich" per cell. Below that the same rows as one vertical rail each:
 * five columns of German compound names do not fit 320 px, and a table
 * scrolled sideways hides the stations on the right.
 *
 * THE CARD DECIDES, NOT THE WINDOW (16.11.2026). The switch is a container
 * query on the matrix's own width: a table from 50rem (800 px), rails
 * below. The five station columns take 600 px, so at the threshold the
 * paths keep 200 px, and in the full card (894 px) 294. Until then the
 * switch stood at the window's `lg` (1024 px), while the card only begins
 * to shrink below about 944 px: between the two the card had every pixel
 * the table needs and showed rails. The switch is CSS only; the hidden half
 * is `display: none` and so out of the accessibility tree too. As a table,
 * the matrix's station row sticks to the top of the window while its rows
 * scroll.
 *
 * Blue only where one can take part („you can do something here"), and
 * never alone: the mark has its own shape, a word for screen readers (the
 * row's own, `wegCellLabel`: „Rückmeldung möglich" on an EU act), and the
 * legend. `selected` marks one row in ink (selection is ink) with
 * `aria-current`, for the draft pages that link here with their own path.
 *
 * A filled blue mark is a link since 16.11.2026 (`wegCellHref`; the outlined one,
 * „in manchen Fällen", links nowhere): to where that can
 * be done now, the list of the row's kind at that station with only the
 * open ones. The mark stays the mark — same square, same place — and the
 * link around it is a target of at least 36 px laid over the row without
 * growing it (`-my-2`, as `tap-target`); its name says where it leads
 * (`wegCellLinkName`). Hover is the site's one hover state for a link, a
 * 2 px line under it. On the rails the mark's word is the link.
 *
 * SUBGROUPS (07.12.2026, `WEG_SECTIONS`): the rows stand under a heading
 * that says where a text starts, each its own `tbody` with the heading as
 * its `rowgroup` header, and each row shows only how it goes on (`short`).
 * Screen readers do not announce a rowgroup header reliably, so the row's
 * name for them is its full `label`; the short one is for the eye only. A
 * matrix without subgroups is one block without a heading
 * (`WegMatrixBlock`). On the rails the heading is a real heading, one level
 * below what stands above the box (`blockHeading`, `wegBlockHeadingLevel`):
 * an h4 under a table's title, an h3 under the level's word.
 *
 * All copy is in `app/utils/wege.ts`.
 */
import { WEGE_COPY, type WegCell, type WegMatrix, wegCellHref, wegCellLabel, wegCellLinkName, wegCellLinkRest, wegHeaderLabel, wegRowAnchor, wegStationLabel } from '~/utils/wege'
import { WEG_MARK_CLASS, WEG_MARK_GLYPH } from '~/utils/wegeMarks'
import { SUBGROUP_HEAD } from '~/utils/subgroupHead'

defineProps<{
  matrix: WegMatrix
  /** The row `?weg=` names, or null. */
  selected: string | null
  /** The level of a subgroup's heading on the rails: one below the heading above the box (`wegBlockHeadingLevel`). */
  blockHeading: 3 | 4
}>()

/* The column header's cells: sticky to the window, opaque on the card's
 * white, the hairline under each, so no row shows through. */
const HEAD_CELL = 'sticky top-0 z-10 border-b border-hairline bg-surface py-2 align-bottom font-medium'
/* A path row's cell: its own hairline (`border-separate`, see the table). */
const ROW_CELL = 'border-b border-hairline py-3 align-top'
/* The selected row (`?weg=`): an ink bar on its left edge, inside the inset. */
const SELECTED_BAR = 'shadow-[inset_3px_0_0_var(--color-ink)]'
/* The sticky header's height (two lines since the columns are equal) plus
 * air, as scroll margin on every row and link of the matrix — focus and
 * `#weg-…` never land under the header. */
const ROW_SCROLL = '[&_a]:scroll-mt-20 [&_tr]:scroll-mt-20'
/* Under a subgroup's heading, which sticks under the header (19.12.2026),
 * the heading's height on top. */
const ROW_SCROLL_UNDER_HEAD = '[&_a]:scroll-mt-32 [&_tr]:scroll-mt-32'
/* The rails' rows under a heading stuck to the window's top. */
const RAIL_SCROLL_UNDER_HEAD = 'scroll-mt-16 [&_a]:scroll-mt-16'
/* The station columns (16.11.2026): ONE width for every station of every
 * matrix. Each matrix has five stations and their boxes stand one under
 * the other in one column, so with equal columns (`table-fixed`) every
 * mark of the page lines up in five verticals; sized by each name, the
 * marks stood a little elsewhere from table to table. The path column takes the rest. A name
 * that does not fit breaks onto a second line („Parlament und Rat") or at
 * the joint of a compound („Regierungs-vorlage", `wegHeaderLabel`),
 * bottom-aligned (`HEAD_CELL`). */
const STATION_COL = 'w-30 px-1.5'

/* A blue mark's link in the table: a target of at least 36 px (`min-h-target`,
 * `min-w-9`) that does not grow the row (`-my-2`, as `tap-target`); rounded
 * for the focus ring. Its hover: a 2 px line under the mark (`MARK_LINK_LINE`),
 * the hover every link has. */
const MARK_LINK = 'group/mark -my-2 inline-flex min-h-target min-w-9 items-center justify-center rounded py-2 align-middle'
const MARK_LINK_LINE = 'absolute bottom-0 left-1/2 h-0.5 w-3.5 -translate-x-1/2 rounded-full group-hover/mark:bg-link'

/* A cell's mark is shown on the phone's rail with its word only where the dot alone would not say it. */
const SAID_ON_RAIL = new Set<WegCell>(['stellungnahme', 'stellungnahme-teils', 'teils'])

/*
 * THE ROW'S ANCHOR STANDS ON THE FORM THAT IS SHOWN (11.12.2026). Both
 * forms are in the page, one of them `display: none`, and an id may stand
 * once. It stood on the table's row alone, so a link to a row (`wegHref`,
 * `/wege?weg=…#weg-…`) found a hidden element on a phone and scrolled
 * nowhere. The server and the first paint still give it to the table's
 * rows; once mounted, the matrix looks which form its box shows and gives
 * the ids to the rails' rows where the table is hidden, and again whenever
 * the box's width crosses the switch. No scrolling here: the site's anchor
 * handling looks the id up after the page has rendered and finds the row
 * that is shown (`hash-anchor.client.ts` on a first load,
 * `router.options.ts` on a navigation). Without JavaScript a narrow window
 * stays at the page's top, as before.
 */
const table = useTemplateRef<HTMLTableElement>('table')
const railsShown = ref(false)
let formObserver: ResizeObserver | undefined
function syncForm(): void {
  railsShown.value = !!table.value && getComputedStyle(table.value).display === 'none'
}
onMounted(() => {
  syncForm()
  const box = table.value?.parentElement
  if (!box || typeof ResizeObserver === 'undefined') return
  formObserver = new ResizeObserver(syncForm)
  formObserver.observe(box)
})
onBeforeUnmount(() => formObserver?.disconnect())

/* The header's height, measured, for the subgroups' headings that stick
 * under it (`DatenlageMatrix`'s idiom). */
const thead = useTemplateRef<HTMLTableSectionElement>('thead')
const headHeight = ref(0)
let headObserver: ResizeObserver | undefined
onMounted(() => {
  const measure = () => { headHeight.value = thead.value?.getBoundingClientRect().height ?? 0 }
  measure()
  if (!thead.value || typeof ResizeObserver === 'undefined') return
  headObserver = new ResizeObserver(measure)
  headObserver.observe(thead.value)
})
onBeforeUnmount(() => headObserver?.disconnect())
</script>

<template>
  <!-- The CARD decides between table and rails, not the window (`@container`, 16.11.2026): see the header comment. -->
  <div class="@container">
    <!-- From a card of 50rem: the matrix. `border-separate`, not `collapse`: a collapsed
         border belongs to the table and stays behind when the header cell
         sticks, so the rows would show through under it. Each cell carries
         its own hairline instead; the last row leaves the box's edge
         alone. -->
    <table ref="table" class="hidden w-full table-fixed border-separate border-spacing-0 text-sm @[50rem]:table [&_tbody:last-child_tr:last-child>*]:border-b-0">
      <caption class="sr-only">
        {{ matrix.caption }}
      </caption>
      <!-- STICKY to the window, not the card: `ListBox` clips its corners
           with `overflow: clip`, which is no scroll container. -->
      <thead ref="thead">
        <tr>
          <th scope="col" :class="HEAD_CELL" class="pl-4 pr-4 text-left text-ink-secondary">
            {{ matrix.pathColumn }}
          </th>
          <th
            v-for="station in matrix.stations"
            :key="station.id"
            scope="col"
            :class="[HEAD_CELL, STATION_COL]"
            class="text-center text-ink hyphens-manual"
          >
            <NuxtLink v-if="station.href" :to="station.href" class="link-inline">
              {{ wegHeaderLabel(station.label) }}
            </NuxtLink>
            <template v-else>
              {{ wegHeaderLabel(station.label) }}
            </template>
          </th>
        </tr>
      </thead>

      <!-- Every link and every row keeps the header's height above it when
           the page scrolls it into view: WCAG 2.2 2.4.11, focus not hidden
           under the sticky row. -->
      <tbody v-for="block in matrix.blocks" :key="block.key" :class="block.label ? ROW_SCROLL_UNDER_HEAD : ROW_SCROLL">
        <tr v-if="block.label">
          <th :colspan="matrix.stations.length + 1" scope="rowgroup" :class="[SUBGROUP_HEAD, 'border-t-0 text-left']" :style="{ top: `${headHeight}px` }">
            {{ block.label }}
          </th>
        </tr>
        <tr
          v-for="row in block.rows"
          :id="railsShown ? undefined : wegRowAnchor(row.id)"
          :key="row.id"
          :aria-current="selected === row.id ? 'true' : undefined"
        >
          <th
            scope="row"
            :class="[ROW_CELL, selected === row.id && SELECTED_BAR]"
            class="pl-4 pr-4 text-left font-normal"
          >
            <NuxtLink
              v-if="row.href"
              :to="row.href"
              class="link-inline"
              :class="selected === row.id ? 'font-semibold' : 'font-medium'"
            >
              <WegRowName :row="row" />
            </NuxtLink>
            <span v-else class="text-ink" :class="selected === row.id ? 'font-semibold' : 'font-medium'">
              <WegRowName :row="row" />
            </span>
            <span v-if="row.note || row.source" class="mt-0.5 block text-ink-secondary">
              <NuxtLink v-if="row.noteHref" :to="row.noteHref" class="link-inline">{{ row.note }}</NuxtLink><template v-else>{{ row.note }}</template><template v-if="row.noteLink"><span class="block"><NuxtLink :to="row.noteLink.href" class="link-inline">{{ row.noteLink.label }}</NuxtLink></span>
              </template><template v-if="row.source">
                <template v-if="row.note">, </template><ExternalLink :href="row.source.href" class="link-inline">{{ row.source.label }}</ExternalLink>
              </template>
            </span>
            <span v-if="row.notFollowed" class="mt-0.5 block text-ink-secondary">
              <span class="font-medium text-ink">{{ WEGE_COPY.notFollowedPrefix }}:</span> {{ row.notFollowed }}
            </span>
            <GapNote v-if="row.gap" as="span" :text="row.gap" class="mt-0.5 block text-ink-secondary" />
          </th>
          <td v-for="station in matrix.stations" :key="station.id" :class="[ROW_CELL, STATION_COL]" class="text-center">
            <NuxtLink
              v-if="wegCellHref(row, station.id)"
              :to="wegCellHref(row, station.id)!"
              :class="MARK_LINK"
            >
              <span class="relative inline-flex h-5 items-center justify-center" aria-hidden="true">
                <span :class="WEG_MARK_CLASS[row.cells[station.id]!]" />
                <span :class="MARK_LINK_LINE" />
              </span>
              <span class="sr-only">{{ wegCellLinkName(row, station) }}</span>
            </NuxtLink>
            <template v-else>
              <span class="inline-flex h-5 items-center justify-center" aria-hidden="true">
                <span :class="WEG_MARK_CLASS[row.cells[station.id]!]">{{ WEG_MARK_GLYPH[row.cells[station.id]!] }}</span>
              </span>
              <span class="sr-only">{{ wegCellLabel(row, row.cells[station.id]!) }}</span>
            </template>
          </td>
        </tr>
      </tbody>
    </table>

    <!-- Below it: one rail per path, under the same subgroups. No column
         header here: the subgroups' headings stick to the window's top. -->
    <div class="@[50rem]:hidden">
      <template v-for="block in matrix.blocks" :key="block.key">
        <component :is="`h${blockHeading}`" v-if="block.label" :class="SUBGROUP_HEAD" class="top-0 -mt-px">
          {{ block.label }}
        </component>
        <ul class="divide-y divide-hairline border-b border-hairline last:border-b-0">
          <!-- The row's anchor while the rails are the form shown
               (`railsShown`); under a heading the margin keeps the stuck
               heading's height free. -->
          <li
            v-for="row in block.rows"
            :id="railsShown ? wegRowAnchor(row.id) : undefined"
            :key="row.id"
            :aria-current="selected === row.id ? 'true' : undefined"
            class="px-4 py-4"
            :class="[block.label ? RAIL_SCROLL_UNDER_HEAD : 'scroll-mt-6', selected === row.id && SELECTED_BAR]"
          >
            <p class="text-sm">
              <NuxtLink
                v-if="row.href"
                :to="row.href"
                class="link-inline"
                :class="selected === row.id ? 'font-semibold' : 'font-medium'"
              >
                <WegRowName :row="row" />
              </NuxtLink>
              <span v-else class="text-ink" :class="selected === row.id ? 'font-semibold' : 'font-medium'">
                <WegRowName :row="row" />
              </span>
              <span v-if="row.note || row.source" class="block text-ink-secondary">
                <NuxtLink v-if="row.noteHref" :to="row.noteHref" class="link-inline">{{ row.note }}</NuxtLink><template v-else>{{ row.note }}</template><template v-if="row.noteLink"><span class="block"><NuxtLink :to="row.noteLink.href" class="link-inline">{{ row.noteLink.label }}</NuxtLink></span>
                </template><template v-if="row.source">
                  <template v-if="row.note">, </template><ExternalLink :href="row.source.href" class="link-inline">{{ row.source.label }}</ExternalLink>
                </template>
              </span>
              <span v-if="row.notFollowed" class="block text-ink-secondary">
                <span class="font-medium text-ink">{{ WEGE_COPY.notFollowedPrefix }}:</span> {{ row.notFollowed }}
              </span>
              <GapNote v-if="row.gap" as="span" :text="row.gap" class="block text-ink-secondary" />
            </p>
            <!-- ONE LINE OF TEXT PER STATION (11.12.2026): the station's name
                 and what one can do there run on as one sentence beside the
                 mark and wrap like any text, the mark on the first line.
                 Until then name and word were two flex items: where both did
                 not fit, each wrapped in a column of its own („Rechtsakt der
                 / Kommission" beside „· / Rückmeldung / möglich", the dot
                 alone on a line). The dot and a link stay together
                 (`whitespace-nowrap`); a longer plain phrase may break. -->
            <ol class="mt-2 space-y-1 text-sm">
              <li v-for="station in matrix.stations" :key="station.id" class="flex items-start gap-2">
                <!-- As tall as a line of the text, so the mark stands on the first. -->
                <span class="inline-flex h-5 w-4 shrink-0 items-center justify-center" aria-hidden="true">
                  <span :class="WEG_MARK_CLASS[row.cells[station.id]!]">{{ WEG_MARK_GLYPH[row.cells[station.id]!] }}</span>
                </span>
                <span class="min-w-0">
                  <span :class="row.cells[station.id] === 'entfaellt' ? 'text-ink-secondary' : 'text-ink'">{{ wegStationLabel(row, station) }}</span>
                  <!-- The blue mark's word as its link (16.11.2026), the rest of the name for a screen reader. -->
                  <template v-if="wegCellHref(row, station.id)">
                    {{ ' ' }}<span class="whitespace-nowrap text-ink-secondary">·&nbsp;<NuxtLink :to="wegCellHref(row, station.id)!" class="link-inline tap-target">{{ wegCellLabel(row, 'stellungnahme') }}<span class="sr-only">{{ wegCellLinkRest(row, station) }}</span></NuxtLink></span>
                  </template>
                  <template v-else-if="SAID_ON_RAIL.has(row.cells[station.id]!)">
                    {{ ' ' }}<span class="text-ink-secondary">·&nbsp;{{ wegCellLabel(row, row.cells[station.id]!) }}</span>
                  </template>
                  <!-- The space keeps the hidden word apart from the name for a screen reader. -->
                  <template v-else>
                    {{ ' ' }}<span class="sr-only">{{ wegCellLabel(row, row.cells[station.id]!) }}</span>
                  </template>
                </span>
              </li>
            </ol>
          </li>
        </ul>
      </template>
    </div>
  </div>
</template>
