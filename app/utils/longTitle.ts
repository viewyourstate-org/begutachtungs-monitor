/**
 * The RIS long title as the draft page's lede (14.11.2026).
 *
 * On an ordinary Verordnung the long title is one sentence and says what the
 * Kurztitel does not: the subject matter. On a Sammelverordnung it is the
 * promulgation title and names every act it amends, repeals or issues — the
 * FinanzOnline-Verordnung 2027-Anpassungsverordnung lists about 25, 2,338
 * characters. Two things follow, both for display only: the record keeps
 * the full `longTitle`, because the BGBl join reads its names and
 * abbreviation (`bgblJoin.bgblNames`) and search finds the acts in it.
 */

/**
 * Above this many characters the lede is clamped to three lines and opens
 * in place. Measured 14.11.2026 over the 189 RIS records with a long title:
 * median 172, p90 300, maximum 2,338; 18 are longer. 300 is about three
 * lines at the page's measure, so the clamp never hides less than a line.
 */
export const LONG_TITLE_CLAMP_CHARS = 300

const TRAILING_PAREN = /\s*\(([^()]*)\)\s*$/

/** Whitespace collapsed and „ - " read as „ – ": RIS writes both. */
const norm = (s: string) => s.replace(/\s+/g, ' ').replace(/\s-\s/g, ' – ').trim()

/**
 * The long title without the trailing „(Kurztitel – Abkürzung)" the heading
 * already says. Measured 14.11.2026: 46 of 189 long titles end that way.
 *
 * - The parenthetical is contained in the heading → it goes.
 * - It is the heading plus „– Abkürzung" → only the abbreviation stays,
 *   the one thing in it the heading does not say.
 * - Anything else stays as written („(17. Novelle zur ZustV)" under
 *   „17. Novelle zur Zulassungsstellenverordnung" is a different name).
 *
 * `null` when nothing is left that the heading does not already say.
 */
export function ledeLongTitle(longTitle: string | null | undefined, title: string, byline?: string | null): string | null {
  if (!longTitle) return null
  const heading = norm(title)
  let text = longTitle.trim()
  const m = TRAILING_PAREN.exec(text)
  if (m) {
    const inner = norm(m[1]!)
    const head = text.slice(0, m.index)
    if (heading.includes(inner)) {
      text = head
    } else if (inner.startsWith(`${heading} – `)) {
      text = `${head} (${inner.slice(heading.length + 3)})`
    }
  }
  text = text.trim()
  return text && norm(text) !== heading && !onlyAddsTheMinister(norm(text), heading, byline) ? text : null
}

/**
 * Whether the long title is the heading with only the issuing minister put
 * in after its first word (05.12.2026): „Verordnung, mit der die …" under
 * „Verordnung des Bundesministers für Land- und Forstwirtschaft, Klima- und
 * Umweltschutz, Regionen und Wasserwirtschaft, mit der die …", where the
 * byline reads „Vom Bundesministerium für Land- und Forstwirtschaft, …".
 *
 * The middle must be exactly „des Bundesministers" or „der
 * Bundesministerin" followed by the byline ministry's own „für …": then the
 * line says nothing the heading and the byline do not. Anything else keeps
 * it — a second body that agrees („im Einvernehmen mit", „mit Zustimmung
 * des Hauptausschusses"), a minister „im Bundeskanzleramt" under the
 * byline „Bundeskanzleramt", an older name of the ministry, a page with no
 * byline at all. Compared whole, never cut at a comma: ministries' names
 * hold commas.
 */
function onlyAddsTheMinister(long: string, heading: string, byline: string | null | undefined): boolean {
  const portfolio = byline ? /^Bundesministerium (für .+)$/.exec(norm(byline))?.[1] : null
  if (!portfolio) return false
  const first = /^\S+?(?=[\s,]|$)/.exec(heading)?.[0]
  if (!first || !long.startsWith(`${first} `)) return false
  const tail = heading.slice(first.length)
  if (!tail || !long.endsWith(tail)) return false
  const middle = long.slice(first.length + 1, long.length - tail.length).replace(/,$/, '').trim()
  return middle === `des Bundesministers ${portfolio}` || middle === `der Bundesministerin ${portfolio}`
}
