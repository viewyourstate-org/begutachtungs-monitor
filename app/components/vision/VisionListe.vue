<script setup lang="ts">
/**
 * The checklist on `/vision/aenderungen` (24.12.2026), in two lists with a
 * heading each: one of the ten who make laws at a time, chosen over the
 * sheet, and under it what is done once for all ten. A line per document,
 * under who is responsible (`VisionListenzeilen`). The data and the rule
 * for a tick: `visionHaekchen.ts`.
 *
 * TWO LISTS, NOT ONE (maintainer, 24.12.2026): the shared part stood at the
 * end of every publisher's list, under a band that had to say it is the
 * same in each. Now the choice moves only what it chooses.
 *
 * THE LEGEND HEADS THE SHEET, over the choice, as on the overview and
 * `/wege`: all three boxes for whichever list, so choosing moves nothing.
 * It holds for the second list too, which stands right under it.
 *
 * EVERYTHING IS IN THE ADDRESS: `?quelle=tirol` is the list one sends to
 * Tirol, `&dokument=vorlage` a line of it, opened. An open line stays open
 * when the publisher changes: that is how one compares.
 *
 * THE CHOICE IS A SELECT AT EVERY WIDTH, with how many boxes are ticked at
 * each name (maintainer, 24.12.2026). At first it was ten tabs, which
 * wrapped into three rows on a phone and had no room for a figure. The
 * order stays the page's, never the figure's (`docs/decisions/vision.md`).
 * A select needs JavaScript, so the ten addresses stay in the page as
 * links, hidden, for a program that reads it.
 *
 * The chosen name is in the select. A screen reader hears it once more when
 * it changes, for it also changes by a link in an opened line.
 *
 * Without a choice it is the Bund's, the first in the order of the page.
 */
import { VISION_SOURCE_PARAM, visionSourceId } from '#shared/utils/visionAddress'
import { VISION_STELLEN } from '~/utils/visionBestand'
import { VISION_GEMEINSAM, VISION_LISTE_DE as DE, visionGezaehltBei, visionListe, type VisionHaken } from '~/utils/visionHaekchen'
import { visionOpenAt } from '~/utils/visionMarks'

const route = useRoute()
const router = useRouter()

const wahl = VISION_STELLEN.map((s) => ({ ...s, id: visionSourceId(s.key), gezaehlt: DE.gezaehlt(visionGezaehltBei(s.key)) }))
const wahlTo = (id: string) => ({ query: { ...route.query, [VISION_SOURCE_PARAM]: id } })
const stelle = computed(() => {
  const id = visionOpenAt(route.query[VISION_SOURCE_PARAM], wahl.map((s) => s.id), [])?.zeile
  return wahl.find((s) => s.id === id) ?? wahl[0]!
})
const gewaehlt = computed({ get: () => stelle.value.id, set: (id) => void router.replace(wahlTo(id)) })
const wahlId = useId()

const LEGENDE = Object.keys(DE.legende) as VisionHaken[]
</script>

<template>
  <div>
    <PageSubsection :heading="DE.einzeln" class="mt-8">
      <TableFrame class="@container">
        <ul role="list" class="flex flex-wrap gap-x-5 gap-y-1.5 border-b border-hairline px-5 py-3.5 text-sm text-ink-secondary">
          <li v-for="s in LEGENDE" :key="s" class="flex items-start gap-2"><VisionKaestchen :stand="s" class="mt-0.5" />{{ DE.legende[s] }}</li>
        </ul>
        <div class="border-b border-hairline px-5 py-3">
          <label :for="wahlId" class="sr-only">{{ DE.wahl }}</label>
          <TokenSelect :id="wahlId" v-model="gewaehlt" block class="@[44rem]:max-w-80">
            <TokenOption v-for="s in wahl" :key="s.id" :value="s.id">{{ s.name }} ({{ s.gezaehlt }})</TokenOption>
          </TokenSelect>
          <p class="sr-only" aria-live="polite">{{ stelle.name }}</p>
          <ul hidden>
            <li v-for="s in wahl" :key="s.key"><NuxtLink :to="wahlTo(s.id)">{{ s.name }}</NuxtLink></li>
          </ul>
        </div>
        <VisionListenzeilen :kopf="DE.kopf" :gruppen="visionListe(stelle.key)" :stelle="stelle.key" />
      </TableFrame>
    </PageSubsection>
    <PageSubsection :heading="DE.fuerAlle" class="mt-8">
      <TableFrame class="@container">
        <VisionListenzeilen :kopf="DE.kopfFuerAlle" :gruppen="VISION_GEMEINSAM" />
      </TableFrame>
    </PageSubsection>
    <SectionCredits :sources="[]" :marked="false" own="Zusammenfassung" :as-of="DE.asOf" />
    <p class="mt-2 text-sm leading-relaxed text-ink-secondary">{{ DE.stand2026 }} <ExternalLink :href="DE.belege.href" class="link-inline">{{ DE.belege.label }}</ExternalLink></p>
    <VisionAssistent :stelle="stelle" class="mt-4" />
  </div>
</template>
