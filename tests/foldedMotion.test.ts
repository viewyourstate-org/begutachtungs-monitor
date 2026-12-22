/**
 * An Antrag that is one draft, on the draft's page (22.12.2026): the laws it
 * changes beyond the draft (`lawsBeyondDraft`).
 */
import { describe, expect, it } from 'vitest'
import type { AmendedLaw, AmendedLawsResponse } from '../shared/types'
import { LAWS_BEYOND_UNREAD_DE, lawsBeyondDraft, lawsBeyondLeadDe } from '../app/utils/foldedMotion'

const law = (title: string, nr: string | null): AmendedLaw => ({
  title,
  bgbl: null,
  risUrl: nr ? `https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=${nr}&FassungVom=2024-06-12` : null,
  risBgbl: null,
})
const answer = (laws: AmendedLaw[], over: Partial<AmendedLawsResponse> = {}): AmendedLawsResponse => ({ gp: 'XXVII', inr: 1, asOf: null, createsNewLaw: false, laws, unread: null, ...over })

describe('lawsBeyondDraft', () => {
  it('names the laws the Antrag amends and the draft does not, by Gesetzesnummer', () => {
    // 343/ME XXVII creates the MTD-Gesetz; 4095/A amends three laws besides.
    const draft = answer([], { createsNewLaw: true })
    const motion = answer([law('Rezeptpflichtgesetz', '10010351'), law('Apothekengesetz', '10010169'), law('Medizinische Assistenzberufe-Gesetz', '20007997')])
    expect(lawsBeyondDraft(draft, motion)).toEqual({ kind: 'laws', laws: motion.laws })
    // A law titled differently is the same law by its number.
    expect(lawsBeyondDraft(answer([law('ABC-Gesetz', '1')]), answer([law('ABC-Gesetz 2021', '1')]))).toBeNull()
    // Without a number, by title.
    expect(lawsBeyondDraft(answer([law('UGB', null)]), answer([law('UGB', null), law('Bankwesengesetz', '2')]))).toEqual({ kind: 'laws', laws: [law('Bankwesengesetz', '2')] })
  })
  it('says nothing while a list loads, and says why where one could not be read', () => {
    expect(lawsBeyondDraft(null, answer([]))).toBeNull()
    expect(lawsBeyondDraft(answer([]), undefined)).toBeNull()
    expect(lawsBeyondDraft(answer([], { unread: 'no-text' }), answer([law('A', '1')]))).toEqual({ kind: 'gap', text: LAWS_BEYOND_UNREAD_DE })
    expect(LAWS_BEYOND_UNREAD_DE).toBe('Nicht lesbar: welche Gesetze der Antrag über den Entwurf hinaus ändert.')
  })
  it('leads with the count', () => {
    expect(lawsBeyondLeadDe(1)).toBe('Ändert außerdem ein Gesetz, das der Entwurf nicht ändert:')
    expect(lawsBeyondLeadDe(3)).toBe('Ändert außerdem 3 Gesetze, die der Entwurf nicht ändert:')
  })
})
