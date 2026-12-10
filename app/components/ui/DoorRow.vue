<script setup lang="ts">
import type { DoorStatus } from '~/utils/doors'

/**
 * One row that leads to a list or a page and says what stands behind it
 * (16.11.2026, the homepage's doors; a component since 10.12.2026). Today:
 * the homepage's five rows, one per header item, and the door „Stellung
 * nehmen im Parlament" on `/bund`.
 *
 * The label is the way in, in blue — „you can do something here" —, beside
 * it what stands behind it, in the words of the list it leads to, or the
 * loading words, or the gap sentence; a note under it where the label
 * needs one. No tiles, no icons: a row of the list grammar, divided by the
 * hairline. THE ROW'S HEAD IS THE TARGET (16.11.2026), with one `<a>`: the
 * label's link is stretched by its `::after` over the block of label,
 * count, note and notes (`relative` on that block), so they lie under it
 * while the link's name stays the label — they are read as what they are,
 * not as a link's name. Hovering there underlines the label, the site's
 * one hover state; a bare row takes no ground (main.css, „naked
 * bar/label: text only"); focus rings the label (`:focus-visible`). The
 * notes are text only. `py-3` around a `text-lg` line is 52 px, above
 * `min-h-target`. Each row is bounded by a hairline above and below
 * (maintainer, 16.11.2026): the caller adds the one above (`border-t`)
 * where no row stands before it.
 *
 * THE DEFAULT SLOT (11.12.2026): what stands under the head and carries
 * links of its own — on the homepage the Bund's topics line and a level's
 * box with the first row of its list. It lies OUTSIDE the stretched block,
 * not above it by `z-10`: a link in it is no `<a>` in an `<a>`, every one
 * is clickable where it is drawn, the tab order follows the page (label,
 * then the slot's links top down), and a click beside them in the slot
 * (a column label, the box's edge) leads nowhere rather than to the
 * level, which a row of the box beside it would contradict. Without the
 * slot the row is what it was: the block is the whole row.
 *
 * `labelTag` (10.12.2026): the label is a heading where the row is a part
 * of the page's outline (a level's page, under its section's h2: `h3`;
 * the homepage's levels, `h2` since 11.12.2026, when each began to carry a
 * box whose rows are `h3`); `p` where the rows are a list of ways in, not
 * of sections.
 */
withDefaults(defineProps<{
  label: string
  href: string
  note?: string | null
  status: DoorStatus
  /** The element of the label: a heading where the row is part of the outline, `p` where it is not. */
  labelTag: 'h2' | 'h3' | 'h4' | 'h5' | 'p'
}>(), { note: null })
</script>

<template>
  <li class="border-b border-hairline">
    <div class="group relative py-3">
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <!-- `font-sans`: a row's label wears the UI face at every level, an
             `h2` too (main.css, „a box title is an h2 in the outline but
             wears the sub-heading's sans"). -->
        <component :is="labelTag" class="font-sans text-lg font-semibold">
          <NuxtLink :to="href" class="link-quiet after:absolute after:inset-0 group-hover:underline group-hover:decoration-2">
            {{ label }}
          </NuxtLink>
        </component>
        <!-- No „→" on the row (16.11.2026; tried at the row's end and at the
             label within the hour): blue, bold, the hover's underline and the
             lines around the row already say it leads somewhere, and a fifth
             sign was decoration. The status has the right end. -->
        <div class="ml-auto flex items-center">
          <GapNote v-if="status.kind === 'failed'" :text="status.text" class="text-sm text-ink-muted" />
          <p v-else-if="status.kind === 'loading'" class="text-sm text-ink-muted">
            {{ status.text }}
          </p>
          <!-- Something is open: the list rows' chip, in the calm blue of a
               Frist not yet close (16.11.2026, `EntryState`) — the same
               statement as „Stellungnahme möglich" in a row, so the same sign,
               and all doors end alike. One line: there is one fact. Part of
               the row's link, no target of its own. „Derzeit kein …" and a
               count of what became of something stay plain text: nothing to
               act on. -->
          <EntryState
            v-else-if="status.open && status.text"
            :state="{ label: status.text, detail: null, tone: 'neutral', actionable: true }"
          />
          <p v-else-if="status.text" class="text-sm tabular-nums text-ink-secondary">
            {{ status.text }}
          </p>
        </div>
      </div>
      <p v-if="note" class="mt-1 text-sm text-ink-secondary">
        {{ note }}
      </p>
      <template v-if="status.kind === 'answered'">
        <GapNote v-for="n in status.notes" :key="n" :text="n" class="mt-1 text-sm text-ink-muted" />
      </template>
    </div>
    <div v-if="$slots.default" class="pb-3">
      <slot />
    </div>
  </li>
</template>
