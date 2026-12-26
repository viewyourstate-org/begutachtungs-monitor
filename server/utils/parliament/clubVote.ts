/**
 * The vote on a step of Parliament's Verlauf, by Klub — one reader for every
 * record that keeps it in the shape „Dafür: A, B, dagegen: C": the steps of
 * a Petition, a Bürgerinitiative or a Volksbegehren (`anliegen.ts`), the
 * Bundesrat's decision on a law (`findBundesratDecision`, 05.12.2026), a
 * committee's vote (`committeeVote.ts`) and the Nationalrat's on a treaty or
 * a refused motion (`plenaryDecision.ts`, both 26.12.2026).
 *
 * PURE MODULE — no Nuxt auto-imports, only relative imports, so vitest and
 * the scripts can execute it directly.
 */
import type { AnliegenClubVote } from '../../../shared/types'
import { CLUB_NAMES } from '../../../shared/utils/clubs'

/**
 * A club as the vote line writes it, by the name the table gives its code:
 * the lines of GP XX and XXI write the Freiheitlichen „F" and the Liberales
 * Forum „L" (818 „F" and 203 „L" in the vote lines of the 1,513 cached
 * Anliegen records, 13.12.2026; every other name there is written out,
 * „F-BZÖ" included), and so do the third reading's lists of those periods
 * (`parseVote`, 26.12.2026). A written-out name is no key of the table and
 * stays as it stands; only the table's own keys count, never an inherited
 * one such as „constructor".
 */
export function clubName(token: string): string {
  return Object.hasOwn(CLUB_NAMES, token) ? CLUB_NAMES[token]! : token
}

/** A club code as the vote lines spell them: letters, a hyphen, a space — never a digit. */
const CLUB_TOKEN = /^[A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß -]{0,29}$/
const CLUB_VOTE = /\bDafür:\s*(.+?),\s*dagegen:\s*(.*)$/

/**
 * The vote on a step. Only the shape „Dafür: A, B, dagegen: C" is read into
 * clubs. Anything else that records a split — „mehrstimmig ( dafür S, V; …
 * )" of GP XXV, or the first shape with a remark after it („(dafür teilweise
 * …)", „( nicht anwesend … )": 21 stages of the Petitionen and
 * Bürgerinitiativen of GP XXV–XXVIII, 12 of the Volksbegehren) — says no more
 * than that a majority carried it: a club named „dagegen" that partly voted
 * for would be our misreading. „Einstimmig" alone is neither.
 */
export function readClubVote(text: string): { vote: AnliegenClubVote | null; majorityOnly: boolean } {
  const m = CLUB_VOTE.exec(text)
  if (m?.[1] !== undefined && m[2] !== undefined) {
    const forRaw = m[1]
    const againstRaw = m[2].trim()
    const remark = /[(;)]/.test(forRaw) || /[(;)]/.test(againstRaw)
    const forClubs = forRaw.split(',').map((c) => c.trim())
    const againstClubs = againstRaw === '-' ? [] : againstRaw.split(',').map((c) => c.trim())
    if (!remark && [...forClubs, ...againstClubs].every((c) => CLUB_TOKEN.test(c))) {
      return { vote: { for: forClubs.map(clubName), against: againstClubs.map(clubName) }, majorityOnly: false }
    }
    return { vote: null, majorityOnly: true }
  }
  return { vote: null, majorityOnly: /\bmehrstimmig\b/i.test(text) }
}
