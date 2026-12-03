/**
 * The pages of a Land's Textgegenüberstellung that marks its changes by
 * colour and rule, with each character's colour — 03.12.2026.
 *
 * Some Länder set the Textgegenüberstellung as ONE text, the law as it would
 * read with the draft's changes marked in it: what the draft deletes in
 * colour and struck through, what it adds in colour and underlined, the rest
 * in black. Tirol does (`landTguTirol.ts`: blue #2e97d3, red deletions);
 * Vorarlberg and the Steiermark do too (research memo
 * `docs/research/tgu-steiermark-vorarlberg.md`). Their readers need the
 * drawing, not only the text layer: the rules come from the operator list,
 * the colour with each glyph.
 *
 * WHY THE HUE IS KEPT, not only „coloured or not": a document marks its
 * changes in its own two colours, and a third one means something else —
 * Vorarlberg sets a separate draft's changes in green (#00b050). So each
 * character carries a hue class (`Hue`), normalised, never a fixed value:
 * the Steiermark changes its blue from document to document. Black and the
 * greys carry none. Tirol asks only whether a character has a hue at all, so
 * for Tirol this loader decides exactly as before.
 *
 * The page may be turned (/Rotate 90) and its content drawn under a scaled
 * CTM, as Tirol's is: every box goes through the CTM and the viewport, like
 * the text, and comes out upright.
 */
import type { AnnexPage } from '../annex/annexPdf'
import { withPdf, type PdfDocument } from '../text/pdfDocument'

/** One text run, upright, in PDF user space (y upwards), each character with its colour. */
export interface ColourRun {
  s: string
  x: number
  y: number
  w: number
  /** The font size */
  h: number
  /** Per character of `s`: the hue it is drawn in, null for black or grey (`hueOf`); the array is null where the run could not be matched to its glyphs */
  colour: (Hue | null)[] | null
  /** Per character of `s`: its advance width in 1/1000 em; null as above */
  widths: number[] | null
}

/** A page as the colour readers need it: the runs and the thin rules, both upright. */
export interface ColourTguPage {
  width: number
  runs: ColourRun[]
  /** [x0, y0, x1, y1] of every filled box at most 2.5 pt high, upright */
  rules: [number, number, number, number][]
}

type Matrix = [number, number, number, number, number, number]

function compose(m: readonly number[], n: readonly number[]): Matrix {
  return [
    m[0]! * n[0]! + m[2]! * n[1]!,
    m[1]! * n[0]! + m[3]! * n[1]!,
    m[0]! * n[2]! + m[2]! * n[3]!,
    m[1]! * n[2]! + m[3]! * n[3]!,
    m[0]! * n[4]! + m[2]! * n[5]! + m[4]!,
    m[1]! * n[4]! + m[3]! * n[5]! + m[5]!,
  ]
}

const apply = (m: readonly number[], x: number, y: number) => ({ x: m[0]! * x + m[2]! * y + m[4]!, y: m[1]! * x + m[3]! * y + m[5]! })

/** A rule is a filled box at most this high (upright), and wider than a speck. */
const RULE_MAX_HEIGHT = 2.5
const RULE_MIN_WIDTH = 1.5

/**
 * The hue class a character is drawn in. Normalised, never a fixed value:
 * the Steiermark changes its blue from document to document, and a document
 * is read by its own two colours and any third.
 */
export type Hue = 'red' | 'green' | 'blue' | 'other'

/**
 * A fill → its hue class, null for black and the greys. Grey first: every
 * channel within 40 of the others carries no hue — the test Tirol has always
 * read by, kept to the value, so that its coloured / not coloured is
 * unchanged. Then the HSL hue angle: red below 20° or from 330°, green from
 * 70° to below 170°, blue from 170° to below 260°, the rest other. Seen in the
 * survey (03.12.2026): red #b5082e, #c00000, #ff0000; blue #2e97d3 (Tirol),
 * #376e96, #0000ff, #548dd4, #4bacc6 and the pale #95b3d7 (spread 66, over
 * the line); green #00b050 (Vorarlberg's separate draft), #92d050; other
 * #8064a2.
 */
