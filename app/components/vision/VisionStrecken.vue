<script setup lang="ts">
/**
 * The overview of the changes on `/vision`: each a bar over the stretch of
 * the law's way it takes effect on, filled where the institution decides by
 * itself, framed where two arrange it, dashed where all ten agree. The bar
 * is the picture; the row's words name the change, its stretch and who has
 * to be in, so nothing is told by the bar alone.
 */
import { VISION_AENDERN_DE as DE, VISION_INSTITUTIONEN, VISION_WEG_STATIONEN, VISION_WER_MIT, visionAenderungId, visionStrecke, type VisionAenderung, type VisionWerMit } from '~/utils/visionAenderungen'

const BAR: Record<VisionWerMit, string> = {
  selbst: 'bg-ink',
  zwei: 'border-2 border-ink',
  alle: 'border-2 border-dashed border-ink',
}
const WER = Object.keys(BAR) as VisionWerMit[]

/* From the middle of the first station to the middle of the last; a change at one station is as wide as its mark. */
const n = VISION_WEG_STATIONEN.length
const place = (a: VisionAenderung) => {
  const { von, bis } = visionStrecke(a)
  return { left: `calc(${((von + 0.5) / n) * 100}% - 0.75rem)`, width: `calc(${((bis - von) / n) * 100}% + 1.5rem)` }
}
const stretchDe = (a: VisionAenderung) => {
  const { von, bis } = visionStrecke(a)
  return von === bis ? VISION_WEG_STATIONEN[von]!.name : `${VISION_WEG_STATIONEN[von]!.name} bis ${VISION_WEG_STATIONEN[bis]!.name}`
}
const COLUMNS = '@[40rem]:grid-cols-[16rem_minmax(0,1fr)]'
</script>

<template>
  <div class="@container">
    <ul role="list" class="mt-3 flex flex-col gap-1.5 text-sm text-ink-secondary">
      <li v-for="w in WER" :key="w" class="flex gap-2">
        <span class="mt-1.5 h-2.5 w-6 shrink-0 rounded-full" :class="BAR[w]" aria-hidden="true" />{{ DE.legende[w] }}
      </li>
    </ul>
    <div class="mt-4 rounded-xl border border-hairline bg-surface px-4 pt-3 pb-4">
      <div class="grid gap-x-4" :class="COLUMNS" aria-hidden="true">
        <span class="hidden @[40rem]:block" />
        <ol class="grid text-center text-[0.6875rem] leading-tight font-medium text-ink hyphens-manual @[40rem]:text-xs" :style="{ gridTemplateColumns: `repeat(${n},minmax(0,1fr))` }">
          <li v-for="s in VISION_WEG_STATIONEN" :key="s.key" class="px-0.5">{{ 'kurz' in s ? s.kurz : s.name }}</li>
        </ol>
      </div>
      <section v-for="i in VISION_INSTITUTIONEN" :key="i.name" class="mt-3 border-t border-hairline pt-3">
        <h4 class="text-sm font-semibold text-ink">{{ i.name }}</h4>
        <ul role="list" class="mt-1">
          <li v-for="a in i.aenderungen" :key="a.nr" class="grid items-center gap-x-4 py-1" :class="COLUMNS">
            <p class="text-sm">
              <a :href="`#${visionAenderungId(a.nr)}`" class="inline-flex min-h-target items-center link-quiet"><span><span class="tabular-nums">{{ a.nr }}</span>&nbsp;{{ a.titel }}</span></a>
              <span class="sr-only">, {{ stretchDe(a) }}, {{ DE.legende[VISION_WER_MIT[a.braucht]] }}</span>
            </p>
            <div class="relative h-2.5" aria-hidden="true">
              <span class="absolute inset-x-[10%] top-1/2 h-px bg-hairline-on-frame" />
              <span class="absolute inset-y-0 rounded-full bg-surface" :style="place(a)" />
              <span class="absolute inset-y-0 rounded-full" :class="BAR[VISION_WER_MIT[a.braucht]]" :style="place(a)" />
            </div>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
