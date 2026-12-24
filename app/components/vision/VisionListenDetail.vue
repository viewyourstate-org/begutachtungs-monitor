<script setup lang="ts">
/**
 * What an opened line of the checklist says (`VisionListe`): what the named
 * structure is, then every box again, then what the line looks like once it
 * is done, unless nothing is open.
 *
 * WHAT IS THERE AND WHAT IT TAKES ARE TWO COLUMNS, „Heute" and „Es braucht"
 * (maintainer, 24.12.2026). They stood under one another in one cell, and
 * only the second had a word before it, so it was not clear that the first
 * sentence is the state of today. Beside each other neither has to come
 * first, and the right column alone is what there is to do. On a narrow
 * sheet, and for a screen reader, each stands behind its word.
 *
 * WHO HAS A BOX ALREADY belongs to what it takes: each is a link to the
 * same line in their list. A shared line takes one thing as a whole, so its
 * boxes have the first column alone and what it takes stands under them.
 */
import { VISION_DOC_PARAM, VISION_SOURCE_PARAM, visionSourceId, type VisionStelle } from '#shared/utils/visionAddress'
import { VISION_LISTE_DE as DE, visionSchonBei, type VisionListenzeile } from '~/utils/visionHaekchen'

/** `stelle`: whose list it is; none for a line that is done once for all ten, where nobody has it before the others. */
const props = defineProps<{ zeile: VisionListenzeile; stelle?: VisionStelle }>()

const punkte = computed(() => [
  ...(props.zeile.struktur ? [{ key: 'struktur', regel: undefined, ...props.zeile.struktur }] : []),
  ...props.zeile.angaben,
].map((p) => ({ ...p, schon: p.stand === 'fehlt' && props.stelle ? visionSchonBei(props.zeile.key, p.key, props.stelle) : null })))

const mitBraucht = computed(() => punkte.value.some((p) => p.braucht))
const schluss = computed(() => [
  ...(props.zeile.braucht ? [{ was: DE.braucht, text: props.zeile.braucht }] : []),
  ...(punkte.value.some((p) => p.stand !== 'ja') ? [{ was: DE.wie, text: props.zeile.wie }] : []),
])

const ZWEI = '@[44rem]:grid @[44rem]:grid-cols-[11.75rem_minmax(0,1fr)] @[44rem]:gap-x-6'
const DREI = '@[44rem]:grid @[44rem]:grid-cols-[11.75rem_minmax(0,1fr)_minmax(0,1fr)] @[44rem]:gap-x-6'
const spalten = computed(() => (mitBraucht.value ? DREI : ZWEI))
/** The column's name in the cell: read out always, seen where there are no columns. */
const WORT = 'font-medium text-ink @[44rem]:sr-only'
</script>

<template>
  <div class="text-sm leading-relaxed text-ink-secondary">
    <p v-if="zeile.struktur" class="mb-4 first-letter:uppercase"><span class="font-medium text-ink">{{ zeile.struktur.name }}:</span> {{ zeile.struktur.was }}</p>
    <div class="hidden pb-1.5 text-xs font-semibold" :class="spalten" aria-hidden="true">
      <span class="col-start-2">{{ DE.heuteSpalte }}</span><span v-if="mitBraucht">{{ DE.braucht }}</span>
    </div>
    <!-- Where nothing stands over the boxes, the sheet's own edge is the line. -->
    <dl class="divide-y divide-hairline border-hairline" :class="zeile.struktur ? 'border-t' : '-mt-3 @[44rem]:mt-0 @[44rem]:border-t'">
      <div v-for="p in punkte" :key="p.key" class="space-y-1 py-3 @[44rem]:space-y-0" :class="spalten">
        <dt class="font-medium text-ink"><VisionPunkt :stand="p.stand" :name="p.name" /></dt>
        <dd class="pl-6 @[44rem]:pl-0"><span :class="WORT">{{ DE.heuteSpalte }}: </span>{{ p.worte }}</dd>
        <dd v-if="p.braucht" class="space-y-1 pl-6 @[44rem]:pl-0">
          <p><span :class="WORT">{{ DE.braucht }}</span> <span class="@[44rem]:inline-block @[44rem]:first-letter:uppercase">{{ p.braucht }}</span></p>
          <p v-if="p.regel">{{ p.regel }}</p>
          <p v-if="p.schon">
            <template v-if="p.schon.length">{{ DE.schonBei }}<template v-for="(s, i) in p.schon" :key="s.key">{{ i ? ', ' : ' ' }}<NuxtLink :to="{ query: { [VISION_SOURCE_PARAM]: visionSourceId(s.key), [VISION_DOC_PARAM]: zeile.key } }" replace class="link-inline">{{ s.name }}</NuxtLink></template></template>
            <template v-else>{{ p.regel ? DE.nochNiemandGanz : DE.nochNiemand }}</template>
          </p>
        </dd>
      </div>
    </dl>
    <dl v-if="schluss.length" class="space-y-2 border-t border-hairline pt-4">
      <div v-for="z in schluss" :key="z.was" :class="ZWEI">
        <dt class="font-medium text-ink">{{ z.was }}</dt>
        <dd class="first-letter:uppercase">{{ z.text }}</dd>
      </div>
    </dl>
  </div>
</template>
