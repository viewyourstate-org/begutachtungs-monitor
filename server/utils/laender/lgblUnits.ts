/**
 * A Landesgesetzblatt's RIS XML → its units, one per § or instruction.
 *
 * PURE MODULE — the XML comes in as text.
 *
 * The federal reader does the reading (`parseLawUnitsFromRis`); what stands
 * here settles, before it, where the Länder set their Landesgesetzblatt
 * otherwise than the Bund its Bundesgesetzblatt.
 *
 * The Landesgesetzblatt sets its Artikel as `<ueberschrift typ="art">`,
 * which the RIS parser does not map — and its quoted divisions too („7b.
 * Abschnitt"). Mapped to `g1`, the parser takes an „Artikel …" for an
 * Artikel and anything else for a section heading, which it drops as
 * payload: both right here. NOT in the federal parser: there RIS types
 * „I. TEIL" of a Verordnung the same way, ahead of any instruction, and
 * as a section heading it became the Artikel's title — 105 units of
 * federal drafts renamed, measured over 245 cached RIS documents on
 * 22.10.2026 (`scripts/corpus/artMapping.ts`). A Novelle of the
 * Landesgesetzblatt has no such heading before its Artikel.
 */
import { parseLawUnitsFromRis, type LawUnit } from '../lawtext/lawUnits'
import { SUB_INSTRUCTION } from './draftPdfLaw'

/**
 * A NEW law sets „§ 1" inside its § heading („§ 1<br />Ziel und
 * Anwendungsbereich"); the federal XML carries it as `<gldsym>` in the first
 * Absatz, which is where `segmentUnits` opens a §. Moved there — but only in
 * a law without amending instructions: inside a Novelle the same heading is
 * quoted payload, and the PDF side keeps „§ 5 Schlichtungsverfahren" as text.
 */
const PARA_HEAD_RE = /<ueberschrift typ="para"([^>]*)>\s*(§\s*\d+[a-z]*\.?)\s*(?:<br\s*\/>\s*([\s\S]*?))?<\/ueberschrift>(\s*)<absatz typ="(abs|satz)"([^>]*)>/g

const SIGNATURE_TABLE_RE = /<table\b(?:(?!<\/table>)[\s\S])*?(?:Präsident|Landeshauptmann|Landeshauptfrau)(?:(?!<\/table>)[\s\S])*<\/table>/g

const DIVISION_HEAD_RE = /<ueberschrift typ="(?:g1|g1min|g2|art)"[^>]*>(?!\s*(?:<[^>]+>\s*)*Artikel\b)(?:(?!<\/ueberschrift>)[\s\S])*?\b(?:Abschnitt|Unterabschnitt|Teil|Hauptstück|ABSCHNITT|TEIL|HAUPTSTÜCK)\b(?:(?!<\/ueberschrift>)[\s\S])*<\/ueberschrift>/g

/**
 * A § heading that lost its sign (19.11.2026): Salzburg's LGBl. Nr. 82/2025
 * sets „Spielgeheimnis" and „36" as the two headings of its § 36 — its own
 * table of contents says „§ 36 Spielgeheimnis" — and the bare number read as
 * no §, so § 36 ran into § 35, as on the PDF side (`draftPdfLaw`,
 * `restoreLostSigns`). Read as „§ N" only where it is the next number after
 * the last § heading and the § opens with „(1)" right below it.
 */
const PARA_NUMBER_HEAD_RE = /<ueberschrift typ="para"([^>]*)>\s*(?:§\s*(\d+)[a-z]*\.?|(\d+))\s*<\/ueberschrift>/g
function restoreLostSigns(xml: string): string {
  let last: number | null = null
  return xml.replace(PARA_NUMBER_HEAD_RE, (m: string, attrs: string, signed: string | undefined, bare: string | undefined, at: number) => {
    if (signed !== undefined) {
      last = Number(signed)
      return m
    }
    const opens = /^\s*<absatz typ="abs"[^>]*>\s*\(1\)\s/.test(xml.slice(at + m.length, at + m.length + 200))
    if (last === null || Number(bare) !== last + 1 || !opens) return m
    last = Number(bare)
    return `<ueberschrift typ="para"${attrs}>§ ${bare}</ueberschrift>`
  })
}

