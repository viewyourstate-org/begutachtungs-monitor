/**
 * „Sagt die Regierungsvorlage, was sie übernommen hat?" at a draft's Regierungsvorlage (29.11.2026): what
 * the Vorlage's Erläuterungen say about the Begutachtung, from the count read
 * by hand where the Vorlage is in it, else from the finder
 * (`takenUpFinder.ts`). The fetching is `takenUpService.ts`; what is decided
 * out of what was fetched is here, where vitest runs it without a network.
 *
 * THE CLASSES ARE READ, NEVER COPIED. The rows of
 * `data/bedingungen-gp<n>-klassen.json` are passed in as they stand, so a
 * correction of the hand reading reaches every draft page with the file,
 * as it reaches `/zahlen` through the record written from the same file.
 *
 * WHICH VORLAGEN. Only those the request can address: tabled on or after
 * the day the Nationalrat adopted it (16.05.2017,
 * `BEDINGUNGEN_MASSSTAB.uebernommen.adoptedOn`). A Vorlage without a
 * Ministerialentwurf never gets here: the request covers what came out of a
 * Begutachtung, and the line stands only on a draft's page.
 *
 * PURE MODULE — relative imports only.
 */
import type { TakenUp } from '../../../shared/types'
import { BEDINGUNGEN_MASSSTAB } from '../../../shared/utils/massstab'
import { romanToInt } from '../../../shared/utils/gp'
import { TAKEN_UP_NOUN, TAKEN_UP_VERB, type TakenUpHit } from './takenUpFinder'
import { guardCandidates } from './takenUpGuard'

/** One Vorlage of the hand reading, as `data/bedingungen-gp<n>-klassen.json` holds it. */
export interface TakenUpClassRow {
  /** „135 d.B. XXVIII", „69 und Zu 69 d.B. XXVIII". */
  citation: string
  class: number
  begutachtungNamed?: boolean
  /** The paragraphs that put it in its class, „¶23 BT": the place in `erlParagraphsOfHtml`, and the part. */
  paragraphs?: string[]
  /** The passage the reading quotes; square brackets add what stands in the line before. */
  quote?: string
}

/** A classes file: one period's hand reading. */
export interface TakenUpClassesFile {
  gp: string
  /** The day it was read, ISO. */
  readOn: string
  rows: TakenUpClassRow[]
}

/** The Vorlage's number and period out of a classes row's citation; null for another shape. */
function rowKey(citation: string): { inr: number; gp: string } | null {
  const m = /^(?:Zu\s+)?(\d+)\b.*\bd\.B\.\s+([IVXLC]+)$/.exec(citation.trim())
  return m ? { inr: Number(m[1]), gp: m[2]! } : null
}

/** The Vorlage's row in the hand reading, with the day it was read; null where it was not read. */
export function classRowOf(files: readonly TakenUpClassesFile[], gp: string, inr: number): { row: TakenUpClassRow; readOn: string } | null {
  for (const file of files) {
    const row = file.rows.find((r) => {
      const key = rowKey(r.citation)
      return key !== null && key.gp === gp && key.inr === inr
    })
    if (row) return { row, readOn: file.readOn }
  }
  return null
}

/**
 * Whether the request addresses this Vorlage: tabled on or after the
 * Entschließung was adopted. Undated, the period decides: GP XXVI began
 * after it (09.11.2017), GP XXV is the one it was adopted in, so an undated
 * Vorlage of XXV or before gets no line.
 */
export function takenUpApplies(gp: string, date: string | null): boolean {
  if (date) return date >= BEDINGUNGEN_MASSSTAB.uebernommen.adoptedOn
  const n = romanToInt(gp)
  return n !== null && n >= 26
}

/** Whitespace collapsed, for holding a quote against its paragraph. */
const squash = (s: string) => s.replace(/\s+/g, ' ').trim()

/** The quote's own words: what stands outside its square brackets, each run apart. */
function quoteRuns(quote: string): string[] {
  return quote
    .split(/\[[^\]]*\]/)
    .map(squash)
    .filter((run) => run.length > 0)
}

