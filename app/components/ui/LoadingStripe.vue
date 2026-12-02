<script setup lang="ts">
/**
 * The one sign in a list that something is on its way (02.12.2026,
 * maintainer): a 2 px stripe along the top of the rows' place, a segment
 * sliding across (`stale-bar` in `main.css`). Until then a list had two
 * signs, a spinning circle while no rows stood and this stripe while rows
 * were being replaced; a reader met two marks for one thing. The words say
 * what is on its way („Entwürfe werden geladen …"); the stripe only moves.
 *
 * Sticky, of no height: scrolled down a long list, it stands over the stuck
 * column header's top edge, the one sign on a phone that the rows below are
 * being replaced. It comes in after 200 ms, so a fast answer does not
 * flicker; under reduced motion it stands still at full width.
 *
 * `aria-hidden`: what is on its way is said by the words and the live
 * region (`ListBoxState`), and the part that changes carries `aria-busy`.
 */
defineProps<{ active: boolean }>()
</script>

<template>
  <div class="sticky top-0 z-20 h-0" aria-hidden="true">
    <div class="stale-bar" :data-stale="active || undefined" />
  </div>
</template>
