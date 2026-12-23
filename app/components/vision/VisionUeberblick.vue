<script setup lang="ts">
/**
 * The overview on `/vision`: what the Bund and the nine Länder publish,
 * station by station (`VisionMatrix`, `visionBestand.ts`), and under it what
 * is missing most often, counted per gap and never per Land, with everyone
 * who has closed it: each name opens the cell above that says how. No
 * totals, no order but the levels and the alphabet
 * (`docs/decisions/framing.md`).
 */
import { VISION_SOURCE_PARAM, visionSourceId, type VisionStelle } from '#shared/utils/visionAddress'
import { listDe } from '#shared/utils/draftList/listDe'
import { VISION_BESTAND, VISION_HAEUFIG, VISION_STATIONEN, VISION_STELLEN, visionStand } from '~/utils/visionBestand'
import { visionOpenAt, visionOpenTo, type VisionMarkKind, type VisionSpalte, type VisionZeile } from '~/utils/visionMarks'
import { VISION_UEBERBLICK_DE as DE } from '~/utils/visionTexte'

const LEGENDE = (Object.keys(DE.legende) as (keyof typeof DE.legende)[]).map((mark): { mark: VisionMarkKind; label: string } => ({ mark, label: DE.legende[mark] }))

const spalten: VisionSpalte[] = [
  ...VISION_STATIONEN.map((key): VisionSpalte => ({ key, name: DE.stationen[key], ...(key === 'vorlage' ? { kurz: DE.kurz.vorlage } : {}) })),
  { key: 'gesetzblatt', name: DE.stationen.gesetzblatt, dazu: DE.dazu.gesetzblatt },
  { key: 'lizenz', name: DE.stationen.lizenz, dazu: DE.dazu.lizenz },
]
const zeilen: VisionZeile<VisionStelle>[] = VISION_STELLEN.map(({ key, name }) => {
  const { lizenz } = VISION_BESTAND[key]
  return {
    id: visionSourceId(key),
    adresse: visionSourceId(key),
    key,
    name,
    zellen: [
      ...VISION_STATIONEN.map((station) => {
        const stand = visionStand(key, station)
        return { mark: stand, worte: DE.stand[stand] }
      }),
      { mark: 'ja' as const, worte: DE.stand.ja },
      { mark: lizenz.stand, worte: lizenz.label ?? DE.lizenz[lizenz.stand] },
    ],
  }
})

/* A gap's cells: who has it, who has closed it, and struck through who nobody could look at. */
type Cell = boolean | 'closed'
const cells = (h: (typeof VISION_HAEUFIG)[number]): Cell[] => [
  ...Array.from({ length: h.stellen }, () => true),
  ...[...h.geloest, ...h.duenn].map(() => false),
  ...h.gesperrt.map((): Cell => 'closed'),
]
/* Under a gap everyone who has closed it, each with what parts the name from the one before. */
const namen = (h: (typeof VISION_HAEUFIG)[number]) => [
  ...h.geloest.map((s, i) => ({ ...s, davor: i ? ', ' : ' ' })),
  ...h.duenn.map((s, i) => ({ ...s, davor: i === 0 ? `, ${DE.duenn} ` : i === h.duenn.length - 1 ? ' und ' : ', ' })),
]
const namenDe = (stellen: readonly { name: string }[]) => listDe(stellen.map((s) => s.name))
/* The struck cell is the table's own sign. Who it is stands once over the lines, for a screen reader in each. */
const gesperrt = VISION_STELLEN.filter(({ key }) => VISION_HAEUFIG.some((h) => h.gesperrt.some((s) => s.key === key)))
const LEGENDE_HAEUFIG = [{ mark: 'gesperrt' as const, label: `${namenDe(gesperrt)}: ${DE.antwort.gesperrt}` }]

const route = useRoute()
const offen = computed(() => visionOpenAt(route.query[VISION_SOURCE_PARAM], zeilen.map((z) => z.adresse), spalten.map((s) => s.key)))
</script>

<template>
  <div>
    <TableFrame class="mt-6">
      <div class="border-b border-hairline px-5 pt-4 pb-3">
        <h3 class="card-heading">{{ DE.tabelle }}</h3>
        <p class="mt-1 text-sm leading-relaxed text-ink-secondary">{{ DE.erklaerung }}</p>
        <VisionLegende :eintraege="LEGENDE" class="mt-3" />
      </div>
      <VisionMatrix :caption="DE.caption" :namen="DE.spalte" :spalten="spalten" :zeilen="zeilen" :param="VISION_SOURCE_PARAM" :offen="offen" letzte-abgesetzt>
        <template #panel="{ zeile, spalte }">
          <VisionStelleDetail :stelle="zeile.key" :spalte="spalte" />
        </template>
      </VisionMatrix>
    </TableFrame>
    <p class="mt-3 text-sm text-ink-secondary">{{ DE.fuss }}</p>
    <SectionCredits :sources="[]" :marked="false" own="Zusammenfassung" :as-of="DE.asOf" />

    <h3 class="mt-10 text-lg font-semibold text-ink">{{ DE.haeufig }}</h3>
    <p class="mt-1 text-sm text-ink-secondary">{{ DE.haeufigText }}</p>
    <VisionLegende v-if="gesperrt.length" :eintraege="LEGENDE_HAEUFIG" class="mt-2" />
    <ul role="list" class="mt-3 divide-y divide-hairline">
      <li v-for="h in VISION_HAEUFIG" :key="h.text" class="grid items-center gap-x-8 gap-y-2 py-3.5 sm:grid-cols-[minmax(0,1fr)_19rem]">
        <div>
          <p class="text-ink">{{ h.text }}</p>
          <p class="mt-1 text-sm leading-relaxed text-ink-secondary">
            {{ DE.geloest }}<template v-for="n in namen(h)" :key="n.key">{{ n.davor }}<NuxtLink :to="visionOpenTo(route.query, VISION_SOURCE_PARAM, { zeile: visionSourceId(n.key), spalte: h.station })" class="link-inline">{{ n.name }}<span class="sr-only">, {{ DE.stationen[h.station] }}</span></NuxtLink></template><span v-if="h.gesperrt.length" class="sr-only">. {{ DE.antwort.gesperrt }}: {{ namenDe(h.gesperrt) }}</span>
          </p>
        </div>
        <div class="flex items-center gap-4">
          <UnitMeter :cells="cells(h)" class="grow" />
          <span class="w-18 shrink-0 text-ink tabular-nums"><span class="font-semibold">{{ h.stellen }}</span> von {{ VISION_STELLEN.length }}</span>
        </div>
      </li>
    </ul>
  </div>
</template>
