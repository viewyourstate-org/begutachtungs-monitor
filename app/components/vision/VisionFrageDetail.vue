<script setup lang="ts">
/**
 * What an opened cell of the example's table on `/vision` says: one question
 * at one station of a law, today, in the goal, and which changes close the
 * gap, by institution, each a link to the change on the third part. Without a station
 * (`spalte` null) the whole question, the same at every station, one under
 * the other. A gap that is not Austria's to close (the Commission's portal)
 * says so by naming no one.
 */
import { VISION_BEISPIEL, VISION_BEISPIEL_STATIONEN } from '~/utils/visionBeispiel'
import { VISION_FRAGEN, type VisionFrage } from '~/utils/visionBestand'
import { visionAenderungTo, visionWer } from '~/utils/visionAenderungen'
import { VISION_FORM_DE as DE } from '~/utils/visionTexte'

const props = defineProps<{ frage: VisionFrage; spalte: string | null }>()

const stationen = computed(() => VISION_BEISPIEL_STATIONEN
  .filter((s) => !props.spalte || s.key === props.spalte)
  .map((s) => {
    const feld = VISION_BEISPIEL[props.frage][s.key]
    return { ...s, ...feld, wer: feld.stand && feld.stand !== 'ja' ? visionWer(`${props.frage}:${s.key}`) : [] }
  }))
const ZEILE = 'grid gap-x-6 @[44rem]:grid-cols-[9.5rem_minmax(0,1fr)]'
</script>

<template>
  <div class="space-y-6">
    <section v-for="s in stationen" :key="s.key">
      <h4 class="font-sans text-sm font-semibold text-ink">{{ s.name }}<template v-if="spalte"> ·&nbsp;{{ VISION_FRAGEN[frage] }}</template></h4>
      <dl class="mt-3 space-y-2">
        <div :class="ZEILE">
          <dt class="font-medium text-ink">{{ DE.heute }}</dt>
          <dd v-if="s.stand" class="flex items-start gap-2.5">
            <VisionMark :mark="s.stand" class="mt-[0.3125rem]" />
            <span><span class="font-medium text-ink">{{ s.form ?? DE.form[s.stand] }}:</span> {{ s.heute }}</span>
          </dd>
          <dd v-else>{{ DE.betrifftNicht }}</dd>
        </div>
        <div :class="ZEILE">
          <dt class="font-medium text-ink">{{ DE.ziel }}</dt>
          <dd class="flex items-start gap-2.5">
            <VisionMark :mark="s.stand ? 'ja' : 'entfaellt'" class="mt-[0.3125rem]" />
            <span><span v-if="s.stand" class="font-medium text-ink">{{ DE.form.ja }}: </span>{{ s.ziel }}</span>
          </dd>
        </div>
        <div v-if="s.wer.length" :class="ZEILE">
          <dt class="font-medium text-ink">{{ DE.wer }}</dt>
          <dd>
            <p v-for="w in s.wer" :key="w.institution">
              {{ w.institution }}:<template v-for="(a, ai) in w.aenderungen" :key="a.nr">{{ ai ? ', ' : ' ' }}<NuxtLink :to="visionAenderungTo(a.nr)" class="link-inline">{{ a.titel }}</NuxtLink></template>
            </p>
          </dd>
        </div>
      </dl>
    </section>
  </div>
</template>
