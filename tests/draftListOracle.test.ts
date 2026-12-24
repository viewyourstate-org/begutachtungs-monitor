/**
 * The draft list's oracle (22.12.2026): what `useDraftList` makes of a
 * filter state today, frozen before its row selection and gap sentences
 * move into a pure function in `shared/` that the page and the feed both
 * call. Every later step is held against this file: a difference is either
 * a bug of the move or a change that names its reason.
 *
 * The composable runs as the page wires it (`DraftListView`:
 * `useDraftFilters` over the address, then `useDraftList`), with real Vue
 * reactivity and the Nuxt auto-imports stubbed: `useRoute` carries the
 * case's address, `useFetch` and `useLateFetch` answer from a fake server
 * over a small data set with every row kind
 * (`tests/helpers/draftListFixtures.ts`). A request is made, and answered,
 * only while its `enabled` holds, and again when its query changes — the
 * part of `useFetch`'s key semantics the list relies on (`fetchKey`).
 *
 * Per case it freezes: the requests the list makes (the feed must skip
 * exactly the ones the page skips), the ordered rows, every note and gap
 * sentence the composable returns, the count line, and what the
 * coherence watches write back into the filters and the address.
 *
 * The fake server answers with the motions of every Landtag that has a
 * reader, Salzburg's and Wien's among them, so the list is held to the whole
 * feature; `closedSources.ts`, which takes registers out, is stood in as
 * empty. What the list says of a register that is not read is held in
 * `tests/listRows.test.ts` and `tests/closedSources.test.ts` (24.12.2026).
 *
 * `ORACLE_UPDATE=1 pnpm vitest run tests/draftListOracle.test.ts` writes
 * `tests/fixtures/draftListOracle.json`; every other run compares with it.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { computed, effectScope, nextTick, reactive, ref, shallowRef, toValue, watch, watchEffect, type Ref } from 'vue'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { LAND_CODES } from '../shared/utils/laender'
import { DRAFT_STATION_ORDER } from '../shared/utils/draftStations'
import type { DraftStation, DraftStatus, LandCode } from '../shared/types'
import type { ListSources } from '../shared/utils/draftList/requests'
import type { RouteFilter } from '../shared/utils/draftList/view'
import { applyWish, listFiltersOfQuery, openUnavailableAt } from '../shared/utils/draftList/pageFilters'
import { type DataState, DATA_STATES, answerOf } from './helpers/draftListFixtures'

const FROZEN = new URL('./fixtures/draftListOracle.json', import.meta.url)
const UPDATE = process.env.ORACLE_UPDATE === '1'
/** „Today" for every case: the Frist states, the running period and the span's open end read it. */
const NOW = new Date('2026-12-20T10:00:00+01:00')

/* ------------------------------------------------------------------ *
 * The Nuxt side, stubbed
 * ------------------------------------------------------------------ */

interface Fetch {
  url: string
  query: () => Record<string, unknown>
  on: () => boolean
  data: Ref<unknown>
  error: Ref<unknown>
  status: Ref<'idle' | 'pending' | 'success' | 'error'>
  /** What was last asked: on/off, URL and query (`fetchKey`'s parts). */
  asked?: string
}

/** One case's world: the fetches registered, the address, the lifecycle hooks. */
const world = {
  fetches: [] as Fetch[],
  route: reactive({ query: {} as Record<string, unknown> }),
  replaced: [] as Record<string, unknown>[],
  /** Every request made, in order: at registration (Nuxt executes there) and on each key change. */
  made: [] as string[],
  /** What the sources answer in this case. */
  data: 'ok' as DataState,
  mounted: [] as (() => void)[],
  unmounted: [] as (() => void)[],
}

/* The query as the request sends it: keys sorted, `undefined` dropped (`fetchKey`). */
function sentQuery(q: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(q).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)))
}

function register(url: string, query: () => Record<string, unknown>, on: () => boolean) {
  const f: Fetch = { url, query, on, data: shallowRef(undefined), error: shallowRef(null), status: ref('idle') }
  world.fetches.push(f)
  if (on()) world.made.push(`${url} ${JSON.stringify(sentQuery(query()))}`)
  /* Asked again (the list's retries after a `pending` or `unread` answer): the same source, the same answer. */
  const refresh = async () => {
    if (f.on()) deliver(f, sentQuery(f.query()))
  }
  return { data: f.data, error: f.error, status: f.status, pending: computed(() => f.status.value === 'pending'), refresh, execute: refresh }
}

