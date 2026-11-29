<script setup lang="ts">
/**
 * A chart with its caption (29.11.2026): the caption names the whole once,
 * „Von 165 Gesetzen", and the chart's rows name only their classes, so no
 * row repeats the whole. A `<figure>`, so the caption labels the chart for
 * a screen reader too.
 *
 * The caption is the `caption` prop, or the `#caption` slot where it is
 * more than a string (a `FactLine`). The chart stands 12 px under it, the
 * figure 24 px under what comes before, so a section's figures stand apart
 * from its reading guide without a rule.
 */
defineProps<{
  caption?: string
}>()
</script>

<template>
  <figure class="mt-6">
    <figcaption class="text-sm font-medium text-ink">
      <slot name="caption">{{ caption }}</slot>
    </figcaption>
    <div class="mt-3">
      <slot />
    </div>
  </figure>
</template>
