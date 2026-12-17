import { describe, expect, it } from 'vitest'
import { moversOf, parliamentTimeOf, type LawDetail } from '../scripts/lib/lawFigures'
import { klubsKey, sortKlubs } from '../shared/utils/clubs'

/*
 * The two figures of the laws one by one (05.12.2026), on rows of their own:
 * every definition the record and the script's printout share.
 */

let n = 0
function law(over: Partial<LawDetail> = {}): LawDetail {
  n++
  return {
    key: `I ${n}/2025`,
    nummer: `BGBl. I Nr. ${n}/2025`,
    kurztitel: `Gesetz ${n}`,
    titel: null,
    datum: '2025-12-30',
    route: 'antrag',
    item: { citation: `${n}/A`, inr: n, ityp: 'A', title: `Antrag ${n}` },
    class: { kind: 'none' },
    arrivedOn: '2025-10-01',
    datumNationalrat: '2025-10-22',
    parlamentBeschluss: '2025-10-22',
    moverClubs: ['SPÖ', 'ÖVP', 'NEOS'],
    ...over,
  }
}

describe('the time in Parliament', () => {
  it('counts only the laws „ohne Begutachtung", from Einlangen to the Beschluss', () => {
    const t = parliamentTimeOf([law(), law({ class: { kind: 'committee' } }), law({ class: { kind: 'unknown', reason: 'mentions' } })])
    expect(t.laws).toBe(1)
    expect(t.rows.map((r) => [r.days, r.decidedFrom])).toEqual([[21, 'ris']])
    expect(t.weeks[3]).toBe(1)
  })

  it('takes RIS\'s day first and Parliament\'s only where RIS has none', () => {
    const t = parliamentTimeOf([law({ datumNationalrat: null, parlamentBeschluss: '2025-10-08' })])
    expect(t.rows.map((r) => [r.decidedOn, r.decidedFrom, r.days])).toEqual([['2025-10-08', 'parlament', 7]])
  })

  it('picks neither of two different days, and drops no law silently', () => {
    const t = parliamentTimeOf([
      law({ parlamentBeschluss: '2025-10-23' }),
      law({ arrivedOn: null }),
      law({ datumNationalrat: null, parlamentBeschluss: null }),
      law(),
    ])
    expect(t.unread.map((u) => u.reason)).toEqual(['dates-differ', 'no-arrival', 'no-decision'])
    expect(t.unread[0]).toMatchObject({ ris: '2025-10-22', parlament: '2025-10-23' })
    expect(t.rows.length + t.unread.length).toBe(t.laws)
  })

  it('stops at a Beschluss before the Einlangen instead of clamping it', () => {
    expect(() => parliamentTimeOf([law({ arrivedOn: '2025-10-30' })])).toThrow(/vor dem Einlangen/)
  })

  it('bins whole weeks, one bin per week up to the longest and none open, with the Frist\'s median of an even count', () => {
    const days = (d: number) => law({ arrivedOn: '2025-01-01', datumNationalrat: null, parlamentBeschluss: new Date(Date.UTC(2025, 0, 1 + d)).toISOString().slice(0, 10) })
    const t = parliamentTimeOf([days(2), days(13), days(14), days(36)])
    expect(t.weeks).toEqual([1, 1, 1, 0, 0, 1])
    expect([t.medianDays, t.minDays, t.maxDays]).toEqual([13.5, 2, 36])
  })

  it('compares the two sources\' Beschluss over every law, not only those without a Begutachtung', () => {
    const t = parliamentTimeOf([
      law(),
      law({ class: { kind: 'consulted' } }),
      law({ class: { kind: 'consulted' }, parlamentBeschluss: '2025-10-23' }),
      law({ class: { kind: 'committee' }, parlamentBeschluss: null }),
    ])
    expect(t.decision).toEqual({ both: 3, same: 2 })
  })
})

