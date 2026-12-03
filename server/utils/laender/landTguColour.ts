/**
 * The one-column Textgegenüberstellung marked in colour: Vorarlberg's
 * „Kunsttext" and the Steiermark's — 03.12.2026 (research memo
 * `docs/research/tgu-steiermark-vorarlberg.md`, package 2 of its plan).
 *
 * Both Länder print Word's tracked changes: ONE text, the law as the draft
 * would have it, what it adds in one colour and what it deletes in another,
 * in one column. Read as Oberösterreich's one-column form and Tirol's are
 * read: leave out the added characters and the text in force remains, leave
 * out the deleted ones and the draft's text remains. The § flow is Tirol's
 * (`landTguColourFlow.ts`); what is this reader's own:
 *
 * THE FORM IS DECIDED ONCE PER DOCUMENT (`documentForm`), not per character.
 * Two forms are seen (survey of 24.11.2026, eight documents):
 *  - ruled: an addition in colour AND underlined, a deletion in colour AND
 *    struck — Vorarlberg (red #b5082e underlined, blue #2e97d3 struck, in
 *    all three), and a Steiermark document of 2017 that sets both in red;
 *  - colour only: an addition in colour with NO rule, a deletion in colour
 *    and struck — the Steiermark since the XVII. period (Baugesetznovelle
 *    2027: 27,740 red characters without a rule, 25,253 blue struck).
 * Only in the second form is a coloured character without a rule an
 * addition. The form is told by the share of the coloured characters not
 * struck that stand underlined: from 5 % the document underlines and is
 * ruled; below it, with something struck, colour only. Not „no underline at
 * all": the Baugesetznovelle 2027 underlines 257 of its 27,997 red
 * characters. Where the document underlines or strikes and no hue keeps to
 * the ruled form on that side, the form is not known and every coloured
 * character is unsure.
 *
 * THE COLOUR IS A SECOND WITNESS, as in Tirol, and more: the document's own
 * two hues are the most frequent hue of what it adds and of what it
 * deletes, and a mark must carry its side's hue. A struck character in the
 * hue of additions, an underlined one in the hue of deletions, a coloured
 * one without a rule in the ruled form: unsure, and its § is withheld.
 * Never a fixed colour value: the Steiermark changes its blue (#2e97d3,
 * #376e96).
 *
 * A THIRD COLOUR IS ANOTHER DRAFT'S. Vorarlberg's Betreiberpflichten
 * (34773103) sets the changes of a separate draft, the
 * Naturschutz-Deregulierungsgesetz 2026, in green, and its footnote says
 * so; its Baugesetz (34853902) prints the same footnote. A § with a
 * character in a hue that is neither of the document's two is withheld with
 * its own reason (`because: 'foreign'`): which change is this draft's is
 * not read.
 *
 * THE PAGE'S FURNITURE is not a §'s text: the foot „Seite 1 von 16", the
 * footnotes under the text (smaller than it, below its last line), the
 * title „Textgegenüberstellung (Kunsttext)" and „Entwurf – Stand: …" over
 * it, and Vorarlberg's note under a §, „*) Fassung LGBl.Nr. 44/2007, …",
 * which RIS does not carry as the law's text either. A heading's footnote
 * mark, „§ 22*)", is read by the flow.
 *
 * THE LAW is named where the document names it: Vorarlberg prints each
 * law's name over the list of its Landesgesetzblätter („Baugesetz" /
 * „LGBl.Nr. 52/2001, 23/2003, …"), under its Artikel in a package; the
 * draft's title („Gesetz über eine Änderung des Baugesetzes") is a form
 * `amendedLawsOf` does not read.
 *
 * STEIERMARK, tested on its five saved documents and not switched on
 * (PALLAST answers the monitor with 403 since 25.11.2026; package 4 of the
 * plan): the table of contents is skipped, „[§§ 6 bis 13 unverändert]" and
 * „§§ 29 bis 30 unverändert" are elisions (`landTguColourFlow.ts`), and a §
 * the document leaves out without a note is absent, never „entfallen" —
 * `compareTgu` says „entfallen" only of a § printed with its text struck.
 */
