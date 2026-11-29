<script setup lang="ts">
/**
 * One kind of comparison as a chapter of `/genauigkeit` (24.11.2026), every
 * kind in the order of `DataSection` (29.11.2026), so a reader scans them
 * alike and as the chapters of `/zahlen`: what the term means (`#lead`,
 * and where a draft's page names the section), what it is checked against
 * as the yardstick, its figure, the injected faults (`GenauigkeitFehler`),
 * and under „Im Einzelnen" everything that stood on the page before — the
 * result in sentences, the rule, the measurement, what the check misses,
 * and every share with its counts.
 *
 * THE FIGURE: where a § can be one of several things, one stacked bar with
 * its legend (`StackChart`, `genauigkeitRows`; a square of 100 until
 * 29.11.2026); where nothing splits into parts, a few tiles
 * (`StatTiles`).
 *
 * WHAT IT MISSES STANDS IN THE FAULT TABLE, a row of its own under „Nicht
 * immer gefangen" with its why (a short bar until 29.11.2026). A kind with
 * no such row — a station comparison, where no fault of reading can be
 * injected — says its first blind spot in words under its own heading; the
 * rest are in the fold.
 *
 * The default slot takes what one kind has alone (the Lesefassung's example
 * and funnel), `#lead` a sentence before the yardstick, and `#details` what
 * its fold has alone.
 */
import { GENAUIGKEIT_ROW_DE, type GenauigkeitArt, faultNoteDe, fehlerBild, measuredOnDe, shareDe } from '#shared/utils/genauigkeit'
import { genauigkeitRows } from '~/utils/genauigkeitRows'

const props = defineProps<{ art: GenauigkeitArt }>()

const weak = computed(() => fehlerBild(props.art.faults).weak)
const splitRows = computed(() => (props.art.split ? genauigkeitRows(props.art.split.parts) : []))
const tiles = computed(() => (props.art.facts ?? []).map((f) => ({ key: f.label, ...f })))
const details = computed(() => [
  { key: 'result', lines: props.art.result },
  { key: 'rule', lines: [props.art.rule] },
  { key: 'measured', lines: props.art.measured },
  { key: 'missed', lines: props.art.missed },
] as const)
</script>

<template>
  <DataSection :id="art.id" :heading="art.heading" :yardstick="{ text: art.against }">
    <template #lead>
      <slot name="lead" />
      <p v-if="art.pageName">Auf der Seite eines Entwurfs: „{{ art.pageName }}“.</p>
    </template>
    <slot />
    <template v-if="art.split">
      <ChartFigure :caption="art.split.caption">
        <StackChart :rows="splitRows" />
      </ChartFigure>
      <p v-if="art.split.after" class="text-sm text-ink">{{ art.split.after }}</p>
    </template>
    <GapNote v-if="art.gap" :text="art.gap" as="p" class="text-sm" />
    <!-- In a div: a list right under the section takes the method text's spacing and bold terms. -->
    <div v-if="tiles.length" class="mt-6">
      <StatTiles :tiles="tiles" />
      <p v-if="art.factsNote" class="mt-2 text-sm text-ink-secondary">{{ art.factsNote }}</p>
    </div>
    <GenauigkeitFehler v-if="art.faults.length" :faults="art.faults" :heading="art.faultsHeading" />
    <div v-if="!weak.length && art.missed.length" class="mt-8">
      <h3 class="text-lg font-semibold text-ink">Was die Prüfung übersieht</h3>
      <p class="mt-2 text-ink">{{ art.missed[0] }}</p>
    </div>
    <template #evidence>
      <Disclosure size="sm" tone="secondary" class="mt-6">
        <template #summary>Im Einzelnen</template>
        <dl class="mt-1 divide-y divide-hairline border-y border-hairline text-sm">
          <div v-for="row in details" :key="row.key" class="py-2 sm:grid sm:grid-cols-[9rem_1fr] sm:gap-x-4">
            <dt class="text-ink-secondary">{{ GENAUIGKEIT_ROW_DE[row.key] }}</dt>
            <dd class="mt-0.5 space-y-1.5 sm:mt-0">
              <p v-for="(line, i) in row.lines" :key="i" class="text-ink">{{ line }}</p>
            </dd>
          </div>
          <div v-if="art.faults.length" class="py-2 sm:grid sm:grid-cols-[9rem_1fr] sm:gap-x-4">
            <dt class="text-ink-secondary">{{ GENAUIGKEIT_ROW_DE.faults }}</dt>
            <dd class="mt-0.5 space-y-2 sm:mt-0">
              <p class="text-ink">Ein Paragraph kann mehrere eingebaute Fehler abbekommen; die Versuche sind nicht lauter verschiedene Paragraphen.</p>
              <p v-for="f in art.faults" :key="f.label">
                <span class="text-ink">{{ f.label }}: {{ shareDe(f.caught, f.tried) }}&nbsp;%</span>
                <span class="block text-ink-secondary">{{ faultNoteDe(f) }}</span>
              </p>
            </dd>
          </div>
          <slot name="details" />
        </dl>
      </Disclosure>
    </template>
    <!-- The day of the measurement under each chapter (29.11.2026): a
         chapter travels alone, in a quote or a screenshot. „Messung" is ours,
         so the line ends with „Fehler melden". -->
    <template #credits>
      <SectionCredits :sources="[]" :marked="false" own="Messung" :as-of="measuredOnDe()" />
    </template>
  </DataSection>
</template>
