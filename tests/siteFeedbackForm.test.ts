import { describe, expect, it } from 'vitest'
import {
  SITE_FEEDBACK_MAX_CHARS,
  SITE_FEEDBACK_MAX_CLAIM_CHARS,
  SITE_FEEDBACK_MAX_PAGE_CHARS,
  SITE_FEEDBACK_REFUSALS,
} from '../shared/utils/siteFeedback'
import {
  CHARS_LEFT_FROM,
  charsLeftDe,
  charsLeftOf,
  failureOf,
  SITE_FEEDBACK_DE,
  SITE_FEEDBACK_FAILURES_DE,
  siteFeedbackRequestOf,
} from '../app/utils/siteFeedback'

describe('charsLeftDe', () => {
  it('says nothing while the limit is far away', () => {
    expect(charsLeftDe('')).toBeNull()
    expect(charsLeftDe('x'.repeat(SITE_FEEDBACK_MAX_CHARS - CHARS_LEFT_FROM - 1))).toBeNull()
  })

  it('counts down from 500 before the limit, grouped the German way', () => {
    expect(charsLeftDe('x'.repeat(SITE_FEEDBACK_MAX_CHARS - CHARS_LEFT_FROM))).toBe('Noch 500 Zeichen frei.')
    expect(charsLeftDe('x'.repeat(SITE_FEEDBACK_MAX_CHARS - 1))).toBe('Noch 1 Zeichen frei.')
  })

  it('says when nothing is left, and never counts below zero', () => {
    expect(charsLeftDe('x'.repeat(SITE_FEEDBACK_MAX_CHARS))).toBe('Kein Zeichen mehr frei.')
    expect(charsLeftOf('x'.repeat(SITE_FEEDBACK_MAX_CHARS + 10))).toBe(0)
  })
})

describe('failureOf', () => {
  it('reads the day cap from its reason', () => {
    expect(failureOf(503, { reason: 'day-full' })).toBe('day-full')
  })

  it('reads the site rate limit from a 429 without a reason', () => {
    expect(failureOf(429, undefined)).toBe('rate')
    expect(failureOf(429, { statusMessage: 'Too Many Requests' })).toBe('rate')
  })

  it('reads an empty text from its reason', () => {
    expect(failureOf(422, { reason: 'empty' })).toBe('empty')
  })

  it('takes every other refusal, a missing endpoint and no answer at all as a plain failure', () => {
    for (const reason of SITE_FEEDBACK_REFUSALS.filter((r) => r !== 'day-full' && r !== 'empty')) {
      expect(failureOf(400, { reason })).toBe('other')
    }
    expect(failureOf(404, { statusMessage: 'Page not found' })).toBe('other')
    expect(failureOf(undefined, undefined)).toBe('other')
    expect(failureOf(500, { reason: 'not-a-reason' })).toBe('other')
  })

  it('has words for every failure', () => {
    for (const copy of Object.values(SITE_FEEDBACK_FAILURES_DE)) expect(copy.text).toBeTruthy()
  })
})

describe('siteFeedbackRequestOf', () => {
  const base = { text: 'Der Paragraph ist falsch zugeordnet.', path: '/entwuerfe/XXVIII/168', elapsedMs: 12345.6 }

  it('sends the text, the path and the whole milliseconds, nothing else', () => {
    expect(siteFeedbackRequestOf(base)).toEqual({
      text: base.text,
      page: '/entwuerfe/XXVIII/168',
      elapsedMs: 12346,
    })
  })

  it('never sends a query or a fragment', () => {
    expect(siteFeedbackRequestOf({ ...base, path: '/suche?q=name#top' }).page).toBe('/suche')
  })

  it('cuts path and claim to what the endpoint takes', () => {
    const long = siteFeedbackRequestOf({ ...base, path: `/${'a'.repeat(400)}`, claim: 'b'.repeat(200) })
    expect(long.page).toHaveLength(SITE_FEEDBACK_MAX_PAGE_CHARS)
    expect(long.claim).toHaveLength(SITE_FEEDBACK_MAX_CLAIM_CHARS)
  })

  it('carries the claim only when there is one', () => {
    expect(siteFeedbackRequestOf({ ...base, claim: 'Markierung' }).claim).toBe('Markierung')
    expect(siteFeedbackRequestOf({ ...base, claim: '  ' })).not.toHaveProperty('claim')
  })

  it('carries the hidden field only when something filled it', () => {
    expect(siteFeedbackRequestOf({ ...base, website: '' })).not.toHaveProperty('website')
    expect(siteFeedbackRequestOf({ ...base, website: 'spam' }).website).toBe('spam')
  })
})

describe('copy', () => {
  it('shortens the button to words its name contains (WCAG 2.5.3)', () => {
    expect(SITE_FEEDBACK_DE.name.startsWith(SITE_FEEDBACK_DE.short)).toBe(true)
  })
})
