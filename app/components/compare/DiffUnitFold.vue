<script setup lang="ts">
/**
 * One § of a text comparison with its two controls (19.12.2026), the same
 * at the § comparison (`LawDiffSection`), the Textgegenüberstellung
 * (`TextComparisonSection`) and a Land's (`LandLawDiffSection`): one
 * component, so the three stay identical. Modelled on a GitHub review:
 *
 *   - the header is a button that folds the § — „do I want to see this
 *     now?" — chevron, designation and name, `aria-expanded`. Transient
 *     (`useUnitFolds`): a reload shows the default again;
 *   - „Gelesen", a checkbox — „have I read this?" Ticking closes the §,
 *     and the mark stays in the reader's browser (`app/utils/readMarks.ts`);
 *     a read § starts closed, and opening it keeps the mark.
 *
 * Two controls, because closing a § that does not concern the reader must
 * not claim it was read. „Zitieren" stands between them, in the place it
 * had at the row's right edge.
 *
 * NOT a <details>/<summary>, the disclosure idiom everywhere else on these
 * rows (`Disclosure`, the „unverändert" lines): a <summary> may hold no
 * interactive content, and this header holds two controls besides the
 * toggle. The header is the toggle button and its neighbours, as in
 * `DiffGroup`.
 *
 * CLOSED, the row stays one line that still says something: the
 * designation, the change's pill as `DiffBody` prints it, and the box. So a
 * list of closed §§ still shows where the changes are. Open, the pill
 * stands where it always stood, in the body.
 *
 * THE BODY STAYS IN THE PAGE when closed, as `hidden="until-found"`: the
 * browser's find-in-page (Chrome, Edge, newer Firefox) still finds its
 * text and fires `beforematch`, which opens the § (the mark is kept).
 * Tailwind's preflight leaves `[hidden='until-found']` alone, so the
 * browser's own `content-visibility: hidden` applies, not `display: none`.
 * A browser without it reads the attribute as plain `hidden`: the text is
 * not found there, as in any closed fold. Set with `.attr`: as a DOM
 * property Vue would write `el.hidden = 'until-found'`, which only browsers
 * that know the value keep as a string. The server renders every § open
 * and unread — the marks are the reader's browser's, read after mount — so
 * the first client render matches and the read §§ close a moment later.
 */
import { BADGE_CLASS, PILL_CLASS, type DiffBadge } from '~/utils/diffBadges'
import { READ_MARKS_DE } from '~/utils/readMarks'
import { UNIT_FOLDS } from '~/composables/useUnitFolds'

const props = withDefaults(
  defineProps<{
    /** The unit within its section, for the transient fold. */
    foldKey: string
    /** The unit as shown, with its text, for the mark (`readFingerprint`). */
    fingerprint: string
    /** What the unit is called, for the checkbox's accessible name: „§ 6 Erweiterte Gefahrenerforschung". */
    subject: string
    /** The pill the closed row shows; none where the § prints no change of its own. */
    badge?: DiffBadge | null
    badgeLabel?: string
    as?: 'div' | 'section'
  }>(),
  { badge: null, badgeLabel: '', as: 'div' },
)

const folds = inject(UNIT_FOLDS)!
const bodyId = useId()

const open = computed(() => folds.isOpen(props.foldKey, props.fingerprint))
const read = computed(() => folds.isRead(props.fingerprint))

function onRead(event: Event) {
  folds.setRead(props.foldKey, props.fingerprint, (event.target as HTMLInputElement).checked)
}
</script>

<template>
  <component :is="as" class="border-b border-hairline px-4 py-3 last:border-b-0">
    <!-- Every control centred on the first line (`h-5`, the line of
         `text-sm`) and kept there when the name wraps; each overhangs the
         row by `-my-2`, the `tap-target` move, so the target height adds
         nothing to a closed row. -->
    <div class="flex items-start gap-x-3 text-sm" :class="open && 'mb-1'">
      <!-- The disclosure's hover grammar (`Disclosure`): ground over its
           hit area, rounded, bled out with -mx. -->
      <button
        type="button"
        class="-mx-2 -my-2 flex min-h-target min-w-0 flex-1 items-start gap-2 rounded px-2 py-2 text-left hover:bg-hover"
        :aria-expanded="open"
        :aria-controls="bodyId"
        @click="folds.toggle(foldKey, fingerprint)"
      >
        <UIcon
          name="i-lucide-chevron-down"
          class="mt-0.5 size-4 shrink-0 text-ink-muted transition-transform"
          :class="{ 'rotate-180': open }"
          aria-hidden="true"
        />
        <span class="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
          <slot name="line" />
          <span v-if="!open && badge" :class="[PILL_CLASS, BADGE_CLASS[badge]]">{{ badgeLabel }}</span>
        </span>
      </button>
      <span v-if="$slots.cite" class="flex h-5 shrink-0 items-center">
        <slot name="cite" />
      </span>
      <!-- A native checkbox, drawn as the site's other on/off controls are:
           a box, ticked when on, both icons one width (`ToggleChip`,
           `DiffToolbar`). Ink, never blue: selection is ink. The input is
           visually hidden and keeps its semantics; its focus ring is drawn
           on the label, which is the visible control. -->
      <span class="flex h-5 shrink-0 items-center">
        <label class="-mr-2 -my-2 flex min-h-target cursor-pointer items-center gap-1 rounded px-2 text-xs font-medium text-ink-secondary hover:bg-hover has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
          <input type="checkbox" class="sr-only" :checked="read" @change="onRead">
          <UIcon :name="read ? 'i-lucide-square-check' : 'i-lucide-square'" class="size-4 shrink-0 text-ink" aria-hidden="true" />
          {{ READ_MARKS_DE.label }}<span class="sr-only">{{ READ_MARKS_DE.subject(subject) }}</span>
        </label>
      </span>
    </div>
    <div :id="bodyId" :hidden.attr="open ? undefined : 'until-found'" @beforematch="folds.reveal(foldKey)">
      <slot />
    </div>
  </component>
</template>
