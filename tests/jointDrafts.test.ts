import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DraftSummary } from '../shared/types'
import { firstQueryValue } from '../shared/utils/queryParams'
import { gpWindow } from '../shared/utils/gp'
import { BUND_DRAFTS_PATH, BUND_PATH, LAENDER_DRAFTS_PATH, LAENDER_PATH } from '../shared/utils/levelPaths'
import { buildIcsCalendar, buildRssFeed, buildSitemap } from '../server/utils/feeds'
import { foldJointDraft } from '../server/utils/parliament/draftList'
import { windowsOpenOn } from '../server/utils/eu/haveYourSay'
import { draftSummary } from './helpers/builders'
import type { FakeEvent } from './helpers/nitroGlobals'

/**
 * A draft two Ressorts sent is ONE entry wherever drafts are listed
 * (22.10.2026).
 *
 * List 81 carries such a draft once per Ressort — GP XXVII 302/ME (BMFFIM ∥
 * BMJ), 266/ME and 114/ME; GP XXVIII has none today. `/api/drafts` folded
 * them since 23.09.2026 (`dedupeDraftList`), but the feed, the calendar,
 * the sitemap and the homepage did not: two RSS items under one guid, two
 * VEVENTs under one UID — invalid under RFC 5545 —, two places of the five
 * in the volume ranking, and a per-draft calendar file that named whichever
 * Ressort upstream happened to list first.
 *
 * The routes are executed: the list-81 leaf is mocked as a module (it is
 * Nitro), their auto-imports are globals here, and the builders, the fold
 * and the query helpers are the real ones.
 */

const SITE = 'https://example.test'

/** GP XXVIII with a jointly issued 302/ME (two rows) and five more drafts, all open. */
const open = { active: true, deadline: '2099-12-31' }
const joint = [
  draftSummary({ ...open, inr: 302, citation: '302/ME', title: 'Gemeinsamer Entwurf', ministryCode: 'BMJ', ministryName: 'Bundesministerium für Justiz', statementCount: 900 }),
  draftSummary({ ...open, inr: 302, citation: '302/ME', title: 'Gemeinsamer Entwurf', ministryCode: 'BMFFIM', ministryName: 'Bundeskanzleramt – Frauen, Familie, Integration und Medien', statementCount: 900 }),
]
const others = [1, 2, 3, 4, 5].map((n) =>
  draftSummary({ ...open, inr: n, citation: `${n}/ME`, title: `Entwurf ${n}`, statementCount: n }),
)
/** The period before, with a jointly issued draft whose Frist outlives the Wechsel. */
const carried = joint.map((row) => ({ ...row, gp: 'XXVII', inr: 352, citation: '352/ME', statementCount: 0 }))
const LIST_81: Record<string, DraftSummary[]> = { XXVIII: [...joint, ...others], XXVII: carried }

const getDraftsForGp = vi.fn(async (gp: string) => ({ gp, items: LIST_81[gp] ?? [] }))
const identity = <T>(x: T): T => x

vi.mock('../server/utils/parliament/drafts', () => ({
  getDraftsForGp: (gp: string) => getDraftsForGp(gp),
  reconcileActive: identity,
}))

type Handler = (event: unknown) => Promise<unknown>

async function handlerOf(...segments: string[]): Promise<Handler> {
  const path: string = join(import.meta.dirname, '..', 'server', ...segments)
  return ((await import(/* @vite-ignore */ path)) as { default: Handler }).default
}

const event = (over: FakeEvent = {}): FakeEvent => ({ __query: {}, __params: {}, context: {}, ...over })

