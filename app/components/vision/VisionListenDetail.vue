<script setup lang="ts">
/**
 * What an opened line of the checklist says (`VisionListe`): every box
 * again, in the closed line's two parts and under their names, the
 * structure and the entries; then what the line looks like once it is done,
 * unless nothing is open.
 *
 * WHAT THE STRUCTURE IS STANDS AT ITS BOX (maintainer, 24.12.2026). As a
 * sentence over the table it named „RIS‑Format" twice, one line apart.
 *
 * WHAT IS THERE AND WHAT IT TAKES ARE TWO COLUMNS, „Heute" and „Es braucht"
 * (maintainer, 24.12.2026). They stood under one another in one cell, and
 * only the second had a word before it, so it was not clear that the first
 * sentence is the state of today. Beside each other neither has to come
 * first, and the right column alone is what there is to do. On a narrow
 * sheet, and for a screen reader, each stands behind its word.
 *
 * WHERE THE DOCUMENT LIES TODAY stands under „Heute" at the structure, with
 * the publisher's own pages, so that a reader can look for themselves
 * (24.12.2026; until then in the table on the second part).
 *
 * A BOX NOBODY CAN FILL ALONE NAMES WHAT IT WAITS FOR (maintainer,
 * 24.12.2026), a link to that line of the second list, which opens. It is a
 * step in the history, unlike the others here: it leads far down the page,
 * and Back leads to the box again. The Bund's boxes that need a field in the
 * RIS wait for nobody, since the Bund adds it, so there the same link only
 * says that there is more to read.
 *
 * WHO HAS A BOX ALREADY belongs to what it takes: each is a link to the
 * same line in their list. That nobody has it is said only where one can
 * begin alone (maintainer, 24.12.2026): under what a box waits for, „Noch
 * nirgends vorhanden" read as if it were about the RIS. A shared line takes
 * one thing as a whole, so its boxes have the first column alone and what it
 * takes stands under them.
 *
 * EVERY OPEN BOX HAS A REQUEST TO COPY for an AI assistant (maintainer,
 * 25.12.2026; `visionPrompt.ts`): who reads what it takes at their own box
 * asks next how to do it, and the page would grow by half if it said so at
 * each. Quiet buttons to copy and to read it under what it takes
 * (`VisionPromptKnoepfe`); what a prompt is stands once, over both lists
 * (`VISION_LISTE_DE.promptLead`). It opens across the whole line, since its
 * hundreds of words would run far down in one column, and it is in the page's
 * code only once it is opened. The buttons are there in the opened line alone,
 * unlike the line's words: without a click they tell nobody anything, and
 * forty pairs of them were a fifth of the page's code (25.12.2026).
 */
import { sourceSlug } from '#shared/utils/laender'
import { VISION_DOC_PARAM, VISION_SOURCE_PARAM, visionZeileId, type VisionStelle } from '#shared/utils/visionAddress'
import { VISION_LISTE_DE as DE, visionAllein, visionSchonBei, visionListenzeichen, visionWartetAuf, type VisionListengruppe, type VisionListenpunkt, type VisionListenzeile } from '~/utils/visionHaekchen'
import { VISION_KOPIERTEXT_CLASS } from '~/utils/visionMelden'
import { visionGemeinsamPrompt, visionKaestchenPrompt } from '~/utils/visionPrompt'
import { visionZeileTo } from '~/utils/visionZeilen'

/** `stelle`: whose list it is; none for a line that is done once for all ten, where nobody has it before the others. */
const props = defineProps<{
  zeile: VisionListenzeile
  stelle?: VisionStelle
  /** Who answers for the line. */
  gruppe: VisionListengruppe
  /** Whether the line is open. */
  offen: boolean
}>()
const route = useRoute()
const { siteUrl } = useRuntimeConfig().public
const { email } = useContact()
const promptFuer = (p: Punkt) => visionKaestchenPrompt(props.stelle!, props.zeile, p, { siteUrl, email })
const promptGemeinsam = computed(() => visionGemeinsamPrompt(props.gruppe, props.zeile, { siteUrl, email }))
/** The prompts opened to read, by the publisher too: another list begins with all of them closed. */
const gelesen = reactive<Record<string, boolean>>({})
const promptId = (punkt = 'alle') => `${visionZeileId(props.zeile.key)}-${props.stelle ? `${props.stelle}-` : ''}${punkt}-prompt`

/** A box as a row. For the structure's, `was`: what its name means, and `wo`: where the document lies. */
type Punkt = VisionListenpunkt & { was?: string; wo?: VisionListenzeile['wo'] }
const mitSchon = (p: Punkt) => {
  const schon = p.stand === 'fehlt' && props.stelle ? visionSchonBei(props.zeile.key, p.key, props.stelle) : null
  return { ...p, schon, nochNiemand: schon?.length === 0 && !p.wartetAuf }
}
/** The closed line's two columns as parts. A shared line has no structure, so its one part needs no name. */
const teile = computed(() => {
  const { struktur, angaben, wo } = props.zeile
  const alle: { key: string; name?: string; punkte: readonly Punkt[] }[] = struktur
    ? [{ key: 'struktur', name: DE.struktur, punkte: [{ key: 'struktur', ...struktur, wo }] }, { key: 'angaben', name: DE.kopf.angaben, punkte: angaben }]
    : [{ key: 'angaben', punkte: angaben }]
  return alle.map((t) => ({ ...t, punkte: t.punkte.map(mitSchon), mitBraucht: t.punkte.some((p) => p.braucht) }))
})

