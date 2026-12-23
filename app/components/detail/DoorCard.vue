<script setup lang="ts">
import { deadlineCardClass, deadlineTone, doorFristDe } from '~/utils/deadlines'
import type { DoorAction, PageDoor } from '~/utils/pageDoors'
import { compactHeadingOf, doorGroupActions } from '~/utils/pageDoors'

/**
 * Deadline, action and calendar welded into one card: a detail page's door,
 * the one place to act, in the same slot and shape on every detail page —
 * a draft of the Bund or a Land, a Vorlage, an Anliegen, an EU window. It
 * was `DraftDoorCard` until 05.12.2026, when the Anliegen's own door
 * (`AnliegenDoor`) became this card too: one component draws every door.
 * The page never places it: `DetailPage` draws the full card under the
 * state card, `DetailSection` the short one at the end of the door's
 * section, both from the same `PageDoor` (`app/utils/pageDoors.ts`).
 * `/workshop` places it itself (23.12.2026): it is no detail page, has no
 * chapters, and its one card is the whole of what one can do there.
 *
 * `door.frist`: the window has a Frist. Then the card is the countdown's
 * box — the list row's tone (`deadlineGroundClass`, shared with
 * `EntryState`) over the whole card, not a chip inside the heading, which
 * broke the sentence and read as bolted on. The words say the urgency, the
 * ground repeats it, so meaning never rides on colour alone. A window
 * without a Frist (the Regierungsvorlage's, an Ausschussantrag's, an
 * Anliegen's) has no urgency to tone, but it is still a door: it takes the
 * calm tone, the blue of a Frist not yet close, and brings its own heading
 * (`door.heading`). It was the white card until 15.11.2026, which by the
 * box grammar (`FactList`) means an instrument one operates, not a place to
 * act.
 *
 * ONE CARD PER WINDOW (20.11.2026). Where two windows are open at once —
 * a draft's Begutachtung and its Regierungsvorlage, two EU feedback
 * windows that close on different days — each gets its own card, stacked,
 * each with its own heading, tone and buttons, all solid. The tone is the
 * Frist's: a window without one on the urgency ground of another reads as
 * closing on the other's day, and a calendar button in a shared row reads
 * as belonging to both. `door.station` names the window in the heading
 * („Begutachtung · Noch 5 Tage · bis …") — only where a second card stands
 * beside it (`showStation`); alone, the page says which window it is.
 * Windows that close on the same day share a card, as they share a
 * countdown. Several actions in one window are one card, grouped by action
 * (`door.groups`: an Anliegen's Unterstützen and Stellungnahme, each under
 * its own quote, 15.11.2026). `docs/decisions/ui.md`, „One door card per
 * open window".
 *
 * `compact`: the door once more, at the end of the section where the
 * decision to file is made (04.12.2026, maintainer; for every door since
 * 05.12.2026, the ones without a Frist included). The same card, tone and
 * heading, with the buttons only — those of its section (`actions`): the
 * body (a quote, what to expect) and the calendar button were passed at the
 * top and explain the door rather than open it. Until then the second door
 * was the bare buttons, and for an afternoon the countdown as a line over
 * them, which read as loose text; in the card's box it reads as the same
 * door. Its heading is a paragraph in the heading's style, not an h2:
 * inside a chapter an h2 would break the outline and list the door twice as
 * a chapter.
 *
 * The full card's body, in order: the note, the gap, the page's own
 * sentences (the default slot: a Land's address, the RIS divergence of a
 * Frist), the institution's quote, what to expect; then the buttons, one
 * row, or one row per group under that group's quote.
 */
const props = defineProps<{
  door: PageDoor
  /** The door once more at the end of its section: heading and that section's buttons only. */
  compact?: boolean
  /** The buttons of the short card; the full card shows every action. */
  actions?: DoorAction[]
  /** A further card of a stack: closer under the one above. */
  stacked?: boolean
  /** Name the window before the heading: a second card stands beside this one. */
  showStation?: boolean
}>()

/* Decision and sign convention live in app/utils/deadlines.ts, next to
 * the other deadline rules and covered by tests — a flipped sign here would
 * tell a submitter the wrong date. The countdown, then the date it counts
 * to (`doorFristDe`); on the card one acts from, both belong together. */
/* A short card that carries one group of a grouped door takes that group's
   heading (`DoorGroup.heading`). */
const heading = computed(() =>
  (props.compact && props.actions ? compactHeadingOf(props.door, props.actions) : null) ??
  props.door.heading ??
  doorFristDe(props.door.deadline))

const doorClass = computed(() =>
  props.door.frist
    ? deadlineCardClass(deadlineTone(props.door.deadline, true))
    : deadlineCardClass('neutral'),
)

const shownActions = computed(() => props.actions ?? props.door.actions)
/* Groups only on the full card, and only those with a button. */
const groups = computed(() =>
  props.compact ? [] : (props.door.groups ?? []).filter((g) => doorGroupActions(props.door, g.key).length > 0))
const ics = computed(() => !props.compact && (props.door.icsLabel || (props.door.frist && props.door.deadline)) ? props.door.icsHref ?? null : null)
</script>

<template>
  <div class="rounded-xl border p-4" :class="[doorClass, stacked ? 'mt-3' : compact ? '' : 'mt-6']" :data-door="door.id">
    <!-- A heading, not a paragraph (18.09.2026): this is the only action
         the page offers, and for heading navigation it did not appear in
         the outline at all. On the short card a paragraph in the heading's
         style (see the header). -->
    <component :is="compact ? 'p' : 'h2'" class="font-sans text-base font-semibold text-ink">
      <template v-if="showStation && door.station">{{ door.station }} · </template>{{ heading }}
    </component>
    <template v-if="!compact">
      <p v-if="door.note" class="mt-2 text-sm text-ink-secondary">
        {{ door.note }}
      </p>
      <GapNote v-if="door.gap" :text="door.gap" class="mt-2 text-sm text-ink-secondary" />
      <slot />
      <SourceQuote v-if="door.quote" :text="door.quote.text" :source="door.quote.source" />
      <StatementExpectation v-if="door.expectation" :round="door.expectation" />
    </template>
    <!-- One row per group, each under its own quote: two quotes above one
         row of three buttons left the reader to pair them (15.11.2026). -->
    <template v-if="groups.length">
      <div v-for="(group, i) in groups" :key="group.key" :class="i > 0 ? 'mt-5' : ''">
        <SourceQuote v-if="group.quote" :text="group.quote.text" :source="group.quote.source" />
        <StatementExpectation v-if="group.expectation" :round="group.expectation" />
        <div class="mt-3 flex flex-wrap items-center gap-3">
          <DoorActions :actions="doorGroupActions(door, group.key)" />
        </div>
      </div>
    </template>
    <div v-else-if="shownActions.length || ics" class="mt-3 flex flex-wrap items-center gap-3">
      <DoorActions :actions="shownActions" />
      <UButton
        v-if="ics"
        :to="ics"
        external
        color="neutral"
        variant="outline"
        icon="i-lucide-calendar-plus"
        :ui="{ leadingIcon: 'size-4 text-ink-muted' }"
        class="min-h-target"
      >
        {{ door.icsLabel ?? 'Frist in den Kalender (.ics)' }}
      </UButton>
    </div>
  </div>
</template>
