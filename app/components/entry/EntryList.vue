<script setup lang="ts">
import type { EntryRow } from '~/utils/entryView'
import type { ListBoxStatus } from '~/utils/listState'
import { SUBGROUP_HEAD } from '~/utils/subgroupHead'

/**
 * A list of entries, two densities, one column header — every list on the
 * site.
 *
 * `EntryItem` settles what stands IN a row; this component settles what a
 * list of rows is: ONE SHEET at every width, rows parted by rules, with a
 * column header from `md` up. Below `md` the row stacks and carries its own
 * unit words. Switched purely by CSS, without JS and without a client hook.
 *
 * ONE LIST, since 01.10.2026. Until then both versions stood in the SSR HTML
 * — every entry twice, a card list for phones and a sheet from `md`, one of
 * them `display: none`. Measured on a 50-row page of `/entwuerfe`: the
 * hidden half was 40 % of the DOM, parsed and hydrated on every device that
 * never shows it. Now one `ul`, and the row is the stacked layout with `md:`
 * classes (`EntryItem`).
 *
 * NO CARDS ON A PHONE, since 03.10.2026. Below `md` every row was a card of
 * its own, 12 px apart: about 14 px of gap and border per row, a phone
 * screen of nothing on a 50-row page, and the list's controls floated above
 * the cards while from `md` they stand in the sheet. The rows are all one
 * kind, so a rule parts them as well as a gap, and the list box is the same
 * box at every width.
 *
 * SINCE 18.09.2026 THAT INCLUDES THE HOMEPAGE. The header used to stand on
 * `/entwuerfe` only, on the argument that over five cards it is more scaffold
 * than content. That counted rows and missed what the header does: it is the
 * condition under which the cells may drop their unit words, and only then do
 * the digits line up. The homepage also carries FOUR lists under one another,
 * and what stands in the same column has to stand on the same edge across
 * the sections. One header per section costs 29 px and makes four lists one
 * anatomy.
 *
 * The `evidence` slot is the one exception to „a row says about the draft
 * what there is about it": it carries the reason the row IS THERE — a
 * full-text hit's Fundstelle. Passed through and evaluated per
 * entry, because in a mixed list only some rows have one.
 *
 * The `below` slot is what stands under a row and OUTSIDE its link: a quotation
 * with a link of its own (`/zahlen`), which a row that is one link cannot hold.
 *
 * The title stands whole in both densities and wraps as often as it must; the
 * measurement and the trade-off are in `EntryItem`, zone 1.
 */
const props = defineProps<{
  entries: EntryRow[]
  /**
   * `ol` instead of `ul`: only where the ORDER is itself the statement (the
   * ranking by Stellungnahmen). A deadline list is sorted, not ranked — that
   * is a display state, not a meaning.
   */
  ordered?: boolean
  /**
   * The first column's heading. „Entwurf" everywhere except where the rows
   * are not drafts: the „Zweite Runde" section lists Regierungsvorlagen, and
   * a header calling them „Entwurf" would be the one place where the scaffold
   * contradicts the content.
   */
  lead?: string
  /**
   * The heading of a second count column before „Stellungnahmen", for rows
   * that carry `secondCount` — the Anliegen lists' „Unterstützungen"
   * (15.11.2026). Absent everywhere else, and then no column is drawn.
   */
  secondColumn?: string
  /**
   * Other headings of the count and the Stand, where the rows carry a part of
   * the Stellungnahmen or a past station (`/zahlen`'s early drafts).
   * `countColumn` null: the rows count nothing, and the list draws no count
   * column, neither its label nor a cell (06.12.2026, maintainer: `/zahlen`'s
   * laws by Klubs, whose fold drew an empty column under an empty label).
   */
  countColumn?: string | null
  stateColumn?: string
  /**
   * Columns whose label orders the list (`SortHeader`, 02.10.2026): the
   * order's key and what it does. `/entwuerfe` and `/anliegen` (07.12.2026,
   * with `second`, the Unterstützungen) pass it; every other list keeps
   * plain labels. Below `md` there is no header to carry it, and
   * the page offers the same order as a select. The first column is never
   * one: neither the arrival order nor A–Z earned a place under „Entwurf".
   */
  sortable?: Partial<Record<'second' | 'count' | 'state', { key: string; order: string; reverseOrder: string }>>
  /** The current order's key, with `sortable`. */
  sort?: string
  /** The current order turned round (`SortHeader`, 06.11.2026). */
  reversed?: boolean
  /** The search the rows were filtered by; each row marks its words. */
  query?: string | null
  /**
   * The rows answer the previous filter while the next answer is on the way
   * (24.10.2026): they stay where they are, faded and `aria-busy`, under a
   * stripe. Stale-while-revalidate instead of clearing
   * to a loading state: the reader keeps place and scroll, and nothing moves
   * until the new rows replace the old. Both marks come in after 200 ms
   * (`stale-fade`, `LoadingStripe`), so a fast answer does not flicker. The
   * stripe stands at the rows' top edge, under the column header, as while
   * no rows stand yet (02.12.2026: until then it stood above the header).
   */
  stale?: boolean
  /**
   * The rows on their way or failed to come (16.11.2026, `ListBoxState`):
   * the loading line or the failure in the rows' place, under the box's
   * controls and column header, which stand meanwhile. Null once there is
   * an answer — rows, or the list's own empty state.
   */
  state?: ListBoxStatus
  /** What the live region says when the rows arrived after the loading line. */
  loaded?: string
  /** No „Erneut versuchen" beside the failure. */
  noRetry?: boolean
  /**
   * The level of each row's title, one below the list's heading: 3 under a
   * chapter head (h2), 4 under a list heading that is itself an h3 (the
   * homepage since 16.11.2026, `ListHeader` `level`); 5 under an h4 (the
   * homepage's open lists under their level heading, 10.12.2026).
   */
  headingLevel?: 3 | 4 | 5
}>()

