import { describe, expect, it } from 'vitest'
import type { VorblattResponse } from '../shared/types'
import { VORBLATT_DE, vorblattRowView, vorblattSourceLinks } from '../app/utils/vorblattView'
import { splitGap } from '../shared/utils/gaps'

const NEGATIVE = 'In den Wirkungsdimensionen gemäß § 17 Abs. 1 BHG 2013 treten keine wesentlichen Auswirkungen auf.'
const answer = (over: Partial<VorblattResponse>): VorblattResponse => ({ reading: null, gap: null, sources: [{ label: 'Vorblatt', url: 'https://ris/v.pdf' }], ziele: null, ...over })

describe('vorblattRowView', () => {
  it('names the dimensions as the WFA prints them, in the ministry\'s voice', () => {
    expect(vorblattRowView(answer({ reading: { kind: 'named', dimensions: ['Finanzielle Auswirkungen', 'Kinder und Jugend'] } })))
      .toEqual({ text: 'Das Ministerium nennt im Vorblatt: Finanzielle Auswirkungen, Kinder und Jugend.', gap: null })
  })

  it('quotes the negative sentence whole, „wesentlich" included', () => {
    const row = vorblattRowView(answer({ reading: { kind: 'none', sentence: NEGATIVE } }))
    expect(row).toEqual({ text: 'Das Ministerium schreibt im Vorblatt: „In den Wirkungsdimensionen gemäß § 17 Abs. 1 BHG 2013 treten keine wesentlichen Auswirkungen auf.“', gap: null })
    expect(row!.text).toContain('keine wesentlichen Auswirkungen')
  })

  it('says each gap with its lead word', () => {
    expect(vorblattRowView(answer({ gap: 'no-vorblatt', sources: [] }))).toEqual({ text: null, gap: 'Nicht lesbar: Im RIS-Eintrag dieses Entwurfs findet der Monitor kein Vorblatt.' })
    expect(vorblattRowView(answer({ gap: 'no-text' }))).toEqual({ text: null, gap: 'Nicht lesbar: Das Vorblatt dieses Entwurfs hat keinen lesbaren Text.' })
    expect(vorblattRowView(answer({ gap: 'unknown-form' }))).toEqual({ text: null, gap: 'Nicht lesbar: Im Vorblatt dieses Entwurfs findet der Monitor keine Angabe zu wesentlichen Auswirkungen in der Form, die er liest.' })
    expect(vorblattRowView(answer({ gap: 'no-ris-record', sources: [] }))).toEqual({ text: null, gap: 'Nicht lesbar: Der Entwurf ließ sich keinem Eintrag im RIS zuordnen; nur von dort liest der Monitor das Vorblatt.' })
    expect(vorblattRowView('failed')).toEqual({ text: null, gap: 'Gerade nicht abrufbar: das Vorblatt dieses Entwurfs.' })
  })

  it('shows what was read, then the Vorblatt it could not read', () => {
    expect(vorblattRowView(answer({ reading: { kind: 'named', dimensions: ['Umwelt'] }, gap: 'partly-unread' })))
      .toEqual({ text: 'Das Ministerium nennt im Vorblatt: Umwelt.', gap: 'Nicht lesbar: ein weiteres Vorblatt dieses Entwurfs.' })
    expect(vorblattRowView(answer({ reading: { kind: 'none', sentence: NEGATIVE }, gap: 'part-unread' }))!.gap)
      .toBe('Nicht lesbar: ein weiterer Teil des Vorblatts dieses Entwurfs.')
  })

  it('has no row while the answer is on its way', () => {
    expect(vorblattRowView(null)).toBeNull()
    expect(vorblattRowView(undefined)).toBeNull()
  })

  it('opens every gap sentence with one of the four lead words', () => {
    for (const g of [...Object.values(VORBLATT_DE.gaps), VORBLATT_DE.failed]) expect(splitGap(g)).not.toBeNull()
  })

  it('never states an effect in the monitor\'s own voice', () => {
    const all = [VORBLATT_DE.named, VORBLATT_DE.none, ...Object.values(VORBLATT_DE.gaps), VORBLATT_DE.failed].join(' ')
    expect(all).not.toMatch(/betrifft|niemand|keine Auswirkungen|Ressort/)
  })
})

describe('vorblattSourceLinks', () => {
  it('names one Vorblatt „Vorblatt" and numbers several', () => {
    expect(vorblattSourceLinks(answer({}))).toEqual([{ label: 'Vorblatt', url: 'https://ris/v.pdf' }])
    expect(vorblattSourceLinks(answer({ sources: [{ label: 'Vorblatt', url: 'a' }, { label: 'Vorblatt', url: 'b' }] })).map((s) => s.label)).toEqual(['Vorblatt 1', 'Vorblatt 2'])
    expect(vorblattSourceLinks('failed')).toEqual([])
    expect(vorblattSourceLinks(null)).toEqual([])
  })
})
