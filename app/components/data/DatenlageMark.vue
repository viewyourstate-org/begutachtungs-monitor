<script setup lang="ts">
/**
 * The mark of a cell of `/datenlage` (04.12.2026): one mark, two channels.
 * The FILL is the source (dark: it publishes it, grey: a part, white:
 * nothing, the hatch: nothing, and the monitor works it out itself); the
 * FRAME is the monitor (solid: it reads what there is, brackets: a part,
 * dotted: it does not read it). A white mark is dotted (05.12.2026): where
 * nothing is there, or nothing for programs, the monitor reads nothing.
 * „Nicht erhoben" is a small dot without a frame. Which mark a cell draws
 * is the module's (`datenlageCellMark`);
 * the words stand beside it, in the hidden text of a cell or the label of
 * a legend, so the SVG is `aria-hidden`.
 *
 * ITS OWN COMPONENT, NOT A TONE OF `StackSwatch`. A mark of two channels
 * needs a frame broken in two ways (brackets, dots) around a
 * fill set in by a gap, and CSS borders draw neither: a dotted border is
 * square and uneven at 12 px, and brackets are no border style. An inline
 * SVG draws both exactly, and the swatch and the charts keep theirs.
 *
 * GEOMETRY of the maintainer's mock (`svg_mark_f` of round 6, variant F2),
 * at the swatches' sizes: 24 × 12 in a legend, an opened row and an
 * opened step, and in a cell; 20 × 12 in a cell of a sheet under 20rem
 * (`size="cell"`), with the mock's narrow strokes, so eleven columns on a
 * 320 px phone keep about 6 px between two marks (8 px with ten, until
 * „Abstimmung" came on 05.12.2026; two dotted frames side by side still
 * stand apart, seen in a screenshot that day). Inside a solid
 * frame the fill is flush; inside brackets or dots it is set in by 1.3, so
 * the frame stays visible around a dark fill. The brackets close both ends
 * and leave the middle of the top and the bottom open; the dots are round
 * caps on zero-length dashes, spread evenly over the frame's length.
 *
 * INK: the fill's dark is `--color-ink` (the swatch's „veröffentlicht"),
 * its grey `--color-fill-mid` (the grey of the charts' `STACK_TONE.mid`),
 * the frame `--color-ink`, the dot `--color-ink-secondary`. No hue. The hatch's pattern takes its id from `useId`, so no two marks on
 * the page share one.
 */
import type { DatenlageMark } from '#shared/utils/datenlageCell'

const props = withDefaults(defineProps<{
  mark: DatenlageMark
  /** `md`: beside words, on their first line; `cell`: alone in a sheet's cell, narrowed under 20rem. */
  size?: 'md' | 'cell'
}>(), { size: 'md' })

type Fill = 'dark' | 'grey' | 'hatch' | null
type Frame = 'solid' | 'brackets' | 'dots'

/** The fill and the frame of each mark; `unknown` draws the dot alone. */
const PARTS: Record<Exclude<DatenlageMark, 'unknown'>, { fill: Fill; frame: Frame }> = {
  published: { fill: 'dark', frame: 'solid' },
  publishedPart: { fill: 'dark', frame: 'brackets' },
  publishedNone: { fill: 'dark', frame: 'dots' },
  partial: { fill: 'grey', frame: 'solid' },
  partialPart: { fill: 'grey', frame: 'brackets' },
  partialNone: { fill: 'grey', frame: 'dots' },
  derived: { fill: 'hatch', frame: 'solid' },
  // Nothing to read, so the monitor reads nothing: dotted (05.12.2026).
  none: { fill: null, frame: 'dots' },
  closed: { fill: null, frame: 'dots' },
}

/** The flat fills' classes; the hatch is a pattern of its own. */
const FILL_CLASS: Record<Exclude<Fill, null>, string> = {
  dark: 'fill-ink',
  grey: 'fill-fill-mid',
  hatch: '',
}

