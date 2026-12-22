/**
 * An Initiativantrag that is one draft, on the draft's page (22.12.2026,
 * `MotionRecord.sole`, docs/decisions/routes.md „One law's path, one
 * page"): its page leads to the draft's, so what only its page showed stands
 * here — who moved it, the laws it changes beyond the draft, its documents
 * and the Stellungnahmen on it.
 */
import type { AmendedLaw, AmendedLawsResponse } from '#shared/types'
import { gapDe } from '#shared/utils/gaps'

/** RIS's Gesetzesnummer of a law in force, read off its link; null where RIS did not resolve the law. */
function gesetzesnummerOf(law: AmendedLaw): string | null {
  return law.risUrl ? /[?&]Gesetzesnummer=(\d+)/.exec(law.risUrl)?.[1] ?? null : null
}

/** Why the laws beyond the draft cannot be named: a list could not be read, or a law in it not resolved. */
export const LAWS_BEYOND_UNREAD_DE = gapDe('unreadable', 'welche Gesetze der Antrag über den Entwurf hinaus ändert.')
/** Why they cannot be named just now: a request for either list failed. */
export const LAWS_BEYOND_UNAVAILABLE_DE = gapDe('unavailable', 'welche Gesetze der Antrag über den Entwurf hinaus ändert.')
/** The Antrag's Stellungnahmen could not be asked just now. */
export const STATEMENTS_UNAVAILABLE_DE = gapDe('unavailable', 'die Stellungnahmen zum Antrag.')

export type LawsBeyondDraft =
  | { kind: 'laws'; laws: AmendedLaw[] }
  | { kind: 'gap'; text: string }

/**
 * The laws in force the Antrag changes and the draft does not, or null while
 * either list is loading and where there are none. A law the Antrag creates
 * is in neither list (`createsNewLaw`), so it never counts as „außerdem":
 * 4095/A XXVII creates the MTD-Gesetz as 343/ME did, and amends three laws
 * besides.
 *
 * „das der Entwurf nicht ändert" is a claim of absence, so it is made only
 * by RIS's Gesetzesnummer, and only where every law of both lists has one.
 * Where RIS resolved a law on one side and not on the other, its two keys
 * differ though it is one law: by title, 984/A XXVI would list the
 * Normverbrauchsabgabegesetz that 147/ME changes under its Artikel title,
 * and 1065/A XXVII the IQS-Gesetz of 69/ME. Then, as where a list could not
 * be read (`unread`) or a request failed (`failed`), the gap says why
 * rather than an empty answer or a guess (CLAUDE.md, „Say what cannot be
 * shown"). A list the reader read only in part still passes as whole: the
 * frame of either page says the same of it.
 */
export function lawsBeyondDraft(
  draft: AmendedLawsResponse | null | undefined,
  motion: AmendedLawsResponse | null | undefined,
  failed = false,
): LawsBeyondDraft | null {
  if (failed) return { kind: 'gap', text: LAWS_BEYOND_UNAVAILABLE_DE }
  if (!draft || !motion) return null
  const unresolved = [...draft.laws, ...motion.laws].some((l) => gesetzesnummerOf(l) === null)
  if (motion.unread || draft.unread || unresolved) return { kind: 'gap', text: LAWS_BEYOND_UNREAD_DE }
  const own = new Set(draft.laws.map(gesetzesnummerOf))
  const laws = motion.laws.filter((l) => !own.has(gesetzesnummerOf(l)))
  return laws.length ? { kind: 'laws', laws } : null
}

/** „Ändert außerdem 3 Gesetze, die der Entwurf nicht ändert:" — the lead before the laws' names. */
export function lawsBeyondLeadDe(count: number): string {
  return count === 1
    ? 'Ändert außerdem ein Gesetz, das der Entwurf nicht ändert:'
    : `Ändert außerdem ${count} Gesetze, die der Entwurf nicht ändert:`
}
