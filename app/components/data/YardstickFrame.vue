<script lang="ts">
/** A yardstick as `DataSection` takes it: a quoted text with its source, our own sentence with the page that explains it, or our sentence alone. */
export interface Yardstick {
  text: string
  /** The link's words: the source's citation, or „Rechtslage"; absent where nothing is linked. */
  source?: string
  /** A text outside the site, quoted. */
  href?: string
  /** A page of the site that explains the position; the text is then ours and not quoted. */
  to?: string
  /** The words that make a quoted fragment a sentence („Der Nationalrat hat … ersucht,"). */
  lead?: string
}
</script>

<script setup lang="ts">
/**
 * The yardstick a section counts or checks against, in the words of the
 * body that set it (29.11.2026, maintainer, option A of three; on
 * `/zahlen` first, as `ZahlenMassstab`, then on `/genauigkeit` for what
 * each comparison is checked against). Until then it stood as
 * `SourceQuote`, the small muted line of a door card's fine print, and read
 * as a footnote, though the whole section is measured against it
 * (`docs/decisions/framing.md`, „A figure or a mark may be set against a
 * yardstick only if an official body set it").
 *
 * In the grey frame, the box of facts to consult (`docs/decisions/ui.md`,
 * „A box says what one does with it"). Its name in the style of a fact's
 * name in a frame (`FactList`: medium weight, no small capitals, which were
 * a third heading style): „Maßstab", and the source at the right end of
 * that line, blue, linked to where it can be read (maintainer, 29.11.2026).
 * The text at body size in ink, because it is what the figures are held
 * to. No rule on the left: on this site that rule means help (`TermNote`).
 *
 * Three kinds of source. A text of the body that set the yardstick
 * (`href`, outside the site, quoted: the Verordnung, the Entschließung).
 * Our own sentence on the legal position and the page that explains it
 * (`to`, unquoted, the link with „→" as a way on within the site). Or no
 * link at all, where our sentence says what it is checked against. A claim
 * that no text sets a general yardstick links what was read: a claim of
 * absence carries what was searched (`docs/decisions/framing.md`).
 *
 * No outer margin: `DataSection` sets it where the frame stands.
 * `SourceQuote` stays what it is for the door cards.
 *
 * `compact` (29.11.2026, maintainer): the form a check takes where it is
 * not the page's subject, inside another frame (`CountedCheck` on a draft's
 * page). One rule for every such check: a CLOSED `Disclosure` whose summary
 * is „Maßstab", in the size and tone of „Die Stelle im Wortlaut"; inside,
 * the yardstick as above (the lead and the quotation with the source
 * linked, or our own sentence) and, where given, `link`: the way to the
 * place that counts the check. No frame: a grey frame inside a grey frame
 * was the weight of the section's own facts. `/zahlen` renders the open
 * frame as before. Generic: nothing in it knows which check it shows.
 */
const props = defineProps<{
  yardstick: Yardstick
  /** The closed fold instead of the open frame. */
  compact?: boolean
  /** With `compact`: the way on, inside the fold, after the yardstick („Alle Vorlagen: … →"). */
  link?: { to: string; text: string }
}>()

/* Only a text of the body that set the yardstick is quoted; our own sentence (with `to`, or alone) is not. */
const quoted = computed(() => Boolean(props.yardstick.href))
</script>

<template>
  <Disclosure v-if="compact" size="sm" tone="secondary">
    <template #summary>Maßstab</template>
    <figure class="mt-1 pb-1 text-sm text-ink">
      <!-- The lead is ours, the quotation theirs; the source under it. -->
      <p>
        <template v-if="yardstick.lead">{{ yardstick.lead }}{{ ' ' }}</template><template v-if="quoted">„{{ yardstick.text }}“</template><template v-else>{{ yardstick.text }}</template>
      </p>
      <figcaption v-if="yardstick.href || yardstick.to" class="mt-1">
        <NuxtLink v-if="yardstick.to" :to="yardstick.to" class="link-quiet">{{ yardstick.source }} →</NuxtLink>
        <ExternalLink v-else :href="yardstick.href!" class="link-quiet">{{ yardstick.source }}</ExternalLink>
      </figcaption>
    </figure>
    <p v-if="link" class="mt-2 pb-1 text-sm">
      <NuxtLink :to="link.to" class="link-quiet">{{ link.text }} →</NuxtLink>
    </p>
  </Disclosure>
  <figure v-else :class="compact ? '' : 'rounded-xl border border-hairline bg-frame px-4 py-3'">
    <!-- The name left, the source right on the same line, in blue: the
         head row of the state card (`ProcedureCard`), but in regular
         weight: the frame is apparatus, and its quote leads (maintainer,
         11.12.2026, docs/decisions/ui.md). The source is a text a reader
         can open and read, not a credit, so `link-quiet`, not the muted
         ink of a credit line; it wraps under the name on a phone. -->
    <figcaption class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
      <span class="font-medium text-ink">Maßstab</span>
      <NuxtLink v-if="yardstick.to" :to="yardstick.to" class="tap-target link-quiet">{{ yardstick.source }} →</NuxtLink>
      <ExternalLink v-else-if="yardstick.href" :href="yardstick.href" class="tap-target link-quiet">{{ yardstick.source }}</ExternalLink>
    </figcaption>
    <!-- The lead is ours, the quotation theirs: only the second is the blockquote. -->
    <div :class="compact ? 'mt-0.5 text-sm text-ink' : 'mt-1.5 leading-relaxed text-ink'">
      <!-- The space as an expression: Vue drops a trailing space inside a template. -->
      <template v-if="yardstick.lead">{{ yardstick.lead }}{{ ' ' }}</template><blockquote v-if="quoted" class="inline">„{{ yardstick.text }}“</blockquote><template v-else>{{ yardstick.text }}</template>
    </div>
  </figure>
</template>
