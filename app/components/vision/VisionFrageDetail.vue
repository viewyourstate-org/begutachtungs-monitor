<script setup lang="ts">
/**
 * An opened row of the example's table on `/vision`: one question at each
 * station of the law, today and in the goal, and which changes close the
 * gap, by institution, each a link to the change below. A gap that is not
 * Austria's to close (the Commission's portal) says so by naming no one.
 */
import { VISION_BEISPIEL, VISION_BEISPIEL_STATIONEN } from '~/utils/visionBeispiel'
import type { VisionFrage } from '~/utils/visionBestand'
import { visionAenderungId, visionWer } from '~/utils/visionAenderungen'
import { VISION_FORM_DE as DE } from '~/utils/visionTexte'

const props = defineProps<{ frage: VisionFrage }>()

const zeilen = computed(() => VISION_BEISPIEL_STATIONEN.map((s) => {
  const feld = VISION_BEISPIEL[props.frage][s.key]
  return { ...s, ...feld, wer: feld.stand && feld.stand !== 'ja' ? visionWer(`${props.frage}:${s.key}`) : [] }
}))
</script>

<template>
  <!-- Heute and Ziel side by side from 44rem; the station's name on a line
       of its own below that. -->
  <div class="grid gap-x-6 @[44rem]:grid-cols-[8.5rem_minmax(0,1fr)_minmax(0,1fr)]">
    <div class="hidden border-b border-hairline pb-1.5 text-xs font-medium text-ink-secondary @[44rem]:contents" aria-hidden="true">
      <span class="border-b border-hairline pb-1.5">{{ DE.station }}</span>
      <span class="border-b border-hairline pb-1.5">{{ DE.heute }}</span>
      <span class="border-b border-hairline pb-1.5">{{ DE.ziel }}</span>
    </div>
    <template v-for="(z, i) in zeilen" :key="z.key">
      <h3 class="pt-3 font-sans text-sm font-semibold text-ink @[44rem]:pb-3" :class="i > 0 && 'border-t border-hairline'">
        {{ z.name }}
      </h3>
      <div class="flex gap-2 pt-1 @[44rem]:py-3" :class="i > 0 && '@[44rem]:border-t @[44rem]:border-hairline'">
        <template v-if="z.stand">
          <VisionMark :mark="z.stand" class="mt-1.5" />
          <p class="min-w-0">
            <span class="@[44rem]:sr-only">{{ DE.heute }}: </span><span class="font-medium text-ink">{{ z.form ?? DE.form[z.stand] }}:</span> {{ z.heute }}
          </p>
        </template>
        <p v-else>{{ DE.betrifftNicht }}</p>
      </div>
      <div class="flex gap-2 pt-1 pb-3 @[44rem]:py-3" :class="i > 0 && '@[44rem]:border-t @[44rem]:border-hairline'">
        <VisionMark :mark="z.stand ? 'ja' : 'entfaellt'" class="mt-1.5" />
        <div class="min-w-0">
          <p><span class="@[44rem]:sr-only">{{ DE.ziel }}: </span>{{ z.ziel }}</p>
          <ul v-if="z.wer.length" role="list" class="mt-1">
            <li v-for="w in z.wer" :key="w.institution">
              <span class="font-medium text-ink">{{ w.institution }}:</span>
              <template v-for="(a, ai) in w.aenderungen" :key="a.nr">{{ ai ? ', ' : ' ' }}<a :href="`#${visionAenderungId(a.nr)}`" class="link-inline">{{ a.titel }}</a></template>
            </li>
          </ul>
        </div>
      </div>
    </template>
  </div>
</template>
