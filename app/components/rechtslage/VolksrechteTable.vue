<!--
  One table of „Volksrechte der Länder" on `/rechtslage` (04.12.2026): a
  row per Land, a column per fact, on the white sheet every table stands on
  (`TableFrame`), its head sticking to the window (`app/utils/table.ts`).

  ONE TABLE AT EVERY WIDTH, restyled by its own width (`@container`), as the
  matrices of `/datenlage` are: a head cannot stick inside a box that
  scrolls sideways, so a table that does not fit its column stacks
  (`docs/decisions/ui.md`, „Every table's head sticks to the window").
  Below 36rem each Land is a block, its name first and every fact under the
  column's name, which is hidden once the head shows it.
-->
<script setup lang="ts" generic="K extends string">
import type { VolksrechteLand } from '#shared/utils/volksrechte'
import { VOLKSRECHTE_DE } from '#shared/utils/volksrechte'
import { TABLE, TABLE_HEAD, TABLE_HEAD_CELL, TD, TH } from '~/utils/table'

defineProps<{
  caption: string
  columns: readonly { key: K; label: string }[]
  rows: readonly VolksrechteLand[]
  /** A Land's facts for this table, by column. */
  cells: (row: VolksrechteLand) => Record<K, string>
}>()

/* A row's cells carry the hairline between rows in the table form (as
 * `TABLE_BODY` does, `border-separate` keeps rows from drawing one); in the
 * stacked form the row carries it, around the whole block. Five columns
 * in the page's column leave a German compound („Landesgesetzblatt",
 * „Volksabstimmung") wider than its cell, and the frame clips it: cells
 * hyphenate (the page is `lang="de-AT"`), and a word that still does not
 * fit breaks. A Land's name never breaks: its column takes the width of
 * the longest. */
const CELL = 'block align-top @[36rem]:table-cell @max-[36rem]:py-0.5 [tr+tr>&]:@[36rem]:border-t [tr+tr>&]:@[36rem]:border-hairline'
</script>

<template>
  <div class="@container">
    <TableFrame>
      <table :class="[TABLE, 'block @[36rem]:table']">
        <caption class="sr-only">
          {{ caption }}
        </caption>
        <thead :class="[TABLE_HEAD, 'hidden text-left @[36rem]:table-header-group']">
          <tr>
            <th scope="col" :class="[TH, TABLE_HEAD_CELL, 'align-top hyphens-auto']">{{ VOLKSRECHTE_DE.landColumn }}</th>
            <th v-for="col in columns" :key="col.key" scope="col" :class="[TH, TABLE_HEAD_CELL, 'align-top hyphens-auto']">{{ col.label }}</th>
          </tr>
        </thead>
        <tbody class="block text-ink @[36rem]:table-row-group">
          <tr
            v-for="row in rows"
            :key="row.land"
            class="block border-hairline py-2 @[36rem]:table-row @[36rem]:py-0 @max-[36rem]:[&+tr]:border-t"
          >
            <th scope="row" :class="[TD, CELL, 'text-left font-medium']">
              {{ row.name }}
              <span v-if="row.instrument" class="block text-xs font-normal text-ink-secondary">{{ row.instrument }}</span>
            </th>
            <td v-for="col in columns" :key="col.key" :class="[TD, CELL, 'hyphens-auto break-words']">
              <span class="text-ink-secondary @[36rem]:hidden">{{ col.label }}: </span>{{ cells(row)[col.key] }}
            </td>
          </tr>
        </tbody>
      </table>
    </TableFrame>
  </div>
</template>
