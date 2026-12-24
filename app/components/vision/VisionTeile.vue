<script setup lang="ts">
/**
 * The vision's three parts as one bar under the head of each (24.12.2026):
 * a name and what stands there, the one that is open under the short line
 * of ink a section's heading has (`SectionHeading`), and no link. The same
 * in the same place on all three, so a reader who came to one by a link
 * sees the whole. On a phone the names alone: with what stands there the
 * bar was 390 px before the first section.
 *
 * There the parts stand below each other, and the ink stands at the left
 * edge, as on the chosen row of `/wege` (maintainer, 24.12.2026): on top of
 * the cell it lay under the name before it and read as that name's
 * underline. As high as the name and no higher, so the box's round corners
 * do not cut it on the first and the last part.
 */
import { VISION_TEILE, VISION_TEILE_DE as DE, type VisionTeil } from '~/utils/visionTexte'

defineProps<{ teil: VisionTeil }>()
</script>

<template>
  <nav :aria-label="DE.nav">
    <ol role="list" class="grid divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      <li v-for="(t, i) in VISION_TEILE" :key="t.key" class="group relative px-5 py-3 sm:py-4" :class="t.key !== teil && 'hover:bg-hover has-[a:focus-visible]:bg-hover'">
        <span v-if="t.key === teil" class="absolute inset-y-3 left-0 w-[3px] bg-ink sm:top-0 sm:bottom-auto sm:left-5 sm:h-[3px] sm:w-12 forced-colors:bg-[CanvasText]" aria-hidden="true" />
        <p class="font-semibold">
          <span v-if="t.key === teil" aria-current="page" class="text-ink">{{ i + 1 }}. {{ t.name }}</span>
          <NuxtLink v-else :to="t.path" class="link-quiet focus-ring-off after:absolute after:inset-0 group-hover:underline group-hover:decoration-2 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent">{{ i + 1 }}. {{ t.name }}</NuxtLink>
        </p>
        <p class="mt-1 hidden text-sm leading-relaxed text-ink-secondary sm:block">{{ t.text }}</p>
      </li>
    </ol>
  </nav>
</template>
