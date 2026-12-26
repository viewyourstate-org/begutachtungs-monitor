<script setup lang="ts">
/**
 * One § of a text comparison with its two controls (maintainer), the same
 * at the § comparison (`LawDiffSection`), the Textgegenüberstellung
 * (`TextComparisonSection`) and a Land's (`LandLawDiffSection`): one
 * component, so the three stay identical. Modelled on a GitHub review:
 *
 *   - the header is a button that folds the § — „do I want to see this
 *     now?" — chevron and designation, `aria-expanded`. Transient
 *     (`useUnitFolds`): a reload shows the default again;
 *   - a `#` link to the § right after its designation (`AnchorLink`, the
 *     chapter heads' idiom; `unitAnchors.ts` for the id), so a reader can
 *     send one § to someone; a link to it lands on it open
 *     (`useUnitAnchors`);
 *   - „Gelesen", a checkbox — „have I read this?" Ticking closes the §,
 *     and the mark stays in the reader's browser (`app/utils/readMarks.ts`);
 *     a read § starts closed, and opening it keeps the mark.
 *
 * Two controls, because closing a § that does not concern the reader must
 * not claim it was read; for the same reason only the tick is remembered,
 * never a fold. „Zitieren" stands between them, in the place it
 * had at the row's right edge.
 *
 * NOT a <details>/<summary>, the disclosure idiom everywhere else on these
 * rows (`Disclosure`, the „unverändert" lines): a <summary> may hold no
 * interactive content, and this header holds two controls besides the
 * toggle. The header is the toggle button and its neighbours, as in
 * `DiffGroup`.
 *
 * CLOSED, the row still says something: the designation, the name, the
 * change's pill as `DiffBody` prints it, and the box. So a list of closed
 * §§ still shows where the changes are. Open, the pill stands where it
 * always stood, in the body. Beside it the check's pill the body prints
 * („nicht geprüft", „nicht bestätigt": `check`), and for a § withheld
 * whole, which prints no change, the group header's „nicht gezeigt"
 * (`withheld`): a closed row must not fall silent about what the open one
 * says it could not show or check (CLAUDE.md, 19.12.2026, the branch's
 * review; until then the closed row showed the change's pill alone).
 *
 * THE HEADER ON A NARROW ROW (19.12.2026, maintainer): the controls keep
 * line 1 — chevron, designation, `#`, then „Zitieren" and „Gelesen" at the
 * right — and the name takes line 2 at full width, past the chevron, with
 * the closed pill after it. Beside the two controls a name had 161 px at a
 * 390 px phone and ran to seven lines („§ 53b Ermittlung der förderbaren
 * Betreuungszeiten …", Salzburg LGBl. 31/2026); on line 2 it has 300 px
 * and three. A row without a name keeps one line while open; closed, its
 * pill takes line 2 too: at a phone the controls (179 px), the chevron and
 * designation (63 px for „§ 53b") and the `#` (36 px) leave some 50 px of
 * the row's 324, too few for a pill.
 *
 * From a row of 36rem on (the row's content box, a container query, not
 * the window's: the row sits in a column whose width the window does not
 * tell) designation, name, `#` and the closed pill are one running text
 * beside the controls, and a line that wraps starts under the designation
 * (maintainer, 19.12.2026; until then the name stood in a column of its
 * own, and its wrapped lines and the closed pill began under the name). At
 * 36rem that text keeps about 360 px beside the controls: two lines for
 * the longest names measured. Narrower, the long names run to four lines
 * and more. A desktop row is 734 px.
 *
 * THE NAME OUTSIDE THE BUTTON, and still part of it. The `#` link stands
 * between designation and name, and nothing interactive may stand inside a
 * button, so the button holds chevron and designation, and its accessible
 * name is the designation, the name's own text and, while closed, the
 * pills (`aria-labelledby`): „§ 6 Erweiterte Gefahrenerforschung geändert".
 * Not the name's whole line, which holds the `#` link („Link zu § 6 …")
 * and read the § twice. Whether a name or a designation is there is asked
 * in the render (`hasSlot`), never in a computed: slots are not reactive
 * in a production build, and a name that comes later (the § comparison's
 * names arrive by a lazy request, `paraTitles`) stayed unseen. Its target is the whole
 * header: the button's `::after` covers it, the stretched-link idiom
 * (`DoorRow`, `EuRail`), so a press on the name folds the § with no script
 * and no second control; the `#` and the controls stand above it
 * (`relative`). The overlay also draws the hover ground — over its hit
 * area, rounded, bled out by 8 px, the disclosure's grammar (`Disclosure`)
 * — and the focus ring (`focus-ring-off` on the button itself). Its height
 * at a one-line row is the target height: 36 px for a fine pointer, 44 px
 * for a coarse one, reaching the row's hairlines.
 *
 * THE ID is on the row, its scroll margin the height of a group's stuck
 * header (`DiffGroup`: the target height, 44 px for a finger, 36 for a
 * mouse): the header sticks above its §§ while open, and a § the address
 * lands on stands right under it, not behind it.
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
import { BADGE_CLASS, CHECK_PILL_DE, PILL_CLASS, UNCHECKED_PILL, WITHHELD_PILL, type DiffBadge } from '~/utils/diffBadges'
import { READ_MARKS_DE } from '~/utils/readMarks'
import { UNIT_LINK_DE } from '~/utils/unitAnchors'
import { injectUnitFolds } from '~/composables/useUnitFolds'

const props = withDefaults(
  defineProps<{
    /** The unit within its section, for the transient fold. */
    foldKey: string
    /** The unit as shown, with its text, for the mark (`readFingerprint`); null, no box: the § is not known to the index (`comparisonUnits.ts`). */
    fingerprint: string | null
    /** What the unit is called, for the checkbox's and the link's accessible names: „§ 6 Erweiterte Gefahrenerforschung". */
    subject: string
    /** The row's id, which its `#` link names (`unitAnchorIds`); none, no link. */
    anchor?: string | null
    /** The pill the closed row shows; none where the § prints no change of its own. */
    badge?: DiffBadge | null
    badgeLabel?: string
    /** The words of the check's pill the open body prints at the § („nicht geprüft"), for the closed row; none where it prints none. */
    check?: string | null
    /** Withheld whole (no change shown): the closed row says „nicht gezeigt" where a change's pill would stand. */
    withheld?: boolean
    as?: 'div' | 'section'
  }>(),
  { badge: null, badgeLabel: '', check: null, withheld: false, as: 'div', anchor: null },
)

