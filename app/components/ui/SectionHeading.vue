<script setup lang="ts">
/**
 * A section's h2 with a link to the section beside it (02.12.2026): a
 * reader who wants to point someone at „Die Begutachtung" of a draft takes
 * the address from the `#`, instead of the page's top and a description of
 * where to scroll.
 *
 * The `#` is `AnchorLink`, where its idiom and its reasons stand (shared
 * with a § of a comparison since 19.12.2026). Here at the heading's size
 * and serif (maintainer, 02.12.2026: at body size it read as an
 * afterthought), shown while the pointer is on the heading.
 *
 * The link stands BESIDE the h2, not inside it: the section takes its
 * name from the heading (`aria-labelledby`), and a link inside would add
 * „Link zu diesem Abschnitt" to that name and to every heading list. Its
 * own name is „Link zu diesem Abschnitt: <heading>", by reference.
 *
 * `id` is the heading's id, `anchor` the section's — the one the link
 * targets, since the section carries the `scroll-mt-6`. Only for a section
 * that has an id; a heading without one stays a plain `section-heading`.
 * A sub-section's h3 (`PageSubsection`) has none (maintainer).
 *
 * `items-baseline-last`: a wrapped heading ends on its last line, and the
 * `#` stands on that line's baseline, not beside the first.
 */
const props = defineProps<{ id: string; anchor: string }>()

const LABEL_DE = 'Link zu diesem Abschnitt'
const labelId = computed(() => `${props.id}-link-label`)
</script>

<template>
  <div class="group/anchor flex items-baseline-last gap-x-1.5">
    <h2 :id="id" class="section-heading min-w-0">
      <slot />
    </h2>
    <AnchorLink :anchor="anchor" :aria-labelledby="`${labelId} ${id}`" class="min-w-6 font-heading text-2xl font-normal sm:text-3xl">
      <span :id="labelId" class="sr-only">{{ LABEL_DE }}:</span>
    </AnchorLink>
  </div>
</template>