export function hueOf(fill: string): Hue | null {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(fill)
  if (!m) return null
  const [r, g, b] = [m[1]!, m[2]!, m[3]!].map((h) => parseInt(h, 16)) as [number, number, number]
  const max = Math.max(r, g, b)
  const spread = max - Math.min(r, g, b)
  if (spread <= 40) return null
  const sector = max === r ? ((g - b) / spread + 6) % 6 : max === g ? (b - r) / spread + 2 : (r - g) / spread + 4
  const angle = sector * 60
  if (angle < 20 || angle >= 330) return 'red'
  if (angle >= 70 && angle < 170) return 'green'
  if (angle >= 170 && angle < 260) return 'blue'
  return 'other'
}

/* eslint-disable @typescript-eslint/no-explicit-any -- pdf.js's operator arguments and text items */
/**
 * The document's bytes → its pages, upright. The text comes from the text
 * layer, the colour and the rules from the operator list, and the two are
 * joined by the glyphs both draw in the same order.
 */
export async function colourTguPages(bytes: Uint8Array): Promise<ColourTguPage[]> {
  return withPdf(bytes, colourPagesOfDocument)
}

async function colourPagesOfDocument(doc: PdfDocument): Promise<ColourTguPage[]> {
  const { getResolvedPDFJS } = await import('unpdf')
  const { OPS } = (await getResolvedPDFJS()) as any
  const showText = new Set([OPS.showText, OPS.showSpacedText, OPS.nextLineShowText, OPS.nextLineSetSpacingShowText])
  const pages: ColourTguPage[] = []
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n)
    const viewport = page.getViewport({ scale: 1 })
    const ops = await page.getOperatorList()
    const rawRules: { m: Matrix; box: [number, number, number, number] }[] = []
    const glyphs: { u: string; w: number; colour: Hue | null }[] = []
    let ctm: Matrix = [1, 0, 0, 1, 0, 0]
    let fill = '#000000'
    const stack: { ctm: Matrix; fill: string }[] = []
    for (let i = 0; i < ops.fnArray.length; i++) {
      const fn = ops.fnArray[i]
      const args = ops.argsArray[i] as any[]
      if (fn === OPS.save) stack.push({ ctm, fill })
      else if (fn === OPS.restore) ({ ctm, fill } = stack.pop() ?? { ctm, fill })
      else if (fn === OPS.transform) ctm = compose(ctm, args)
      else if (fn === OPS.paintFormXObjectBegin) {
        stack.push({ ctm, fill })
        if (Array.isArray(args[0]) || ArrayBuffer.isView(args[0])) ctm = compose(ctm, Array.from(args[0] as ArrayLike<number>))
      } else if (fn === OPS.paintFormXObjectEnd) ({ ctm, fill } = stack.pop() ?? { ctm, fill })
      else if (fn === OPS.setFillRGBColor) fill = typeof args[0] === 'string' ? args[0] : `#${Array.from(args as number[]).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`
      else if (fn === OPS.setFillGray) fill = '#000000'
      else if (fn === OPS.constructPath) {
        const box = args.at(-1)
        if (box && box.length === 4) rawRules.push({ m: ctm, box: Array.from(box as ArrayLike<number>) as [number, number, number, number] })
      } else if (showText.has(fn)) {
        const colour = hueOf(fill)
        for (const g of (args.at(-1) as any[]) ?? []) {
          if (g && typeof g === 'object' && typeof g.unicode === 'string') glyphs.push({ u: g.unicode, w: g.width ?? 0, colour })
        }
      }
    }
    const content = await page.getTextContent()
    const items = (content.items as any[]).filter((it) => typeof it.str === 'string' && it.str.length)
    pages.push(upright(viewport, items, glyphs, rawRules))
    page.cleanup()
  }
  // Ended by `withPdf`, not only cleaned up: nothing returned holds a pdf.js object.
  return pages
}

/**
 * The visible glyphs as characters, each with the glyph it came from: the
 * text layer normalises („ﬁ" → „fi"), the glyph keeps the ligature.
 */
