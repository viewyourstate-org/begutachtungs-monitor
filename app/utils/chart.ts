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
 * The fills keep 3:1 against the page and the grey frame (WCAG 1.4.11):
 * ink 16.99 (15.68 on the frame), `ink-secondary` 8.18 (7.55), `#88877f`
 * 3.28 (3.02; 3.61 on white), computed; the outlines are 2 px of
 * `ink-secondary`. `#88877f` is the lightest grey that keeps 3:1 on the
 * frame, where a draft's Frist bar stands (04.12.2026; `#8a8981` until
 * then, 2.94:1 there). Pure module.
 */
import { FULL_FRIST_DAYS } from '~/utils/deadlines'
import type { TermKey } from '~/utils/terms'

export type StackTone = 'ink' | 'dark' | 'mid' | 'hollow' | 'dotted' | 'dashed'

/** The tones as classes, for a segment, a column and a legend's swatch alike. */
export const STACK_TONE: Record<StackTone, string> = {
  ink: 'bg-ink',
  dark: 'bg-ink-secondary',
  mid: 'bg-[#88877f]',
  hollow: 'border-2 border-ink-secondary',
  dotted: 'border-2 border-dotted border-ink-secondary',
  dashed: 'border-2 border-dashed border-ink-secondary',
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
 *
 * A row carries a definition (`term`) or a link (`to`), never both: either
 * takes the label as its tag. The type says so (`StackRowOpens`).
 */
export type StackRow = StackRowBase & StackRowOpens

interface StackRowBase {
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
  /** Set apart from the rows above by a hairline: the gap of the sources, no class of its own (maintainer, 29.11.2026: space alone was not enough). */
  apart?: boolean
}

/** What a row's label opens: a definition, a list, or nothing — one at most. */
type StackRowOpens = StackRowTerm | StackRowLink

interface StackRowTerm {
  /** The class's definition, opened under its row; the label is the tag. */
  term?: TermKey
  to?: never
}

interface StackRowLink {
  term?: never
  /**
   * The list that holds the class's items (17.12.2026, `/zahlen#entwuerfe`):
   * the label becomes the link, blue because a reader can go there.
   */
  to?: { path: string; query: Record<string, string> }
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
