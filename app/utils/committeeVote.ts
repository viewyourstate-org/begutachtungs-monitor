/**
 * How the committee voted, as the row „Abstimmung" of „Im Ausschuss" says it
 * (26.12.2026): on a draft, a Vorlage and a motion alike
 * (`ParliamentStationSection`); and how the Nationalrat voted on a treaty or
 * a motion its committee refused, the row under „Im Nationalrat" where there
 * is no third reading. One module of copy, so a second language replaces it;
 * the readings are `server/utils/parliament/committeeVote.ts` and
 * `plenaryDecision.ts`.
 *
 * The phrase is the third reading's (`voteLineDe`; docs/decisions/framing.md,
 * „Club votes"). The two votes stand in their own rows and are never
 * compared in words: they often differ, and why a Klub voted otherwise in
 * plenary is not in the data.
 *
 * „DAFÜR" NAMES WHAT IT IS FOR wherever a report refuses its item. The record
 * counts the votes for refusing, the row the ones on the motion, and beside
 * „Abgelehnt" a bare „dafür" reads as either.
 *
 * Pure module.
 */
import type { CommitteeVote, PlenaryDecision, RecordedVote } from '#shared/types'
import { klubsDe } from '#shared/utils/clubs'
import type { GapKind } from '#shared/utils/gaps'
import { voteLineDe } from './spine'

/** A row's sentence, or the gap it holds. */
export type VoteRow = { text: string } | { gap: { kind: GapKind; text: string } }

export const COMMITTEE_VOTE_DE = {
  /** The committee recommended refusing the item; the vote is the one on the item. */
  refused: 'Abgelehnt.',
  pro: (klubs: string) => `Für den Antrag: ${klubs}.`,
  contra: (klubs: string) => `Gegen den Antrag: ${klubs}.`,
  allKlubs: 'alle Klubs',
  /** The committee voted on the item in parts: each result once, and what the record leaves open. Never „teils ÖVP dafür", which reads as a part of the ÖVP. */
  split: (results: string) => `Über Teile getrennt abgestimmt, mit diesen Ergebnissen: ${results}. Welches Ergebnis zu welchem Teil gehört, nennt das Parlament nicht.`,
  /** What is missing, and why (docs/decisions/ui.md, „Gaps that stand together …"). */
  gapObject: 'wie der Ausschuss abgestimmt hat.',
  gapWhy: {
    form: 'Im Bericht des Ausschusses steht es nicht in einer Form, die der Monitor liest.',
    contradiction: 'Das Parlament nennt auf der Seite des Berichts ein anderes Ergebnis als im Text des Berichts.',
    unavailable: 'Der Monitor liest das aus dem Bericht des Ausschusses.',
  },
} as const

export const PLENARY_DECISION_DE = {
  /** What the Nationalrat did, before its vote; a treaty's row says it in its title. */
  act: {
    genehmigung: null,
    'ablehnender-bericht': 'Den ablehnenden Bericht des Ausschusses zur Kenntnis genommen',
    bericht: 'Den Bericht des Ausschusses zur Kenntnis genommen',
  },
  gap: 'wie der Nationalrat abgestimmt hat. Im Verlauf des Parlaments steht es nicht in einer Form, die der Monitor liest.',
} as const satisfies { act: Record<PlenaryDecision['kind'], string | null>; gap: string }

/** The lead word of each reason: a check refused the reading, or Parliament did not answer. */
const GAP_KIND: Readonly<Record<Extract<CommitteeVote, { votes: null }>['unread'], GapKind>> = {
  form: 'unreadable',
  contradiction: 'unreadable',
  unavailable: 'unavailable',
}

/** A vote on a refused motion, each side with what it voted for: „Für den Antrag: SPÖ und FPÖ. Gegen den Antrag: ÖVP, GRÜNE und NEOS." */
function onMotionDe(vote: RecordedVote): string | null {
  if ('einstimmig' in vote) return null
  const { infavor, against } = vote
  const side = (klubs: string[], others: string[]) => (others.length ? klubsDe(klubs) : COMMITTEE_VOTE_DE.allKlubs)
  return [
    ...(infavor.length ? [COMMITTEE_VOTE_DE.pro(side(infavor, against))] : []),
    ...(against.length ? [COMMITTEE_VOTE_DE.contra(side(against, infavor))] : []),
  ].join(' ')
}

/** The row's sentence, or its gap; null where there is no vote to tell of. */
export function committeeVoteRow(vote: CommitteeVote | null | undefined): VoteRow | null {
  if (!vote) return null
  if (!vote.votes) return { gap: { kind: GAP_KIND[vote.unread], text: `${COMMITTEE_VOTE_DE.gapObject} ${COMMITTEE_VOTE_DE.gapWhy[vote.unread]}` } }
  if (vote.refused) return { text: [COMMITTEE_VOTE_DE.refused, ...vote.votes.map(onMotionDe)].join(' ') }
  const results = vote.votes.map((v) => voteLineDe(v)).join('; ')
  return { text: vote.votes.length > 1 ? COMMITTEE_VOTE_DE.split(results) : `${results}.` }
}

/** The Nationalrat's row where it held no third reading; null where the record states no such decision. */
export function plenaryDecisionRow(decision: PlenaryDecision | null | undefined): VoteRow | null {
  if (!decision) return null
  const vote = voteLineDe(decision.vote)
  if (!vote) return { gap: { kind: 'unreadable', text: PLENARY_DECISION_DE.gap } }
  const act = PLENARY_DECISION_DE.act[decision.kind]
  return { text: act ? `${act}: ${vote}.` : `${vote}.` }
}
