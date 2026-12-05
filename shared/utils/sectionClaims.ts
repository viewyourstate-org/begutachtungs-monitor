/**
 * What a section's credit line calls the monitor's own, as one closed set
 * (02.12.2026): „Markierung", „Zählung", „Einordnung der Einbringer:innen".
 * The credit line prints these words (`SectionCredits`), and „Fehler melden"
 * sends them along as the entry's claim („Betrifft").
 *
 * WHY A CLOSED SET. The claim of an entry of „Feedback zum Monitor" is
 * published beside its rewrite, unchanged. The endpoint cannot know which
 * section a reader was on, so it takes any text of up to 120 characters,
 * and a request written by hand could put a name, an address or an
 * accusation there: it would have passed the one gate the feature has, the
 * rewrite, without being rewritten. So the reading app publishes a claim
 * only when `isSectionClaim` knows it (`scripts/feedback/entriesFile.ts`).
 *
 * HOW THE SET STAYS WHOLE. `SectionCredits` takes its `own` as `OwnClaim`
 * and builds the claim with `sectionClaimOf`, so a section cannot name a
 * word this file does not list: the typecheck refuses it. A new word is
 * added here first.
 *
 * Pure module: the reading app imports it as it is.
 */
import { GP_RE, gpNameDe } from './gp'

/** The words a section names as ours beside the marking, in the credit line's spelling. */
export const OWN_CLAIM_WORDS = [
  'Abgleich der Titel',
  // A Land's Frist the monitor reckoned from its cover letter (`deadlineFrom`).
  'Berechnung',
  'Einordnung der Einbringer:innen',
  'Lesung',
  'Median',
  'Messung',
  'Suche',
  'Zählung',
  'Zuordnung',
  'Zusammenfassung',
] as const

/** A section's own claim: one of the words, or the comparison figures of a period. */
export type OwnClaim = typeof OWN_CLAIM_WORDS[number] | `Vergleichswerte (${string})`

/** „Vergleichswerte (XXVII. GP)": the one claim that names a period. */
export function comparisonValuesClaimDe(gp: string): OwnClaim {
  return `Vergleichswerte (${gpNameDe(gp)})`
}

/** The claims about the marking and the pairing of rows; the component decides which applies. */
const MARKING_CLAIMS = ['Zeilenzuordnung und Markierung', 'Zeilenzuordnung', 'Markierung'] as const

/**
 * What a credit line calls ours, in the line's own words: the section's own
 * claim first, then the marking. Empty where the line names nothing of
 * ours, and then it carries no „Fehler melden".
 */
export function sectionClaimOf(line: { own?: OwnClaim; paired?: boolean; marked?: boolean }): string {
  const claims: string[] = []
  if (line.own) claims.push(line.own)
  if (line.paired && line.marked) claims.push('Zeilenzuordnung und Markierung')
  else if (line.paired) claims.push('Zeilenzuordnung')
  else if (line.marked) claims.push('Markierung')
  return claims.join(', ')
}

/** `\s` for the gap: the credit line writes a no-break space, and the endpoint makes every whitespace a space. */
const COMPARISON_VALUES_RE = /^Vergleichswerte \(([IVXL]+)\.\sGP\)$/

function isOwnClaim(text: string): boolean {
  if ((OWN_CLAIM_WORDS as readonly string[]).includes(text)) return true
  const period = COMPARISON_VALUES_RE.exec(text)
  return period !== null && GP_RE.test(period[1]!)
}

/**
 * Whether `claim` is one a credit line of this site can send: what
 * `sectionClaimOf` returns for some section, and nothing else.
 */
export function isSectionClaim(claim: string): boolean {
  const parts = claim.split(', ')
  const marking = (MARKING_CLAIMS as readonly string[]).includes(parts.at(-1)!) ? parts.pop() : undefined
  if (parts.length === 0) return marking !== undefined
  return parts.length === 1 && isOwnClaim(parts[0]!)
}
