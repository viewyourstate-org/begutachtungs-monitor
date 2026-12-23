<script setup lang="ts">
/**
 * Why one data structure pays, in two pictures (24.12.2026): the ten who
 * make laws on a circle, today each joined to the nine others, in the goal
 * each with one line to the middle. The figures under them count one of the
 * ten's lines, nine and one, so the number can be checked in the picture.
 *
 * The shades are the tables' (`VisionMark`): grey is what is not prepared
 * for programs, ink is prepared data. Drawn once per picture as an SVG for
 * the lines and dots; the names are HTML over it, because an SVG's text
 * would shrink with it on a phone. Hidden from a screen reader: the
 * sentences say it.
 */
import { VISION_STELLEN } from '~/utils/visionBestand'
import { VISION_NUTZEN_DE } from '~/utils/visionZiel'

const DE = VISION_NUTZEN_DE.netz
/* The sheet's half on a phone and on a desktop has nearly this shape; the names stand beside the circle. */
const BOX = { width: 320, height: 236 } as const
const R = 88
const KNOTEN = VISION_STELLEN.map(({ key, name }, i) => {
  const winkel = (i / VISION_STELLEN.length) * 2 * Math.PI
  const [dx, dy] = [Math.sin(winkel), -Math.cos(winkel)]
  const at = (r: number) => ({ x: Math.round((BOX.width / 2 + dx * r) * 10) / 10, y: Math.round((BOX.height / 2 + dy * r) * 10) / 10 })
  const name$ = at(R + 9)
  return {
    key,
    /* Two of the nine are too long for the sheet's edge on a phone. */
    name: name.replace('österreich', '\u00ADösterreich'),
    ...at(R),
    style: { left: `${(name$.x / BOX.width) * 100}%`, top: `${(name$.y / BOX.height) * 100}%` },
    seite: Math.abs(dx) < 0.1 ? (dy < 0 ? '-translate-x-1/2 -translate-y-full' : '-translate-x-1/2') : dx > 0 ? '-translate-y-1/2' : '-translate-x-full -translate-y-1/2 text-right',
  }
})
const PAARE = KNOTEN.flatMap((a, i) => KNOTEN.slice(i + 1).map((b) => ({ a, b })))
const BILDER = [
  { key: 'heute', ...DE.heute },
  { key: 'ziel', ...DE.ziel },
] as const
</script>

<template>
  <div class="mt-6 grid divide-y divide-hairline rounded-xl border border-hairline bg-surface sm:grid-cols-2 sm:divide-x sm:divide-y-0">
    <div v-for="b in BILDER" :key="b.key" class="px-5 pt-4 pb-5">
      <h3 class="card-heading">{{ b.name }}</h3>
      <div class="relative mx-auto my-5 max-w-100 text-xs leading-tight text-ink-secondary" aria-hidden="true">
        <svg :viewBox="`0 0 ${BOX.width} ${BOX.height}`" class="block w-full" focusable="false">
          <template v-if="b.key === 'heute'">
            <line v-for="{ a, b: z } in PAARE" :key="`${a.key}-${z.key}`" :x1="a.x" :y1="a.y" :x2="z.x" :y2="z.y" class="stroke-fill-mid" stroke-width="0.8" />
          </template>
          <g v-else class="stroke-ink" stroke-width="1.6">
            <line v-for="k in KNOTEN" :key="k.key" :x1="k.x" :y1="k.y" :x2="BOX.width / 2" :y2="BOX.height / 2" />
          </g>
          <circle v-for="k in KNOTEN" :key="k.key" :cx="k.x" :cy="k.y" r="4" class="fill-ink" />
        </svg>
        <span v-for="k in KNOTEN" :key="k.key" class="absolute max-w-20 hyphens-manual" :class="k.seite" :style="k.style">{{ k.name }}</span>
        <span v-if="b.key === 'ziel'" class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-md bg-ink px-2.5 py-1.5 text-center font-medium text-surface">{{ DE.mitte[0] }}<br>{{ DE.mitte[1] }}</span>
      </div>
      <p class="leading-relaxed text-ink">
        <span class="mb-2 block font-heading text-5xl leading-none">{{ b.zahl }}</span>
        {{ b.text }}
      </p>
    </div>
  </div>
</template>