beforeEach(() => {
  // h3 and Nitro: the handler itself, the site URL, the body as the route hands it out.
  vi.stubGlobal('defineEventHandler', identity)
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { siteUrl: SITE } }))
  vi.stubGlobal('respondWithEtag', (_event: unknown, body: string) => body)
  // Ours, auto-imported in the routes: the real ones where they are pure.
  vi.stubGlobal('firstQueryValue', firstQueryValue)
  vi.stubGlobal('buildRssFeed', buildRssFeed)
  vi.stubGlobal('buildIcsCalendar', buildIcsCalendar)
  vi.stubGlobal('buildSitemap', buildSitemap)
  vi.stubGlobal('getCurrentGp', async () => 'XXVIII')
  vi.stubGlobal('getDraftsForGp', getDraftsForGp)
  vi.stubGlobal('reconcileActive', identity)
  vi.stubGlobal('withRisActiveOn', identity)
  vi.stubGlobal('getRisOnlyForGp', async () => ({ items: [] }))
  vi.stubGlobal('getCarryOverDrafts', async () => [])
  vi.stubGlobal('getCarryOverRisConsultations', async () => [])
  // The sitemap's EU pages: no map built, only `/eu-recht`.
  vi.stubGlobal('getEuMap', async () => null)
  vi.stubGlobal('getBundLandMap', async () => null)
  // The directives to transpose, each with a page of its own (step 7 of the EU cycle).
  vi.stubGlobal('directivesToTranspose', async () => [{ celex: '32024L1069' }])
  // The laws without a draft: not built, so none.
  vi.stubGlobal('getFederalLaws', async () => ({ gp: 'XXVIII', available: false, gap: 'pending', withoutDraft: [], others: [] }))
  vi.stubGlobal('readLandLaws', async () => ({ gp: 'XXVIII', items: [], sources: [], tally: {} }))
  // The Länder's drafts of the period, as the list reads them: none.
  vi.stubGlobal('readLaenderInWindow', async () => ({ items: [], sources: [], undated: {} }))
  // The Anliegen of the period: none read, so only `/anliegen`.
  vi.stubGlobal('getAnliegenForGp', async () => ({ entries: [], unreadKinds: [] }))
  vi.stubGlobal('getBundesratPetitions', async () => [])
  vi.stubGlobal('withinBudget', <T>(p: Promise<T>) => p)
  // The windows open on the Commission's portal (step 3 of the EU cycle): one open, one closed since the list was read.
  vi.stubGlobal('openWindows', async () => ({
    initiatives: [
      { id: 18953, reference: null, actType: 'PROP_REG', title: 'Offen', titleIsGerman: true, topics: [], windows: [{ stage: 'PLANNING_WORKFLOW', start: '2026-11-13', end: '2099-01-08' }] },
      { id: 17000, reference: null, actType: 'PROP_REG', title: 'Zu', titleIsGerman: true, topics: [], windows: [{ stage: 'PLANNING_WORKFLOW', start: '2020-01-01', end: '2020-02-01' }] },
    ],
    cut: null,
  }))
  vi.stubGlobal('windowsOpenOn', windowsOpenOn)
  // The register of the European Citizens' Initiative (step 5): one in collection, one answered.
  vi.stubGlobal('eciList', async () => ({
    entries: [
      { year: 2026, number: 9, reference: 'ECI(2026)000009', title: 'Offen', titleIsGerman: true, status: 'ONGOING', supporters: 126, updated: null },
      { year: 2022, number: 2, reference: 'ECI(2022)000002', title: 'Beantwortet', titleIsGerman: true, status: 'ANSWERED', supporters: 1502319, updated: null },
    ],
    counts: { requests: null, registered: null, ongoing: 1, answered: 1, successful: null, all: 2 },
  }))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const count = (text: string, needle: string) => text.split(needle).length - 1

