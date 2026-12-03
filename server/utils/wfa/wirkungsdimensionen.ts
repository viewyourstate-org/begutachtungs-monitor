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
 * WHAT DECIDES. Under the heading „Wesentliche Auswirkungen" the WFA tool
 * prints one of two fixed sentences (measured over the 518 Vorblätter with
 * a text layer of the Begutachtungen since 2024, 03.12.2026):
 * - „Das Vorhaben hat wesentliche Auswirkungen auf folgende
 *   Wirkungsdimension(en):", then one name per line, the names of
 *   `WFA_DIMENSIONS` and no other;
 * - „In den Wirkungsdimensionen gemäß § 17 Abs. 1 BHG 2013 treten keine
 *   wesentlichen Auswirkungen auf.", in about a third of them broken over
 *   two lines.
 * Only these sentences decide, never a heading: a Vorblatt that says „keine
 * wesentlichen Auswirkungen" can still carry a later section headed
 * „Unternehmen" (113/ME XXVIII), and the line after a list of names is a
 * body heading, one of which looks like a name („Finanzielle Auswirkungen
 * pro Maßnahme"). So the list is the run of lines that EQUAL a name, and it
 * ends at the first line that does not.
 *
 * WHAT IS NOT GUESSED. Both sentences in one document, the form „In den
 * weiteren Wirkungsdimensionen …" after a cost table, a ministry's free
 * text, a positive sentence without a known name after it, or neither
 * sentence (older simplified forms) — each is `unknown`, and the page says
 * so (`unknown-form`). Both sentences stand in two documents of the corpus:
 * a WFA that names „Finanzielle Auswirkungen" and quotes the negative
 * sentence in its prose, and the Budgetbegleitgesetz 2027-2028, whose parts
 * say one or the other. The same sentence more than once is no
 * contradiction: the WFA of a Sammelgesetz repeats the form for each of its
 * parts (two documents, both saying none), and the lists of its parts are
 * read together.
 *
 * LAYOUT. The page footer „2 von 12" can stand between the sentence and the
 * list, so the footer lines are dropped first, as for the EU heading
 * (`PAGE_NOISE`), and so are blank lines.
 */
import { PAGE_NOISE } from '../eu/vorblatt'
import { WFA_DIMENSIONS, type VorblattGap, type WfaDimension, type WfaReading } from '../../../shared/types/wfa'

/** One Vorblatt read: one of the two fixed sentences, or neither. */
export type WfaDocumentReading = WfaReading | { kind: 'unknown' }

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

/**
 * Where `sentence` stands as a whole line, or as two consecutive lines
 * joined by a space: the index of the line after it, per occurrence.
 */
function endsOf(lines: readonly string[], sentence: string): number[] {
  const ends: number[] = []
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] === sentence) ends.push(i + 1)
    else if (i + 1 < lines.length && `${lines[i]} ${lines[i + 1]}` === sentence) ends.push(i + 2)
  }
  return ends
}

/**
 * Read one Vorblatt's lines (`linesOfPages`: pages one after the other).
 * The caller checks the text layer first (`hasTextLayer`); a document
 * without one is no reading at all.
 */
export function readWirkungsdimensionen(raw: readonly string[]): WfaDocumentReading {
  const lines = raw.map(normalised).filter((line) => line && !PAGE_NOISE.test(line))
  const positive = endsOf(lines, WFA_POSITIVE)
  const negative = endsOf(lines, WFA_NEGATIVE)
  // Both sentences: the document contradicts itself, or quotes one in prose.
  if (positive.length && negative.length) return { kind: 'unknown' }
  if (negative.length) return { kind: 'none', sentence: WFA_NEGATIVE }
  if (!positive.length) return { kind: 'unknown' }
  // One sentence per part, where a Sammelgesetz's WFA repeats the form: the
  // names are the union, and every list must hold a known name.
  const dimensions: WfaDimension[] = []
  for (const start of positive) {
    let listed = 0
    for (let i = start; i < lines.length; i++) {
      const line = lines[i]!
      if (!isDimension(line)) break
      listed++
      if (!dimensions.includes(line)) dimensions.push(line)
    }
    if (!listed) return { kind: 'unknown' }
  }
  return { kind: 'named', dimensions }
}

/** What a draft's Vorblätter say together, and what is missing beside it. */
export interface WfaCombined {
  reading: WfaReading | null
  gap: VorblattGap | null
}

/**
 * The Vorblätter of one draft together — a draft can carry two (14/ME
 * XXVIII). `null` stands for one without a text layer.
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
