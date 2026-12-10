<script setup lang="ts">
import type { DoorStatus } from '~/utils/doors'

/**
 * One row of the homepage's doors (16.11.2026; a component since
 * 10.12.2026, when „Was daraus wurde" took the same row for the EU's acts).
 *
 * The label is the way in, in blue — „you can do something here" —, beside
 * it what stands behind it, in the words of the list it leads to, or the
 * loading words, or the gap sentence; a note under it where the label
 * needs one. No tiles, no icons: a row of the list grammar, divided by the
 * hairline. THE WHOLE ROW IS THE TARGET (16.11.2026), with one `<a>`: the
 * label's link is stretched over the row by its `::after` (`relative` on
 * the item), so the count, the note and a gap sentence lie under it while
 * the link's name stays the label — they are read as what they are, not as
 * a link's name. Hovering anywhere underlines the label, the site's one
 * hover state; a bare row takes no ground (main.css, „naked bar/label:
 * text only"); focus rings the label (`:focus-visible`). The notes are text
 * only today; a link in one would need `relative z-10` to stay above the
 * stretched one. `py-3` around a `text-lg` line is 52 px, above
 * `min-h-target`. Each row is bounded by a hairline above and below
 * (maintainer, 16.11.2026): the caller adds the one above (`border-t`)
 * where no row stands before it.
 *
 * `labelTag` (10.12.2026): the label is a heading on the homepage, where
 * each door opens a part of the page's outline; a row that stands under a
 * list page's lede passes `p`, so the page's outline stays its lists'. The
 * homepage's grid passes `p` too since 10.12.2026: there the level and the
 * question are the headings, and a door is a row under them.
 *
 * `compact` (10.12.2026): the homepage's grid sets two columns of rows side
 * by side, about 400 px each at 1,280 px, and a label runs to „Ein Anliegen
 * an das Parlament unterstützen oder Stellung nehmen". So the label at body
 * size and the status on its own line under it, at every width, rather than
 * beside the label, where it would wrap to the right edge on some rows and
 * not on others. A status that is empty leaves no line.
 */
withDefaults(defineProps<{
  label: string
  href: string
  note?: string | null
  status: DoorStatus
  /** The element of the label: a heading on the homepage, `p` where the row is no part of the outline. */
  labelTag?: 'h3' | 'h4' | 'h5' | 'p'
  /** A denser row: the label at body size, the status under it. */
  compact?: boolean
}>(), { note: null, labelTag: 'h4', compact: false })
</script>

<template>
  <li class="group relative border-b border-hairline py-3">
    <div :class="compact ? 'flex flex-col items-start gap-y-1.5' : 'flex flex-wrap items-center justify-between gap-x-4 gap-y-1'">
      <component :is="labelTag" :class="compact ? 'text-base font-semibold' : 'text-lg font-semibold'">
        <NuxtLink :to="href" class="link-quiet after:absolute after:inset-0 group-hover:underline group-hover:decoration-2">
          {{ label }}
        </NuxtLink>
      </component>
      <!-- No „→" on the row (16.11.2026; tried at the row's end and at the
           label within the hour): blue, bold, the hover's underline and the
           lines around the row already say it leads somewhere, and a fifth
           sign was decoration. The status has the right end. -->
      <div v-if="status.kind !== 'answered' || status.text" :class="compact ? 'flex items-center' : 'ml-auto flex items-center'">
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
  </li>
</template>