describe('the Anträge by Klub', () => {
  it('makes one group of one set of Klubs, whatever order the record lists them in', () => {
    const m = moversOf([law({ moverClubs: ['SPÖ', 'ÖVP', 'NEOS'] }), law({ moverClubs: ['ÖVP', 'SPÖ', 'NEOS'] }), law({ moverClubs: ['GRÜNE'] })])
    expect(m.groups.map((g) => [g.klubs, g.laws.length])).toEqual([[['GRÜNE'], 1], [['NEOS', 'ÖVP', 'SPÖ'], 2]])
    expect(m.antragLaws).toBe(3)
  })

  it('sorts Klubs and orders groups in German collation, Ö with O', () => {
    expect(sortKlubs(['SPÖ', 'ÖVP', 'NEOS', 'GRÜNE', 'FPÖ'])).toEqual(['FPÖ', 'GRÜNE', 'NEOS', 'ÖVP', 'SPÖ'])
    const m = moversOf([law({ moverClubs: ['SPÖ'] }), law({ moverClubs: ['ÖVP'] }), law({ moverClubs: ['NEOS', 'ÖVP'] })])
    expect(m.groups.map((g) => klubsKey(g.klubs))).toEqual(['NEOS, ÖVP', 'ÖVP', 'SPÖ'])
  })

  it('puts an Antrag whose Klubs cannot all be named in `unnamed`, never in a group', () => {
    const m = moversOf([law({ moverClubs: null }), law()])
    expect(m.unnamed).toHaveLength(1)
    expect(m.groups.reduce((a, g) => a + g.laws.length, 0) + m.unnamed.length).toBe(m.antragLaws)
  })

  it('refuses a Klub the vote records do not name', () => {
    expect(() => moversOf([law({ moverClubs: ['V'] })])).toThrow(/KLUB_NAMES/)
  })

  it('lists the committees\' and the Bundesrat\'s motions apart, without Klubs, and keeps the class', () => {
    const m = moversOf([
      law({ route: 'ausschussantrag', item: { citation: '14 d.B.', inr: 14, ityp: 'I', title: 'x' }, moverClubs: undefined }),
      law({ route: 'bundesratsantrag', item: { citation: '452 d.B.', inr: 452, ityp: 'I', title: 'y', variant: 'bundesrat' }, moverClubs: undefined, class: { kind: 'unknown', reason: 'preceding-draft' } }),
      law({ route: 'rv', item: { citation: '1 d.B.', inr: 1, ityp: 'I', title: 'z' }, moverClubs: undefined }),
    ])
    expect(m.antragLaws).toBe(0)
    expect(m.ausschussantrag.map((l) => l.citation)).toEqual(['14 d.B.'])
    expect(m.bundesratsantrag.map((l) => [l.citation, l.kind, l.reason])).toEqual([['452 d.B.', 'unknown', 'preceding-draft']])
  })

  /* 06.12.2026: the variant was dropped on the way, and a third's motion would have been named „des Bundesrates". */
  it('keeps who moved a motion of the Bundesrat, in both figures, and refuses one without it', () => {
    const drittel = law({ route: 'bundesratsantrag', item: { citation: '9 d.B.', inr: 9, ityp: 'I', title: 'x', variant: 'drittel' }, moverClubs: undefined })
    expect(moversOf([drittel]).bundesratsantrag.map((l) => l.variant)).toEqual(['drittel'])
    expect(parliamentTimeOf([drittel]).rows.map((r) => [r.route, r.variant])).toEqual([['bundesratsantrag', 'drittel']])
    // No variant on any other route.
    expect(Object.keys(parliamentTimeOf([law()]).rows[0]!)).not.toContain('variant')
    expect(() => moversOf([law({ route: 'bundesratsantrag', item: { citation: '8 d.B.', inr: 8, ityp: 'I', title: 'y' }, moverClubs: undefined })])).toThrow(/ohne Antragsteller des Bundesrates/)
    expect(() => parliamentTimeOf([law({ item: { citation: '7/A', inr: 7, ityp: 'A', title: 'z', variant: 'bundesrat' } })])).toThrow(/mit Antragsteller des Bundesrates/)
  })
})
