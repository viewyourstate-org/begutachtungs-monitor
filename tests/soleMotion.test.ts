/**
 * An Antrag that is one draft, on the draft's page (22.12.2026): what it
 * says where its Stellungnahmen cannot be asked.
 */
import { describe, expect, it } from 'vitest'
import { STATEMENTS_UNAVAILABLE_DE } from '../app/utils/soleMotion'

describe('the Antrag on its draft\'s page', () => {
  it('says a failed request for its Stellungnahmen, never an empty block', () => {
    expect(STATEMENTS_UNAVAILABLE_DE).toBe('Gerade nicht abrufbar: die Stellungnahmen zum Antrag.')
  })
})
