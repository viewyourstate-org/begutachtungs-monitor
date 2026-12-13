/**
 * The lines of a Land's Textgegenüberstellung that marks its changes by
 * colour and rule, each character with its marks — 03.12.2026.
 *
 * Shared by every reader of such a document: Tirol's two columns
 * (`landTguTirol.ts`) and the one column of Vorarlberg and the Steiermark
 * (`landTguColour.ts`). Moved here from Tirol's reader unchanged; what a
 * mark MEANS is the reader's (`Marker`): Tirol reads a coloured character
 * by the rule beside it, the one-column reader by the document's form
 * (`documentForm`). This module only says where each character stands, in
 * which hue, and how much of it the rules in the underline and the strike
 * window cover.
 */
import type { ColourRun, ColourTguPage, Hue } from './landTguColourPages'
import type { LawDiffSegment } from '../../../shared/types'
import { lineSegments } from './landTguMarks'

/**
 * Where a rule sits relative to the baseline, in font heights. Measured on
 * Tirol's corpus (23.10.2026): underlines lie 0.11 below the baseline,
 * strikes 0.23 above it — the windows are OÖ's, which hold both with room.
 */
const UNDERLINE = [-0.45, -0.02] as const
const STRIKE = [0.1, 0.65] as const

/** One character as the page draws it. */
export interface InkChar {
  c: string
  /** Its hue (`hueOf`); null for black, grey and whitespace; undefined where the run's colour is not known (`ColourRun.colour`) */
  hue: Hue | null | undefined
  /** Its [start, end] along x */
  span: [number, number]
  /** How much of the span the rules in the underline window cover, and in the strike window */
  under: number
  strike: number
}

/** One line of a column, as the page draws it. */
export interface InkLine {
  chars: InkChar[]
  /** Where the line starts and ends, against its column */
  x0: number
  x1: number
  /** Its baseline, and the font size of its text (the small runs set into it aside) */
  y: number
  size: number
  page: number
}

/** What a reader makes of a character (`Marker`). */
export interface Mark {
  ins: boolean
  del: boolean
  unsure: boolean
  /** Drawn in a colour the document does not mark this draft's changes in (`landTguColour.ts`) */
  foreign?: boolean
}
export type Marker = (ch: InkChar) => Mark

export const PLAIN: Mark = { ins: false, del: false, unsure: false }
export const UNSURE: Mark = { ins: false, del: false, unsure: true }
export const INS: Mark = { ins: true, del: false, unsure: false }
export const DEL: Mark = { ins: false, del: true, unsure: false }

/**
 * The width a character is weighed by: its span, at least half a point —
 * the estimate of a glyph's width (`inkLines`) can leave it next to none.
 */
const weighed = (span: InkChar['span']) => Math.max(span[1] - span[0], 0.5)

/**
 * The rule a coloured character stands under, for every marker (Tirol's,
 * the one-column reader's): the kind that covers more of it, and more than
 * a fifth of it — calibrated on Tirol's corpus (23.10.2026); null where none.
 */
export function ruleOf({ span, under, strike }: InkChar): 'under' | 'strike' | null {
  const w = weighed(span)
  if (under > strike && under > 0.2 * w) return 'under'
  if (strike > under && strike > 0.2 * w) return 'strike'
  return null
}

/**
 * A black character under a rule: unsure only where the rule covers most
 * of it, more than seven tenths — at its edge, that is the estimate of its
 * width, not a mark (Tirol, 23.10.2026).
 */
export function blackUnsure({ span, under, strike }: InkChar): boolean {
  return Math.max(under, strike) > 0.7 * weighed(span)
}

export interface ColourLine {
  raw: string
  /** The text in force: without the inserted characters */
  old: string
  /** The draft's text: without the deleted characters */
  neu: string
  marked: boolean
  /** A character the marker could not read with certainty: rule and colour disagree, or a run's colour is unknown */
  unsure: boolean
  /** A character in a colour that is not this draft's (`Mark.foreign`) */
  foreign: boolean
  x0: number
  x1: number
  page: number
  /** The line's words as the document marks them (`lineSegments`); absent where they could not be traced */
  segments?: LawDiffSegment[]
  /** Where the line names the law the lines below it belong to (`landTguColour.ts`, `lawNamed`); the flow takes it as the law and reads no text from it */
  law?: string
}

/**
 * Each character's [start, end] along x. A glyph takes its own advance at
 * the run's font size; what the run is wider than its glyphs is the word
 * spacing of a justified line, and goes to its spaces. Spread over every
 * character instead, it put a struck comma two points right of its rule
 * (Tirol 722/2026).
 */
function spans(run: ColourRun): [number, number][] {
  const chars = [...run.s]
  const known = (run.widths ?? []).filter((w) => w > 0)
  const average = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 500
  const own = chars.map((c, k) => (/\s/.test(c) ? 0 : run.widths && run.widths[k]! > 0 ? run.widths[k]! : average) * run.h / 1000)
  const spaces = chars.filter((c) => /\s/.test(c)).length
  const rest = run.w - own.reduce((a, b) => a + b, 0)
  let scale = 1
  if (spaces && rest >= 0) chars.forEach((c, k) => { if (/\s/.test(c)) own[k] = rest / spaces })
  else scale = run.w / (own.reduce((a, b) => a + b, 0) || 1)
  const out: [number, number][] = []
  let acc = run.x
  for (const w of own) {
    out.push([acc, acc + w * scale])
    acc += w * scale
  }
  return out
}

