<script setup lang="ts">
import { formatNumberDe } from '#shared/utils/format'
import type { ChoiceOption } from '~/utils/choiceChips'

/**
 * One button that names its question and what is chosen, and opens its
 * tick boxes in place below it (03.12.2026 for „Themen", shared since
 * 18.12.2026 with „Eingebracht von"). The grammar, in one place
 * so two controls of one panel speak it alike:
 *
 *  - the button says the question and the choice (`choiceButtonLabelDe`):
 *    „Themen: alle", „Themen: Bildung", „Themen: 2 gewählt"; drawn as a
 *    ticked chip while something is chosen, an outline while nothing is;
 *    a closed control never hides a choice;
 *  - pressed, a panel of `ToggleChip`s opens IN PLACE below it, edged by a
 *    rule on its left; several ticked mean OR, none narrows nothing, so
 *    there is no „alle" chip and no select-all;
 *  - an option that cannot apply stands disabled and names its short
 *    reason after its label, in text (the house rule for options); one that
 *    is ticked stays pressable, so a choice a link brought can always be
 *    taken back here (18.12.2026), and once unticked it is the disabled
 *    option;
 *  - unavailable as a whole, the button is dashed with its reason and opens
 *    nothing.
 *
 * Plain component state for open and closed: nothing stores it, and the
 * server renders the start (`startOpen`), so nothing jumps at hydration.
 */
const props = defineProps<{
  /** What the closed button says (`choiceButtonLabelDe`). */
  label: string
  /** The panel's name for a screen reader: the question. */
  groupLabel: string
  /** The tick boxes, in their order. */
  options: readonly ChoiceOption[]
  /** The values in their order after a press (default: the options' order). */
  order?: (values: string[]) => string[]
  /** The panel starts expanded; closed by default. */
  startOpen?: boolean
  /** Why the control cannot be used here; the button is then dashed and opens nothing. */
  unavailable?: string | null
  /** The label wraps inside the button instead of being cut with „…" (18.12.2026, „Eingebracht von", whose label is written out). */
  wrapLabel?: boolean
}>()

/** The chosen values, in their order. */
const chosen = defineModel<string[]>({ required: true })

/* The start only: a press after that is the reader's, never written back. */
const expanded = ref(props.startOpen ?? false)
const panelId = useId()

function toggle(value: string): void {
  if (chosen.value.includes(value)) {
    chosen.value = chosen.value.filter((v) => v !== value)
    return
  }
  const next = [...chosen.value, value]
  chosen.value = props.order ? props.order(next) : props.options.map((o) => o.value).filter((v) => next.includes(v))
}
</script>

<template>
  <div class="flex min-w-0 flex-wrap items-center gap-2">
    <!-- A ticked chip while something is chosen, an outline while nothing
         is. The label truncates where a long value does not fit a 320 px
         line; the text stays whole in the button, so its name is the full
         value. -->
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
      <span class="min-w-0" :class="props.wrapLabel ? 'whitespace-normal text-left' : 'truncate'">{{ props.label }}</span>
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
      :aria-label="props.groupLabel"
      class="flex basis-full flex-wrap items-center gap-2 border-l-2 border-baseline pl-3"
    >
      <!-- A chip is never wider than its line (03.12.2026): the longest
           topic, „Innovation, Technologie und Forschung", is 316 px wide and
           ran out of the box at 320 px, cut off at its edge. It shrinks to
           the line and its name wraps; the count keeps to the name's last
           word. `ToggleChip` itself stays `shrink-0` for every other chip.
           A disabled option says its reason after its label, in text,
           read once: by `ToggleChip`'s own text while it is disabled, by
           this text while a ticked one stays pressable to untick. A hint
           (18.12.2026, „Eingebracht von") is a muted second line: what the
           option holds in other words, „Klubs" over „Initiativanträge". -->
      <ToggleChip
        v-for="o in props.options"
        :key="o.value"
        :pressed="chosen.includes(o.value)"
        :unavailable="chosen.includes(o.value) ? null : (o.reason ?? null)"
        class="max-w-full shrink text-left"
        @toggle="toggle(o.value)"
      >
        <span class="min-w-0"><span>{{ o.label }}<span v-if="o.reason" :aria-hidden="chosen.includes(o.value) ? undefined : 'true'"> – {{ o.reason }}</span><template v-if="o.count !== undefined">&nbsp;<span class="tabular-nums">{{ formatNumberDe(o.count) }}</span></template></span><span v-if="o.hint" class="block text-xs font-normal text-ink-muted"><span class="sr-only">, </span>{{ o.hint }}</span></span>
      </ToggleChip>
    </div>
  </div>
</template>