describe('a jointly issued draft', () => {
  it('is one RSS item, naming both Ressorts', async () => {
    const rss = (await (await handlerOf('routes', 'feed.xml.get.ts'))(event())) as string
    expect(count(rss, '<guid isPermaLink="false">me-XXVIII-302@')).toBe(1)
    expect(count(rss, '<item>')).toBe(6)
    expect(rss).toContain('Bundesministerium für Justiz')
    expect(rss).toContain('Bundeskanzleramt – Frauen, Familie, Integration und Medien')
  })

  it('stays in the feed of the Ressort that is not its lead, under that Ressort\'s name', async () => {
    const handler = await handlerOf('routes', 'feed.xml.get.ts')
    for (const code of ['BMJ', 'BMFFIM']) {
      const rss = (await handler(event({ __query: { ressort: code } }))) as string
      expect(count(rss, 'me-XXVIII-302@'), code).toBe(1)
    }
    // The fold sorts by code, so BMFFIM leads and BMJ is the co-Ressort.
    const bmj = (await handler(event({ __query: { ressort: 'bmj' } }))) as string
    expect(bmj).toContain('<title>Begutachtungs-Monitor – Begutachtungsverfahren (Bundesministerium für Justiz)</title>')
  })

  it('is one calendar event: one UID per VEVENT, as RFC 5545 requires', async () => {
    const ics = (await (await handlerOf('routes', 'kalender.ics.get.ts'))(event())) as string
    expect(count(ics, 'UID:me-XXVIII-302@')).toBe(1)
    expect(count(ics, 'BEGIN:VEVENT')).toBe(6)
  })

  it('is one sitemap URL', async () => {
    const xml = (await (await handlerOf('routes', 'sitemap.xml.get.ts'))(event())) as string
    expect(count(xml, `<loc>${SITE}/entwuerfe/XXVIII/302</loc>`)).toBe(1)
    // A directive of the list has its page in the sitemap, also where no draft names it.
    expect(count(xml, `<loc>${SITE}/eu-recht/richtlinie/2024/1069</loc>`)).toBe(1)
    // An initiative with an open window has its page; one whose window has closed is not listed.
    expect(count(xml, `<loc>${SITE}/eu-recht/initiative/18953</loc>`)).toBe(1)
    expect(xml).not.toContain('/eu-recht/initiative/17000')
    // A Citizens' Initiative in collection has its page; one that ended is not listed.
    expect(count(xml, `<loc>${SITE}/eu-recht/buergerinitiative/2026/9</loc>`)).toBe(1)
    expect(xml).not.toContain('/eu-recht/buergerinitiative/2022/2')
  })

  it('lists the Länder\'s drafts the list holds for the period, sorted and once each (08.12.2026)', async () => {
    const readLaenderInWindow = vi.fn(async () => ({
      items: [
        { land: 'w', id: 'w-2026014' },
        { land: 'sbg', id: 'sbg-35442' },
        { land: 'sbg', id: 'sbg-35442' },
        { land: 'stmk', id: 'stmk-2731' },
      ],
      sources: [{ land: 'sbg', state: 'ok' }, { land: 'w', state: 'ok' }, { land: 'stmk', state: 'ok' }, { land: 't', state: 'unavailable' }],
      undated: {},
    }))
    vi.stubGlobal('readLaenderInWindow', readLaenderInWindow)
    const xml = (await (await handlerOf('routes', 'sitemap.xml.get.ts'))(event())) as string
    // The list's own read: the period's window, every status.
    expect(readLaenderInWindow).toHaveBeenCalledWith(gpWindow('XXVIII'), 'all')
    expect(count(xml, `<loc>${SITE}/entwuerfe/salzburg/35442</loc>`)).toBe(1)
    expect(count(xml, `<loc>${SITE}/entwuerfe/wien/2026014</loc>`)).toBe(1)
    expect(xml.indexOf('/entwuerfe/salzburg/35442')).toBeLessThan(xml.indexOf('/entwuerfe/wien/2026014'))
    // Steiermark's site is read at a pace: a crawler is not sent to its pages (`LAENDER_NOT_NAMED`).
    expect(xml).not.toContain('/entwuerfe/steiermark/')
  })

  it('leaves the Länder\'s drafts out when they are not read in time, and the rest stands', async () => {
    vi.stubGlobal('readLaenderInWindow', async () => ({ items: [{ land: 'sbg', id: 'sbg-35442' }], sources: [], undated: {} }))
    // The budget runs out for the Länder alone; every other addition is in time.
    vi.stubGlobal('withinBudget', <T>(p: Promise<T>) =>
      p.then((v) => (v && typeof v === 'object' && 'undated' in v ? null : v)))
    const xml = (await (await handlerOf('routes', 'sitemap.xml.get.ts'))(event())) as string
    expect(xml).not.toContain('/entwuerfe/salzburg/')
    expect(count(xml, `<loc>${SITE}/entwuerfe/XXVIII/302</loc>`)).toBe(1)
    expect(count(xml, `<loc>${SITE}/eu-recht/richtlinie/2024/1069</loc>`)).toBe(1)
    expect(count(xml, `<loc>${SITE}${BUND_PATH}</loc>`)).toBe(1)
    expect(count(xml, `<loc>${SITE}${LAENDER_PATH}</loc>`)).toBe(1)
    expect(count(xml, `<loc>${SITE}${BUND_DRAFTS_PATH}</loc>`)).toBe(1)
    expect(count(xml, `<loc>${SITE}${LAENDER_DRAFTS_PATH}</loc>`)).toBe(1)
  })

  it('has its calendar file built from the folded row, naming both Ressorts', async () => {
    const requireDraft = vi.fn(async () => foldJointDraft(joint))
    vi.stubGlobal('requireDraft', requireDraft)
    const ics = (await (await handlerOf('routes', 'entwuerfe', '[gp]', '[inr]', 'frist.ics.get.ts'))(
      event({ __params: { gp: 'xxviii', inr: '302' } }),
    )) as string
    expect(requireDraft).toHaveBeenCalledWith('XXVIII', 302)
    expect(ics).toContain('Bundesministerium für Justiz')
    expect(ics).toContain('Bundeskanzleramt – Frauen')
  })

  it('takes one row of the homepage\'s open list and one place in its ranking', async () => {
    const dashboard = (await (await handlerOf('api', 'dashboard.get.ts'))(event())) as {
      open: DraftSummary[]
      ranked: { items: DraftSummary[]; total: number }
    }
    expect(dashboard.open.filter((d) => d.inr === 302)).toHaveLength(1)
    expect(dashboard.open).toHaveLength(7)
    expect(dashboard.ranked.items.filter((d) => d.inr === 302)).toHaveLength(1)
    expect(dashboard.ranked.items.map((d) => d.inr)).toEqual([302, 5, 4, 3, 2])
    expect(dashboard.ranked.total).toBe(6)
  })

  it('carried over from the period before, is one row that still names its co-Ressort', async () => {
    // The carry-over hands its rows out unfolded and the homepage folds after
    // merging (`carryOver.ts`): folded twice, the row would lose its
    // co-Ressort, because a second fold rebuilds `coMinistries` from the one
    // row it is given.
    const dashboard = (await (await handlerOf('api', 'dashboard.get.ts'))(event())) as { open: DraftSummary[] }
    const rows = dashboard.open.filter((d) => d.gp === 'XXVII' && d.inr === 352)
    expect(rows).toHaveLength(1)
    expect(rows[0]!.ministryCode).toBe('BMFFIM')
    expect(rows[0]!.coMinistries.map((m) => m.code)).toEqual(['BMJ'])
  })
})

/**
 * Not about joint drafts: the subscription a feed or calendar route names
 * for the count (`merkeAbo`, 13.12.2026), checked here because this file
 * executes the routes. A ministry's code is named only when the route found
 * the ministry; a made-up one never reaches the count.
 */
describe('the subscription a route names for the count', () => {
  it('is the source, and the ministry only where the route found it', async () => {
    const feed = await handlerOf('routes', 'feed.xml.get.ts')
    const calendar = await handlerOf('routes', 'kalender.ics.get.ts')
    const cases: [Handler, FakeEvent['__query'], string][] = [
      [feed, {}, 'feed:bund'],
      [feed, { ressort: 'bmj' }, 'feed:bund/BMJ'],
      [feed, { ressort: 'Mustermann' }, 'feed:bund/andere'],
      [calendar, { quelle: 'bund' }, 'kalender:bund'],
      [calendar, { ressort: 'BMFFIM' }, 'kalender:bund/BMFFIM'],
      [calendar, { ressort: 'Mustermann' }, 'kalender:bund/andere'],
    ]
    for (const [handler, query, key] of cases) {
      const e = event({ __query: query })
      await handler(e)
      expect(e.context?.zaehlAbo, JSON.stringify(query)).toBe(key)
    }
  })
})
