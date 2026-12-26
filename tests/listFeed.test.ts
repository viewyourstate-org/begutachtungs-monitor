/**
 * The feed of a list of drafts (`/feed.xml?liste=…`, 22.12.2026): exactly
 * the list's rows. The route runs as Nitro would run it, its nine answers
 * stubbed with the draft list's oracle (`oracleAnswers`), so the rows the
 * feed holds are held against the rows `listDataFor` gives the page for
 * the same address.
 */
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DraftStation, FederalLaw, LandCode, OpenVorlage } from '../shared/types'
import { firstQueryValue } from '../shared/utils/queryParams'
import { rowOrderKey, rowStationDay, type DraftListRow } from '../shared/utils/draftOrder'
import { LIST_FEED_PARAM, listFeedListeOf, listFeedQuery, listFeedSourcesOf, queryStringOf, type ListFeedListe } from '../shared/utils/draftList/listFeed'
import { listFiltersOfQuery } from '../shared/utils/draftList/pageFilters'
import { SITE_NAME_FORMER, SITE_NAME_INTRODUCED_DE } from '../shared/utils/siteName'
import { buildRssFeed, buildVorlagenRssFeed, FEED_UID_DOMAIN, vorlageEntry } from '../server/utils/feeds'
import { RSS_MAX_ITEMS } from '../shared/utils/feedCap'
import { buildListRssFeed, feedGapText, listRowUid, rowFeedDay } from '../server/utils/listFeedRss'
import { type ListAnswerFunctions, listDataFor } from '../server/utils/lists/listData'
import { abonnentenGelten, aboSchluessel } from '../server/utils/zaehlung/abos'
import { listGapOf } from '../shared/utils/draftList/notes'
import { oracleAnswers } from './helpers/draftListFixtures'
import { draftSummary } from './helpers/builders'
import { lawRow, meRow } from '../shared/utils/draftOrder'
import type { FakeEvent } from './helpers/nitroGlobals'

const SITE = 'https://example.test'
const NOW = new Date('2026-12-20T10:00:00+01:00')
const TODAY = '2026-12-20'
const GP = 'XXVIII'

const answers = vi.hoisted(() => ({ current: null as unknown }))
vi.mock('../server/utils/lists/answers', () => ({
  get LIST_ANSWERS() {
    return answers.current
  },
}))

type Handler = (event: unknown) => Promise<unknown>
async function feedHandler(): Promise<Handler> {
  const path: string = join(import.meta.dirname, '..', 'server', 'routes', 'feed.xml.get.ts')
  return ((await import(/* @vite-ignore */ path)) as { default: Handler }).default
}

const event = (query: Record<string, unknown>): FakeEvent => ({ __query: query as FakeEvent['__query'], __params: {}, context: {} })

async function feed(query: Record<string, unknown>, state: ListAnswerFunctions = oracleAnswers('ok')): Promise<{ body: string; event: FakeEvent }> {
  answers.current = state
  const e = event(query)
  const body = (await (await feedHandler())(e)) as string
  return { body, event: e }
}

async function feedError(query: Record<string, unknown>, state: ListAnswerFunctions = oracleAnswers('ok')): Promise<number> {
  answers.current = state
  try {
    await (await feedHandler())(event(query))
  } catch (e) {
    return (e as { statusCode: number }).statusCode
  }
  throw new Error('no error')
}

/** The page's rows for the same address. */
async function pageRows(liste: ListFeedListe, query: Record<string, unknown>, state: ListAnswerFunctions = oracleAnswers('ok')): Promise<DraftListRow[]> {
  const sources = listFeedSourcesOf(liste)
  const { list } = await listDataFor(listFiltersOfQuery(query, sources), sources, state, { budgetMs: 1_000 })
  return list.rows
}

const items = (rss: string) => rss.split('<item>').slice(1)
const guidsOf = (rss: string) => items(rss).map((i) => /<guid isPermaLink="false">([^<]+)<\/guid>/.exec(i)![1]!)
const pubDateOf = (item: string) => /<pubDate>([^<]+)<\/pubDate>/.exec(item)?.[1] ?? null
const channelOf = (rss: string, tag: string) => new RegExp(`<channel>[\\s\\S]*?<${tag}>([^<]*)</${tag}>`).exec(rss)![1]!
const rfc = (day: string) => new Date(`${day}T00:00:00Z`).toUTCString()

