<script setup lang="ts">
/**
 * A table of a new law, in the rows and columns the document gives it
 * (23.11.2026). An empty cell stays a cell: it is what says that a limit value
 * stands under „TMW" and not under „MW8".
 *
 * Hairlines and nothing else, in the text's own size. No hyphenation, and a
 * short value stays on one line: „350 *)" broken in two on a phone reads as
 * two values.
 *
 * ITS HEAD STICKS, as every table's does (maintainer, 29.11.2026), right
 * under the stuck header of its group (`--sticky-top`, set by `DiffGroup`).
 * That needs a table that fits its column: a box that scrolls sideways is a
 * scroll container, and a head inside it would stick to the box, which never
 * scrolls down. So the table measures itself. Where it fits, it stands
 * without a box and its head sticks; where it is wider, it scrolls inside
 * its own box and takes the keyboard's focus so that it can be scrolled
 * without a pointer (WCAG 2.1.1), and its head scrolls with it. The server
 * renders the box, so a wide table never widens the page before the
 * measurement.
 *
 * `border-separate`, the lines on the cells' right and bottom and on the
 * table's left and top: a collapsed border belongs to the table and stays
 * behind when the head sticks, so rows would show through it.
 */
import type { LawTable } from '#shared/types'

/** Up to this many characters a cell's line does not wrap; a sentence in a cell does. */
const SHORT_VALUE = 16

const props = defineProps<{ table: LawTable }>()

const head = computed(() => props.table.rows.filter((row) => row.some((c) => c.header)))
const body = computed(() => props.table.rows.filter((row) => !row.some((c) => c.header)))

const box = useTemplateRef<HTMLElement>('box')
const grid = useTemplateRef<HTMLElement>('grid')
/* Wide until measured: the server's render is the safe one. */
const wide = ref(true)

function measure() {
  if (!box.value || !grid.value) return
  wide.value = grid.value.offsetWidth > box.value.clientWidth + 1
}

let resize: ResizeObserver | null = null
onMounted(() => {
  measure()
  if (typeof ResizeObserver === 'undefined' || !box.value) return
  resize = new ResizeObserver(measure)
  resize.observe(box.value)
})
onBeforeUnmount(() => resize?.disconnect())

const CELL = 'border-r border-b border-hairline px-2 py-1 align-top'
</script>

<template>
  <div
    ref="box"
    role="region"
    :aria-label="table.title || 'Tabelle'"
    :tabindex="wide ? 0 : undefined"
    class="max-w-full"
    :class="wide && 'overflow-x-auto'"
  >
    <table ref="grid" class="w-full border-separate border-spacing-0 border-t border-l border-hairline text-sm text-ink">
      <thead v-if="head.length" class="sticky top-[var(--sticky-top,0px)] z-[5]">
        <tr v-for="(row, r) in head" :key="r">
          <th
            v-for="(cell, c) in row"
            :key="c"
            scope="col"
            :colspan="cell.colspan"
            :rowspan="cell.rowspan"
            :class="CELL"
            class="bg-surface text-left font-semibold"
          >
            <span v-for="(line, l) in cell.lines" :key="l" class="block" :class="line.text.length <= SHORT_VALUE && 'whitespace-nowrap'"><EnactedText :line="line" /></span>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, r) in body" :key="r">
          <td
            v-for="(cell, c) in row"
            :key="c"
            :colspan="cell.colspan"
            :rowspan="cell.rowspan"
            :class="CELL"
          >
            <span v-for="(line, l) in cell.lines" :key="l" class="block" :class="line.text.length <= SHORT_VALUE && 'whitespace-nowrap'"><EnactedText :line="line" /></span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
