import type { ReadingEntry } from '../../types'

/**
 * What a card in the overview offers for keeping its proposal
 * (04.12.2026): `keep`, the button that keeps the proposal as the card
 * shows it; `edited`, a note that the text was changed in „Durchgehen"
 * and is kept there, because the card would show one text and keep
 * another; `null`, nothing, where nothing could be kept (no proposal yet,
 * „KEIN ANLIEGEN", an empty one) or it is kept already.
 *
 * The server refuses the same two warnings (`reading.ts`, `stage`); a
 * name, an address or a number does not stop the button, as it does not
 * stop „b" in „Durchgehen": the card shows the warning beside the text.
 */
export type CardKeep = 'keep' | 'edited' | null

export function cardKeep(entry: ReadingEntry, typed: string | undefined): CardKeep {
  const p = entry.proposal
  if (p.state !== 'ready' || entry.staged?.kind === 'keep') return null
  if (p.warnings.some((w) => w.kind === 'no-concern' || w.kind === 'empty')) return null
  return typed === undefined || typed === p.text ? 'keep' : 'edited'
}