vi.mock('../shared/utils/closedSources', () => ({ CLOSED_SOURCES: [], isClosedUrl: () => false, isClosedSource: () => false }))

vi.stubGlobal('computed', computed)
vi.stubGlobal('ref', ref)
vi.stubGlobal('shallowRef', shallowRef)
vi.stubGlobal('reactive', reactive)
vi.stubGlobal('watch', watch)
vi.stubGlobal('watchEffect', watchEffect)
vi.stubGlobal('toValue', toValue)
vi.stubGlobal('nextTick', nextTick)
vi.stubGlobal('onMounted', (fn: () => void) => world.mounted.push(fn))
vi.stubGlobal('onUnmounted', (fn: () => void) => world.unmounted.push(fn))
vi.stubGlobal('useRoute', () => world.route)
vi.stubGlobal('useRouter', () => ({ replace: (to: { query: Record<string, unknown> }) => { world.replaced.push(to.query) } }))
vi.stubGlobal('useFetch', (url: string, opts: { query?: unknown; enabled?: unknown }) =>
  register(url, () => (toValue(opts.query) as Record<string, unknown> | undefined) ?? {}, () => (opts.enabled === undefined ? true : Boolean(toValue(opts.enabled)))))
vi.mock('~/composables/useLateFetch', () => ({
  useLateFetch: (url: string, query: () => Record<string, unknown>, options: { wanted?: Ref<boolean> }) =>
    register(url, query, () => options.wanted?.value ?? true),
}))

/* Imported by a computed path: the composables lean on Nuxt's auto-imports,
 * which the tools' typecheck (`tsconfig.tools.json`) does not declare, so a
 * literal import would pull the app into that program. */
const COMPOSABLES = '../app/composables/'
type Composable = (...args: unknown[]) => Record<string, unknown>
const { useDraftHalves } = (await import(/* @vite-ignore */ `${COMPOSABLES}useDraftHalves`)) as { useDraftHalves: Composable }
const { useDraftFilters } = (await import(/* @vite-ignore */ `${COMPOSABLES}useDraftFilters`)) as { useDraftFilters: Composable }
const { useDraftList } = (await import(/* @vite-ignore */ `${COMPOSABLES}useDraftList`)) as { useDraftList: Composable }
vi.stubGlobal('useDraftHalves', useDraftHalves)

/* ------------------------------------------------------------------ *
 * The matrix
 * ------------------------------------------------------------------ */

type ListKind = 'bund' | 'sbg' | 'laender'
type Query = Record<string, string | string[]>
interface Case { id: string; list: ListKind; query: Query; data: DataState }

const LISTS: Record<ListKind, { bund: boolean; laender: LandCode[] }> = {
  bund: { bund: true, laender: [] },
  sbg: { bund: false, laender: ['sbg'] },
  laender: { bund: false, laender: [...LAND_CODES] },
}

/* Each dimension's values, the default first. An address value as the page reads it. */
const DIMS: Record<string, (string | string[])[]> = {
  status: ['', 'open', 'closed'],
  station: ['', ...DRAFT_STATION_ORDER],
  norm: ['', 'gesetz', 'verordnung', 'staatsvertrag', 'andere'],
  begutachtung: ['', 'mit', 'ohne', 'unzugeordnet'],
  wer: [[], ['ministerien'], ['klubs'], ['ausschuesse'], ['ministerien', 'klubs'], ['klubs', 'ausschuesse'], ['ministerien', 'klubs', 'ausschuesse']],
  ministry: ['', 'BMF', 'BMJ'],
  eu: ['', 'umsetzung'],
  thema: [[], ['Budget und Finanzen'], ['Gesundheit und Ernährung', 'Soziales'], ['ohne']],
  eingebracht: ['', 'NEOS,ÖVP,SPÖ', 'FPÖ', 'ohne'],
  nachher: ['', 'neu', 'geaendert', 'unveraendert'],
  q: ['', 'gesetz', 'Salzburger', '1200/A'],
  span: ['', 'gp=XXVII', 'von=2026-09-01&bis=2026-12-15', 'von=2026-11-01', 'landtag=sbg-16'],
  sort: ['', 'sort=stellungnahmen', 'umgekehrt'],
}
const FACETS = ['norm', 'begutachtung', 'wer'] as const
const OTHERS = Object.keys(DIMS).filter((d) => !(FACETS as readonly string[]).includes(d))

