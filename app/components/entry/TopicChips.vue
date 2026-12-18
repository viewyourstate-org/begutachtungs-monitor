<script setup lang="ts">
import { normalizeTopics } from '#shared/utils/topics'
import { TOPIC_DE, topicButtonLabelDe, type TopicChip } from '~/utils/topics'

/**
 * Themen — the topics Parliament assigns a Ministerialentwurf, as tick
 * boxes in a list box's head (03.12.2026), on the Bund's list (in the
 * homepage's open list too until 10.12.2026). It replaced a select
 * „Thema" in the „Filter" panel: a tick box per topic lets a reader with
 * two concerns choose both, and the control stands at what it changes.
 *
 * WHY IT LOOKS LIKE THE LÄNDER CONTROL: it is the same kind of choice —
 * several of a dozen named things, read by a phone without hover — so it
 * takes the same grammar: one button that says what is chosen („Themen:
 * alle", „Themen: Bildung", „Themen: 2 gewählt"), drawn as a ticked chip
 * while something is, and a panel of the same `ToggleChip`s that opens IN
 * PLACE below it, edged by a rule on its left. A closed control never hides
 * a choice.
 *
 * ONE FORM, TWO STARTS (03.12.2026, `startOpen`). On the homepage the panel
 * starts open: it holds only the topics of the open drafts, a handful, each
 * with the rows it holds, and a reader should see what is there without a
 * press. On `/entwuerfe` it holds the period's twenty and starts closed.
 * The button is the same in both, so the control reads as one and a reader
 * can fold it away. Plain component state after that: nothing writes it to
 * the address or stores it, and every load starts from the default; the
 * server renders the start, so nothing jumps at hydration. Rejected: the
 * homepage's first form, the lead „Themen:" and the chips always open in
 * the line, without a button — it could not be folded, and on a phone it
 * took five lines above the first draft.
 *
 * WHERE IT DIFFERS from the Länder:
 *  - It NARROWS, where the Länder add. Several topics mean OR: a row stands
 *    if it carries any of them (`topicMatches`).
 *  - None ticked means all — not narrowed, like „Setzt EU-Recht um" off.
 *    So there is no „Alle Themen" chip and no select-all: ticking every
 *    topic is NOT the same as none, it drops the drafts Parliament has not
 *    tagged yet and every row that carries no topic.
 *  - It is not stored: the choice lives in the address alone (`?thema=`),
 *    no cookie. A stored narrowing would by default hide the drafts not
 *    tagged yet — the newest — and every Verordnungsentwurf.
 *
 * A chosen value the menu lacks is drawn as a ticked chip all the same
 * (`topicChipsFor`). Unavailable (without the Bund, under „Ohne Entwurf"),
 * the button is drawn dashed with its reason and opens nothing, as the
 * Länder button where no Land can join.
 */
const props = defineProps<{
  /** The tick boxes, in the menu's order (`topicChipsFor`). */
  options: readonly TopicChip[]
  /** The panel starts expanded (the homepage); closed by default (`/entwuerfe`). */
  startOpen?: boolean
  /** Why the control cannot be used here; the button is then dashed and opens nothing. */
  unavailable?: string | null
}>()

/** The chosen topics, in the menu's order. */
const chosen = defineModel<string[]>({ required: true })

const label = computed(() => topicButtonLabelDe(chosen.value))
</script>

<template>
  <!-- The button and its tick boxes are `ChoiceChips` (18.12.2026), shared
       with the route „Eingebracht als", so both speak one grammar; the
       order after a press is the menu's (`normalizeTopics`). -->
  <ChoiceChips
    v-model="chosen"
    :label="label"
    :group-label="TOPIC_DE.topics"
    :options="props.options"
    :order="normalizeTopics"
    :start-open="props.startOpen"
    :unavailable="props.unavailable"
  />
</template>
