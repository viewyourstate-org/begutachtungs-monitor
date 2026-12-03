<script setup lang="ts" generic="K extends string">
/**
 * A table of words on `/datenlage` (03.12.2026): „Was der Monitor selbst
 * erschließt" and „Was wieder verschwindet". The page passes the module's
 * table (`datenlageErschlossen`, `datenlageVerschwindet`): columns by key
 * and rows of words; the first column names the source and heads its row.
 *
 * ONE TABLE AT EVERY WIDTH, restyled by the sheet's width (`@container`,
 * as `DatenlageMatrix` above it): a table from 40rem, its head sticking to
 * the window (`app/utils/table.ts`); below it each row is a block, the
 * source on its first line and every other cell as its column's name above
 * its value, so four columns of sentences never scroll sideways on a phone.
 * There the head is gone and each cell carries its name in words, which a
 * screen reader reads as well. The container variants are written out in
 * every class, so Tailwind finds them. In the table every column is at
 * least 9rem wide, so a column of short values („nein") does not squeeze
 * its head into four lines; the page passes no widths.
 *
 * On the white sheet of every table (`TableFrame`), placed by the page.
 */
import { TABLE, TABLE_HEAD, TABLE_HEAD_CELL, TH } from '~/utils/table'

defineProps<{
  caption: string
  columns: readonly { key: K; label: string }[]
  rows: readonly Record<K, string>[]
}>()
</script>

<template>
  <div class="@container">
    <table :class="[TABLE, 'block @[40rem]:table']">
      <caption class="sr-only">
        {{ caption }}
      </caption>
      <thead :class="[TABLE_HEAD, 'hidden text-left @[40rem]:table-header-group']">
        <tr>
          <th v-for="column in columns" :key="column.key" scope="col" :class="[TH, TABLE_HEAD_CELL, 'align-top @[40rem]:min-w-36']">
            {{ column.label }}
          </th>
        </tr>
      </thead>
      <tbody class="block text-ink @[40rem]:table-row-group @[40rem]:[&>tr+tr>*]:border-t @[40rem]:[&>tr+tr>*]:border-hairline">
        <tr
          v-for="(row, i) in rows"
          :key="i"
          class="block px-4 py-3 [&+tr]:border-t [&+tr]:border-hairline @[40rem]:table-row @[40rem]:p-0"
        >
          <template v-for="(column, ci) in columns" :key="column.key">
            <th
              v-if="ci === 0"
              scope="row"
              class="block text-left align-top font-medium @[40rem]:table-cell @[40rem]:px-3 @[40rem]:py-2"
            >
              {{ row[column.key] }}
            </th>
            <td v-else class="mt-1.5 block align-top break-words @[40rem]:mt-0 @[40rem]:table-cell @[40rem]:px-3 @[40rem]:py-2">
              <span class="block text-xs text-ink-muted @[40rem]:hidden">{{ column.label }}</span>
              {{ row[column.key] }}
            </td>
          </template>
        </tr>
      </tbody>
    </table>
  </div>
</template>
