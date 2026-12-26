/**
 * Burgenland's reader over a stubbed network (26.12.2026): what became of a
 * closed draft, from the archive's pages through RIS's index to the list,
 * the draft's page and the joins. The rule that weighs line against index is
 * `bgldStands` (`laenderBgldKundmachung.test.ts`); here is how the reader
 * asks it, and what it says where RIS does not answer.
 *
 * Served are the archive's two recorded pages, each for its year and kind,
 * the recorded running list, and a page without entries for every other
 * view. Mocked away is RIS: the index holds the two Landesgesetzblätter of
 * 2015 the recorded lines name, as RIS gives them.
 */
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { LandConsultation } from '../shared/types'
import { BGLD_CURRENT, bgldArchiveUrl, bgldNextPage, parseBgldPage } from '../server/utils/laender/burgenland'
import { waitingForFresh } from '../server/utils/cache/stale'
import type { LgblLawMeta } from '../server/utils/laender/landLaws'
import type { LgblEntry } from '../server/utils/laender/lgblSearch'

const noFields: LgblLawMeta = { kurztitel: null, beschluss: null, periode: null, vorlage: null, vorlageUrl: null, antrag: null, antragUrl: null, ausschuss: null, ausschussUrl: null, materialien: null, materialienUrl: null }
const INDEX: LgblEntry[] = [
  {
    nr: 'LGBl. Nr. 1/2015',
    typ: 'Landesgesetz',
    titel: 'Gesetz vom 13. November 2014, mit dem das Burgenländische Landesbeamten-Pensionsgesetz 2002 geändert wird',
    datum: '2015-01-07',
    url: 'https://www.ris.bka.gv.at/eli/lgbl/bu/2015/1/20150107',
    meta: { ...noFields, beschluss: '2014-11-13', periode: 'XX', vorlage: '1092', ausschuss: '1105' },
  },
  {
    nr: 'LGBl. Nr. 5/2015',
    typ: 'Landesgesetz',
    titel: 'Gesetz vom 11. Dezember 2014, mit dem das Gesetz über die Geschäftsordnung des Burgenländischen Landtages geändert wird',
    datum: '2015-02-12',
    url: 'https://www.ris.bka.gv.at/eli/lgbl/bu/2015/5/20150212',
    meta: { ...noFields, beschluss: '2014-12-11', periode: 'XX.', antrag: '1119', ausschuss: '1125' },
  },
]

const { fetchLgblIndex } = vi.hoisted(() => ({ fetchLgblIndex: vi.fn<() => Promise<unknown>>() }))
vi.mock('../server/utils/laender/lgblIndex', () => ({ fetchLgblIndex, lgblXmlUrl: vi.fn() }))
vi.mock('../server/utils/laender/texts/kundmachung', () => ({
  RESOLVED: {},
  resolveKundmachung: vi.fn(async () => ({ value: null, complete: true })),
}))

/* A cache named in `holding` keeps what it is given, as Nitro's does: the stands', unless a test says otherwise. Every other is the identity, so a page served anew is read anew. */
const STANDS = 'land-bgld-stands'
const holding = new Set<string>()
const held = new Map<string, unknown>()
vi.stubGlobal('defineCachedFunction', <A extends unknown[], T>(fn: (...args: A) => Promise<T>, opts: { name: string; getKey?: (...args: A) => string }) =>
  async (...args: A): Promise<T> => {
    if (!holding.has(opts.name)) return fn(...args)
    const key = `${opts.name} ${opts.getKey?.(...args)}`
    if (!held.has(key)) held.set(key, await fn(...args))
    return held.get(key) as T
  })

const { landJoins, readLaenderInWindow, readLandDraft } = await import('../server/utils/laender/sources')

/** A recorded page without its pager: each stands for its whole view. */
const recorded = (name: string) => readFileSync(new URL(`./fixtures/laender/${name}`, import.meta.url), 'utf8').replaceAll('pagerTop__Group__lnk', 'pager')
const LAWS_2014 = recorded('burgenland-abgeschlossen-gesetz-2014-2026-12-26.html')
const ORDINANCES_2010 = recorded('burgenland-abgeschlossen-verordnung-2010-2026-12-26.html')
const RUNNING = recorded('burgenland-aktuell-2026-10-30.html')
const PANEL = '<div class="panel panel-default">'
/** A view of a year without a draft: the recorded page's frame, its entries taken out. */
const NO_ENTRIES = LAWS_2014.split(PANEL).filter((panel) => !panel.includes('computedField1')).join(PANEL)

const LAWS_URL = bgldArchiveUrl(2014, 'gesetz')
const ARCHIVE = LAWS_URL.split('?')[0]!
const served = new Map<string, string>()
vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
  const url = input instanceof Request ? input.url : String(input)
  const html = served.get(url) ?? (url.startsWith(ARCHIVE) ? NO_ENTRIES : null)
  return html === null ? new Response('not here', { status: 404 }) : new Response(html, { status: 200, headers: { 'content-type': 'text/html' } })
}))