interface Geometry {
  w: number
  h: number
  /**
   * The frame's stroke, its corner radius, the dot's radius, and for the
   * brackets their own corner radius and the length of an arm along the top
   * and the bottom. The brackets' corners are squarer than the frame's
   * (the maintainer, 04.12.2026): what is left of a bracket is mostly
   * corner, and with the frame's radius it read as rounder than the solid
   * mark beside it. An arm is as much longer as the corner is smaller, so a
   * bracket reaches as far along the top as with the frame's radius.
   */
  sw: number
  rad: number
  dot: number
  bracketRad: number
  arm: number
}
/** 24 × 12 with the mock's wide strokes, 20 × 12 with its narrow ones. */
const WIDE: Geometry = { w: 24, h: 12, sw: 1.7, rad: 2.6, dot: 2, bracketRad: 1.2, arm: 3 }
const NARROW: Geometry = { w: 20, h: 12, sw: 1.5, rad: 2.2, dot: 1.7, bracketRad: 1, arm: 2.4 }
/** The gap between a broken frame and the fill set inside it. */
const GAP = 1.3

const r2 = (n: number) => Math.round(n * 100) / 100

function draw(g: Geometry) {
  if (props.mark === 'unknown') return { dot: { cx: g.w / 2, cy: g.h / 2, r: g.dot } }
  const { fill, frame } = PARTS[props.mark]
  // The dotted frame is drawn a little heavier, so its dots read as dots.
  const fsw = frame === 'dots' ? g.sw + 0.3 : g.sw
  const fw = g.w - fsw
  const fh = g.h - fsw
  const rad = frame === 'brackets' ? g.bracketRad : g.rad
  const perimeter = 2 * (fw + fh) - (8 - 2 * Math.PI) * rad
  let dash: Record<string, string> = {}
  if (frame === 'brackets') {
    // The path starts at the top left after the corner; each dash runs from a bracket's
    // arm on the top round the side to its arm on the bottom, each gap is the middle of a long side.
    const top = fw - 2 * rad
    const side = fh - 2 * rad
    const corner = (Math.PI * rad) / 2
    const on = 2 * g.arm + 2 * corner + side
    dash = { 'stroke-dasharray': `${r2(on)} ${r2(top - 2 * g.arm)}`, 'stroke-dashoffset': `${r2(-(top - g.arm))}` }
  } else if (frame === 'dots') {
    const n = Math.round(perimeter / (fsw * 1.9))
    const period = perimeter / n
    dash = { 'stroke-dasharray': `0.01 ${r2(period - 0.01)}`, 'stroke-linecap': 'round' }
  }
  const inset = frame === 'solid' ? fsw / 2 : fsw + GAP
  const inner = fill && {
    x: r2(inset),
    y: r2(inset),
    width: r2(g.w - 2 * inset),
    height: r2(g.h - 2 * inset),
    rx: r2(Math.max(rad - inset + fsw / 2, 0.8)),
  }
  return {
    fill,
    inner,
    frame: { x: r2(fsw / 2), y: r2(fsw / 2), width: r2(fw), height: r2(fh), rx: rad, 'stroke-width': fsw, ...dash },
  }
}

const wide = computed(() => draw(WIDE))
const narrow = computed(() => draw(NARROW))
const hatchId = useId()

/** The SVGs to draw: one beside words; in a cell one per width, the narrow one under 20rem. */
const shapes = computed(() => props.size === 'md'
  ? [{ key: 'md', g: WIDE, d: wide.value, cls: 'mt-1 self-start' }]
  : [
      { key: 'wide', g: WIDE, d: wide.value, cls: 'inline-block self-center align-middle @max-[20rem]:hidden' },
      { key: 'narrow', g: NARROW, d: narrow.value, cls: 'hidden self-center align-middle @max-[20rem]:inline-block' },
    ])
</script>

<template>
  <svg
    v-for="s in shapes"
    :key="s.key"
    :width="s.g.w"
    :height="s.g.h"
    :viewBox="`0 0 ${s.g.w} ${s.g.h}`"
    class="shrink-0"
    :class="s.cls"
    aria-hidden="true"
    focusable="false"
  >
    <circle v-if="'dot' in s.d && s.d.dot" v-bind="s.d.dot" class="fill-ink-secondary" />
    <template v-else-if="'frame' in s.d">
      <template v-if="s.d.fill === 'hatch' && s.d.inner">
        <!-- Diagonal ink stripes, the charts' sign for a value worked out, not read. -->
        <defs>
          <pattern :id="`${hatchId}-${s.key}`" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="2" height="4" class="fill-ink" />
          </pattern>
        </defs>
        <rect v-bind="s.d.inner" :fill="`url(#${hatchId}-${s.key})`" />
      </template>
      <rect v-else-if="s.d.fill && s.d.inner" v-bind="s.d.inner" :class="FILL_CLASS[s.d.fill]" />
      <rect v-bind="s.d.frame" fill="none" class="stroke-ink" />
    </template>
  </svg>
</template>
