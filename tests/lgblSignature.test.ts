import { describe, expect, it } from 'vitest'
import { withoutSignature } from '../server/utils/laender/lgblSignature'

/**
 * The signature under a Landesgesetzblatt, in every form the Länder set it
 * (`lgblSignature.ts`), and what looks like one and is law. The names are
 * made up.
 */
const abs = (text: string, typ = 'abs') => `<absatz typ="${typ}">${text}</absatz>`
const head = (text: string, typ: string) => `<ueberschrift typ="${typ}">${text}</ueberschrift>`
const cell = (text: string) => `<td>${abs(text, 'tabtextz')}</td>`
const table = (...rows: string[][]) => `<table>${rows.map((r) => `<tr>${r.map(cell).join('')}</tr>`).join('')}</table>`
const law = abs('(2) Dieses Gesetz tritt am 1. Jänner 2026 in Kraft.')

describe('withoutSignature', () => {
  it.each([
    ['plain paragraphs, offices and names on a line each (Vorarlberg)', abs('Der Landtagspräsident: Der Landeshauptmann:', 'erltext') + abs('Mag. Anna Muster Dr. Max Beispiel', 'erltext')],
    ['the closing element of a list (Burgenland)', '<schluss typ="Abs">Die Präsidentin des Landtages: Der Landeshauptmann:</schluss><schluss typ="Abs">i.V. Ing. Muster Beispiel</schluss>'],
    ['a table (Oberösterreich)', table(['Der Erste Präsident des Oö. Landtags:', 'Der Landeshauptmann:'], ['Max Muster', 'Mag.<super>a</super> Beispiel'])],
    ['a table with a deputy (Wien)', table(['Der Landeshauptmann:<nbsp />Muster', 'Der Landesamtsdirektor: i. V. Beispiel'])],
    ['three headings (Salzburg)', head('Für die Landesregierung:', 'g1') + head('Die Landeshauptfrau-Stellvertreterin:', 'g1') + head('Muster', 'g1')],
    ['the office below the name (Salzburg)', '<unterschrift typ="mitte">Für die Landesregierung:</unterschrift>' + abs('Muster', 'erltext') + abs('Landesrat', 'erltext')],
    ['a name with a particle', abs('Der Landeshauptmann:') + abs('Dr. Anna van der Muster')],
    ['a name set spaced out', abs('Der Landeshauptmann:') + abs('M u s t e r')],
    ['a member of the Landesregierung (Tirol)', abs('Das Mitglied der Landesregierung:') + abs('Muster')],
    ['a Bezirkshauptmannschaft (Salzburg)', abs('Für die Bezirkshauptfrau:') + abs('Muster')],
    ['offices without a colon (Niederösterreich)', abs('Der Präsident') + abs('Muster') + abs('Die Landeshauptfrau') + abs('Beispiel')],
  ])('takes out %s', (_form, signature) => {
    expect(withoutSignature(law + signature).replace(/<unterschrift.*?<\/unterschrift>/g, '')).toBe(law)
  })

  it('takes it out before the Anlagen, and leaves the Anlage and its heading', () => {
    const signature = table(['Der Erste Präsident des Oö. Landtags:', 'Der Landeshauptmann:'], ['Max Muster', 'Beispiel'])
    const annex = head('Anlage 1', 'anlage') + abs('Tarif', 'tabtext')
    expect(withoutSignature(law + signature + annex)).toBe(law + annex)
    // Its bare name reads as a line of the names above it.
    for (const name of ['Anlage', 'Anhang']) {
      const bare = head(name, 'anlage')
      expect(withoutSignature(law + abs('Der Landeshauptmann:') + bare)).toBe(law + bare)
    }
  })

  it('takes it out above an Anlage that no heading names', () => {
    const one = abs('Für die Landesregierung:') + abs('Muster')
    for (const annex of [abs('Anlage zu § 2') + abs('Grenzen des Gebiets'), head('Tarif', 'anlage') + abs('Gebühr 5 Euro')]) {
      expect(withoutSignature(law + one + annex)).toBe(law + annex)
    }
    // Where nothing says that an Anlage begins, only two offices close the law.
    const two = abs('Der Landeshauptmann:') + abs('Muster') + abs('Der Landesamtsdirektor:') + abs('Beispiel')
    const plan = head('Lageplan', 'g1') + abs('Gebiet A')
    expect(withoutSignature(law + two + plan)).toBe(law + plan)
    expect(withoutSignature(law + one + plan)).toBe(law + one + plan)
  })

  it('leaves a table that names the offices and says more: the pay of the Landtag’s presidents was dropped as a signature (Salzburg LGBl. Nr. 41/2026 § 5)', () => {
    const pay = table(['1. Präsidentin oder Präsident', '13.712,40'], ['2. Vizepräsidentin oder Vizepräsident', '12.629,40'])
    expect(withoutSignature(law + pay)).toBe(law + pay)
    const rate = table(['Der Landeshauptmann:', '178,73 %'])
    expect(withoutSignature(law + rate)).toBe(law + rate)
  })

  it('leaves a provision, however short, and everything above it', () => {
    const short = abs('§ 9 entfällt.')
    const offices = abs('Der Landeshauptmann:') + abs('Muster')
    expect(withoutSignature(offices + short)).toBe(offices + short)
    // Capitalised words without an office above them are no signature.
    const words = abs('Wohnungen Garagen Keller')
    expect(withoutSignature(law + words)).toBe(law + words)
    // More lines of words than offices: the list is the law's.
    const list = abs('Der Landeshauptmann:') + abs('Muster') + abs('Schloss Mirabell') + abs('Residenz')
    expect(withoutSignature(law + list)).toBe(law + list)
    // Offices without a colon under the words that introduce them: whom the provision names.
    const named = abs('Dem Beirat gehören an:') + abs('Der Landeshauptmann') + abs('Die Landesrätin')
    expect(withoutSignature(law + named)).toBe(law + named)
  })

  it('leaves the signature a Novelle quotes in its last instruction', () => {
    const quoted = abs('Die Anlage lautet: „Bescheid', 'novao1') + abs('Der Landeshauptmann:') + abs('Muster“')
    expect(withoutSignature(quoted)).toBe(quoted)
    const forms = abs('Die Anlagen lauten: „Bescheid', 'novao1') + abs('Der Landeshauptmann:') + abs('Muster') + head('Anlage 2', 'anlage') + abs('Antrag“')
    expect(withoutSignature(forms)).toBe(forms)
  })
})
