/**
 * Whether a passage that NOBODY has read may be quoted (29.11.2026,
 * maintainer's decision): a passage the finder found in a Vorlage outside
 * the hand reading stands on a draft's page unchecked, and the Erläuterungen
 * sometimes name who made a suggestion. A natural person is counted, never
 * named (CLAUDE.md, „Private persons are counted, never named"), so a
 * passage that names, or might name, one is not quoted. It still counts in
 * the line; the fold says how many were left out and why.
 *
 * Two signals, either one enough. In doubt, not quoted:
 *  - a personal title anywhere in the passage: Herr, Frau, Mag., Dr., Prof.,
 *    Ing., DI and their forms;
 *  - a name beside a searched noun or a word of request: „Stellungnahme von
 *    …", „auf Anregung des …", „Einwendungen (…)". Each name-shaped segment
 *    there goes to the submitter classifier of list 142
 *    (`classifySubmitter`, used as a library, not changed): what it does not
 *    call an organisation is a possible person. Its default is „person", so
 *    a segment it cannot place is not quoted.
 *  - a citation of authors, the commentary form „Philipp in Höpfel/Ratz",
 *    „Stabentheiner/Wieser/Borkowski" (found by the measurement of
 *    29.11.2026 over GP XXVI–XXVIII, which the first two signals let pass).
 *    A single author without a slash („Fabrizy, StGB") is not caught.
 *
 * Measured 29.11.2026 (`pnpm corpus:taken-up-unread`, `persons.md`): of
 * 907 candidates in 515 Vorlagen with a Ministerialentwurf, GP XXVI–XXVIII,
 * the guard holds back 44: 2 for a title (two passages naming professors,
 * 17 d.B. XXVI and 1789 d.B. XXVII), 1 for a name (a board, „Regulatory
 * Sandbox Beirat", 193 d.B. XXVII: in doubt, not quoted) and 41 for an
 * author citation (2 of them noun pairs in citation position, 943 and 1178
 * d.B. XXVII, and „Liebscher/Österreich", 2606 d.B. XXVII, unclear). Of the 742
 * candidates nobody has read (GP XXVI and XXVII), 32. A wider net, every
 * name-shaped run the classifier does not call an organisation, read by
 * hand, found no further person: German noun pairs („Vertragsverletzungs-
 * verfahren Nr", „Peer Review").
 *
 * Passages read by hand are not guarded: a person read them.
 *
 * PURE MODULE — relative imports only.
 */
import { classifySubmitter } from './privacy'

/** A personal title as a word of its own. Case-sensitive: „frau" is no title. */
const TITLE_RE = /(?<![\p{L}.])(?:Herrn?|Frau|Univ\.-?\s?Prof\.|Prof\.|MMag\.(?:a\b)?|Mag\.(?:a\b)?|DDr\.|Dr\.(?:in\b)?|Dipl\.-?\s?Ing\.|Ing\.|DI)(?![\p{L}])/u

/**
 * The words beside which the Erläuterungen name who asked: the searched
 * nouns in their forms, and the words of a request a Vorlage takes up
 * („Wunsch", „Vorschlag", „Kritik", „Bedenken", „Hinweis").
 */
const NOUN_RE = /(?<!\p{L})(?:\p{L}*(?:[Bb]egutacht|[Ss]tellungnahm|[Aa]nregung|[Ee]inwendung|[Rr]ückmeldung)\p{L}*|Wunsch|Wünschen?|Vorschl(?:ag|ägen?)|Kritik|Bedenken|Hinweis(?:en?)?)(?!\p{L})/gu

/** After the noun: who it came from, as far as the clause runs. */
const FROM_RE = /^\s*(?:\(([^)]{1,200})\)|(?:von|vom|des|der|seitens|durch)\s+([^.;:()–]{1,160}))/u

/** Words that open a segment and are no part of a name. */
const LEAD_RE = /^(?:u\.\s?a\.|insbesondere|etwa|z\.\s?B\.|auch|der|die|das|des|dem|den|einer?|eines|einem|von|vom|seitens|durch)\s+/iu

