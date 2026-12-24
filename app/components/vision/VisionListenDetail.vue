<script setup lang="ts">
/**
 * What an opened line of the checklist says (`VisionListe`): every box
 * again with what is there today, and under an open one who has done it
 * already, each a link to the same line in their list; then what it takes
 * and what it looks like once done, unless nothing is open.
 */
import { VISION_DOC_PARAM, VISION_SOURCE_PARAM, visionSourceId, type VisionStelle } from '#shared/utils/visionAddress'
import { VISION_LISTE_DE as DE, visionSchonBei, type VisionListenzeile } from '~/utils/visionHaekchen'

const props = defineProps<{ zeile: VisionListenzeile; stelle: VisionStelle }>()

const punkte = computed(() => [
  ...(props.zeile.struktur ? [{ key: 'struktur', ...props.zeile.struktur }] : []),
  ...props.zeile.angaben,
].map((p) => ({ ...p, schon: p.stand === 'ja' ? [] : visionSchonBei(props.zeile.key, p.key, props.stelle) })))
const fertig = computed(() => punkte.value.every((p) => p.stand === 'ja'))
const ZEILE = 'grid gap-x-6 gap-y-0.5 @[40rem]:grid-cols-[14rem_minmax(0,1fr)]'
</script>

<template>
  <div class="space-y-4 text-sm leading-relaxed text-ink-secondary">
    <dl class="space-y-2">
      <div v-for="p in punkte" :key="p.key" :class="ZEILE">
        <dt class="font-medium text-ink"><VisionPunkt :stand="p.stand" :name="p.name" /></dt>
        <dd class="pl-6 @[40rem]:pl-0">
          {{ p.worte }}
          <template v-if="p.schon.length">{{ DE.schonBei }}<template v-for="(s, i) in p.schon" :key="s.key">{{ i ? ', ' : ' ' }}<NuxtLink :to="{ query: { [VISION_SOURCE_PARAM]: visionSourceId(s.key), [VISION_DOC_PARAM]: zeile.key } }" replace class="link-inline">{{ s.name }}</NuxtLink></template>.</template>
        </dd>
      </div>
    </dl>
    <dl v-if="!fertig" class="space-y-2 border-t border-hairline pt-4">
      <div v-for="z in [{ was: DE.braucht, text: zeile.braucht }, { was: DE.wie, text: zeile.wie }]" :key="z.was" :class="ZEILE">
        <dt class="font-medium text-ink">{{ z.was }}</dt>
        <dd>{{ z.text }}</dd>
      </div>
    </dl>
  </div>
</template>
