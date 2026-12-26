/**
 * A Landesgesetzblatt's RIS XML → its units, one per § or instruction.
 *
 * PURE MODULE — the XML comes in as text.
 *
 * The federal reader does the reading (`parseLawUnitsFromRis`). What stands
 * here rewrites, before it, what the Länder set otherwise in their
 * Landesgesetzblatt than the Bund in its Bundesgesetzblatt, one named pass
 * per habit; `lgblByArticle` is their order. NOT in the federal parser: there
 * RIS types „I. TEIL" of a Verordnung as the Länder type their Artikel, and
 * read as one it renamed 105 units of federal drafts (245 cached RIS
 * documents, 22.10.2026, `scripts/corpus/artMapping.ts`).
 */
import { parseLawUnitsFromRis, type LawUnit } from '../lawtext/lawUnits'
import { withoutSignature } from './lgblSignature'
import { openQuotes, risPlainText } from './lgblXml'
import { raisedPowers } from './raisedPowers'

const HEADING_RE = /<ueberschrift typ="([^"]+)"([^>]*)>([\s\S]*?)<\/ueberschrift>/g
/** An instruction of a Novelle, as RIS types it. */
const INSTRUCTION_RE = /<absatz typ="novao[12]"/

interface Heading {
  typ: string
  attrs: string
  inner: string
  text: string
  at: number
  /** The first of what stands under it. */
  below: string
}

/** Each heading of the document through `change`, which answers its new element or null for as it is. */
function mapHeadings(xml: string, change: (heading: Heading) => string | null): string {
  return xml.replace(HEADING_RE, (element: string, typ: string, attrs: string, inner: string, at: number) =>
    change({ typ, attrs, inner, text: risPlainText(inner), at, below: xml.slice(at + element.length, at + element.length + 200) }) ?? element)
}

/** Without the running head and foot RIS prints on every page: they stand between the law and its Anlagen. The parser drops them as well. */
export const withoutPageFrame = (xml: string): string => xml.replace(/<(kzinhalt|fzinhalt)\b[^>]*>[\s\S]*?<\/\1>/g, '')

// ---------------------------------------------------------------------------
// Headings: which is a §'s, which an Artikel's
// ---------------------------------------------------------------------------

/**
 * A heading that says „§ 7" is a §'s, whatever RIS types it (26.12.2026).
 * Burgenland and Steiermark set the number as an Artikel heading (`art`)
 * and the title below it as a § heading: 1,029 of them in 775 cached
 * Landesgesetzblätter, and every § of a new law under them read as nothing
 * (Burgenland LGBl. Nr. 79/2025).
 */
