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
    expect(routeButtonLabelDe([])).toBe('Eingebracht von: alle')
    expect(topicButtonLabelDe(['Bildung'])).toBe('Themen: Bildung')
    expect(routeButtonLabelDe(['ausschuesse'])).toBe('Eingebracht von: Ausschüsse')
    expect(topicButtonLabelDe(['Bildung', 'Soziales'])).toBe('Themen: 2 gewählt')
    expect(routeButtonLabelDe(['ministerien', 'klubs', 'ausschuesse'])).toBe('Eingebracht von: Ministerien, Klubs und Ausschüsse')
    // Written out for „Eingebracht von" (18.12.2026), in the tick boxes' order; „Themen" keeps its count.
    expect(routeButtonLabelDe(['ausschuesse', 'klubs'])).toBe('Eingebracht von: Klubs und Ausschüsse')
    expect(choiceButtonLabelDe('F', [], { writtenOut: true })).toBe('F: alle')
    expect(choiceButtonLabelDe('F', ['A'], { writtenOut: true })).toBe('F: A')
    expect(choiceButtonLabelDe('F', ['A', 'B'], { writtenOut: true })).toBe('F: A und B')
    expect(choiceButtonLabelDe('F', ['A', 'B', 'C'], { writtenOut: true })).toBe('F: A, B und C')
  })
})
