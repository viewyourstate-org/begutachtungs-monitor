<script setup lang="ts">
/**
 * One finding of the vision's first part (`VisionWarum`; a file of its own
 * since the example that opens the part is one too, 24.12.2026): its figure,
 * what stands behind it and the goal. The figure in the site's form for one
 * that stands alone (`StatTiles`): serif, on a line of its own, its words
 * under it.
 */
import { VISION_WARUM_DE as DE, type VisionFund } from '~/utils/visionTexte'

/** `level`: 3 where it stands right under a section's heading, 4 under a group's. */
withDefaults(defineProps<{ fund: VisionFund; level?: 3 | 4 }>(), { level: 4 })
</script>

<template>
  <article class="px-5 py-5">
    <component :is="`h${level}`" class="card-heading">{{ fund.heading }}</component>
    <div class="mt-3 grid gap-x-8 gap-y-3 text-sm leading-relaxed md:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_minmax(0,4fr)]">
      <p class="text-base leading-relaxed text-ink">
        <span class="mb-2 block"><span class="font-heading text-5xl leading-none">{{ fund.zahl }}</span><template v-if="fund.von">{{ ' ' }}<span class="font-heading text-2xl text-ink-secondary">{{ fund.von }}</span></template></span>
        {{ fund.text }}
      </p>
      <p v-if="typeof fund.mehr === 'string'" class="text-ink-secondary">{{ fund.mehr }}</p>
      <p v-else class="text-ink-secondary">{{ fund.mehr.before }}<NuxtLink v-if="fund.mehr.link.href.startsWith('/')" :to="fund.mehr.link.href" class="link-inline">{{ fund.mehr.link.label }}</NuxtLink><ExternalLink v-else :href="fund.mehr.link.href" class="link-inline">{{ fund.mehr.link.label }}</ExternalLink>{{ fund.mehr.after }}</p>
      <p class="text-ink md:border-l md:border-hairline md:pl-8"><span class="font-semibold">{{ DE.ziel }}:</span> {{ fund.ziel }}</p>
    </div>
  </article>
</template>
