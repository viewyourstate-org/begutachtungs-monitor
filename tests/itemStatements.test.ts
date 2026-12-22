/**
 * What an item's page, and a draft's page for an Antrag that is the draft,
 * say where the Stellungnahmen at the Nationalrat cannot be asked
 * (`ItemStatements`, 22.12.2026): never an empty block, in the item's words.
 */
import { describe, expect, it } from 'vitest'
import { ITEM_KIND_DE, statementsUnavailableDe } from '../app/utils/itemKind'

describe('statementsUnavailableDe', () => {
  it('says the failed request with the lead word and the item named', () => {
    expect(statementsUnavailableDe(ITEM_KIND_DE.initiativantrag)).toBe('Gerade nicht abrufbar: die Stellungnahmen zum Antrag.')
    expect(statementsUnavailableDe(ITEM_KIND_DE.regierungsvorlage)).toBe('Gerade nicht abrufbar: die Stellungnahmen zur Regierungsvorlage.')
    expect(statementsUnavailableDe(ITEM_KIND_DE.ausschussantrag)).toBe('Gerade nicht abrufbar: die Stellungnahmen zum Ausschussantrag.')
  })
})