/** A segment that has the shape of a person's name: two or three capitalised words, or the comma form „Nachname, Vorname". */
const NAME_SHAPE_RE = /^(?:\p{Lu}[\p{Ll}'’-]+(?:\s+\p{Lu}[\p{Ll}'’-]+){1,2}|\p{Lu}[\p{Ll}'’-]+,\s*\p{Lu}[\p{Ll}'’-]+)$/u

/**
 * Two or more capitalised names joined by slashes, in the place a citation
 * puts them: a comma, a bracket or „in" after („Höpfel/Ratz, WK²",
 * „Stabentheiner/Wieser/Borkowski , Das zweite Symposium …", „Tipold/Zerbes
 * in Fuchs/Ratz"), or an opening bracket, a semicolon, „in", „vgl." or
 * „siehe" before („Philipp in Höpfel/Ratz", „(Kirchbacher/Sadoghi in WK"). Without that, a pair of nouns
 * („Themen/Wirtschaftsstandort") would be read as authors.
 */
const AUTHORS_RE = /(?<before>\b(?:in|vgl\.|siehe(?:\s+auch)?)\s+|\(\s*|;\s*)?(?<![\p{L}])(?<list>\p{Lu}[\p{Ll}'’-]+(?:\s?\/\s?\p{Lu}[\p{Ll}'’-]+)+)(?![\p{L}])(?<after>\s*(?:[,(]|in\s))?/gu

/** A pair of one stem, the forms of a word: „Ärztinnen/Ärzten", „Projektwerber/Projektwerberin". */
function oneStem(list: string): boolean {
  const parts = list.split('/').map((p) => p.trim().toLowerCase())
  return parts.every((p) => p.slice(0, 4) === parts[0]!.slice(0, 4))
}

/** The first author list in citation position, or null. */
function authorsIn(text: string): string | null {
  for (const m of text.matchAll(AUTHORS_RE)) {
    const { before, list, after } = m.groups!
    if ((before || after) && !oneStem(list!)) return list!
  }
  return null
}

/** Why a passage is not quoted, with the words that tripped it. */
export interface PersonRisk {
  reason: 'title' | 'name' | 'citation'
  match: string
}

/** The segments a „from" clause names: split at commas, „und", „sowie", „bzw.", „oder", slashes; leading articles off; cut where the name-shaped head ends. */
function segmentsOf(clause: string): string[] {
  return clause
    .split(/,|;|\/|\s(?:und|sowie|bzw\.|oder|als auch)\s/u)
    .map((s) => {
      let t = s.trim()
      for (let prev = ''; prev !== t;) {
        prev = t
        t = t.replace(LEAD_RE, '')
      }
      // The capitalised head: a name ends where a lowercase word begins
      // („Max Mustermann vorgebrachte …" → „Max Mustermann").
      const head = /^(?:\p{Lu}[\p{L}'’-]*\.?\s*)+/u.exec(t)?.[0]?.trim() ?? ''
      return head
    })
    .filter((s) => s.length > 0)
}

/** The first reason a passage might name a natural person, or null. */
export function personRiskOf(text: string): PersonRisk | null {
  const title = TITLE_RE.exec(text)
  if (title) return { reason: 'title', match: title[0] }
  const authors = authorsIn(text)
  if (authors) return { reason: 'citation', match: authors }
  for (const m of text.matchAll(NOUN_RE)) {
    const after = FROM_RE.exec(text.slice(m.index! + m[0].length))
    if (!after) continue
    const clause = (after[1] ?? after[2] ?? '').trim()
    // The comma form „Mustermann, Max" is one name; split at the comma it would be two words.
    for (const segment of [clause, ...segmentsOf(clause)]) {
      if (!NAME_SHAPE_RE.test(segment)) continue
      if (classifySubmitter(segment).kind !== 'organisation') return { reason: 'name', match: `${m[0]} … ${segment}` }
    }
  }
  return null
}

/** The candidates that may be quoted, and how many may not. */
export function guardCandidates<T extends { text: string }>(hits: readonly T[]): { quotable: T[]; withheld: number } {
  const quotable = hits.filter((h) => personRiskOf(h.text) === null)
  return { quotable, withheld: hits.length - quotable.length }
}
