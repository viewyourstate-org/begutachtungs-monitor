import { describe, expect, it } from 'vitest'
import { antragIdOf, clubsOf, isLawMotionTitle } from '../server/utils/laender/antraege/common'

describe('the Landtag motions\' shared rules (19.12.2026)', () => {
  it('takes a motion for a draft law only where its title carries the law', () => {
    expect(isLawMotionTitle('Gesetz vom 4. November 2026, mit dem das Steiermärkische Kultur- und Sportförderungsabgabegesetz geändert wird')).toBe(true)
    expect(isLawMotionTitle('Gesetz über eine Änderung des Bezügegesetzes 1998')).toBe(true)
    expect(isLawMotionTitle('Landesgesetz, mit dem das Oö. Jugendschutzgesetz geändert wird')).toBe(true)
    expect(isLawMotionTitle('Antrag von Abgeordneten des FPÖ-Klubs betreffend Novellierung des Kärntner Grundversorgungsgesetzes nach steirischem Vorbild')).toBe(false)
    expect(isLawMotionTitle('betreffend verbindliche Zweckbindung der Wohnbauförderungsmittel')).toBe(false)
  })
  it('builds a URL-safe id and a sorted set of Klubs', () => {
    expect(antragIdOf('XIX', 'EZ 1784/1')).toBe('xix-ez-1784-1')
    expect(antragIdOf('22 - 2004')).toBe('22-2004')
    expect(clubsOf(['SPÖ', 'ÖVP', 'SPÖ', ' '])).toEqual(['ÖVP', 'SPÖ'])
    expect(clubsOf([])).toBeNull()
  })
})

describe('the join keys (19.12.2026)', () => {
  it('builds one key from either side, whatever the period\'s spelling', async () => {
    const { joinKeyOf } = await import('../server/utils/laender/antraege/common')
    expect(joinKeyOf('report', 'XXII. GP', '2770')).toBe(joinKeyOf('report', 'XXII.', '2770'))
    expect(joinKeyOf('report', 'XXII.', '2770')).toBe('report:xxii:2770')
  })
  it('lets Burgenland\'s law meet its motion by the committee report RIS names', async () => {
    const { bgldAntragReader } = await import('../server/utils/laender/antraege/burgenland')
    const { routeOf } = await import('../server/utils/laender/landLaws')
    const meta = { kurztitel: null, beschluss: null, periode: 'XXII.', vorlage: null, vorlageUrl: null, antrag: '2755', antragUrl: null, ausschuss: '2770', ausschussUrl: null, materialien: null, materialienUrl: null }
    const route = routeOf('bgld', meta)!
    expect(route).toMatchObject({ kind: 'antrag', number: '2755', report: '2770', period: 'XXII.' })
    expect(bgldAntragReader.routeKeys!(route, { decidedAt: '', date: '' })).toEqual(['report:xxii:2770'])
  })
})
