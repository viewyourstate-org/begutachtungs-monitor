import { describe, expect, it } from 'vitest'
import type { BegutSearchEntry, FederalLaw } from '../shared/types'
import { choiceAdmitsSearchHit, fullTextAdmitsChoice } from '../app/utils/draftFilters'
import { hitOpen, hitStation, viewOfHit } from '../app/utils/fullTextHits'
import { draftSummary, risConsultation } from './helpers/builders'

/**
 * The full text's hits as the list knows their rows (10.12.2026): a hit is
 * cut by status, station and Art as its row is, and a Vorlage hit lands on
 * the row the list shows for it.
 */

const law = (consultation: FederalLaw['consultation']): FederalLaw => ({
  bgblNumber: 'BGBl. I Nr. 22/2026', bgblDate: '2026-04-15', title: 'Beamten-Dienstrechtsgesetz, Gehaltsgesetz u.a., Änderung',
  decidedAt: '2026-03-25', committee: null, consultation,
  item: { kind: 'rv', gp: 'XXVIII', inr: 405, citation: '405 d.B.', parliamentUrl: '' },
} as FederalLaw)
const vorlage: BegutSearchEntry = { kind: 'vorlage', vorlage: { gp: 'XXVIII', inr: 700, citation: '700 d.B.', title: 'ASVG, Änderung', date: '2026-11-20', itemKind: 'regierungsvorlage' } }

describe('the full text\'s hits', () => {
  it('lands a law on its law row and a Vorlage on an open Vorlage\'s key', () => {
    const lawView = viewOfHit({ kind: 'law', law: law('unknown') })
    expect(lawView).toMatchObject({ key: 'law-BGBl. I Nr. 22/2026', to: '/entwuerfe/XXVIII/vorlage/405', note: 'Begutachtung nicht feststellbar' })
    expect(viewOfHit(vorlage)).toMatchObject({ key: 'rv-700 d.B.', to: '/entwuerfe/XXVIII/vorlage/700', kindLabel: 'Regierungsvorlage', state: { label: 'Im Nationalrat eingelangt', detail: '20.11.2026' } })
  })

  it('stands where its row stands, and tells open from closed only where the row does', () => {
    expect(hitStation({ kind: 'law', law: law('none') })).toBe('bgbl')
    expect(hitStation(vorlage)).toBe('parlament')
    expect(hitStation({ kind: 'draft', draft: draftSummary({ active: true }) })).toBe('begutachtung')
    const kundgemacht = risConsultation({ active: false, outcome: { state: 'kundgemacht', nummer: 'BGBl. II Nr. 5/2026', datum: '2026-01-05', url: null, days: 3 } })
    expect(hitStation({ kind: 'ris', consultation: kundgemacht })).toBe('bgbl')
    expect(hitOpen({ kind: 'ris', consultation: kundgemacht })).toBe(false)
    expect(hitOpen(vorlage)).toBeNull()
  })

  it('is admitted by „Art" as its row is: the other laws and the Vorlagen under „Alle Arten" only', () => {
    expect(choiceAdmitsSearchHit('', { kind: 'law', law: law('unknown') })).toBe(true)
    expect(choiceAdmitsSearchHit('ohne', { kind: 'law', law: law('unknown') })).toBe(false)
    expect(choiceAdmitsSearchHit('ohne-vorlage', { kind: 'law', law: law('none') })).toBe(true)
    expect(choiceAdmitsSearchHit('', vorlage)).toBe(true)
    expect(choiceAdmitsSearchHit('gesetz', vorlage)).toBe(false)
    expect(choiceAdmitsSearchHit('gesetz', { kind: 'draft', draft: draftSummary() })).toBe(true)
    expect(fullTextAdmitsChoice('ohne-landesgesetz')).toBe(false)
    expect(fullTextAdmitsChoice('ohne-antrag')).toBe(false)
    expect(fullTextAdmitsChoice('staatsvertraege')).toBe(true)
  })
})