function paragraphHeadings(xml: string): string {
  return mapHeadings(xml, ({ typ, attrs, inner, text }) =>
    (typ !== 'para' && /^[„"]?\s*§\s*\d/.test(text) ? `<ueberschrift typ="para"${attrs}>${inner}</ueberschrift>` : null))
}

const ARTICLE_RE = /^Artikel\s+(\d+|[IVXLC]+)(?![\p{L}\d])/u

/** „Artikel 12", „Artikel XII" → 12; null for „Artikel 62a", which follows no count. */
function articleCount(text: string): number | null {
  const number = ARTICLE_RE.exec(text)?.[1]
  if (!number) return null
  if (/^\d/.test(number)) return Number(number)
  const values = [...number].map((digit) => ({ I: 1, V: 5, X: 10, L: 50, C: 100 })[digit]!)
  return values.reduce((sum, value, i) => sum + (value < (values[i + 1] ?? 0) ? -value : value), 0)
}

/** The types RIS gives an Artikel's heading, and a division's: which one it is, its text says. */
const DIVISION_TYPES: ReadonlySet<string> = new Set(['art', 'g1', 'g1min', 'g2'])

/**
 * The Landesgesetzblatt's own Artikel as `g1`, which the parser reads as
 * one, and an Artikel a Novelle quotes as a quoted § heading, which stays in
 * its instruction (26.12.2026: Tirol LGBl. Nr. 53/2017 writes a treaty's
 * Artikel 61 to 63 anew in its Z 9, and Z 10 to 12 stood under „Artikel
 * 63"). Quoted only where two signs agree, a quotation still open since the
 * last Artikel and a number that does not continue the count: RIS loses a
 * closing mark often enough that the open quotation alone took real ones.
 */
export function ownArticles(xml: string): string {
  let last: number | null = null
  let lastAt = 0
  return mapHeadings(xml, ({ typ, attrs, inner, text, at }) => {
    if (!DIVISION_TYPES.has(typ) || !/^Artikel\b/.test(text)) return null
    const count = articleCount(text)
    if (last !== null && count !== last + 1 && openQuotes(xml.slice(lastAt, at)) > 0) return `<ueberschrift typ="para"${attrs}>${inner}</ueberschrift>`
    last = count
    lastAt = at
    return `<ueberschrift typ="g1"${attrs}>${inner}</ueberschrift>`
  })
}

const DIVISION_RE = /(?<!\p{L})(?:Abschnitt|Unterabschnitt|Teil|Hauptstück|ABSCHNITT|TEIL|HAUPTSTÜCK)(?!\p{L})/u

/**
 * Every other `art` heading is a division („7b. Abschnitt"): as `g1` the
 * parser takes it for a section heading, which it drops as payload. But the
 * title of the § right below it where the § sets its number apart, as Wien
 * did in LGBl. Nr. 21/2017: thirteen §§ stood without a title (26.12.2026).
 */
const otherArtHeadings = (xml: string): string => mapHeadings(xml, ({ typ, attrs, inner, text, below }) => {
  if (typ !== 'art') return null
  const isTitle = /^\s*<absatz\b[^>]*>\s*<gldsym>/.test(below) && !DIVISION_RE.test(text)
  return `<ueberschrift typ="${isTitle ? 'para' : 'g1'}"${attrs}>${inner}</ueberschrift>`
})

/**
 * „(Verfassungsbestimmung)" right under the heading of a division or an
 * Artikel is a note on it, set as a § heading. It goes with that heading,
 * which a comparison leaves out on both sides (Salzburg LGBl. Nr. 98/2017,
 * Artikel II Z 21) and the law's page prints; under a §'s title it is the
 * §'s own and stays (LGBl. Nr. 98/2022, Z 84).
 */
const notesOnHeadings = (xml: string): string => xml.replace(
  /(<ueberschrift typ="(?:g1|g1min|g2)"[^>]*>(?:(?!<\/ueberschrift>)[\s\S])*<\/ueberschrift>\s*<ueberschrift typ=)"para"(?=[^>]*>\s*(?:<[^>]+>\s*)*\((?:Verfassungs|Grundsatz)bestimmung\))/g,
  '$1"g1"',
)

/**
 * A § heading that lost its sign (19.11.2026): Salzburg's LGBl. Nr. 82/2025
 * sets „Spielgeheimnis" and „36" as the two headings of its § 36 — its own
 * table of contents says „§ 36 Spielgeheimnis" — and the bare number read as
 * no §, so § 36 ran into § 35, as on the PDF side (`draftPdfLaw`,
 * `restoreLostSigns`). Read as „§ N" only where it is the next number after
 * the last § heading and the § opens with „(1)" right below it.
 */
function restoreLostSigns(xml: string): string {
  let last: number | null = null
  return xml.replace(/<ueberschrift typ="para"([^>]*)>\s*(?:§\s*(\d+)[a-z]*\.?|(\d+))\s*<\/ueberschrift>/g, (heading: string, attrs: string, signed: string | undefined, bare: string | undefined, at: number) => {
    if (signed !== undefined) {
      last = Number(signed)
      return heading
    }
    const below = xml.slice(at + heading.length, at + heading.length + 200)
    if (last === null || Number(bare) !== last + 1 || !/^\s*<absatz typ="abs"[^>]*>\s*\(1\)\s/.test(below)) return heading
    last = Number(bare)
    return `<ueberschrift typ="para"${attrs}>§ ${bare}</ueberschrift>`
  })
}

/**
 * Number and title of a § in two headings („§ 1" | „Geltungsbereich", Tirol
 * LGBl. Nr. 39/2026, 23.10.2026) as the one the other Länder write,
 * „§ 1<br />Geltungsbereich".
 */
const joinedTitles = (xml: string): string => xml.replace(
  /<ueberschrift typ="para"([^>]*)>\s*(§\s*\d+[a-z]*)\.?\s*<\/ueberschrift>\s*<ueberschrift typ="para"[^>]*>(?!\s*§)((?:(?!<\/ueberschrift>)[\s\S])*?)<\/ueberschrift>/g,
  '<ueberschrift typ="para"$1>$2<br />$3</ueberschrift>',
)

// ---------------------------------------------------------------------------
// A new law, whose §§ open units
// ---------------------------------------------------------------------------

const PARAGRAPH_NUMBER_RE = /^§\s*\d+[a-z]*\.?$/
const LINE_BREAK_RE = /<br\b[^>]*>/

/** The number of a § heading and the title it holds above or below it (Salzburg LGBl. Nr. 108/2024: „Anwesenheitspflicht<br />§ 8"); null for any other heading. */
function paragraphHeading(inner: string): { number: string; title: string } | null {
  const lines = inner.split(LINE_BREAK_RE)
  const at = [0, lines.length - 1].find((i) => PARAGRAPH_NUMBER_RE.test(risPlainText(lines[i]!)))
  return at === undefined ? null : { number: risPlainText(lines[at]!).replace(/\.?$/, '.'), title: lines.filter((_, i) => i !== at).join('<br />') }
}

/**
 * A new law sets „§ 1" in its § heading, the federal XML as `<gldsym>` in
 * the §'s first Absatz, which is where the parser opens a §. Moved into an
 * Absatz of its own right under the heading, whatever text follows: until
 * 26.12.2026 it went into the next Absatz of two types, and a § over any
 * other or over a list ran into the one before it, with its title on the
 * next (Kärnten LGBl. Nr. 40/2026 § 2), or was gone (Salzburg LGBl. Nr.
 * 123/2024 § 16). Only in a new law: in a Novelle the same heading is quoted
 * payload, and the PDF side keeps „§ 5 Schlichtungsverfahren" as text.
 */
const openParagraphs = (part: string): string => mapHeadings(part, ({ typ, attrs, inner }) => {
  const heading = typ === 'para' ? paragraphHeading(inner) : null
  return heading && `<ueberschrift typ="para"${attrs}>${heading.title}</ueberschrift><absatz typ="abs"><gldsym>${heading.number}</gldsym></absatz>`
})

/**
 * A new law's divisions („1. Abschnitt Allgemeine Bestimmungen") would name
 * the Artikel — the parser takes the first heading after it for its title —
 * and the PDF side drops them (`draftPdfLaw`).
 */
const withoutDivisions = (part: string): string => mapHeadings(part, ({ typ, text }) =>
  (DIVISION_TYPES.has(typ) && !/^Artikel\b/.test(text) && DIVISION_RE.test(text) ? '' : null))

/** The clause above a law's instructions, as the PDF side knows it (`draftPdfLaw`). */
const AMENDING_RE = /(?:(?:wie folgt|folgendermaßen) geändert|geändert wie folgt):?$/

/**
 * Where a part begins to amend, or its end where it enacts. At its start
 * where an instruction stands before the first § heading, and at its first
 * instruction where the § above that holds the clause: „§ 1 Die X-Verordnung
 * … wird wie folgt geändert:". Not at any instruction: Salzburg LGBl. Nr.
 * 83/2026 enacts a Verordnung of nine §§ and types a line of its Anlage as
 * one, and all nine read as quoted payload (26.12.2026).
 */
function amendsFrom(part: string): number {
  const instruction = part.search(INSTRUCTION_RE)
  if (instruction < 0) return part.length
  const above = [...part.slice(0, instruction).matchAll(HEADING_RE)].findLast((m) => m[1] === 'para' && paragraphHeading(m[3]!))
  if (!above) return 0
  const paragraphs = part.slice(above.index, instruction).match(/<absatz\b[^>]*>[\s\S]*?<\/absatz>/g) ?? []
  return paragraphs.some((p) => AMENDING_RE.test(risPlainText(p))) ? instruction : part.length
}

/** „Inhaltsverzeichnis" under an Artikel, which the parser took for its name too (Kärnten LGBl. Nr. 40/2026, Artikel II). */
const withoutContentsHeading = (part: string): string => part.replace(/<inhaltsvz\b[^>]*>\s*Inhalts(?:verzeichnis|übersicht)\s*<\/inhaltsvz>/g, '')

/** A new law, its §§ opened. */
const enacted = (part: string): string =>
  withoutContentsHeading(withoutDivisions(openParagraphs(part.replace(/<absatz typ="novao[12]"/g, '<absatz typ="abs"'))))

// ---------------------------------------------------------------------------
// The words
// ---------------------------------------------------------------------------

/**
 * A word broken over two lines of a table cell („Entlohnungs-" | „stufe"),
 * closed up (26.12.2026). Lower case on both sides of the hyphen, and not
 * before „und" or „bis": „Verwendungs-" | „und Entlohnungsgruppe" stays.
 */
const closedUpWords = (xml: string): string =>
  xml.replace(/(\p{Ll})-<\/absatz>\s*<absatz typ="tabtext"[^>]*>(?=\p{Ll})(?!(?:und|oder|bzw|sowie|bis)(?!\p{L}))/gu, '$1')

/** „1. Im Inhaltsverzeichnis lautet der Eintrag zu § 118a:" */
const INSTRUCTION_LINE_RE = /^\d+[a-z]?\.\s*(?:Im|In)\s.*\slaute[tn]\s[^:]*:$/

/**
 * An instruction RIS types as a heading (Burgenland LGBl. Nr. 35/2025,
 * Artikel 4 Z 1) or as a list of one (Niederösterreich LGBl. Nr. 9/2022,
 * Artikel 6 Z 1), as the instruction it is (26.12.2026). The first was read
 * as nothing, the second as the end of the instruction before it.
 */
function mistypedInstructions(xml: string): string {
  const instruction = (inner: string): string | null =>
    (INSTRUCTION_LINE_RE.test(risPlainText(inner)) ? `<absatz typ="novao1">${inner}</absatz>` : null)
  return mapHeadings(xml, ({ typ, inner }) => (DIVISION_TYPES.has(typ) ? instruction(inner) : null))
    .replace(/<liste>\s*<aufzaehlung\b[^>]*>\s*<listelem>((?:(?!<\/?(?:listelem|liste)\b)[\s\S])*)<\/listelem>\s*<\/aufzaehlung>\s*<\/liste>/g, (list: string, inner: string) => instruction(inner) ?? list)
}

// ---------------------------------------------------------------------------

/**
 * The Landesgesetzblatt cut at its own Artikel, each part as the federal
 * parser reads it; the first part is what stands before them, or the whole.
 *
 * Per Artikel, not per document: a package can enact a law in Artikel I and
 * amend another in Artikel II (16087, 16099, 16022 read one to two units of
 * a whole new law while the gate was the document).
 */
export function lgblByArticle(xml: string): string[] {
  const words = raisedPowers(closedUpWords(mistypedInstructions(withoutSignature(withoutPageFrame(xml)))))
  const headings = joinedTitles(restoreLostSigns(notesOnHeadings(otherArtHeadings(ownArticles(paragraphHeadings(words))))))
  return atArticles(headings).map((part) => {
    const from = amendsFrom(part)
    return enacted(part.slice(0, from)) + part.slice(from)
  })
}

/** Cut before each Artikel `ownArticles` marked. */
const atArticles = (xml: string): string[] => xml.split(/(?=<ueberschrift typ="g1"[^>]*>\s*(?:<[^>]+>\s*)*Artikel\b)/)

/** Whether anything but headings stands in it, in an element of whatever name. */
const holdsText = (xml: string): boolean => risPlainText(xml.replace(HEADING_RE, '')) !== ''

/**
 * What the headings of a Landesgesetzblatt name, read off RIS's XML as it
 * comes, with none of the passes above but the one that tells its own
 * Artikel from a quoted one: the witness `lgblText` holds the reading
 * against. A § or an Artikel only where text stands under it („§ 12
 * entfällt" has none to read), a § only before the first instruction, behind
 * which it is quoted.
 */
export function namedInHeadings(xml: string): { article: string | null; paragraphs: string[] }[] {
  return atArticles(ownArticles(withoutSignature(withoutPageFrame(xml)))).flatMap((part) => {
    const instruction = part.search(INSTRUCTION_RE)
    const headings = [...part.matchAll(HEADING_RE)].map((m) => ({ lines: m[3]!.split(LINE_BREAK_RE).map(risPlainText), at: m.index }))
    const numbered = headings.flatMap(({ lines, at }) => {
      const number = /^§\s*(\d+[a-z]*)/.exec(lines.find((line) => PARAGRAPH_NUMBER_RE.test(line)) ?? lines[0]!)?.[1]
      return number && (instruction < 0 || at < instruction) ? [{ id: `§${number}`, at }] : []
    })
    const paragraphs = numbered.filter(({ at }, i) => holdsText(part.slice(at, numbered[i + 1]?.at))).map(({ id }) => id)
    const article = /^Artikel\s+[\dIVXLC]+[a-z]?/.exec(headings[0]?.lines[0] ?? '')?.[0] ?? null
    return paragraphs.length || (article && holdsText(part)) ? [{ article, paragraphs }] : []
  })
}

/** The Kundmachung's units, from the Landesgesetzblatt's RIS XML. */
export function lgblUnits(xml: string): LawUnit[] {
  return parseLawUnitsFromRis(lgblByArticle(xml).join('')).map((unit) => ({ ...unit, text: unit.text.trim() }))
}
