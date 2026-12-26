/**
 * The sources the monitor does not read (24.12.2026,
 * `shared/utils/closedSources.ts`): refused before anything is sent, by
 * address under every way a request is made, and by use in the motions'
 * registry and at the Länder's readers; a neighbour on the same host goes
 * on; and removing an entry is all it takes to switch a source on. Held at
 * the seam every upstream
 * request goes through, `globalThis.fetch`, as `tirolLandtagClosed.test.ts`
 * holds the Tiroler Landtag's.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { answerOf, LIST_REQUEST_URLS } from './helpers/draftListFixtures'
import { withoutClosed } from './helpers/closedSources'
import { leadWordsTwice, pointsBack } from './helpers/gapRules'
import type { FakeEvent } from './helpers/nitroGlobals'
import type { LaenderResponse, LandCode, LandLaw, LandLawsResponse } from '../shared/types'
import type * as ClosedSources from '../shared/utils/closedSources'
import type * as LgblIndex from '../server/utils/laender/lgblIndex'
import type { LgblEntry } from '../server/utils/laender/lgblSearch'
import { CLOSED_SOURCES, isClosedSource, isClosedUrl } from '../shared/utils/closedSources'
import { DATENLAGE_SOURCES } from '../shared/utils/datenlage'
import { listFiltersOfQuery } from '../shared/utils/draftList/pageFilters'
import { type ListRequestSet, listRequestsOf } from '../shared/utils/draftList/requests'
import { listNotesOf } from '../shared/utils/draftList/listNotes'
import { type ListAnswer, listRowsOf, type ListRowsData } from '../shared/utils/draftList/rows'
import { LAND_CODES, LAND_DRAFTS_CLOSED, LAND_DRAFTS_MISSING, LAND_LAW_DRAFTS_CLOSED, laenderReadDe } from '../shared/utils/laender'
import { LAND_ANTRAEGE_CLOSED, LAND_ANTRAEGE_FOLLOWED, LAND_ANTRAEGE_READ, landAntraegeGapNotesDe, landRegistersClosedDe } from '../shared/utils/landAntraege'
import { LAND_ADDRESSES } from '../shared/utils/quellenAdressen'
import { safeExternalUrl } from '../shared/utils/safeExternalUrl'
import { SOURCE_CLOSED_DE, notFollowedOf, sourceClosedOf } from '../app/utils/notFollowed'
import { LAENDER_LIST_DE, landListDescriptionDe, landListLedeDe } from '../app/utils/draftListCopy'
import { homeLaenderStatus } from '../app/utils/home'
import { landLawBegutachtungFacts } from '../app/utils/landLaw'
import { laenderOpenCountOf, unreadLaenderDe, unreadLandSources } from '../app/utils/levelPages'
import { WEGE } from '../app/utils/wege'

/** Kärnten's gazette as RIS gives it, with one law: the one read a Land's laws need here. */
const LGBL: LgblEntry = { nr: 'LGBl. Nr. 12/2026', typ: 'Landesgesetz', titel: 'Gesetz, mit dem die Kärntner Bauordnung 1996 geändert wird', datum: '2026-03-02', url: 'https://www.ris.bka.gv.at/eli/lgbl/KA/2026/12/20260302', meta: { kurztitel: null, beschluss: null, periode: null, vorlage: null, vorlageUrl: null, antrag: null, antragUrl: null, ausschuss: null, ausschussUrl: null, materialien: null, materialienUrl: null } }
vi.mock('../server/utils/laender/lgblIndex', async (actual) => ({ ...(await actual<typeof LgblIndex>()), fetchLgblIndex: vi.fn(async () => [LGBL]) }))

vi.stubGlobal('defineCachedFunction', <A extends unknown[], R>(fn: (...args: A) => R) => fn)
vi.stubGlobal('defineEventHandler', <T>(handler: T) => handler)
// The suite's fake drops a refusal's `data`, which is what is asserted here.
vi.stubGlobal('createError', (e: object) => Object.assign(new Error('h3'), e))

const { UpstreamRefusedError, upstreamBytes, upstreamExchange, upstreamJson, upstreamText, risJson } = await import('../server/utils/upstream/fetch')
const { LandSession } = await import('../server/utils/laender/session')
const { landPdfBytes } = await import('../server/utils/laender/texts/read')
const { ALL_LAND_ANTRAG_READERS, LAND_ANTRAG_READERS } = await import('../server/utils/laender/antraege/index')
const { readLandAntraege } = await import('../server/utils/laender/antraege/antraegeService')
const { getBytes, getText } = await import('../scripts/lib/http')
const { TIROL_LIST, TIROL_VO_REGISTER } = await import('../server/utils/laender/tirol')
const { landJoins, readLaenderInWindow, readLandDraft } = await import('../server/utils/laender/sources')
const { readLandLaws } = await import('../server/utils/laender/landLawsService')
const { withLandDraft } = await import('../server/utils/laender/landRoute')
const { isClosedLandKey, landKey } = await import('../server/utils/eu/euMapStore')
const { landFeedItems, landRssItems } = await import('../server/utils/laender/feedSource')
const { getRecentLandStations } = await import('../server/utils/laender/recent')
const { buildIcsCalendar, buildRssFeed } = await import('../server/utils/feeds')
const ROUTE = join(import.meta.dirname, '..', 'server', 'api', 'laender', '[land]', 'antrag', '[id].get.ts')
const antragRoute = ((await import(/* @vite-ignore */ ROUTE)) as { default: (event: FakeEvent) => Promise<unknown> }).default
const FRIST_ROUTE = join(import.meta.dirname, '..', 'server', 'routes', 'laender', '[land]', 'entwuerfe', '[id]', 'frist.ics.get.ts')
const fristRoute = ((await import(/* @vite-ignore */ FRIST_ROUTE)) as { default: (event: FakeEvent) => Promise<unknown> }).default

