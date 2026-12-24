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
 * A CELL OPENS ITS ANSWER RIGHT UNDER ITS ROW (maintainer, 23.12.2026:
 * easier than the whole row at once, which for Tirol was a screen of
 * text), and the row's name opens all of them. Both are links to an address
 * (`?quelle=tirol.vorlage`, `?quelle=tirol`): they work without JavaScript,
 * render open on the server and can be sent (`replace`; a change of the
 * query alone never scrolls, `app/router.options.ts`). The opened row
 * carries `data-deep-link`, so a fresh load without a hash brings it into
 * view (`hash-anchor.client.ts`). One answer stands open at a time; when
 * the one above closes, the line just clicked stays under the pointer
 * (`useStayPut`).
 *
 * The page passes the words; which state a mark stands for is the modules'.
 */
import { TABLE, TABLE_HEAD, TABLE_NAME_LINE } from '~/utils/table'
import { visionToggleTo, type VisionOffen, type VisionSpalte, type VisionZeile } from '~/utils/visionMarks'

const props = defineProps<{
  /** What the table shows, for a screen reader. */
  caption: string
  /** The names' column, for a screen reader. */
  namen: string
  spalten: readonly VisionSpalte[]
  zeilen: readonly VisionZeile<K>[]
  /** The parameter that names what is open. */
  param: string
  /** The open cell or row, or null. */
  offen: VisionOffen | null
  /** The names are sentences (the seven questions): a wider column for them. */
  breit?: boolean
  /** The last column stands apart, set off by a line: it is no station (the licence). */
  letzteAbgesetzt?: boolean
}>()

defineSlots<{
  /** The words of the opened cell (`spalte`), or of the whole row (null). */
  panel: (slot: { zeile: VisionZeile<K>; spalte: string | null }) => unknown
}>()

const route = useRoute()
const toggleTo = (zeile: string, spalte: string | null) => visionToggleTo(route.query, props.param, { zeile, spalte }, props.offen)
const isOpen = (zeile: string, spalte: string | null) => props.offen?.zeile === zeile && props.offen.spalte === spalte
const panelId = (id: string) => `${id}-details`
const span = computed(() => props.spalten.length + 1)

const STRIP = 'grid @max-[44rem]:px-2'
const stripStyle = computed(() => ({ gridTemplateColumns: `repeat(${props.spalten.length},minmax(0,1fr))` }))
const edgeAt = (i: number) => props.letzteAbgesetzt && i === props.spalten.length - 1 && 'border-l border-hairline'

/* The law's way over the stations' names, a dot per station on one line; the
 * column set apart is no station and has none. */
const stationen = computed(() => props.spalten.length - (props.letzteAbgesetzt ? 1 : 0))

/* A row followed by its address lands under the sticky head, whose height
 * depends on the width and the names in it, so it is measured. */
const SCROLL = 'scroll-mt-[calc(var(--vision-head,4rem)+0.5rem)]'
const head = ref<HTMLElement | null>(null)
const headHeight = useElementHeight(head)

const stay = useStayPut(() => props.offen)

const CELL = [
  'flex h-full min-h-target w-full items-center justify-center rounded-lg border-2 hover:bg-hover',
  'focus-ring-off focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent',
].join(' ')
/* Open, the cell is framed in ink: selection is ink. A clear border would
 * show in forced colours, so there it takes the ground's. Under a finger
 * there is no hover to say that a mark opens, so there every cell has a
 * faint frame. */
const CELL_OPEN = 'border-ink'
const CELL_SHUT = 'border-transparent pointer-coarse:border pointer-coarse:border-hairline forced-colors:border-[Canvas]'
</script>

