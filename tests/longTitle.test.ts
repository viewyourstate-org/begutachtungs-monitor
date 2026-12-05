import { describe, expect, it } from 'vitest'
import { ledeLongTitle } from '../app/utils/longTitle'

describe('ledeLongTitle', () => {
  it('keeps only the abbreviation when the parenthetical is the heading plus one', () => {
    expect(ledeLongTitle(
      'Verordnung des Bundesministers für Finanzen, mit der … erlassen wird (FinanzOnline-Verordnung 2027-Anpassungsverordnung – FOnV 2027-AnpV)',
      'FinanzOnline-Verordnung 2027-Anpassungsverordnung',
    )).toBe('Verordnung des Bundesministers für Finanzen, mit der … erlassen wird (FOnV 2027-AnpV)')
  })

  it('accepts a hyphen for the dash', () => {
    expect(ledeLongTitle('Verordnung über X (Registerforschungsverordnung BMF - RFV BMF)', 'Registerforschungsverordnung BMF'))
      .toBe('Verordnung über X (RFV BMF)')
  })

  it('drops a parenthetical the heading already contains', () => {
    expect(ledeLongTitle('Verordnung über Saisonkontingente (Saisonkontingenteverordnung 2027 und 2028)', 'Saisonkontingenteverordnung 2027 und 2028'))
      .toBe('Verordnung über Saisonkontingente')
    expect(ledeLongTitle('Verordnung, mit der die DGAV geändert wird (Druckgeräteaufstellungsverordnung – DGAV)', 'Änderung der Druckgeräteaufstellungsverordnung – DGAV'))
      .toBe('Verordnung, mit der die DGAV geändert wird')
  })

  it('keeps a parenthetical that names the act differently', () => {
    const long = 'Verordnung, mit der die Zulassungsstellenverordnung geändert wird (17. Novelle zur ZustV)'
    expect(ledeLongTitle(long, '17. Novelle zur Zulassungsstellenverordnung')).toBe(long)
    const amsprv = 'Verordnung, mit der die Arbeitsmarktsprengelverordnung geändert wird (AMSprV)'
    expect(ledeLongTitle(amsprv, 'Änderung der Arbeitsmarktsprengelverordnung')).toBe(amsprv)
  })

  it('is null when nothing beyond the heading is left', () => {
    expect(ledeLongTitle('(Aushubverordnung)', 'Aushubverordnung')).toBeNull()
    expect(ledeLongTitle(null, 'Aushubverordnung')).toBeNull()
  })

  it('leaves a long title without a parenthetical alone', () => {
    expect(ledeLongTitle('Verordnung über die Ausbildung', 'Ausbildungsordnung')).toBe('Verordnung über die Ausbildung')
  })

  describe('a long title that only puts in the minister (05.12.2026)', () => {
    const heading = 'Verordnung, mit der die Verordnung über Qualifikationsmaßnahmen geändert wird'
    const tail = ', mit der die Verordnung über Qualifikationsmaßnahmen geändert wird'
    const lfw = 'Bundesministerium für Land- und Forstwirtschaft, Klima- und Umweltschutz, Regionen und Wasserwirtschaft'

    it('is null where the minister of the byline\'s ministry alone stands after the first word, commas in its name included', () => {
      expect(ledeLongTitle(`Verordnung des Bundesministers für Land- und Forstwirtschaft, Klima- und Umweltschutz, Regionen und Wasserwirtschaft${tail}`, heading, lfw)).toBeNull()
      expect(ledeLongTitle(`Verordnung der Bundesministerin für Frauen, Wissenschaft und Forschung${tail}`, heading, 'Bundesministerium für Frauen, Wissenschaft und Forschung')).toBeNull()
      // A heading without the comma after its first word.
      expect(ledeLongTitle('Verordnung des Bundesministers für Bildung, mit der die Schulordnung geändert wird', 'Verordnung mit der die Schulordnung geändert wird', 'Bundesministerium für Bildung')).toBeNull()
    })

    it('stays where the middle says more than the byline\'s ministry', () => {
      for (const [middle, byline] of [
        ['des Bundesministers für Finanzen im Einvernehmen mit dem Bundesminister für Arbeit', 'Bundesministerium für Finanzen'],
        ['der Bundesministerin für Justiz und des Bundesministers für Inneres', 'Bundesministerium für Justiz'],
        ['des Bundesministers für Finanzen mit Zustimmung des Hauptausschusses des Nationalrates', 'Bundesministerium für Finanzen'],
        ['der Bundesministerin für Frauen, Familie, Integration und Medien im Bundeskanzleramt', 'Bundeskanzleramt'],
        ['der Bundesregierung', 'Bundesministerium für Inneres'],
        ['des Bundeskanzlers', 'Bundeskanzleramt'],
        // An older name of the ministry than the byline's.
        ['des Bundesministers für Land- und Forstwirtschaft, Klima- und Umweltschutz', lfw],
      ] as const) {
        expect(ledeLongTitle(`Verordnung ${middle}${tail}`, heading, byline)).toBe(`Verordnung ${middle}${tail}`)
      }
    })

    it('stays where no byline names a ministry', () => {
      const long = `Verordnung des Bundesministers für Finanzen${tail}`
      expect(ledeLongTitle(long, heading)).toBe(long)
      expect(ledeLongTitle(long, heading, null)).toBe(long)
      expect(ledeLongTitle(long, heading, 'BMF')).toBe(long)
    })

    it('stays where anything else differs from the heading', () => {
      const other = 'Verordnung des Bundesministers für Finanzen, mit der die Verordnung über Qualifikationsmaßnahmen aufgehoben wird'
      expect(ledeLongTitle(other, heading, 'Bundesministerium für Finanzen')).toBe(other)
    })
  })
})
