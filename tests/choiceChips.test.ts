/**
 * The button that opens tick boxes (`ChoiceChips`), shared by „Themen" and
 * the route „Eingebracht als" since 18.12.2026: one grammar for both.
 */
import { describe, expect, it } from 'vitest'
import { CHOICE_NONE_DE, choiceButtonLabelDe } from '../app/utils/choiceChips'
import { topicButtonLabelDe } from '../app/utils/topics'
import { routeButtonLabelDe } from '../app/utils/draftFilters'

describe('choiceButtonLabelDe', () => {
  it('says the question and the choice: „alle", the one value, a count from two on', () => {
    expect(choiceButtonLabelDe('Themen', [])).toBe('Themen: alle')
    expect(choiceButtonLabelDe('Themen', ['Bildung'])).toBe('Themen: Bildung')
    expect(choiceButtonLabelDe('Themen', ['Bildung', 'Soziales'])).toBe('Themen: 2 gewählt')
    expect(CHOICE_NONE_DE).toBe('alle')
  })

  it('speaks for „Themen" and the route alike', () => {
    expect(topicButtonLabelDe([])).toBe('Themen: alle')
    expect(routeButtonLabelDe([])).toBe('Eingebracht als: alle')
    expect(topicButtonLabelDe(['Bildung'])).toBe('Themen: Bildung')
    expect(routeButtonLabelDe(['ausschussantrag'])).toBe('Eingebracht als: Ausschussantrag')
    expect(topicButtonLabelDe(['Bildung', 'Soziales'])).toBe('Themen: 2 gewählt')
    expect(routeButtonLabelDe(['regierungsvorlage', 'initiativantrag', 'ausschussantrag'])).toBe('Eingebracht als: 3 gewählt')
  })
})
