/**
 * The sources the monitor does not read (24.12.2026,
 * `shared/utils/closedSources.ts`): refused before anything is sent, by
 * address under every way a request is made and by use in the motions'
 * registry; a neighbour on the same host goes on; and removing an entry is
 * all it takes to switch a source on. Held at the seam every upstream
 * request goes through, `globalThis.fetch`, as `tirolLandtagClosed.test.ts`
 * holds the Tiroler Landtag's.
 */
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FakeEvent } from './helpers/nitroGlobals'
import type { LandCode } from '../shared/types'
import type * as ClosedSources from '../shared/utils/closedSources'
import { CLOSED_SOURCES, isClosedSource, isClosedUrl } from '../shared/utils/closedSources'
import { LAND_ANTRAEGE_CLOSED, LAND_ANTRAEGE_FOLLOWED, LAND_ANTRAEGE_READ, landAntraegeGapNotesDe } from '../shared/utils/landAntraege'
import { LAND_ADDRESSES } from '../shared/utils/quellenAdressen'
import { safeExternalUrl } from '../shared/utils/safeExternalUrl'
import { REGISTER_CLOSED_DE, notFollowedOf, registerClosedOf } from '../app/utils/notFollowed'
import { LAENDER_LIST_DE, landListDescriptionDe, landListLedeDe } from '../app/utils/draftListCopy'
import { WEGE } from '../app/utils/wege'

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
const ROUTE = join(import.meta.dirname, '..', 'server', 'api', 'laender', '[land]', 'antrag', '[id].get.ts')
const antragRoute = ((await import(/* @vite-ignore */ ROUTE)) as { default: (event: FakeEvent) => Promise<unknown> }).default

