import { describe, expect, it } from 'vitest'
import type { BegutSearchEntry, FederalLaw } from '../shared/types'
import { ALL_ARTS, viewAdmitsSearchHit, fullTextAdmitsView, viewOfOldAddress } from '../app/utils/draftFilters'
import { hitOpen, hitPassesFilters, hitStations, viewOfHit } from '../app/utils/fullTextHits'
import { draftSummary, risConsultation } from './helpers/builders'

/**
 * The full text's hits as the list knows their rows (10.12.2026): a hit is
 * cut by status, station and Art as its row is, by the list's own rules,
 * and a Vorlage hit lands on the row the list shows for it.
 */

const law = (consultation: FederalLaw['consultation']): FederalLaw => ({
  bgblNumber: 'BGBl. I Nr. 22/2026', bgblDate: '2026-04-15', title: 'Beamten-Dienstrechtsgesetz, Gehaltsgesetz u.a., Änderung',
  decidedAt: '2026-03-25', committee: null, consultation,
  item: { kind: 'rv', gp: 'XXVIII', inr: 405, citation: '405 d.B.', parliamentUrl: '' },
} as FederalLaw)
const vorlageWith = (open: boolean | null): BegutSearchEntry => ({ kind: 'vorlage', vorlage: { gp: 'XXVIII', inr: 700, citation: '700 d.B.', title: 'ASVG, Änderung', date: '2026-11-20', itemKind: 'regierungsvorlage', station: 'rv', open } })
const vorlage = vorlageWith(true)
const none = { status: 'all', stations: [], ministry: '' } as const

describe('the full text\'s hits', () => {
  it('lands a law on its law row and a Vorlage on an open Vorlage\'s key', () => {
    const lawView = viewOfHit({ kind: 'law', law: law('unknown') })
    expect(lawView).toMatchObject({ key: 'law-BGBl. I Nr. 22/2026', to: '/entwuerfe/XXVIII/vorlage/405', note: 'Begutachtung nicht feststellbar' })
    expect(viewOfHit(vorlageWith(false))).toMatchObject({ key: 'rv-700 d.B.', to: '/entwuerfe/XXVIII/vorlage/700', kindLabel: 'Regierungsvorlage', state: { label: 'Im Nationalrat eingelangt', detail: '20.11.2026' } })
    // Open by its own record: the state the open Vorlage's row says.
    expect(viewOfHit(vorlage).state).toMatchObject({ label: 'Stellungnahme möglich', detail: 'zur Vorlage seit 20.11.2026' })
  })

  it('stands where its row stands, by the list\'s rule for its kind', () => {
    expect(hitStations({ kind: 'law', law: law('none') }, true)).toEqual(['bgbl'])
    expect(hitStations(vorlage, true)).toEqual(['rv'])
    expect(hitStations({ kind: 'draft', draft: draftSummary({ active: true }) }, true)).toEqual(['begutachtung'])
    // A running Frist keeps a draft under „Begutachtung" after its Vorlage came, as `atStation` keeps its row (170/ME).
    const fristRuns = draftSummary({ active: true, chain: { station: 'rv' } as never })
    expect(hitStations({ kind: 'draft', draft: fristRuns }, true)).toEqual(['rv', 'begutachtung'])
    expect(hitPassesFilters({ kind: 'draft', draft: fristRuns }, { ...none, stations: ['begutachtung'] }, true)).toBe(true)
    // Without the station map the list does not filter its drafts by station.
    expect(hitStations({ kind: 'draft', draft: draftSummary() }, false)).toBeNull()
    // A promulgated RIS record stands under „Begutachtung" and „Bundesgesetzblatt" (`risList.ts`).
    const kundgemacht = risConsultation({ active: false, outcome: { state: 'kundgemacht', nummer: 'BGBl. II Nr. 5/2026', datum: '2026-01-05', url: null, days: 3 } })
    expect(hitStations({ kind: 'ris', consultation: kundgemacht }, true)).toEqual(['begutachtung', 'bgbl'])
    expect(hitPassesFilters({ kind: 'ris', consultation: kundgemacht }, { ...none, stations: ['begutachtung'] }, true)).toBe(true)
    expect(hitOpen({ kind: 'ris', consultation: kundgemacht })).toBe(false)
  })

  it('is open where its row is: a draft whose Vorlage takes Stellungnahmen, a Vorlage by its own record', () => {
    const filingOpen = draftSummary({ active: false, chain: { station: 'rv', filingOpen: true } as never })
    expect(hitPassesFilters({ kind: 'draft', draft: filingOpen }, { ...none, status: 'open' }, true)).toBe(true)
    expect(hitPassesFilters(vorlage, { ...none, status: 'open' }, true)).toBe(true)
    // Its record did not answer: neither open nor closed, as the list keeps it out of both.
    const unread = vorlageWith(null)
    expect(hitPassesFilters(unread, { ...none, status: 'open' }, true)).toBe(false)
    expect(hitPassesFilters(unread, { ...none, status: 'closed' }, true)).toBe(false)
  })

  it('names a jointly sent draft under either ministry, as the list does', () => {
    const joint = draftSummary({ ministryCode: 'BMJ', coMinistries: [{ code: 'BMI', name: 'Inneres' }] as never })
    expect(hitPassesFilters({ kind: 'draft', draft: joint }, { ...none, ministry: 'bmi' }, true)).toBe(true)
    expect(hitPassesFilters({ kind: 'law', law: law('none') }, { ...none, ministry: 'BMJ' }, true)).toBe(false)
  })

  it('is admitted by „Art" as its row is: the other laws and the Vorlagen under „Alle Arten" only', () => {
    expect(viewAdmitsSearchHit(ALL_ARTS, { kind: 'law', law: law('unknown') })).toBe(true)
    expect(viewAdmitsSearchHit(viewOfOldAddress(undefined, 'ohne'), { kind: 'law', law: law('unknown') })).toBe(false)
    expect(viewAdmitsSearchHit(viewOfOldAddress('vorlage', 'ohne'), { kind: 'law', law: law('none') })).toBe(true)
    expect(viewAdmitsSearchHit(ALL_ARTS, vorlage)).toBe(true)
    expect(viewAdmitsSearchHit(viewOfOldAddress('gesetz', undefined), vorlage)).toBe(false)
    expect(viewAdmitsSearchHit(viewOfOldAddress('gesetz', undefined), { kind: 'draft', draft: draftSummary() })).toBe(true)
    expect(fullTextAdmitsView(viewOfOldAddress('landesgesetz', 'ohne'))).toBe(false)
    expect(fullTextAdmitsView(viewOfOldAddress('antrag', 'ohne'))).toBe(false)
    expect(fullTextAdmitsView(viewOfOldAddress('staatsvertraege', undefined))).toBe(true)
  })
})
