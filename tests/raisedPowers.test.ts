import { describe, expect, it } from 'vitest'
import { comparedText } from '../server/utils/laender/landLawDiff'
import { printedPowers, raisedPowers } from '../server/utils/laender/raisedPowers'

describe('„m²" as a reader expects it', () => {
  it.each([
    ['30 m<super>2</super> Nutzfläche', '30 m² Nutzfläche'],
    ['50m<super>2</super>', '50m²'],
    ['5 km<super>2 </super>Fläche', '5 km² Fläche'],
    ['100 m<super>3</super>', '100 m³'],
    // A footnote's raised number behind a word is none.
    ['Raum<super>2</super>', 'Raum<super>2</super>'],
    ['Mag.<super>a</super>', 'Mag.<super>a</super>'],
  ])('RIS: %s', (xml, text) => {
    expect(raisedPowers(xml)).toBe(text)
  })

  it.each([
    ['über 30 m2, höchstens 50m2.', 'über 30 m², höchstens 50m².'],
    ['1 200 m3/h', '1 200 m³/h'],
    // Not an area: the 2 is the next number (Salzburg LGBl. Nr. 106/2018), a word's end or a longer number.
    ['über 1.000 m 2,5 %', 'über 1.000 m 2,5 %'],
    ['ab 70 km 3 v.H.', 'ab 70 km 3 v.H.'],
    ['Raum2 und m25 und m2,5', 'Raum2 und m25 und m2,5'],
  ])('a PDF: %s', (printed, text) => {
    expect(printedPowers(printed)).toBe(text)
  })

  it('reads the same on both sides of a comparison', () => {
    expect(comparedText('höchstens 30 m2')).toBe(comparedText(raisedPowers('höchstens 30 m<super>2</super>')))
  })
})
