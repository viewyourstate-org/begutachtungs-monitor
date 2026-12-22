/**
 * What an item's page, and a draft's page for an Antrag that is the draft,
 * say where the Stellungnahmen at the Nationalrat cannot be asked
 * (`ItemStatements`, 22.12.2026): never an empty block, in the words of
 * the block's own heading.
 */
import { describe, expect, it } from 'vitest'
import { STATEMENTS_NOUN_DE, statementsUnavailableDe } from '../app/utils/statementsItem'

describe('statementsUnavailableDe', () => {
  it('says the failed request with the lead word and the item named', () => {
    expect(statementsUnavailableDe('antrag')).toBe('Gerade nicht abrufbar: die Stellungnahmen zum Antrag.')
    expect(statementsUnavailableDe('rv')).toBe('Gerade nicht abrufbar: die Stellungnahmen zur Regierungsvorlage.')
    expect(statementsUnavailableDe('ausschussantrag')).toBe('Gerade nicht abrufbar: die Stellungnahmen zum Ausschussantrag.')
    expect(statementsUnavailableDe('bundesratsantrag')).toBe('Gerade nicht abrufbar: die Stellungnahmen zum Gesetzesantrag.')
  })

  it('names the item as the heading of the block does', () => {
    for (const item of Object.keys(STATEMENTS_NOUN_DE) as (keyof typeof STATEMENTS_NOUN_DE)[]) {
      expect(statementsUnavailableDe(item)).toContain(STATEMENTS_NOUN_DE[item])
    }
  })
})