import type { AnnexPage } from '../annex/annexPdf'
import { isColourPage, type ColourRun, type ColourTguPage, type Hue } from './landTguColourPages'
import { inkLines, inkText, markedLine, type ColourLine, type InkChar, type InkLine, type Mark, type Marker } from './landTguColourLines'
import { CENTRED_INDENT, colourFlow, type FlowPage } from './landTguColourFlow'
import { lawOfArticle } from './landTguTirol'
import type { TguReading } from './landTgu'

/* ------------------------------------------------------------------ *
 * The form
 * ------------------------------------------------------------------ */

export interface DocumentForm {
  /** `ruled`: colour and rule mark both sides; `colourOnly`: an addition has no rule; `unknown`: neither holds, every coloured character is unsure */
  kind: 'ruled' | 'colourOnly' | 'unknown'
  /** The hue the document adds in, and the hue it deletes in; null where it does neither */
  ins: Hue | null
  del: Hue | null
}

/**
 * Below this share of the coloured characters not struck standing
 * underlined, the colour-only form (the Baugesetznovelle 2027: 0.9 %); from
 * it, the document underlines, and is ruled. Counted over every hue: where
 * another draft's colour stands without a rule (Vorarlberg's green, 5 % of
 * Betreiberpflichten's coloured characters), the ruled form still holds,
 * and that colour stays a third one (`ruledHue`).
 */
const COLOUR_ONLY_SHARE = 0.05
const UNKNOWN: DocumentForm = { kind: 'unknown', ins: null, del: null }

/** The rule a character stands under: the kind that covers more of it, and at least a fifth (Tirol's `tirolMark`). */
function ruleOf({ span, under, strike }: InkChar): 'under' | 'strike' | null {
  const w = Math.max(span[1] - span[0], 0.5)
  if (under > strike && under > 0.2 * w) return 'under'
  if (strike > under && strike > 0.2 * w) return 'strike'
  return null
}

/** The most frequent hue of a tally that `may` take; null where none. */
function mostOf(tally: ReadonlyMap<Hue, number>, may: (hue: Hue) => boolean = () => true): Hue | null {
  return [...tally].filter(([hue]) => may(hue)).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
}

/**
 * In the ruled form a hue of this draft stands under a rule, all but the
 * estimate's edges: at most this share of its characters without one.
 * Vorarlberg's other draft, in green, has 1,305 of its 2,198 characters
 * without a rule (Betreiberpflichten); this draft's red and blue, a few
 * dozen of tens of thousands.
 */
const BARE_SHARE_OF_OWN = 0.05

/** The document's form, from every coloured character of its text (furniture left out). */
export function documentForm(lines: readonly InkLine[]): DocumentForm {
  const tallies = { under: new Map<Hue, number>(), strike: new Map<Hue, number>(), bare: new Map<Hue, number>() }
  for (const line of lines) {
    for (const ch of line.chars) {
      if (!ch.hue) continue
      const tally = tallies[ruleOf(ch) ?? 'bare']
      tally.set(ch.hue, (tally.get(ch.hue) ?? 0) + 1)
    }
  }
  const sum = (m: ReadonlyMap<Hue, number>) => [...m.values()].reduce((a, b) => a + b, 0)
  const [under, struck, bare] = [sum(tallies.under), sum(tallies.strike), sum(tallies.bare)]
  /**
   * Whether a hue keeps to the ruled form. Not the most frequent struck hue
   * alone: on four pages of Betreiberpflichten the other draft's green is
   * struck more often than this draft's blue, and taken for this draft's,
   * the other draft's deletions would read as this draft's. Here green fails
   * the form and stays a third colour, whatever its count.
   */
  const ruledHue = (hue: Hue) => (tallies.bare.get(hue) ?? 0) <= BARE_SHARE_OF_OWN * ((tallies.under.get(hue) ?? 0) + (tallies.strike.get(hue) ?? 0) + (tallies.bare.get(hue) ?? 0))
  // Nothing coloured but struck, or nothing coloured at all: there is no addition to tell.
  if (!under && !bare) return { kind: 'ruled', ins: null, del: mostOf(tallies.strike) }
  const share = under / (under + bare)
  if (share >= COLOUR_ONLY_SHARE) {
    const form: DocumentForm = { kind: 'ruled', ins: mostOf(tallies.under, ruledHue), del: mostOf(tallies.strike, ruledHue) }
    // The document underlines, or strikes, and no hue keeps to the form on that side: its colours are not read (this draft's hue would pass for a third one).
    return (under && !form.ins) || (struck && !form.del) ? UNKNOWN : form
  }
  // Colour only: an addition has no rule, so the form tells no other draft's hue apart — none is seen in the Steiermark's documents.
  if (struck) return { kind: 'colourOnly', ins: mostOf(tallies.bare), del: mostOf(tallies.strike) }
  return UNKNOWN
}