const mitBraucht = computed(() => teile.value.some((t) => t.mitBraucht))
/** `prompt`: where the one request for a whole shared line stands. */
const schluss = computed(() => [
  ...(props.zeile.braucht ? [{ was: DE.braucht, text: props.zeile.braucht, prompt: !props.stelle }] : []),
  ...(teile.value.some((t) => t.punkte.some((p) => p.stand !== 'ja')) ? [{ was: DE.wie, text: props.zeile.wie, prompt: false }] : []),
])

const ZWEI = '@[44rem]:grid @[44rem]:grid-cols-[11.75rem_minmax(0,1fr)] @[44rem]:gap-x-6'
const DREI = '@[44rem]:grid @[44rem]:grid-cols-[11.75rem_minmax(0,1fr)_minmax(0,1fr)] @[44rem]:gap-x-6'
/** One grid for both parts, so that their columns stand under one another. */
const spalten = computed(() => (mitBraucht.value ? DREI : ZWEI))
/** The column's name in the cell: read out always, seen where there are no columns. */
const WORT = 'font-medium text-ink @[44rem]:sr-only'
</script>

<template>
  <div class="text-sm leading-relaxed text-ink-secondary">
    <section v-for="(t, ti) in teile" :key="t.key" :class="ti > 0 && 'mt-5'">
      <div class="pb-1.5 text-xs font-semibold" :class="[spalten, !t.name && 'hidden']">
        <h5 v-if="t.name">{{ t.name }}</h5>
        <span class="col-start-2 hidden @[44rem]:block" aria-hidden="true">{{ DE.heute }}</span><span v-if="t.mitBraucht" class="hidden @[44rem]:block" aria-hidden="true">{{ DE.braucht }}</span>
      </div>
      <!-- On a phone nothing stands over an unnamed part, and the sheet's own edge is the line. -->
      <dl class="divide-y divide-hairline border-hairline" :class="t.name ? 'border-t' : '-mt-3 @[44rem]:mt-0 @[44rem]:border-t'">
        <div v-for="p in t.punkte" :key="p.key" class="space-y-1 py-3 @[44rem]:space-y-0" :class="spalten">
          <dt>
            <VisionPunkt :stand="visionListenzeichen(p)" :name="p.name" class="font-medium text-ink" />
            <p v-if="p.was" class="mt-1 pl-6">{{ p.was }}</p>
          </dt>
          <dd class="pl-6 @[44rem]:pl-0"><span :class="WORT">{{ DE.heute }}: </span><template v-if="!p.wo?.statt">{{ p.worte }}</template><template v-if="p.wo">{{ ' ' }}{{ p.wo.worte }}<template v-for="l in p.wo.links" :key="l.href">{{ ' ' }}<ExternalLink :href="l.href" class="link-inline">{{ l.label }}</ExternalLink></template></template></dd>
          <dd v-if="p.braucht" class="space-y-1 pl-6 @[44rem]:pl-0">
            <p><span :class="WORT">{{ DE.braucht }}</span> <span class="@[44rem]:inline-block @[44rem]:first-letter:uppercase">{{ p.braucht }}</span></p>
            <p v-if="p.wartetAuf">{{ visionAllein(p) ? DE.mehrDazu : DE.wartetAuf }} <NuxtLink :to="visionZeileTo(route.query, p.wartetAuf)" class="link-inline">{{ visionWartetAuf(p.wartetAuf) }}</NuxtLink></p>
            <p v-if="p.regel">{{ p.nochNiemand ? `${p.regel} ${DE.nochNiemandRegel}` : p.regel }}</p>
            <p v-if="p.schon?.length">
              {{ DE.schonBei }}<template v-for="(s, i) in p.schon" :key="s.key">{{ i ? ', ' : ' ' }}<NuxtLink :to="{ query: { [VISION_SOURCE_PARAM]: sourceSlug(s.key), [VISION_DOC_PARAM]: zeile.key } }" replace class="link-inline">{{ s.name }}</NuxtLink></template>
            </p>
            <p v-else-if="p.nochNiemand && !p.regel">{{ DE.nochNiemand }}</p>
            <VisionPromptKnoepfe v-if="stelle && offen" :model-value="Boolean(gelesen[promptId(p.key)])" :text="promptFuer(p)" :fuer="`${p.name} (${zeile.name})`" :controls="promptId(p.key)" @update:model-value="gelesen[promptId(p.key)] = $event" />
          </dd>
          <dd v-if="gelesen[promptId(p.key)]" :id="promptId(p.key)" class="col-span-full pt-3 pl-6">
            <div :class="VISION_KOPIERTEXT_CLASS"><VisionPromptText :text="promptFuer(p)" /></div>
          </dd>
        </div>
      </dl>
    </section>
    <dl v-if="schluss.length" class="space-y-2 border-t border-hairline pt-4">
      <div v-for="z in schluss" :key="z.was" :class="ZWEI">
        <dt class="font-medium text-ink">{{ z.was }}</dt>
        <dd>
          <p class="first-letter:uppercase">{{ z.text }}</p>
          <VisionPromptKnoepfe v-if="z.prompt && offen" :model-value="Boolean(gelesen[promptId()])" :text="promptGemeinsam" :fuer="zeile.name" :controls="promptId()" class="mt-1" @update:model-value="gelesen[promptId()] = $event" />
        </dd>
        <dd v-if="z.prompt && gelesen[promptId()]" :id="promptId()" class="col-span-full pt-3 pb-4 @[44rem]:pl-6">
          <div :class="VISION_KOPIERTEXT_CLASS"><VisionPromptText :text="promptGemeinsam" /></div>
        </dd>
      </div>
    </dl>
  </div>
</template>
