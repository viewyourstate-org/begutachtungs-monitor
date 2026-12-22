import { describe, expect, it } from 'vitest'
import { risSetsAsideLink } from '../server/utils/ris/bgblRisKey'
import { bgblLinkSetAsideDe } from '../shared/utils/citations'

/*
 * RIS's key against Parliament's link (22.12.2026): 3654/A XXVII links
 * BGBl. I Nr. 162/2022 (AVRAG) while RIS names the Antrag on 162/2023
 * (Nachtschwerarbeitsgesetz). One rule for the comparison, the pages and
 * „Geltende Fassung".
 */
describe('risSetsAsideLink', () => {
  it('sets a link aside where RIS names the item only on other laws', () => {
    expect(risSetsAsideLink('Bundesgesetzblatt I Nr. 162/2022', { named: ['Bundesgesetzblatt I Nr. 162/2023'] })).toBe(true)
  })

  it('keeps a link RIS names too, in either spelling', () => {
    expect(risSetsAsideLink('BGBl. I Nr. 121/2021', { named: ['Bundesgesetzblatt I Nr. 120/2021', 'Bundesgesetzblatt I Nr. 121/2021'] })).toBe(false)
    expect(risSetsAsideLink('BGBl.I Nr.121/2021', { named: ['Bundesgesetzblatt I Nr. 121/2021'] })).toBe(false)
  })

  it('disproves nothing without RIS\'s issues or with a link that reads as no number', () => {
    expect(risSetsAsideLink('BGBl. I Nr. 5/2026', null)).toBe(false)
    expect(risSetsAsideLink('BGBl. I Nr. 5/2026', { named: [] })).toBe(false)
    expect(risSetsAsideLink('BGBl. I Nr. 5/2026', {})).toBe(false)
    expect(risSetsAsideLink('Kunsttext', { named: ['Bundesgesetzblatt I Nr. 9/2026'] })).toBe(false)
  })
})

describe('bgblLinkSetAsideDe', () => {
  it('names both sources in the short spelling, and which one the page follows', () => {
    expect(bgblLinkSetAsideDe('Bundesgesetzblatt I Nr. 162/2022', 'Bundesgesetzblatt I Nr. 162/2023')).toBe(
      'Das Parlament verknüpft hier BGBl. I Nr. 162/2022. Das RIS führt den Gesetzesbeschluss unter BGBl. I Nr. 162/2023; der Monitor folgt dem RIS.',
    )
  })
})