/** One address of each source closed by address, as its reader asks for it, a document included. */
const CLOSED = [
  'https://lte.tirol.gv.at/public/ggs/risLink.xhtml?gn=722&gj=2026',
  'https://noe-landtag.gv.at/gegenstaende?period=XX',
  'https://service.salzburg.gv.at/lpi/searchExtern?x=1',
  'https://service.salzburg.gv.at/lpi',
  'https://www.wien.gv.at/infodat/ergdt?detvid=151420',
  'https://www.wien.gv.at/ma08/infodat/2026/a.pdf',
  LAND_ADDRESSES.t.drafts.href,
  TIROL_LIST,
  LAND_ADDRESSES.ktn.drafts.href,
  'https://www.ktn.gv.at/DE/repos/files/ktn.gv.at/entwurf.pdf',
  'https://www.ktn.gv.at',
] as const
/** What else is read on those hosts, Salzburg's and Wien's drafts, what a host of a closed list holds beside it, and the two registers that are read again since 26.12.2026. */
const OPEN = [
  'https://ltmobil.bgld-landtag.at/landtag/views.nsf/xpVorlagen.xsp',
  'https://service.salzburg.gv.at/pub/list/gesetz_entw/landesrecht-list',
  'https://service.salzburg.gv.at/pub/get?id=1',
  'https://www.wien.gv.at/recht/landesgesetze-entwuerfe',
  'https://www.wien.gv.at/infodatenblatt',
  'https://www.tirol.gv.at/impressum/',
  'https://www2.land-oberoesterreich.gv.at/internetltgbeilagen/Start.jsp',
] as const
const POLICY = { timeoutMs: 1_000, retries: 0 } as const

/** Every URL the code asked for, in order, answered 200 or, where `redirects` names it, with a 302. */
const asked: string[] = []
const redirects = new Map<string, string>()

beforeEach(() => {
  asked.length = 0
  redirects.clear()
  vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    asked.push(url)
    const location = redirects.get(url)
    return location ? new Response(null, { status: 302, headers: { location } }) : new Response('{}', { status: 200 })
  }))
})
afterEach(() => vi.resetModules())

describe('the list of sources that are not read', () => {
  it('names a source once, on a host the pages may still link', () => {
    expect(new Set(CLOSED_SOURCES.map((s) => s.key)).size).toBe(CLOSED_SOURCES.length)
    for (const s of CLOSED_SOURCES) expect(safeExternalUrl(`https://${s.host}/`), s.host).not.toBeNull()
  })
  it('gives each entry the reason its sentences state: drafts are refused, Gesetzesentwürfe alone and motions unsettled', () => {
    // `landDraftsClosedDe`, `landRegisterClosedDe` and `closedReasonDe` each say one reason. An entry with the other needs a sentence of its own before this changes.
    const why = (prefix: string) => [...new Set(CLOSED_SOURCES.filter((s) => s.key.startsWith(prefix)).map((s) => s.why))]
    expect(why('entwuerfe-')).toEqual(['refused'])
    expect(why('gesetzentwuerfe-')).toEqual(['unsettled'])
    expect(why('antraege-')).toEqual(['unsettled'])
  })
  it('closes the address, everything below it and nothing beside it', () => {
    for (const url of CLOSED) expect(isClosedUrl(url), url).toBe(true)
    for (const url of OPEN) expect(isClosedUrl(url), url).toBe(false)
    expect(isClosedUrl('no address')).toBe(false)
  })
  it('has each closed register\'s motions out of what is read, and out of what the lists offer', () => {
    expect(LAND_ANTRAEGE_CLOSED).toEqual(['noe', 'sbg', 'w'])
    expect(LAND_ANTRAEGE_READ).toEqual(['bgld', 'ooe', 'stmk', 'vbg'])
    for (const land of LAND_ANTRAEGE_FOLLOWED) expect(isClosedSource(`antraege-${land}`)).toBe(LAND_ANTRAEGE_CLOSED.includes(land))
  })
  it('has /quellen say of each register that is read what it may be reused under', () => {
    // The sentences are written for these four: a register read again needs its own word there, with the maintainer.
    const quellen = readFileSync(join(import.meta.dirname, '..', 'app', 'pages', 'quellen.vue'), 'utf8').replace(/\s+/g, ' ')
    expect(quellen).toContain('beim <ExternalLink :href="DATA_GV.stmk" class="link-inline">Landtag Steiermark</ExternalLink>')
    expect(quellen).toContain('beim <ExternalLink :href="DATA_GV.vbgLandtag" class="link-inline">Vorarlberger Landtag</ExternalLink>')
    expect(quellen).toContain('Zum Register in Oberösterreich siehe <a href="#oberoesterreich"')
    expect(quellen).toContain('Im Register und im Impressum des Burgenländischen Landtags steht nichts zur Weiterverwendung.')
    expect(LAND_ANTRAEGE_READ).toHaveLength(4)
  })
  it('leaves every address the drafts are read from open, but that of a Land whose drafts are not read', () => {
    expect([LAND_DRAFTS_CLOSED, LAND_LAW_DRAFTS_CLOSED, LAND_DRAFTS_MISSING]).toEqual([['ktn'], ['t'], ['ktn', 't']])
    for (const land of LAND_CODES) expect(isClosedUrl(LAND_ADDRESSES[land].drafts.href), land).toBe(LAND_DRAFTS_MISSING.includes(land))
  })
})

