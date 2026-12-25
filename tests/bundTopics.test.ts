import { describe, expect, it } from 'vitest'
import { bundTopicLinks, openTopicsOf, openTopicsUnknownDe, topicMenuOf } from '../app/utils/topics'
import { meAtTabOf, stellungTopicsOf, type MeTopics, type OpenAntraege, type VorlagenAtTabs } from '../app/utils/levelPages'
import { antraegeAtStations } from '../app/utils/draftFilters'
import { topicMatches } from '../shared/utils/topics'
import { draftSummary } from './helpers/builders'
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
    expect(openTopicsUnknownDe(2)).toBe('Gerade nicht abrufbar: das Thema von 2 Einträgen, die deshalb in den Zahlen fehlen.')
    expect(openTopicsUnknownDe(1)).toBe('Gerade nicht abrufbar: das Thema eines Eintrags, der deshalb in den Zahlen fehlt.')
  })
})

describe('stellungTopicsOf', () => {
  const me = (rows: MeTopics['rows'], named: string[] = [], available = true): MeTopics => ({ available, rows, named })
  const vorlagen = (topicRows: VorlagenAtTabs['topicRows'], unread = 0): VorlagenAtTabs => ({ tabs: { rv: [], parlament: [] }, unread, topicRows, committees: [] })
  const antrag = (citation: string, topics?: string[]): AntragRow => ({
    kind: 'initiativantrag', gp: 'XXVIII', inr: Number.parseInt(citation, 10), citation, title: 't', date: '2026-12-01', parliamentUrl: '', state: 'open',
    bgbl: null, mergedWith: null, statementCount: 0, statementCountState: 'ok', moverClubs: ['ÖVP'], ...(topics ? { topics } : {}),
  })
  const antraege = (items: AntragRow[]): OpenAntraege => ({ gp: 'XXVIII', items, notes: [], promulgated: [], decided: [], bgblUnread: false, committeeMotionsUnread: false, afterMovingMeasured: null })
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
      'Gerade nicht abrufbar: die Ministerialentwürfe im Parlament und die Vorlagen, die deshalb in den Zahlen fehlen.',
      'Gerade nicht abrufbar: die Themen der Ministerialentwürfe, die deshalb in den Zahlen fehlen.',
    ])
  })

  it('names the Vorlagen that could not be read, which no chip holds', () => {
    const t = stellungTopicsOf({
      begutachtung: ready(me([])),
      meRv: ready(me([])),
      meParlament: ready(me([])),
      vorlagen: ready(vorlagen([{ key: 'rv-1 d.B.', topics: ['Bildung'] }], 2)),
      antraege: ready(antraege([])),
    })
    expect(t.status === 'ready' && t.gaps).toEqual(['Gerade nicht abrufbar: ob eine Stellungnahme möglich ist, bei 2 Vorlagen, die deshalb in den Zahlen fehlen.'])
  })

  it('counts under a topic the Anträge the list shows under it: one a draft of another topic names stays out of both', () => {
    // 2/ME („Bildung") went on as 416/A („Verkehr"). The list leaves 416/A
    // out under every topic, judged against every draft before the topic
    // cuts them, so the chip „Verkehr" must leave it out too.
    const drafts = [draftSummary({ inr: 2, active: false, topics: ['Bildung'], chain: { motionCitation: '416/A' } as never })]
    const items = [antrag('416/A', ['Verkehr']), antrag('500/A', ['Verkehr'])]
    const t = stellungTopicsOf({
      begutachtung: ready(me([])),
      meRv: ready(me([])),
      meParlament: ready(meAtTabOf({ items: drafts, topicsAvailable: true }).topics),
      vorlagen: ready(vorlagen([])),
      antraege: ready(antraege(items)),
    })
    const chip = t.status === 'ready' ? t.topics.options.find((o) => o.label === 'Verkehr')?.count : null
    const listed = antraegeAtStations(items, [], 'open', drafts).filter((a) => topicMatches(a.topics, ['Verkehr']))
    expect(listed.map((a) => a.citation)).toEqual(['500/A'])
    expect(chip).toBe(listed.length)
  })
})

describe('topicMenuOf', () => {
  it('adds the other rows\' labels the drafts lack, once, and counts their untagged rows', () => {
    expect(topicMenuOf([{ label: 'Bildung', count: 3 }], 1, [
      { topics: ['Bildung', 'Budget und Finanzen'] },
      { topics: ['Budget und Finanzen'] },
      { topics: [] },
      {},
    ])).toEqual({
      options: [{ label: 'Bildung', count: 3 }, { label: 'Budget und Finanzen', count: 0 }],
      untagged: 2,
    })
  })
})
