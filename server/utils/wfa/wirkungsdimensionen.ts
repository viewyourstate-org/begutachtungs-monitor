/**
 * The Vorblatt/WFA of a federal draft: on which Wirkungsdimensionen the
 * ministry expects significant effects, in the WFA tool's own words.
 *
 * PURE MODULE — lines of text in, a reading out; no Nitro globals, relative
 * imports only, as the EU readers beside it (`docs/decisions/eu.md`, „The EU
 * readers are pure modules"). The service reads the PDF through the EU
 * fact's cached text (`vorblattService.ts`), the corpus script reads the
 * same PDFs from its disk cache (`scripts/corpus/wirkungsdimensionen.ts`),
 * and both hand the lines here.
 *
 * WHAT DECIDES. A Vorblatt states it in a section headed „Wesentliche
 * Auswirkungen", and under that heading the WFA tool prints one of two
 * fixed sentences (measured over the 518 Vorblätter with a text layer of
 * the Begutachtungen since 2024, 03.12.2026):
 * - „Das Vorhaben hat wesentliche Auswirkungen auf folgende
 *   Wirkungsdimension(en):", then one name per line, the names of
 *   `WFA_DIMENSIONS` and no other;
 * - „In den Wirkungsdimensionen gemäß § 17 Abs. 1 BHG 2013 treten keine
 *   wesentlichen Auswirkungen auf.", in about a third of them broken over
 *   two lines.
 * THE STATEMENT IS THE SECTION. A part is a line that is exactly the
 * heading, directly followed by one of the sentences: all 278 positive
 * sentences of the corpus stand so, and 228 of the 231 negative ones. The
 * other three are body text — two in the prose of one WFA, one under
 * „Sonstige wesentliche Auswirkungen" — and are not read, as a body
 * heading is not. Nor is any heading: a Vorblatt that says „keine
 * wesentlichen Auswirkungen" can still carry a later section headed
 * „Unternehmen" (113/ME XXVIII), and the line after a list of names is a
 * body heading, one of which looks like a name („Finanzielle Auswirkungen
 * pro Maßnahme"). So the list is the run of lines that EQUAL a name, and it
 * ends at the first line that does not.
 *
 * SEVERAL PARTS. The WFA of a Sammelgesetz repeats the section for each of
 * its parts (the Budgetbegleitgesetz 2027-2028 33 times, 29 naming and 4
 * saying none). The parts are combined like several Vorblätter
 * (`combineWirkungsdimensionen`).
 *
 * WHAT IS NOT GUESSED. A heading followed by anything else (free text, the
 * form „In den weiteren Wirkungsdimensionen …" after a cost table) is an
 * unknown part, and so is a positive sentence without a known name after
 * it. A document without any part (the simplified WFA, which has no such
 * section) is unknown. The page says so (`unknown-form`, `part-unread`).
 *
 * LAYOUT. The page footer „2 von 12" can stand between the heading, the
 * sentence and the list, so the footer lines are dropped first, as for the
 * EU heading (`PAGE_NOISE`), and so are blank lines.
 */
import { PAGE_NOISE } from '../eu/vorblatt'
import { WFA_DIMENSIONS, type VorblattGap, type WfaDimension, type WfaReading } from '../../../shared/types/wfa'

/** One part, or one Vorblatt read: one of the two fixed sentences, or neither. */
export type WfaDocumentReading = WfaReading | { kind: 'unknown' }

/** The section's heading, as a line of its own. */
export const WFA_HEADING = 'Wesentliche Auswirkungen'
/** The positive sentence, whitespace normalised. */
export const WFA_POSITIVE = 'Das Vorhaben hat wesentliche Auswirkungen auf folgende Wirkungsdimension(en):'
/** The negative sentence, whitespace normalised — as the page quotes it. */
export const WFA_NEGATIVE = 'In den Wirkungsdimensionen gemäß § 17 Abs. 1 BHG 2013 treten keine wesentlichen Auswirkungen auf.'

const NAMES: ReadonlySet<string> = new Set(WFA_DIMENSIONS)

function isDimension(line: string): line is WfaDimension {
  return NAMES.has(line)
}

/** A line as compared: inner whitespace one space, trimmed. */
function normalised(line: string): string {
  return line.replace(/\s+/g, ' ').trim()
}

/** The lines as the reader compares them: normalised, without blanks and page footers. */
export function wfaLines(raw: readonly string[]): string[] {
  return raw.map(normalised).filter((line) => line && !PAGE_NOISE.test(line))
}

/**
 * Whether `sentence` stands at `i` as one line or as two joined by a
 * space: the index of the line after it, or -1.
 */
