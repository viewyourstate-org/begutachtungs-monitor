/**
 * What the monitor gives out of a Land's Stellungnahmen (26.12.2026): whom a
 * row names and what its link may say. Every Land's reader goes through
 * here, so a new one cannot forget the second half.
 *
 * A private person is counted, never named (`classifySubmitter`), and a Land
 * tells who wrote a Stellungnahme in more places than its label: in the
 * file's name (Kärnten, Burgenland, Vorarlberg) and in the title a reader
 * would list as a document's (Steiermark, Tirol). `docs/decisions/legal.md`,
 * „A withheld name is withheld everywhere".
 *
 * Deliberately free of Nitro globals: the parsers' tests and the scripts run
 * it in plain Node.
 */
import type { LandStatement } from '#shared/types'
import { classifySubmitter } from '../parliament/privacy'

/**
 * The word Stellungnahme as the Länder type it, a word of its own:
 * „Stellungahme", „Stellnungnahme", „Stellungnahmne", „Stellungname" and
 * „Stellungnahme_Franz" are all Steiermark's (19 labels of its closed
 * periods, 26.12.2026). „Stellungnahmefrist" is none.
 */
const WORD = String.raw`(?<!\p{L})Stel+\p{L}*(?:nahm|ahm|nam)\p{L}{0,3}(?!\p{L})`
export const STATEMENT_WORD_RE = new RegExp(WORD, 'iu')
const UP_TO_WORD_RE = new RegExp(String.raw`^.*?${WORD}[\s_:;–-]*(?:(?:de[rs]|vo[nm])\s+)?`, 'iu')

/** „Ergänzende Stellungnahme_Gemeinde_Leoben" → „Gemeinde Leoben": what a label says behind the word, empty where that is nothing. */
export function submitterOfLabel(label: string): string {
  return label.replace(UP_TO_WORD_RE, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim()
}

/** Whom the monitor names: an organisation, certainly, or nobody. */
export function namedSubmitter(submitter: string): string | null {
  const c = classifySubmitter(submitter)
  return c.kind === 'organisation' ? c.name : null
}

/** A file's name that is a number or an id and so tells nobody's name: „10893755", „2026007s13.pdf", „8.646E-4.pdf", a UUID. */
const NUMBERED_FILE_RE = /^(?:\d+(?:\.\d+)?(?:E-?\d+)?(?:s\d+)?|[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})(?:\.pdf)?$/i

/**
 * A Stellungnahme as a page of the Land lists it, the `n`th of its draft.
 * An organisation is linked to its file. Without a name, the file is linked
 * only where its address is a number; else, and where it has no address of
 * its own (`file` null), the link is the Land's page, numbered in the Land's
 * order. The page opens there, and the reader looks for it as for any other.
 */
export function landStatement(name: string | null, file: string | null, page: string, n: number): LandStatement {
  const mayLink = file !== null && (name !== null || NUMBERED_FILE_RE.test(new URL(file).pathname.split('/').at(-1)!))
  return mayLink ? { name, url: file } : { name, url: `${page}#stellungnahme-${n}`, onPage: true }
}
