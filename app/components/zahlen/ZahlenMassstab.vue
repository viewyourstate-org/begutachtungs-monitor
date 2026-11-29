<script setup lang="ts">
/**
 * The yardstick a section of `/zahlen` counts against, in the words of the
 * body that set it (29.11.2026, maintainer, option A of three). Until then
 * it stood as `SourceQuote`, the small muted line of a door card's fine
 * print, and read as a footnote, though the whole section is measured
 * against it (`docs/decisions/framing.md`, „A figure or a mark may be set
 * against a yardstick only if an official body set it").
 *
 * In the grey frame, the box of facts to consult
 * (`docs/decisions/ui.md`, „A box says what one does with it"). Its name in
 * the style of a fact's name in a frame (`FactList`: medium weight, no
 * small capitals, which were a third heading style): „Maßstab", and the
 * source at the right end of that line, blue, linked to where it can be
 * read (maintainer, 29.11.2026; muted after a middle dot before). The quotation at
 * body size in ink, because it is the text the figures are held to. No
 * rule on the left: on this site that rule means help (`TermNote`).
 *
 * Two kinds of source. A text of the body that set the yardstick (`href`,
 * outside the site, quoted: the Verordnung, the Entschließung). Or, where
 * the yardstick is no single text, our own sentence on the legal position
 * and the page that explains it (`to`, unquoted, the link with „→" as a
 * way on within the site: the Begutachtung itself, whose basis is
 * circulars of the Verfassungsdienst, 29.11.2026). Or no link at all,
 * where no text sets a yardstick and our sentence says so, naming what was
 * read (the Vorlage's timing, 29.11.2026): a claim of absence carries what
 * was searched (`docs/decisions/framing.md`).
 *
 * `lead` carries the words that make a quoted fragment a sentence („Der
 * Nationalrat hat … ersucht,"); without it the quotation stands alone.
 * `SourceQuote` stays what it is for the door cards.
 */
const props = withDefaults(defineProps<{
  text: string
  /** The link's words: the source's citation, or „Rechtslage"; absent where nothing is linked. */
  source?: string
  /** A text outside the site, quoted. */
  href?: string
  /** A page of the site that explains the position; the text is then ours and not quoted. */
  to?: string
  lead?: string
}>(), { source: undefined, href: undefined, to: undefined, lead: undefined })

/* Only a text of the body that set the yardstick is quoted; our own sentence (with `to`, or alone where no text sets one) is not. */
const quoted = computed(() => Boolean(props.href))
</script>

<template>
  <figure class="mt-4 rounded-xl border border-hairline bg-frame px-4 py-3">
    <!-- The name left, the source right on the same line, in blue: the
         head row of the state card (`ProcedureCard`). The source is a text
         a reader can open and read, not a credit, so `link-quiet`, not the
         muted ink of a credit line; it wraps under the name on a phone. -->
    <figcaption class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
      <span class="font-medium text-ink">Maßstab</span>
      <NuxtLink v-if="to" :to="to" class="tap-target font-medium link-quiet">{{ source }} →</NuxtLink>
      <ExternalLink v-else-if="href" :href="href" class="tap-target font-medium link-quiet">{{ source }}</ExternalLink>
    </figcaption>
    <!-- The lead is ours, the quotation theirs: only the second is the blockquote. -->
    <div class="mt-1.5 leading-relaxed text-ink">
      <!-- The space as an expression: Vue drops a trailing space inside a template. -->
      <template v-if="lead">{{ lead }}{{ ' ' }}</template><blockquote v-if="quoted" class="inline">„{{ text }}“</blockquote><template v-else>{{ text }}</template>
    </div>
  </figure>
</template>