function glyphChars(glyphs: readonly { u: string }[]): { text: string; of: number[] } {
  let text = ''
  const of: number[] = []
  glyphs.forEach((g, k) => {
    for (const c of g.u.normalize('NFKC')) {
      if (/\s/.test(c)) continue
      text += c
      of.push(k)
    }
  })
  return { text, of }
}

function upright(
  viewport: { transform: number[]; width: number; height: number },
  items: any[],
  glyphs: { u: string; w: number; colour: Hue | null }[],
  rawRules: { m: Matrix; box: [number, number, number, number] }[],
): ColourTguPage {
  const vp = viewport.transform
  // The quarter turn the text runs in, as `uprightRuns` decides it (annexPdfPages.ts).
  const turns = new Map<number, number>()
  const placed = items.map((it) => ({ it, m: compose(vp, it.transform) }))
  for (const p of placed) {
    if (!p.it.str.trim()) continue
    const q = ((Math.round(Math.atan2(p.m[1], p.m[0]) / (Math.PI / 2)) % 4) + 4) % 4
    turns.set(q, (turns.get(q) ?? 0) + 1)
  }
  const quarter = [...turns].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0
  const cos = Math.round(Math.cos((quarter * Math.PI) / 2))
  const sin = Math.round(Math.sin((quarter * Math.PI) / 2))
  const place = (x: number, y: number) => ({ x: x * cos + y * sin, y: x * sin - y * cos })
  const corners = [place(0, 0), place(viewport.width, 0), place(viewport.width, viewport.height), place(0, viewport.height)]
  const minX = Math.min(...corners.map((c) => c.x))
  const minY = Math.min(...corners.map((c) => c.y))
  const width = Math.max(...corners.map((c) => c.x)) - minX

  const g = glyphChars(glyphs)
  let cursor = 0
  const runs: ColourRun[] = placed.map(({ it, m }) => {
    const at = place(m[4], m[5])
    const chars = [...(it.str as string)]
    // Both sides through NFKC: the text layer keeps „²" and „…" that the
    // glyph's own string may spell „2" and „..." — or the other way round.
    const visible: { k: number; at: number }[] = []
    let want = ''
    chars.forEach((c, k) => {
      if (/\s/.test(c)) return
      visible.push({ k, at: want.length })
      want += c.normalize('NFKC').replace(/\s/g, '')
    })
    let colour: (Hue | null)[] | null = null
    let widths: number[] | null = null
    if (want) {
      const found = g.text.indexOf(want, cursor)
      // Near the cursor only: the same word further down is another run.
      if (found >= 0 && found - cursor < 400) {
        colour = chars.map(() => null)
        widths = chars.map(() => -1)
        for (const { k, at } of visible) {
          const glyph = glyphs[g.of[found + at]!]!
          colour[k] = glyph.colour
          widths[k] = glyph.w
        }
        cursor = found + want.length
      }
    }
    return {
      s: it.str,
      x: at.x - minX,
      y: at.y - minY,
      w: it.width ?? 0,
      h: it.height || Math.hypot(m[2], m[3]) || 10,
      colour,
      widths,
    }
  })

  const rules: ColourTguPage['rules'] = []
  for (const { m, box } of rawRules) {
    const full = compose(vp, m)
    const pts = [apply(full, box[0], box[1]), apply(full, box[2], box[1]), apply(full, box[2], box[3]), apply(full, box[0], box[3])].map((p) => place(p.x, p.y))
    const xs = pts.map((p) => p.x - minX)
    const ys = pts.map((p) => p.y - minY)
    const r: [number, number, number, number] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
    if (r[3] - r[1] < RULE_MAX_HEIGHT && r[2] - r[0] > RULE_MIN_WIDTH) rules.push(r)
  }
  return { width, runs, rules }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/**
 * A page from `colourTguPages`, not from the text layer (`pagesOf`): only
 * such a page knows the rules and the colour a reader needs.
 */
export const isColourPage = (p: AnnexPage | ColourTguPage): p is ColourTguPage => 'runs' in p && 'rules' in p
