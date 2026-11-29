<script setup lang="ts">
/**
 * A chapter of a page of figures, `/zahlen` and `/genauigkeit` (29.11.2026,
 * maintainer: „a structured order for the sections"). Every chapter has the
 * same parts in the same order, so a reader scans one as the other, and
 * the order stands here, not in each page:
 *
 *   1. the heading, a question or the name of what is counted;
 *   2. `#lead`: what a term means, where the heading alone does not say it
 *      (the Textgegenüberstellung, before its yardstick);
 *   3. the yardstick (`yardstick`, `YardstickFrame`): what the figures are
 *      held to, first, because it makes them readable;
 *   4. `#reading`: how to read the figure, before it, at most a sentence or
 *      two. Seen first, a figure invites a conclusion the data does not
 *      carry; this says what it does not tell;
 *   5. the figures (default slot): `ChartFigure`s, tiles (`StatTiles`),
 *      a table, each with a line that leads on;
 *   6. `#evidence`: what the figures stand on, folded (`Disclosure`) —
 *      the drafts behind a bar, the quotations, „Im Einzelnen";
 *   7. `#credits`: `SectionCredits`, the day, the sources, the method.
 *
 * The slots render in this order whatever order the caller writes them in.
 * The prose spacing is `ProseSection`'s: a paragraph in `#lead` or
 * `#reading` needs no class.
 */
import type { Yardstick } from '~/components/data/YardstickFrame.vue'

defineProps<{
  id: string
  heading: string
  first?: boolean
  yardstick?: Yardstick
}>()
</script>

<template>
  <ProseSection :id="id" :heading="heading" :first="first">
    <slot name="lead" />
    <YardstickFrame v-if="yardstick" class="mt-4" :yardstick="yardstick" />
    <slot name="reading" />
    <slot />
    <slot name="evidence" />
    <slot name="credits" />
  </ProseSection>
</template>
