<script setup lang="ts">
/**
 * „Wer was ändern kann" (`/vision/aenderungen`): the changes by
 * institution, each as something to do, with who does it already and the
 * standard it needs, and a bar over the stations of the law's way it takes
 * effect on: filled where the institution decides by itself, framed where
 * two arrange it, dashed where all agree. The bar is the picture; the
 * line's words say the same, so nothing is told by the bar alone.
 *
 * ONE LIST OF WHAT IS TO BE DONE (24.12.2026). A table of tasks for the
 * Bund and every Land stood over this figure for a day: twelve lines that
 * were all in these thirteen, counted differently. What it had and the
 * figure did not, a verb and who does it already, stands in the lines now.
 *
 * A STATION IS A COLUMN, AND A BAR FILLS ITS COLUMNS (maintainer,
 * 23.12.2026): one station is one column wide, two are two. Drawn from the
 * middle of one station to the middle of the next, a change at one station
 * was a dot and one at two a bar six times as long.
 *
 * A LINE OPENS ITS CHANGE RIGHT UNDER IT, as a cell of the two tables does
 * (`VisionMatrix`), from the address (`?aenderung=7`).
 */
import { VISION_CHANGE_PARAM } from '#shared/utils/visionAddress'
import { VISION_AENDERN_DE as DE, VISION_AENDERUNGEN, VISION_INSTITUTIONEN, VISION_WEG_STATIONEN, VISION_WER_MIT, visionAenderungId, visionStrecke, type VisionAenderung, type VisionWerMit } from '~/utils/visionAenderungen'
import { visionOpenAt, visionToggleTo } from '~/utils/visionMarks'
import { VISION_STANDARDS_DE as STANDARDS } from '~/utils/visionZiel'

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

/* The words beside the way from 44rem, as in the two tables, above it below that. The way keeps 17.5rem: five stations, each as wide as its longest syllables. */
const COLUMNS = 'grid @[44rem]:grid-cols-[minmax(0,25rem)_minmax(17.5rem,1fr)_7.5rem]'
const WAY = 'grid grid-cols-5 px-4.25 @[44rem]:px-0'
</script>

