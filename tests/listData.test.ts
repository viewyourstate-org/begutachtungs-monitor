/**
 * `listDataFor` (22.12.2026): the filtered feed asks the sources what the
 * page asks them. Every case of the draft list's oracle
 * (`tests/fixtures/draftListOracle.json`, which runs the page's own
 * composables) recorded the requests the page made: those it settled on,
 * and those it made before a write-back dropped them („(dropped)"). Here the
 * endpoints' functions are stubbed with the oracle's fake server
 * (`answerOf`), and the address goes through `listFiltersOfQuery` and
 * `listDataFor` as the feed's will.
 *
 * Asserted per case: the requests the feed settles on are the page's, no
 * request is asked that the page did not ask, none is asked twice, a
 * failing source is `failed`, and the rows are the page's. The oracle's
 * `late` cases are left out: there the page holds a source as „loading",
 * which the server never does (a read past its budget is `failed`, below).
 */
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { LandCode } from '../shared/types'
import { LAND_CODES } from '../shared/utils/laender'
import { listFiltersOfQuery } from '../shared/utils/draftList/pageFilters'
import { type ListRequestSet, listRequestsOf } from '../shared/utils/draftList/requests'
import { type ListAnswerFunctions, listDataFor } from '../server/utils/lists/listData'
import { answerOf, type DataState } from './helpers/draftListFixtures'

const NOW = new Date('2026-12-20T10:00:00+01:00')

const LISTS: Record<string, { bund: boolean; laender: LandCode[] }> = {
  bund: { bund: true, laender: [] },
  sbg: { bund: false, laender: ['sbg'] },
  laender: { bund: false, laender: [...LAND_CODES] },
}

const URLS: Record<keyof ListRequestSet, string> = {
  drafts: '/api/drafts',
  ris: '/api/ris-drafts',
  laender: '/api/laender',
  vorlagen: '/api/dashboard/zweite-runde',
  bundLaws: '/api/bundesgesetze',
  landLaws: '/api/laender/gesetze',
  landAntraege: '/api/laender/antraege',
  antraege: '/api/antraege',
  treaties: '/api/staatsvertraege',
}
const NAMES = Object.keys(URLS) as (keyof ListRequestSet)[]

/** A request as the oracle writes it: the URL and the query, keys sorted, `undefined` dropped. */
function requestOf(name: keyof ListRequestSet, query: Record<string, unknown>): string {
  const sorted = Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)))
  return `${URLS[name]} ${JSON.stringify(sorted)}`
}

function caseOf(id: string): { list: string; data: DataState; query: Record<string, string | string[]> } {
  const [list, data, rest] = id.split(/ (?=\S)/) as [string, DataState, string]
  const query: Record<string, string | string[]> = {}
  if (rest !== '(default)') {
    const params = new URLSearchParams(rest)
    for (const key of new Set(params.keys())) {
      const all = params.getAll(key)
      query[key] = all.length === 1 ? all[0]! : all
    }
  }
  return { list, data, query }
}

/** The endpoints' functions, answered by the oracle's fake server; every call recorded. */
function stubbedAnswers(data: DataState, asked: string[]): ListAnswerFunctions {
  return Object.fromEntries(NAMES.map((name) => [name, (query: Record<string, unknown>) => {
    asked.push(requestOf(name, query))
    const a = answerOf(URLS[name], JSON.parse(JSON.stringify(query)) as Record<string, unknown>, data, null)
    if (a.kind === 'data') return Promise.resolve(structuredClone(a.data))
    if (a.kind === 'error') return Promise.reject(new Error('upstream'))
    return new Promise(() => {})
  }])) as unknown as ListAnswerFunctions
}

const frozen = JSON.parse(readFileSync(new URL('./fixtures/draftListOracle.json', import.meta.url), 'utf8')) as Record<string, { requests: string[]; rows: string[] }>
const rowIdOf = (r: { kind: string; key: string; law?: unknown; antrag?: unknown }) =>
  `${r.kind}:${r.key}${r.kind === 'antrag' && r.law ? ' +law' : ''}${r.kind === 'law' && r.antrag ? ' +antrag' : ''}`
const cases = Object.keys(frozen).filter((id) => caseOf(id).data !== 'late')

describe('listDataFor — the feed asks what the page asks', () => {
  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
  })
  afterAll(() => vi.useRealTimers())

  it('covers the oracle', () => {
    expect(cases.length).toBeGreaterThan(300)
  })

  it.each(cases.map((id) => [id]))('%s', async (id) => {
    const { list, data, query } = caseOf(id)
    const sources = LISTS[list]!
    const asked: string[] = []
    const result = await listDataFor(listFiltersOfQuery(query, sources), sources, stubbedAnswers(data, asked), { budgetMs: 1_000 })

    const recorded = frozen[id]!.requests
    const settled = recorded.filter((r) => !r.startsWith('(dropped) ')).sort()
    const everAsked = new Set(recorded.map((r) => r.replace(/^\(dropped\) /, '')))

    const requests = listRequestsOf(result.filters, sources)
    const feedSettled = NAMES.filter((n) => requests[n].wanted).map((n) => requestOf(n, requests[n].query as Record<string, unknown>)).sort()
    expect(feedSettled).toEqual(settled)
    for (const r of asked) expect(everAsked, r).toContain(r)
    expect(new Set(asked).size).toBe(asked.length)

    for (const name of NAMES) {
      const state = result.data[name].state
      expect(state).toBe(!requests[name].wanted ? 'off' : answerOf(URLS[name], {}, data, null).kind === 'error' ? 'failed' : 'ok')
    }
    expect(result.list.rows.map(rowIdOf)).toEqual(frozen[id]!.rows)
  })
})

describe('listDataFor — a source that does not answer', () => {
  it('is failed once its budget runs out, and the rest still answers', async () => {
    const sources = LISTS.bund!
    const answers = stubbedAnswers('ok', [])
    const hanging = { ...answers, ris: () => new Promise(() => {}) } as unknown as ListAnswerFunctions
    const result = await listDataFor(listFiltersOfQuery({}, sources), sources, hanging, { budgetMs: 20 })
    expect(result.data.ris.state).toBe('failed')
    expect(result.data.drafts.state).toBe('ok')
  })

  it('is failed where it throws a 404 or 400, as an endpoint would answer the page', async () => {
    const sources = LISTS.bund!
    const answers = stubbedAnswers('ok', [])
    const refusing = { ...answers, bundLaws: () => Promise.reject(Object.assign(new Error('Gesetzgebungsperiode nicht gefunden'), { statusCode: 404 })) } as unknown as ListAnswerFunctions
    const result = await listDataFor(listFiltersOfQuery({}, sources), sources, refusing)
    expect(result.data.bundLaws.state).toBe('failed')
  })
})
