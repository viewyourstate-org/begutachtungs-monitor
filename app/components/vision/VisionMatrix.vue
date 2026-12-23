<script setup lang="ts" generic="K extends string">
/**
 * A table of `/vision`: a row per publisher or per question, the stations
 * as columns, a mark per cell (`VisionMark`), and each row opening in place
 * to its words (the `panel` slot). Two tables draw it, the overview of all
 * ten and the example's seven questions; the rules and their reasons are in
 * `docs/decisions/ui.md`, „A grid of states is a matrix of marks".
 *
 * ONE TABLE AT EVERY WIDTH, restyled by the sheet's width (`@container`):
 * from 44rem a table under a sticky head; below it a block per row, its name
 * on a line of its own and its marks in equal columns under the same head,
 * which sticks as a strip. One markup, so every anchor exists once and works
 * at every width.
 *
 * A ROW OPENS FROM THE ADDRESS (`?quelle=tirol`): a link that works without
 * JavaScript, renders open on the server and can be sent (`replace`; a
 * change of the query alone never scrolls, `app/router.options.ts`). The
 * opened row carries `data-deep-link`, so a fresh load without a hash brings
 * it into view (`hash-anchor.client.ts`). The link covers its whole line by
 * a stretched `::after` (`TABLE_ROW_STRETCH`).
 *
 * The page passes the words; which state a mark stands for is the modules'.
 */
import { TABLE, TABLE_HEAD, TABLE_NAME_LINE, TABLE_ROW_STRETCH } from '~/utils/table'
import { visionToggleTo, type VisionSpalte, type VisionZeile } from '~/utils/visionMarks'

const props = defineProps<{
  /** What the table shows, for a screen reader. */
  caption: string
  /** The names' column, for a screen reader. */
  namen: string
  spalten: readonly VisionSpalte[]
  zeilen: readonly VisionZeile<K>[]
  /** The parameter that names the open row. */
  param: string
  /** The open row's id, or null. */
  offen: string | null
  /** The names are sentences (the seven questions): a wider column for them. */
  breit?: boolean
  /** The last column stands apart, set off by a line: it is no station (the licence). */
  letzteAbgesetzt?: boolean
}>()

defineSlots<{ panel: (slot: { zeile: VisionZeile<K> }) => unknown }>()

const route = useRoute()
const toggleTo = (id: string, isOpen: boolean) => visionToggleTo(route.query, props.param, id, isOpen)
const panelId = (id: string) => `${id}-details`
const span = computed(() => props.spalten.length + 1)

const STRIP = 'grid @max-[44rem]:px-2'
const stripStyle = computed(() => ({ gridTemplateColumns: `repeat(${props.spalten.length},minmax(0,1fr))` }))
const edgeAt = (i: number) => props.letzteAbgesetzt && i === props.spalten.length - 1 && 'border-l border-hairline'

/* A row followed by its address lands under the sticky head, whose height
 * depends on the width and the names in it, so it is measured. */
const SCROLL = 'scroll-mt-[calc(var(--vision-head,4rem)+0.5rem)]'
const head = ref<HTMLElement | null>(null)
const headHeight = useElementHeight(head)
</script>