const PLAIN: Mark = { ins: false, del: false, unsure: false }
const UNSURE: Mark = { ins: false, del: false, unsure: true }
const INS: Mark = { ins: true, del: false, unsure: false }
const DEL: Mark = { ins: false, del: true, unsure: false }

/** How a character is read in a document of this form. */
export function formMarker(form: DocumentForm): Marker {
  return (ch) => {
    // A run whose colour is not known: unsure, as in Tirol.
    if (ch.hue === undefined) return UNSURE
    // Black under a rule: unsure only where the rule covers most of it — at its edge, that is the estimate of its width (`tirolMark`).
    if (ch.hue === null) return { ...PLAIN, unsure: Math.max(ch.under, ch.strike) > 0.7 * Math.max(ch.span[1] - ch.span[0], 0.5) }
    if (form.kind === 'unknown') return UNSURE
    if (ch.hue !== form.ins && ch.hue !== form.del) return { ...PLAIN, foreign: true }
    // Two hues: the hue is exact and says the side; the rule of that side
    // must touch the character. Where a deletion meets an addition, „§ 6
    // Abs. 7§ 6 Abs. 8", the estimate of a letter's width puts the red „§"
    // 0.61 under the strike and 0.39 under the underline, and lets the
    // underline end 0.02 into the red „8" (Betreiberpflichten, 34773103):
    // which rule covers MORE of it is the estimate's, not the page's.
    if (form.kind === 'ruled' && form.ins !== form.del) {
      if (ch.hue === form.ins) return ch.under > 0 ? INS : UNSURE
      return ch.strike > 0 ? DEL : UNSURE
    }
    const rule = ruleOf(ch)
    if (rule === 'strike') return ch.hue === form.del ? DEL : UNSURE
    if (form.kind === 'ruled') return rule === 'under' && ch.hue === form.ins ? INS : UNSURE
    // Colour only: a coloured character not struck is an addition, underlined or not.
    return ch.hue === form.ins ? INS : UNSURE
  }
}

/* ------------------------------------------------------------------ *
 * The page's furniture
 * ------------------------------------------------------------------ */

const PAGE_FOOT_RE = /^Seite\s+\d+\s+von\s+\d+$/
/** The document's title and Vorarlberg's „Entwurf – Stand: 6.11.2026" over it. */
const HEAD_RE = /^(?:Textgegenüberstellung\b|Entwurf\s*[-–]\s*Stand:)/
/** Vorarlberg's note under a §: „*) Fassung LGBl.Nr. 44/2007, 11/2014, …". */
const FASSUNG_NOTE_RE = /^\*\)\s*Fassung\b/
/** A line that only goes on with a list of Landesgesetzblätter: „12/2014, 17/2014, …", „Nr. 54/2015, …", „und Nr. xx/2027". */
const LGBL_MORE_RE = /^(?:und\s+)?(?:Nr\.?\s*)?(?:\d+|x+|…|\[…\])\/\d{4}\b/

/** The size the document's text is set in: the size most of its characters have. */
function bodySize(pages: readonly ColourTguPage[]): number {
  const tally = new Map<number, number>()
  for (const r of pages.flatMap((p) => p.runs)) {
    const h = Math.round(r.h * 2) / 2
    tally.set(h, (tally.get(h) ?? 0) + r.s.trim().length)
  }
  return [...tally].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 10
}

/** Word's footnote separator: a rule from the text's left edge, 144 pt wide in every Kunsttext seen. */
const SEPARATOR_WIDTH = [100, 200] as const

/** At most this many lines stand under the separator: footnotes, not a page of text. */
const FOOTNOTE_LINES = 8

/**
 * Where the page's footnotes begin: Word's separator, a rule at the text's
 * left edge with no line within 5 pt of it — an underline has its line
 * just above, a strike runs through its line (Vergabenachprüfungsgesetz,
 * 34682067, strikes a whole § with rules of every width from x 71) — and
 * no more than a few lines below it; null where the page has none.
 */