defineEmits<{ 'update:sort': [key: string]; retry: [] }>()

/* Rows without a Stand bring no columns, and then no header stands over them. */
const columns = computed(() => !props.entries.length || props.entries.some((e) => e.state))

/* The groups' headings stick under the column header (19.12.2026,
 * maintainer): past the first screen of „Meiste Stellungnahmen" the group
 * a row stands in was out of sight, as the columns' names were before the
 * header stuck. The header's height, measured (`DatenlageMatrix`'s idiom):
 * it is hidden on the phone, where the heading sticks to the top. */
const grouped = computed(() => props.entries.some((e) => e.groupStart))
/* `--group-head`: the heading's height, which every row adds to its scroll
 * margin (`EntryItem`), so a row reached by Tab or an anchor is never
 * hidden under it (WCAG 2.2 2.4.11). */
const head = ref<{ $el: HTMLElement } | null>(null)
const headHeight = ref(0)
let headObserver: ResizeObserver | null = null
function measureHead() {
  headHeight.value = head.value?.$el?.getBoundingClientRect?.().height ?? 0
}
onMounted(() => {
  measureHead()
  if (typeof ResizeObserver === 'undefined' || !head.value?.$el) return
  headObserver = new ResizeObserver(measureHead)
  headObserver.observe(head.value.$el)
})
onBeforeUnmount(() => headObserver?.disconnect())
</script>