describe('the lock by address', () => {
  const WAYS: Record<string, (url: string) => Promise<unknown>> = {
    'the plain policy': (url) => upstreamText(url, POLICY),
    'the policy of the Länder': (url) => upstreamText(url, { ...POLICY, upstreamHostsOnly: true }),
    bytes: (url) => upstreamBytes(url, POLICY),
    JSON: (url) => upstreamJson(url, POLICY),
    RIS: (url) => risJson(url, POLICY),
    'one hop of a session': (url) => upstreamExchange(url, { ...POLICY, followRedirects: false }),
    'a session': (url) => new LandSession(new URL(url).origin, POLICY).text(url),
    'a script\'s text': (url) => getText(url, { script: 'test' }),
    'a script\'s bytes': (url) => getBytes(url, { script: 'test' }),
    'a Land\'s document': (url) => landPdfBytes(url),
  }

  it.each(Object.entries(WAYS))('refuses each through %s, without a request', async (_name, ask) => {
    for (const url of CLOSED) await expect(ask(url), url).rejects.toBeInstanceOf(UpstreamRefusedError)
    expect(asked).toEqual([])
  })

  it('refuses a redirect onto one, under every policy that follows it', async () => {
    const from = 'https://www.wien.gv.at/recht/x'
    for (const url of CLOSED) {
      redirects.set(from, url)
      for (const ask of ['the plain policy', 'the policy of the Länder', 'a session', 'a script\'s text', 'a Land\'s document']) {
        // A session never leaves its origin, so there it is refused as that.
        const refused = expect(WAYS[ask]!(from), `${ask} → ${url}`).rejects
        if (ask === 'a session' && new URL(url).origin !== new URL(from).origin) await refused.toThrow('Weiterleitung außerhalb')
        else await refused.toBeInstanceOf(UpstreamRefusedError)
      }
    }
    expect(new Set(asked)).toEqual(new Set([from]))
  })

  it('goes on reading the neighbours on the same hosts, and follows a redirect to them', async () => {
    for (const url of OPEN) {
      await expect(upstreamText(url, { ...POLICY, upstreamHostsOnly: true }), url).resolves.toBe('{}')
      await expect(getText(url, { script: 'test' }), url).resolves.toBe('{}')
    }
    redirects.set(OPEN[0], OPEN[1])
    asked.length = 0
    await expect(getText(OPEN[0], { script: 'test' })).resolves.toBe('{}')
    expect(asked).toEqual([OPEN[0], OPEN[1]])
  })
})

describe('the lock by use', () => {
  it('hands out no reader of a closed register, and keeps every reader in the code', () => {
    expect(Object.keys(LAND_ANTRAG_READERS)).toEqual(['bgld', 'ooe', 'stmk', 'vbg'])
    expect(Object.keys(ALL_LAND_ANTRAG_READERS).sort()).toEqual([...LAND_ANTRAEGE_FOLLOWED].sort())
  })

  it('answers the list with „notFollowed" for each closed Land, without a request', async () => {
    const answer = await readLandAntraege('XXVIII', { from: '2024-10-24', to: null }, LAND_ANTRAEGE_CLOSED)
    expect(answer).toEqual({ gp: 'XXVIII', sources: LAND_ANTRAEGE_CLOSED.map((land) => ({ land, state: 'notFollowed', items: [] })), joins: {} })
    expect(asked).toEqual([])
  })

  it('answers a motion\'s page 404 with the reason and the register, without a request, and claims nothing of the motion', async () => {
    const ids: Partial<Record<LandCode, string>> = { noe: 'xx-1', sbg: '17-510', w: '151420' }
    for (const land of LAND_ANTRAEGE_CLOSED) {
      const refusal = await antragRoute({ __params: { land, id: ids[land]! } }).catch((e: unknown) => e)
      expect(refusal, land).toMatchObject({ statusCode: 404 })
      expect(sourceClosedOf(refusal)).toEqual({ closed: 'antraege', land, sourceUrl: (LAND_ADDRESSES[land] as { landtag: { href: string } }).landtag.href })
    }
    expect(asked).toEqual([])
    // An address no motion has, and a Land without a reader, stay a plain 404.
    for (const params of [{ land: 'sbg', id: 'NO ID' }, { land: 'ktn', id: '1' }, { land: 'xx', id: '1' }]) {
      const refusal = await antragRoute({ __params: params }).catch((e: unknown) => e)
      expect(refusal).toMatchObject({ statusCode: 404 })
      expect(sourceClosedOf(refusal)).toBeNull()
    }
  })
})