/** The Kundmachung's units, from the Landesgesetzblatt's RIS XML. */
export function lgblUnits(xml: string): LawUnit[] {
  // Per Artikel, not per document: a package can enact a law in Artikel I
  // and amend another in Artikel II (16087, 16099, 16022 read one to two
  // units of a whole new law while the gate was the document).
  // Split at the Artikel only: the Landesgesetzblatt types its divisions
  // („1. Teil", „2. Abschnitt") as `art` too (LGBl. Nr. 64/2021). Salzburg
  // types the Artikel itself as `g1` — unsplit, a new law in Artikel I read
  // as two instructions of Artikel II (LGBl. Nr. 95/2022, 112/2021).
  // „(Verfassungsbestimmung)" under an Artikel is set as a § heading, and
  // the reader took it for the Artikel's name: every such Artikel of a
  // package became one group of that name (LGBl. Nr. 76/2025, Artikel 1 and
  // 4, 23.10.2026). A note on the Artikel, not a name; the PDF side has none.
  // Tirol sets a §'s number and its title as two headings („§ 1" |
  // „Geltungsbereich", LGBl. Nr. 39/2026, 23.10.2026) and every § read as
  // nothing; joined, they are the „§ 1<br />Geltungsbereich" the other Länder write.
  const parts = restoreLostSigns(xml)
    .replace(/<ueberschrift typ="para"[^>]*>\s*\((?:Verfassungsbestimmung|Grundsatzbestimmung)\)\s*<\/ueberschrift>/g, '')
    .replace(/<ueberschrift typ="para"([^>]*)>\s*(§\s*\d+[a-z]*)\.?\s*<\/ueberschrift>\s*<ueberschrift typ="para"[^>]*>(?!\s*§)((?:(?!<\/ueberschrift>)[\s\S])*?)<\/ueberschrift>/g, '<ueberschrift typ="para"$1>$2<br />$3</ueberschrift>')
    .split(/(?=<ueberschrift typ="(?:art|g1)"[^>]*>\s*(?:<[^>]+>\s*)*Artikel\b)/)
  const doc = parts.map((part) => /<absatz typ="novao[12]"/.test(part)
    ? part
    : part
        .replace(PARA_HEAD_RE, (_m, attrs: string, sym: string, title: string | undefined, gap: string, typ: string, absAttrs: string) =>
          `<ueberschrift typ="para"${attrs}>${title ?? ''}</ueberschrift>${gap}<absatz typ="${typ}"${absAttrs}><gldsym>${sym.endsWith('.') ? sym : `${sym}.`}</gldsym>`)
        // A new law's divisions („1. Abschnitt Allgemeine Bestimmungen")
        // would name the Artikel — the parser takes the first heading after
        // it for its title — and the PDF side drops them (`draftPdfLaw`).
        .replace(DIVISION_HEAD_RE, ''))
    .join('')
  return parseLawUnitsFromRis(doc
    .replace(/<ueberschrift typ="art"/g, '<ueberschrift typ="g1"')
    // The signatures under the law („Der Erste Präsident des Oö. Landtags: /
    // Der Landeshauptmann:"), a table the parser would append to the last
    // unit.
    .replace(SIGNATURE_TABLE_RE, '')
    // A sub-instruction („2.2. Im Abs 2 lautet …", Salzburg) is part of its
    // instruction: as plain text it joins it, as the PDF side reads it.
    // Of any depth and form (19.11.2026, `SUB_INSTRUCTION`): „15.1.1.",
    // „26a.1.", „18.1a.", „2.1 Abs", „19.1.Nach" opened a unit of their own.
    .replace(new RegExp(String.raw`<absatz typ="novao[12]"([^>]*)>(\s*(?:<[^>]+>\s*)*${SUB_INSTRUCTION})`, 'g'), '<absatz typ="abs"$1>$2')
    // RIS writes „&" as an element (`Land<amp />Forst`). The shared reader
    // keeps it too since 22.10.2026 (`risXml.ts`); this pass is older and
    // harmless twice.
    .replace(/<amp\s*\/>/g, '&'))
}
