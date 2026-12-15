import { describe, expect, it } from 'vitest'
import { bundTopicLinks, openTopicsOf, openTopicsUnknownDe } from '../app/utils/topics'
import { stellungTopicsOf, type MeTopics, type OpenAntraege, type VorlagenAtTabs } from '../app/utils/levelPages'
import { BUND_DRAFTS_PATH } from '../shared/utils/levelPaths'
import type { AntragRow } from '../shared/types'

/**
 * The topics of everything open for a Stellungnahme on `/bund`
 * (15.12.2026): counted over the rows the list shows under „Stellungnahme
 * möglich" — every station's Ministerialentwürfe once, the open Vorlagen,
 * the open Anträge no draft's row names —, linked into that list under each
 * topic, so a chip's number is the rows its link opens. Unknown topics are
 * counted apart, never as „Noch ohne Thema".
 */
describe('openTopicsOf', () => {
  it('counts each topic, the untagged and the unknown apart, each row once', () => {
    expect(openTopicsOf([
      { key: 'me-XXVIII-1', topics: ['Bildung', 'Soziales'] },
      { key: 'me-XXVIII-1', topics: ['Bildung', 'Soziales'] },
      { key: 'rv-12 d.B.', topics: ['Bildung'] },
      { key: 'a-5/A', topics: [] },
      { key: 'a-6/A' },
    ])).toEqual({
      options: [{ label: 'Bildung', count: 2 }, { label: 'Soziales', count: 1 }],
      untagged: 1,
      unknown: 1,
    })
  })
})

describe('bundTopicLinks', () => {
  const topics = openTopicsOf([{ key: 'a', topics: ['Bildung'] }, { key: 'b', topics: ['Bildung'] }, { key: 'c', topics: [] }])

  it('links each topic, „Noch ohne Thema" last, into the list under „Stellungnahme möglich"', () => {
    const links = bundTopicLinks(topics)
    expect(links.map((l) => [l.name, l.count])).toEqual([['Bildung', 2], ['Noch ohne Thema', 1]])
    expect(links[0]!.to).toEqual({ path: BUND_DRAFTS_PATH, query: { status: 'open', thema: 'Bildung' } })
    expect(links[1]!.to.query.thema).toBe('ohne')
    expect(links.every((l) => !l.current)).toBe(true)
  })

  it('says the number in words to a screen reader', () => {
    const links = bundTopicLinks(topics)
    expect(links[0]!.spoken).toBe('2 Einträge mit „Stellungnahme möglich“')
    expect(links[1]!.spoken).toBe('1 Eintrag mit „Stellungnahme möglich“')
  })
})

describe('openTopicsUnknownDe', () => {
  it('says the unknown ones, and nothing for none', () => {
    expect(openTopicsUnknownDe(0)).toBeNull()
    expect(openTopicsUnknownDe(2)).toBe('Gerade nicht abrufbar: das Thema von 2 Einträgen; sie fehlen in den Zahlen.')
  })
})

describe('stellungTopicsOf', () => {
  const me = (rows: MeTopics['rows'], named: string[] = [], available = true): MeTopics => ({ available, rows, named })
  const vorlagen = (topicRows: VorlagenAtTabs['topicRows']): VorlagenAtTabs => ({ tabs: { rv: [], parlament: [] }, unread: 0, topicRows })
  const antrag = (citation: string, topics?: string[]): AntragRow => ({
    gp: 'XXVIII', inr: Number.parseInt(citation, 10), citation, title: 't', date: '2026-12-01', parliamentUrl: '', state: 'open',
    bgbl: null, mergedWith: null, statementCount: 0, statementCountState: 'ok', ...(topics ? { topics } : {}),
  })
  const antraege = (items: AntragRow[]): OpenAntraege => ({ items, notes: [] })
  const ready = <T>(data: T) => ({ state: 'ready' as const, data })

  it('counts a draft open at two stations once, and leaves out an Antrag a draft names', () => {
    const t = stellungTopicsOf({
      begutachtung: ready(me([{ key: 'me-XXVIII-170', topics: ['Soziales'] }])),
      meRv: ready(me([{ key: 'me-XXVIII-170', topics: ['Soziales'] }])),
      meParlament: ready(me([{ key: 'me-XXVIII-2', topics: ['Bildung'] }], ['416/A'])),
      vorlagen: ready(vorlagen([{ key: 'rv-802 d.B.', topics: ['Soziales'] }])),
      antraege: ready(antraege([antrag('416/A', ['Bildung']), antrag('1239/A', ['Klima, Umwelt und Energie'])])),
    })
    expect(t).toEqual({
      status: 'ready',
      topics: {
        options: [{ label: 'Bildung', count: 1 }, { label: 'Klima, Umwelt und Energie', count: 1 }, { label: 'Soziales', count: 2 }],
        untagged: 0,
        unknown: 0,
      },
      gaps: [],
    })
  })

  it('waits while any source is on its way', () => {
    const loading = { state: 'loading' as const, data: null }
    expect(stellungTopicsOf({ begutachtung: ready(me([])), meRv: ready(me([])), meParlament: ready(me([])), vorlagen: loading, antraege: ready(antraege([])) }))
      .toEqual({ status: 'loading' })
  })

  it('names what failed, and Ministerialentwürfe without their topics, so a number too low is never the whole', () => {
    const failed = { state: 'failed' as const, data: null }
    const t = stellungTopicsOf({
      begutachtung: ready(me([{ key: 'me-XXVIII-1', topics: ['Bildung'] }], [], false)),
      meRv: ready(me([])),
      meParlament: failed,
      vorlagen: failed,
      antraege: ready(antraege([antrag('5/A', ['Bildung'])])),
    })
    expect(t.status === 'ready' && t.topics.options).toEqual([{ label: 'Bildung', count: 1 }])
    expect(t.status === 'ready' && t.gaps).toEqual([
      'Gerade nicht abrufbar: die Ministerialentwürfe im Parlament und die Vorlagen; sie fehlen in den Zahlen.',
      'Gerade nicht abrufbar: die Themen der Ministerialentwürfe; sie fehlen in den Zahlen.',
    ])
  })
})