<template>
  <div class="@container" :style="headHeight ? { '--vision-head': `${headHeight}px` } : undefined">
    <table :class="[TABLE, 'block @[44rem]:table @[44rem]:table-fixed']">
      <caption class="sr-only">
        {{ caption }}
      </caption>
      <colgroup class="hidden @[44rem]:table-column-group">
        <col :class="breit ? 'w-[15rem]' : 'w-[10.75rem]'">
      </colgroup>
      <colgroup :span="spalten.length" class="hidden @[44rem]:table-column-group" />

      <thead ref="head" :class="[TABLE_HEAD, 'block @[44rem]:table-header-group']">
        <tr :class="[STRIP, 'border-b border-hairline @[44rem]:table-row']" :style="stripStyle">
          <th scope="col" class="hidden border-r border-b border-hairline bg-surface @[44rem]:table-cell">
            <span class="sr-only">{{ namen }}</span>
          </th>
          <th
            v-for="(spalte, i) in spalten"
            :key="spalte.key"
            scope="col"
            :class="[edgeAt(i), 'block px-0.5 py-2 text-center align-bottom text-[0.6875rem] leading-tight font-semibold text-ink hyphens-manual @[44rem]:table-cell @[44rem]:border-b @[44rem]:border-hairline @[44rem]:px-1.5 @[44rem]:pt-3 @[44rem]:text-xs']"
          >
            <template v-if="spalte.kurz">
              <span class="@[44rem]:hidden">{{ spalte.kurz }}</span>
              <span class="hidden @[44rem]:inline">{{ spalte.name }}</span>
            </template>
            <template v-else>{{ spalte.name }}</template>
            <span v-if="spalte.dazu" class="mt-0.5 hidden font-normal text-ink-secondary @[44rem]:block">{{ spalte.dazu }}</span>
          </th>
        </tr>
      </thead>

      <tbody class="block @[44rem]:table-row-group">
        <template v-for="(zeile, zi) in zeilen" :key="zeile.key">
          <tr
            :id="zeile.id"
            :data-deep-link="offen === zeile.id || undefined"
            :class="[SCROLL, STRIP, 'relative hover:bg-hover @[44rem]:static @[44rem]:table-row']"
            :style="stripStyle"
          >
            <th
              scope="row"
              :class="[zi > 0 && 'border-t border-hairline', 'col-span-full block p-0 text-left font-normal @max-[44rem]:-mx-2 @[44rem]:relative @[44rem]:table-cell', TABLE_NAME_LINE]"
            >
              <NuxtLink
                :to="toggleTo(zeile.id, offen === zeile.id)"
                replace
                :aria-expanded="offen === zeile.id ? 'true' : 'false'"
                :aria-controls="panelId(zeile.id)"
                :class="[SCROLL, 'flex min-h-target w-full items-center gap-2 py-2 pr-2 pl-4 text-sm leading-snug font-medium text-ink after:rounded-lg', TABLE_ROW_STRETCH]"
              >
                <UIcon
                  name="i-lucide-chevron-down"
                  class="size-4 shrink-0 text-ink-muted transition-transform"
                  :class="offen === zeile.id && 'rotate-180'"
                  aria-hidden="true"
                />
                <span>{{ zeile.name }}</span>
              </NuxtLink>
            </th>
            <td
              v-for="(spalte, i) in spalten"
              :key="spalte.key"
              :class="[
                edgeAt(i),
                zi > 0 && '@[44rem]:border-t @[44rem]:border-t-hairline',
                'flex items-center justify-center px-0 pt-1 pb-3 @[44rem]:table-cell @[44rem]:h-11 @[44rem]:py-0 @[44rem]:text-center @[44rem]:align-middle',
              ]"
            >
              <VisionMark v-if="zeile.zellen[i]!.mark" :mark="zeile.zellen[i]!.mark" class="inline-block align-middle" />
              <span v-else class="text-ink-secondary" aria-hidden="true">–</span>
              <!-- Below 44rem the row is a grid, and a browser may drop the
                   table's column heads with it: the cell names its own. -->
              <span class="sr-only"><span class="@[44rem]:hidden">{{ spalte.name }}: </span>{{ zeile.zellen[i]!.worte }}</span>
            </td>
          </tr>
          <!-- Rendered for every row and hidden but for the open one, so the
               line's `aria-controls` always names it. -->
          <tr :id="panelId(zeile.id)" :hidden="offen !== zeile.id" class="block @[44rem]:table-row">
            <td :colspan="span" class="block px-4 pt-3 pb-5 text-sm leading-relaxed text-ink-secondary @[44rem]:table-cell">
              <slot v-if="offen === zeile.id" name="panel" :zeile="zeile" />
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>
