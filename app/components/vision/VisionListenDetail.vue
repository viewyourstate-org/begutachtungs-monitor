<script setup lang="ts">
/**
 * What an opened line of the checklist says (`VisionListe`): every box
 * again with what is there today, and under an open one what it takes and
 * who has done it already, each a link to the same line in their list. Then
 * once what the whole line takes, where that is not said per box, and what
 * it looks like once done, unless nothing is open.
 */
import { VISION_DOC_PARAM, VISION_SOURCE_PARAM, visionSourceId, type VisionStelle } from '#shared/utils/visionAddress'
import { VISION_LISTE_DE as DE, visionSchonBei, type VisionListenzeile } from '~/utils/visionHaekchen'

/** `stelle`: whose list it is; none for a line that is done once for all ten, where nobody has it before the others. */
const props = defineProps<{ zeile: VisionListenzeile; stelle?: VisionStelle }>()

const punkte = computed(() => [
  ...(props.zeile.struktur ? [{ key: 'struktur', regel: undefined, ...props.zeile.struktur }] : []),
  ...props.zeile.angaben,
].map((p) => ({ ...p, schon: p.stand === 'fehlt' && props.stelle ? visionSchonBei(props.zeile.key, p.key, props.stelle) : null })))

const schluss = computed(() => {
  const stand = new Set(punkte.value.map((p) => p.stand))
  return [
    ...(stand.has('gesperrt') ? [{ was: DE.gesperrt.name, text: `${DE.braucht} ${DE.gesperrt.text}` }] : []),
    ...(props.zeile.braucht ? [{ was: DE.braucht, text: props.zeile.braucht }] : []),
    ...(stand.has('fehlt') || stand.has('gesperrt') ? [{ was: DE.wie, text: props.zeile.wie }] : []),
  ]
})
const ZEILE = 'grid gap-x-6 gap-y-0.5 @[40rem]:grid-cols-[14rem_minmax(0,1fr)]'
</script>

<template>
  <div class="space-y-4 text-sm leading-relaxed text-ink-secondary">
    <dl class="space-y-2.5">
      <div v-for="p in punkte" :key="p.key" :class="ZEILE">
        <dt class="font-medium text-ink"><VisionPunkt :stand="p.stand" :name="p.name" /></dt>
        <dd class="pl-6 @[40rem]:pl-0">
          <p>{{ p.worte }}</p>
          <p v-if="p.braucht"><span class="font-medium text-ink">{{ DE.braucht }}</span> {{ p.braucht }}</p>
          <p v-if="p.regel">{{ p.regel }}</p>
          <p v-if="p.schon">
            <template v-if="p.schon.length">{{ DE.schonBei }}<template v-for="(s, i) in p.schon" :key="s.key">{{ i ? ', ' : ' ' }}<NuxtLink :to="{ query: { [VISION_SOURCE_PARAM]: visionSourceId(s.key), [VISION_DOC_PARAM]: zeile.key } }" replace class="link-inline">{{ s.name }}</NuxtLink></template></template>
            <template v-else>{{ p.regel ? DE.nochNiemandGanz : DE.nochNiemand }}</template>
          </p>
        </dd>
      </div>
    </dl>
    <dl v-if="schluss.length" class="space-y-2 border-t border-hairline pt-4">
      <div v-for="z in schluss" :key="z.was" :class="ZEILE">
        <dt class="font-medium text-ink">{{ z.was }}</dt>
        <dd>{{ z.text }}</dd>
      </div>
    </dl>
  </div>
</template>