/* The address a choice of values is: as a link carries it. */
function addressOf(values: Record<string, string | string[]>): Query {
  const q: Query = {}
  for (const [dim, v] of Object.entries(values)) {
    if (!v.length) continue
    if (dim === 'span' || dim === 'sort') {
      if (v === 'umgekehrt') { q.reversed = '1'; continue }
      for (const pair of String(v).split('&')) {
        const [k, val] = pair.split('=') as [string, string]
        q[k] = val
      }
      continue
    }
    /* One value of a repeated parameter arrives as a string, as the router gives it. */
    q[dim] = Array.isArray(v) && v.length === 1 ? v[0]! : v
  }
  return q
}

/* A seeded generator, so the matrix is the same on every machine. */
function lcg(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

function buildCases(): Case[] {
  const cases: Case[] = []
  const add = (list: ListKind, values: Record<string, string | string[]>, data: DataState) => {
    const query = addressOf(values)
    const id = `${list} ${data} ${new URLSearchParams(Object.entries(query).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, x]) : [[k, v]]))).toString() || '(default)'}`
    if (!cases.some((c) => c.id === id)) cases.push({ id, list, query, data })
  }
  const lists: ListKind[] = ['bund', 'sbg', 'laender']

  /* A: every value of every dimension alone, on each list, the sources answering. */
  for (const list of lists) {
    add(list, {}, 'ok')
    for (const [dim, values] of Object.entries(DIMS)) for (const v of values.slice(1)) add(list, { [dim]: v }, 'ok')
  }
  /* B: every data state, on each list, in the default view and in four that lean on late answers. */
  const LEANING: Record<string, string | string[]>[] = [{}, { begutachtung: 'ohne' }, { station: 'bgbl', status: 'closed' }, { status: 'open' }, { norm: 'gesetz', wer: ['klubs'] }]
  for (const list of lists) for (const data of DATA_STATES) for (const values of LEANING) add(list, values, data)
  /* D: the rules that tie two controls, each on every list. */
  const TIED: Record<string, string | string[]>[] = [
    { status: 'open', station: 'bgbl' }, // „Stellungnahme möglich" steps back at the Bundesgesetzblatt (`applyWish`)
    { begutachtung: 'ohne', ministry: 'BMF' }, // no Ministerium under „Ohne Entwurf" (`coherentFilters`)
    { begutachtung: 'ohne', thema: ['Soziales'] },
    { norm: 'verordnung', station: 'parlament' }, // `stationConflict`
    { norm: 'verordnung', wer: ['klubs'], eingebracht: 'FPÖ' }, // a norm that is no law drops the route and its value
    { wer: ['klubs'], eingebracht: 'NEOS,ÖVP,SPÖ', nachher: 'neu' },
    { wer: ['ministerien', 'klubs'], ministry: 'BMF', eingebracht: 'FPÖ' },
    { eu: 'umsetzung', nachher: 'neu' },
    { eu: 'umsetzung', thema: ['Gesundheit und Ernährung'] },
    { thema: ['ohne'], q: 'gesetz' },
    { q: 'oekostrom' },
    { q: 'Klimaschutzgesetz' },
    { gp: 'XXVII', begutachtung: 'ohne' },
    { von: '2026-12-01', bis: '2026-12-31' },
    { von: '2024-09-01', bis: '2024-11-30' }, // a span over the Periodenwechsel
  ]
  for (const list of lists) for (const values of TIED) add(list, values, 'ok')
  /* C: the facet trio in full (norm × Entwurf × Eingebracht von, which covers
   * every pair), the list turning with the index; the other dimensions
   * drawn, each kept at its default about half the time, and the data state
   * `ok` half the time. */
  const next = lcg(20261220)
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(next() * xs.length)]!
  let i = 0
  for (const norm of DIMS.norm!) for (const begutachtung of DIMS.begutachtung!) for (const wer of DIMS.wer!) {
    const values: Record<string, string | string[]> = { norm, begutachtung, wer }
    for (const dim of OTHERS) if (next() < 0.45) values[dim] = pick(DIMS[dim]!.slice(1))
    add(lists[i % 3]!, values, next() < 0.5 ? 'ok' : pick(DATA_STATES))
    i++
  }
  return cases
}

/* ------------------------------------------------------------------ *
 * One case
 * ------------------------------------------------------------------ */

async function flush(): Promise<void> {
  for (let i = 0; i < 4; i++) await nextTick()
}

/** The request that carries the page: `useDraftHalves`' lead half (`lead`). */
function leadOf(): string | null {
  for (const url of ['/api/drafts', '/api/ris-drafts', '/api/laender']) if (world.fetches.find((f) => f.url === url)?.on()) return url
  return null
}