/**
 * One column's runs → its lines, top to bottom, each character with its hue
 * and the rules beside it. `body` is the text's own size: runs smaller than
 * 0.8 of it are set into the line beside them, a superscript „²" sits 3 pt
 * above its line and would be a line of its own, „m" on one and „2" on the
 * next (Tirol 133/2026). Tirol takes the column's largest size; a document
 * with a larger title on its first page passes the size of its text.
 */
export function inkLines(runs: readonly ColourRun[], rules: ColourTguPage['rules'], page: number, body = Math.max(...runs.map((r) => r.h))): InkLine[] {
  const byLine: { y: number; h: number; runs: ColourRun[] }[] = []
  const small = (r: ColourRun) => r.h < 0.8 * body
  for (const r of [...runs].filter((r) => !small(r)).sort((a, b) => b.y - a.y)) {
    const line = byLine.find((l) => Math.abs(l.y - r.y) <= 2)
    if (line) line.runs.push(r)
    else byLine.push({ y: r.y, h: r.h, runs: [r] })
  }
  for (const r of runs.filter(small)) {
    const line = byLine.filter((l) => Math.abs(l.y - r.y) <= 0.6 * l.h).sort((a, b) => Math.abs(a.y - r.y) - Math.abs(b.y - r.y))[0]
    if (line) line.runs.push(r)
    else byLine.push({ y: r.y, h: r.h, runs: [r] })
  }
  byLine.sort((a, b) => b.y - a.y)
  const lines: InkLine[] = []
  for (const { runs: lineRuns, y: baseline, h: size } of byLine) {
    lineRuns.sort((a, b) => a.x - b.x)
    const chars: InkChar[] = []
    let lastEnd = -1
    for (const r of lineRuns) {
      if (lastEnd >= 0 && r.x - lastEnd > 1 && chars.length && chars.at(-1)!.c !== ' ' && !r.s.startsWith(' ')) {
        chars.push({ c: ' ', hue: null, span: [lastEnd, r.x], under: 0, strike: 0 })
      }
      const xs = spans(r)
      /** How much of [a, b] the rules in the window cover */
      const cover = ([a, b]: [number, number], [lo, hi]: readonly [number, number]) => rules.reduce((sum, q) => {
        // Against the line's baseline: a superscript's rule is its line's.
        const mid = (q[1] + q[3]) / 2
        if (mid < baseline + lo * size || mid > baseline + hi * size) return sum
        return sum + Math.max(0, Math.min(b, q[2]) - Math.max(a, q[0]))
      }, 0)
      ;[...r.s].forEach((c, k) => {
        if (/\s/.test(c)) return chars.push({ c, hue: null, span: xs[k]!, under: 0, strike: 0 })
        if (!r.colour) return chars.push({ c, hue: undefined, span: xs[k]!, under: 0, strike: 0 })
        chars.push({ c, hue: r.colour[k] ?? null, span: xs[k]!, under: cover(xs[k]!, UNDERLINE), strike: cover(xs[k]!, STRIKE) })
      })
      lastEnd = r.x + r.w
    }
    const last = lineRuns.at(-1)!
    lines.push({ chars, x0: lineRuns[0]!.x, x1: last.x + last.w, y: baseline, size, page })
  }
  return lines
}

/** A line's characters as they stand, unmarked: for telling furniture and names apart before the marks are read. */
export function inkText(line: InkLine): string {
  return line.chars.map((ch) => ch.c).join('').replace(/\s+/g, ' ').trim()
}

/** A line read by a reader's marks → its text in force and its draft's text; null where it holds no text. */
export function markedLine(line: InkLine, mark: Marker): ColourLine | null {
  const chars = line.chars.map((ch) => ({ c: ch.c, ...(/\s/.test(ch.c) ? { ins: false, del: false, unsure: false } : mark(ch)) }))
  const text = (keep: (c: (typeof chars)[number]) => boolean) => {
    // Where a left-out run held a space, its neighbours stay two words (`tguLines`).
    let out = ''
    let gap = false
    for (const c of chars) {
      if (!keep(c)) {
        gap ||= /\s/.test(c.c)
        continue
      }
      if (gap && out && !/\s$/.test(out) && !/\s/.test(c.c)) out += ' '
      gap = false
      out += c.c
    }
    // A word left out between a space and a punctuation mark leaves the
    // space: „Personen sowie Lehrlinge." without the underlined words reads
    // „Personen ." (Tirol 730/2026), „228/2021 BGBl. I Nr. 98/2025," without
    // the underlined number „228/2021 ," (575/2026).
    return out.replace(/\s+/g, ' ').replace(/ (?=[.,;:)])/g, '').trim()
  }
  const raw = text(() => true)
  if (!raw) return null
  const ink = chars.filter((c) => c.c.trim() !== '')
  const old = text((c) => !c.ins)
  const neu = text((c) => !c.del)
  const segments = lineSegments(chars, old, neu)
  return {
    raw,
    old,
    neu,
    ...(segments ? { segments } : {}),
    marked: ink.some((c) => c.ins || c.del),
    unsure: ink.some((c) => c.unsure),
    foreign: ink.some((c) => !!c.foreign),
    x0: line.x0,
    x1: line.x1,
    page: line.page,
  }
}
