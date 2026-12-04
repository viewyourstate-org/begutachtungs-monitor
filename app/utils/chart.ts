/**
 * The grammar of the site's charts, in one place (29.11.2026, out of
 * `StackBar` and `MeterStack`, when `/zahlen` and `/genauigkeit` came to
 * draw with the same parts). The components in `app/components/chart/`
 * draw with it; a page passes rows and columns and never a class, so no
 * page can draw a shade, a swatch or a column grid of its own.
 *
 * GREYS AND SHAPES, NO HUE: blue is for what a reader can do, yellow the
 * highlighter, a state never a colour (`docs/decisions/ui.md`). A class is
 * drawn from the fullest to nothing, in the station rail's grammar
 * (`SpineRail`): `ink`, `dark`, `mid` are fills; `hollow` an outline, the
 * class where nothing took place or nothing is said; `dotted` the outline
 * of the „nicht geprüft" pill, a check that could not run; `dashed` the
 * outline of „nicht gezeigt" and of the gap of the sources, where nobody
 * can tell. The difference lies in shape as much as in shade.
 *
 * `hatch` (03.12.2026, the marks of `/datenlage`) is the one textured
 * class among flat ones: diagonal ink stripes on the ground, for a value
 * the monitor inferred where the source does not name it — the common
 * chart sign for an estimated value. It differs from the fills by texture,
 * not shade, so it needs no fourth grey; the gaps are transparent, so the
 * stripes stand on whatever ground the swatch sits on, and it has no
 * border. Stripes of 2.12 px at 45°, 2.12 px apart, so the pattern
 * repeats every 6 px along a row of pixels (4.24 × √2) and keeps an even
 * rhythm at standard density; at 2 px it repeated every 5.66 px and the
 * stripes came out unevenly spaced.
 *
 * `struck` (04.12.2026, the state „nicht im Monitor" of `/datenlage`) is
 * the `hollow` outline with ONE diagonal stroke, 2 px across, from the
 * lower left corner to the upper right (against the hatch's slant), in the
 * outline's ink: something the monitor leaves out by design, struck
 * through. One stroke on an empty ground, so it reads apart from `hatch`
 * (many strokes, a filled look) and from the plain outlines, at the
 * legend's 24 × 12 and the narrowed cell's 20 × 12.
 *
 * `hollowHalf` (04.12.2026, the state „liest der Monitor teilweise" of
 * `/datenlage`) is the `hollow` outline with its LEFT HALF filled in the
 * outline's ink, and no grey: grey is the source's alone, and the
 * monitor's three states are one family, the outline half filled (reads a
 * part), empty (reads nothing yet), struck (leaves a thing out). It drew
 * as `mid` until a first reader's test the same day (the grey cell stood
 * for the source's part and the monitor's alike), then as the outline
 * filled with the grey of `mid` (`hollowMid`) until a second reader's test
 * the same night still named that and the plain grey the hardest pair to
 * tell apart: the same grey, told apart by a thin border.
 *
 * The fills keep 3:1 against the page and the grey frame (WCAG 1.4.11):
 * ink 16.99 (15.68 on the frame), `ink-secondary` 8.18 (7.55), `#88877f`
 * 3.28 (3.02; 3.61 on white), computed; the outlines are 2 px of
 * `ink-secondary`. `#88877f` is the lightest grey that keeps 3:1 on the
 * frame, where a draft's Frist bar stands (04.12.2026; `#8a8981` until
 * then, 2.94:1 there). Pure module.
 */
import { FULL_FRIST_DAYS } from '~/utils/deadlines'
import type { TermKey } from '~/utils/terms'

export type StackTone = 'ink' | 'dark' | 'mid' | 'hatch' | 'hollow' | 'hollowHalf' | 'dotted' | 'dashed' | 'struck'

/** The tones as classes, for a segment, a column and a legend's swatch alike. */
export const STACK_TONE: Record<StackTone, string> = {
  ink: 'bg-ink',
  dark: 'bg-ink-secondary',
  mid: 'bg-[#88877f]',
  hatch: 'bg-[repeating-linear-gradient(45deg,var(--color-ink)_0_2.12px,transparent_2.12px_4.24px)]',
  hollow: 'border-2 border-ink-secondary',
  hollowHalf: 'border-2 border-ink-secondary bg-[linear-gradient(to_right,var(--color-ink-secondary)_50%,transparent_50%)]',
  dotted: 'border-2 border-dotted border-ink-secondary',
  dashed: 'border-2 border-dashed border-ink-secondary',
  struck: 'border-2 border-ink-secondary bg-[linear-gradient(to_bottom_right,transparent_calc(50%_-_1px),var(--color-ink-secondary)_calc(50%_-_1px)_calc(50%_+_1px),transparent_calc(50%_+_1px))]',
}

/** One part of a stacked bar. */
export interface StackSegment {
  key: string
  part: number
  tone: StackTone
}

/**
 * One class of a whole, as a legend row: its label, the count in muted ink
 * and the share last, so the shares of a list line up on the right edge.
 *
 * A row WITHOUT `tone` is a part of the row above it, no class of its own:
 * it has no segment and no swatch and stands indented under its class (the
 * reasons a § is not written out whole, under „nicht ganz ausgeschrieben").
 */
export interface StackRow {
  key: string
  label: string
  /** „47 %"; „–" for an empty whole. */
  figure: string
  /** „96", the count the share is taken from; absent where there is none. */
  count?: string
  part: number
  tone?: StackTone
  /** A quiet line under the label: what the class means. */
  note?: string
  /** The class's definition, opened under its row; the label is the tag. */
  term?: TermKey
  /** Set apart from the rows above by a hairline: the gap of the sources, no class of its own (maintainer, 29.11.2026: space alone was not enough). */
  apart?: boolean
}

/** One upright bar: a class of a distribution (`HistogramChart`, `MeterColumns`). */
export interface ChartColumn {
  /** The class in words, for a screen reader: „4 bis unter 5 Wochen". */
  label: string
  part: number
  /** The count over the column: „36". */
  count: string
  /** The share, read out after the count: „22 %". */
  figure?: string
  /** Ink where absent. */
  tone?: StackTone
}

/**
 * The columns' grid, shared by a chart and the head row that names its
 * columns, so the two cannot drift: as many equal columns as classes.
 */
export function columnsStyle(n: number): { gridTemplateColumns: string } {
  return { gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }
}

/**
 * The Frist's columns split at the Regelfall (29.11.2026, maintainer): the
 * weeks from six on in ink, every week under it light grey — the
 * yardstick's own split, and grey no colour of alarm. One rule for the
 * histogram and the ministries' small columns on `/zahlen`. `week` is the
 * whole weeks at the column's start, so an open last class splits alike.
 */
export function regelfallTone(week: number): StackTone {
  return week * 7 >= FULL_FRIST_DAYS ? 'ink' : 'mid'
}
