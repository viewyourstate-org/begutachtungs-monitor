<script setup lang="ts">
/**
 * What one data structure means, in two pictures (24.12.2026): the ten who
 * publish, each with a sheet of its own, today and in the goal. The same
 * four details lie on every sheet; today each has them in another order, in
 * the goal all in the same. One of them is marked, the end of the Frist: ten
 * strokes of the marker today, one in the goal, which are the two figures.
 * No line above says what the yellow is: the words „das Ende der Frist" wear
 * it in the sentence under today's sheets.
 *
 * The ten stay ten, because a data structure is no place: until the same day
 * the goal was a circle of ten joined to a box in the middle, and that read
 * as if everything were run centrally (maintainer).
 *
 * How a sheet is laid out today says nothing about the one it stands for,
 * so only the Bund and „neun Länder" are named, as in `VisionRis`. That all
 * ten name the end of the Frist while it runs is in the inventory (station
 * `begutachtung`; `tests/vision.test.ts`). Hidden from a screen reader: the
 * sentences say it.
 */
import { VISION_NUTZEN_DE, VISION_RIS_DE } from '~/utils/visionZiel'

/** The four details of a sheet of 46 × 62: title, end of the Frist, lines of text (x, y, width, how many) and a document. */
interface Blatt { titel: [x: number, y: number, w: number]; frist: [x: number, y: number]; text: [x: number, y: number, w: number, n: number][]; dokument: [x: number, y: number] }

const DE = VISION_NUTZEN_DE.aufbau
const BLATT = { w: 46, h: 62, gap: 10 } as const
const FRIST = { w: 14, h: 4, rand: 3 } as const
const HEUTE: readonly Blatt[] = [
  { titel: [6, 7, 28], text: [[6, 17, 34, 3]], dokument: [6, 38], frist: [22, 47] },
  { frist: [9, 9], titel: [6, 21, 30], dokument: [6, 31], text: [[21, 32, 19, 4]] },
  { titel: [10, 7, 26], dokument: [18, 16], text: [[6, 34, 34, 2]], frist: [16, 48] },
  { text: [[6, 8, 34, 2]], titel: [6, 20, 20], frist: [23, 31], dokument: [6, 42] },
  { dokument: [6, 7], titel: [21, 7, 19], text: [[21, 16, 19, 1], [6, 42, 34, 3]], frist: [9, 29] },
  { titel: [6, 7, 34], frist: [23, 18], text: [[6, 30, 34, 2]], dokument: [30, 42] },
  { text: [[6, 8, 15, 5]], titel: [26, 8, 14], dokument: [26, 18], frist: [9, 43] },
  { frist: [23, 9], titel: [6, 22, 30], text: [[6, 32, 34, 2]], dokument: [6, 42] },
  { dokument: [18, 7], titel: [6, 25, 34], text: [[6, 34, 34, 2]], frist: [9, 48] },
  { titel: [6, 7, 22], text: [[6, 16, 34, 2], [21, 44, 19, 2]], frist: [23, 30], dokument: [6, 42] },
]
const ZIEL: Blatt = { titel: [6, 7, 28], frist: [6, 19], text: [[6, 31, 34, 2]], dokument: [6, 42] }
const BREITE = HEUTE.length * (BLATT.w + BLATT.gap) - BLATT.gap
const marke = ([x, y]: Blatt['frist']) => ({ x: x - FRIST.rand, y: y - FRIST.rand, width: FRIST.w + 2 * FRIST.rand, height: FRIST.h + 2 * FRIST.rand })
const BILDER = [
  { key: 'heute', ...DE.heute, blaetter: HEUTE },
  { key: 'ziel', ...DE.ziel, blaetter: HEUTE.map(() => ZIEL) },
] as const
</script>

<template>
  <div class="mt-6 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
    <section v-for="b in BILDER" :key="b.key" class="px-5 pt-4 pb-5">
      <h3 class="card-heading">{{ b.name }}</h3>
      <div class="mt-3" aria-hidden="true">
        <div class="mb-1.5 flex text-xs font-medium text-ink-secondary">
          <span class="w-[20.4%] shrink-0 sm:w-[10.2%]">{{ VISION_RIS_DE.bild.bund }}</span>
          <span class="flex grow items-center gap-2 whitespace-nowrap">{{ VISION_RIS_DE.bild.laender }}<span class="h-px grow bg-hairline" /></span>
        </div>
        <svg :viewBox="`0 0 ${BREITE} ${BLATT.h}`" class="block w-full overflow-visible" focusable="false">
          <g v-for="(_, i) in b.blaetter" :key="i" :transform="`translate(${i * (BLATT.w + BLATT.gap)} 0)`">
            <rect :width="BLATT.w" :height="BLATT.h" rx="4" class="fill-surface stroke-baseline" vector-effect="non-scaling-stroke" />
          </g>
          <!-- One stroke through all ten: one query. -->
          <rect v-if="b.key === 'ziel'" v-bind="marke(ZIEL.frist)" x="0" :width="BREITE" class="fill-mark" />
          <g v-for="(blatt, i) in b.blaetter" :key="i" :transform="`translate(${i * (BLATT.w + BLATT.gap)} 0)`" class="fill-ink">
            <rect v-if="b.key === 'heute'" v-bind="marke(blatt.frist)" class="fill-mark" />
            <rect :x="blatt.frist[0]" :y="blatt.frist[1]" :width="FRIST.w" :height="FRIST.h" rx="1" />
            <rect :x="blatt.titel[0]" :y="blatt.titel[1]" :width="blatt.titel[2]" height="5" rx="1" />
            <template v-for="([x, y, w, n], ti) in blatt.text" :key="ti">
              <rect v-for="z in n" :key="z" :x="x" :y="y + (z - 1) * 5" :width="w" height="1.6" class="fill-fill-mid" />
            </template>
            <rect :x="blatt.dokument[0]" :y="blatt.dokument[1]" width="10" height="13" rx="1.5" class="fill-fill-mid" />
          </g>
        </svg>
      </div>
      <p class="mt-4 leading-relaxed text-ink sm:flex sm:items-center sm:gap-5">
        <span class="mb-2 block font-heading text-5xl leading-none sm:mb-0 sm:w-14 sm:shrink-0">{{ b.zahl }}</span>
        <span>{{ b.text }}<mark v-if="b.marke" class="bg-mark text-ink">{{ b.marke }}</mark>{{ b.danach }}</span>
      </p>
    </section>
  </div>
</template>
