/**
 * The data of a list of drafts, read on the server as the page reads it
 * (22.12.2026): the filtered feed's half that asks the sources.
 *
 * The page decides its requests by `listRequestsOf` and fetches each wanted
 * one from its endpoint; this asks the same requests with the same queries
 * of the functions those endpoints are (`answers.ts`), so every answer is
 * the endpoint's own, from the same caches. A source the page skips for a
 * filter state is not asked here either.
 *
 * ONE DECISION WAITS FOR AN ANSWER: where „Ohne Entwurf" applies once the
 * laws have answered, the list writes the Ministerium (and the kind
 * „Ministerien" it only implied) out of its state (`coherent`), and the page
 * asks the RIS half again without it. Here the same loop runs: ask, read
 * the rows, apply what they write back, ask again what that changed — each
 * request asked at most once per call, by its name and query — until nothing
 * is written back (`tests/listRows.test.ts` runs the same loop on the
 * oracle's answers).
 *
 * Each read has a budget (`LIST_SOURCE_BUDGET_MS`); a read that misses it or
 * fails is `failed`, and the list then says „Gerade nicht abrufbar" as the
 * page does. A read past its budget runs on and fills its cache, so the next
 * poll finds it warm (`withinBudget`). The server never answers `loading`.
 *
 * Pure but for the time budget: the endpoints' functions come in as an
 * argument (`LIST_ANSWERS` in `answers.ts`), so a test runs the loop on
 * the oracle's answers without Nitro.
 */
import type { LandCode } from '#shared/types'
import { impliedKindsIn } from '#shared/utils/draftList/pageFilters'
import { type ListRequestSet, type ListSources, listRequestsOf } from '#shared/utils/draftList/requests'
import { type ListAnswer, type ListRows, type ListRowsData, type ListRowsFilters, listRowsOf } from '#shared/utils/draftList/rows'
import { withinBudget } from '../http/budget'

/**
 * How long one source may take before the list goes on without it: 15 s.
 * A feed reader waits longer than a page's render (2 s for the halves,
 * `useDraftHalves.ts`), and a source that misses this is cold: its read
 * goes on behind the answer and the next poll finds it warm. Below the
 * upstream client's own worst case for one read (8 s × 3 and the backoffs,
 * `upstream/fetch.ts`), so a stalled source does not hold the feed for it.
 */
export const LIST_SOURCE_BUDGET_MS = 15_000

/** How many times the loop may apply a write-back before it gives up: the page settles in one or two. */
const MAX_ROUNDS = 10

/** The query as the page's request sends it: `undefined` dropped (`fetchKey`, ofetch). */
function sentQuery(query: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined))
}

/** One request's identity: its name and its query, keys sorted. */
function requestKey(name: string, query: Record<string, unknown>): string {
  return `${name} ${JSON.stringify(Object.fromEntries(Object.entries(query).sort(([a], [b]) => (a < b ? -1 : 1))))}`
}

/** The answer each of a list's requests gets, by the request's name. */
export type ListAnswerValues = { [K in keyof ListRowsData]: Extract<ListRowsData[K], { state: 'ok' }>['value'] }

/** The functions that answer a list's requests, each to a query as the request carries it. */
export type ListAnswerFunctions = { [K in keyof ListRequestSet]: (query: Record<string, unknown>) => Promise<ListAnswerValues[K]> }

export interface ListData {
  /** The filters the list settled on: those given, with every write-back applied. */
  filters: ListRowsFilters
  /** The nine answers for those filters: `off` where the list does not ask, else `ok` or `failed`. */
  data: ListRowsData
  /** The rows `listRowsOf` reads from them, the write-back empty. */
  list: ListRows
}

/**
 * The data of a list for filters as the page holds them on arrival
 * (`listFiltersOfQuery`), on the server, from the endpoints' functions
 * (`LIST_ANSWERS`). `budgetMs` replaces the budget per source, for a test.
 */
export async function listDataFor(
  filters: ListRowsFilters,
  sources: { bund: boolean; laender: readonly LandCode[] },
  answers: ListAnswerFunctions,
  options: { budgetMs?: number } = {},
): Promise<ListData> {
  const budgetMs = options.budgetMs ?? LIST_SOURCE_BUDGET_MS
  const listSources: ListSources = sources
  const asked = new Map<string, Promise<ListAnswer<unknown>>>()

  const ask = (name: keyof ListRequestSet, query: Record<string, unknown>): Promise<ListAnswer<unknown>> => {
    const key = requestKey(name, query)
    let answer = asked.get(key)
    if (!answer) {
      const read = (answers[name] as (q: Record<string, unknown>) => Promise<unknown>)(query)
      answer = withinBudget(read, budgetMs).then((value): ListAnswer<unknown> => (value == null ? { state: 'failed' } : { state: 'ok', value }))
      asked.set(key, answer)
    }
    return answer
  }

  let f: ListRowsFilters = { ...filters, impliedKinds: filters.impliedKinds ?? [] }
  for (let round = 0; round < MAX_ROUNDS; round++) {
    f = { ...f, impliedKinds: impliedKindsIn(f.impliedKinds ?? [], f.weg) }
    const requests = listRequestsOf(f, listSources)
    const names = (Object.keys(requests) as (keyof ListRequestSet | 'basis')[]).filter((k): k is keyof ListRequestSet => k !== 'basis')
    const entries = await Promise.all(names.map(async (name): Promise<[string, ListAnswer<unknown>]> => {
      const request = requests[name]
      return [name, request.wanted ? await ask(name, sentQuery(request.query)) : { state: 'off' }]
    }))
    const data = Object.fromEntries(entries) as unknown as ListRowsData
    const list = listRowsOf(f, listSources, data)
    if (!Object.keys(list.coherent).length) return { filters: f, data, list }
    f = { ...f, ...list.coherent }
  }
  throw new Error(`listDataFor: the filters did not settle within ${MAX_ROUNDS} rounds`)
}