function sentenceEnd(lines: readonly string[], i: number, sentence: string): number {
  if (lines[i] === sentence) return i + 1
  if (i + 1 < lines.length && `${lines[i]} ${lines[i + 1]}` === sentence) return i + 2
  return -1
}

/** One part: the heading at `h`, and what stands directly under it. */
function partAt(lines: readonly string[], h: number): WfaDocumentReading {
  if (sentenceEnd(lines, h + 1, WFA_NEGATIVE) >= 0) return { kind: 'none', sentence: WFA_NEGATIVE }
  const start = sentenceEnd(lines, h + 1, WFA_POSITIVE)
  if (start < 0) return { kind: 'unknown' }
  const dimensions: WfaDimension[] = []
  for (let i = start; i < lines.length; i++) {
    const line = lines[i]!
    if (!isDimension(line)) break
    if (!dimensions.includes(line)) dimensions.push(line)
  }
  return dimensions.length ? { kind: 'named', dimensions } : { kind: 'unknown' }
}

/**
 * The parts of one Vorblatt (`linesOfPages`: pages one after the other),
 * in document order; empty where it has no section „Wesentliche
 * Auswirkungen". The caller checks the text layer first (`hasTextLayer`).
 */
export function wirkungsdimensionenParts(raw: readonly string[]): WfaDocumentReading[] {
  const lines = wfaLines(raw)
  return lines.flatMap((line, h) => (line === WFA_HEADING ? [partAt(lines, h)] : []))
}

/**
 * One Vorblatt read as a whole: its parts combined
 * (`combineWirkungsdimensionen`), `unknown` where no part could be read.
 * What the combination leaves unread is the service's to say
 * (`combineVorblaetter`); this is the corpus script's and the tests' view.
 */
export function readWirkungsdimensionen(raw: readonly string[]): WfaDocumentReading {
  return combineWirkungsdimensionen(wirkungsdimensionenParts(raw)).reading ?? { kind: 'unknown' }
}

/** What a draft's Vorblätter say together, and what is missing beside it. */
export interface WfaCombined {
  reading: WfaReading | null
  gap: VorblattGap | null
}

/**
 * Readings together: the parts of one Vorblatt, or of every Vorblatt of a
 * draft — a draft can carry two (14/ME XXVIII). `null` stands for a
 * Vorblatt without a text layer.
 *
 * Every readable one (`named` or `none`) counts: the names are their union
 * in first-seen order, and `none` stands only where all of them say none
 * (its sentence kept). Where one at least is readable and another is not,
 * the reading goes out with `partly-unread`. Where none is readable, no
 * reading: `unknown-form` if one had text, `no-text` if none had, and
 * `no-vorblatt` for a draft without a Vorblatt at all.
 */
export function combineWirkungsdimensionen(readings: readonly (WfaDocumentReading | null)[]): WfaCombined {
  if (!readings.length) return { reading: null, gap: 'no-vorblatt' }
  const read = readings.filter((r): r is WfaReading => r !== null && r.kind !== 'unknown')
  if (!read.length) return { reading: null, gap: readings.some((r) => r !== null) ? 'unknown-form' : 'no-text' }
  const gap = read.length < readings.length ? 'partly-unread' : null
  const dimensions: WfaDimension[] = []
  for (const r of read) {
    if (r.kind !== 'named') continue
    for (const d of r.dimensions) if (!dimensions.includes(d)) dimensions.push(d)
  }
  if (dimensions.length) return { reading: { kind: 'named', dimensions }, gap }
  const none = read.find((r) => r.kind === 'none')!
  return { reading: none, gap }
}

/**
 * The Vorblätter of one draft, each as its parts (`wirkungsdimensionenParts`)
 * or `null` without a text layer, combined over all their parts. A Vorblatt
 * without a part counts as one unknown part. Where the combination leaves
 * something unread beside the reading, the gap says whether a whole
 * Vorblatt is missing (`partly-unread`, said where it is true even if a
 * part of another is missing too) or only a part of one (`part-unread`).
 */
export function combineVorblaetter(documents: readonly (readonly WfaDocumentReading[] | null)[]): WfaCombined {
  const flat = documents.flatMap((parts): (WfaDocumentReading | null)[] => (parts === null ? [null] : parts.length ? [...parts] : [{ kind: 'unknown' }]))
  const combined = combineWirkungsdimensionen(flat)
  if (combined.gap !== 'partly-unread') return combined
  const wholeUnread = documents.some((parts) => parts === null || parts.every((p) => p.kind === 'unknown'))
  return { ...combined, gap: wholeUnread ? 'partly-unread' : 'part-unread' }
}