<template>
  <!-- One sheet at every width (`ListBox`, since 03.10.2026 the component
       itself — EntryList redrew its sheet and head until then). Up to `md`
       the rows stack: enough width per row, two title lines, and every cell
       carries its own unit word — there is no header here that could say it
       for them. From `md` the header below appears and the row lies flat.

       The list's controls stand in the box's head: `tabs` and `header` are
       passed through to `ListBox`'s slots of the same name. -->
  <ListBox>
    <template v-if="$slots.tabs" #tabs>
      <slot name="tabs" />
    </template>
    <template v-if="$slots.header" #header>
      <slot name="header" />
    </template>
    <!-- With `sortable`, `aria-hidden` moves from the row to its plain
         labels: the sort buttons are the one part a screen reader must
         reach (`SortHeader`). Sticky inside its own sheet (`ColumnHeader`). -->
    <ColumnHeader v-if="columns && (entries.length || $slots.state || state)" ref="head" :sortable="!!sortable" class="gap-4 md:flex">
      <ColumnLabel :label="lead ?? 'Entwurf'" class="min-w-0 flex-1" />
      <ColumnLabel
        v-if="secondColumn"
        :label="secondColumn"
        :sort="sortable?.second ? { order: sortable.second.order, reverseOrder: sortable.second.reverseOrder, active: sort === sortable.second.key, reversed } : null"
        align="end"
        class="entry-col-count flex justify-end whitespace-nowrap"
        @choose="sortable?.second && $emit('update:sort', sortable.second.key)"
      />
      <!-- One line, and any excess spills LEFT, into the empty gap: the
           label is 121 px against a 112 px column at `md` (128 in 128 at
           `lg`, measured 30.09.2026). The right edge is what has to meet
           the digits; `justify-end` keeps it there, where a plain
           right-aligned text box overflows to the right, and the site-wide
           `overflow-wrap: break-word` broke it as „STELLUNGNAHME / N". -->
      <ColumnLabel
        v-if="countColumn !== null"
        :label="countColumn ?? 'Stellungnahmen'"
        :sort="sortable?.count ? { order: sortable.count.order, reverseOrder: sortable.count.reverseOrder, active: sort === sortable.count.key, reversed } : null"
        align="end"
        class="flex justify-end whitespace-nowrap"
        :class="secondColumn ? 'entry-col-count-wide' : 'entry-col-count'"
        @choose="sortable?.count && $emit('update:sort', sortable.count.key)"
      />
      <ColumnLabel
        :label="stateColumn ?? 'Stand'"
        :sort="sortable?.state ? { order: sortable.state.order, reverseOrder: sortable.state.reverseOrder, active: sort === sortable.state.key, reversed } : null"
        align="end"
        class="entry-col-state"
        @choose="sortable?.state && $emit('update:sort', sortable.state.key)"
      />
    </ColumnHeader>
    <!-- No rows YET: what the sheet says while its rows are on the way or
         failed to come (23.10.2026; one piece for every list since
         16.11.2026, `ListBoxState`). The box, its controls and the column
         header stand meanwhile, so a changed filter does not take the
         filters away while it loads. Takes the place of rows and empty
         state alike — „Keine Entwürfe gefunden" would be a claim about an
         answer that does not exist yet. The `state` slot is for a list
         that says something else there. -->
    <!-- `stale`: the stripe at the rows' top edge runs over the rows that
         stand, the same stripe as while no rows stand yet (`LoadingStripe`). -->
    <ListBoxState :state="state ?? null" :loaded="loaded" :no-retry="noRetry" :stale="stale" @retry="$emit('retry')">
      <slot v-if="$slots.state" name="state" />
      <!-- No rows: the list's own empty state, in the sheet's grammar (a
           name, the fact under it) instead of a card in the card. -->
      <slot v-else-if="!entries.length" name="empty" />
      <component
        :is="ordered ? 'ol' : 'ul'"
        v-else
        class="stale-fade divide-y divide-hairline"
        :style="grouped ? { '--column-head': `${headHeight}px`, '--group-head': '2.75rem' } : undefined"
        :data-stale="stale || undefined"
        :aria-busy="stale || undefined"
      >
        <!-- `data-entry-key`: the row a caller finds again after rows sorted
             in above it, to hold the reader's place (`/entwuerfe`,
             12.11.2026). -->
        <template v-for="entry in entries" :key="entry.key">
          <!-- A group's heading where the order has groups (19.12.2026,
               `withStatementGroups`): a list item of its own, so the rows
               keep their keys and the paging counts rows; the one look of
               an in-between heading (`SUBGROUP_HEAD`), stuck under the
               column header until the next group's pushes it out. -->
          <li v-if="entry.groupStart" :class="SUBGROUP_HEAD" class="sticky top-(--column-head) z-[5] -my-px">
            {{ entry.groupStart }}
          </li>
          <li :data-entry-key="entry.key">
            <EntryItem :entry="entry" :query="query" :heading-level="headingLevel" :no-count="countColumn === null">
              <template v-if="$slots.evidence" #evidence>
                <slot name="evidence" :entry="entry" />
              </template>
            </EntryItem>
            <slot name="below" :entry="entry" />
          </li>
        </template>
      </component>
    </ListBoxState>
    <!-- The rows under the list, inside the sheet as a `ListBox`'s foot
         (03.10.2026): the pager stood under the frame on `/entwuerfe` while
         the Stellungnahmen panel carried it in its own. Each row brings its
         own hairline and inset (`ListMore`), so nothing here draws an empty
         band. -->
    <slot name="foot" />
  </ListBox>
</template>
