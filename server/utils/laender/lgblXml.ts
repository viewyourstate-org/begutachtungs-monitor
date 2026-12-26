/**
 * What the readers of a Landesgesetzblatt's RIS XML share (`lgblUnits.ts`,
 * `lgblSignature.ts`).
 *
 * PURE MODULE — the XML comes in as text.
 */
import { decodeEntities } from '../parliament/htmlText'
import { stripMarkup } from '../lawtext/normalize'

/** What an element says, in one line. */
export const risPlainText = (xml: string): string => decodeEntities(stripMarkup(xml.replace(/<nbsp\s*\/>/g, ' '))).replace(/\s+/g, ' ').trim()

/** How many quotations stand open at the end of it. */
export const openQuotes = (xml: string): number => (xml.match(/„/g)?.length ?? 0) - (xml.match(/[“”]/g)?.length ?? 0)
