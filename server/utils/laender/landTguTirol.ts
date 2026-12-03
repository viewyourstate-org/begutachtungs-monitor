/**
 * Tirol's Textgegenüberstellung, read into §§ (`landTguService`) — 23.10.2026.
 *
 * NOT TWO COLUMNS OF OLD AGAINST NEW. The document looks like the Bund's
 * template — landscape, two columns — but it is Oberösterreich's format
 * (`landTgu.ts`) set like a newspaper: ONE text, the law as it would read
 * with the draft's changes marked in it, flowing down the left column and on
 * at the top of the right one, page by page. What the draft deletes is set
 * in colour and struck through, what it adds in colour and underlined, the
 * rest in black (blue #2e97d3 on 722/2026, red deletions on 723/2026);
 * unchanged stretches are left out with a note („§§ 1 bis 3
 * unverändert."). So a § whose whole text is new stands as the struck old
 * text and, right after it, the underlined new one — on 722/2026 § 4's old
 * Abs. 1 to 3 fill the left column and its new Abs. 1 runs on into the
 * right, which is what made the two columns look like two versions.
 *
 * Read as OÖ's is read: leave out the underlined characters and the text in
 * force remains, leave out the struck ones and the draft's text remains.
 * What is Tirol's own:
 *
 *  - The page is a portrait page turned by /Rotate 90, and its content is
 *    drawn under a scaled CTM (0.24, then 4.17). The rules therefore come out
 *    of the operator list as tall thin boxes in a frame of their own;
 *    `landTguPdf.ts` reads the box raw and finds none. `landTguColourPages.ts`
 *    puts every box through the CTM and the viewport, like the text.
 *  - The colour is a second witness. A character that a rule marks must be
 *    coloured, and a coloured one must be marked; where the two disagree the
 *    line is unsure and its § is withheld. Rules alone cannot tell a strike from a
 *    rule that merely passes near a line, the colour alone cannot tell a
 *    deletion from an addition — together they can, or the § is not shown.
 *  - The flow, not a row, is the unit: a § runs from its heading — centred
 *    in its column, „§ 4" — to the next heading, elision note or Artikel,
 *    across columns and pages.
 *
 * WITHHELD, never guessed (the one error this layer must not make is a false
 * „entfällt", „neu" or „geändert"): a § with an unsure line; a § on a
 * page whose two columns cannot be told apart; a § that stands twice under
 * the same law other than as the struck old and the underlined new twin. A §
 * whose heading carries two numbers, „§ 72 74" — 72 struck, 74 underlined —
 * is renumbered, and read as one § under its new number that comes from
 * the old one (`TguParagraph.from`, 26.10.2026; withheld under both until
 * then).
 * Such a § is handed on without text, so that `compareTgu` names it as not
 * shown wherever RIS knows its number. Everything else that comes out is
 * still checked against RIS (`compareTgu`).
 *
 * Measured on the 10 Textgegenüberstellungen the Landtag lists (2026; it
 * files none for earlier years): 0 lines unsure in 6 of them, 15–20 in
 * three (adjacent struck and underlined letters, a struck list of federal
 * laws), one page without a gutter (a table, 274/2026). Every shown „neu"
 * and „entfallen" of the six drafts still in Begutachtung or before the
 * Landtag was checked against the draft's own amending instructions.
 *
 * ONLY PAGES FROM `colourTguPages` (`landTguColourPages.ts`) CAN BE READ:
 * the text layer alone (`pagesOf`) knows neither rules nor colour. That
 * loader keeps each character's hue; Tirol asks only whether it has one.
 *
 * Since 03.12.2026 the lines come from `landTguColourLines.ts` and the §
 * flow from `landTguColourFlow.ts`, which Vorarlberg and the Steiermark
 * share (`landTguColour.ts`); what stays here is Tirol's own: the page's
 * two columns (`pageLines`), how Tirol's colour and rule are read
 * (`tirolMark`), and the law an Artikel's title names (`lawOfArticle`).
 */
import type { AnnexPage } from '../annex/annexPdf'
import { isColourPage, type ColourRun, type ColourTguPage } from './landTguColourPages'
import { inkLines, markedLine, type ColourLine, type InkChar } from './landTguColourLines'
import { colourFlow, PARA_RE } from './landTguColourFlow'
import type { TguParagraph, TguReading } from './landTgu'

/* ------------------------------------------------------------------ *
 * Lines
 * ------------------------------------------------------------------ */

/** A line of one of Tirol's columns (`ColourLine`). */
export type TirolLine = ColourLine

/**
 * How a character is marked. The COLOUR decides whether it is marked at
 * all — it comes with the glyph and is exact — and the rule beside it which
 * way: the rule's ends are where our estimate of the characters' widths can
 * be half a letter off (722/2026: a struck comma, the „H" an underline began
 * at). So a coloured character takes the kind of rule that overlaps more of
 * it; with none, or a tie, it is unsure. A black one under a rule is unsure
 * only where the rule covers most of it — at its edge, that is the estimate.
 */
function tirolMark({ span, hue, under, strike }: InkChar): { ins: boolean; del: boolean; unsure: boolean } {
  // A run whose colour is not known: every character of it is unsure.
  if (hue === undefined) return { ins: false, del: false, unsure: true }
  const w = Math.max(span[1] - span[0], 0.5)
  if (hue === null) return { ins: false, del: false, unsure: Math.max(under, strike) > 0.7 * w }
  if (under > strike && under > 0.2 * w) return { ins: true, del: false, unsure: false }
  if (strike > under && strike > 0.2 * w) return { ins: false, del: true, unsure: false }
  return { ins: false, del: false, unsure: true }
}

