<script setup lang="ts">
/**
 * The overview on `/vision`: what the Bund and the nine Länder publish,
 * station by station (`VisionMatrix`, `visionBestand.ts`). No totals, no
 * order but the levels and the alphabet (`docs/decisions/framing.md`). What
 * each could do about it is the checklist's (`VisionListe`).
 */
import { VISION_SOURCE_PARAM, visionSourceId, type VisionStelle } from '#shared/utils/visionAddress'
import { VISION_BESTAND, VISION_STATIONEN, VISION_STELLEN, visionStand } from '~/utils/visionBestand'
import { visionOpenAt, type VisionMarkKind, type VisionSpalte, type VisionZeile } from '~/utils/visionMarks'
import { VISION_UEBERBLICK_DE as DE } from '~/utils/visionTexte'

const LEGENDE = (Object.keys(DE.legende) as (keyof typeof DE.legende)[]).map((mark): { mark: VisionMarkKind; label: string } => ({ mark, label: DE.legende[mark] }))

const spalten: VisionSpalte[] = [
  ...VISION_STATIONEN.map((key): VisionSpalte => ({ key, name: DE.stationen[key], ...(key === 'vorlage' ? { kurz: DE.kurz.vorlage } : {}) })),
  { key: 'gesetzblatt', name: DE.stationen.gesetzblatt, dazu: DE.dazu.gesetzblatt },
  { key: 'lizenz', name: DE.stationen.lizenz, dazu: DE.dazu.lizenz },
]
const zeilen: VisionZeile<VisionStelle>[] = VISION_STELLEN.map(({ key, name }) => {
  const { lizenz, gesetzblatt } = VISION_BESTAND[key]
  const blatt = gesetzblatt ? 'teils' as const : 'ja' as const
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
      { mark: blatt, worte: DE.stand[blatt] },
      { mark: lizenz.stand, worte: lizenz.label ?? DE.lizenz[lizenz.stand] },
    ],
  }
})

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
    <SectionCredits :sources="[]" :marked="false" own="Zusammenfassung" :as-of="DE.asOf" />
  </div>
</template>