beforeEach(() => {
  held.clear()
  holding.clear()
  holding.add(STANDS)
  served.clear()
  served.set(BGLD_CURRENT, RUNNING)
  served.set(LAWS_URL, LAWS_2014)
  served.set(bgldArchiveUrl(2010, 'verordnung'), ORDINANCES_2010)
  fetchLgblIndex.mockReset().mockResolvedValue(INDEX)
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

/** „… die Geschäftsordnung des Burgenländischen Landtages": LGBl. Nr. 5/2015, which RIS holds. */
const RULES = 'b4c00d401d180172c1257d6a0029dbe9'
/** The Landes-Verfassungsgesetz: LGBl. Nr. 64/2014, before RIS. */
const BEFORE_RIS = '21697072686efcc5c1257d6a0024dbf2'
/** The Badestellenverordnung 2010, LGBl. Nr. 32/2010. */
const ORDINANCE = 'ca6ae2d531d26424c1257abd0028c4be'
/** The Gemeindeordnungsnovelle 2014, the one draft the Land gives no line. */
const NO_LINE = '402e09ccac6f0508c1257d6d00385ecd'

const RULES_LINE = /<p><strong><a [^>]*>(?:(?!<\/p>).)*LGBl\. Nr\. 5\/2015<\/a><\/strong><\/p>/s
const withoutRulesLine = LAWS_2014.replace(RULES_LINE, '')

async function onList(): Promise<Map<string, LandConsultation>> {
  const read = await readLaenderInWindow({ from: '2007-01-01', to: null }, 'all', ['bgld'])
  expect(read.sources).toEqual([expect.objectContaining({ land: 'bgld', state: 'ok' })])
  return new Map(read.items.map((d) => [d.id.slice('bgld-'.length), d]))
}

async function onPage(number: string) {
  const detail = await readLandDraft('bgld', number)
  if (!detail) throw new Error(`no draft: ${number}`)
  return detail
}

/** What the list and the page say became of a draft. */
const said = (d: LandConsultation) => ({ stage: d.stage, lgblSearch: d.lgblSearch })
async function saidByBoth(number: string) {
  const list = said((await onList()).get(number)!)
  expect(said((await onPage(number)).draft)).toEqual(list)
  return list
}

describe('the pages this test serves', () => {
  it('hold the recorded drafts, no pager, and nothing where a view is empty', () => {
    expect(parseBgldPage(LAWS_2014, LAWS_URL, 'gesetz')).toHaveLength(10)
    expect(parseBgldPage(NO_ENTRIES, LAWS_URL, 'gesetz')).toEqual([])
    expect([LAWS_2014, ORDINANCES_2010, RUNNING, NO_ENTRIES].map(bgldNextPage)).toEqual([null, null, null, null])
    expect(parseBgldPage(withoutRulesLine, LAWS_URL, 'gesetz').filter((e) => !e.outcome).map((e) => e.draft.id)).toEqual([`bgld-${NO_LINE}`, `bgld-${RULES}`])
  })
})

describe('a closed draft of Burgenland on the list and on its page', () => {
  it('has the Landesgesetzblatt the Land names, with RIS\'s day where RIS holds it', async () => {
    expect(await saidByBoth(RULES)).toEqual({
      stage: { station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 5/2015', date: '2015-02-12', url: 'https://www.ris.bka.gv.at/eli/lgbl/bu/2015/5/20150212' },
      lgblSearch: undefined,
    })
    expect((await saidByBoth(BEFORE_RIS)).stage).toMatchObject({ detail: 'LGBl. Nr. 64/2014', date: null, url: expect.stringMatching(/^https:\/\/apps\.bgld\.gv\.at\//) })
    expect((await saidByBoth(ORDINANCE)).stage).toMatchObject({ detail: 'LGBl. Nr. 32/2010', date: null })
  })

  it('has its way there on the page: the Landtag\'s for a law, who enacted it for a Verordnung', async () => {
    const law = await onPage(RULES)
    expect(law.enacted).toMatchObject({ from: 'ris', by: 'landtag', decidedAt: '2014-12-11', route: { kind: 'antrag', number: '1119' } })
    expect(law.landtag?.decision?.date).toBe('2014-12-11')
    const ordinance = await onPage(ORDINANCE)
    expect(ordinance.enacted).toEqual({ from: 'land', by: 'landeshauptmann', decidedAt: '2010-05-10', route: null })
    expect({ procedure: ordinance.procedure, landtag: ordinance.landtag }).toEqual({ procedure: null, landtag: null })
  })

  it('is left to the title search where the Land gives no line', async () => {
    served.set(LAWS_URL, withoutRulesLine)
    expect(await saidByBoth(RULES)).toMatchObject({ stage: { detail: 'LGBl. Nr. 5/2015', via: 'suche', unique: true }, lgblSearch: undefined })
    // Its Frist ended before RIS's first Landesgesetzblatt: the search can say no more.
    expect(await saidByBoth(NO_LINE)).toEqual({ stage: undefined, lgblSearch: 'vor-ris' })
    expect((await onPage(NO_LINE)).enacted).toBeUndefined()
  })

  it('is „unknown" where its line is in a form not read, not „no line"', async () => {
    served.set(LAWS_URL, LAWS_2014.replace('Beschluss des Landtags, vom 11.12.2014, LGBl. Nr. 5/2015', 'Vom Landtag beschlossen am 11.12.2014, LGBl. Nr. 5/2015'))
    expect(await saidByBoth(RULES)).toEqual({ stage: 'unknown', lgblSearch: undefined })
  })

  it('shows a line the Land adds or corrects at once, past the cache that holds the stands', async () => {
    served.set(LAWS_URL, withoutRulesLine)
    expect((await onList()).get(RULES)!.stage).toMatchObject({ detail: 'LGBl. Nr. 5/2015', via: 'suche' })
    // Another draft's number first: the title search's find stands in its place.
    served.set(LAWS_URL, LAWS_2014.replace('LGBl. Nr. 5/2015</a>', 'LGBl. Nr. 1/2015</a>'))
    expect(await saidByBoth(RULES)).toMatchObject({ stage: { detail: 'LGBl. Nr. 5/2015', via: 'suche', named: 'LGBl. Nr. 1/2015' } })
    served.set(LAWS_URL, LAWS_2014)
    const corrected = (await saidByBoth(RULES)).stage
    expect(corrected).toMatchObject({ detail: 'LGBl. Nr. 5/2015' })
    expect(corrected).not.toHaveProperty('via')
    expect(corrected).not.toHaveProperty('named')
  })

  it('asks RIS\'s index once for its page, and not again while the line stands', async () => {
    await onPage(RULES)
    await onPage(RULES)
    // Not through the title search either: the Land has answered.
    expect(fetchLgblIndex).toHaveBeenCalledTimes(1)
  })
})

describe('where RIS\'s index does not answer', () => {
  beforeEach(() => {
    fetchLgblIndex.mockReset().mockRejectedValue(new Error('RIS antwortet nicht'))
  })

  it('makes every draft with a line „unknown", and the Land stays read', async () => {
    const list = await onList()
    const withLine = [LAWS_2014, ORDINANCES_2010].flatMap((html) => parseBgldPage(html, LAWS_URL, 'gesetz')).filter((e) => e.outcome)
    expect(withLine).toHaveLength(19)
    for (const { draft } of withLine) expect(said(list.get(draft.id.slice('bgld-'.length))!), draft.title).toEqual({ stage: 'unknown', lgblSearch: undefined })
    expect(said(list.get(NO_LINE)!)).toEqual({ stage: undefined, lgblSearch: 'nicht-abrufbar' })
  })

  it('says the same on a draft\'s page, claims nothing of its way, and waits for RIS once', async () => {
    const page = await onPage(RULES)
    expect(fetchLgblIndex).toHaveBeenCalledTimes(1)
    expect(said(page.draft)).toEqual({ stage: 'unknown', lgblSearch: undefined })
    expect({ enacted: page.enacted, procedure: page.procedure, landtag: page.landtag }).toEqual({ enacted: undefined, procedure: null, landtag: null })
  })

  it('has no joins rather than some, also while the title search\'s answer is still held', async () => {
    await expect(landJoins('bgld')).rejects.toThrow('RIS antwortet nicht')
    holding.delete(STANDS)
    holding.add('land-lgbl-assignment-2')
    fetchLgblIndex.mockResolvedValue(INDEX)
    await landJoins('bgld')
    fetchLgblIndex.mockRejectedValue(new Error('RIS antwortet nicht'))
    await expect(landJoins('bgld')).rejects.toThrow('RIS antwortet nicht')
  })
})

describe('landJoins for Burgenland', () => {
  it('reads once for those who ask in the same moment, a reader waiting for fresh values apart, and keeps nothing', async () => {
    await landJoins('bgld')
    fetchLgblIndex.mockClear()
    await landJoins('bgld')
    const alone = fetchLgblIndex.mock.calls.length
    fetchLgblIndex.mockClear()
    const [a, b] = await Promise.all([landJoins('bgld'), landJoins('bgld')])
    expect([fetchLgblIndex.mock.calls.length, a === b]).toEqual([alone, true])
    fetchLgblIndex.mockClear()
    const [visitor, prewarm] = await Promise.all([landJoins('bgld'), waitingForFresh(() => landJoins('bgld'))])
    expect([fetchLgblIndex.mock.calls.length, visitor === prewarm]).toEqual([2 * alone, false])
  })

  it('joins a Landesgesetzblatt to the draft the Land names it under, also one RIS does not hold', async () => {
    const { joins } = (await landJoins('bgld'))!
    expect(joins.get('5/2015')).toBe(`bgld-${RULES}`)
    expect(joins.get('64/2014')).toBe(`bgld-${BEFORE_RIS}`)
    expect(joins.get('32/2010')).toBe(`bgld-${ORDINANCE}`)
  })
})