/* One request and its answer. */
function deliver(f: Fetch, query: Record<string, unknown>, lead: string | null = leadOf()): void {
  world.made.push(`${f.url} ${JSON.stringify(query)}`)
  const answer = answerOf(f.url, query, world.data, lead)
  f.data.value = answer.kind === 'data' ? structuredClone(answer.data) : undefined
  f.error.value = answer.kind === 'error' ? new Error(`${f.url} failed`) : null
  f.status.value = answer.kind === 'data' ? 'success' : answer.kind === 'error' ? 'error' : 'pending'
}

/**
 * Asks and answers until nothing changes: every fetch whose on/off state
 * or query changed is asked again, as a key change in Nuxt is. A switched-
 * off fetch holds no answer (a new entry under its off key).
 */
async function settle(): Promise<void> {
  for (let round = 0; round < 40; round++) {
    await flush()
    let changed = false
    const lead = leadOf()
    for (const f of world.fetches) {
      const on = f.on()
      const query = sentQuery(f.query())
      const asked = `${on ? 'on' : 'off'} ${f.url} ${JSON.stringify(query)}`
      if (asked === f.asked) continue
      f.asked = asked
      changed = true
      if (!on) {
        f.data.value = undefined
        f.error.value = null
        f.status.value = 'idle'
        continue
      }
      deliver(f, query, lead)
    }
    if (!changed) return
  }
  throw new Error('the list did not settle within 40 rounds')
}

/**
 * What `DraftListView` does to the filters between `useDraftFilters` and
 * `useDraftList`, by the page's own shared steps (`pageFilters.ts`): once,
 * the filters it settles on for the address it arrived with
 * (`listFiltersOfQuery`: the wish „Stellungnahme möglich" applied, and on a
 * list without the Bund „Ministerium", „Themen", „Eingebracht von" with the
 * kind each only implied and the order by Stellungnahmen dropped); then
 * `applyWish` on every change of the tab. The feed calls the same, so the
 * page and the feed cannot part here.
 */
function pageSteps(filters: Record<string, unknown>, sources: ListSources): void {
  const f = filters as Record<string, Ref<unknown>>
  const wantsOpen = f.statusFilter!.value === 'open'
  watch(() => openUnavailableAt(f.stations!.value as DraftStation[]), () => {
    f.statusFilter!.value = applyWish(f.statusFilter!.value as DraftStatus, wantsOpen, f.stations!.value as DraftStation[])
  }, { immediate: true })
  const settled = listFiltersOfQuery(world.route.query, sources)
  f.statusFilter!.value = settled.status
  if (settled.weg.length !== (f.weg!.value as RouteFilter[]).length) f.weg!.value = settled.weg
  f.ministry!.value = settled.ministry
  if (settled.thema.length !== (f.thema!.value as string[]).length) f.thema!.value = settled.thema
  f.eingebracht!.value = settled.eingebracht
  f.sort!.value = settled.sort
  f.reversed!.value = settled.reversed
}

const FILTER_KEYS = ['statusFilter', 'norm', 'gp', 'landtag', 'von', 'bis', 'ministry', 'q', 'qDebounced', 'sort', 'reversed', 'stations', 'eu', 'begutachtung', 'weg', 'thema', 'eingebracht', 'nachher'] as const

/* A value as frozen: refs read, empty values left out by the caller. */
const plain = (v: unknown): unknown => JSON.parse(JSON.stringify(toValue(v) ?? null))
const isEmpty = (v: unknown) => v === null || v === false || v === '' || v === 0 || (Array.isArray(v) && !v.length) || (typeof v === 'object' && v !== null && !Array.isArray(v) && !Object.keys(v).length)

/* What the composable says above, beside and under the rows: every gap
 * sentence (`gaps`, one ordered list since 22.12.2026, `listNotesOf`), the
 * states beside them and every count it returns. The menus and the facet state ride along, since the
 * notes are read against them. */
const SAID = [
  'gaps', 'topicsUnavailable',
  'landLawsBeyondReach', 'ohneSilentLaender', 'lawsUnreadable',
  'euUnavailable', 'stationConflict', 'stationsUnavailable', 'chainUnlinkedPeriod', 'carriedOverFrom', 'unreadStageCount',
  'nothingReadable', 'laenderFailed', 'listedUnreadableLaender', 'unreadableLaender', 'unreadableLandLaws',
  'countLabel', 'countPending', 'countSummary', 'visibleKinds', 'latePending', 'listPending', 'gateStatus',
  'afterMovingAsOf', 'pastSpan', 'bundGpInView', 'selectedGp', 'othersInView',
  'chosenView', 'appliedView', 'appliedMovers', 'appliedAfterMoving', 'standing', 'applyingLaender',
] as const

