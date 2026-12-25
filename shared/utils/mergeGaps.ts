/**
 * Gaps that stand together say each lead word once (maintainer,
 * 25.12.2026). One box on `/laender` opened two of its five lines with
 * „Nicht im Monitor". Now the gaps of one place that share a lead word are
 * one sentence: first what is missing, joined by semicolons, then the
 * reasons —
 *
 *   Nicht im Monitor: Entwürfe aus Kärnten; die Entwürfe von Vorarlberg,
 *   sobald ihre Begutachtung endet. Die Website des Landes Kärnten ist für
 *   Programme gesperrt.
 *
 * What that asks of a gap's words, where it can stand beside others:
 * - What is missing comes first, as a phrase („die Themen der
 *   Ministerialentwürfe"), and ends in a full stop; a reason follows as a
 *   sentence of its own, never behind a semicolon.
 * - A reason names what it speaks of, never „sie" or „des Landes": in the
 *   merged sentence other things stand between the two.
 * - What it means for the rows is a relative clause at the thing itself
 *   („das Thema von 3 Einträgen, die deshalb nicht in der Liste stehen").
 *
 * The lead words come in one order, what failed just now before what is
 * never there (`docs/decisions/ui.md`, „Where a list says what it lacks").
 * Only within one place: a box's head, a row's notes, the notes over a
 * comparison. A gap that is the value of a row with a title of its own
 * (a detail page's frame) stands alone and is never merged.
 *
 * Read off the finished text, as the lead word is (`splitGap`): the server's
 * reasons arrive as one string. Where a text does not keep to the form, the
 * merged sentence reads less well and loses nothing.
 */
import { type GapKind, gapDe, splitGap } from './gaps'

/** A gap's words after its lead word, in pieces (a link is one); `kind` null for a line without a lead word. */
export interface GapInParts<P extends { text: string }> {
  kind: GapKind | null
  parts: readonly P[]
}

/** The lead words' order in one place: just now, this document, never published, never read. */
const LEAD_ORDER: readonly GapKind[] = ['unavailable', 'unreadable', 'notPublished', 'outOfScope']

/**
 * A gap that opens as a whole sentence („Das Bundesgesetzblatt … steht
 * nicht im RIS; …", „Für 2 der 62 Gesetze nennen …"): it names what is
 * missing in its own way and stands with the reasons. After the colon a
 * phrase opens in lower case, or with a noun, a number or a quotation; an
 * article or a preposition in upper case opens a sentence.
 */
const WHOLE_SENTENCE_RE = /^(?:D(?:er|ie|as|en|em|es|ies\p{Ll}*)|Ein\p{Ll}*|Kein\p{Ll}*|Für|Bei|Im|In|Zu[rm]?|Von|Vom|Mit|Nach|Vor|Unter|Auf|Aus|Ob|Wie|Wer|Was|Wo|Wann|Welche\p{Ll}*|Bis|Es|Sie|Er)\s/u

