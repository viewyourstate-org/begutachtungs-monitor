<script setup lang="ts">
/**
 * The injected faults of one kind of comparison, as a table (29.11.2026,
 * maintainer, read from a journalist's side): one row per kind of fault,
 * the share caught and how many of 100 went unnoticed, in the two groups
 * of `fehlerBild` — what the check catches almost always, and every kind it
 * does not, with what that means for someone who quotes the comparison
 * under its label.
 *
 * Until then each group was a bar, and every bar stood between 80 and
 * 100 %: they all looked full, the difference between 79 and 99 % hardly
 * showed, and the strong group's bar drew a range („95,6 bis 99,9 %") as if
 * it were one share. The figure a reader quotes is the one missed („jeder
 * fünfte bleibt unbemerkt"); a table prints it. Each strong kind now stands
 * as a row of its own, its weakest class under it where it is lower
 * (`faultFiguresDe`), so no weakness hides in a sum or a range.
 *
 * On the white sheet of every table (`TableFrame`, 29.11.2026; in the
 * grey frame until then, where its row lines nearly vanished), its head
 * sticking to the window as every table's does (`app/utils/table.ts`). The counts behind every share stay
 * under „Im Einzelnen" of the section.
 */
import { type FaultBar, faultFiguresDe, faultHeadsDe, fehlerBild, fewTriesDe } from '#shared/utils/genauigkeit'
import { TABLE, TABLE_HEAD, TABLE_HEAD_CELL } from '~/utils/table'

const props = defineProps<{
  faults: FaultBar[]
  heading?: string
}>()

const bild = computed(() => fehlerBild(props.faults))
const heads = computed(() => faultHeadsDe(props.faults))
const groups = computed(() =>
  [
    { key: 'strong', label: bild.value.strongLabel, faults: bild.value.strong },
    { key: 'weak', label: bild.value.weakLabel, faults: bild.value.weak },
  ].filter((g) => g.faults.length),
)

const CELL = 'px-3 py-2 align-top'
const FIGURE = 'whitespace-nowrap text-right tabular-nums'
</script>

<template>
  <div class="mt-8">
    <h3 class="text-lg font-semibold text-ink">{{ heading ?? 'Eingebaute Fehler' }}</h3>
    <TableFrame class="mt-3">
      <table :class="TABLE">
        <thead :class="TABLE_HEAD" class="text-left">
          <tr>
            <th scope="col" :class="[CELL, TABLE_HEAD_CELL]" class="font-medium">{{ heads.fault }}</th>
            <!-- At phone width the heads wrap and the label column keeps its room; from sm each head stands on its lines unbroken. -->
            <th scope="col" :class="[CELL, TABLE_HEAD_CELL]" class="w-px text-right font-medium sm:whitespace-nowrap">{{ heads.caught }}</th>
            <th scope="col" :class="[CELL, TABLE_HEAD_CELL]" class="w-px text-right font-medium sm:whitespace-nowrap">{{ heads.missed }} <span class="block font-normal">{{ heads.per }}</span></th>
          </tr>
        </thead>
        <tbody v-for="g in groups" :key="g.key" class="text-ink [&>tr+tr>*]:border-t [&>tr+tr>*]:border-hairline [&:not(:first-of-type)>tr:first-child>*]:border-t [&:not(:first-of-type)>tr:first-child>*]:border-hairline">
          <tr>
            <th scope="colgroup" colspan="3" :class="CELL" class="pt-3 text-left font-medium">{{ g.label }}</th>
          </tr>
          <tr v-for="f in g.faults" :key="f.label">
            <th scope="row" :class="CELL" class="text-left font-normal">
              {{ f.label }}
              <span v-if="faultFiguresDe(f).weakest" class="mt-0.5 block text-ink-secondary">{{ faultFiguresDe(f).weakest }}</span>
              <span v-if="g.key === 'weak' && f.why" class="mt-0.5 block text-ink-secondary">{{ f.why }}</span>
              <span v-if="g.key === 'weak' && fewTriesDe(f)" class="mt-0.5 block text-xs text-ink-secondary">{{ fewTriesDe(f) }}</span>
            </th>
            <td :class="[CELL, FIGURE]">{{ faultFiguresDe(f).caught }}</td>
            <td :class="[CELL, FIGURE]" class="font-medium">{{ faultFiguresDe(f).missed }}</td>
          </tr>
        </tbody>
      </table>
    </TableFrame>
  </div>
</template>
