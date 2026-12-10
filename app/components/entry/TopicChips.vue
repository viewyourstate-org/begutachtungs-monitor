<script setup lang="ts">
import { formatNumberDe } from '#shared/utils/format'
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

/* The start only: a press after that is the reader's, never written back. */
const expanded = ref(props.startOpen ?? false)
const panelId = useId()

const label = computed(() => topicButtonLabelDe(chosen.value))

function toggle(value: string): void {
  chosen.value = chosen.value.includes(value)
    ? chosen.value.filter((v) => v !== value)
    : normalizeTopics([...chosen.value, value])
}
</script>

<template>
  <div class="flex min-w-0 flex-wrap items-center gap-2">
    <!-- The grammar of the lists' Länder button (until 10.12.2026): a
         ticked chip while a topic is chosen, an outline while none is. The label truncates
         where a long topic does not fit a 320 px line; the text stays whole
         in the button, so its name is the full value. -->
    <UButton
      color="neutral"
      :variant="chosen.length && !props.unavailable ? 'subtle' : 'outline'"
      class="min-w-0 max-w-full shrink"
      :class="props.unavailable ? 'cursor-not-allowed outline-1 outline-dashed -outline-offset-1 outline-baseline bg-page text-ink-muted ring-0 hover:bg-page' : chosen.length && 'ring-ink'"
      :aria-expanded="props.unavailable ? undefined : expanded"
      :aria-controls="props.unavailable ? undefined : panelId"
      :aria-disabled="props.unavailable ? true : undefined"
      :title="props.unavailable ?? undefined"
      @click="props.unavailable || (expanded = !expanded)"
    >
      <span class="min-w-0 truncate">{{ label }}</span>
      <span v-if="props.unavailable" class="sr-only">({{ props.unavailable }})</span>
      <UIcon
        v-else
        name="i-lucide-chevron-down"
        class="size-4 shrink-0 text-ink-muted transition-transform"
        :class="expanded && 'rotate-180'"
        aria-hidden="true"
      />
    </UButton>
    <div
      v-if="expanded && !props.unavailable"
      :id="panelId"
      role="group"
      :aria-label="TOPIC_DE.topics"
      class="flex basis-full flex-wrap items-center gap-2 border-l-2 border-baseline pl-3"
    >
      <!-- A chip is never wider than its line (03.12.2026): the longest
           topic, „Innovation, Technologie und Forschung", is 316 px wide and
           ran out of the box at 320 px, cut off at its edge. It shrinks to
           the line and its name wraps; the count keeps to the name's last
           word. `ToggleChip` itself stays `shrink-0` for every other chip. -->
      <ToggleChip
        v-for="o in props.options"
        :key="o.value"
        :pressed="chosen.includes(o.value)"
        class="max-w-full shrink text-left"
        @toggle="toggle(o.value)"
      >
        <span class="min-w-0">{{ o.label }}<template v-if="o.count !== undefined">&nbsp;<span class="tabular-nums">{{ formatNumberDe(o.count) }}</span></template></span>
      </ToggleChip>
    </div>
  </div>
</template>
