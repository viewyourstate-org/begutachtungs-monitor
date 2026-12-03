import { describe, expect, it } from 'vitest'
import { filterDraftList } from '../server/utils/parliament/draftList'
import { MAX_TOPICS, TOPIC_NONE, normalizeTopics, topicMatches } from '../shared/utils/topics'
import { TOPIC_SCOPE_DE, topicButtonLabelDe, topicChipsFor, topicLeadDe, topicLinkFor, topicScopeApplies, topicSeparator, topicsFromQuery, topicUnknownDe, topicUntaggedDe } from '../app/utils/topics'
import { draftFiltersFromQuery, draftUrlQuery } from '../app/utils/draftFilters'
import { draftSummary } from './helpers/builders'

/**
 * The topic filter (`?thema=`, 03.12.2026; several): one
 * predicate for the endpoint, the list and the homepage (`topicMatches`),
 * the address that carries the choice, the endpoint's rule when the map
 * that carries the topics is missing, and what the list says about what a
 * topic cannot hold (`app/utils/topics.ts`).
 */

describe('topicMatches', () => {
  it('finds a row by any of its topics, and `ohne` the rows not tagged yet', () => {
    expect(topicMatches(['Bildung', 'Soziales'], ['Soziales'])).toBe(true)
    expect(topicMatches(['Bildung'], ['Soziales'])).toBe(false)
    expect(topicMatches([], [TOPIC_NONE])).toBe(true)
    expect(topicMatches(['Bildung'], [TOPIC_NONE])).toBe(false)
  })

  it('reads several topics as OR, `ohne` one member among them', () => {
    expect(topicMatches(['Bildung'], ['Soziales', 'Bildung'])).toBe(true)
    expect(topicMatches(['Arbeit'], ['Soziales', 'Bildung'])).toBe(false)
    expect(topicMatches([], ['Bildung', TOPIC_NONE])).toBe(true)
    expect(topicMatches(['Bildung'], ['Soziales', TOPIC_NONE])).toBe(false)
  })

  it('finds no row whose topics are unknown — under „ohne" neither', () => {
    expect(topicMatches(undefined, ['Bildung'])).toBe(false)
    expect(topicMatches(undefined, [TOPIC_NONE])).toBe(false)
    expect(topicMatches(undefined, ['Bildung', TOPIC_NONE])).toBe(false)
  })

  it('narrows nothing where nothing is chosen, the unknown rows included', () => {
    expect(topicMatches(['Bildung'], [])).toBe(true)
    expect(topicMatches(undefined, [])).toBe(true)
  })

  it('compares the whole label, case and all', () => {
    expect(topicMatches(['Klima, Umwelt und Energie'], ['Klima'])).toBe(false)
    expect(topicMatches(['Bildung'], ['bildung'])).toBe(false)
  })
})

describe('the address of a choice', () => {
  it('reads a single value as before, so links in circulation keep working', () => {
    expect(topicsFromQuery('Bildung')).toEqual(['Bildung'])
    expect(draftFiltersFromQuery({ thema: 'Bildung' }).thema).toEqual(['Bildung'])
    expect(draftUrlQuery({ ...draftFiltersFromQuery({}), thema: ['Bildung'] })).toEqual({ thema: 'Bildung' })
  })

  it('reads the repeated parameter in the menu\'s order, repeats and empty values dropped', () => {
    expect(topicsFromQuery(['ohne', 'Soziales', ' Bildung ', 'Soziales', ''])).toEqual(['Bildung', 'Soziales', 'ohne'])
    // German order: „Äußeres" among the A.
    expect(normalizeTopics(['Bildung', 'Äußeres und Europa', 'Arbeit'])).toEqual(['Arbeit', 'Äußeres und Europa', 'Bildung'])
  })

  it('writes one choice one way, whatever order it was ticked in', () => {
    const a = draftUrlQuery({ ...draftFiltersFromQuery({}), thema: normalizeTopics(['Soziales', 'Bildung']) })
    const b = draftUrlQuery({ ...draftFiltersFromQuery({}), thema: normalizeTopics(['Bildung', 'Soziales']) })
    expect(a).toEqual({ thema: ['Bildung', 'Soziales'] })
    expect(b).toEqual(a)
  })

  it('keeps a label with a comma whole through the round trip — values are never joined', () => {
    const chosen = ['Inneres und Recht', 'Klima, Umwelt und Energie']
    const written = draftUrlQuery({ ...draftFiltersFromQuery({}), thema: chosen })
    const params = new URLSearchParams()
    for (const v of written.thema as string[]) params.append('thema', v)
    expect(params.toString()).toBe('thema=Inneres+und+Recht&thema=Klima%2C+Umwelt+und+Energie')
    expect(draftFiltersFromQuery({ thema: params.getAll('thema') }).thema).toEqual(chosen)
  })

  it('reads at most 25, and drops a value longer than the search may be', () => {
    const many = Array.from({ length: 30 }, (_, i) => `Thema ${String(i).padStart(2, '0')}`)
    expect(topicsFromQuery(many)).toHaveLength(MAX_TOPICS)
    expect(topicsFromQuery(['Bildung', 'x'.repeat(1001)])).toEqual(['Bildung'])
  })
})