/* 24.12.2026: a Land as a whole, its drafts, their documents and what became of them. */
describe('Kärnten, whose drafts are not read', () => {
  const WINDOW = { from: '2024-10-24', to: null }
  const SENTENCE = 'Nicht im Monitor: Entwürfe aus Kärnten. Die Website des Landes Kärnten ist für Programme gesperrt.'
  const LIST = LAND_ADDRESSES.ktn.drafts.href

  it('answers a list with a state of its own, no outage, and asks and logs nothing', async () => {
    const warn = vi.spyOn(console, 'warn')
    for (const status of ['all', 'open', 'closed'] as const) {
      const read = await readLaenderInWindow(WINDOW, status, ['ktn'], true)
      expect(read.items).toEqual([])
      expect(read.sources).toEqual([{ land: 'ktn', state: 'outOfScope', listUrl: LIST }])
    }
    expect(asked).toEqual([])
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
  })

  it('answers a draft\'s page, its sections and its calendar 404 with the reason and the Land\'s list, without a request', async () => {
    const run = vi.fn()
    for (const ask of [() => withLandDraft('ktn', '113253-2025-38', '', run), () => withLandDraft('ktn', 'v1309', 'Vergleich', run), () => fristRoute({ __params: { land: 'kaernten', id: '113253-2025-38' } })]) {
      const refusal = await ask().catch((e: unknown) => e)
      expect(refusal).toMatchObject({ statusCode: 404 })
      expect(sourceClosedOf(refusal)).toEqual({ closed: 'entwuerfe', land: 'ktn', sourceUrl: LIST })
    }
    await expect(readLandDraft('ktn', '113253-2025-38')).rejects.toMatchObject({ name: 'LandNotReadError' })
    expect(run).not.toHaveBeenCalled()
    expect(asked).toEqual([])
    expect(SOURCE_CLOSED_DE.entwuerfe).toMatchObject({ link: 'Zur Liste des Landes' })
    expect(SOURCE_CLOSED_DE.entwuerfe.title('ktn')).toBe('Entwürfe aus Kärnten zeigt der Monitor nicht')
    expect(SOURCE_CLOSED_DE.entwuerfe.text('ktn')).toBe(`${SENTENCE} Die Entwürfe stehen auf der Website des Landes.`)
  })

  it('has a feed and a calendar that answer, hold nothing and say why', async () => {
    const rss = await landRssItems('ktn', 'XXVIII')
    expect(rss).toEqual({ items: [], gap: SENTENCE })
    expect(buildRssFeed('https://example.org', [], undefined, [], { code: 'ktn', ...rss })).toContain(SENTENCE)
    const { items, withoutNumber, gap } = await landFeedItems('ktn', 'XXVIII')
    expect({ items, withoutNumber, gap }).toEqual({ items: [], withoutNumber: [], gap: SENTENCE })
    const ics = buildIcsCalendar('https://example.org', [], [], items, 'Begutachtungsfristen – Land Kärnten', withoutNumber, gap)
    expect(ics).not.toContain('BEGIN:VEVENT')
    expect(ics.replace(/\r\n[ \t]/g, '')).toContain(`X-WR-CALDESC:${SENTENCE}`)
    expect(buildIcsCalendar('https://example.org', [])).not.toContain('X-WR-CALDESC')
    expect(asked).toEqual([])
  })

  it('keeps the Land\'s laws, from RIS, and says of none that it had no draft', async () => {
    const { items, sources } = await readLandLaws('XXVIII', WINDOW, ['ktn'])
    expect(sources).toEqual([expect.objectContaining({ land: 'ktn', state: 'ok', registerCoversFrom: null })])
    expect(items).toEqual([expect.objectContaining({ land: 'ktn', nr: LGBL.nr, registerCovers: null, begutachtung: { kind: 'silent', reason: 'unsupported' } })])
    expect(asked.filter((url) => isClosedUrl(url))).toEqual([])
    expect(JSON.stringify(landLawBegutachtungFacts(items[0]!))).toContain('Entwürfe des Landes: nicht im Monitor')
  })

  it('stands on the homepage and the Länder\'s page by its own sentence', async () => {
    const { sources } = await readLaenderInWindow(WINDOW, 'open', ['ktn'], true)
    expect(unreadLaenderDe(unreadLandSources(['ktn'], sources))).toEqual([SENTENCE])
    // Beside the other eight: named, neither counted as none open nor a failure of the tile.
    const others = LAND_CODES.filter((land) => land !== 'ktn').map((land) => ({ land, state: 'ok' as const, listUrl: '' }))
    expect(homeLaenderStatus('ready', laenderOpenCountOf({ items: [], sources: [...sources, ...others] })))
      .toEqual({ kind: 'answered', text: 'In den übrigen Ländern ist derzeit keine Begutachtung offen.', notes: [SENTENCE], open: false })
  })

  /** The list's sentences and rows for an address, over the oracle's answers with Kärnten as the API answers it now and one law of it. */
  function listOf(laender: LandCode[], query: Record<string, string> = {}, state: 'ok' | 'laenderFailed' = 'ok') {
    const sources = { bund: false, laender }
    const filters = listFiltersOfQuery(query, sources)
    const requests = listRequestsOf(filters, sources)
    const law: LandLaw = { land: 'ktn', nr: LGBL.nr, year: 2026, number: 12, typ: 'Landesgesetz', title: LGBL.titel, shortTitle: null, date: LGBL.datum, decidedAt: null, url: LGBL.url!, route: null, begutachtung: { kind: 'silent', reason: 'unsupported' }, registerCovers: null }
    const answers = Object.fromEntries((Object.keys(LIST_REQUEST_URLS) as (keyof ListRequestSet)[]).map((name): [string, ListAnswer<unknown>] => {
      if (!requests[name].wanted) return [name, { state: 'off' }]
      const a = answerOf(LIST_REQUEST_URLS[name], JSON.parse(JSON.stringify(requests[name].query)) as Record<string, unknown>, state, null)
      if (a.kind !== 'data') return [name, { state: 'failed' }]
      const value = structuredClone(a.data)
      if (name === 'laender') Object.assign((value as LaenderResponse).sources.find((s) => s.land === 'ktn')!, { state: 'outOfScope', listUrl: LIST })
      if (name === 'landLaws') (value as LandLawsResponse).items.push(law)
      return [name, { state: 'ok', value }]
    })) as unknown as ListRowsData
    const rows = listRowsOf(filters, sources, answers)
    return { rows, notes: listNotesOf(rows, filters, sources, answers) }
  }
  /* The gaps that name its drafts: merged with others of their lead word since 25.12.2026 (`mergeGaps.ts`). */
  const saysOf = (l: ReturnType<typeof listOf>) => l.notes.gaps.filter((g) => g.text.includes('Entwürfe aus Kärnten'))
  const REASON = 'Die Website des Landes Kärnten ist für Programme gesperrt'

  it('is named once in a list, with the reason and the way to the Land\'s own, and never as an outage or as incomplete', () => {
    for (const laender of [['ktn'], [...LAND_CODES]] as LandCode[][]) {
      const list = listOf(laender)
      const [gap, ...more] = saysOf(list)
      expect(more).toEqual([])
      expect(gap!.text).toMatch(laender.length > 1 ? /^Nicht im Monitor: Entwürfe aus Kärnten; Gesetzesentwürfe aus Tirol; Initiativanträge in den / : /^Nicht im Monitor: Entwürfe aus Kärnten; Initiativanträge im /)
      expect(gap!.text.split(REASON), 'its reason once').toHaveLength(2)
      expect(gap!.text).toContain(`${REASON} – beim Land nachsehen.`)
      expect(gap!.parts).toContainEqual({ text: 'beim Land nachsehen', link: { href: LIST, external: true } })
      expect(list.rows.rows.filter((r) => r.kind === 'law')).toContainEqual(expect.objectContaining({ law: expect.objectContaining({ land: 'ktn' }) }))
      expect(list.notes.nothingReadable).toBe(false)
    }
    expect(listOf(['ktn']).notes).toMatchObject({ nothingRead: true, landLawsRead: true })
  })

  /* The frozen lists (`tests/mergeGaps.test.ts`) know no closed source: here the reasons of today's stand together. */
  it('stands with the other closed sources under one lead word, each reason naming its own', () => {
    for (const laender of [...LAND_CODES.map((l) => [l]), [...LAND_CODES]]) {
      for (const query of [{}, { begutachtung: 'unzugeordnet' }, { begutachtung: 'ohne' }, { station: 'bgbl' }, { eu: 'umsetzung' }] as Record<string, string>[]) {
        const { gaps } = listOf(laender, query).notes
        expect(leadWordsTwice(gaps), `${laender.join()} ${JSON.stringify(query)}`).toEqual([])
        expect(gaps.map((g) => g.text).filter(pointsBack)).toEqual([])
      }
    }
  })

  it('is named where the Länder\'s answer failed as a whole, too', () => {
    expect(saysOf(listOf([...LAND_CODES], {}, 'laenderFailed'))).toEqual([expect.objectContaining({ kind: 'outOfScope', text: expect.stringContaining(`${REASON}.`) as string })])
  })

  it('takes no law for one without a draft: under „Ohne zugeordneten Entwurf" its laws are named as missing', () => {
    const list = listOf([...LAND_CODES], { begutachtung: 'unzugeordnet' })
    expect(list.rows.rows.some((r) => r.kind === 'law' && 'land' in r.law && r.law.land === 'ktn')).toBe(false)
    expect(list.notes.gaps.map((g) => g.text).join('\n')).toContain('Nicht im Monitor: Entwürfe aus Kärnten; Gesetzesentwürfe aus Tirol; ob es einen Entwurf gab, bei 1 Landesgesetz des Landes Kärnten, das deshalb hier nicht steht;')
  })

  it('is left out by name where the pages speak of the Länder together', () => {
    expect([laenderReadDe('gen'), laenderReadDe('dat')]).toEqual(['der Länder außer Kärnten und Tirol', 'den Ländern außer Kärnten und Tirol'])
    // The list itself holds Tirol's Verordnungsentwürfe.
    for (const says of [LAENDER_LIST_DE.lede, LAENDER_LIST_DE.description]) expect(says).toContain('der Länder außer Kärnten, aus Tirol nur die Verordnungsentwürfe')
    expect(landListLedeDe('ktn')).toBe('Die Gesetze des Landes Kärnten eines Zeitraums, aus dem Rechtsinformationssystem des Bundes. Entwürfe des Landes zeigt der Monitor nicht.')
  })

  /* The cells are written by hand (`datenlage.ts`): the one place that does
   * not follow the list by itself. */
  it('has no cell in our account of the sources that says its drafts are read, and no other Land has all of them closed', () => {
    for (const land of LAND_CODES) {
      const cells = DATENLAGE_SOURCES.find((s) => s.key === land)!.cells
      const draftSteps = [cells.archive, cells.frist, cells.tgu, cells.texts, cells.statements].map((c) => c.source)
      expect(draftSteps.every((source) => source === 'closed'), land).toBe(LAND_DRAFTS_CLOSED.includes(land))
      if (LAND_DRAFTS_CLOSED.includes(land)) expect(Object.values(cells).filter((c) => !['closed', 'none'].includes(c.source)), land).toEqual([])
    }
  })

  it('raises no alarm: the Uptime probe passes over that state, and over no failure', () => {
    const workflow = readFileSync(join(import.meta.dirname, '..', '.github', 'workflows', 'uptime.yml'), 'utf8')
    // Beside the state stands only the Land that reads but for a page (`unreadEntries`, `landAlarm.test.ts`).
    const filter = workflow.match(/\.sources\[\] \| select\(\(([^)]+)\) or \(\.unreadEntries [^)]+\)\) \| \.land/)![1]!
    expect([...filter.matchAll(/\.state != "(\w+)"/g)].map((m) => m[1])).toEqual(['ok', 'outOfScope'])
    expect(filter.replace(/\.state != "\w+"/g, '')).toBe(' and ')
  })
})