<template>
  <div>
    <TableFrame class="@container mt-6">
      <div class="border-b border-hairline px-5 py-4">
        <ul role="list" class="flex flex-wrap gap-x-6 gap-y-1.5 text-sm text-ink-secondary">
          <li v-for="w in WER" :key="w" class="flex items-start gap-2">
            <span class="mt-1 h-3 w-6 shrink-0 rounded-[3px]" :class="BAR[w]" aria-hidden="true" />
            <span><span class="font-semibold text-ink">{{ anzahl(w) }}</span> {{ DE.legende[w] }}</span>
          </li>
        </ul>
      </div>
      <!-- The way itself, a dot per station on one line, as the two ways on the first part draw it. -->
      <div class="sticky top-0 z-10 border-b border-hairline bg-surface pt-3 pb-2" :class="COLUMNS" aria-hidden="true">
        <span class="hidden self-end pb-0.5 pl-18 text-xs leading-tight font-semibold text-ink @[44rem]:block">{{ DE.spalte }}</span>
        <ol :class="WAY" class="text-center text-[0.6875rem] leading-tight font-semibold text-ink hyphens-manual @[44rem]:text-xs">
          <li v-for="(s, i) in stationen" :key="s.key">
            <VisionWegPunkt :weiter="i < stationen.length - 1" />
            <span class="block px-0.5">{{ 'kurz' in s ? s.kurz : s.name }}</span>
          </li>
        </ol>
        <span class="hidden self-end pb-0.5 pl-4 text-xs leading-tight font-semibold text-ink @[44rem]:block">{{ DE.standard }}</span>
      </div>
      <section v-for="(inst, ii) in VISION_INSTITUTIONEN" :key="inst.name" class="relative" :class="ii > 0 && 'border-t border-hairline'">
        <!-- A line down from each station, behind the bars; on a phone the words stand there. -->
        <div class="absolute inset-0 hidden @[44rem]:grid" :class="COLUMNS" aria-hidden="true">
          <div :class="WAY" class="col-start-2"><span v-for="s in stationen" :key="s.key" class="mx-auto w-px bg-hairline" /></div>
        </div>
        <!-- On the sheet's own ground, so the lines behind keep clear of the words. -->
        <div class="relative px-5 pt-5 pb-2">
          <h3 class="card-heading">{{ inst.name }}</h3>
          <p class="text-sm leading-relaxed text-ink-secondary"><span class="bg-surface">{{ inst.rolle }}</span></p>
        </div>
        <ul role="list" class="relative pb-3">
          <li v-for="a in inst.aenderungen" :id="visionAenderungId(a.nr)" :key="a.nr" :data-deep-link="isOpen(a.nr) || undefined" class="scroll-mt-16">
            <div class="relative hover:bg-hover" :class="COLUMNS">
              <div class="flex items-start gap-2 py-2 pr-4 pl-5 text-sm leading-snug text-ink">
                <UIcon name="i-lucide-chevron-down" class="mt-0.5 size-4 shrink-0 text-ink-muted transition-transform" :class="isOpen(a.nr) && 'rotate-180'" aria-hidden="true" />
                <span class="w-5 shrink-0 font-medium tabular-nums" aria-hidden="true">{{ a.nr }}</span>
                <div>
                  <p>
                    <NuxtLink
                      :to="toggleTo(a.nr)"
                      replace
                      :aria-expanded="isOpen(a.nr) ? 'true' : 'false'"
                      :aria-controls="detailId(a.nr)"
                      class="font-medium focus-ring-off after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent"
                      @click="stay"
                    >
                      <span class="sr-only">Nr. {{ a.nr }}: </span>{{ a.titel }}<span class="sr-only">, {{ stretchDe(a) }}, {{ DE.legende[VISION_WER_MIT[a.braucht]] }}</span>
                    </NuxtLink>
                  </p>
                  <p class="mt-0.5 text-xs leading-normal text-ink-secondary">{{ DE.felder.schon }}: {{ a.kurz }}</p>
                  <!-- On a phone the standard stands under it, before the bar; aloud it does everywhere. -->
                  <p class="mt-0.5 text-xs leading-normal text-ink-secondary @[44rem]:sr-only">{{ DE.standard }}: <VisionStandards :namen="a.standards" class="font-medium text-ink" /></p>
                </div>
              </div>
              <div :class="WAY" class="pb-3 @[44rem]:pt-2.5" aria-hidden="true">
                <span class="mx-0.75 h-4 rounded-[4px]" :class="BAR[VISION_WER_MIT[a.braucht]]" :style="spanOf(a)" />
              </div>
              <p class="hidden pt-2.5 pr-3 pb-2 pl-4 text-xs leading-snug font-medium text-ink @[44rem]:block" aria-hidden="true"><VisionStandards :namen="a.standards" /></p>
            </div>
            <div :id="detailId(a.nr)" :hidden="!isOpen(a.nr)" class="relative my-1 border-y border-hairline bg-page px-5 py-4">
              <VisionAenderungDetail v-if="isOpen(a.nr)" :aenderung="a" :des-landes="inst.desLandes" />
            </div>
          </li>
        </ul>
      </section>
    </TableFrame>
    <p class="mt-3 text-sm leading-relaxed text-ink-secondary"><VisionText :text="DE.neueRegel" /></p>
    <Disclosure class="mt-4">
      <template #summary>{{ STANDARDS.heading }}</template>
      <dl class="mt-3 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
        <div v-for="s in STANDARDS.liste" :key="s.name" class="grid gap-x-8 px-5 py-4 text-sm leading-relaxed sm:grid-cols-[9rem_minmax(0,1fr)]">
          <dt class="card-heading">{{ s.name }}</dt>
          <dd class="text-ink-secondary">{{ s.text }} <ExternalLink :href="s.link.href" class="link-inline">{{ s.link.label }}</ExternalLink></dd>
        </div>
      </dl>
    </Disclosure>
  </div>
</template>
