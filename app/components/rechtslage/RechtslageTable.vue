<!--
  A comparison table of `/rechtslage` (04.12.2026): a row per Bund or Land,
  a column per question, short answers in the cells, and each row opening to
  the full wording and its sources (the `detail` slot). The page's two
  tables, „Begutachtung" and „Volksrechte der Länder", are this one
  component, so the page reads one way throughout: compare in the table,
  open a row for the exact text. It replaced the nine blocks per Land and
  the two smaller Volksrechte tables (`VolksrechteTable`, 04.12.2026, the
  same day).

  WHITE SHEET, STICKY HEAD (`TableFrame`, `app/utils/table.ts`): a head
  cannot stick inside a box that scrolls sideways, so the table fits its
  column, and below a sheet of 44rem it stacks, as the matrices of
  `/datenlage` do: each row a block, its name with the toggle first, every
  answer under its column's name, a group's name over its first column.

  COLUMN GROUPS: consecutive columns with the same `group` share a bar in
  the head, as the phases over the steps of `/datenlage`.

  HEADS ALIGN LIKE THEIR COLUMN (maintainer, 04.12.2026): left, because a
  column here holds words, and words read from the left edge the eye
  follows down; `/datenlage`'s heads are centred because its columns hold
  centred marks alone. A head sits on the bottom of its row, on the data
  it names, as `/datenlage`'s do: hung from the top, „Frist" stood a line
  above „Wer Stellung / nehmen kann".

  FOOT: what holds for every row stands once in a strip at the foot of the
  sheet (the `foot` slot), mirroring the legend at its head: „Begutachtung"
  puts there what all nine Länder must do. A row of its own would read as
  one more Land, and a line in each row would say it nine times.

  MARKS (maintainer, 04.12.2026, chosen from mocks of words, marks beside
  words and marks alone): in the table's layout a short answer that `marks`
  names is drawn as its mark (`RechtslageMark`), so a column of ten rows
  reads at a glance; its word stays for a screen reader (`sr-only`), and
  beside the mark where `word` says the mark alone cannot tell which part.
  Stacked on a phone the word stands, the mark before it: there is no
  column to scan, and „Gesetzesentwürfe: ●" alone would make the reader
  decode what a word says, but the mark ties the row to the legend above.

  LEGEND (maintainer, 04.12.2026): at the head of the sheet, as a
  `/datenlage` sheet carries its legend, one line per question under a lead
  („Was begutachtet wird", „Wer Stellung nehmen kann", „Jede Spalte"), each
  mark with one word; below a sheet of 32rem a lead stands over its marks.
  The full meanings open under it in „Was die Angaben heißen" (`TermNote`,
  the native fold of the help rule). A line „Eine Zeile öffnet sich zum
  Wortlaut und zu den Quellen." stood under it until the same day and went
  at the maintainer's word; each row's chevron and hover say it.
  Until then a paragraph above the table explained two of the words, and
  for a while each word stood with its meaning in a list of its own.

  OPENING: a button per row (`aria-expanded`, `aria-controls`), whose
  click area covers the whole line (maintainer, 04.12.2026), by the
  stretched `::after` of the `/datenlage` matrix (`DatenlageMatrix`,
  `STRETCH`): one control, no script, its focus ring on the overlay; below
  44rem the `<tr>` holds it, from 44rem the `<th>`, reaching the sheet's
  right edge by `100cqw`. The whole line takes the hover ground, marks
  included (maintainer, 04.12.2026: the contrast on hover does not
  matter). An address
  whose hash is a row's id, or one of its `anchors` (`#vorlage` lies in the
  Bund's row), opens that row and scrolls to it, so the links that led to
  the former blocks (`/datenlage`, `/zahlen`, the Bedingungen) land where
  they did. The hash never reaches the server, so this runs after mount.

  A CELL is a short answer (maintainer, 04.12.2026): its first line in ink,
  or its mark, a second line (after a line break: „oder 10 Gemeinden", „ab
  10 %") smaller and in grey; a word in `muted` („nicht geregelt", „nicht
  erhoben") is grey as a whole, so the facts stand out and the gaps recede.

  Cells hyphenate (the page is `lang="de-AT"`): a German compound is wider
  than a narrow column, and the frame clips. In the fixed grid a column's
  name hyphenates too; a row's name never breaks (its column is `TABLE_NAME_COL`).
  A column may take a width of its own (`widths`, the page's, measured
  04.12.2026): equal shares broke „vorgeschrieben" in two while „6 Wochen"
  stood in a column twice its width. The others share what is left.
-->
<script setup lang="ts" generic="K extends string">
import { RECHTSLAGE_TABLE_DE, type RechtslageCellMark, type RechtslageLegendLine, type RechtslageTableColumn, type RechtslageTableRow } from '#shared/utils/rechtslage'
import { TABLE, TABLE_HEAD, TABLE_HEAD_CELL, TABLE_NAME_COL, TABLE_NAME_LINE, TD, TH } from '~/utils/table'

const props = defineProps<{
  caption: string
  /** The first column's name. */
  rowHeader: string
  columns: readonly RechtslageTableColumn<K>[]
  rows: readonly RechtslageTableRow<K>[]
  /** The legend's lines, at the head of the sheet; their meanings open in its fold. */
  legend: readonly RechtslageLegendLine[]
  /** The short answers drawn as marks in the table's layout, by their first line. */
  marks?: Readonly<Record<string, RechtslageCellMark>>
  /** A `<col>` class per column that needs more or less than an equal share. */
  widths?: Partial<Record<K, string>>
  /** Answers drawn in grey as a whole. */
  muted?: readonly string[]
}>()

const isMuted = (value: string) => props.muted?.includes(value) ?? false
const markOf = (value: string): RechtslageCellMark | undefined => props.marks?.[value.split('\n')[0]!]

const lines = (value: string) => value.split('\n')

defineSlots<{
  detail(props: { row: RechtslageTableRow<K> }): unknown
  /** What holds for every row, once, at the foot of the sheet. */
  foot?(): unknown
}>()

const groups = computed(() => {
  const out: { label: string; span: number }[] = []
  for (const col of props.columns) {
    const last = out.at(-1)
    if (col.group && last?.label === col.group) last.span++
    else out.push({ label: col.group ?? '', span: 1 })
  }
  return out.some((g) => g.label) ? out : []
})
/** The columns that open a group, where the stacked form names the group. */
const groupStarts = computed(() => new Set(props.columns.filter((c, i) => c.group && props.columns[i - 1]?.group !== c.group).map((c) => c.key)))
/* The vertical lines (maintainer, 04.12.2026): the names' column always
 * carries one on its right (`TABLE_NAME_LINE`); a group draws its line on
 * its left only after the first group, so no two lines meet. */
const groupLines = computed(() => new Set([...groupStarts.value].filter((k) => k !== props.columns[0]?.key)))

const open = ref(new Set<string>())
const detailId = (id: string) => `${id}-wortlaut`

function toggle(id: string) {
  const next = new Set(open.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  open.value = next
}

const route = useRoute()
async function openFromHash() {
  const hash = route.hash.replace(/^#/, '')
  if (!hash) return
  const row = props.rows.find((r) => r.id === hash || r.anchors?.includes(hash))
  if (!row) return
  open.value = new Set([...open.value, row.id])
  await nextTick()
  document.getElementById(hash)?.scrollIntoView({ block: 'start' })
}
onMounted(openFromHash)
watch(() => route.hash, openFromHash)

const STRETCH = [
  'after:absolute after:inset-0 @[44rem]:after:right-[calc(100%_-_100cqw)]',
  'focus-ring-off focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent',
].join(' ')
const STACK = '@max-[44rem]:pl-4 @max-[44rem]:py-0.5'
/* From a sheet of 56rem, the width the page's columns were measured at, only
 * the soft hyphens at compounds' joints break a word: `hyphens: auto` took a
 * later point of its own over them („Volksabstim-mung"). Narrower, it stays
 * the fallback, and `break-words` keeps any word inside the frame. */
const HYPHENS = 'hyphens-auto @[56rem]:hyphens-manual break-words'
/* Even-width digits, so 7.500 and 25.000 line up as figures (`TABLE_BODY` does the same for the site's other tables). */
const CELL = `block align-top tabular-nums ${HYPHENS} @[44rem]:table-cell ${STACK}`
const RULE = '@[44rem]:border-t @[44rem]:border-hairline'
</script>

<template>
  <div class="@container">
    <TableFrame>
      <div class="border-b border-hairline px-4 pt-3 pb-2 text-sm text-ink-secondary">
        <!-- The lines: a lead, then its marks, each with one word. From 32rem the leads stand in a column of their own and every line's marks start at one indent, as `DatenlageLegend`'s do. -->
        <div class="grid gap-y-1 @[32rem]:grid-cols-[auto_1fr] @[32rem]:gap-x-4">
          <div v-for="(line, li) in legend" :key="line.lead" class="contents">
            <span :class="['font-medium text-ink @[32rem]:col-start-1', li > 0 && 'mt-1.5 @[32rem]:mt-0']">{{ line.lead }}</span>
            <ul role="list" :aria-label="line.lead" class="flex list-none flex-wrap items-center gap-x-4 gap-y-1 pl-0 @[32rem]:col-start-2">
              <li v-for="entry in line.entries" :key="entry.label" class="flex items-center gap-1.5">
                <RechtslageMark :mark="entry.mark" />
                <span>{{ entry.label }}</span>
              </li>
            </ul>
          </div>
        </div>
        <div class="mt-1 flex flex-wrap">
          <TermNote>
            {{ RECHTSLAGE_TABLE_DE.meanings }}
            <template #note>
              <!-- Each line's entries with their full meaning, under the line's lead, as `DatenlageLegend`'s „Was die Angaben heißen". -->
              <div class="grid gap-x-8 gap-y-4 text-sm @[40rem]:grid-cols-2">
                <div v-for="line in legend" :key="line.lead">
                  <h3 class="font-semibold text-ink">{{ line.lead }}</h3>
                  <dl class="mt-1 space-y-2">
                    <div v-for="entry in line.entries" :key="entry.label">
                      <dt class="flex items-center gap-1.5 font-medium text-ink">
                        <RechtslageMark :mark="entry.mark" />
                        <span>{{ entry.label }}</span>
                      </dt>
                      <dd class="text-ink-secondary">{{ entry.text }}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </template>
          </TermNote>
        </div>
      </div>
      <table :class="[TABLE, 'block @[44rem]:table @[44rem]:table-fixed']">
        <caption class="sr-only">
          {{ caption }}
        </caption>
        <!-- Fixed layout: the names' column as wide as `/datenlage`'s, the answers in equal columns. The browser's own widths gave a column of long answers the room and squeezed its neighbour to a word per line. -->
        <colgroup>
          <col :class="TABLE_NAME_COL">
          <col v-for="col in columns" :key="col.key" :class="widths?.[col.key]">
        </colgroup>
        <thead :class="[TABLE_HEAD, 'hidden text-left @[44rem]:table-header-group']">
          <tr v-if="groups.length">
            <th scope="col" class="border-r border-hairline bg-surface" />
            <th
              v-for="(g, gi) in groups"
              :key="gi"
              scope="colgroup"
              :colspan="g.span"
              :class="[TH, 'bg-surface pb-0 align-bottom text-xs font-semibold text-ink', gi > 0 && g.label && 'border-l border-hairline']"
            >
              {{ g.label }}
            </th>
          </tr>
          <tr>
            <th scope="col" :class="[TH, TABLE_HEAD_CELL, 'border-r align-bottom']">{{ rowHeader }}</th>
            <th
              v-for="col in columns"
              :key="col.key"
              scope="col"
              :class="[TH, TABLE_HEAD_CELL, 'align-bottom', HYPHENS, groupLines.has(col.key) && 'border-l']"
            >
              {{ col.label }}
            </th>
          </tr>
        </thead>
        <template v-for="(row, ri) in rows" :key="row.id">
          <tbody class="block text-ink @[44rem]:table-row-group" :class="ri > 0 && '@max-[44rem]:border-t @max-[44rem]:border-hairline'">
            <!-- The row alone takes the hover ground, its cells none: the ground is ink at 5 %, so on the cells as well they came out twice as dark, and stacked the row's own bottom padding stood out as a pale band under them. -->
            <tr :id="row.id" class="group relative block scroll-mt-24 cursor-pointer hover:bg-hover @max-[44rem]:pb-2 @[44rem]:static @[44rem]:table-row">
              <th scope="row" :class="['block p-0 text-left align-top font-medium @[44rem]:relative @[44rem]:table-cell', TABLE_NAME_LINE, ri > 0 && RULE]">
                <button
                  type="button"
                  :aria-expanded="open.has(row.id) ? 'true' : 'false'"
                  :aria-controls="detailId(row.id)"
                  :class="['flex min-h-target w-full items-start gap-2 py-2 pr-3 pl-2 text-left', STRETCH]"
                  @click="toggle(row.id)"
                >
                  <UIcon
                    name="i-lucide-chevron-down"
                    class="mt-0.5 size-4 shrink-0 text-ink-muted transition-transform"
                    :class="open.has(row.id) && 'rotate-180'"
                    aria-hidden="true"
                  />
                  <span>
                    {{ row.name }}
                    <span v-if="row.sub" class="block text-xs font-normal text-ink-secondary">{{ row.sub }}</span>
                  </span>
                </button>
              </th>
              <td
                v-for="col in columns"
                :key="col.key"
                :class="[TD, CELL, ri > 0 && RULE, groupLines.has(col.key) && '@[44rem]:border-l @[44rem]:border-l-hairline']"
              >
                <span v-if="groups.length && groupStarts.has(col.key)" class="block pt-1 text-xs font-semibold text-ink @[44rem]:hidden">{{ col.group }}</span>
                <span class="text-ink-secondary @[44rem]:hidden">{{ col.label }}: </span>
                <!-- A marked answer: from 44rem the mark, its word beside it where `word` asks, else for a screen reader only, the mark hanging beside a word that wraps; stacked, the mark before the word. -->
                <span v-if="markOf(row.cells[col.key])" class="@[44rem]:flex @[44rem]:items-start @[44rem]:gap-1.5">
                  <RechtslageMark :mark="markOf(row.cells[col.key])!.mark" class="mr-1.5 inline-block align-[-2px] @[44rem]:mt-[3px] @[44rem]:mr-0 @[44rem]:block" />
                  <span :class="[isMuted(row.cells[col.key]) && 'text-ink-secondary @[44rem]:text-ink', !markOf(row.cells[col.key])!.word && '@[44rem]:sr-only']">{{ lines(row.cells[col.key])[0] }}</span>
                </span>
                <span v-else :class="isMuted(row.cells[col.key]) && 'text-ink-secondary'">{{ lines(row.cells[col.key])[0] }}</span>
                <span v-for="(line, li) in lines(row.cells[col.key]).slice(1)" :key="li" class="block text-xs text-ink-secondary @max-[44rem]:inline @max-[44rem]:before:content-['_·_']">{{ line }}</span>
              </td>
            </tr>
            <tr v-show="open.has(row.id)" :id="detailId(row.id)" class="block @[44rem]:table-row">
              <td :colspan="columns.length + 1" class="block border-t border-hairline bg-page px-4 py-3 text-sm @[44rem]:table-cell">
                <slot name="detail" :row="row" />
              </td>
            </tr>
          </tbody>
        </template>
      </table>
      <div v-if="$slots.foot" class="border-t border-hairline px-4 py-3 text-sm">
        <slot name="foot" />
      </div>
    </TableFrame>
  </div>
</template>
