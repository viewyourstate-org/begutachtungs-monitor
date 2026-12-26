<script setup lang="ts">
/**
 * A sub-section of a draft page's station section: its h3 and what stands
 * under it (02.10.2026).
 *
 * One owner for the heading's face and its distance to the content. Until
 * now four h3 lived in the page and two inside the components they headed
 * (`LawDiffSection`, `RvStatements`), and each child set its own top margin
 * (`mt-1`, `mt-4`, `mt-8`). The gaps came out equal only because the margins
 * happened to collapse into one another. The next child would have had to
 * know that.
 *
 * The distance BETWEEN sub-sections is not this component's either: the
 * section's body spaces its children (`space-y-8` in the page), so a
 * sub-section that is not rendered leaves no gap behind.
 *
 * Its content carries no outer margin. The `mt-4` here is the gap, and a
 * first child's own margin collapses into it rather than adding to it.
 *
 * `text-lg`, not `text-base` (03.10.2026): at `text-base` the h3 wore the same
 * face as every title inside a card, so the sub-section level was invisible.
 */
withDefaults(defineProps<{
  heading: string
  /**
   * 4 inside another sub-section: the heading is a label, an h4 in
   * `text-sm font-semibold` with 12 px to what stands under it (first: an
   * EU proposal's feedback list in its block, 06.12.2026). Every heading
   * below an h3 is one: the element follows the outline, the face this rule.
   */
  level?: 3 | 4
}>(), { level: 3 })
</script>

<template>
  <div class="scroll-mt-6">
    <h3 v-if="level === 3" class="text-lg font-semibold text-ink">
      {{ heading }}
    </h3>
    <h4 v-else class="text-sm font-semibold text-ink">
      {{ heading }}
    </h4>
    <div :class="level === 3 ? 'mt-4' : 'mt-3'">
      <slot />
    </div>
  </div>
</template>