/* 26.12.2026: the list of Gesetzesentwürfe alone, the Verordnungsentwürfe beside it from a source of their own. */
describe('Tirol, whose Gesetzesentwürfe are not read', () => {
  const WINDOW = { from: '2024-10-24', to: null }
  const REASON = 'Das Land Tirol verlangt für die Weiterverwendung einen Antrag, und seine Zustimmung steht noch aus'
  const SENTENCE = `Nicht im Monitor: Gesetzesentwürfe aus Tirol. ${REASON}.`
  const LIST = LAND_ADDRESSES.t.drafts.href
  const VO_ID = '0123456789abcdef0123456789abcdef'
  const NOT_READ = { land: 't', state: 'outOfScope', listUrl: TIROL_LIST }

  /** The Informationsregister with one Verordnungsentwurf, as `parseTirolVoSearch` reads it. */
  const REGISTER = JSON.stringify({ result: { count: 1, results: [{
    id: VO_ID,
    title: { de: 'Verordnung über das Naturschutzgebiet Beispiel, Begutachtung' },
    keywords: [{ id: 'verordnungsbegutachtungen-tirol' }],
    contact_point: [{ name: 'Amt der Tiroler Landesregierung - Abteilung Beispiel' }],
    catalog_record: { issued: '2026-11-03T08:00:00Z' },
    distributions: [{ title: { de: 'Verordnungsentwurf' }, access_url: ['https://dokumente.tirol.gv.at/entwurf.pdf'] }],
  }] } })
  beforeEach(() => vi.stubGlobal('fetch', vi.fn(async (input: string | URL) => {
    asked.push(String(input))
    return new Response(REGISTER, { status: 200, headers: { 'content-type': 'application/json' } })
  })))
  const hosts = () => [...new Set(asked.map((url) => new URL(url).hostname))]

  it('is not read where a list holds what runs: no Verordnungsentwurf names a Frist', async () => {
    const warn = vi.spyOn(console, 'warn')
    expect(await readLaenderInWindow(WINDOW, 'open', ['t'], true)).toMatchObject({ items: [], sources: [NOT_READ] })
    // The join to the Landesgesetzblatt reads the register beside it (`withLgblSearch`); the Land's list is not asked.
    expect(asked.filter((url) => isClosedUrl(url))).toEqual([])
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
    const { sources } = await readLaenderInWindow(WINDOW, 'open', ['ktn', 't'], true)
    expect(unreadLaenderDe(unreadLandSources(['ktn', 't'], sources))).toEqual([
      `Nicht im Monitor: Entwürfe aus Kärnten; Gesetzesentwürfe aus Tirol. Die Website des Landes Kärnten ist für Programme gesperrt. ${REASON}.`,
    ])
  })

  it('answers a period with its Verordnungsentwürfe, from data.gv.at alone', async () => {
    const read = await readLaenderInWindow(WINDOW, 'all', ['t'], true)
    expect(read.items.map((d) => [d.id, d.kind])).toEqual([[`t-v${VO_ID}`, 'verordnung']])
    expect(read.sources).toEqual([{ land: 't', state: 'ok', listUrl: TIROL_LIST }])
    expect(hosts()).toEqual(['www.data.gv.at'])
    // One address, and the register whole under it: in pages a draft stood twice and another was missing.
    expect([...new Set(asked)]).toEqual([TIROL_VO_REGISTER])
    expect(new URL(TIROL_VO_REGISTER).searchParams.get('limit')).toBe('1000')
  })

  it('refuses a Gesetzesentwurf by its address, whatever its number, and still opens a Verordnungsentwurf', async () => {
    const run = vi.fn(() => 'read')
    for (const ask of [() => withLandDraft('t', '2026-981', '', run), () => withLandDraft('t', '1999-1', 'Vergleich', run), () => fristRoute({ __params: { land: 'tirol', id: '2026-981' } })]) {
      const refusal = await ask().catch((e: unknown) => e)
      expect(refusal).toMatchObject({ statusCode: 404 })
      expect(sourceClosedOf(refusal)).toMatchObject({ closed: 'entwuerfe', land: 't', sourceUrl: LIST })
    }
    // The way to a draft the Land no longer lists, where its number leads to the Landtag's record.
    const recordOf = async (number: string) => sourceClosedOf(await withLandDraft('t', number, '', run).catch((e: unknown) => e))?.recordUrl
    expect(await recordOf('2026-981')).toBe('https://lte.tirol.gv.at/public/ggs/risLink.xhtml?gn=981&gj=2026')
    expect(await recordOf('1999-1')).toBeUndefined()
    await expect(readLandDraft('t', '2026-981')).rejects.toMatchObject({ name: 'LandNotReadError' })
    expect([run.mock.calls.length, asked.length]).toEqual([0, 0])
    expect(SOURCE_CLOSED_DE.entwuerfe.title('t')).toBe('Gesetzesentwürfe aus Tirol zeigt der Monitor nicht')
    expect(SOURCE_CLOSED_DE.entwuerfe.text('t')).toBe(`${SENTENCE} Auf der Website des Landes steht ein Entwurf nur einige Wochen, danach in der Landtagsevidenz, dem Register des Landtags.`)
    expect((await readLandDraft('t', `v${VO_ID}`))!.draft).toMatchObject({ id: `t-v${VO_ID}`, kind: 'verordnung' })
    expect(asked.filter((url) => isClosedUrl(url))).toEqual([])
  })

  it('has a feed with its Verordnungsentwürfe and a calendar, both with the reason', async () => {
    const rss = await landRssItems('t', 'XXVIII')
    expect({ ids: rss.items.map((d) => d.id), gap: rss.gap }).toEqual({ ids: [`t-v${VO_ID}`], gap: SENTENCE })
    expect(buildRssFeed('https://example.org', [], undefined, [], { code: 't', ...rss })).toContain(`Neue Begutachtungen des Landes Tirol zu Verordnungsentwürfen und was daraus wurde. ${SENTENCE}`)
    expect((await landFeedItems('t', 'XXVIII')).gap).toBe(SENTENCE)
  })

  it('is not read where the homepage lists laws alone, though its Verordnungsentwürfe answer', async () => {
    const { sources, enacted } = await getRecentLandStations('XXVIII')
    expect(sources.find((s) => s.land === 't')).toEqual(NOT_READ)
    expect(sources.find((s) => s.land === 'ktn')).toMatchObject({ state: 'outOfScope' })
    expect(enacted.filter((d) => d.land === 't')).toEqual([])
  })

  it('says of none of its laws that it had no draft', async () => {
    expect(await landJoins('t')).toBeNull()
    expect(isClosedLandKey(landKey('t', '2026-981'))).toBe(true)
    expect(isClosedLandKey(landKey('t', `v${VO_ID}`))).toBe(false)
  })

  it('is named once in a list, beside its own rows, and never twice where the answer names it too', () => {
    const filters = listFiltersOfQuery({}, { bund: false, laender: ['t'] })
    const requests = listRequestsOf(filters, { bund: false, laender: ['t'] })
    const draft = { id: `t-v${VO_ID}`, land: 't', kind: 'verordnung', title: 'Verordnung', startedAt: '2026-11-03', deadline: null, fristUnknown: 'notPublished', url: LIST, documents: [], active: false }
    for (const [state, items] of [['ok', [draft]], ['outOfScope', []]] as const) {
      const answers = Object.fromEntries((Object.keys(LIST_REQUEST_URLS) as (keyof ListRequestSet)[]).map((name): [string, ListAnswer<unknown>] => {
        if (!requests[name].wanted) return [name, { state: 'off' }]
        const a = answerOf(LIST_REQUEST_URLS[name], JSON.parse(JSON.stringify(requests[name].query)) as Record<string, unknown>, 'ok', null)
        if (a.kind !== 'data') return [name, { state: 'failed' }]
        const value = structuredClone(a.data)
        if (name === 'laender') Object.assign(value as LaenderResponse, { items, sources: [{ land: 't', state, listUrl: TIROL_LIST }] })
        return [name, { state: 'ok', value }]
      })) as unknown as ListRowsData
      const rows = listRowsOf(filters, { bund: false, laender: ['t'] }, answers)
      const gaps = listNotesOf(rows, filters, { bund: false, laender: ['t'] }, answers).gaps.map((g) => g.text)
      expect(rows.rows.some((r) => r.kind === 'land'), state).toBe(items.length > 0)
      expect(gaps.join('\n').split('Gesetzesentwürfe aus Tirol'), state).toHaveLength(2)
      expect(gaps.join('\n').split(REASON), state).toHaveLength(2)
    }
  })

  it('is missing nothing under „Verordnungen", and there says of the running ones that the Land names no Frist', () => {
    const FRIST = 'Nicht veröffentlicht: die Begutachtungsfrist der Verordnungsentwürfe aus Tirol. Welche davon gerade offen sind, kann der Monitor deshalb nicht sagen.'
    const draft = { id: `t-v${VO_ID}`, land: 't', kind: 'verordnung', title: 'Verordnung', startedAt: '2026-11-03', deadline: null, fristUnknown: 'notPublished', url: LIST, documents: [], active: false }
    const listOf = (query: Record<string, string>, state: string, items: object[], laender: LandCode[] = ['t']) => {
      const filters = listFiltersOfQuery(query, { bund: false, laender })
      const requests = listRequestsOf(filters, { bund: false, laender })
      const answers = Object.fromEntries((Object.keys(LIST_REQUEST_URLS) as (keyof ListRequestSet)[]).map((name): [string, ListAnswer<unknown>] => {
        if (!requests[name].wanted) return [name, { state: 'off' }]
        const a = answerOf(LIST_REQUEST_URLS[name], JSON.parse(JSON.stringify(requests[name].query)) as Record<string, unknown>, 'ok', null)
        if (a.kind !== 'data') return [name, { state: 'failed' }]
        const value = structuredClone(a.data)
        if (name === 'laender') Object.assign(value as LaenderResponse, { items, sources: laender.map((land) => ({ land, state, listUrl: null })) })
        return [name, { state: 'ok', value }]
      })) as unknown as ListRowsData
      const rows = listRowsOf(filters, { bund: false, laender }, answers)
      const notes = listNotesOf(rows, filters, { bund: false, laender }, answers)
      return { rows: rows.rows.length, gaps: notes.gaps.map((g) => g.text), nothingRead: notes.nothingRead, words: notes.nothingReadDe }
    }
    expect(listOf({ norm: 'verordnung' }, 'ok', [draft])).toMatchObject({ rows: 1, gaps: [], nothingRead: false })
    expect(listOf({ norm: 'verordnung', status: 'open' }, 'outOfScope', [])).toMatchObject({ rows: 0, gaps: [FRIST], nothingRead: true, words: 'Begutachtungsfrist: nicht veröffentlicht' })
    expect(listOf({ status: 'open' }, 'outOfScope', [])).toMatchObject({ rows: 0, gaps: [expect.stringContaining(REASON)], nothingRead: true, words: 'Gesetzesentwürfe: nicht im Monitor' })
    // Kärnten beside it is not read at all.
    expect(listOf({ status: 'open' }, 'outOfScope', [], ['ktn', 't'])).toMatchObject({ nothingRead: true, words: 'Entwürfe: nicht im Monitor' })
  })

  it('has a lede of its own', () => {
    expect(landListLedeDe('t')).toBe('Die Verordnungsentwürfe des Landes Tirol eines Zeitraums und die Landesgesetze aus dem Rechtsinformationssystem des Bundes. Gesetzesentwürfe des Landes zeigt der Monitor nicht.')
  })
})