/** One address of each source closed by address, as its reader asks for it, a document included. */
const CLOSED = [
  'https://lte.tirol.gv.at/public/ggs/risLink.xhtml?gn=722&gj=2026',
  'https://ltmobil.bgld-landtag.at/landtag/views.nsf/xpVorlagen.xsp',
  'https://noe-landtag.gv.at/gegenstaende?period=XX',
  'https://service.salzburg.gv.at/lpi/searchExtern?x=1',
  'https://service.salzburg.gv.at/lpi',
  'https://www.wien.gv.at/infodat/ergdt?detvid=151420',
  'https://www.wien.gv.at/ma08/infodat/2026/a.pdf',
] as const
/** What else is read on those hosts: Salzburg's and Wien's drafts, and Oberösterreich's register, which holds its drafts beside its motions. */
const OPEN = [
  'https://service.salzburg.gv.at/pub/list/gesetz_entw/landesrecht-list',
  'https://service.salzburg.gv.at/pub/get?id=1',
  'https://www.wien.gv.at/recht/landesgesetze-entwuerfe',
  'https://www.wien.gv.at/infodatenblatt',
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
  it('closes the address, everything below it and nothing beside it', () => {
    for (const url of CLOSED) expect(isClosedUrl(url), url).toBe(true)
    for (const url of OPEN) expect(isClosedUrl(url), url).toBe(false)
    expect(isClosedUrl('no address')).toBe(false)
  })
  it('has each closed register\'s motions out of what is read, and out of what the lists offer', () => {
    expect(LAND_ANTRAEGE_CLOSED).toEqual(['bgld', 'noe', 'ooe', 'sbg', 'w'])
    expect(LAND_ANTRAEGE_READ).toEqual(['stmk', 'vbg'])
    for (const land of LAND_ANTRAEGE_FOLLOWED) expect(isClosedSource(`antraege-${land}`)).toBe(LAND_ANTRAEGE_CLOSED.includes(land))
  })
  it('leaves every address the drafts are read from open', () => {
    for (const { drafts } of Object.values(LAND_ADDRESSES)) expect(isClosedUrl(drafts.href), drafts.href).toBe(false)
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
  it('hands out no reader of a closed register, Oberösterreich\'s included, and keeps every reader in the code', () => {
    expect(Object.keys(LAND_ANTRAG_READERS)).toEqual(['stmk', 'vbg'])
    expect(Object.keys(ALL_LAND_ANTRAG_READERS).sort()).toEqual([...LAND_ANTRAEGE_FOLLOWED].sort())
  })

  it('answers the list with „notFollowed" for each closed Land, without a request', async () => {
    const answer = await readLandAntraege('XXVIII', { from: '2024-10-24', to: null }, LAND_ANTRAEGE_CLOSED)
    expect(answer).toEqual({ gp: 'XXVIII', sources: LAND_ANTRAEGE_CLOSED.map((land) => ({ land, state: 'notFollowed', items: [] })), joins: {} })
    expect(asked).toEqual([])
  })

  it('answers a motion\'s page 404 with the reason and the register, without a request, and claims nothing of the motion', async () => {
    const ids: Partial<Record<LandCode, string>> = { bgld: '22-2004', noe: 'xx-1', ooe: '2026-1', sbg: '17-510', w: '151420' }
    for (const land of LAND_ANTRAEGE_CLOSED) {
      const refusal = await antragRoute({ __params: { land, id: ids[land]! } }).catch((e: unknown) => e)
      expect(refusal, land).toMatchObject({ statusCode: 404 })
      expect(registerClosedOf(refusal)).toEqual({ registerClosed: land, registerUrl: (LAND_ADDRESSES[land] as { landtag: { href: string } }).landtag.href })
    }
    expect(asked).toEqual([])
    // An address no motion has, and a Land without a reader, stay a plain 404.
    for (const params of [{ land: 'sbg', id: 'NO ID' }, { land: 'ktn', id: '1' }, { land: 'xx', id: '1' }]) {
      const refusal = await antragRoute({ __params: params }).catch((e: unknown) => e)
      expect(refusal).toMatchObject({ statusCode: 404 })
      expect(registerClosedOf(refusal)).toBeNull()
    }
  })
})

describe('what a reader is told', () => {
  it('names the registers and the reason in one sentence, in the singular for one Land', () => {
    expect(landAntraegeGapNotesDe({ bgld: 'notFollowed', ktn: 'notFollowed', noe: 'notFollowed', ooe: 'notFollowed', sbg: 'notFollowed', stmk: 'ok', t: 'notFollowed', vbg: 'ok', w: 'notFollowed' })).toEqual([
      'Nicht im Monitor: Initiativanträge in den Landtagen Kärnten und Tirol. Kärntens Sitzungslisten führen Anträge ohne Nummer und ohne ihren weiteren Weg. Tirols Landtag lässt seine Landtagsevidenz nicht von Programmen lesen.',
      'Nicht im Monitor: Initiativanträge in den Landtagen Burgenland, Niederösterreich, Oberösterreich, Salzburg und Wien. Ob der Monitor diese Register lesen darf, ist mit den Landtagen noch nicht geklärt.',
    ])
    expect(landAntraegeGapNotesDe({ sbg: 'notFollowed' })).toEqual([
      'Nicht im Monitor: Initiativanträge im Landtag Salzburg. Ob der Monitor dieses Register lesen darf, ist mit dem Landtag noch nicht geklärt.',
    ])
  })

  it('says the same on a motion\'s page, from the API\'s refusal or the page\'s own', () => {
    const data = { registerClosed: 'sbg', registerUrl: 'https://www.salzburg.gv.at/pol/landtag/parlamentarische-materialien' }
    expect(registerClosedOf({ statusCode: 404, data: { statusCode: 404, data } })).toEqual(data)
    expect(registerClosedOf({ statusCode: 404, data })).toEqual(data)
    expect(notFollowedOf({ statusCode: 404, data })).toBeNull()
    expect(registerClosedOf({ data: { registerClosed: 'xx', registerUrl: data.registerUrl } })).toBeNull()
    expect(registerClosedOf({ data: { registerClosed: 'sbg', registerUrl: 'javascript:alert(1)' } })).toBeNull()
    expect(registerClosedOf(null)).toBeNull()
    expect(REGISTER_CLOSED_DE.text('sbg')).toBe('Nicht im Monitor: Initiativanträge im Landtag Salzburg. Ob der Monitor dieses Register lesen darf, ist mit dem Landtag noch nicht geklärt. Die Anträge stehen im Register des Landtags.')
  })

  it('names in the lists\' openings and on /wege only the Landtage that are read', () => {
    expect(LAENDER_LIST_DE.lede).toContain('die Initiativanträge in den Landtagen Steiermark und Vorarlberg, die einen Gesetzesentwurf tragen,')
    expect(LAENDER_LIST_DE.description).toContain('die Initiativanträge in den Landtagen Steiermark und Vorarlberg –')
    for (const land of LAND_ANTRAEGE_READ) expect(landListLedeDe(land) + landListDescriptionDe(land)).toMatch(/Initiativanträge.*Initiativanträge/)
    for (const land of LAND_ANTRAEGE_CLOSED) expect(landListLedeDe(land) + landListDescriptionDe(land)).not.toContain('Initiativanträge')
    expect(WEGE.find((w) => w.id === 'landtag-antrag')!.note).toMatch(/; im Monitor nur Stmk\. und Vbg\.$/)
  })
})

describe('switching a source on', () => {
  it('is removing its entry: its address, its reader, the lists and their words follow', async () => {
    vi.resetModules()
    vi.doMock('../shared/utils/closedSources', async (actual) => {
      const real = await actual<typeof ClosedSources>()
      const left = real.CLOSED_SOURCES.filter((s) => s.key !== 'antraege-w')
      return { ...real, CLOSED_SOURCES: left, isClosedUrl: (url: string) => real.isClosedUrl(url, left), isClosedSource: (key: ClosedSources.ClosedSourceKey) => real.isClosedSource(key, left) }
    })
    try {
      const { upstreamText: read } = await import('../server/utils/upstream/fetch')
      await expect(read(CLOSED[5], POLICY)).resolves.toBe('{}')
      await expect(read(CLOSED[3], POLICY)).rejects.toMatchObject({ name: 'UpstreamRefusedError' })
      const { LAND_ANTRAG_READERS: readers } = await import('../server/utils/laender/antraege/index')
      expect(Object.keys(readers)).toEqual(['stmk', 'vbg', 'w'])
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
})
