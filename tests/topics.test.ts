import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { topicsOf } from '../server/utils/parliament/topics'

/**
 * The topics Parliament assigns a Ministerialentwurf, read from its detail
 * record (`server/utils/parliament/topics.ts`). Three states: the labels,
 * `[]` for a draft not tagged yet (no `topics` key — new drafts arrive
 * without one), and `undefined` for what cannot be read, which no page may
 * show or count as „noch ohne Thema".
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
