<script setup lang="ts">
/**
 * A line of facts joined by „ · ", which breaks between the facts rather
 * than inside one.
 *
 * As a joined string the browser broke wherever the line ran out, and on a
 * phone that was usually mid-fact: „noch vor Fristende · 9 / Stellungnahmen"
 * on the spine, and over the comparison when a status line stood there
 * (measured at 390 px, 30.09.2026). Each fact is an
 * `inline-block` now: one that does not fit the rest of the line moves to
 * the next one whole, and one longer than a whole line still wraps inside
 * itself — `nowrap` would have scrolled the page sideways there, and some of
 * these facts are sentences.
 *
 * The dot opens the fact after it (no-break space after it), so it moves to
 * the next line with that fact and no line ends on one (29.11.2026,
 * maintainer; until then it closed the fact before it, so that no line
 * started with one, and a wrapped line ended on a dangling „·"). A slot, if
 * given, stands after the last fact as one more — a link, typically — and
 * takes its dot the same way.
 */
defineProps<{
  parts: readonly string[]
}>()

const slots = defineSlots<{ default?: () => unknown }>()
</script>

<template>
  <template v-for="(part, i) in parts" :key="i">
    <span class="inline-block"><template v-if="i > 0">·&nbsp;</template>{{ part }}</span>{{ ' ' }}
  </template>
  <span v-if="slots.default" class="inline-block"><template v-if="parts.length">·&nbsp;</template><slot /></span>
</template>