<template>
  <div class="@container" :style="headHeight ? { '--vision-head': `${headHeight}px` } : undefined">
    <table :class="[TABLE, 'block @[44rem]:table @[44rem]:table-fixed']">
      <caption class="sr-only">
        {{ caption }}
      </caption>
      <colgroup class="hidden @[44rem]:table-column-group">
        <col :class="breit ? 'w-[15rem]' : 'w-[11rem]'">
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
            :class="[edgeAt(i), 'block p-0 pt-3 pb-2 text-center align-top text-[0.6875rem] leading-tight font-semibold text-ink hyphens-manual @[44rem]:table-cell @[44rem]:border-b @[44rem]:border-hairline @[44rem]:text-xs']"
          >
            <VisionWegPunkt :weiter="i < stationen - 1" :manchmal="spalte.manchmal" :leer="i >= stationen" />
            <span class="block @[20rem]:px-0.5 @[52rem]:px-1.5">
              <template v-if="spalte.kurz">
                <span class="@[44rem]:hidden">{{ spalte.kurz }}</span>
                <span class="hidden @[44rem]:inline">{{ spalte.name }}</span>
              </template>
              <template v-else>{{ spalte.name }}</template>
              <span v-if="spalte.dazu" class="mt-0.5 hidden font-normal text-ink-secondary @[44rem]:block">{{ spalte.dazu }}</span>
            </span>
          </th>
        </tr>
      </thead>

      <tbody class="block @[44rem]:table-row-group">
        <template v-for="(zeile, zi) in zeilen" :key="zeile.key">
          <tr
            :id="zeile.id"
            :data-deep-link="offen?.zeile === zeile.adresse || undefined"
            :class="[SCROLL, STRIP, '@[44rem]:table-row']"
            :style="stripStyle"
          >
            <th
              scope="row"
              :class="[zi > 0 && 'border-t border-hairline', 'col-span-full block p-0 text-left font-normal @max-[44rem]:-mx-2 @[44rem]:table-cell', TABLE_NAME_LINE]"
            >
              <NuxtLink
                :to="toggleTo(zeile.adresse, null)"
                replace
                :aria-expanded="isOpen(zeile.adresse, null) ? 'true' : 'false'"
                :aria-controls="panelId(zeile.id)"
                class="flex min-h-target w-full items-center gap-2 py-2 pr-2 pl-5 text-sm leading-snug font-medium text-ink hover:bg-hover focus-visible:-outline-offset-2"
                @click="stay"
              >
                <UIcon
                  name="i-lucide-chevron-down"
                  class="size-4 shrink-0 text-ink-muted transition-transform"
                  :class="isOpen(zeile.adresse, null) && 'rotate-180'"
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
                'block p-0 @max-[44rem]:px-0.5 @max-[44rem]:pb-2 @[44rem]:table-cell @[44rem]:h-11 @[44rem]:p-0.5 @[44rem]:align-middle',
              ]"
            >
              <NuxtLink
                :to="toggleTo(zeile.adresse, spalte.key)"
                replace
                :aria-expanded="isOpen(zeile.adresse, spalte.key) ? 'true' : 'false'"
                :aria-controls="panelId(zeile.id)"
                :class="[CELL, isOpen(zeile.adresse, spalte.key) ? CELL_OPEN : CELL_SHUT]"
                @click="stay"
              >
                <VisionMark v-if="zeile.zellen[i]!.mark" :mark="zeile.zellen[i]!.mark" />
                <span v-else class="text-ink-secondary" aria-hidden="true">–</span>
                <!-- A link is read out of its table too, so it names its row and column. -->
                <span class="sr-only">{{ zeile.name }}, {{ spalte.name }}: {{ zeile.zellen[i]!.worte }}</span>
              </NuxtLink>
            </td>
          </tr>
          <!-- Rendered for every row and hidden but for the open one, so the
               links' `aria-controls` always names it. -->
          <tr :id="panelId(zeile.id)" :hidden="offen?.zeile !== zeile.adresse" class="block @[44rem]:table-row">
            <td :colspan="span" class="block border-t border-hairline bg-page px-5 pt-4 pb-5 text-sm leading-relaxed text-ink-secondary @[44rem]:table-cell">
              <slot v-if="offen?.zeile === zeile.adresse" name="panel" :zeile="zeile" :spalte="offen.spalte" />
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>
