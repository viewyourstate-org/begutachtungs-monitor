/**
 * The finder of condition 1 (28.11.2026; moved here from
 * `scripts/corpus/bedingungen.ts` on 29.11.2026): which paragraphs of a
 * Regierungsvorlage's Erläuterungen speak of the Begutachtung, a
 * Stellungnahme, an Anregung … — the passages where a Vorlage could say
 * which suggestions it followed (Entschließung 200/E XXV. GP, Punkt 2e).
 *
 * IT FINDS CANDIDATES; IT GIVES NO VERDICT. The count read every candidate
 * by hand and compared it with the draft's Erläuterungen
 * (`data/bedingungen-gp<n>-klassen.json`); the draft's page shows a
 * Vorlage that was not read as „found by search, not read", never in a
 * class (`docs/decisions/comparison.md`, „The Begründungen").
 *
 * Plain text only, no model. One implementation for the count and the page:
 * the corpus script and `takenUpService.ts` both call these functions, each
 * with its own way of fetching (`tests/takenUpFinder.test.ts` holds the
 * script's output to them).
 *
 * PURE MODULE — relative imports only, beside the reader of the
 * Erläuterungen' formats it is used with (`explanationsFormats`,
 * `pdfParagraphs` in `namedInRv.ts`).
 */
import { TAKEN_UP_WORDS } from '../../../shared/utils/takenUpSearch'
import { stripHtmlToText } from './htmlText'

/**
 * The nouns, from `TAKEN_UP_WORDS`: a paragraph that holds one is a
 * candidate. Case-insensitive, also inside a longer word
 * („Begutachtungsverfahren").
 */
export const TAKEN_UP_NOUN = new RegExp(TAKEN_UP_WORDS.map((w) => w.stem).join('|'), 'i')

/**
 * The verbs such a sentence carries („aufgegriffen", „berücksichtigt" only
 * beside one of the nouns — alone it is everywhere): a MARK on a candidate,
 * never a condition. „folgend" beside „gefolgt": the commonest form in the
 * period („Einer Anregung … im Begutachtungsverfahren folgend", 624, 136,
 * 731, 410 d.B.) went unmarked. As a whole word, so „folgende" and
 * „nachfolgend" stay out.
 */
export const TAKEN_UP_VERB = /(aufgegriffen|aufgreifend|berücksichtigt|eingearbeitet|übernommen|Rechnung getragen|gefolgt|(?<![A-Za-zÄÖÜäöüß])folgend(?![a-zäöüß]))/i

/**
 * Parliament's Erläuterungen HTML as paragraphs: scripts and styles out,
 * a break at every closing block tag and `<br>`, each chunk plain text with
 * its whitespace collapsed, empty ones dropped. A paragraph's place in this
 * list is its „¶" in the count's candidates and classes.
 */
export function erlParagraphsOfHtml(html: string): string[] {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .split(/<\/(?:p|div|li|h[1-6]|tr|td)>|<br\s*\/?>/i)
    .map((chunk) => stripHtmlToText(chunk).replace(/\s+/g, ' ').trim())
    .filter((t) => t.length > 0)
}

/**
 * A PDF's text, a page per line (`pdfParagraphs`), as sentences: headings
 * cannot be told from text there, so a candidate is a sentence and its part
 * stays „?".
 */
export function erlSentencesOfPdfText(pages: string): string[] {
  return pages
    .split('\n')
    .flatMap((page) => page.split(/(?<=[.!?:])\s+(?=[A-ZÄÖÜ„])/))
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
}

/**
 * Where the Besonderer Teil begins: the index of its heading, in the forms
 * the period uses („II. Besonderer Teil", „B. Besonderer Teil", „Besonderer
 * Teil:", with a non-breaking space or without); -1 where there is none.
 */
export function besondererTeilStart(paragraphs: readonly string[]): number {
  return paragraphs.findIndex((p) => /^(?:[IVX]+\.|[AB]\.)?\s*Besonderer\s+Teil\s*:?$/i.test(p))
}

/** The part a candidate stands in: Allgemeiner or Besonderer Teil, „?" where the Erläuterungen have no heading „Besonderer Teil". */
export type TakenUpPart = 'AT' | 'BT' | '?'

/** One candidate: its paragraph's place (`¶`), part and text, and whether a verb of taking up stands in it. */
export interface TakenUpHit {
  idx: number
  part: TakenUpPart
  text: string
  verb: boolean
}

/** Every paragraph that holds one of the nouns, in the document's order. `btStart` from `besondererTeilStart`; -1 tags every hit „?". */
export function takenUpHits(paragraphs: readonly string[], btStart: number): TakenUpHit[] {
  return paragraphs.flatMap((p, idx) =>
    TAKEN_UP_NOUN.test(p) ? [{ idx, part: btStart < 0 ? '?' : idx >= btStart ? 'BT' : 'AT', text: p, verb: TAKEN_UP_VERB.test(p) }] : [],
  )
}
