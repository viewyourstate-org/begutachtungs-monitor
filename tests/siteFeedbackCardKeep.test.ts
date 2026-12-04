/**
 * When a card in the reading app's overview offers „Behalten"
 * (`scripts/feedback/app/ui/cardKeep.ts`, 04.12.2026).
 */
import { describe, expect, it } from 'vitest'
import { cardKeep } from '../scripts/feedback/app/ui/cardKeep'
import type { Proposal, ReadingEntry, RewriteWarning, Staged } from '../scripts/feedback/types'

const TEXT = 'Die Suche findet nichts.'

function entry(proposal: Proposal, staged: Staged | null = null): ReadingEntry {
  return { name: 'e.json', n: 1, at: '2026-12-01T08:15:00Z', text: 'Original', proposal, staged } as ReadingEntry
}
const ready = (warnings: RewriteWarning[] = [], text = TEXT): Proposal => ({ state: 'ready', text, warnings })

describe('cardKeep', () => {
  it('offers the button for a ready proposal nobody has touched', () => {
    expect(cardKeep(entry(ready()), undefined)).toBe('keep')
  })

  it('offers it when the draft is the proposal unchanged', () => {
    expect(cardKeep(entry(ready()), TEXT)).toBe('keep')
  })

  it('offers nothing before the proposal is ready', () => {
    for (const p of [{ state: 'none' }, { state: 'queued' }, { state: 'working' }, { state: 'failed', why: 'x' }] as Proposal[]) {
      expect(cardKeep(entry(p), undefined)).toBeNull()
    }
  })

  it('offers nothing once the entry is kept', () => {
    expect(cardKeep(entry(ready(), { kind: 'keep', text: TEXT }), undefined)).toBeNull()
  })

  it('offers nothing for the two warnings the server refuses', () => {
    expect(cardKeep(entry(ready([{ kind: 'no-concern' }])), undefined)).toBeNull()
    expect(cardKeep(entry(ready([{ kind: 'empty' }], '')), undefined)).toBeNull()
  })

  it('still offers it beside a name, an address or a length warning, as „b" does', () => {
    const warnings: RewriteWarning[] = [
      { kind: 'name', match: 'Huber' },
      { kind: 'email', match: 'a@b.at' },
      { kind: 'longer' },
    ]
    expect(cardKeep(entry(ready(warnings)), undefined)).toBe('keep')
  })

  it('says the text was changed in „Durchgehen" when the draft differs', () => {
    expect(cardKeep(entry(ready()), 'Die Suche findet nie etwas.')).toBe('edited')
    expect(cardKeep(entry(ready()), '')).toBe('edited')
  })

  it('says so after a keep with an edited text was taken back, the draft still standing', () => {
    expect(cardKeep(entry(ready(), null), 'Eigener Text')).toBe('edited')
  })
})
