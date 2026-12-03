import { describe, expect, it } from 'vitest'
import { filterDraftList } from '../server/utils/parliament/draftList'
import { TOPIC_NONE, topicMatches } from '../shared/utils/topics'
import { TOPIC_SCOPE_DE, topicLeadDe, topicLinkFor, topicScopeApplies, topicSelectFor, topicSeparator, topicUnknownDe, topicUntaggedDe } from '../app/utils/topics'
import { draftSummary } from './helpers/builders'

/**
 * The topic filter (`?thema=`, 03.12.2026): one predicate for the
 * endpoint and the page (`topicMatches`), the endpoint's rule when the map
 * that carries the topics is missing, and what the list says about what a
 * topic cannot hold (`app/utils/topics.ts`).
 */

describe('topicMatches', () => {
  it('finds a row by any of its topics, and `ohne` the rows not tagged yet', () => {
    expect(topicMatches(['Bildung', 'Soziales'], 'Soziales')).toBe(true)
    expect(topicMatches(['Bildung'], 'Soziales')).toBe(false)
    expect(topicMatches([], TOPIC_NONE)).toBe(true)
    expect(topicMatches(['Bildung'], TOPIC_NONE)).toBe(false)
  })

  it('finds no row whose topics are unknown — under „ohne" neither', () => {
    expect(topicMatches(undefined, 'Bildung')).toBe(false)
    expect(topicMatches(undefined, TOPIC_NONE)).toBe(false)
  })

  it('compares the whole label, case and all', () => {
    expect(topicMatches(['Klima, Umwelt und Energie'], 'Klima')).toBe(false)
    expect(topicMatches(['Bildung'], 'bildung')).toBe(false)
  })
})

describe('filterDraftList under `thema`', () => {
  const rows = [
    draftSummary({ inr: 1, topics: ['Bildung'] }),
    draftSummary({ inr: 2, topics: [] }),
    draftSummary({ inr: 3 }),
  ]
  const base = { status: 'all' as const, stations: [], ministry: undefined, q: undefined, stationsUsable: true }
  const inrs = (thema: string, topicsUsable: boolean) => filterDraftList(rows, { ...base, thema, topicsUsable }).map((r) => r.inr)

  it('keeps the rows that carry the topic, and under `ohne` the untagged — never the unknown', () => {
    expect(inrs('Bildung', true)).toEqual([1])
    expect(inrs(TOPIC_NONE, true)).toEqual([2])
  })

  it('is not applied without the map: the rows stand unfiltered and the answer says so', () => {
    expect(inrs('Bildung', false)).toEqual([1, 2, 3])
  })
})

describe('what the list says under a topic', () => {
  it('counts the untagged drafts in view, in words for one', () => {
    expect(topicUntaggedDe(0)).toBeNull()
    expect(topicUntaggedDe(1)).toBe('Für einen Entwurf hat das Parlament noch kein Thema vergeben.')
    expect(topicUntaggedDe(1200)).toBe('Für 1.200 Entwürfe hat das Parlament noch kein Thema vergeben.')
  })

  it('counts the drafts whose topics could not be read, as a gap of the moment', () => {
    expect(topicUnknownDe(0)).toBeNull()
    expect(topicUnknownDe(1)).toBe('Gerade nicht abrufbar: das Thema eines Entwurfs; er steht deshalb nicht in der Liste.')
    expect(topicUnknownDe(3)).toBe('Gerade nicht abrufbar: das Thema von 3 Entwürfen; sie stehen deshalb nicht in der Liste.')
  })

  it('says once that the other kinds stand under no topic, and only where the view holds one', () => {
    expect(TOPIC_SCOPE_DE).toMatch(/^Nicht im Monitor: Ein Thema zeigt der Monitor nur bei Ministerialentwürfen/)
    const none = { topic: true, ris: false, laender: false, antraege: false, treaties: false, withoutDraft: false }
    expect(topicScopeApplies(none)).toBe(false)
    expect(topicScopeApplies({ ...none, ris: true })).toBe(true)
    expect(topicScopeApplies({ ...none, laender: true })).toBe(true)
    expect(topicScopeApplies({ ...none, treaties: true })).toBe(true)
    expect(topicScopeApplies({ ...none, topic: false, ris: true })).toBe(false)
  })
})

describe('topicSelectFor', () => {
  const options = [{ label: 'Bildung', count: 4 }, { label: 'Soziales', count: 2 }]

  it('offers the topics, then „Noch ohne Thema" while a draft is untagged', () => {
    expect(topicSelectFor(options, 3, '')).toEqual([
      { value: 'Bildung', label: 'Bildung' },
      { value: 'Soziales', label: 'Soziales' },
      { value: 'ohne', label: 'Noch ohne Thema' },
    ])
    expect(topicSelectFor(options, 0, '').map((o) => o.value)).toEqual(['Bildung', 'Soziales'])
  })

  it('keeps a chosen value the menu lacks as itself, never a blank select', () => {
    expect(topicSelectFor(options, 0, 'Verkehr').at(-1)).toEqual({ value: 'Verkehr', label: 'Verkehr' })
    expect(topicSelectFor([], 0, 'ohne')).toEqual([{ value: 'ohne', label: 'Noch ohne Thema' }])
  })
})

describe('the line on a draft\'s page', () => {
  it('names one topic in the singular, several in the plural', () => {
    expect(topicLeadDe(1)).toBe('Thema laut Parlament: ')
    expect(topicLeadDe(2)).toBe('Themen laut Parlament: ')
  })

  it('separates the topics by commas, by semicolons where a label carries a comma itself', () => {
    expect(topicSeparator(['Bildung'])).toBe(', ')
    expect(topicSeparator(['Inneres und Recht', 'Bildung'])).toBe(', ')
    expect(topicSeparator(['Inneres und Recht', 'Klima, Umwelt und Energie'])).toBe('; ')
    expect(topicSeparator(['Klima, Umwelt und Energie'])).toBe('; ')
    expect(topicSeparator([])).toBe(', ')
  })

  it('links each topic into the period\'s list under it, the label written as the list reads it', () => {
    const link = topicLinkFor('Klima, Umwelt und Energie', 'XXVIII')
    expect(link.to).toBe('/entwuerfe?thema=Klima%2C%20Umwelt%20und%20Energie&gp=XXVIII')
    expect(new URLSearchParams(link.to.split('?')[1]).get('thema')).toBe('Klima, Umwelt und Energie')
    // The accessible name contains the visible one (WCAG 2.5.3).
    expect(link.title).toContain(link.label)
  })
})
