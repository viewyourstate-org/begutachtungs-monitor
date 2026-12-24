<script setup lang="ts">
/**
 * A box of the checklist on `/vision/aenderungen` (24.12.2026): ticked in
 * ink, an empty frame while it is open, a dashed one while it waits for
 * something all ten need first, and a frame struck through where nobody
 * could look because programs are turned away. A square, so it is
 * not read as one of the ten marks of the second part (`VisionMark`), which
 * stand for ten publishers. A state has no hue.
 *
 * BLUE WITH A PLUS IS THE ONE TO BEGIN WITH (maintainer, 24.12.2026): blue
 * means „you can do something here" on the whole site, and the plus says the
 * same to who does not see the blue.
 *
 * Decoration to a screen reader: the state is read out before the name
 * (`VisionPunkt`).
 */
import type { VisionListenzeichen } from '~/utils/visionHaekchen'

defineProps<{ stand: VisionListenzeichen }>()

const FRAME = { x: 1.25, y: 1.25, width: 13.5, height: 13.5, rx: 2.75, fill: 'none', 'stroke-width': 1.5 } as const
/* Eight dashes on a frame 49.3 long, one round each corner and one in the middle of each side. */
const DASHED = { 'stroke-dasharray': '3.4 2.76', 'stroke-dashoffset': -2.3 } as const
</script>

<template>
  <svg width="16" height="16" viewBox="0 0 16 16" class="shrink-0" aria-hidden="true" focusable="false">
    <template v-if="stand === 'ja'">
      <rect x="0.5" y="0.5" width="15" height="15" rx="3.5" class="fill-ink" />
      <path d="m4.25 8.25 2.5 2.5 5-5.5" fill="none" class="stroke-surface" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
    </template>
    <template v-else>
      <rect v-bind="stand === 'wartet' ? { ...FRAME, ...DASHED } : FRAME" :class="stand === 'anfang' ? 'stroke-accent' : 'stroke-ink'" />
      <path v-if="stand === 'anfang'" d="M8 4.75v6.5M4.75 8h6.5" class="stroke-accent" stroke-width="1.75" stroke-linecap="round" />
      <path v-else-if="stand === 'gesperrt'" d="m3.5 12.5 9-9" class="stroke-ink" stroke-width="1.5" stroke-linecap="round" />
    </template>
  </svg>
</template>