describe('filterDraftList under `thema`', () => {
  const rows = [
    draftSummary({ inr: 1, topics: ['Bildung'] }),
    draftSummary({ inr: 2, topics: [] }),
    draftSummary({ inr: 3 }),
    draftSummary({ inr: 4, topics: ['Soziales'] }),
  ]
  const base = { status: 'all' as const, stations: [], ministry: undefined, q: undefined, stationsUsable: true }
  const inrs = (thema: string[], topicsUsable: boolean) => filterDraftList(rows, { ...base, thema, topicsUsable }).map((r) => r.inr)

  it('keeps the rows that carry any chosen topic, and under `ohne` the untagged — never the unknown', () => {
    expect(inrs(['Bildung'], true)).toEqual([1])
    expect(inrs([TOPIC_NONE], true)).toEqual([2])
    expect(inrs(['Bildung', 'Soziales', TOPIC_NONE], true)).toEqual([1, 2, 4])
  })

  it('is not applied without the map, nor without a choice', () => {
    expect(inrs(['Bildung'], false)).toEqual([1, 2, 3, 4])
    expect(inrs([], true)).toEqual([1, 2, 3, 4])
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

describe('the tick boxes', () => {
  const options = [{ label: 'Soziales', count: 2 }, { label: 'Bildung', count: 4 }]

  it('offers the topics in the menu\'s order, then „Noch ohne Thema" while a draft is untagged', () => {
    expect(topicChipsFor(options, 3, [])).toEqual([
      { value: 'Bildung', label: 'Bildung' },
      { value: 'Soziales', label: 'Soziales' },
      { value: 'ohne', label: 'Noch ohne Thema' },
    ])
    expect(topicChipsFor(options, 0, []).map((o) => o.value)).toEqual(['Bildung', 'Soziales'])
  })

  it('carries a count where asked, and draws a chosen value the menu lacks at 0', () => {
    expect(topicChipsFor(options, 1, ['Verkehr', TOPIC_NONE], true)).toEqual([
      { value: 'Bildung', label: 'Bildung', count: 4 },
      { value: 'Soziales', label: 'Soziales', count: 2 },
      { value: 'Verkehr', label: 'Verkehr', count: 0 },
      { value: 'ohne', label: 'Noch ohne Thema', count: 1 },
    ])
    expect(topicChipsFor([], 0, [TOPIC_NONE])).toEqual([{ value: 'ohne', label: 'Noch ohne Thema' }])
  })

  it('names the choice on the closed button: none, one, or how many', () => {
    expect(topicButtonLabelDe([])).toBe('Themen: alle')
    expect(topicButtonLabelDe(['Bildung'])).toBe('Themen: Bildung')
    expect(topicButtonLabelDe([TOPIC_NONE])).toBe('Themen: Noch ohne Thema')
    expect(topicButtonLabelDe(['Bildung', 'Soziales'])).toBe('Themen: 2 gewählt')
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
