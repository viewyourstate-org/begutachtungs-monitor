<script setup lang="ts">
/**
 * The line that opens a § of a new law's text (`EnactedUnit`, 23.11.2026).
 * The default slot is the designation; `name` is the § heading.
 *
 * Dark and semibold, number and name alike. The name stood in the secondary
 * ink at regular weight and the number in medium, at the size of the text
 * below: legible, but a law of 83 §§ gave the eye nothing to scan by.
 *
 * Size and spacing come from the caller.
 *
 * The comparisons (the § comparison, the Textgegenüberstellung, a Land's)
 * set the same face in `DiffUnitFold` since 19.12.2026: there designation
 * and name stand apart, a button's edge and a `#` link between them.
 */
defineProps<{ name?: string | null }>()
</script>

<template>
  <p class="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 font-semibold text-ink">
    <span v-if="$slots.default"><slot /></span>
    <span v-if="name" class="min-w-0">{{ name }}</span>
  </p>
</template>
