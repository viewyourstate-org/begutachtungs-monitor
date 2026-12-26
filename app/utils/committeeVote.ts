/**
 * How the committee voted, as the row „Abstimmung" of „Im Ausschuss" says it
 * (26.12.2026): on a draft, a Vorlage and a motion alike
 * (`ParliamentStationSection`). One module of copy, so a second language
 * replaces it; the reading is `server/utils/parliament/committeeVote.ts`.
 *
 * The phrase is the third reading's (`voteLineDe`; docs/decisions/framing.md,
 * „Club votes"). The two votes stand in their own rows and are never
 * compared in words: they often differ, and why a Klub voted otherwise in
 * plenary is not in the data.
 *
 * Pure module.
 */
import type { CommitteeVote } from '#shared/types'
import type { GapKind } from '#shared/utils/gaps'
import { voteLineDe } from './spine'

export const COMMITTEE_VOTE_DE = {
  /** The committee recommended refusing the item; the vote is still the one on the item. */
  refused: 'Abgelehnt: ',
  /** The committee voted on the item in parts. */
  split: 'Getrennt abgestimmt: ',
  /** Each result of a vote in parts. */
  part: (vote: string) => `teils ${vote}`,
  gap: {
    form: 'Wie der Ausschuss abgestimmt hat, las der Monitor aus dem Bericht nicht heraus.',
    contradiction: 'Der Bericht nennt zwei verschiedene Ergebnisse, eines im Verlauf und eines im Text.',
    unavailable: 'Wie der Ausschuss abgestimmt hat, liest der Monitor aus dem Bericht des Ausschusses.',
  },
} as const

/** The lead word of each reason: a check refused the reading, or Parliament did not answer. */
const GAP_KIND: Readonly<Record<Extract<CommitteeVote, { votes: null }>['unread'], GapKind>> = {
  form: 'unreadable',
  contradiction: 'unreadable',
  unavailable: 'unavailable',
}

/** The row's sentence, or its gap; null where there is no vote to tell of. */
export function committeeVoteRow(vote: CommitteeVote | null | undefined): { text: string } | { gap: { kind: GapKind; text: string } } | null {
  if (!vote) return null
  if (!vote.votes) return { gap: { kind: GAP_KIND[vote.unread], text: COMMITTEE_VOTE_DE.gap[vote.unread] } }
  const lines = vote.votes.map((v) => voteLineDe(v)).filter((line) => line !== null)
  if (!lines.length) return null
  const said = lines.length > 1 ? `${COMMITTEE_VOTE_DE.split}${lines.map(COMMITTEE_VOTE_DE.part).join('; ')}` : lines[0]!
  return { text: `${vote.refused ? COMMITTEE_VOTE_DE.refused : ''}${said}.` }
}
