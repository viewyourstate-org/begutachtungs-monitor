<script setup lang="ts">
/**
 * The first half of „Wer was ändern kann" on `/vision` (24.12.2026): the
 * proof that it works, the finished laws of all ten in the RIS, as ten
 * cells per line, the Bund first; then the four who have something to do,
 * each task beside the standard it needs. It holds for all ten and names no
 * Land; the second half (`VisionStrecken`) shows the same four at the
 * example, with the standard in the same place at the line's end.
 */
import { VISION_STELLEN } from '~/utils/visionBestand'
import { VISION_INSTITUTIONEN, visionLaneId } from '~/utils/visionAenderungen'
import { VISION_AUFGABEN, VISION_WER_WAS_DE as DE } from '~/utils/visionZiel'

const ZEILEN = [
  { ...DE.bild.fertig, cells: VISION_STELLEN.map(() => true) },
  { ...DE.bild.davor, cells: VISION_STELLEN.map((s) => s.key === 'bund') },
]
const ROW = 'grid grid-cols-[minmax(0,1fr)_5.5rem] items-center gap-x-4 sm:grid-cols-[14rem_minmax(0,1fr)_5.5rem] sm:gap-x-6'
/* Who, and beside it the tasks; a task and its standard share the same cut in the head and in every line. */
const GROUP = 'grid gap-x-8 lg:grid-cols-[13rem_minmax(0,1fr)]'
const TASK = 'gap-x-8 sm:grid sm:grid-cols-[minmax(0,1fr)_7rem]'
const nummern = (i: number) => {
  const nr = VISION_INSTITUTIONEN[i]!.aenderungen.map((a) => a.nr)
  return `Nr. ${nr[0]} ${nr.length === 2 ? 'und' : 'bis'} ${nr.at(-1)}`
}
</script>

<template>
  <div>
    <ChartFigure :caption="DE.bild.caption">
      <!-- Whose cell is whose: the first the Bund's, the nine after it the Länder's; on a phone a cell is narrower than „Bund". -->
      <div :class="ROW" aria-hidden="true">
        <div class="grid grid-cols-10 gap-x-1 text-xs font-medium text-ink-secondary sm:col-start-2">
          <span class="whitespace-nowrap">{{ DE.bild.bund }}</span>
          <span class="col-span-8 col-start-3 flex items-center gap-2 whitespace-nowrap sm:col-span-9 sm:col-start-2 sm:ml-1">{{ DE.bild.laender }}<span class="h-px grow bg-hairline" /></span>
        </div>
      </div>
      <ul role="list" class="mt-1.5 space-y-4 sm:space-y-3">
        <li v-for="z in ZEILEN" :key="z.name" :class="ROW" class="gap-y-1.5">
          <p class="col-span-full font-medium text-ink sm:col-span-1">{{ z.name }}</p>
          <UnitMeter :cells="z.cells" />
          <p class="text-sm text-ink-secondary">{{ z.wer }}</p>
        </li>
      </ul>
    </ChartFigure>

    <h3 class="mt-10 text-lg font-semibold text-ink">{{ DE.aufgaben }}</h3>
    <p class="mt-2 leading-relaxed text-ink-secondary">{{ DE.aufgabenText }}</p>
    <div class="mt-4 rounded-xl border border-hairline bg-surface">
      <div class="hidden border-b border-hairline px-5 py-2.5 text-xs font-semibold text-ink-secondary lg:grid" :class="GROUP" aria-hidden="true">
        <span>{{ DE.spalten.wer }}</span>
        <span :class="TASK"><span>{{ DE.spalten.aufgabe }}</span><span>{{ DE.spalten.standard }}</span></span>
      </div>
      <ol role="list" class="divide-y divide-hairline">
        <li v-for="a in VISION_AUFGABEN" :key="a.wer" class="gap-y-3 px-5 py-5" :class="GROUP">
          <div>
            <h4 class="card-heading">{{ a.wer }}</h4>
            <p class="text-sm leading-relaxed text-ink-secondary">{{ a.rolle }}</p>
          </div>
          <div>
            <ul class="space-y-2.5">
              <li v-for="t in a.aufgaben" :key="t.was" class="leading-relaxed" :class="TASK">
                <span class="block text-ink">{{ t.was }}</span>
                <span class="block text-sm text-ink-secondary sm:pt-0.5"><span class="sm:sr-only">{{ DE.spalten.standard }}: </span>{{ t.standards.join(', ') }}</span>
              </li>
            </ul>
            <p class="mt-3 text-sm leading-relaxed text-ink-secondary">
              <span class="font-semibold text-ink">{{ DE.schon }}:</span> {{ a.schon }}
              <span class="whitespace-nowrap">{{ DE.imBeispiel }}: <a :href="`#${visionLaneId(a.beispiel)}`" class="link-inline">{{ nummern(a.beispiel) }}</a></span>
            </p>
          </div>
        </li>
      </ol>
    </div>
    <p class="mt-3 text-sm leading-relaxed text-ink-secondary">{{ DE.alle.text }}<span class="font-semibold text-ink">{{ DE.alle.standard }}</span>.</p>
  </div>
</template>
