import { describe, expect, it } from 'vitest'
import { normaliseSiteFeedbackText } from '../server/utils/siteFeedback/rules'
import { OWN_CLAIM_WORDS, comparisonValuesClaimDe, isSectionClaim, sectionClaimOf } from '../shared/utils/sectionClaims'

/**
 * What a credit line calls the monitor's own (`shared/utils/sectionClaims.ts`,
 * 02.12.2026). „Fehler melden" sends it along, and it is published beside
 * the entry's rewrite only when `isSectionClaim` knows it: so every claim a
 * section can build must be known, and nothing a person can make up.
 */

/** The claim as the endpoint keeps it (`checkSiteFeedback`): cleaned, every whitespace one space. */
const stored = (claim: string) => normaliseSiteFeedbackText(claim).replace(/\s+/g, ' ')

describe('sectionClaimOf', () => {
  it('names the section\'s own claim first, then the marking, as the credit line prints them', () => {
    expect(sectionClaimOf({ marked: true })).toBe('Markierung')
    expect(sectionClaimOf({ paired: true, marked: true })).toBe('Zeilenzuordnung und Markierung')
    expect(sectionClaimOf({ paired: true })).toBe('Zeilenzuordnung')
    expect(sectionClaimOf({ own: 'Zählung' })).toBe('Zählung')
    expect(sectionClaimOf({ own: 'Median', marked: true })).toBe('Median, Markierung')
  })

  it('is empty where the line names nothing of ours, so no „Fehler melden" stands there', () => {
    expect(sectionClaimOf({})).toBe('')
    expect(sectionClaimOf({ marked: false })).toBe('')
  })
})

describe('isSectionClaim', () => {
  it('knows every claim a credit line can build, as the endpoint stores it', () => {
    const owns = [undefined, ...OWN_CLAIM_WORDS, comparisonValuesClaimDe('XXVII'), comparisonValuesClaimDe('XXVIII')]
    const markings = [{}, { marked: true }, { paired: true }, { paired: true, marked: true }]
    let checked = 0
    for (const own of owns) {
      for (const marking of markings) {
        const claim = sectionClaimOf({ own, ...marking })
        if (!claim) continue
        expect(isSectionClaim(claim), claim).toBe(true)
        expect(isSectionClaim(stored(claim)), `stored: ${claim}`).toBe(true)
        checked++
      }
    }
    expect(checked).toBe(owns.length * markings.length - 1)
  })

  it('knows the period\'s claim with the no-break space the line writes and with the space the endpoint makes of it', () => {
    expect(comparisonValuesClaimDe('XXVII')).toBe('Vergleichswerte (XXVII. GP)')
    expect(isSectionClaim('Vergleichswerte (XXVII. GP)')).toBe(true)
    expect(isSectionClaim('Vergleichswerte (Brunhilde. GP)')).toBe(false)
    expect(isSectionClaim('Vergleichswerte (IIII. GP)')).toBe(false)
  })

  it('refuses everything else: this is what a request written by hand can send', () => {
    for (const claim of [
      '',
      'Brunhilde Zwiebelmayr, Hauptstraße 1, b.z@post.example',
      'Markierung von Brunhilde Zwiebelmayr',
      'Zählung, Brunhilde',
      'Brunhilde, Markierung',
      'Zählung, Zählung',
      'Markierung, Zählung',
      'Zählung, Median, Markierung',
      'markierung',
      'Markierung ',
      'Frist laut Land Tirol',
    ]) expect(isSectionClaim(claim), JSON.stringify(claim)).toBe(false)
  })
})
