import { join } from 'node:path'
import type { H3Event } from 'h3'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DraftChain, DraftsResponse, NamedInRv } from '../shared/types'
import { getCarryOverDrafts } from '../server/utils/parliament/carryOver'
import { draftSummary } from './helpers/builders'
import type { FakeEvent } from './helpers/nitroGlobals'

/**
 * `GET /api/drafts`: whether the „genannt" index was read
 * (`namedInRvAvailable`, 17.12.2026, `server/api/drafts/index.get.ts`).
 *
 * The index is read under the station map's brake and folds „not ready"
 * into null, after which every row looks as if no other draft's Vorlage
 * named it. The count of `/zahlen#entwuerfe` must tell that apart from
 * „asked, and none named", so the answer says which it was.
 *
 * The handler is executed, not read. The station map, the index and the
 * period are Nitro auto-imports, so they are globals here; the enrichments
 * the handler imports by path are mocked as modules and pass the rows on.
 * Imported by a computed path, as in `anliegenStatementsRoute.test.ts`,
 * because the handler names auto-imports the tools project does not
 * declare.
 */

vi.mock('../server/utils/parliament/carryOver', () => ({ getCarryOverDrafts: vi.fn(async () => []) }))
vi.mock('../server/utils/ris/fristStartService', () => ({
  readFristStartMap: vi.fn(() => ({})),
  withFristStart: vi.fn(async (rows: unknown) => rows),
}))
vi.mock('../server/utils/parliament/topicsService', () => ({
  readTopicsMap: vi.fn(() => ({ map: Promise.resolve(null) })),
  withTopics: vi.fn(async (rows: unknown) => rows),
}))
vi.mock('../server/utils/eu/euMapStore', () => ({ meKey: (gp: string, inr: number) => `${gp}/${inr}` }))

const ROUTE = join(import.meta.dirname, '..', 'server', 'api', 'drafts', 'index.get.ts')

type Handler = (event: H3Event) => Promise<DraftsResponse>

async function handler(): Promise<Handler> {
  const path: string = ROUTE
  return ((await import(/* @vite-ignore */ path)) as { default: Handler }).default
}

const request = (query: FakeEvent['__query'] = { gp: 'XXVIII' }) => ({ __query: query }) satisfies FakeEvent as unknown as H3Event

/** 44/ME closed without a Vorlage of its own; 54/ME's Vorlage names it. */
const NAMED = draftSummary({ inr: 44, citation: '44/ME' })
const LINKED = draftSummary({ inr: 54, citation: '54/ME' })
const CHAINS: Record<number, DraftChain> = {
  44: { station: 'begutachtung', rvCitation: null, rvDate: null, bgblNumber: null, filingOpen: false },
  54: { station: 'rv', rvCitation: '298 d.B.', rvDate: '2025-11-20', bgblNumber: null, filingOpen: false },
}
const INDEX: Record<number, NamedInRv> = {
  44: {
    rv: { gp: 'XXVIII', inr: 298, citation: '298 d.B.', url: '', date: '2025-11-20' },
    explanationsUrl: '',
    quote: '',
    daysAfterFrist: 28,
    linkedDrafts: [],
  },
}

const stationMap = vi.fn(async (): Promise<Record<number, DraftChain> | null> => CHAINS)
const antraege = vi.fn(async (): Promise<{ citation: string; moverClubs: string[] | null }[] | null> => [])
const namedIndex = vi.fn(async (): Promise<Record<number, NamedInRv> | null> => INDEX)

