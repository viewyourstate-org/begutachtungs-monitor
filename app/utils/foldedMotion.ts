/**
 * An Initiativantrag that is one draft, on the draft's page (22.12.2026,
 * `MotionRecord.folded`, docs/decisions/routes.md „One law's path, one
 * page"): its page leads to the draft's, so what only its page showed stands
 * here — who moved it, the laws it changes beyond the draft, its documents
 * and the Stellungnahmen on it.
 */
import type { AmendedLaw, AmendedLawsResponse } from '#shared/types'
import { gapDe } from '#shared/utils/gaps'

/** A law's identity: RIS's Gesetzesnummer where the law was resolved, its title otherwise. */
function lawKey(law: AmendedLaw): string {
  const nr = law.risUrl ? /[?&]Gesetzesnummer=(\d+)/.exec(law.risUrl)?.[1] : null
  return nr ? `nr:${nr}` : `title:${law.title.trim().toLowerCase()}`
}

/** Why the laws beyond the draft cannot be named: either list could not be read. */
export const LAWS_BEYOND_UNREAD_DE = gapDe('unreadable', 'welche Gesetze der Antrag über den Entwurf hinaus ändert.')

export type LawsBeyondDraft =
  | { kind: 'laws'; laws: AmendedLaw[] }
  | { kind: 'gap'; text: string }

/**
 * The laws in force the Antrag changes and the draft does not, or null while
 * either list is loading and where there are none. By Gesetzesnummer, so a
 * law the two texts title differently is one law. A law the Antrag creates
 * is in neither list (`createsNewLaw`), so it never counts as „außerdem":
 * 4095/A XXVII creates
 * the MTD-Gesetz as 343/ME did, and amends three laws besides.
 *
 * Where a list says it could not be read (`unread`), the gap says so rather
 * than an empty answer (CLAUDE.md, „Say what cannot be shown"). A draft
 * that creates law and amends none has nothing to subtract: every law the
 * Antrag amends is beyond it.
 */
export function lawsBeyondDraft(
  draft: AmendedLawsResponse | null | undefined,
  motion: AmendedLawsResponse | null | undefined,
): LawsBeyondDraft | null {
  if (!draft || !motion) return null
  if (motion.unread || draft.unread) return { kind: 'gap', text: LAWS_BEYOND_UNREAD_DE }
  const own = new Set(draft.laws.map(lawKey))
  const laws = motion.laws.filter((l) => !own.has(lawKey(l)))
  return laws.length ? { kind: 'laws', laws } : null
}

/** „Ändert außerdem 3 Gesetze, die der Entwurf nicht ändert:" — the lead before the laws' names. */
export function lawsBeyondLeadDe(count: number): string {
  return count === 1
    ? 'Ändert außerdem ein Gesetz, das der Entwurf nicht ändert:'
    : `Ändert außerdem ${count} Gesetze, die der Entwurf nicht ändert:`
}
