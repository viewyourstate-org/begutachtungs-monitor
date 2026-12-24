<script setup lang="ts">
/**
 * What the vision's three parts share (24.12.2026): the way back, the head
 * with the vision's name small over the part's, the three parts
 * (`VisionTeile`), and at the end what one can do oneself
 * (`VisionMitmachen`), the doors to the part before and the next one, and the
 * part's sources.
 *
 * „WAS KANN ICH TUN?" IS A LINK UNDER THE LEAD AND A SECTION AT THE END
 * (maintainer, 24.12.2026), on every part. For some hours its box stood at the
 * top, before the page had said what the trouble is, and pushed the first
 * section a screen down. Now who is convinced already is there in one click,
 * and everyone else meets it once they know what it is for.
 *
 * BACK AS WELL AS ON (maintainer, 24.12.2026): who reads to the end stands
 * far below the row of parts, and the third part had no way on at all.
 *
 * One h1: the name stays in it, because the doors and the window's title
 * call the page by it, and the part's name alone does not say that this is
 * about laws (maintainer, 23.12.2026). Title and lead are set as on every
 * other page of text, the lead in one size. `spruch` is the sentence to
 * remember, at the head of the paragraph that gives the reason for it, the
 * lead's second, and set apart by weight and ink alone.
 */
import { DATEN_BACK_DE, DATEN_TITLE_DE } from '#shared/utils/daten'
import { VISION_MITMACHEN_DE, VISION_WAS_TUN_ID } from '~/utils/visionMelden'
import { VISION_QUELLEN, VISION_TEILE, VISION_TEILE_DE as DE, type VisionTeil } from '~/utils/visionTexte'

const props = defineProps<{ teil: VisionTeil; spruch?: string; lead: readonly string[] }>()
const at = VISION_TEILE.findIndex((t) => t.key === props.teil)
const zurueck = VISION_TEILE[at - 1]
const weiter = VISION_TEILE[at + 1]
const route = useRoute()
/** With the query: a bare hash would drop it, and with it whose list is chosen. */
const zumWasTun = computed(() => ({ query: route.query, hash: `#${VISION_WAS_TUN_ID}` }))
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <BackLink :to="DATEN_BACK_DE.to" :label="DATEN_BACK_DE.label" />
    <h1 class="page-title">
      <span class="mb-2 block text-[0.6em] text-ink-secondary">{{ DATEN_TITLE_DE.vision }}<span class="sr-only">: </span></span>
      {{ VISION_TEILE[at]!.name }}
    </h1>
    <div class="mt-4 space-y-4 leading-relaxed text-ink-secondary">
      <p v-for="(absatz, i) in lead" :key="absatz"><template v-if="i === 1 && spruch"><strong class="font-semibold text-ink">{{ spruch }}</strong>{{ ' ' }}</template>{{ absatz }}</p>
    </div>
    <UButton :to="zumWasTun" color="primary" variant="outline" trailing-icon="i-lucide-arrow-down" class="mt-6 min-h-target">{{ DE.wasTun }}</UButton>
    <VisionTeile :teil="teil" class="mt-8" />

    <slot />

    <ProseSection :id="VISION_WAS_TUN_ID" :heading="VISION_MITMACHEN_DE.heading">
      <VisionMitmachen :schreiben="teil === 'aendern'" />
    </ProseSection>

    <nav :aria-label="DE.nachbarn" class="mt-14">
      <ul role="list" class="grid gap-3" :class="zurueck && 'sm:grid-cols-2'">
        <li v-if="zurueck"><VisionTuer :to="zurueck.path" :label="`${DE.zurueck}: ${zurueck.name}`" :text="zurueck.text" zurueck /></li>
        <li v-if="weiter"><VisionTuer :to="weiter.path" :label="`${DE.weiter}: ${weiter.name}`" :text="weiter.tuer" /></li>
      </ul>
    </nav>

    <Disclosure tone="secondary" class="mt-8">
      <template #summary>{{ DE.quellen }}</template>
      <div class="text-sm leading-relaxed text-ink-secondary">
        <p v-for="(absatz, i) in VISION_QUELLEN[teil]" :key="i" class="mt-2">
          <template v-for="(stueck, si) in absatz" :key="si"><template v-if="typeof stueck === 'string'">{{ stueck }}</template><NuxtLink v-else-if="stueck.href.startsWith('/')" :to="stueck.href" class="link-inline">{{ stueck.label }}</NuxtLink><ExternalLink v-else :href="stueck.href" class="link-inline">{{ stueck.label }}</ExternalLink></template>
        </p>
      </div>
    </Disclosure>
  </div>
</template>
