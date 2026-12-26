/**
 * How the Nationalrat voted on an item whose record keeps no third reading
 * (26.12.2026): a treaty, which it approves in one vote, and a motion whose
 * committee recommends refusing it, where it votes on taking note of that
 * report. Both leave the record's `vote` field empty (`parseVote`), and both
 * are a stage of „Plenarberatungen NR":
 *
 *   37. Sitzung des Nationalrates: Genehmigung
 *     Dafür: ÖVP, SPÖ, NEOS, GRÜNE, dagegen: FPÖ              (119 d.B. XXVIII)
 *   89. Sitzung …: Abstimmung: Antrag, den ablehnenden Ausschussbericht zur
 *     Kenntnis zu nehmen: angenommen Dafür: …, dagegen: …     (1179/A XXVII)
 *
 * Without it the page showed the committee's vote and not the one that
 * decided. The vote is given as the record words it, on the report: a Klub
 * against taking note of a refusal is not thereby recorded for the motion.
 *
 * A bill refused in the second reading keeps no `vote` either (some ten of
 * the cache) and is not read here: most of those stages explain a missed
 * two-thirds majority or name a namentliche Abstimmung, in free words.
 *
 * PURE MODULE — only relative imports.
 */
import type { PlenaryDecision } from '../../../shared/types'
import { readClubVote } from './clubVote'
import { NR_PLENARY_PHASE, type RawPhase } from './detailJson'
import { stripHtmlToText } from './htmlText'

const SITTING = String.raw`^\d+\. Sitzung des Nationalrates\s*:\s*`
const FORMS: readonly (readonly [RegExp, PlenaryDecision['kind']])[] = [
  [new RegExp(`${SITTING}Genehmigung(?=\\s|$)`), 'genehmigung'],
  [new RegExp(`${SITTING}(?:Abstimmung:\\s*)?Antrag, den ablehnenden Ausschussbericht zur Kenntnis zu nehmen\\s*[:,]\\s*angenommen\\b`), 'ablehnender-bericht'],
  [new RegExp(`${SITTING}(?:Abstimmung:\\s*)?Antrag, den Ausschussbericht zur Kenntnis zu nehmen\\s*[:,]\\s*angenommen\\b`), 'bericht'],
]

/**
 * That decision, the last where the item came to plenary more than once;
 * null where the Verlauf states none. `vote` is null where the stage's Klubs
 * are not read: a remark beside the list („GRÜNE (G tw.)") leaves the whole
 * vote unread (`readClubVote`), and the page says so.
 */
export function findPlenaryDecision(phases: readonly RawPhase[] | null | undefined): PlenaryDecision | null {
  let decision: PlenaryDecision | null = null
  for (const phase of phases ?? []) {
    if (!NR_PLENARY_PHASE.test((phase?.name ?? '').trim())) continue
    for (const stage of phase.stages ?? []) {
      const text = stripHtmlToText(stage?.text ?? '').replace(/\s+/g, ' ').trim()
      const form = FORMS.find(([wording]) => wording.test(text))
      if (!form) continue
      const { vote } = readClubVote(text)
      decision = { kind: form[1], vote: vote ? { infavor: vote.for, against: vote.against } : null }
    }
  }
  return decision
}
