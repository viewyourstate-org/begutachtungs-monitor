/**
 * The labels of a list's two subscribe lines (`SubscribeLinks`, 22.12.2026):
 * the calendar's by source or chosen ministry, with „Alle" where the list
 * carries a filter the calendar does not follow; the feed's by source.
 */
import { describe, expect, it } from 'vitest'
import { subscribeFeedLabelDe, subscribeLineLabelDe } from '../app/utils/subscribe'

describe('subscribeLineLabelDe', () => {
  it('names the source, or the chosen ministry, without a filter beyond it', () => {
    expect(subscribeLineLabelDe('bund')).toBe('Fristen des Bundes abonnieren')
    expect(subscribeLineLabelDe('bund', 'BMJ')).toBe('Fristen dieses Ministeriums abonnieren')
    expect(subscribeLineLabelDe('sbg')).toBe('Fristen des Landes Salzburg abonnieren')
  })

  it('opens with „Alle" where the list is narrower than the calendar', () => {
    expect(subscribeLineLabelDe('bund', undefined, true)).toBe('Alle Fristen des Bundes abonnieren')
    expect(subscribeLineLabelDe('bund', 'BMJ', true)).toBe('Alle Fristen dieses Ministeriums abonnieren')
    expect(subscribeLineLabelDe('sbg', undefined, true)).toBe('Alle Fristen des Landes Salzburg abonnieren')
  })
})

describe('subscribeFeedLabelDe', () => {
  it('names the source\'s entries', () => {
    expect(subscribeFeedLabelDe('bund')).toBe('Entwürfe des Bundes abonnieren')
    expect(subscribeFeedLabelDe('sbg')).toBe('Entwürfe des Landes Salzburg abonnieren')
  })
})