describe('what a reader is told', () => {
  it('names the registers and the reason in one sentence, in the singular for one Land', () => {
    expect(landAntraegeGapNotesDe({ bgld: 'ok', ktn: 'notFollowed', noe: 'notFollowed', ooe: 'ok', sbg: 'notFollowed', stmk: 'ok', t: 'notFollowed', vbg: 'ok', w: 'notFollowed' })).toEqual([
      'Nicht im Monitor: Initiativanträge in den Landtagen Kärnten, Niederösterreich, Salzburg, Tirol und Wien. Die Website des Landes Kärnten ist für Programme gesperrt. Tirols Landtag lässt seine Landtagsevidenz nicht von Programmen lesen. Ob der Monitor die Initiativanträge der Landtage Niederösterreich, Salzburg und Wien lesen darf, ist mit diesen Landtagen noch nicht geklärt.',
    ])
    expect(landAntraegeGapNotesDe({ sbg: 'notFollowed' })).toEqual([
      'Nicht im Monitor: Initiativanträge im Landtag Salzburg. Ob der Monitor die Initiativanträge des Landtags Salzburg lesen darf, ist mit diesem Landtag noch nicht geklärt.',
    ])
  })

  it('speaks on /quellen of the motions, never of the registers: one of them holds documents that are read', () => {
    expect(landRegistersClosedDe(['noe', 'sbg'])).toBe('Die Anträge aus den Registern der Landtage Niederösterreich und Salzburg liest der Monitor nicht. Ob er sie lesen darf, ist mit den Landtagen noch nicht geklärt.')
    expect(landRegistersClosedDe(['w'])).toBe('Die Anträge aus dem Register des Landtags Wien liest der Monitor nicht. Ob er sie lesen darf, ist mit dem Landtag noch nicht geklärt.')
  })

  it('says the same on a motion\'s page, from the API\'s refusal or the page\'s own', () => {
    const data = { closed: 'antraege', land: 'sbg', sourceUrl: 'https://www.salzburg.gv.at/pol/landtag/parlamentarische-materialien' }
    expect(sourceClosedOf({ statusCode: 404, data: { statusCode: 404, data } })).toEqual(data)
    expect(sourceClosedOf({ statusCode: 404, data })).toEqual(data)
    expect(notFollowedOf({ statusCode: 404, data })).toBeNull()
    expect(sourceClosedOf({ data: { ...data, land: 'xx' } })).toBeNull()
    expect(sourceClosedOf({ data: { ...data, closed: 'gesetze' } })).toBeNull()
    expect(sourceClosedOf({ data: { ...data, sourceUrl: 'javascript:alert(1)' } })).toBeNull()
    expect(sourceClosedOf(null)).toBeNull()
    expect(SOURCE_CLOSED_DE.antraege.text('sbg')).toBe('Nicht im Monitor: Initiativanträge im Landtag Salzburg. Ob der Monitor sie lesen darf, ist mit dem Landtag noch nicht geklärt. Die Anträge stehen im Register des Landtags.')
  })

  it('names in the lists\' openings and on /wege only the Landtage that are read', () => {
    expect(LAENDER_LIST_DE.lede).toContain('die Initiativanträge in den Landtagen Burgenland, Oberösterreich, Steiermark und Vorarlberg, die einen Gesetzesentwurf tragen,')
    expect(LAENDER_LIST_DE.description).toContain('die Initiativanträge in den Landtagen Burgenland, Oberösterreich, Steiermark und Vorarlberg –')
    for (const land of LAND_ANTRAEGE_READ) expect(landListLedeDe(land) + landListDescriptionDe(land)).toMatch(/Initiativanträge.*Initiativanträge/)
    for (const land of LAND_ANTRAEGE_CLOSED) expect(landListLedeDe(land) + landListDescriptionDe(land)).not.toContain('Initiativanträge')
    expect(WEGE.find((w) => w.id === 'landtag-antrag')!.note).toMatch(/; im Monitor nur Bgld\., OÖ, Stmk\. und Vbg\.$/)
  })
})

