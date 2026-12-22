/**
 * `listRowsOf` without the page (22.12.2026): an address read as the page
 * reads it, its requests asked once and answered by the oracle's fake
 * server, the rows taken from the pure function — and held against the
 * rows the page itself shows for the same case
 * (`tests/fixtures/draftListOracle.json`, which runs `useDraftList`). This
 * is the path the filtered feed takes, so a row the feed would carry and
 * the page would not, or the other way round, fails here.
 *
 * What the page does between the address and the list is done here by the
 * same shared steps: the span the calendar offers (`coherentSpan`,
 * `customSpanOf`), the kinds only a value ticked (`kindsOnlyImplied`), the
 * wish „Stellungnahme möglich" (`applyWish`), the Bund's controls on a list
 * of the Länder (`dropBundOnly`), and what the list writes back (`coherent`),
 * applied until nothing is left. The list's gap sentences likewise
 * (`listNotesOf`): the feed says the words, lead words and places the page
 * shows (the oracle's `gaps`).
 */
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { LandCode } from '../shared/types'
import { splitGap } from '../shared/utils/gaps'
import { LAND_CODES } from '../shared/utils/laender'
import { coherentSpan, customSpanOf, periodViewFor } from '../shared/utils/periodCalendar'
import { type DraftFilterValues, draftFiltersFromQuery, kindsOnlyImplied } from '../shared/utils/draftList/filters'
import type { RouteFilter } from '../shared/utils/draftList/view'
import { applyWish, dropBundOnly } from '../shared/utils/draftList/pageFilters'
import { type ListRequestSet, listRequestsOf } from '../shared/utils/draftList/requests'
import { type ListAnswer, type ListRowsData, listRowsOf } from '../shared/utils/draftList/rows'
import { listNotesOf } from '../shared/utils/draftList/listNotes'
import { answerOf, type DataState } from './helpers/draftListFixtures'

/** „Today" of the oracle: the span's open end reads it as the address is read. */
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

/* The query as the request sends it: keys sorted, `undefined` dropped (`fetchKey`). */
function sentQuery(q: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(q).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)))
}

/* A case's address from its id: `<list> <data> <query>`, a repeated parameter with one value as a string. */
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

/** The rows the feed's path gives for an address, and the filters it settled on. */
function feedRows(list: string, data: DataState, query: Record<string, string | string[]>) {
  const sources = LISTS[list]!
  /* As `useDraftFilters` reads the address. */
  const parsed = draftFiltersFromQuery(query)
  const range = customSpanOf(parsed.von, parsed.bis) ? { von: parsed.von, bis: parsed.bis } : { von: '', bis: '' }
  let f: DraftFilterValues = { ...parsed, ...coherentSpan(parsed, periodViewFor(sources.bund, sources.laender)), ...range }
  let impliedKinds: RouteFilter[] = kindsOnlyImplied(query)
  /* As `DraftListView` steps in before the list reads them. */
  f = { ...f, status: applyWish(f.status, f.status === 'open', f.stations) }
  f = { ...f, ...dropBundOnly(f, sources.bund, query) }
  for (let round = 0; round < 10; round++) {
    if (f.weg.length) impliedKinds = impliedKinds.filter((k) => f.weg.includes(k))
    else impliedKinds = []
    const filters = { ...f, impliedKinds }
    const requests = listRequestsOf(filters, sources)
    const lead = requests.drafts.wanted ? URLS.drafts : requests.ris.wanted ? URLS.ris : requests.laender.wanted ? URLS.laender : null
    const answers = Object.fromEntries((Object.keys(URLS) as (keyof ListRequestSet)[]).map((name): [string, ListAnswer<unknown>] => {
      if (!requests[name].wanted) return [name, { state: 'off' }]
      const a = answerOf(URLS[name], sentQuery(requests[name].query as Record<string, unknown>), data, lead)
      return [name, a.kind === 'data' ? { state: 'ok', value: structuredClone(a.data) } : a.kind === 'error' ? { state: 'failed' } : { state: 'loading' }]
    })) as unknown as ListRowsData
    const result = listRowsOf(filters, sources, answers)
    if (!Object.keys(result.coherent).length) return { result, notes: listNotesOf(result, filters, sources, answers), filters: f }
    f = { ...f, ...result.coherent }
  }
  throw new Error('the filters did not settle within 10 rounds')
}

const frozen = JSON.parse(readFileSync(new URL('./fixtures/draftListOracle.json', import.meta.url), 'utf8')) as Record<string, { rows: string[]; said: Record<string, unknown> }>
const rowIdOf = (r: { kind: string; key: string; law?: unknown; antrag?: unknown }) =>
  `${r.kind}:${r.key}${r.kind === 'antrag' && r.law ? ' +law' : ''}${r.kind === 'law' && r.antrag ? ' +antrag' : ''}`

describe('listRowsOf — the feed\'s path gives the page\'s rows', () => {
  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
  })
  afterAll(() => vi.useRealTimers())

  it.each(Object.keys(frozen).map((id) => [id]))('%s', (id) => {
    const { list, data, query } = caseOf(id)
    const { result } = feedRows(list, data, query)
    expect(result.rows.map(rowIdOf)).toEqual(frozen[id]!.rows)
    expect(result.visibleKinds).toEqual(frozen[id]!.said.visibleKinds ?? { drafts: 0, motions: 0, vorlagen: 0, treaties: 0, laws: 0 })
  })
})

describe('listNotesOf — the feed\'s path says the page\'s gap sentences', () => {
  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
  })
  afterAll(() => vi.useRealTimers())

  /* Every sentence, its lead word, its parts and its place, in the page's
   * order: what `useDraftList` exposes as `gaps` and the oracle froze. */
  it.each(Object.keys(frozen).map((id) => [id]))('%s', (id) => {
    const { list, data, query } = caseOf(id)
    const { notes } = feedRows(list, data, query)
    expect(JSON.parse(JSON.stringify(notes.gaps))).toEqual(frozen[id]!.said.gaps ?? [])
  })

  it('opens every sentence the page sets with a lead word with that word', () => {
    const all = Object.keys(frozen).flatMap((id) => {
      const { list, data, query } = caseOf(id)
      return feedRows(list, data, query).notes.gaps
    })
    for (const g of all) if (g.kind) expect(splitGap(g.text)?.kind).toBe(g.kind)
  })
})

describe('listRowsOf — what it reads', () => {
  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
  })
  afterAll(() => vi.useRealTimers())

  it('counts what is on its way as on its way, never as none', () => {
    const { result } = feedRows('bund', 'late', {})
    expect(result.latePending.length).toBeGreaterThan(0)
    expect(result.countInput.ris).toBe('pending')
  })

  it('writes back what it cannot hold: no Ministerium under „Ohne Entwurf"', () => {
    const { filters } = feedRows('bund', 'ok', { begutachtung: 'ohne', ministry: 'BMF' })
    expect(filters.ministry).toBe('')
    expect(filters.weg).toEqual([])
  })

  it('is the same for the same input: no clock between the answers and the rows', () => {
    const a = feedRows('bund', 'ok', { status: 'open' }).result.rows.map(rowIdOf)
    vi.setSystemTime(new Date('2027-03-01T10:00:00+01:00'))
    const b = feedRows('bund', 'ok', { status: 'open' }).result.rows.map(rowIdOf)
    vi.setSystemTime(NOW)
    expect(b).toEqual(a)
  })
})