/**
 * The passages of a Vorlage read by hand, as the page quotes them: in the
 * document's order, the one the reading quotes as it quotes it, the others
 * whole: the reading counted the paragraph, and cut to the sentences with a
 * searched word it lost what was done (80 d.B. ¶204: „Das
 * Begutachtungsverfahren hat ergeben, …" without the measure that follows).
 * The longest runs to 4,000 characters (403 d.B. ¶95), inside a fold. Only where the document still stands as it was read: the quote's
 * own words must stand in one of the listed paragraphs, and every listed
 * place must exist, or the places would point at other text. Otherwise, or
 * without the document (`paragraphs` null), the quote alone, and
 * `notShown` counts the rest.
 *
 * A listed paragraph that repeats another word for word is quoted once, at
 * its first place (29.11.2026, maintainer): 448 d.B. says the same two
 * sentences under two headings of its data protection impact assessment
 * (¶147 and ¶277), and the second quote told a reader nothing and read as a
 * fault of the page. The reading keeps both places; only the page folds
 * them. Compared by paragraph, not by what is shown, because the quote may
 * be a part of its paragraph.
 */
export function readPassages(row: TakenUpClassRow, paragraphs: readonly string[] | null): { passages: string[]; notShown: number } {
  const quote = row.quote?.trim()
  if (!quote || row.class >= 4) return { passages: [], notShown: 0 }
  const places = (row.paragraphs ?? []).map((p) => /^¶(\d+)/.exec(p)?.[1]).filter((n): n is string => n !== undefined).map(Number)
  const alone = { passages: [quote], notShown: Math.max(0, places.length - 1) }
  if (!paragraphs || places.length <= 1) return alone
  if (places.some((i) => i >= paragraphs.length)) return alone
  const runs = quoteRuns(quote)
  const at = places.find((i) => {
    const text = squash(paragraphs[i]!)
    return runs.length > 0 && runs.every((run) => text.includes(run))
  })
  if (at === undefined) return alone
  const quoted = squash(paragraphs[at]!)
  const seen = new Set<string>()
  const passages: string[] = []
  for (const i of [...places].sort((a, b) => a - b)) {
    const text = squash(paragraphs[i]!)
    if (seen.has(text)) continue
    seen.add(text)
    passages.push(text === quoted ? quote : text)
  }
  return { passages, notShown: 0 }
}

/** What the hand reading says of the Vorlage, with its passages (`readPassages`). */
export function readTakenUp(
  citation: string,
  read: { row: TakenUpClassRow; readOn: string },
  paragraphs: readonly string[] | null,
  explanationsUrl: string | null,
): TakenUp {
  const { passages, notShown } = readPassages(read.row, paragraphs)
  return {
    kind: 'read',
    citation,
    class: read.row.class,
    begutachtungNamed: read.row.begutachtungNamed !== false,
    readOn: read.readOn,
    passages,
    notShown,
    explanationsUrl,
  }
}

/** A sentence ends before a space and a capital or an opening quote. */
const SENTENCE_BREAK = /(?<=[.!?])\s+(?=[A-ZÄÖÜ„])/

/**
 * A candidate as the page shows it: the sentences of its paragraph that
 * hold a searched word or a verb of taking up, „…" where something is left
 * out. A paragraph of the Besonderer Teil runs to a page; the word is what
 * the search found, and the verb often stands in the next sentence („Die
 * Empfehlungen der Datenschutzbehörde wurden berücksichtigt …", 448 d.B.).
 */
export function candidateExcerpt(text: string): string {
  const sentences = squash(text).split(SENTENCE_BREAK)
  const keep = sentences.map((s) => TAKEN_UP_NOUN.test(s) || TAKEN_UP_VERB.test(s))
  if (keep.every(Boolean) || !keep.some(Boolean)) return squash(text)
  const parts: string[] = []
  let gap = false
  sentences.forEach((s, i) => {
    if (keep[i]) {
      if (gap || (i > 0 && parts.length === 0)) parts.push('…')
      parts.push(s)
      gap = false
    } else if (parts.length > 0) {
      gap = true
    }
  })
  if (gap) parts.push('…')
  return parts.join(' ')
}

/** How many candidates a page shows; the line says how many there are. */
export const TAKEN_UP_SHOWN = 10

/**
 * The candidates the page shows, cut as a candidate is shown, how many
 * there are, and how many are not quoted because they might name a person
 * (`takenUpGuard.ts`; judged on the whole paragraph, before the cut). Nobody
 * has read these, so the guard applies; it never applies to a passage read
 * by hand (`readPassages`).
 */
export function shownCandidatesOf(hits: readonly Pick<TakenUpHit, 'text'>[]): { passages: string[]; total: number; withheld: number } {
  const { quotable, withheld } = guardCandidates(hits)
  return { passages: quotable.slice(0, TAKEN_UP_SHOWN).map((h) => candidateExcerpt(h.text)), total: hits.length, withheld }
}
