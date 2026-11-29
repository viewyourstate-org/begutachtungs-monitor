<script lang="ts">
/**
 * How a class is drawn, from the fullest to nothing, and the gap of the
 * sources apart: `ink`, `dark`, `mid` are fills; `hollow` is an outline
 * (the class where nothing took place or nothing is said); `dashed` a
 * dashed outline (nobody can tell). The grammar of the station rail
 * (`SpineRail`: ink walked, pale not walked, pale and dashed unknown).
 */
export type StackTone = 'ink' | 'dark' | 'mid' | 'hollow' | 'dashed'

/**
 * The tones as classes, for the bar and for a legend's swatch. The fills
 * keep 3:1 against the page (WCAG 1.4.11): ink 16.99, `ink-secondary`
 * 8.18, `#8a8981` 3.19:1 (3.51 on white), computed; the outlines are 2 px
 * of `ink-secondary`.
 */
export const STACK_TONE: Record<StackTone, string> = {
  ink: 'bg-ink',
  dark: 'bg-ink-secondary',
  mid: 'bg-[#8a8981]',
  hollow: 'border-2 border-ink-secondary',
  dashed: 'border-2 border-dashed border-ink-secondary',
}

export interface StackSegment {
  key: string
  part: number
  tone: StackTone
}
</script>

<script setup lang="ts">
/**
 * The parts of one whole as one stacked bar (29.11.2026, taken out of
 * `MeterStack`, so the ministries' rows on `/zahlen` draw their shares as
 * the sections above them do). A 2 px gap of the ground separates the
 * segments, so each borders the ground, never a neighbouring grey. A part
 * of 0 has no segment. Hidden from screen readers: the caller prints the
 * figures.
 *
 * `thin`: the height of `MeterBar` (8 px), for a row of a table; the
 * default is the 16 px of a section's chart.
 */
const props = withDefaults(defineProps<{
  segments: readonly StackSegment[]
  thin?: boolean
}>(), { thin: false })

/* In `<script setup>`, so the template's name is one the setup declares (tests/templateImports.test.ts). */
const TONE = STACK_TONE

const shown = computed(() => props.segments.filter((s) => s.part > 0))
</script>

<template>
  <div class="flex gap-0.5" :class="thin ? 'h-2' : 'h-4'" aria-hidden="true">
    <div
      v-for="s in shown"
      :key="s.key"
      class="first:rounded-l-full last:rounded-r-full"
      :class="TONE[s.tone]"
      :style="{ flexGrow: s.part, flexBasis: 0, minWidth: '4px' }"
    />
  </div>
</template>