function footnoteSeparator(lines: readonly InkLine[], rules: ColourTguPage['rules']): number | null {
  if (!lines.length) return null
  const left = Math.min(...lines.map((l) => l.x0))
  const separators = rules.filter((r) => Math.abs(r[0] - left) <= 2 && r[2] - r[0] >= SEPARATOR_WIDTH[0] && r[2] - r[0] <= SEPARATOR_WIDTH[1] &&
    !lines.some((l) => Math.abs(l.y - r[1]) <= 5) &&
    lines.filter((l) => l.y < r[1]).length <= FOOTNOTE_LINES)
  return separators.length ? Math.max(...separators.map((r) => r[1])) : null
}

/**
 * A page's lines without its furniture. The footnotes stand under Word's
 * separator (`footnoteSeparator`): the Dienstrecht package sets them in the
 * text's own size, and „1 Die beabsichtigten Änderungen sind im
 * Korrekturmodus ersichtlich gemacht." stood in its § 13. Without a
 * separator, a footnote is set smaller than the text and stands below its
 * last line; a smaller line ABOVE it stays, as text — dropped there, it
 * would leave a § cut short without a trace.
 */
function withoutFurniture(lines: readonly InkLine[], rules: ColourTguPage['rules'], body: number): InkLine[] {
  const full = (l: InkLine) => l.size >= 0.95 * body
  const separator = footnoteSeparator(lines, rules)
  const bottom = separator ?? Math.min(...lines.filter(full).map((l) => l.y))
  const out: InkLine[] = []
  let note = false
  for (const line of lines) {
    const text = inkText(line)
    // The note's list may wrap; its lines go with it.
    if (note && LGBL_MORE_RE.test(text)) continue
    note = FASSUNG_NOTE_RE.test(text)
    if (note || PAGE_FOOT_RE.test(text) || HEAD_RE.test(text)) continue
    if (separator !== null ? line.y < separator : !full(line) && line.y < bottom) continue
    out.push(line)
  }
  return out
}

/* ------------------------------------------------------------------ *
 * The law
 * ------------------------------------------------------------------ */

/** „LGBl.Nr. 52/2001, 23/2003, …" at the left edge: the list under a law's name — „LGBl.Nr. LGBl.Nr. 3/1998" too (Dienstrecht, 34986492). */
const LGBL_LIST_RE = /^(?:LGBl\.?\s*Nr\.?\s*)+\d+\/\d{4}\b/
const ARTICLE_RE = /^Artikel\s+(?:[IVXL]+|\d+)$/
/** What opens a law's text: a § heading, a division, an elision note. After it no line is a law's name. */
const TEXT_OPENS_RE = /^(?:§|\[?§§|(?:\d+[a-z]?|[IVXL]+)\.\s+(?:Hauptstück|Abschnitt|Teil|Unterabschnitt)\b)/i
/** A name runs over a few lines: „Gesetz / über die Bezüge der Mitglieder … und der / Bürgermeister / (Bezügegesetz 1998)". */
const NAME_LINES = 6

/**
 * The lines with each law's name taken out of the text: the lines between
 * an Artikel heading, or the document's start, and a „LGBl.Nr." list at the
 * left edge become one line that names the law (`ColourLine.law`); the
 * list goes. Only where nothing in between opens a law's text — no § can be
 * open there, so no law text is taken for a name. Not „the centred lines
 * over the list": the Bezügegesetz's name sets its second line at the
 * margin. The name as in force (`old`): RIS knows the law by it, and a
 * Novelle's own title, underlined, adds nothing.
 */
export function lawNamed(lines: readonly ColourLine[], left: number): ColourLine[] {
  const out: ColourLine[] = []
  /** Where the lines since the last Artikel heading or the start begin in `out`; null once a law's text has opened */
  let since: number | null = 0
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    if (ARTICLE_RE.test(line.raw)) {
      out.push(line)
      since = out.length
      continue
    }
    if (TEXT_OPENS_RE.test(line.raw)) since = null
    if (!(LGBL_LIST_RE.test(line.raw) && line.x0 - left <= CENTRED_INDENT) || since === null || out.length - since < 1 || out.length - since > NAME_LINES) {
      out.push(line)
      continue
    }
    const name = out.slice(since).map((n) => n.old).join(' ').replace(/\s+/g, ' ').trim()
    // Only a title the draft adds: no name in force to look the law up by.
    if (!name) {
      out.push(line)
      continue
    }
    const names = out.splice(since)
    since = null
    // „Gesetz über die Nachprüfung der Vergabe von Aufträgen
    // (Vergabenachprüfungsgesetz)": RIS files the law by the short title in
    // the bracket, and searches it without its abbreviation
    // („Landesbedienstetengesetz 2000 - LBedG 2000", „Landesverwaltungs-
    // gerichtsgesetz, LVwG-G"). Only after a comma or a spaced dash: the
    // hyphen of „Landes-Luftreinhaltegesetz" is the name's own.
    const short = /\(([^()]*(?:gesetz|ordnung)[^()]*)\)$/i.exec(name)?.[1] ?? name
    const law = short.replace(/(?:,\s*|\s+[-–]\s+)[\p{Lu}][\p{L}.\d-]{0,15}(?:\s+\d{4})?$/u, '').trim()
    out.push({ ...names[0]!, raw: names.map((n) => n.raw).join(' '), law })
    while (i + 1 < lines.length && LGBL_MORE_RE.test(lines[i + 1]!.raw)) i++
  }
  return out
}

