/**
 * What the monitor gives out of a Land's Stellungnahmen (26.12.2026): whom a
 * row names and what its link may say. Every Land's reader goes through
 * here, so a new one cannot forget the second half.
 *
 * A private person is counted, never named (`classifySubmitter`), and a Land
 * tells who wrote a Stellungnahme in more places than its label: in the
 * file's name (Kärnten, Burgenland, Vorarlberg; the archive of
 * Oberösterreich's Verordnungen names its files in words too) and in the
 * title a reader would list as a document's (Steiermark, Tirol).
 * `docs/decisions/legal.md`, „A withheld name is withheld everywhere".
 *
 * Deliberately free of Nitro globals: the parsers' tests and the scripts run
 * it in plain Node.
 */
import type { LandStatement } from '#shared/types'
import { classifySubmitter } from '../parliament/privacy'

/**
 * The word Stellungnahme as the Länder type it, a word of its own:
 * „Stellungahme", „Stellnungnahme", „Stellungname", „Stellungnahme_Franz"
 * (19 labels of Steiermark's closed periods), „Stellunganhme",
 * „Stlellungnahme", „Stellungnaghme" (Burgenland's archive; read
 * 26.12.2026). „Stellungnahmefrist" is none.
 */
export const STATEMENT_WORD_RE = /(?<!\p{L})(?:Stel+\p{L}*(?:nahm|ahm|nam)\p{L}{0,3}|St\p{L}?el+ung\p{L}{2,6})(?!\p{L})/iu

/**
 * An expert's opinion on the draft that the Land files with it, as
 * Oberösterreich does under its Regionalprogramm of 2017 (ooe-v194074): the
 * link ids run unbroken from the Entwurf through it to the last study, so it
 * was set with the draft and is no answer from the Begutachtung. Only the
 * bare label, which names nobody.
 */
const FILED_WITH_DRAFT_RE = /^Fachliche Stellungnahme$/i

/** Whether a document's label is a Stellungnahme's: counted, and never listed under that label. */
export function statementLabel(label: string): boolean {
  return STATEMENT_WORD_RE.test(label) && !FILED_WITH_DRAFT_RE.test(label.trim())
}

/** What a label may say in front of the word and still open with it. */
const LEAD_RE = /^(?:(?:ergänzende|gemeinsame|weitere|neue)\s)?$/i

/**
 * Whose Stellungnahme a label names: „Ergänzende Stellungnahme_der_Gemeinde_
 * Leoben" → „Gemeinde Leoben". Empty where the word does not open the label
 * or a subject follows it („… zum Gesetz der Gemeinde Leoben"): the body
 * named there may not be who wrote it.
 */
export function submitterOfLabel(label: string): string {
  const words = label.replace(/_/g, ' ').replace(/\s+/g, ' ').trim()
  const word = STATEMENT_WORD_RE.exec(words)
  if (!word || !LEAD_RE.test(words.slice(0, word.index))) return ''
  const rest = words.slice(word.index + word[0].length).replace(/^[\s:;–-]+/, '')
  return /^zu[mr]?\s/i.test(rest) ? '' : rest.replace(/^(?:de[rs]|vo[nm])\s+/i, '')
}

/** Whom the monitor names: an organisation, certainly, or nobody. */
export function namedSubmitter(submitter: string): string | null {
  const c = classifySubmitter(submitter)
  return c.kind === 'organisation' ? c.name : null
}

/** A file's name that is a number or an id and so tells nobody's name: „10893755", „2026007s13.pdf", „8.646E-4.pdf", a UUID. */
const NUMBERED_FILE_RE = /^(?:\d+(?:\.\d+)?(?:E-?\d+)?(?:s\d+)?|[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})(?:\.pdf)?$/i

/** Whether a name says every word of what the Land wrote: nobody was cut off. */
function saysAll(name: string, submitter: string): boolean {
  const words = (text: string) => text.normalize('NFC').toLowerCase().match(/[\p{L}\d]+/gu) ?? []
  const said = new Set(words(name))
  return words(submitter).every((word) => said.has(word))
}

/**
 * A Stellungnahme as a page of the Land lists it, the `n`th of its draft,
 * from whom the Land names as its writer (null where it names none). An
 * organisation is linked to its file. Without a name, or where the name
 * leaves something of the Land's text out („Bgm. <Vorname Nachname> Gemeinde
 * Musterdorf"), the file is linked only where its address is a number: the
 * file can be named after the person. Else, and where it has no address of
 * its own (`file` null), the link is the Land's page, numbered in the Land's
 * order. The page opens there, and the reader looks for it as for any other.
 * `label`: the Land's text where the reader took `submitter` out of more.
 */
export function landStatement(submitter: string | null, file: string | null, page: string, n: number, label = submitter): LandStatement {
  const name = submitter === null ? null : namedSubmitter(submitter)
  const tellsNobody = (name !== null && saysAll(name, label!)) || (file !== null && NUMBERED_FILE_RE.test(new URL(file).pathname.split('/').at(-1)!))
  return file !== null && tellsNobody ? { name, url: file } : { name, url: `${page}#stellungnahme-${n}`, onPage: true }
}