const folds = injectUnitFolds('DiffUnitFold')
const slots = useSlots()
const bodyId = useId()
const designationId = useId()
const nameTextId = useId()
const pillsId = useId()

const open = computed(() => folds.isOpen(props.foldKey, props.fingerprint))
const read = computed(() => folds.isRead(props.fingerprint))
/** The closed row's pills: the change's or „nicht gezeigt", and the check's. */
const pillShown = computed(() => !open.value && (!!props.badge || props.withheld || !!props.check))

/* Asked in the render, never cached: see „THE NAME OUTSIDE THE BUTTON". */
const hasSlot = (name: 'designation' | 'name') => !!slots[name]
/** Line 2 on a narrow row: the name, and the pills while closed. */
const nameLine = () => hasSlot('name') || pillShown.value
const labelledBy = () =>
  [hasSlot('designation') && designationId, hasSlot('name') && nameTextId, pillShown.value && pillsId].filter(Boolean).join(' ') || undefined

function onRead(event: Event) {
  if (props.fingerprint === null) return
  folds.setRead(props.foldKey, props.fingerprint, (event.target as HTMLInputElement).checked)
}
</script>

<template>
  <component :is="as" :id="anchor ?? undefined" class="@container/unit scroll-mt-11 border-b border-hairline px-4 py-3 last:border-b-0 pointer-fine:scroll-mt-9">
    <!-- Four columns below 36rem: the button, the `#` of a unit without a
         name, an empty spring that pushes the controls right, the controls;
         the name with its `#` in row 2. From 36rem the title is one block
         over the first three (below). Every control
         is centred on the first line (`h-5`, the line of `text-sm`) and
         kept there when the name wraps; each overhangs by `-my-2`, the
         `tap-target` move, so its target height adds nothing to a row. The
         button too: every button is the target's height (`main.css`,
         unlayered, so no utility lowers it), and without the overhang line
         1 stood 44 px tall; it overhangs by its whole surplus (12 px a side
         for a finger, 8 for a mouse), so line 1 is the 20 px of its text. -->
    <div
      class="group/anchor relative grid grid-cols-[minmax(0,max-content)_auto_minmax(0,1fr)_auto] items-start gap-y-1 text-sm"
      :class="open && 'mb-1'"
    >
      <!-- One running text from a row of 36rem on (maintainer, 19.12.2026):
           designation, name, `#` and the closed pill wrap as one heading,
           each further line starting under the designation, past the
           chevron (`pl-6`, the chevron hung into it by `-ml-6`). In columns
           of their own a wrapped name, or a pill that no longer fit beside
           it, began under the name instead, and a closed „geändert" stood
           alone in the middle of the row. Narrower, the wrapper is
           `contents`, and its pieces are the grid's items as below: the
           designation in line 1, the name in line 2. -->
      <span class="contents @[36rem]/unit:col-span-3 @[36rem]/unit:col-start-1 @[36rem]/unit:row-start-1 @[36rem]/unit:block @[36rem]/unit:pl-6">
        <button
          type="button"
          class="focus-ring-off col-start-1 row-start-1 -my-3 flex min-w-0 @[36rem]/unit:-ml-6 @[36rem]/unit:inline-flex @[36rem]/unit:align-top items-start gap-2 py-3 text-left pointer-fine:-my-2 pointer-fine:py-2 after:absolute after:-inset-x-2 after:-inset-y-3 after:rounded hover:after:bg-hover focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent pointer-fine:after:-inset-y-2"
          :aria-expanded="open"
          :aria-controls="bodyId"
          :aria-labelledby="labelledBy()"
          @click="folds.toggle(foldKey, fingerprint)"
        >
          <UIcon
            name="i-lucide-chevron-down"
            class="mt-0.5 size-4 shrink-0 text-ink-muted transition-transform"
            :class="{ 'rotate-180': open }"
            aria-hidden="true"
          />
          <span v-if="hasSlot('designation')" :id="designationId" class="min-w-0 font-semibold text-ink"><slot name="designation" /></span>
        </button>
        <!-- The `#` stands after the name, as at a chapter head
           (`SectionHeading`); only a unit without a name keeps it here,
           after its designation, open and closed alike: where it stands
           follows the name, never the closed pill's line, which took it
           into line 2 when „Z 10 → Z 11" closed (maintainer, 19.12.2026).
           After the designation on every row, the
           slot it keeps while hidden left a gap of 30 px between „§ 19a"
           and its name on a wide row (maintainer, 19.12.2026). `-mx-1`: the
           target overhangs into the gaps on either side, so the slot is 8 px
           narrower than its target. -->
        <span v-if="anchor && !hasSlot('name')" class="relative col-start-2 row-start-1 -mx-1 flex h-5 items-center @[36rem]/unit:inline-flex @[36rem]/unit:align-top">
          <AnchorLink :anchor="anchor" :aria-label="UNIT_LINK_DE.label(subject)" class="-my-2 min-h-target min-w-11 items-center pointer-fine:min-w-9" />
        </span>
        <!-- `pl-6`: past the chevron (16 px and its 8 px gap), under the
           designation. `w-0 min-w-full` on line 2: an item spanning every
           column hands its width to the `auto` ones, and a long name
           widened the `#`'s column and broke the designation („Z 50 → Z"
           over „57"); so it asks for no width and takes the row's. -->
        <span
          v-if="nameLine()"
          class="col-span-full row-start-2 block w-0 min-w-full pl-6 @[36rem]/unit:ml-1.5 @[36rem]/unit:inline @[36rem]/unit:w-auto @[36rem]/unit:min-w-0 @[36rem]/unit:pl-0"
        >
          <!-- Running text, not flex items: as items, a name that wraps left
             the `#` on a line of its own under it (390 px, „Z 50 → Z 57",
             19.12.2026); in the text flow it follows the last word. -->
          <!-- U+2060, the word joiner, ends the name, and the `#` follows with
               no white space between the tags: no line break between the
               name's last word and its `#`, which a name that filled its line
               left alone on the next one („§ 12 Recht auf Verbleib im
               Bundesgebiet" at 390 px). A space there is a break of its own,
               which the joiner cannot hold, and so is a box: the `#` is inline
               text, its target its padding, which widens the hit area and not
               the line (44 × 44 for a finger, 36 × 36 for a mouse, as the
               boxes beside it). `relative` on the `#`: above the
               button's stretched `::after`, which takes a click on the name;
               the name itself stays under it. The name's own text has its
               id inside, without the joiner, for the button's name. -->
          <span v-if="hasSlot('name')" class="font-semibold text-ink"><span :id="nameTextId"><slot name="name" /></span>{{ anchor ? '⁠' : '' }}</span><span v-if="anchor && hasSlot('name')" class="relative"><AnchorLink :anchor="anchor" :aria-label="UNIT_LINK_DE.label(subject)" class="inline! px-3 py-3 pointer-fine:px-2.5 pointer-fine:py-2" /></span>
          <!-- The closed pill always on a line of its own under the title
               (maintainer, 19.12.2026): in the title's line it read as part
               of the name, and where it fitted or not decided which line it
               took. A block inside the inline name breaks the line. And on
               the very pixel where the open § shows it, so it does not move
               when the § is toggled (maintainer, the same day): `DiffBody`'s
               pill stands past its gutter (2 px rule, 12 px padding), 10 px
               left of the designation, and 1 px higher than a block under
               the title; measured equal open and closed at 390 and 1280 px,
               the § comparison and a Land's. In the Textgegenüberstellung
               the open § may start with the Begründung's fold instead, and
               there its rows' pills stand lower. The check's pill follows
               as in the body (`ml-1.5`, `DiffBody`'s `pill-after`), and
               „nicht gezeigt" takes the change pill's place where the §
               shows none. `mt-0.75` is the 3 px. On a narrow row without
               a name the pills are line 2 alone, under the grid's 4 px
               gap, and stood 4 px below the open pill (40 against 36 at
               390 px); there `-mt-px` puts them on its pixel. -->
          <span v-if="pillShown" :id="pillsId" class="-ml-2.5 block" :class="hasSlot('name') ? 'mt-0.75' : '-mt-px @[36rem]/unit:mt-0.75'">
            <span v-if="badge" :class="[PILL_CLASS, BADGE_CLASS[badge]]">{{ badgeLabel }}</span>
            <span v-else-if="withheld" :class="WITHHELD_PILL">{{ CHECK_PILL_DE.withheld }}</span>
            <span v-if="check" :class="[UNCHECKED_PILL, (badge || withheld) && 'ml-1.5']">{{ check }}</span>
          </span>
        </span>
      </span>
      <span class="relative col-start-4 row-start-1 flex h-5 items-center gap-x-3 pl-3">
        <slot name="cite" />
        <!-- A native checkbox, drawn as the site's other on/off controls are:
             a box, ticked when on, both icons one width (`ToggleChip`,
             `DiffToolbar`). Ink, never blue: selection is ink. The input is
             visually hidden and keeps its semantics; its focus ring is drawn
             on the label, which is the visible control. -->
        <label v-if="fingerprint !== null" class="-mr-2 -my-2 flex min-h-target cursor-pointer items-center gap-1 rounded px-2 text-xs font-medium text-ink-secondary hover:bg-hover has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
          <input type="checkbox" class="sr-only" :aria-label="READ_MARKS_DE.label + READ_MARKS_DE.subject(subject)" :checked="read" @change="onRead">
          <UIcon :name="read ? 'i-lucide-square-check' : 'i-lucide-square'" class="size-4 shrink-0 text-ink" aria-hidden="true" />
          {{ READ_MARKS_DE.label }}
        </label>
      </span>
    </div>
    <div :id="bodyId" :hidden.attr="open ? undefined : 'until-found'" @beforematch="folds.reveal(foldKey)">
      <slot />
    </div>
  </component>
</template>
