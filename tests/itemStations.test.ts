import { describe, expect, it } from 'vitest'
import type { EnactmentInfo } from '../shared/types'
import { itemStationOptions, parliamentItemOf } from '../app/utils/itemStations'

/**
 * What „Im Parlament" and „Im Bundesgesetzblatt" are drawn with for an item
 * that came by itself (`app/utils/itemStations.ts`, 22.12.2026) — on its own
 * page and on the page of a draft a motion carried whole, so both must read
 * the same.
 */
const changedInCommittee = [{ title: 'Geändert im Ausschuss', formats: [{ type: 'html' as const, url: 'https://www.parlament.gv.at/a.html' }] }]

describe('itemStationOptions', () => {
  it('starts an Initiativantrag\'s comparisons at its own text, under its own name', () => {
    const o = itemStationOptions({ itemKind: 'initiativantrag', enactment: null, textEvolution: changedInCommittee })
    expect(o).toMatchObject({ item: 'antrag', origin: 'antrag', firstText: null, parliamentTexts: ['ausschuss'], showDiff: true, comparisonGap: null })
  })

  it('starts a committee\'s motion at the `rv` station, named as what it is', () => {
    const o = itemStationOptions({ itemKind: 'ausschussantrag', enactment: null, textEvolution: [] })
    expect(o).toMatchObject({ item: 'ausschussantrag', origin: 'rv', showDiff: false })
    expect(o.firstText?.label).toBe('Ausschussantrag')
  })

  it('shows no comparison for a treaty, and says why', () => {
    const o = itemStationOptions({ itemKind: 'staatsvertrag', enactment: null, textEvolution: changedInCommittee })
    expect(o.showDiff).toBe(false)
    expect(o.comparisonGap).toBeTruthy()
  })

  it('names the gap where the record lists no versions but a committee report exists', () => {
    const e = { amendedIn: null, rvRecordUnread: false, committeeReport: { label: '1300 d.B.', url: 'https://www.parlament.gv.at/x' } } as unknown as EnactmentInfo
    expect(itemStationOptions({ itemKind: 'initiativantrag', enactment: e, textEvolution: [] }).versionsUnlisted).toBe('zu diesem Antrag')
  })
})

describe('parliamentItemOf', () => {
  it('names whose text Parliament had', () => {
    expect(parliamentItemOf('regierungsvorlage')).toBe('rv')
    expect(parliamentItemOf('staatsvertrag')).toBe('rv')
    expect(parliamentItemOf('initiativantrag')).toBe('antrag')
    expect(parliamentItemOf('ausschussantrag')).toBe('ausschussantrag')
    expect(parliamentItemOf('bundesratsantrag')).toBe('bundesratsantrag')
  })
})
