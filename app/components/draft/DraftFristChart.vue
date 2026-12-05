<script setup lang="ts">
import { spanInDays, weeksOfDaysDe } from '#shared/utils/format'
import { BEDINGUNGEN_MASSSTAB } from '#shared/utils/massstab'
import { FRIST_CHECK_DE, FULL_FRIST_DAYS, fristMedianDays, fristRangeDe, fristSpanDe, type FristKind } from '~/utils/deadlines'

/**
 * „Wie lang war die Begutachtungsfrist?" on a draft's page („ist" while it runs): one bar, the same for every
 * draft of every period (29.11.2026, maintainer; a column chart of the
 * counted period for an afternoon, a single dot on a line before that).
 *
 * The track runs from 0 to seven weeks, so a Frist past the Regelfall shows
 * it has passed it; a longer one fills the track and its length stands
 * over it. The draft's Frist is `MeterBar` in `/zahlen`'s two tones of the
 * Frist (`regelfallTone`): light grey under six weeks, ink from six weeks
 * on. Not the highlighter (maintainer, 29.11.2026): yellow marks what is
 * current or stands out among many, and one bar of a fixed length is
 * neither. Over the track, `/zahlen`'s grammar (`docs/decisions/ui.md`):
 * the Regelfall the solid ink tick at six weeks, the period's median
 * (`FRIST_PRACTICE`, the period the Frist began in) the dashed rule, cut
 * out of the bar by a ring of the ground (`--ground`, the frame's grey), so
 * it stays visible where it crosses an ink bar (ink on ink 1:1; ink on the frame's gap
 * 15.7:1, the gap against the ink bar 15.7:1, against the grey bar 3.0:1).
 * Under it the week numbers, and under those the two labels, so nothing
 * meets on a phone. The labels name the line, not its value:
 * the week axis carries that (maintainer, 3.12.2026), and only a screen
 * reader, which sees no axis, hears the median's weeks. Above it the
 * length and the Frist's dates, „3 Wochen · 19.11.–10.12.2026" (04.12.2026,
 * maintainer): the range is the fact the length is counted from, and as a
 * row of its own over this one („Begutachtungsfrist") the frame said it
 * twice.
 *
 * A check `/zahlen` counts (`CountedCheck`), as the row's content: the
 * question is the row's name (`fristCheckFact`, which the page puts into
 * the `FactList` in place of the range's row, `fristRowFact`), the bar the fact, then the
 * closed „Maßstab" fold with § 9 Abs. 3 and the way to `/zahlen#frist`.
 * In the frame since 04.12.2026 (maintainer), like the two checks under
 * „Die Regierungsvorlage"; a subsection under the frame from 29.11.2026.
 *
 * Every figure is text; the bar, the tick and the rule are hidden from
 * screen readers.
 */
const props = withDefaults(defineProps<{
  /** The day the Frist began, as the page counts it (`draftFristStart`, or the RIS record's Beginn). */
  start: string | null | undefined
  deadline: string | null | undefined
  /** Whose practice the median is: Ministerialentwürfe or Verordnungen. */
  kind?: FristKind
}>(), { kind: 'entwurf' })

/** Seven weeks: the Regelfall and one week past it. */
const TRACK_DAYS = FULL_FRIST_DAYS + 7
const WEEKS = Array.from({ length: FULL_FRIST_DAYS / 7 + 1 }, (_, w) => w)

const days = computed(() => {
  const n = spanInDays(props.start, props.deadline)
  return n !== null && n >= 1 ? n : null
})
const length = computed(() => fristSpanDe(props.start, props.deadline))
const range = computed(() => (props.deadline ? fristRangeDe(props.start, props.deadline) : null))
const pct = (n: number) => `${(100 * Math.min(n, TRACK_DAYS)) / TRACK_DAYS}%`
const median = computed(() => fristMedianDays(props.start, props.kind))
</script>

<template>
  <CountedCheck v-if="days" :yardstick="BEDINGUNGEN_MASSSTAB.frist" :to="FRIST_CHECK_DE.to" :link-text="FRIST_CHECK_DE.linkText">
    <p class="text-sm text-ink tabular-nums">
      {{ length }}<template v-if="range"> ·&nbsp;{{ range }}</template>
    </p>
    <div class="relative mt-1.5">
      <MeterBar :part="Math.min(days, TRACK_DAYS)" :whole="TRACK_DAYS" :tone="days >= FULL_FRIST_DAYS ? 'ink' : 'mid'" />
      <span class="absolute -top-1 h-4 w-0.5 -translate-x-1/2 bg-ink ring-2 ring-(--ground)" :style="{ left: pct(FULL_FRIST_DAYS) }" aria-hidden="true" />
      <span v-if="median" class="absolute -top-1.5 h-5 border-l border-dashed border-ink ring-2 ring-(--ground)" :style="{ left: pct(median) }" aria-hidden="true" />
    </div>
    <div class="relative mt-1.5 h-4 text-xs text-ink-muted tabular-nums" aria-hidden="true">
      <span v-for="w in WEEKS" :key="w" class="absolute" :class="w === 0 ? '' : '-translate-x-1/2'" :style="{ left: pct(w * 7) }">{{ w }}</span>
    </div>
    <div class="relative mt-1 h-4 text-xs text-ink">
      <span v-if="median" class="absolute -translate-x-1/2 whitespace-nowrap" :style="{ left: pct(median) }">Median<span class="sr-only">&nbsp;{{ weeksOfDaysDe(median) }}</span></span>
      <span class="absolute -translate-x-1/2 whitespace-nowrap" :style="{ left: pct(FULL_FRIST_DAYS) }">Regelfall</span>
    </div>
  </CountedCheck>
</template>
