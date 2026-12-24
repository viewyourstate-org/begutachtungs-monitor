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
 * A select needs JavaScript; the ten addresses stand as links at the end
 * of the page (`VisionMitmachen`).
 *
 * WHO CAN FILL HOW MANY OF THE EMPTY BOXES stands under the choice
 * (24.12.2026). It is what the part is called after, and a reader in the
 * role of a Land's legal service had to open and sort fourteen boxes to
 * find out.
 *
 * BESIDE IT A BUTTON COPIES THE CHOSEN LIST'S ADDRESS (24.12.2026): the list
 * is meant to be passed on, and until then a line far below said that the
 * browser's address could be.
 *
 * WHAT A TABLE SHOWS STANDS UNDER ITS OWN HEADING, not in two paragraphs
 * over both (maintainer, 24.12.2026): the second had no word of its own, and
 * nothing said that a line opens and what is in it. When a box is ticked
 * stands under both, for who wants to know.
 *
 * The chosen name is in the select. A screen reader hears it once more when
 * it changes, for it also changes by a link in an opened line.
 *
 * Without a choice it is the Bund's, the first in the order of the page.
 */
import { VISION_SOURCE_PARAM, visionSourceId } from '#shared/utils/visionAddress'
import { VISION_STELLEN } from '~/utils/visionBestand'
import { VISION_GEMEINSAM, VISION_LISTE_DE as DE, visionGewaehlt, visionGezaehltBei, visionListe, visionListHref, visionWerKann, type VisionHaken } from '~/utils/visionHaekchen'

const route = useRoute()
const router = useRouter()
const { siteUrl } = useRuntimeConfig().public

const wahl = VISION_STELLEN.map((s) => ({ ...s, id: visionSourceId(s.key), gezaehlt: DE.gezaehlt(visionGezaehltBei(s.key)) }))
const stelle = computed(() => visionGewaehlt(route.query[VISION_SOURCE_PARAM]))
const gewaehlt = computed({ get: () => stelle.value.id, set: (id) => void router.replace({ query: { ...route.query, [VISION_SOURCE_PARAM]: id } }) })
const wahlId = useId()

const LEGENDE = Object.keys(DE.legende) as VisionHaken[]
</script>

<template>
  <div>
    <PageSubsection :heading="DE.einzeln" class="mt-8">
      <p class="-mt-2 mb-4 leading-relaxed text-ink-secondary">{{ DE.einzelnLead }}</p>
      <TableFrame class="@container">
        <ul role="list" class="flex flex-wrap gap-x-5 gap-y-1.5 border-b border-hairline px-5 py-3.5 text-sm text-ink-secondary">
          <li v-for="s in LEGENDE" :key="s" class="flex items-start gap-2"><VisionKaestchen :stand="s" class="mt-0.5" />{{ DE.legende[s] }}</li>
        </ul>
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-hairline px-5 py-3">
          <label :for="wahlId" class="sr-only">{{ DE.wahl }}</label>
          <TokenSelect :id="wahlId" v-model="gewaehlt" block class="w-full @[44rem]:max-w-80">
            <TokenOption v-for="s in wahl" :key="s.id" :value="s.id">{{ s.name }} ({{ s.gezaehlt }})</TokenOption>
          </TokenSelect>
          <p class="sr-only" aria-live="polite">{{ stelle.name }}: {{ DE.werKann(visionWerKann(stelle.key)) }}</p>
          <CopyButton :text="`${siteUrl}${visionListHref(stelle.key)}`" :what="DE.link.was" quiet class="-ml-2 @[44rem]:ml-0">{{ DE.link.kopieren }}</CopyButton>
          <p class="w-full text-sm leading-relaxed text-ink">{{ DE.werKann(visionWerKann(stelle.key)) }}</p>
        </div>
        <VisionListenzeilen :kopf="DE.kopf" :gruppen="visionListe(stelle.key)" :stelle="stelle.key" />
      </TableFrame>
    </PageSubsection>
    <PageSubsection :heading="DE.fuerAlle" class="mt-10">
      <p class="-mt-2 mb-4 leading-relaxed text-ink-secondary">{{ DE.fuerAlleLead }}</p>
      <TableFrame class="@container">
        <VisionListenzeilen :kopf="DE.kopfFuerAlle" :gruppen="VISION_GEMEINSAM" />
      </TableFrame>
    </PageSubsection>
    <SectionCredits :sources="[]" :marked="false" own="Zusammenfassung" :as-of="DE.asOf" />
    <p class="mt-2 text-sm leading-relaxed text-ink-secondary">{{ DE.regel }} <ExternalLink :href="DE.belege.href" class="link-inline">{{ DE.belege.label }}</ExternalLink></p>
  </div>
</template>
