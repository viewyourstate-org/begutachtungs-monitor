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
import { decodeEntities } from '../parliament/htmlText'
import { stripMarkup } from '../lawtext/normalize'

const OFFICE = [
  String.raw`(?:Landtagspräsident(?:in)?|Präsident(?:in)?\s+des\s+(?:\p{Lu}[\p{L}.]*\s+)?Landtage?s`,
  String.raw`|Landesregierung|Landeshauptmann|Landeshauptfrau|Landesrat|Landesrätin|Landesamtsdirektor(?:in)?)`,
  String.raw`(?:-?\s?[Ss]tellvertreter(?:in)?)?`,
].join('')

/** An office that signs, with the colon that sets it off from the name: „Die Zweite Präsidentin des Landtages:", „Für die Landesregierung:". */
const OFFICE_RE = new RegExp(String.raw`(?:Für\s+(?:die|den)|Der|Die)\s+(?:(?:Erste|Zweite|Dritte)\s+)?(?:\p{Lu}[\p{L}.]*\s+)?${OFFICE}\s*:`, 'gu')
/** The office on a line of its own below the name, as Salzburg sets a Landesrat's. */
const OFFICE_BELOW_RE = new RegExp(`^${OFFICE}$`, 'u')

/** A word of a name line: capitalised, a title's ending („Mag. a", „Dr. in"), „i. V.", „(FH)". */
const NAME_WORD_RE = /^(?:\p{Lu}[\p{L}.,'’()-]*|a|in|i\.|i\.V\.|\(FH\))$/u

/** A heading that opens an Anlage. */
const ANNEX_RE = /^(?:Anlagen?|Anhang|Anhänge|Beilagen?)(?!\p{L})/u

/** The elements that hold text, a table as one: set as a table, a signature is judged by all its cells. */
const ELEMENT_RE = /<(table|ueberschrift|absatz|listelem|schlussteil|schluss|unterschrift|abstand)\b(?:[^>]*[^>/])?>[\s\S]*?<\/\1>/g
/** Those the parser does not read: RIS's own signature, and the space between paragraphs, in which Burgenland sets it. */
const UNREAD_RE = /<(unterschrift|abstand)\b(?:[^>]*[^>/])?>[\s\S]*?<\/\1>/g

interface TextElement {
  from: number
  to: number
  heading: boolean
  text: string
  /** Whether the parser reads it (`UNREAD_RE`). */
  read: boolean
}

const plainText = (xml: string): string => decodeEntities(stripMarkup(xml.replace(/<nbsp\s*\/>/g, ' '))).replace(/\s+/g, ' ').trim()

function textElements(xml: string): TextElement[] {
  return [...xml.matchAll(ELEMENT_RE)]
    .map((m) => ({
      from: m.index,
      to: m.index + m[0].length,
      heading: m[1] === 'ueberschrift',
      text: plainText(m[0]),
      read: plainText(m[0].replace(UNREAD_RE, '')) !== '',
    }))
    .filter((e) => e.text)
}

/** Nothing but names; an empty text holds none and passes too. */
function isNames(text: string): boolean {
  return text.length <= 80 && !ANNEX_RE.test(text) && text.split(' ').every((word) => !word || NAME_WORD_RE.test(word))
}

/** How many offices a line names; null where it says anything beyond offices and names. */
function officesIn(text: string): number | null {
  const between = text.split(OFFICE_RE)
  return between.every((part) => isNames(part.trim())) ? between.length - 1 : null
}

/**
 * The signature that ends right before `end`: from its first office on, and
 * with no more lines of names than offices. Null where there is none.
 */
function signatureBefore(elements: readonly TextElement[], end: number): TextElement[] | null {
  let first = end
  let offices = 0
  for (let i = end - 1; i >= 0; i--) {
    const { text, read } = elements[i]!
    const named = officesIn(text)
    if (named === null && read) break
    if (named) {
      first = i
      offices += named
    }
  }
  const signature = elements.slice(first, end).filter((e) => e.read)
  const names = signature.filter((e) => officesIn(e.text) === 0 && !OFFICE_BELOW_RE.test(e.text)).length
  return signature.length && names <= offices ? signature : null
}

/** The document without its closing signature; unchanged where the parser reads none. */
export function withoutSignature(xml: string): string {
  const elements = textElements(xml)
  const annexes = elements.flatMap((e, i) => (e.heading && ANNEX_RE.test(e.text) ? [i] : []))
  for (const end of [elements.length, ...annexes.reverse()]) {
    const signature = signatureBefore(elements, end)
    if (signature) return signature.reduceRight((doc, e) => doc.slice(0, e.from) + doc.slice(e.to), xml)
  }
  return xml
}
