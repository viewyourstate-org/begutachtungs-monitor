<script setup lang="ts">
/**
 * A mark of `/rechtslage`'s tables (04.12.2026, `RechtslageMark` in
 * `shared/utils/rechtslage.ts`): a 14 px circle, full in ink, grey without
 * an outline, an empty outline, or dotted. Always beside its word or a
 * legend's label, so it is decoration to a screen reader (`aria-hidden`);
 * the cell keeps its word in the accessibility tree.
 *
 * Contrast (WCAG 1.4.11, computed): the grey `--color-fill-mid` is 3.61:1
 * on the white sheet and 5.19:1 beside the ink. It needs no outline, unlike
 * `/datenlage`'s grey fill, whose frame carries a meaning of its own there.
 * The dotted ring is round dots (a dash of 0 with round caps), so it reads
 * as dotted at 14 px and not as a thinner line.
 */
import type { RechtslageMark } from '#shared/utils/rechtslage'

defineProps<{ mark: RechtslageMark }>()
</script>

<template>
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" class="size-3.5 shrink-0">
    <circle v-if="mark === 'full'" cx="7" cy="7" r="6.5" class="fill-ink" />
    <circle v-else-if="mark === 'part'" cx="7" cy="7" r="6.5" class="fill-fill-mid" />
    <circle v-else-if="mark === 'practice'" cx="7" cy="7" r="5.75" fill="none" class="stroke-ink" stroke-width="1.5" />
    <circle v-else cx="7" cy="7" r="5.75" fill="none" class="stroke-ink" stroke-width="1.8" stroke-dasharray="0.1 2.6" stroke-linecap="round" />
  </svg>
</template>