/** The left edge of the document's text: the x most of its lines start at. */
function textLeft(lines: readonly ColourLine[]): number {
  const tally = new Map<number, number>()
  for (const l of lines) tally.set(Math.round(l.x0), (tally.get(Math.round(l.x0)) ?? 0) + 1)
  return [...tally].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 0
}

/* ------------------------------------------------------------------ *
 * The document
 * ------------------------------------------------------------------ */

/** The document's lines as the flow reads them, and its form. */
export function colourTguLines(pages: readonly ColourTguPage[]): { form: DocumentForm; pages: ColourLine[][] } {
  const body = bodySize(pages)
  const ink = pages.map((page, n) => withoutFurniture(inkLines(page.runs.filter((r: ColourRun) => r.s.trim() && !PAGE_FOOT_RE.test(r.s.trim())), page.rules, n + 1, body), page.rules, body))
  const form = documentForm(ink.flat())
  const mark = formMarker(form)
  // „[…]" alone on its line is what Vorarlberg leaves out of a § (97 lines in
  // its five Kunsttexte, every one alone): read as the „…" the comparison
  // knows (`standsInRis`), not as a word RIS lacks. Not inside a line: the
  // Steiermark's „LGBl. Nr. […]" is a number not yet known.
  const lines = ink.flat().flatMap((line) => markedLine(line, mark) ?? []).map((l) => (l.raw === '[…]' ? { ...l, raw: '…', old: l.old && '…', neu: l.neu && '…', ...(l.segments ? { segments: l.segments.map((x) => ({ ...x, text: '…' })) } : {}) } : l))
  const named = lawNamed(lines, textLeft(lines))
  return { form, pages: pages.map((_, n) => named.filter((l) => l.page === n + 1)) }
}

/**
 * The §§ of the document. Only pages from `colourTguPages` can be read: the
 * text layer alone has neither the rules nor the colour, and without them
 * an addition and a deletion read alike — so it yields nothing rather than
 * a guess.
 */
export function colourTguReading(pages: readonly (AnnexPage | ColourTguPage)[], laws: readonly string[]): TguReading {
  if (!pages.length || !pages.every(isColourPage)) return { paragraphs: [] }
  const read = colourTguLines(pages)
  const left = textLeft(read.pages.flat())
  const flow: FlowPage[] = read.pages.map((lines) => ({ columns: [{ lines, left }] }))
  return colourFlow(flow, laws, { lawOfArticle })
}

/** Vorarlberg's „Entwurf – Stand: 6.11.2026" over the text: the version's day, where the draft's record keeps none. */
export function colourTguDated(pages: readonly { runs: readonly { s: string }[] }[]): string | null {
  const head = (pages[0]?.runs ?? []).map((r) => r.s).join(' ').replace(/\s+/g, ' ')
  const m = /Stand:\s*(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/.exec(head)
  return m ? `${m[3]}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}` : null
}
