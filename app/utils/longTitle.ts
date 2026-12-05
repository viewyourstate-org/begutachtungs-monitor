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
export function ledeLongTitle(longTitle: string | null | undefined, title: string): string | null {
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
  return text && norm(text) !== heading && !onlyAddsTheMinister(norm(text), heading) ? text : null
}

/** The one issuer the byline already names: a single federal minister, without a second body that must agree. */
const MINISTER_RE = /^(?:des Bundesministers|der Bundesministerin)\s/
const SECOND_BODY_RE = /\bEinvernehmen\b|\bund (?:des|der|dem) Bundes|\bmit (?:dem|der) Bundes/

/**
 * Whether the long title is the heading with only the issuing minister put
 * in after its first word (05.12.2026): „Verordnung, mit der die …" under
 * „Verordnung des Bundesministers für Land- und Forstwirtschaft, Klima- und
 * Umweltschutz, Regionen und Wasserwirtschaft, mit der die …". The byline
 * names that ministry („Vom Bundesministerium für …"), so the line would
 * repeat the heading. Compared whole, never cut at a comma: ministries'
 * names hold commas. Kept wherever the middle says more than one minister:
 * „im Einvernehmen mit", a second minister, „der Bundesregierung", „des
 * Bundeskanzlers".
 */
function onlyAddsTheMinister(long: string, heading: string): boolean {
  const first = /^\S+?(?=[\s,]|$)/.exec(heading)?.[0]
  if (!first || !long.startsWith(`${first} `)) return false
  const tail = heading.slice(first.length)
  if (!tail || !long.endsWith(tail)) return false
  const middle = long.slice(first.length + 1, long.length - tail.length).trim()
  return MINISTER_RE.test(`${middle} `) && !SECOND_BODY_RE.test(middle)
}