describe('switching a source on', () => {
  /** The list without some entries, for every module loaded from here on. */
  function without(...entries: ClosedSources.ClosedSourceKey[]) {
    vi.resetModules()
    vi.doMock('../shared/utils/closedSources', async (actual) => withoutClosed(await actual<typeof ClosedSources>(), ...entries))
  }

  it('is removing its entry: its address, its reader, the lists and their words follow', async () => {
    without('antraege-w')
    try {
      const { upstreamText: read } = await import('../server/utils/upstream/fetch')
      await expect(read(CLOSED[4], POLICY)).resolves.toBe('{}')
      await expect(read(CLOSED[2], POLICY)).rejects.toMatchObject({ name: 'UpstreamRefusedError' })
      const { LAND_ANTRAG_READERS: readers } = await import('../server/utils/laender/antraege/index')
      expect(Object.keys(readers)).toEqual(['bgld', 'ooe', 'stmk', 'vbg', 'w'])
      const { landAntraegeGapNotesDe: notes } = await import('../shared/utils/landAntraege')
      expect(notes({ sbg: 'notFollowed', w: 'ok' })).toEqual([expect.stringContaining('im Landtag Salzburg.')])
      const { listRequestsOf } = await import('../shared/utils/draftList/requests')
      const { draftFiltersFromQuery } = await import('../shared/utils/draftList/filters')
      expect(listRequestsOf({ ...draftFiltersFromQuery({}), impliedKinds: [] }, { bund: false, laender: ['w'] }).basis.facetSources.routeLandsApply).toBe(true)
      const { landListLedeDe: lede } = await import('../app/utils/draftListCopy')
      expect(lede('w')).toContain('die Initiativanträge im Landtag, die einen Gesetzesentwurf tragen,')
    } finally {
      vi.doUnmock('../shared/utils/closedSources')
    }
  })

  it('is the same for a Land\'s drafts: the reader asks again, and the pages speak of nine Länder', async () => {
    without('entwuerfe-ktn', 'gesetzentwuerfe-t')
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const list = readFileSync(join(import.meta.dirname, 'fixtures', 'laender', 'kaernten-aktuell-2026-10-23.html'), 'utf8')
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL) => {
      asked.push(String(input))
      return String(input) === LAND_ADDRESSES.ktn.drafts.href ? new Response(list, { status: 200, headers: { 'content-type': 'text/html' } }) : new Response('not here', { status: 404 })
    }))
    try {
      const { readLaenderInWindow: read } = await import('../server/utils/laender/sources')
      const { sources } = await read({ from: '2024-10-24', to: null }, 'open', ['ktn'], true)
      expect(asked).toContain(LAND_ADDRESSES.ktn.drafts.href)
      expect(sources[0]!.state).not.toBe('outOfScope')
      const { laenderReadDe: read9, EXCEPT_CLOSED_DE, unansweredLandState } = await import('../shared/utils/laender')
      expect([read9('gen'), EXCEPT_CLOSED_DE, unansweredLandState('ktn')]).toEqual(['der neun Länder', '', 'unavailable'])
      const { isClosedLandKey: closedKey } = await import('../server/utils/eu/euMapStore')
      expect([closedKey(landKey('ktn', '2026-1')), closedKey(landKey('t', '2026-1'))]).toEqual([false, false])
      const { LAENDER_LIST_DE: copy, landListLedeDe: lede } = await import('../app/utils/draftListCopy')
      expect(copy.lede).toContain('der neun Länder')
      expect(lede('ktn') + lede('t')).not.toContain('zeigt der Monitor nicht')
    } finally {
      vi.doUnmock('../shared/utils/closedSources')
      vi.restoreAllMocks()
    }
  })
})