interface Frozen {
  requests: string[]
  rows: string[]
  said: Record<string, unknown>
  writeBack: { filters?: Record<string, unknown>; address?: Record<string, unknown> | null }
}

async function run(c: Case): Promise<Frozen> {
  world.fetches = []
  world.replaced = []
  world.mounted = []
  world.unmounted = []
  world.made = []
  world.data = c.data
  world.route.query = { ...c.query }
  const sources = { bund: ref(LISTS[c.list].bund), laender: ref([...LISTS[c.list].laender]) }
  const scope = effectScope()
  try {
    const { filters, list, initial } = scope.run(() => {
      const filters = useDraftFilters(sources)
      /* What the address says, before anything writes back. */
      const initial = Object.fromEntries(FILTER_KEYS.map((k) => [k, plain(filters[k])]))
      pageSteps(filters, { bund: sources.bund.value, laender: sources.laender.value })
      return { filters, initial, list: useDraftList(filters, sources) }
    })!
    for (const fn of world.mounted) fn()
    await settle()
    /* The list's bounded retries (a `pending` or `unread` answer is asked
     * again up to six times, 20 s or 60 s apart): run out, so the frozen
     * state is the one the page reaches, not its first moments. */
    await vi.advanceTimersByTimeAsync(30 * 60_000)
    await settle()
    /* Every row must be drawable: the adapter runs over each (`viewOfRow`). */
    expect(() => toValue(list.entries)).not.toThrow()
    const rows = (toValue(list.rows) as { kind: string; key: string; law?: unknown; antrag?: unknown }[])
      .map((r) => `${r.kind}:${r.key}${r.kind === 'antrag' && r.law ? ' +law' : ''}${r.kind === 'law' && r.antrag ? ' +antrag' : ''}`)
    const said: Record<string, unknown> = {}
    for (const k of SAID) {
      const v = plain(list[k])
      if (!isEmpty(v)) said[k] = v
    }
    const unavailable = Object.fromEntries(Object.entries(plain(list.sourceUnavailable) as Record<string, string | null>).filter(([, v]) => v))
    if (!isEmpty(unavailable)) said.sourceUnavailable = unavailable
    const filtersNow = Object.fromEntries(FILTER_KEYS.map((k) => [k, plain(filters[k])]))
    const changedFilters = Object.fromEntries(FILTER_KEYS.filter((k) => JSON.stringify(filtersNow[k]) !== JSON.stringify(initial[k])).map((k) => [k, filtersNow[k]]))
    const finalRequests = world.fetches.filter((f) => f.on()).map((f) => `${f.url} ${JSON.stringify(sentQuery(f.query()))}`).sort()
    const transient = [...new Set(world.made)].filter((r) => !finalRequests.includes(r))
    return {
      requests: [...finalRequests, ...transient.map((r) => `(dropped) ${r}`)],
      rows,
      said,
      writeBack: {
        ...(isEmpty(changedFilters) ? {} : { filters: changedFilters }),
        ...(world.replaced.length ? { address: world.replaced.at(-1)! } : {}),
      },
    }
  } finally {
    for (const fn of world.unmounted) fn()
    scope.stop()
  }
}

/* ------------------------------------------------------------------ *
 * Freeze or compare
 * ------------------------------------------------------------------ */

const CASES = buildCases()
const frozen: Record<string, Frozen> = !UPDATE && existsSync(FROZEN) ? JSON.parse(readFileSync(FROZEN, 'utf8')) : {}
const results: Record<string, Frozen> = {}

describe('useDraftList — the oracle frozen before the rows move to shared/', () => {
  it('has a frozen answer for every case and no stale one', () => {
    if (UPDATE) return
    expect(Object.keys(frozen).sort()).toEqual(CASES.map((c) => c.id).sort())
  })

  it.each(CASES.map((c) => [c.id, c] as const))('%s', async (_id, c) => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] })
    vi.setSystemTime(NOW)
    try {
      const got = await run(c)
      results[c.id] = got
      if (!UPDATE) expect(got).toEqual(frozen[c.id])
    } finally {
      vi.useRealTimers()
    }
  })

  afterAll(() => {
    if (!UPDATE) return
    const ordered = Object.fromEntries(CASES.map((c) => [c.id, results[c.id]]))
    writeFileSync(FROZEN, `${JSON.stringify(ordered, null, 1)}\n`)
  })
})
