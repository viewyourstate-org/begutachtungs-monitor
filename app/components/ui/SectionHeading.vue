<script setup lang="ts">
/**
 * A section's h2 with a link to the section beside it (02.12.2026): a
 * reader who wants to point someone at „Die Begutachtung" of a draft takes
 * the address from the `#`, instead of the page's top and a description of
 * where to scroll.
 *
 * The usual idiom (GitHub, MDN): at the heading's size and serif, and
 * where the device can hover it appears only while the pointer is on the
 * heading or the link has the keyboard's focus (maintainer, 02.12.2026:
 * visible at rest it was too dominant beside every chapter head; at body
 * size it read as an afterthought, and a lighter grey would break the 7:1
 * text contrast). A device without hover shows it always: there the
 * hidden link could never be found, and a phone is where a link is shared
 * most. Hover answers with every link's 2 px underline, no blue. No
 * `title`: help is never a tooltip (ui.md).
 *
 * A plain link, no copy-to-clipboard. The browser already copies, shares
 * and bookmarks a link; a copy button would need a status message and
 * still hide the address.
 *
 * The link stands BESIDE the h2, not inside it: the section takes its
 * name from the heading (`aria-labelledby`), and a link inside would add
 * „Link zu diesem Abschnitt" to that name and to every heading list. Its
 * own name is „Link zu diesem Abschnitt: <heading>", by reference.
 *
 * `id` is the heading's id, `anchor` the section's — the one the link
 * targets, since the section carries the `scroll-mt-6`. Only for a section
 * that has an id; a heading without one stays a plain `section-heading`.
 *
 * `items-baseline-last`: a wrapped heading ends on its last line, and the
 * `#` stands on that line's baseline, not beside the first.
 *
 * Hidden by opacity, not `hidden`: the link stays in the tab order and the
 * accessibility tree. The rules that show it outweigh the media query's
 * `opacity-0` by specificity, whatever order the CSS is emitted in.
 */
const props = defineProps<{ id: string; anchor: string }>()

const LABEL_DE = 'Link zu diesem Abschnitt'
const labelId = computed(() => `${props.id}-link-label`)
</script>

<template>
  <div class="group flex items-baseline-last gap-x-1.5">
    <h2 :id="id" class="section-heading min-w-0">
      <slot />
    </h2>
    <a
      :href="`#${anchor}`"
      :aria-labelledby="`${labelId} ${id}`"
      class="inline-flex min-w-6 shrink-0 justify-center rounded font-heading text-2xl font-normal text-ink-muted underline-offset-4 hover:underline hover:decoration-2 focus-visible:opacity-100 sm:text-3xl [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
    >
      <span aria-hidden="true">#</span>
      <span :id="labelId" class="sr-only">{{ LABEL_DE }}:</span>
    </a>
  </div>
</template>
