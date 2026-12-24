<script setup lang="ts">
/**
 * What the vision's three parts share (24.12.2026): the way back, the head
 * with the vision's name small over the part's, the three parts
 * (`VisionTeile`), and at the end the door to the next one, the part's own
 * close (slot `schluss`) and its sources.
 *
 * One h1: the name stays in it, because the doors and the window's title
 * call the page by it, and the part's name alone does not say that this is
 * about laws (maintainer, 23.12.2026). `spruch` is the sentence to remember,
 * on a line of its own before the lead that gives the reason for it.
 */
import { DATEN_BACK_DE, DATEN_TITLE_DE } from '#shared/utils/daten'
import { VISION_QUELLEN, VISION_SCHLUSS_DE, VISION_TEILE, VISION_TEILE_DE as DE, type VisionTeil } from '~/utils/visionTexte'

const props = defineProps<{ teil: VisionTeil; spruch?: string; lead: readonly string[] }>()
const at = VISION_TEILE.findIndex((t) => t.key === props.teil)
const weiter = VISION_TEILE[at + 1]
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <BackLink :to="DATEN_BACK_DE.to" :label="DATEN_BACK_DE.label" />
    <h1 class="page-title leading-tight sm:text-[2.6rem]">
      <span class="mb-2 block text-[0.6em] text-ink-secondary">{{ DATEN_TITLE_DE.vision }}<span class="sr-only">: </span></span>
      {{ VISION_TEILE[at]!.name }}
    </h1>
    <p v-if="spruch" class="mt-6 text-lg font-semibold text-ink sm:text-xl">{{ spruch }}</p>
    <div class="space-y-5 leading-relaxed text-ink-secondary" :class="spruch ? 'mt-3' : 'mt-6'">
      <p v-for="(absatz, i) in lead" :key="absatz" :class="i === 0 && 'text-lg leading-relaxed text-ink sm:text-xl sm:leading-relaxed'">{{ absatz }}</p>
    </div>
    <VisionTeile :teil="teil" class="mt-8" />

    <slot />

    <VisionTuer v-if="weiter" :to="weiter.path" :label="`${DE.weiter}: ${weiter.name}`" :text="weiter.tuer" class="mt-14" />

    <slot name="schluss" />

    <Disclosure tone="secondary" class="mt-8">
      <template #summary>{{ VISION_SCHLUSS_DE.quellen }}</template>
      <div class="text-sm leading-relaxed text-ink-secondary">
        <p v-for="(absatz, i) in VISION_QUELLEN[teil]" :key="i" class="mt-2">
          <template v-for="(stueck, si) in absatz" :key="si"><template v-if="typeof stueck === 'string'">{{ stueck }}</template><NuxtLink v-else-if="stueck.href.startsWith('/')" :to="stueck.href" class="link-inline">{{ stueck.label }}</NuxtLink><ExternalLink v-else :href="stueck.href" class="link-inline">{{ stueck.label }}</ExternalLink></template>
        </p>
      </div>
    </Disclosure>
  </div>
</template>
