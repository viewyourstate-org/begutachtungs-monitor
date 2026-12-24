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
 * THE LEGEND HEADS THE SHEET, over the choice, as on the second part and
 * `/wege`: all five boxes for whichever list, so choosing moves nothing.
 * It holds for the second list too, which stands right under it.
 *
 * EVERYTHING IS IN THE ADDRESS: `?quelle=tirol` is the list one sends to
 * Tirol, `&dokument=vorlage` a line of it, opened. An open line stays open
 * when the publisher changes: that is how one compares.
 *
 * WITHOUT A CHOICE THE SHEET ASKS WHOSE LIST (24.12.2026), with ten links,
 * which work without JavaScript and are there for a program that reads the
 * page. It opened with the Bund's, the first in the order, and who had
 * followed a link about the Länder took the Bund's ticks for all ten.
 *
 * THEN THE CHOICE IS A SELECT AT EVERY WIDTH, the names alone (maintainer,
 * 24.12.2026). It was ten tabs at first, which wrapped into three rows on a
 * phone. For some hours each name had its count behind it: „Salzburg (24 von
 * 39)" ten times over was hard to read and invited to compare what nobody
 * should rank. How much is there stands at each line, and at each group what
 * one can do about it (`VisionListenzeilen`).
 *
 * BESIDE IT A BUTTON COPIES THE CHOSEN LIST'S ADDRESS (24.12.2026): the list
 * is meant to be passed on, and until then a line far below said that the
 * browser's address could be. The select takes the rest of the row
 * (maintainer, 24.12.2026): it heads the sheet, and short at its left it
 * looked like a filter of it.
 *
 * THE FIRST TABLE HAS NO WORDS OVER IT (maintainer, 24.12.2026): what its
 * boxes are, the columns' names and the legend say, and that a line opens,
 * its arrow. The second says why anything is done together at all. By which
 * rule a box is ticked stands in the memo the credit line leads to.
 *
 * The chosen name is in the select. A screen reader hears it once more when
 * it changes, for it also changes by a link in an opened line. After the
 * first choice the link that was pressed is gone, so the select takes the
 * focus.
 */
import { VISION_SOURCE_PARAM, visionSourceId } from '#shared/utils/visionAddress'
import { VISION_STELLEN } from '~/utils/visionBestand'
import { VISION_GEMEINSAM, VISION_LISTE_DE as DE, visionGewaehlt, visionListe, visionListHref, type VisionListenzeichen } from '~/utils/visionHaekchen'

const route = useRoute()
const router = useRouter()
const { siteUrl } = useRuntimeConfig().public

const wahl = VISION_STELLEN.map((s) => ({ ...s, id: visionSourceId(s.key) }))
const zurWahl = (id: string) => ({ query: { ...route.query, [VISION_SOURCE_PARAM]: id } })
const stelle = computed(() => visionGewaehlt(route.query[VISION_SOURCE_PARAM]))
const gewaehlt = computed({ get: () => stelle.value?.id ?? '', set: (id) => void router.replace(zurWahl(id)) })
const wahlId = useId()
watch(stelle, (jetzt, vorher) => {
  if (jetzt && !vorher) document.getElementById(wahlId)?.focus({ preventScroll: true })
}, { flush: 'post' })

const LEGENDE = Object.keys(DE.legende) as VisionListenzeichen[]
</script>

<template>
  <div>
    <PageSubsection :heading="DE.einzeln" class="mt-8">
      <!-- The publisher's anchor, as `/datenlage` had it: `/datenlage?quelle=tirol#tirol` lands on this sheet. -->
      <TableFrame :id="stelle?.id" class="@container scroll-mt-4">
        <ul role="list" class="flex flex-wrap gap-x-5 gap-y-1.5 border-b border-hairline px-5 py-3.5 text-sm text-ink-secondary">
          <li v-for="s in LEGENDE" :key="s" class="flex items-start gap-2"><VisionKaestchen :stand="s" class="mt-0.5" />{{ DE.legende[s] }}</li>
        </ul>
        <p class="sr-only" aria-live="polite">{{ stelle?.name }}</p>
        <template v-if="stelle">
          <div class="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-hairline px-5 py-3">
            <label :for="wahlId" class="sr-only">{{ DE.wahl }}</label>
            <TokenSelect :id="wahlId" v-model="gewaehlt" block class="w-full @[44rem]:flex-1">
              <TokenOption v-for="s in wahl" :key="s.id" :value="s.id">{{ s.name }}</TokenOption>
            </TokenSelect>
            <CopyButton :text="`${siteUrl}${visionListHref(stelle.key)}`" :what="DE.link.was" quiet class="-ml-2 @[44rem]:ml-0">{{ DE.link.kopieren }}</CopyButton>
          </div>
          <VisionListenzeilen :kopf="DE.kopf" :gruppen="visionListe(stelle.key)" :stelle="stelle.key" />
        </template>
        <div v-else class="px-5 py-5">
          <h4 class="card-heading">{{ DE.welche }}</h4>
          <ul role="list" class="mt-2 grid grid-cols-2 gap-x-6 @[36rem]:grid-cols-3 @[52rem]:grid-cols-5">
            <li v-for="s in wahl" :key="s.id"><NuxtLink :to="zurWahl(s.id)" class="link-inline inline-block py-1.5">{{ s.name }}</NuxtLink></li>
          </ul>
        </div>
      </TableFrame>
    </PageSubsection>
    <PageSubsection id="fuer-alle" :heading="DE.fuerAlle" class="mt-10">
      <p class="-mt-2 mb-4 leading-relaxed text-ink-secondary">{{ DE.fuerAlleLead }}</p>
      <TableFrame class="@container">
        <VisionListenzeilen :kopf="DE.kopfFuerAlle" :gruppen="VISION_GEMEINSAM" />
      </TableFrame>
    </PageSubsection>
    <SectionCredits :sources="[]" :marked="false" own="Zusammenfassung" :as-of="DE.asOf">
      <ExternalLink :href="DE.belege.href" class="link-muted">{{ DE.belege.label }}</ExternalLink>
    </SectionCredits>
  </div>
</template>
