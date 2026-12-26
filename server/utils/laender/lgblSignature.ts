/**
 * The signature that closes a Landesgesetzblatt, taken out of its RIS XML.
 *
 * PURE MODULE — the XML comes in as text.
 *
 * „Der Landtagspräsident: / Der Landeshauptmann:" and the names under them
 * are no law. RIS has an element for them the parser does not read
 * (`<unterschrift>`), but a Land may set them as plain paragraphs, as
 * headings or as a table instead, and the last § of the law ended in them.
 * One rule for every form since 26.12.2026; two rules knew one form each
 * before.
 *
 * ANCHORED TO THE END: only the last run of signature lines is looked at,
 * at the end of the document or right before its Anlagen. A line counts by
 * its whole text, an office that signs or a name, so a provision however
 * short stops the run, and so does any quotation mark: a form that a Novelle
 * quotes with a signature of its own keeps it.
 */
import { openQuotes, risPlainText } from './lgblXml'

/** The offices that sign, as RIS's own signatures in 775 cached Landesgesetzblätter name them; not the parties of a Vereinbarung of Bund and Länder, who sign within its text. */
const OFFICE = [
  String.raw`(?:Landtagspräsident(?:in)?|Präsident(?:in)?(?:\s+des\s+(?:\p{Lu}[\p{L}.]*\s+)?Landtage?s)?`,
  String.raw`|(?:Mitglied\s+der\s+)?Landesregierung|Landeshauptmann|Landeshauptfrau|Landesrat|Landesrätin|Landesamtsdirektor(?:in)?`,
  String.raw`|Bezirkshauptmann|Bezirkshauptfrau|Bürgermeister(?:in)?)`,
  String.raw`(?:-?\s?[Ss]tellvertreter(?:in)?)?`,
].join('')

/**
 * An office as it signs, without the colon that sets it off from the name:
 * „Die Zweite Präsidentin des Landtages", „Für die Landesregierung", „Das
 * Mitglied der Landesregierung". For a `u` expression. Exported for the PDF
 * side, so that both know the same offices.
 */
export const SIGNING_OFFICE = String.raw`(?:Für\s+(?:die|den|das)|Der|Die|Das)\s+(?:(?:Erste|Zweite|Dritte)\s+)?(?:\p{Lu}[\p{L}.]*\s+)?${OFFICE}`

const SIGNING_OFFICE_RE = new RegExp(String.raw`${SIGNING_OFFICE}\s*:?`, 'gu')
/** The office on a line of its own below the name, as Salzburg sets a Landesrat's. */
const OFFICE_BELOW_RE = new RegExp(`^${OFFICE}$`, 'u')

/** A word of a name line: capitalised, a name's particle („van der"), a title's ending („Mag. a", „Dr. in"), „i. V.", „(FH)", a letter of a name set spaced out. */
const NAME_WORD_RE = /^(?:\p{Lu}[\p{L}.,'’()-]*|von|van|der|den|de|di|zu|in|\p{L}|(?:\p{L}\.)+|\(FH\))$/u

/** A line that opens an Anlage by its name. */
const ANNEX_RE = /^(?:Anlagen?|Anhang|Anhänge|Beilagen?)(?!\p{L})/u

/** The end of a sentence, below which an office signs without its colon too. */
const SENTENCE_END_RE = /[.“”"]$/

/** The elements that hold text, a table as one: set as a table, a signature is judged by all its cells. */
const ELEMENT_RE = /<(table|ueberschrift|absatz|listelem|schlussteil|schluss|unterschrift|abstand)\b(?:[^>]*[^>/])?>[\s\S]*?<\/\1>/g
/** Those the parser does not read: RIS's own signature, and the space between paragraphs, in which Burgenland sets it. */
const UNREAD_RE = /<(unterschrift|abstand)\b(?:[^>]*[^>/])?>[\s\S]*?<\/\1>/g

interface TextElement {
  from: number
  to: number
  text: string
  /** Whether the parser reads it (`UNREAD_RE`). */
  read: boolean
  /** A heading or a table, which can open an Anlage under any name („Tarif", „Lageplan"). */
  block: boolean
  /** Whether it says that it opens one: by its text, or by the type RIS gives its heading. */
  annex: boolean
}

function textElements(xml: string): TextElement[] {
  return [...xml.matchAll(ELEMENT_RE)]
    .map((m) => {
      const text = risPlainText(m[0])
      return {
        from: m.index,
        to: m.index + m[0].length,
        text,
        read: risPlainText(m[0].replace(UNREAD_RE, '')) !== '',
        block: m[1] === 'ueberschrift' || m[1] === 'table',
        annex: ANNEX_RE.test(text) || m[0].startsWith('<ueberschrift typ="anlage"'),
      }
    })
    .filter((e) => e.text)
}

/** Nothing but names; an empty text holds none and passes too. */
function isNames(text: string): boolean {
  return text.length <= 80 && !ANNEX_RE.test(text) && text.split(' ').every((word) => !word || NAME_WORD_RE.test(word))
}

/** How many offices a line names; null where it says anything beyond offices and names. */
function officesIn(text: string): number | null {
  const between = text.split(SIGNING_OFFICE_RE)
  return between.every((part) => isNames(part.trim())) ? between.length - 1 : null
}

/**
 * The signature that ends right before `end`: from its first office on, and
 * with no more lines of names than offices. Its first office stands with its
 * colon or below the end of a sentence (Niederösterreich sets none). Null
 * where there is no signature.
 */
function signatureBefore(elements: readonly TextElement[], end: number): { lines: TextElement[]; offices: number } | null {
  let first = end
  let offices = 0
  let seen = 0
  for (let i = end - 1; i >= 0; i--) {
    const { text, read } = elements[i]!
    const named = officesIn(text)
    if (named === null && read) break
    if (!named) continue
    seen += named
    if (text.includes(':') || SENTENCE_END_RE.test(elements[i - 1]?.text ?? '')) {
      first = i
      offices = seen
    }
  }
  const lines = elements.slice(first, end).filter((e) => e.read)
  const names = lines.filter((e) => officesIn(e.text) === 0 && !OFFICE_BELOW_RE.test(e.text)).length
  return lines.length && names <= offices ? { lines, offices } : null
}

/**
 * The document without its closing signature; unchanged where the parser
 * reads none. Not where a quotation is still open above the Anlage: that
 * signature closes a form a Novelle quotes. And above an Anlage that does
 * not say it is one, only with a second office.
 */
export function withoutSignature(xml: string): string {
  const elements = textElements(xml)
  const annexes = elements.flatMap((e, i) => (e.annex || e.block ? [i] : []))
  for (const end of [elements.length, ...annexes.reverse()]) {
    const signature = signatureBefore(elements, end)
    if (!signature) continue
    const below = elements[end]
    if (below && (openQuotes(xml.slice(0, below.from)) > 0 || (!below.annex && signature.offices < 2))) continue
    return signature.lines.reduceRight((doc, e) => doc.slice(0, e.from) + doc.slice(e.to), xml)
  }
  return xml
}