/** One column's lines, top to bottom. */
function columnLines(runs: readonly ColourRun[], rules: ColourTguPage['rules'], page: number): TirolLine[] {
  return inkLines(runs, rules, page).flatMap((line) => markedLine(line, tirolMark) ?? [])
}

/** The page head, „1 von 12". */
const PAGE_HEAD_RE = /^\d+ von \d+$/
/** The columns' gutter must lie between these x on a landscape page (842 wide): measured 403 → 439. */
const GUTTER_RANGE = [0.38, 0.62] as const
const MIN_GUTTER = 12

/**
 * A page → its two columns' lines, left then right; null where no clear
 * gutter parts them — a run across the middle, or text on one side only of
 * a page that has neither (the reading order would be ours).
 */
export function pageLines(page: ColourTguPage, n: number): { left: TirolLine[]; right: TirolLine[] } | null {
  const runs = page.runs.filter((r) => r.s.trim() && !PAGE_HEAD_RE.test(r.s.trim()))
  if (!runs.length) return { left: [], right: [] }
  const lo = page.width * GUTTER_RANGE[0]
  const hi = page.width * GUTTER_RANGE[1]
  // The widest x interval in [lo, hi] that no run covers.
  const covered = runs.map((r) => [r.x, r.x + r.w] as const).filter(([a, b]) => b > lo && a < hi).sort((a, b) => a[0] - b[0])
  let best: [number, number] | null = null
  let at = lo
  for (const [a, b] of covered) {
    if (a - at > (best ? best[1] - best[0] : 0)) best = [at, a]
    at = Math.max(at, b)
  }
  if (hi - at > (best ? best[1] - best[0] : 0)) best = [at, hi]
  if (!best || best[1] - best[0] < MIN_GUTTER) return null
  const split = (best[0] + best[1]) / 2
  const rulesOf = (left: boolean) => page.rules.filter((q) => ((q[0] + q[2]) / 2 < split) === left)
  return {
    left: columnLines(runs.filter((r) => r.x < split), rulesOf(true), n),
    right: columnLines(runs.filter((r) => r.x >= split), rulesOf(false), n),
  }
}

/* ------------------------------------------------------------------ *
 * §§
 * ------------------------------------------------------------------ */

/**
 * The law an Artikel's title names: „Änderung des Tiroler
 * Raumordnungsgesetzes 2022" → „Tiroler Raumordnungsgesetz 2022". One of
 * the laws the draft's title lists where it is one of them; else the name
 * itself — a draft „über weitere Anpassungen der Tiroler
 * Landesrechtsordnung" (728/2026) lists none. A name RIS does not know
 * costs nothing: `compareTgu` then finds the § by its words.
 */
export function lawOfArticle(title: string, laws: readonly string[]): string | null {
  const m = /^Änderung (?:des|der) (.+)$/.exec(title.replace(/\s+/g, ' ').trim())
  if (!m) return null
  // The genitive back to the name: „-gesetzes" → „-gesetz"; a title that
  // already prints the nominative (723/2026, Art. III) stays as it is.
  const name = m[1]!.replace(/(gesetz|Gesetz|statut|Statut)es\b/g, '$1')
  const fold = (x: string) => x.replace(/\s+/g, ' ').toLowerCase()
  return laws.find((l) => fold(l) === fold(name)) ?? laws.find((l) => fold(name).startsWith(fold(l))) ?? name
}

/**
 * The §§ of the flow. Each § from its centred heading to the next heading,
 * elision note, division or Artikel; filed under the one law the draft
 * amends, or in a package under the law its Artikel names (null where it
 * names none we know — RIS decides then, `compareTgu`).
 */
export function tirolParagraphs(pages: readonly ColourTguPage[], laws: readonly string[]): TguParagraph[] {
  return tirolReading(pages, laws).paragraphs
}

/** `tirolParagraphs`, and how many pages had no gutter and so were not read (26.10.2026). */
function tirolReading(pages: readonly ColourTguPage[], laws: readonly string[]): TguReading {
  return colourFlow(pages.map((page, n) => {
    const cols = pageLines(page, n + 1)
    // No gutter: the page's reading order would be ours (`FlowPage`). Its
    // headings are runs of their own, „§ 4", wherever they stand.
    if (!cols) return { columns: null, headings: page.runs.filter((r) => PARA_RE.test(r.s.trim())).sort((a, b) => b.y - a.y || a.x - b.x).map((r) => r.s.trim()) }
    return { columns: [{ lines: cols.left }, { lines: cols.right }] }
  }), laws, { lawOfArticle })
}

/**
 * The §§ of the document. Only pages from `colourTguPages` can be read: the
 * text layer alone (`pagesOf`) has neither the rules nor the colour, and
 * without them a struck and an underlined word read alike — so it yields
 * nothing rather than a guess.
 */
export function tirolTguParagraphs(pages: readonly (AnnexPage | ColourTguPage)[], laws: readonly string[]): TguParagraph[] {
  return tirolTguReading(pages, laws).paragraphs
}

/** `tirolTguParagraphs`, with the pages it did not read (`TguReading`). */
export function tirolTguReading(pages: readonly (AnnexPage | ColourTguPage)[], laws: readonly string[]): TguReading {
  if (!pages.length || !pages.every(isColourPage)) return { paragraphs: [] }
  return tirolReading(pages, laws)
}