/** What stands before a full stop that ends no sentence: an abbreviation or a single letter. */
const ABBREVIATION_RE = /(?:^|[\s(„])(?:\p{L}|Nr|Abs|Art|[BL]GBl|Oö|St|Dr|bzw|gem|inkl)$/u
/** An ordinal („25. Jänner", „XXII. GP"), unless an article or a preposition opens a sentence behind it. A year ends one. */
const ORDINAL_RE = /(?:^|[\s(„])(?:\d{1,2}|[IVXLC]+)$/u

/** Whether a quotation is still open at the end of `text`: a full stop inside a title ends no sentence of ours. */
const insideQuotation = (text: string): boolean => text.lastIndexOf('„') > text.lastIndexOf('“')

/** The offsets behind each sentence of `text`, the last one its end. */
function sentenceEnds(text: string): number[] {
  const ends: number[] = []
  for (const m of text.matchAll(/\.\s+(?=[\p{Lu}„])/gu)) {
    const before = text.slice(0, m.index)
    if (insideQuotation(before)) continue
    const next = m.index + m[0].length
    if (ORDINAL_RE.test(before) ? WHOLE_SENTENCE_RE.test(text.slice(next)) : !ABBREVIATION_RE.test(before)) ends.push(next)
  }
  return [...ends, text.length]
}

/** The pieces of a gap between two offsets of its whole text, a piece cut where a sentence ends inside it. */
function slice<P extends { text: string }>(parts: readonly P[], from: number, to: number): P[] {
  const out: P[] = []
  let at = 0
  for (const p of parts) {
    const text = p.text.slice(Math.max(0, from - at), Math.max(0, to - at))
    if (text) out.push(text === p.text ? p : { ...p, text })
    at += p.text.length
  }
  return out
}

/** Without white space at its end, and without its full stop where `stop` says so. */
function trimEnd<P extends { text: string }>(parts: readonly P[], stop = false): P[] {
  const last = parts.at(-1)
  if (!last) return []
  const text = last.text.replace(stop ? /\.?\s*$/u : /\s+$/u, '')
  return [...parts.slice(0, -1), ...(text ? [text === last.text ? last : { ...last, text }] : [])]
}

/** A gap taken apart: what is missing, null where it opens as a whole sentence, and the sentences behind it. */
function apart<P extends { text: string }>(parts: readonly P[]): { missing: P[] | null; sentences: P[][] } {
  const text = parts.map((p) => p.text).join('')
  let from = 0
  const all = sentenceEnds(text).map((to) => {
    const sentence = trimEnd(slice(parts, from, to))
    from = to
    return sentence
  })
  return WHOLE_SENTENCE_RE.test(text) ? { missing: null, sentences: all } : { missing: trimEnd(all[0] ?? [], true), sentences: all.slice(1) }
}

/** A piece that is words alone: no link, no weight of its own. */
const isPlain = (p: object): boolean => Object.keys(p).every((k) => k === 'text')

/** Pieces of plain text side by side as one, so that a sentence without a link stays one piece. */
function joined<P extends { text: string }>(pieces: readonly (P | { text: string })[]): (P | { text: string })[] {
  const out: (P | { text: string })[] = []
  for (const p of pieces) {
    const before = out.at(-1)
    if (before && isPlain(before) && isPlain(p)) out[out.length - 1] = { text: before.text + p.text }
    else out.push(p)
  }
  return out
}

/**
 * Sentences with each said once: of two alike the first stays, and one that
 * another carries on behind a dash („… gesperrt – beim Land nachsehen")
 * goes. Alike means the links too: the same words that lead elsewhere are
 * another sentence, and one with a link of its own never goes.
 */
function saidOnce<P extends { text: string }>(sentences: readonly P[][]): P[][] {
  const each = sentences.filter((s) => s.length > 0).map((s) => {
    const pieces = joined(trimEnd(s, true))
    return { s, text: pieces.map((p) => p.text).join(''), whole: JSON.stringify(pieces), plain: pieces.every(isPlain) }
  })
  return each
    .filter((a, i) => each.findIndex((b) => b.whole === a.whole) === i && !(a.plain && each.some((b) => b.text.startsWith(`${a.text} – `))))
    .map((a) => a.s)
}

/** The words after the lead word for several gaps of one kind; a sentence two of them share is said once. */
function mergedParts<P extends { text: string }>(gaps: readonly GapInParts<P>[]): (P | { text: string })[] {
  const each = gaps.map((g) => apart(g.parts))
  const missing = each.flatMap((g) => (g.missing?.length ? [g.missing] : []))
  const sentences = saidOnce(each.flatMap((g) => g.sentences))
  const pieces: (P | { text: string })[] = []
  missing.forEach((m, i) => pieces.push(...(i ? [{ text: '; ' }] : []), ...m))
  if (missing.length) pieces.push({ text: '.' })
  for (const s of sentences) {
    pieces.push(...(pieces.length ? [{ text: ' ' }] : []), ...s)
    // A sentence that ends in a link has no full stop of its own („Noch ohne Thema ansehen").
    if (!/[.!?“]$/u.test(s.at(-1)!.text)) pieces.push({ text: '.' })
  }
  return joined(pieces)
}

/**
 * The gaps of one place with each lead word once, in `LEAD_ORDER`. A gap
 * that stands alone under its lead word is handed back as it came; several
 * become what `build` makes of them and their merged pieces. A line without
 * a lead word, or one `apartFrom` keeps for itself (a gap with a button that
 * asks again), keeps its place in the stack.
 */
export function mergeGaps<P extends { text: string }, G extends GapInParts<P>>(
  gaps: readonly G[],
  build: (kind: GapKind, parts: (P | { text: string })[], from: readonly G[]) => G,
  apartFrom: (gap: G) => boolean = () => false,
): G[] {
  const own = (g: G) => g.kind === null || apartFrom(g)
  const merged = LEAD_ORDER.flatMap((kind) => {
    const same = gaps.filter((g) => g.kind === kind && !own(g))
    return same.length > 1 ? [build(kind, mergedParts(same), same)] : same
  })
  const seen = new Set<GapKind>()
  return gaps.flatMap((g) => {
    if (own(g)) return [g]
    if (seen.has(g.kind!)) return []
    seen.add(g.kind!)
    return [merged[seen.size - 1]!]
  })
}

/** A finished sentence as a gap in one piece, its lead word read off it. */
export function gapInPartsOf(text: string): { kind: GapKind | null; parts: { text: string }[] } {
  const split = splitGap(text)
  return { kind: split?.kind ?? null, parts: [{ text: split?.rest ?? text }] }
}

/** The same for finished sentences, each with its lead word or without one; what is missing (null) is left out. */
export function mergeGapNotes(notes: readonly (string | null | undefined)[]): string[] {
  return mergeGaps(notes.flatMap((n) => (n ? [gapInPartsOf(n)] : [])), (kind, parts) => ({ kind, parts }))
    .map((g) => {
      const text = g.parts.map((p) => p.text).join('')
      return g.kind ? gapDe(g.kind, text) : text
    })
}
