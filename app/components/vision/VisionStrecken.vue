<script setup lang="ts">
/**
 * „Wer was ändern kann" on `/vision`: the changes by institution, each a
 * bar over the stations of the law's way it takes effect on, filled where
 * the institution decides by itself, framed where two arrange it, dashed
 * where all ten agree. The bar is the picture; the line's words name the
 * change, its stretch and who has to be in, so nothing is told by the bar
 * alone.
 *
 * A STATION IS A COLUMN, AND A BAR FILLS ITS COLUMNS (maintainer,
 * 23.12.2026): one station is one column wide, two are two. Drawn from the
 * middle of one station to the middle of the next, a change at one station
 * was a dot and one at two a bar six times as long.
 *
 * A LINE OPENS ITS CHANGE RIGHT UNDER IT, as a cell of the two tables does
 * (`VisionMatrix`), from the address (`?aenderung=7`). Until then the
 * figure led to a list of thirteen cards below that named every change a
 * second time, 5,950 px of it on a phone.
 */
import { VISION_CHANGE_PARAM } from '#shared/utils/visionAddress'
import { VISION_AENDERN_DE as DE, VISION_AENDERUNGEN, VISION_INSTITUTIONEN, VISION_WEG_STATIONEN, VISION_WER_MIT, visionAenderungId, visionLaneId, visionStrecke, type VisionAenderung, type VisionWerMit } from '~/utils/visionAenderungen'
import { visionOpenAt, visionToggleTo } from '~/utils/visionMarks'

const BAR: Record<VisionWerMit, string> = {
  selbst: 'bg-ink forced-colors:bg-[CanvasText]',
  zwei: 'border-2 border-ink bg-surface',
  alle: 'border-2 border-dashed border-ink bg-surface',
}
const WER = Object.keys(BAR) as VisionWerMit[]
/* How many of the thirteen each kind is: the figure's answer before a bar is read. */
const anzahl = (w: VisionWerMit) => VISION_AENDERUNGEN.filter((a) => VISION_WER_MIT[a.braucht] === w).length

const stationen = VISION_WEG_STATIONEN
const spanOf = (a: VisionAenderung) => {
  const { von, bis } = visionStrecke(a)
  return { gridColumn: `${von + 1} / ${bis + 2}` }
}
const stretchDe = (a: VisionAenderung) => {
  const { von, bis } = visionStrecke(a)
  return von === bis ? stationen[von]!.name : `${stationen[von]!.name} bis ${stationen[bis]!.name}`
}

const route = useRoute()
const NUMMERN = VISION_AENDERUNGEN.map((a) => String(a.nr))
const offen = computed(() => visionOpenAt(route.query[VISION_CHANGE_PARAM], NUMMERN, []))
const isOpen = (nr: number) => offen.value?.zeile === String(nr)
const toggleTo = (nr: number) => visionToggleTo(route.query, VISION_CHANGE_PARAM, { zeile: String(nr), spalte: null }, offen.value)
const detailId = (nr: number) => `${visionAenderungId(nr)}-details`
const stay = useStayPut(() => offen.value)

/* The names beside the way from 40rem, above it on a phone. */
const COLUMNS = 'grid @[40rem]:grid-cols-[18.5rem_minmax(0,1fr)_7rem]'
const WAY = 'grid grid-cols-5 px-4.25 @[40rem]:px-0'
</script>

