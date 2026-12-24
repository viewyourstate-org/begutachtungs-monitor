<script setup lang="ts">
/**
 * A text to copy, in „Was kann ich tun?": the prompt for an AI assistant
 * (`VisionAssistent`) and the mail to a government or a Landtag
 * (`VisionMitmachen`). One component, so both work the same (maintainer,
 * 24.12.2026): the mail's text stood open under its button while the
 * prompt's was folded. The slot is the text as it is read.
 *
 * COPYING AND READING IT STAND IN A ROW, as the buttons of a door do
 * (maintainer, 24.12.2026): two ways to the same thing. The button floats, so
 * what the toggle opens can stand under both while the toggle stays a plain
 * `details`; where the two do not fit side by side, the toggle takes the next
 * line. The toggle keeps the usual gap to its own button and is not aligned
 * with the other text's (maintainer, 24.12.2026).
 */
defineProps<{
  text: string
  /** What is copied, for a screen reader's „… kopiert". */
  was: string
  kopieren: string
  ansehen: string
}>()
</script>

<template>
  <div class="mt-3 flow-root">
    <CopyButton :text="text" :what="was" class="float-left mr-3">{{ kopieren }}</CopyButton>
    <Disclosure tone="secondary">
      <template #summary><span class="whitespace-nowrap">{{ ansehen }}</span></template>
      <!-- The rule of a help text (`TermNote`): what opened, set off from the box's own words. -->
      <div class="clear-left pt-3 pb-1">
        <div class="max-w-3xl space-y-2 border-l-4 border-baseline pl-4 text-sm leading-relaxed text-ink wrap-anywhere">
          <slot />
        </div>
      </div>
    </Disclosure>
  </div>
</template>
