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
