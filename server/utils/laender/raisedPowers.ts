/**
 * „30 m²" as a reader expects it, for every text of the Landesrecht.
 *
 * PURE MODULE — text in, text out.
 *
 * RIS raises the 2 in an element of its own (`m<super>2</super>`), which the
 * parser reads as a word: „30 m 2" stood on the page and beside „30 m²" or
 * „30 m2" of the Land's PDF as a change (26.12.2026).
 */

const SIGN: Readonly<Record<string, string>> = { 2: '²', 3: '³' }
/** A metre of any size as a word of its own, or right behind its number („50m2"). */
const METRE = String.raw`(?<!\p{L})[cdkm]?m`

const RAISED_RE = new RegExp(String.raw`(?<=${METRE})<super>\s*([23])(\s*)<\/super>`, 'gu')
/**
 * Unspaced only: a 2 that stands apart is the next number, „1.000 m 2,5 %"
 * (Salzburg LGBl. Nr. 106/2018), „70 km 3 v.H." (Tirol).
 */
const PRINTED_RE = new RegExp(String.raw`(?<=${METRE})([23])(?![\p{L}\d]|[.,]\d)`, 'gu')

/** RIS's raised 2 or 3 behind a metre as its sign; a space RIS sets inside the element stays behind it. */
export function raisedPowers(xml: string): string {
  return xml.replace(RAISED_RE, (_raised, power: string, space: string) => `${SIGN[power]}${space}`)
}

/** „m2" as a PDF's text layer prints it, as the same sign. */
export function printedPowers(text: string): string {
  return text.replace(PRINTED_RE, (power) => SIGN[power]!)
}
