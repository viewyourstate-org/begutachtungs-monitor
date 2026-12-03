import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { attachTopics, topicsOf } from '../server/utils/parliament/topics'
import { topicCounts } from '../shared/utils/topics'
import { draftSummary } from './helpers/builders'

/**
 * The topics Parliament assigns a Ministerialentwurf, read from its detail
 * record (`server/utils/parliament/topics.ts`). Three states: the labels,
 * `[]` for a draft not tagged yet (no `topics` key — new drafts arrive
 * without one), and `undefined` for what cannot be read, which no page may
 * show or count as „Noch ohne Thema".
 *
 * The fixtures are cut from real records (`tests/fixtures/README.md`):
 * 71/ME XXVI, tagged „Soziales", and 134/ME XXVIII as read two days after
 * its Einlangen, without the key. The third is 71/ME with its `topics`
 * rewritten to a plain list — a shape the reader does not know.
 */
const record = (name: string) => JSON.parse(readFileSync(new URL(`./fixtures/topics/${name}.json`, import.meta.url), 'utf8')) as { content: unknown }

describe('topicsOf', () => {
  it('reads the labels of a tagged draft', () => {
    expect(topicsOf(record('XXVI-ME-71').content)).toEqual(['Soziales'])
  })

  it('reads a draft without a `topics` key as not tagged yet, not as unknown', () => {
    expect(topicsOf(record('XXVIII-ME-134').content)).toEqual([])
  })

  it('reads a `topics` key in another shape as unknown, never as untagged', () => {
    expect(topicsOf(record('XXVI-ME-71-other-shape').content)).toBeUndefined()
  })

  it('has nothing to say without a record', () => {
    expect(topicsOf(null)).toBeUndefined()
    expect(topicsOf(undefined)).toBeUndefined()
  })

  it('trims, drops empty labels and repeats, and keeps Parliament\'s order', () => {
    const bubbles = [' Klima, Umwelt und Energie ', 'Bildung', '', 'Bildung'].map((label) => ({ label, link: `/suche?thema=${label}` }))
    expect(topicsOf({ topics: { rendertype: 'bubbles', data: { bubbles } } })).toEqual(['Klima, Umwelt und Energie', 'Bildung'])
  })

  it('takes a key that is null, another rendertype or a bubble without a label as unknown', () => {
    expect(topicsOf({ topics: null })).toBeUndefined()
    expect(topicsOf({ topics: { rendertype: 'list', data: { bubbles: [{ label: 'Bildung' }] } } })).toBeUndefined()
    expect(topicsOf({ topics: { rendertype: 'bubbles', data: { bubbles: [{ label: 'Bildung' }, { link: '/suche' }] } } })).toBeUndefined()
    expect(topicsOf({ topics: { rendertype: 'bubbles', data: {} } })).toBeUndefined()
  })
})

describe('attachTopics', () => {
  const map = { gp: 'XXVIII', topics: { 1: ['Bildung'], 2: [] } }

  it('sets each row\'s topics from its own period\'s map, `[]` included', () => {
    const [a, b, c] = attachTopics([draftSummary({ inr: 1 }), draftSummary({ inr: 2 }), draftSummary({ inr: 3 })], [map])
    expect(a!.topics).toEqual(['Bildung'])
    expect(b!.topics).toEqual([])
    // Not in the map: unknown, no key.
    expect(c).not.toHaveProperty('topics')
  })

  it('never gives a carried-over row the topics of another period\'s draft with the same number', () => {
    const [carried] = attachTopics([draftSummary({ gp: 'XXVII', inr: 1 })], [map])
    expect(carried).not.toHaveProperty('topics')
    const [own] = attachTopics([draftSummary({ gp: 'XXVII', inr: 1 })], [map, { gp: 'XXVII', topics: { 1: ['Soziales'] } }])
    expect(own!.topics).toEqual(['Soziales'])
  })

  it('changes nothing without a map', () => {
    expect(attachTopics([draftSummary({ inr: 1 })], [null])[0]).not.toHaveProperty('topics')
  })
})

describe('topicCounts', () => {
  it('counts each topic, the untagged apart, and the unknown nowhere', () => {
    const rows = [
      { topics: ['Soziales', 'Bildung'] },
      { topics: ['Bildung'] },
      { topics: [] },
      {},
      { topics: ['Äußeres und Europa'] },
      { topics: ['Arbeit'] },
    ]
    expect(topicCounts(rows)).toEqual({
      // German order: „Äußeres" among the A, not after „Soziales".
      options: [
        { label: 'Arbeit', count: 1 },
        { label: 'Äußeres und Europa', count: 1 },
        { label: 'Bildung', count: 2 },
        { label: 'Soziales', count: 1 },
      ],
      untagged: 1,
    })
  })
})
