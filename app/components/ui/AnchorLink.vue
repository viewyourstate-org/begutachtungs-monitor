<script setup lang="ts">
/**
 * The `#` link to an anchor on the page: beside a chapter head
 * (`SectionHeading`, 02.12.2026) and at each § of a comparison
 * (`DiffUnitFold`, 19.12.2026). One piece, so the two behave alike.
 *
 * The usual idiom (GitHub, MDN). Muted ink; where the device can hover it
 * appears only while the pointer is on its row (the nearest
 * `group/anchor`) or the link has the keyboard's focus (maintainer,
 * 02.12.2026: visible at rest it was too dominant beside every chapter
 * head, and a lighter grey would break the 7:1 text contrast). A device
 * without hover shows it always: there the hidden link could never be
 * found, and a phone is where a link is shared most. Hover answers with
 * every link's 2 px underline, no blue. No `title`: help is never a
 * tooltip (ui.md).
 *
 * A plain link, no copy-to-clipboard. The browser already copies, shares
 * and bookmarks a link (a long press, a right click); a copy button would
 * need a status message and still hide the address.
 *
 * Hidden by opacity, not `hidden`: the link stays in the tab order and the
 * accessibility tree. The rules that show it outweigh the media query's
 * `opacity-0` by specificity, whatever order the CSS is emitted in.
 *
 * Size, face and the accessible name come from the caller (attributes
 * fall through); the default slot takes a visually hidden label.
 */
defineProps<{ anchor: string }>()
</script>

<template>
  <a
    :href="`#${anchor}`"
    class="inline-flex shrink-0 justify-center rounded text-ink-muted underline-offset-4 hover:underline hover:decoration-2 focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/anchor:opacity-100"
  >
    <span aria-hidden="true">#</span>
    <slot />
  </a>
</template>