<template>
  <TableFrame class="@container mt-6">
    <div class="border-b border-hairline px-5 pt-4 pb-3">
      <h3 class="card-heading">{{ DE.ueberblick }}</h3>
      <p class="mt-1 text-sm leading-relaxed text-ink-secondary">{{ DE.ueberblickText }}</p>
      <ul role="list" class="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-secondary">
        <li v-for="w in WER" :key="w" class="flex items-start gap-2">
          <span class="mt-1 h-3 w-6 shrink-0 rounded-[3px]" :class="BAR[w]" aria-hidden="true" />
          <span><span class="font-semibold text-ink">{{ anzahl(w) }}</span> {{ DE.legende[w] }}</span>
        </li>
      </ul>
    </div>
    <!-- The way itself, a dot per station on one line, as the two ways above draw it. -->
    <div class="sticky top-0 z-10 border-b border-hairline bg-surface pt-3 pb-2" :class="COLUMNS" aria-hidden="true">
      <span class="hidden @[40rem]:block" />
      <ol :class="WAY" class="text-center text-[0.6875rem] leading-tight font-semibold text-ink hyphens-manual @[40rem]:text-xs">
        <li v-for="(s, i) in stationen" :key="s.key">
          <VisionWegPunkt :weiter="i < stationen.length - 1" />
          <span class="block px-0.5">{{ 'kurz' in s ? s.kurz : s.name }}</span>
        </li>
      </ol>
      <span class="hidden self-end pb-0.5 pl-4 text-xs leading-tight font-semibold text-ink @[40rem]:block">{{ DE.standard }}</span>
    </div>
    <section v-for="(inst, ii) in VISION_INSTITUTIONEN" :id="visionLaneId(ii)" :key="inst.name" class="relative scroll-mt-16" :class="ii > 0 && 'border-t border-hairline'">
      <!-- A line down from each station, behind the bars; on a phone the names stand there. -->
      <div class="absolute inset-0 hidden @[40rem]:grid" :class="COLUMNS" aria-hidden="true">
        <div :class="WAY" class="col-start-2"><span v-for="s in stationen" :key="s.key" class="mx-auto w-px bg-hairline" /></div>
      </div>
      <!-- On the sheet's own ground, so the lines behind keep clear of the words. -->
      <div class="relative px-5 pt-4 pb-1.5">
        <h4 class="card-heading">{{ inst.name }}</h4>
        <p v-if="inst.wer" class="text-sm leading-relaxed text-ink-secondary"><span class="bg-surface">{{ inst.wer }}</span></p>
      </div>
      <ul role="list" class="relative pb-2">
        <li v-for="a in inst.aenderungen" :id="visionAenderungId(a.nr)" :key="a.nr" :data-deep-link="isOpen(a.nr) || undefined" class="scroll-mt-16">
          <div class="relative hover:bg-hover" :class="COLUMNS">
            <p class="text-sm">
              <NuxtLink
                :to="toggleTo(a.nr)"
                replace
                :aria-expanded="isOpen(a.nr) ? 'true' : 'false'"
                :aria-controls="detailId(a.nr)"
                class="flex min-h-target items-center gap-2 py-1 pr-3 pl-5 leading-snug font-medium text-ink focus-ring-off after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent"
                @click="stay"
              >
                <UIcon name="i-lucide-chevron-down" class="size-4 shrink-0 text-ink-muted transition-transform" :class="isOpen(a.nr) && 'rotate-180'" aria-hidden="true" />
                <span class="flex">
                  <span class="w-6 shrink-0 tabular-nums">{{ a.nr }}</span><span>{{ a.titel }}</span><span class="sr-only">, {{ stretchDe(a) }}, {{ DE.legende[VISION_WER_MIT[a.braucht]] }}</span>
                </span>
              </NuxtLink>
            </p>
            <!-- On a phone the standard stands under the name, before the bar; aloud it does everywhere. -->
            <p class="-mt-2 pr-3 pb-2 pl-17 text-xs leading-snug text-ink-secondary @[40rem]:order-last @[40rem]:mt-0 @[40rem]:self-center @[40rem]:py-1 @[40rem]:pl-4"><span class="sr-only">{{ DE.standard }}: </span>{{ a.standards.join(', ') }}</p>
            <div :class="WAY" class="items-center @max-[40rem]:pb-3" aria-hidden="true">
              <span class="mx-0.75 h-4 rounded-[4px]" :class="BAR[VISION_WER_MIT[a.braucht]]" :style="spanOf(a)" />
            </div>
          </div>
          <div :id="detailId(a.nr)" :hidden="!isOpen(a.nr)" class="relative my-1 border-y border-hairline bg-page px-5 py-4">
            <VisionAenderungDetail v-if="isOpen(a.nr)" :aenderung="a" />
          </div>
        </li>
      </ul>
    </section>
  </TableFrame>
</template>