/** The guid a row's item carries: its key; an open Vorlage the Parliament feed's, and a committee's motion its open Vorlage's. */
const guidOf = (row: DraftListRow) => row.kind === 'vorlage'
  ? vorlageEntry(SITE, GP, row.vorlage).uid
  : row.kind === 'antrag' && row.antrag.kind === 'ausschussantrag'
    ? `vorlage-${row.antrag.gp}-${row.antrag.inr}@${FEED_UID_DOMAIN}`
    : `${row.key}@${FEED_UID_DOMAIN}`

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  vi.stubGlobal('defineEventHandler', <T>(x: T) => x)
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { siteUrl: SITE } }))
  vi.stubGlobal('respondWithEtag', (_event: unknown, body: string) => body)
  vi.stubGlobal('firstQueryValue', firstQueryValue)
  vi.stubGlobal('getCurrentGp', async () => GP)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('the rows', () => {
  for (const [liste, query] of [['bund', {}], ['laender', {}], ['sbg', {}], ['bund', { status: 'open' }], ['bund', { wer: 'klubs' }], ['laender', { norm: 'gesetz' }]] as [ListFeedListe, Record<string, string>][]) {
    it(`are the list's rows, newest first, the newest ${RSS_MAX_ITEMS} and every running Frist: ${liste} ${JSON.stringify(query)}`, async () => {
      const rows = await pageRows(liste, query)
      const { body } = await feed({ liste, ...query })
      const guids = guidsOf(body)
      const expected = new Set(rows.map(guidOf))
      expect(guids.every((g) => expected.has(g))).toBe(true)
      expect(new Set(guids).size).toBe(guids.length)
      // Every running Frist stays; the rest is cut at the cap.
      for (const row of rows.filter((r) => rowOrderKey(r).active)) expect(guids).toContain(guidOf(row))
      if (rows.length <= RSS_MAX_ITEMS) expect(guids.length).toBe(rows.length)
      else {
        expect(guids.length).toBeGreaterThanOrEqual(RSS_MAX_ITEMS)
        expect(channelOf(body, 'description')).toContain(`von ${rows.length} Einträgen; alle stehen in der Liste: ${SITE}`)
      }
      // Newest first by the day each item appeared.
      const byGuid = new Map(rows.map((r) => [guidOf(r), r]))
      const days = guids.map((g) => rowFeedDay(byGuid.get(g)!, null) ?? '')
      const dated = days.filter(Boolean)
      expect(dated).toEqual([...dated].sort().reverse())
      // The pubDate is that day, and none where there is none.
      items(body).forEach((item, i) => expect(pubDateOf(item)).toBe(days[i] ? rfc(days[i]) : null))
    })
  }

  it('carries the guids of the source feeds for a Ministerialentwurf', async () => {
    const rows = await pageRows('bund', {})
    const me = rows.find((r): r is Extract<DraftListRow, { kind: 'me' }> => r.kind === 'me')!
    const source = buildRssFeed(SITE, [me.draft])
    expect(guidsOf(source)).toEqual([`${me.key}@${FEED_UID_DOMAIN}`])
    const vorlage = rows.find((r): r is Extract<DraftListRow, { kind: 'vorlage' }> => r.kind === 'vorlage')
    if (vorlage) expect(guidsOf(buildVorlagenRssFeed(SITE, GP, [vorlage.vorlage]))).toEqual([guidOf(vorlage)])
  })

  it('links each item to the page the row links', async () => {
    const { body } = await feed({ liste: 'bund' })
    expect(items(body).every((i) => /<link>https:\/\/example\.test\/|<link>https:\/\/www\.parlament\.gv\.at\//.test(i))).toBe(true)
  })

  it('names a committee\'s motion as the row does: its kind and its committee', async () => {
    const { body } = await feed({ liste: 'bund' })
    const item = items(body).find((i) => i.includes('750 d.B.'))!
    expect(item).toContain('<title>Ausschussantrag 750 d.B.: Parteiengesetz, Änderung</title>')
    expect(item).toContain('eingebracht vom Verfassungsausschuss')
  })

  it('keeps a committee\'s motion under the guid it had while open, so a reader shows it once', async () => {
    const { body } = await feed({ liste: 'bund' })
    const item = items(body).find((i) => i.includes('750 d.B.'))!
    // Only the fields `vorlageEntry` reads for the guid; the oracle's fixture holds no open committee's motion.
    const open = vorlageEntry(SITE, GP, {
      kind: 'ausschussantrag', citation: '750 d.B.', title: 'Parteiengesetz, Änderung',
      parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/750', consultation: { kind: 'committee' },
    } as Pick<OpenVorlage, 'kind' | 'citation' | 'title' | 'parliamentUrl' | 'consultation'> as OpenVorlage)
    expect(guidsOf(`<item>${item}`)).toEqual([open.uid])
    // Its law, standing as a row of its own while the Anträge are not in, carries the same guid.
    const law = { bgblNumber: 'BGBl. I Nr. 1/2027', item: { kind: 'ausschussantrag', gp: 'XXVIII', inr: 750 } } as Pick<FederalLaw, 'bgblNumber' | 'item'> as FederalLaw
    expect(listRowUid(lawRow(law))).toBe(open.uid)
  })

  it('refuses a search beyond the list endpoints\' caps, as /api/drafts does', async () => {
    expect(await feedError({ liste: 'bund', q: 'x'.repeat(1001) })).toBe(400)
    expect(await feedError({ liste: 'bund', q: Array.from({ length: 101 }, (_, i) => `w${i}`).join(' ') })).toBe(400)
  })

  it('dates an item under a station tab by the day it reached that station', async () => {
    for (const [liste, station] of [['bund', 'bgbl'], ['bund', 'parlament'], ['laender', 'bgbl']] as [ListFeedListe, DraftStation][]) {
      const rows = await pageRows(liste, { station })
      const { body } = await feed({ liste, station })
      const byGuid = new Map(rows.map((r) => [guidOf(r), r]))
      for (const item of items(body)) {
        const guid = /<guid isPermaLink="false">([^<]+)</.exec(item)![1]!
        const day = rowStationDay(byGuid.get(guid)!, station)
        expect(pubDateOf(item), guid).toBe(day ? rfc(day) : null)
      }
    }
  })
})

describe('the cap', () => {
  it('keeps the newest 50 and every running Frist, and says so with the list\'s address', () => {
    // 60 drafts, one a day; the three oldest still running.
    const rows = Array.from({ length: 60 }, (_, i) => meRow(draftSummary({
      inr: i + 1,
      citation: `${i + 1}/ME`,
      arrivedAt: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10),
      active: i < 3,
      deadline: i < 3 ? '2027-01-31' : '2026-03-01',
    })))
    const body = buildListRssFeed({ siteUrl: SITE, name: 'Entwürfe des Bundes', labels: [], selfPath: '/feed.xml?liste=bund', listPath: '/bund/entwuerfe', gp: GP, station: null, level: 'bund', rows, gaps: [], countFailed: [] })
    const guids = guidsOf(body)
    expect(guids).toHaveLength(53)
    expect(guids.slice(0, 50)).toEqual(rows.slice(10).reverse().map(guidOf))
    expect(guids.slice(50)).toEqual(rows.slice(0, 3).reverse().map(guidOf))
    expect(channelOf(body, 'description')).toContain(`Der Feed enthält die 50 neuesten und 3 weitere mit laufender Frist von 60 Einträgen; alle stehen in der Liste: ${SITE}/bund/entwuerfe`)
  })
})

describe('the channel', () => {
  it('says each lead word once, over the failures of the count line and the gaps under it', () => {
    const gaps = [
      listGapOf('themen', 'unavailable', ['welchem Thema das Parlament die Ministerialentwürfe zuordnet. Die Ministerialentwürfe sind deshalb ', { text: 'nicht', strong: true }, ' nach Thema gefiltert.']),
      listGapOf('laenderFailed', 'unavailable', ['die Entwürfe der Länder – ', { text: 'erneut versuchen', link: { action: 'retryLaender' } }, '.']),
      listGapOf('antrag-0', 'outOfScope', ['die Zahl der Stellungnahmen.']),
    ]
    const body = buildListRssFeed({ siteUrl: SITE, name: 'Entwürfe des Bundes', labels: [], selfPath: '/feed.xml?liste=bund', listPath: '/bund/entwuerfe', gp: GP, station: null, level: 'bund', rows: [], gaps, countFailed: ['Gerade nicht abrufbar: die Initiativanträge.'] })
    expect(channelOf(body, 'description')).toContain('Gerade nicht abrufbar: die Initiativanträge; welchem Thema das Parlament die Ministerialentwürfe zuordnet; die Entwürfe der Länder. Die Ministerialentwürfe sind deshalb nicht nach Thema gefiltert. Nicht im Monitor: die Zahl der Stellungnahmen.')
  })

  it('names the list and its filters, links the list and itself', async () => {
    const { body } = await feed({ liste: 'bund', status: 'open', norm: 'gesetz', gp: GP, sort: 'stellungnahmen' })
    expect(channelOf(body, 'title')).toBe(`${SITE_NAME_INTRODUCED_DE} – Entwürfe des Bundes – Stellungnahme möglich · Gesetze`)
    expect(channelOf(body, 'link')).toBe(`${SITE}/bund/entwuerfe?status=open&amp;norm=gesetz`)
    expect(body).toContain(`<atom:link href="${SITE}/feed.xml?liste=bund&amp;status=open&amp;norm=gesetz" rel="self"`)
  })

  it('says what the list cannot show in its description: the count line\'s failures and the gap sentences', async () => {
    const ris = channelOf((await feed({ liste: 'bund' }, oracleAnswers('risFailed'))).body, 'description')
    expect(ris).toContain('Gerade nicht abrufbar: die Verordnungs- und einzelne Gesetzesentwürfe des Bundes.')
    expect(ris).not.toContain('sind gerade nicht abrufbar')
    const laws = channelOf((await feed({ liste: 'sbg', begutachtung: 'ohne' }, oracleAnswers('lawsFailed'))).body, 'description')
    expect(laws).toContain('„Ohne Entwurf“: gerade nicht abrufbar; die Liste ist deshalb nicht danach gefiltert.')
    const notes = channelOf((await feed({ liste: 'laender' })).body, 'description')
    expect(notes).toContain('Nicht im Monitor: Gesetzesentwürfe aus Tirol; Initiativanträge in den Landtagen Kärnten und Tirol.')
  })

  it('drops the page\'s own actions from a gap sentence', () => {
    const gap = listGapOf('laenderFailed', 'unavailable', ['die Entwürfe der Länder – ', { text: 'erneut versuchen', link: { action: 'retryLaender' } }, '.'])
    expect(feedGapText(gap)).toBe('Gerade nicht abrufbar: die Entwürfe der Länder.')
    const linked = listGapOf('topicUntagged', 'notPublished', ['Für 7 Einträge hat das Parlament noch kein Thema vergeben. ', { text: 'Noch ohne Thema ansehen', link: { query: { thema: ['ohne'] } } }])
    expect(feedGapText(linked)).toBe('Nicht veröffentlicht: Für 7 Einträge hat das Parlament noch kein Thema vergeben. Noch ohne Thema ansehen.')
  })

  it('names a chosen ministry by its name in the title, as the old ministry feed did', async () => {
    const { body } = await feed({ liste: 'bund', wer: 'ministerien', ministry: 'BMJ' })
    expect(channelOf(body, 'title')).toBe(`${SITE_NAME_INTRODUCED_DE} – Entwürfe des Bundes – Bundesministerium für Justiz`)
  })

  it('names the filters the rows were read with, not one the list dropped', async () => {
    // „Ohne Entwurf" drops the ministry (the write-back); the title must not name what the rows are not narrowed to.
    const { body } = await feed({ liste: 'bund', begutachtung: 'ohne', ministry: 'BMJ' })
    expect(channelOf(body, 'title')).toBe(`${SITE_NAME_INTRODUCED_DE} – Entwürfe des Bundes – Ohne Entwurf`)
  })

  it('is a valid empty feed where every source answered and no row stands', async () => {
    const { body } = await feed({ liste: 'bund', q: 'zzzqqqxxx' })
    expect(items(body)).toEqual([])
    expect(channelOf(body, 'description')).toContain('Die Einträge der Liste „Entwürfe des Bundes“')
    expect(channelOf(body, 'description')).toMatch(/Quellen und Lizenzen: \S+\/quellen$/)
  })

  it('counts the fetch under its list, without subscriber counts', async () => {
    const { event: e } = await feed({ liste: 'sbg', begutachtung: 'ohne' })
    expect(e.context?.zaehlAbo).toBe('feed:liste/sbg')
    expect(aboSchluessel('feed', { quelle: 'liste', liste: 'laender' })).toBe('feed:liste/laender')
    expect(abonnentenGelten('feed:liste/bund')).toBe(false)
    expect(abonnentenGelten('feed:bund/BMJ')).toBe(true)
  })

  it('counts each filter value of the list, never the words of a search', async () => {
    const { event: e } = await feed({ liste: 'sbg', begutachtung: 'ohne', q: 'Jagdgesetz' })
    const keys = e.context?.zaehlFilter as string[]
    expect(keys).toContain('laender|begutachtung=ohne')
    expect(keys).toContain('laender|q=gesetzt')
    expect(keys.join(' ')).not.toContain('Jagd')
  })

  it('counts a ministry the address names beside its kind under the ministry alone', async () => {
    const { event: e } = await feed({ liste: 'bund', wer: 'ministerien', ministry: 'BMJ' })
    expect(e.context?.zaehlFilter).toEqual(['bund|ministry=BMJ'])
  })

  it('counts no filter value where the list answered 503', async () => {
    answers.current = oracleAnswers('laenderFailed')
    const e = event({ liste: 'sbg', begutachtung: 'ohne' })
    await expect((await feedHandler())(e)).rejects.toMatchObject({ statusCode: 503 })
    expect(e.context?.zaehlFilter).toBeUndefined()
  })
})

describe('what has no feed', () => {
  const failing = Object.fromEntries(Object.keys(oracleAnswers('ok')).map((k) => [k, () => Promise.reject(new Error('upstream'))])) as unknown as ListAnswerFunctions

  it('answers 503 where every source failed and no row stands', async () => {
    expect(await feedError({ liste: 'bund' }, failing)).toBe(503)
    expect(await feedError({ liste: 'laender' }, failing)).toBe(503)
  })

  it('answers 503 where the half that carries the page failed, as the page shows no row then', async () => {
    expect(await feedError({ liste: 'laender' }, oracleAnswers('laenderFailed'))).toBe(503)
    expect(await feedError({ liste: 'sbg' }, oracleAnswers('laenderFailed'))).toBe(503)
  })

  it('answers 404 for a span that does not run to today', async () => {
    expect(await feedError({ liste: 'bund', gp: 'XXVII' })).toBe(404)
    expect(await feedError({ liste: 'laender', gp: 'XXVII' })).toBe(404)
    expect(await feedError({ liste: 'sbg', landtag: 'sbg-16' })).toBe(404)
    expect(await feedError({ liste: 'bund', von: '2025-01-06', bis: '2025-02-01' })).toBe(404)
    // The running spans have one.
    for (const q of [{ liste: 'bund', gp: GP }, { liste: 'sbg', landtag: 'sbg-17' }, { liste: 'bund', von: '2026-12-01' }, { liste: 'bund', von: '2026-12-01', bis: TODAY }]) {
      expect((await feed(q)).body, JSON.stringify(q)).toContain('<rss')
    }
  })

  it('answers 404 for a list beside a source feed\'s parameter, and for an unknown list', async () => {
    for (const q of [{ liste: 'bund', quelle: 'sbg' }, { liste: 'bund', ressort: 'BMJ' }, { liste: 'bund', art: 'antraege' }, { liste: 'eu' }, { liste: 'anliegen' }, { liste: '' }]) {
      expect(await feedError(q), JSON.stringify(q)).toBe(404)
    }
  })
})

describe('listFeedQuery', () => {
  const CASES: [ListFeedListe, Record<string, string | string[]>][] = [
    ['bund', {}],
    ['bund', { status: 'open', station: 'begutachtung', thema: ['Bildung', 'Gesundheit und Ernährung'] }],
    ['bund', { wer: ['klubs', 'ausschuesse'], eingebracht: 'NEOS,ÖVP,SPÖ', q: 'Steuer' }],
    ['bund', { gp: GP, sort: 'stellungnahmen', reverse: '1' }],
    ['bund', { von: '2026-12-01', bis: TODAY }],
    ['laender', { norm: 'gesetz', begutachtung: 'ohne' }],
    ['sbg', { begutachtung: 'ohne', landtag: 'sbg-17' }],
    ['sbg', { station: 'parlament', status: 'open' }],
  ]

  it('writes what the route reads back: one address per list state', async () => {
    for (const [liste, query] of CASES) {
      const sources = listFeedSourcesOf(liste)
      const written = listFeedQuery(liste, listFiltersOfQuery(query, sources), GP, TODAY)!
      const { [LIST_FEED_PARAM]: _l, ...rest } = written
      expect(listFeedQuery(liste, listFiltersOfQuery(rest, sources), GP, TODAY), JSON.stringify(query)).toEqual(written)
      const { body } = await feed(written)
      expect(body).toContain(`<atom:link href="${SITE}/feed.xml${queryStringOf(written).replace(/&/g, '&amp;')}" rel="self"`)
    }
  })

  it('leaves out the order and a span that only names today\'s', () => {
    const sources = listFeedSourcesOf('bund')
    expect(listFeedQuery('bund', listFiltersOfQuery({ gp: GP, sort: 'stellungnahmen', reverse: '1', von: '', bis: '' }, sources), GP, TODAY)).toEqual({ liste: 'bund' })
    expect(listFeedQuery('bund', listFiltersOfQuery({ von: '2026-12-01', bis: TODAY }, sources), GP, TODAY)).toEqual({ liste: 'bund', von: '2026-12-01' })
    expect(listFeedQuery('sbg', listFiltersOfQuery({ landtag: 'sbg-17' }, listFeedSourcesOf('sbg')), GP, TODAY)).toEqual({ liste: 'sbg' })
  })

  it('is null for a span that does not run to today', () => {
    expect(listFeedQuery('bund', listFiltersOfQuery({ gp: 'XXVII' }, listFeedSourcesOf('bund')), GP, TODAY)).toBeNull()
    expect(listFeedQuery('sbg', listFiltersOfQuery({ landtag: 'sbg-16' }, listFeedSourcesOf('sbg')), GP, TODAY)).toBeNull()
  })

  it('knows the lists with a feed', () => {
    expect(['bund', 'laender', 'sbg', 'w'].map(listFeedListeOf)).toEqual(['bund', 'laender', 'sbg', 'w'])
    expect(['eu', 'anliegen', 'BUND', undefined, ['bund']].map(listFeedListeOf)).toEqual([null, null, null, null, null])
  })
})

describe('the source feeds', () => {
  it('stay byte for byte what they were before the list feed (hashes of 22.12.2026)', async () => {
    const { createHash } = await import('node:crypto')
    // The hashes are of the feeds under the former name and with the pages' former addresses: the title
    // and the links are all the moves changed, never an entry's identity.
    const former = (s: string) => s
      .replace(`<title>${SITE_NAME_INTRODUCED_DE} – `, `<title>${SITE_NAME_FORMER} – `)
      .replace(/\/bund\/(vorlage)n\/([IVXLC]+)\//g, '/entwuerfe/$2/$1/')
      .replace(/\/bund\/((?:ausschuss|bundesrats)?antr)aege\/([IVXLC]+)\//g, '/entwuerfe/$2/$1ag/')
      .replace(/\/bund\/entwuerfe\//g, '/entwuerfe/')
      .replace(/\/laender\/([a-z]+)\/entwuerfe\//g, '/entwuerfe/$1/')
    const hash = (s: string) => createHash('sha256').update(former(s)).digest('hex').slice(0, 16)
    const ok = oracleAnswers('ok')
    const drafts = (await ok.drafts({})).items
    const ris = (await ok.ris({})).items
    const laender = (await ok.laender({})).items
    const vorlagen = (await ok.vorlagen({})).items
    const bodies = {
      bund: buildRssFeed(SITE, drafts, undefined, ris),
      ressort: buildRssFeed(SITE, drafts.slice(0, 2), { code: 'BMJ', name: 'Bundesministerium für Justiz' }, ris.slice(0, 1)),
      land: buildRssFeed(SITE, [], undefined, [], { code: 'sbg' as LandCode, items: laender, gap: 'Gerade nicht abrufbar: ein Test.' }),
      parlament: buildVorlagenRssFeed(SITE, GP, vorlagen),
      antraege: buildVorlagenRssFeed(SITE, GP, vorlagen, 'antraege'),
    }
    expect(Object.fromEntries(Object.entries(bodies).map(([k, v]) => [k, hash(v)]))).toEqual(SOURCE_FEED_HASHES)
  })
})

/** Recorded with `server/utils/feeds.ts` as committed before the list feed (f1c06fa5). */
const SOURCE_FEED_HASHES = { bund: 'c0b7e1432f493b1d', ressort: '6a421eaa75dafdb8', land: 'f4f4a0b59fed44fb', parlament: '2c366cbcae1310bf', antraege: '0c0b685cbcb57215' }
