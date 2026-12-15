import { describe, expect, it } from 'vitest'
import { bundTopicLinks, openTopicsOf, openTopicsUnknownDe } from '../app/utils/topics'
import { bundDashboardPreviewOf } from '../app/utils/levelPages'
import { BUND_DRAFTS_PATH } from '../shared/utils/levelPaths'
import { draftSummary } from './helpers/builders'

/**
 * The topics of the open Ministerialentwürfe on `/bund` (15.12.2026):
 * counted over every open draft, linked into the list's running
 * Begutachtungen under each topic, so a chip's number is the rows its
 * link opens. Unknown topics are counted apart, never as „Noch ohne Thema".
 */
const open = [
  { topics: ['Bildung', 'Soziales'] },
  { topics: ['Bildung'] },
  { topics: [] },
  { topics: undefined },
]

describe('openTopicsOf', () => {
  it('counts each topic, the untagged and the unknown apart', () => {
    expect(openTopicsOf(open, true)).toEqual({
      available: true,
      options: [{ label: 'Bildung', count: 2 }, { label: 'Soziales', count: 1 }],
      untagged: 1,
      unknown: 1,
    })
  })

  it('counts nothing without the map that carries the topics', () => {
    expect(openTopicsOf(open, false)).toEqual({ available: false, options: [], untagged: 0, unknown: 0 })
  })
})

describe('bundTopicLinks', () => {
  it('links each topic, „Noch ohne Thema" last, into the running Begutachtungen', () => {
    const links = bundTopicLinks(openTopicsOf(open, true))
    expect(links.map((l) => [l.name, l.count])).toEqual([['Bildung', 2], ['Soziales', 1], ['Noch ohne Thema', 1]])
    expect(links[0]!.to).toEqual({ path: BUND_DRAFTS_PATH, query: { status: 'open', station: 'begutachtung', thema: 'Bildung' } })
    expect(links[2]!.to.query.thema).toBe('ohne')
    expect(links.every((l) => !l.current)).toBe(true)
  })

  it('says the number in words to a screen reader', () => {
    const links = bundTopicLinks(openTopicsOf(open, true))
    expect(links[0]!.spoken).toBe('2 Ministerialentwürfe in Begutachtung')
    expect(links[1]!.spoken).toBe('1 Ministerialentwurf in Begutachtung')
  })

  it('draws no chip without the topics', () => {
    expect(bundTopicLinks(openTopicsOf(open, false))).toEqual([])
  })
})

describe('openTopicsUnknownDe', () => {
  it('says the unknown ones, and nothing for none', () => {
    expect(openTopicsUnknownDe(0)).toBeNull()
    expect(openTopicsUnknownDe(2)).toBe('Gerade nicht abrufbar: das Thema von 2 Ministerialentwürfen in Begutachtung; sie fehlen in den Zahlen.')
  })
})

describe('bundDashboardPreviewOf', () => {
  it('keeps the counts over every open draft, not only the rows shown', () => {
    const many = Array.from({ length: 8 }, (_, i) => draftSummary({ inr: i + 1, topics: ['Bildung'] }))
    const kept = bundDashboardPreviewOf({ gp: 'XXVIII', open: many, topicsAvailable: true, ranked: { gp: 'XXVIII', items: [], total: 0 } } as unknown as Parameters<typeof bundDashboardPreviewOf>[0])
    expect(kept.topics.options).toEqual([{ label: 'Bildung', count: 8 }])
  })
})
