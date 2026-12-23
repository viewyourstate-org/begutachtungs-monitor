<script setup lang="ts">
/**
 * What the vision's three parts share (24.12.2026): the way back, the head
 * with the vision's name small over the part's large line, the three parts
 * (`VisionTeile`), and at the end the door to the next one, the part's own
 * close (slot `schluss`) and its sources.
 *
 * One h1: the name stays in it, because the doors and the window's title
 * call the page by it, and the large line alone does not say that this is
 * about laws (maintainer, 23.12.2026).
 */
import { DATEN_BACK_DE, DATEN_TITLE_DE } from '#shared/utils/daten'
import { VISION_QUELLEN, VISION_SCHLUSS_DE, VISION_TEILE, VISION_TEILE_DE as DE, type VisionTeil } from '~/utils/visionTexte'

const props = defineProps<{ teil: VisionTeil; lead: readonly string[] }>()
const at = VISION_TEILE.findIndex((t) => t.key === props.teil)
const weiter = VISION_TEILE[at + 1]
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <BackLink :to="DATEN_BACK_DE.to" :label="DATEN_BACK_DE.label" />
    <h1 class="page-title leading-tight sm:text-[2.6rem]">
      <span class="mb-2 block text-[0.6em] text-ink-secondary">{{ DATEN_TITLE_DE.vision }}<span class="sr-only">: </span></span>
      <slot name="titel">{{ VISION_TEILE[at]!.name }}</slot>
    </h1>
    <div class="mt-6 space-y-5 leading-relaxed text-ink-secondary">
      <p v-for="(absatz, i) in lead" :key="absatz" :class="i === 0 && 'text-lg leading-relaxed text-ink sm:text-xl sm:leading-relaxed'">{{ absatz }}</p>
    </div>
    <VisionTeile :teil="teil" class="mt-8" />

    <slot />

    <!-- The next part, as a door of the homepage's kind: the whole sheet is the link. -->
    <div v-if="weiter" class="group relative mt-14 flex items-center justify-between gap-5 rounded-2xl border border-hairline bg-surface p-5 hover:border-hover-edge hover:bg-hover-on-surface has-[a:focus-visible]:border-hover-edge">
      <div>
        <p class="text-lg font-semibold">
          <NuxtLink :to="weiter.path" class="link-quiet after:absolute after:inset-0 after:rounded-2xl group-hover:underline group-hover:decoration-2">{{ DE.weiter }}: {{ weiter.name }}</NuxtLink>
        </p>
        <p class="mt-1 leading-relaxed text-ink-secondary">{{ weiter.text }}</p>
      </div>
      <UIcon name="i-lucide-arrow-right" class="size-5 shrink-0 text-link" aria-hidden="true" />
    </div>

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