beforeEach(() => {
  vi.stubGlobal('defineEventHandler', (h: Handler) => h)
  vi.stubGlobal('getCurrentGp', async () => 'XXVIII')
  vi.stubGlobal('listAvailableGps', () => ['XXVIII'])
  vi.stubGlobal('getDraftsForGp', async () => ({ items: [NAMED, LINKED] }))
  vi.stubGlobal('reconcileActive', <T>(item: T) => item)
  // The budget is the identity: the reads below answer, or answer null.
  vi.stubGlobal('withinBudget', <T>(promise: Promise<T>) => promise)
  vi.stubGlobal('getStationMapForGp', stationMap)
  vi.stubGlobal('getRoutesReachForGp', async () => null)
  vi.stubGlobal('euMarkersForList', async () => null)
  vi.stubGlobal('namedInRvWithin', namedIndex)
  vi.stubGlobal('getAntraegeForGp', antraege)
  vi.stubGlobal('getGegenstand', async (_gp: string, _ityp: string, inr: number) => ({ content: { description: inr === 684 ? 'Bericht und Antrag des Budgetausschusses über den Entwurf eines Bundesgesetzes' : null } }))
  antraege.mockResolvedValue([{ citation: '1162/A', moverClubs: ['NEOS', 'ÖVP', 'SPÖ'] }])
  stationMap.mockResolvedValue(CHAINS)
  namedIndex.mockResolvedValue(INDEX)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('whether the „genannt" index was read', () => {
  it('says so when it was, and the named draft carries its Vorlage', async () => {
    const answer = await (await handler())(request())
    expect(answer.namedInRvAvailable).toBe(true)
    expect(answer.items.find((i) => i.inr === 44)?.chain?.namedInRvCitation).toBe('298 d.B.')
  })

  it('says not when the index was not ready: a row without a citation then proves nothing', async () => {
    namedIndex.mockResolvedValue(null)
    const answer = await (await handler())(request())
    expect(answer.stationsAvailable).toBe(true)
    expect(answer.namedInRvAvailable).toBe(false)
    expect(answer.items.find((i) => i.inr === 44)?.chain?.namedInRvCitation).toBeUndefined()
  })

  it('says not when the station map was not read: the index is applied to no row', async () => {
    stationMap.mockResolvedValue(null)
    const answer = await (await handler())(request())
    expect(answer.stationsAvailable).toBe(false)
    expect(answer.namedInRvAvailable).toBe(false)
  })
})

/* A draft whose text came as an Initiativantrag names who moved it, and the
 * endpoint's `q` finds it by what the row prints (18.12.2026). */
describe('the Klubs of the Antrag a draft\'s text came as', () => {
  const CARRIED = draftSummary({ inr: 123, citation: '123/ME', active: false })
  const routeChain: DraftChain = { station: 'bgbl', rvCitation: null, rvDate: null, bgblNumber: 'BGBl. I Nr. 104/2026', filingOpen: false, motionCitation: '1162/A' }
  beforeEach(() => {
    vi.stubGlobal('getDraftsForGp', async () => ({ items: [NAMED, LINKED, CARRIED] }))
    stationMap.mockResolvedValue({ ...CHAINS, 123: routeChain })
  })
  it('sets them on the chain, and `q` finds the row by citation and Klub', async () => {
    const answer = await (await handler())(request())
    expect(answer.items.find((i) => i.inr === 123)?.chain?.motionClubs).toEqual(['NEOS', 'ÖVP', 'SPÖ'])
    expect((await (await handler())(request({ gp: 'XXVIII', q: '1162/A' }))).items.map((i) => i.inr)).toEqual([123])
    expect((await (await handler())(request({ gp: 'XXVIII', q: 'NEOS' }))).items.map((i) => i.inr)).toEqual([123])
  })
  it('says not known (null) where list 101 was not read in time', async () => {
    antraege.mockResolvedValue(null)
    const answer = await (await handler())(request())
    expect(answer.items.find((i) => i.inr === 123)?.chain?.motionClubs).toBeNull()
  })
})

/* A draft whose text came as a committee's motion names the committee (18.12.2026). */
describe('the committee of the motion a draft\'s text came as', () => {
  const VIA_COMMITTEE = draftSummary({ inr: 129, citation: '129/ME', active: false })
  const chain: DraftChain = { station: 'bgbl', rvCitation: null, rvDate: null, bgblNumber: 'BGBl. I Nr. 1/2026', filingOpen: false, motionCitation: '684 d.B.', motionRoute: 'ausschussantrag' }
  beforeEach(() => {
    vi.stubGlobal('getDraftsForGp', async () => ({ items: [NAMED, LINKED, VIA_COMMITTEE] }))
    stationMap.mockResolvedValue({ ...CHAINS, 129: chain })
  })
  it('reads it off the motion\'s record, and `q` finds the row by it', async () => {
    const answer = await (await handler())(request())
    expect(answer.items.find((i) => i.inr === 129)?.chain?.motionCommittee).toBe('Budgetausschuss')
    expect((await (await handler())(request({ gp: 'XXVIII', q: 'Budgetausschuss' }))).items.map((i) => i.inr)).toEqual([129])
  })
  it('leaves it null where the record was not read', async () => {
    // A record that fails: the budget folds it into null, as `withinBudget` does.
    vi.stubGlobal('withinBudget', <T>(promise: Promise<T>) => promise.catch(() => null))
    vi.stubGlobal('getGegenstand', async () => { throw new Error('down') })
    const answer = await (await handler())(request())
    expect(answer.items.find((i) => i.inr === 129)?.chain?.motionCommittee).toBeNull()
  })
})

/* A Frist that outlives a change of period (23.12.2026): the running
 * period's EU map does not hold the draft, and without its own period's it
 * counted under „Setzt EU-Recht um" as one the monitor does not know it of. */
describe('the EU mark of a draft carried over from the period before', () => {
  const BEFORE = draftSummary({ gp: 'XXVII', inr: 44, citation: '44/ME', active: true })
  const MAPS: Record<string, Map<string, string | null>> = {
    XXVIII: new Map([['XXVIII/44', null]]),
    XXVII: new Map([['XXVII/44', 'umsetzung']]),
  }
  const euOf = async (maps: Record<string, Map<string, string | null> | null>) => {
    const asked = vi.fn(async (gp: string) => maps[gp] ?? null)
    vi.stubGlobal('euMarkersForList', asked)
    const answer = await (await handler())(request({}))
    return { eu: Object.fromEntries(answer.items.map((i) => [`${i.gp}/${i.inr}`, i.eu])), asked: asked.mock.calls.map(([gp]) => gp) }
  }

  it('comes from that period\'s own map', async () => {
    vi.mocked(getCarryOverDrafts).mockResolvedValue([BEFORE])
    expect(await euOf(MAPS)).toEqual({ eu: { 'XXVIII/44': null, 'XXVIII/54': undefined, 'XXVII/44': 'umsetzung' }, asked: ['XXVIII', 'XXVII'] })
    expect((await euOf({ ...MAPS, XXVII: null })).eu['XXVII/44']).toBeUndefined()
    vi.mocked(getCarryOverDrafts).mockResolvedValue([])
  })

  it('costs no read where no draft was carried over', async () => {
    expect((await euOf(MAPS)).asked).toEqual(['XXVIII'])
  })
})
