import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type {
  AnliegenListResponse,
  AnliegenRow,
  EciOpenRow,
  EuBuergerinitiativenResponse,
  EuFensterResponse,
  EuOpenInitiative,
  EuUmsetzungResponse,
  EuUmsetzungRow,
  LaenderResponse,
  LandCode,
  LandSourceState,
} from '../shared/types'
import { draftRows } from '../shared/utils/draftOrder'
import { EU_PAGE_TITLE_DE } from '../shared/utils/eu'
import { formatDateDe } from '../shared/utils/format'
import { GAP_LEAD_DE } from '../shared/utils/gaps'
import { gpWindow } from '../shared/utils/gp'
import { LAND_CODES } from '../shared/utils/laender'
import {
  BUND_ANLIEGEN_PATH,
  BUND_DRAFTS_PATH,
  EU_ANLIEGEN_PATH,
  EU_COUNTRY_PATH,
  EU_VORHABEN_PATH,
  LAENDER_DRAFTS_PATH,
  LEVEL_PAGE_NAME_DE,
  SITE_LEVELS,
  landListPath,
} from '../shared/utils/levelPaths'
import { anliegenOpenCount } from '../app/utils/anliegenView'
import { euFensterView } from '../app/utils/euFenster'
import { euUmsetzungRunningCount, euUmsetzungView } from '../app/utils/euUmsetzung'
import {
  BUND_BLOCKS_DE,
  BUND_RIS_GAP_DE,
  EU_BLOCKS_DE,
  LAENDER_BLOCKS_DE,
  LAENDER_NOT_TO_BGBL_DE,
  LAENDER_RANKED_GAP_DE,
  LAENDER_TO_BGBL,
  LEVEL_PAGES_DE,
  LEVEL_PREVIEW_ROWS,
  anliegenPreview,
  bundEnactedEmptyDe,
  bundEnactedHref,
  bundEnactedLineDe,
  bundOpenBoxState,
  bundOpenTotal,
  eciPreview,
  enactedPreviewOf,
  fensterPreview,
  isFallbackGp,
  laenderEnactedEmptyDe,
  laenderEnactedHref,
  laenderEnactedLineDe,
  laenderEnactedPreviewOf,
  laenderOpenCountOf,
  laenderOpenEmptyDe,
  laenderOpenTotal,
  landLevelRows,
  levelCountOf,
  previewBoxState,
  previewTotal,
  rankedHref,
  rankedLineDe,
  rankedOutcomesLine,
  rankedRowsView,
  umsetzungPreview,
  unreadLandDe,
  unreadLandSources,
} from '../app/utils/levelPages'
import { draftSummary, risConsultation } from './helpers/builders'

/* The levels' own pages (10.12.2026): three rows per list, the number the
 * list states, and never a zero or silence for a failure. */

const anliegenRow = (inr: number, over: Partial<AnliegenRow> = {}): AnliegenRow => ({
  root: { gp: 'XXVIII', kind: 'petition', inr },
  title: `Anliegen ${inr}`,
  arrivedAt: '2026-01-01',
  lastStepAt: `2026-02-${String(10 + inr).padStart(2, '0')}`,
  state: null,
  open: true,
  counts: { statements: null, support: null },
  carriedFrom: null,
  ...over,
})
const anliegenList = (rows: AnliegenRow[], over: Partial<AnliegenListResponse> = {}): AnliegenListResponse => ({
  gp: 'XXVIII',
  currentGp: 'XXVIII',
  rows,
  unread: { kinds: [] },
  bundesrat: { rows: [], unread: false },
  ...over,
})
const openWindow = (id: number, end: string): EuOpenInitiative => ({
  id, reference: null, actType: null, title: `Vorhaben ${id}`, titleIsGerman: true, topics: [],
  windows: [{ stage: 'PLANNING_WORKFLOW', start: '2026-11-01', end }],
})
const fenster = (initiatives: EuOpenInitiative[] | null, cut: EuFensterResponse['cut'] = null): EuFensterResponse =>
  ({ initiatives, cut, portalUrl: 'https://ec.europa.eu/info/law/better-regulation/have-your-say_de' })
const eciRow = (number: number, deadline: string): EciOpenRow => ({ year: 2026, number, reference: `ECI(2026)00000${number}`, title: `Initiative ${number}`, titleIsGerman: true, status: 'ONGOING', supporters: 10, updated: null, deadline, details: 'gelesen' })
const eci = (initiatives: EciOpenRow[] | null): EuBuergerinitiativenResponse => ({ initiatives, counts: null, registerUrl: 'https://citizens-initiative.europa.eu/_de' })
const directive = (celex: string, deadline: string, form: EuUmsetzungRow['form'] = 'richtlinie'): EuUmsetzungRow => ({
  celex,
  title: `Richtlinie ${celex}`,
  form,
  deadline,
  otherDates: [],
  label: `Richtlinie ${celex}`,
  path: `/eu-recht/richtlinie/2024/${celex}`,
  drafts: { bund: 0, laender: 0 },
  measures: 0,
})
const umsetzung = (rows: EuUmsetzungRow[] | null): EuUmsetzungResponse => ({
  country: 'AUT',
  window: { from: '2024-11-15', to: '2028-11-15' },
  rows,
  draftsWindow: { from: '2024-10-24', to: null },
  incomplete: [],
})
const TODAY = '2026-12-10'

/** An answer of `/api/laender` without parameters, as in `tests/landChoice.test.ts`. */
function laender(open: Partial<Record<LandCode, number>>, states: Partial<Record<LandCode, LandSourceState['state']>> = {}): Pick<LaenderResponse, 'items' | 'sources'> {
  const items = LAND_CODES.flatMap((land) =>
    Array.from({ length: open[land] ?? 0 }, (_, i) => ({ land, id: `${land}-${i}` }))) as unknown as LaenderResponse['items']
  const sources = LAND_CODES.map((land) => ({ land, state: states[land] ?? 'ok', listUrl: `https://land.example/${land}` }))
  return { items, sources }
}

describe('the pages\' words', () => {
  it('name each list by its registry and lead to it', () => {
    expect(EU_BLOCKS_DE.map((b) => [b.heading, b.to])).toEqual([
      [EU_PAGE_TITLE_DE, EU_COUNTRY_PATH],
      [LEVEL_PAGE_NAME_DE[EU_VORHABEN_PATH], EU_VORHABEN_PATH],
      [LEVEL_PAGE_NAME_DE[EU_ANLIEGEN_PATH], EU_ANLIEGEN_PATH],
    ])
    expect([BUND_BLOCKS_DE.drafts.heading, BUND_BLOCKS_DE.anliegen.heading, LAENDER_BLOCKS_DE.drafts.heading])
      .toEqual(['Entwürfe des Bundes', 'Anliegen an das Parlament', 'Entwürfe der Länder'])
    expect(BUND_BLOCKS_DE.anliegen.to).toBe(BUND_ANLIEGEN_PATH)
  })

  it('open the drafts\' heading links on the running Begutachtungen, the set the number counts', () => {
    expect(BUND_BLOCKS_DE.drafts.to).toBe(`${BUND_DRAFTS_PATH}?status=open&station=begutachtung`)
    expect(LAENDER_BLOCKS_DE.drafts.to).toBe(`${LAENDER_DRAFTS_PATH}?status=open&station=begutachtung`)
  })

  it('keep the homepage\'s door „Stellung nehmen im Parlament" on the Bund\'s page, to the tab „Parlament"', () => {
    expect(BUND_BLOCKS_DE.drafts.parlament).toMatchObject({
      label: 'Stellung nehmen im Parlament',
      href: `${BUND_DRAFTS_PATH}?status=open&station=parlament`,
      subject: 'Die Vorlagen, zu denen Stellung genommen werden kann,',
    })
    expect(BUND_BLOCKS_DE.drafts.parlament.note).toMatch(/^Auch zu einer Regierungsvorlage kann Stellung genommen werden – freigegebene Stellungnahmen gehen an die parlamentarischen Klubs\. /)
  })

  it('write no host name and spell „Paragraph", never „Paragraf"', () => {
    const words = JSON.stringify({ EU_BLOCKS_DE, BUND_BLOCKS_DE, LAENDER_BLOCKS_DE, LEVEL_PAGES_DE })
    expect(words).not.toMatch(/Paragraf/)
    expect(words).not.toMatch(/https?:/)
  })

  it('lead under the open drafts to the whole list', () => {
    expect(BUND_BLOCKS_DE.drafts.all).toEqual({ label: 'Alle Entwürfe des Bundes, auch abgeschlossene', href: BUND_DRAFTS_PATH })
    expect(LAENDER_BLOCKS_DE.drafts.all).toEqual({ label: 'Alle Entwürfe der Länder, auch abgeschlossene', href: LAENDER_DRAFTS_PATH })
  })

  it('give each level a search title of its own and its group on /wege', () => {
    for (const level of SITE_LEVELS) {
      const de = LEVEL_PAGES_DE[level]
      expect(de.description).toBe(de.lede)
      expect(de.wegeLink.href).toBe(`/wege#${level}`)
      expect(de.wegeLink.label).toMatch(/^So entsteht .+: Wege der Gesetzgebung$/)
    }
    expect(SITE_LEVELS.map((l) => LEVEL_PAGES_DE[l].searchTitle)).toEqual(['Gesetzgebung der EU', 'Gesetzgebung des Bundes', 'Gesetzgebung der Länder'])
  })
})

describe('a preview', () => {
  it('of the Anliegen: three open ones in the list\'s order, and the list\'s „N offen"', () => {
    const r = anliegenList([anliegenRow(1), anliegenRow(2, { open: false }), anliegenRow(3), anliegenRow(4), anliegenRow(5)])
    const p = anliegenPreview(r)
    if (p === 'unread') throw new Error('read')
    // „Stand", the newest step first; the closed one left out.
    expect(p.rows.map((v) => v.title)).toEqual(['Anliegen 5', 'Anliegen 4', 'Anliegen 3'])
    expect(p.total).toBe(4)
    expect(p.total).toBe(anliegenOpenCount(r).open)
    expect(p.empty).toBeNull()
  })

  it('of the Anliegen: none open in words, and no such claim while a kind was not read', () => {
    expect(anliegenPreview(anliegenList([anliegenRow(1, { open: false })]))).toMatchObject({ rows: [], total: 0, empty: 'Derzeit kein Anliegen offen', notes: [] })
    const unread = anliegenPreview(anliegenList([], { unread: { kinds: ['volksbegehren'] } }))
    if (unread === 'unread') throw new Error('read')
    expect(unread.empty).toBeNull()
    expect(unread.notes).toHaveLength(1)
  })

  it('of the Commission\'s windows: the three that close next, and the list\'s count', () => {
    const r = fenster([openWindow(1, '2027-03-01'), openWindow(2, '2026-12-20'), openWindow(3, '2027-01-15'), openWindow(4, '2026-12-31')])
    const p = fensterPreview(r)
    if (p === 'unread') throw new Error('read')
    expect(p.rows.map((h) => h.title)).toEqual(['Vorhaben 2', 'Vorhaben 4', 'Vorhaben 3'])
    expect(p.total).toBe(euFensterView(r).counts.alle)
    expect(p.total).toBe(4)
    expect(p.rows.every((h) => h.to?.startsWith('/eu-recht/initiative/'))).toBe(true)
  })

  it('of the windows: the page cap said, none in words, a portal not read a failure', () => {
    const cut = fensterPreview(fenster([openWindow(1, '2027-01-01')], { read: 100, total: 140 }))
    if (cut === 'unread') throw new Error('read')
    expect(cut.notes).toHaveLength(1)
    expect(fensterPreview(fenster([]))).toMatchObject({ total: 0, empty: 'Derzeit keine offene Frist' })
    expect(fensterPreview(fenster(null))).toBe('unread')
  })

  it('of the Citizens\' Initiatives: the list\'s order, its count, a register not read a failure', () => {
    const p = eciPreview(eci([eciRow(1, '2027-05-01'), eciRow(2, '2027-02-01'), eciRow(3, '2027-08-01'), eciRow(4, '2027-03-01')]))
    if (p === 'unread') throw new Error('read')
    expect(p.rows.map((h) => h.title)).toEqual(['Initiative 2', 'Initiative 4', 'Initiative 1'])
    expect(p.total).toBe(4)
    expect(eciPreview(eci([]))).toMatchObject({ total: 0, empty: 'Derzeit keine Initiative in der Sammlung' })
    expect(eciPreview(eci(null))).toBe('unread')
  })

  it('of the directives: the next deadlines, the Commission\'s own left out, the count the list states', () => {
    const r = umsetzung([
      directive('a', '2027-06-01'),
      directive('b', '2027-01-01', 'delegierte-richtlinie'),
      directive('c', '2026-12-10'),
      directive('d', '2026-01-01'),
      directive('e', '2028-01-01'),
      directive('f', '2027-03-01'),
    ])
    const p = umsetzungPreview(r, TODAY)
    if (p === 'unread') throw new Error('read')
    expect(p.rows.map((h) => h.key)).toEqual(['c', 'f', 'a'])
    expect(p.total).toBe(4)
    expect(p.total).toBe(euUmsetzungRunningCount(euUmsetzungView(r, TODAY)))
    expect(umsetzungPreview(umsetzung([directive('d', '2026-01-01')]), TODAY)).toMatchObject({ total: 0, empty: 'Keine Richtlinie mit laufender Frist' })
    expect(umsetzungPreview(umsetzung(null), TODAY)).toBe('unread')
  })

  it('keeps three rows at most', () => {
    const p = eciPreview(eci([1, 2, 3, 4, 5].map((n) => eciRow(n, `2027-0${n}-01`))))
    if (p === 'unread') throw new Error('read')
    expect(p.rows).toHaveLength(LEVEL_PREVIEW_ROWS)
    expect(LEVEL_PREVIEW_ROWS).toBe(3)
  })
})

describe('a preview\'s box and number', () => {
  const block = EU_BLOCKS_DE[1]!
  const answered = fensterPreview(fenster([openWindow(1, '2027-01-01')]))

  it('stands in its loading line while the answer is on its way, the server\'s missed deadline included', () => {
    expect(previewBoxState('loading', null, block)).toEqual({ loading: 'Offene Fristen werden geladen …' })
    expect(previewTotal('loading', null)).toBeUndefined()
  })

  it('states a failure, or a source not read, as a gap sentence, never a zero', () => {
    const failed = { failed: { text: 'Gerade nicht abrufbar: die offenen Fristen der Kommission.' } }
    expect(previewBoxState('failed', null, block)).toEqual(failed)
    expect(previewBoxState('ready', 'unread', block)).toEqual(failed)
    expect(previewTotal('ready', 'unread')).toBeUndefined()
    expect(previewTotal('failed', answered)).toBeUndefined()
  })

  it('gives way to the rows or the words for none once answered, with the number', () => {
    expect(previewBoxState('ready', answered, block)).toBeNull()
    expect(previewTotal('ready', answered)).toBe(1)
  })
})

describe('the Bund\'s open box', () => {
  it('waits for the Ministerialentwürfe, and for the RIS half only while nothing stands', () => {
    expect(bundOpenBoxState('loading', 'ready', 0)).toEqual({ loading: 'Offene Entwürfe werden geladen …' })
    expect(bundOpenBoxState('ready', 'loading', 0)).toEqual({ loading: 'Offene Entwürfe werden geladen …' })
    expect(bundOpenBoxState('ready', 'loading', 2)).toBeNull()
    expect(bundOpenBoxState('ready', 'ready', 0)).toBeNull()
  })

  it('states the Ministerialentwürfe\'s failure as a gap sentence', () => {
    expect(bundOpenBoxState('failed', 'ready', 0)).toEqual({ failed: { text: 'Gerade nicht abrufbar: die offenen Entwürfe.' } })
  })
})

describe('„Nach Land"', () => {
  it('is a row per Land in their order, each to its own list', () => {
    const rows = landLevelRows('ready', laender({ sbg: 3 }))
    expect(rows.map((r) => r.land)).toEqual([...LAND_CODES])
    expect(rows.map((r) => r.href)).toEqual(LAND_CODES.map(landListPath))
    expect(rows.find((r) => r.land === 'sbg')!.label).toBe('Salzburg')
  })

  it('counts what is open as the choice „Land" counts it, and none in words', () => {
    const rows = landLevelRows('ready', laender({ sbg: 3 }))
    expect(rows.find((r) => r.land === 'sbg')!.status).toEqual({ kind: 'answered', text: '3 offen', notes: [], open: true })
    expect(rows.find((r) => r.land === 'w')!.status).toEqual({ kind: 'answered', text: 'Derzeit keiner offen', notes: [], open: false })
  })

  it('shows a Land that was not read with its gap, never a number', () => {
    const rows = landLevelRows('ready', laender({ ktn: 2 }, { ktn: 'unavailable', noe: 'unreadable' }))
    expect(rows.find((r) => r.land === 'ktn')!.status).toEqual({ kind: 'failed', text: 'Gerade nicht abrufbar: die Entwürfe in Begutachtung.' })
    expect(rows.find((r) => r.land === 'noe')!.status).toEqual({ kind: 'failed', text: 'Nicht lesbar: die Entwürfe in Begutachtung.' })
  })

  it('stands in the loading words while the answer is on its way, and every row in its gap where it failed as a whole', () => {
    for (const r of landLevelRows('loading', null)) expect(r.status).toEqual({ kind: 'loading', text: 'Wird geladen …' })
    for (const r of landLevelRows('failed', null)) expect(r.status.kind).toBe('failed')
  })
})

describe('the three pages', () => {
  const page = (level: string) => readFileSync(`app/pages/${level}/index.vue`, 'utf8')

  it('open with the level\'s word as H1 and keep the outline: h1, the blocks\' h2, the rows\' h3', () => {
    for (const level of ['eu', 'bund', 'laender'] as const) {
      const source = page(level)
      expect(source, level).toMatch(new RegExp(`<h1 class="page-title">\\s*\\{\\{ SITE_LEVEL_LABEL_DE\\.${level} \\}\\}\\s*</h1>`))
      expect(source, level).not.toMatch(/<h[456]\b/)
      expect(source, level).not.toMatch(/heading-level="[45]"/)
    }
  })

  it('ask every source through `useLateFetch`, under a key of the page\'s own', () => {
    for (const level of ['eu', 'bund', 'laender'] as const) {
      const source = page(level)
      expect(source, level).not.toMatch(/\buseFetch\b/)
      const keys = [...source.matchAll(/key: '([^']+)'/g)].map((m) => m[1])
      expect(keys.length, level).toBeGreaterThan(0)
      for (const key of keys) expect(key, level).toBe(`level-${level}`)
    }
  })
})

/* The number the homepage's row states is the heading's, by the same
 * function (10.12.2026). */
describe('the numbers the homepage shares', () => {
  it('count the Bund\'s open drafts as the box holds them, once the Ministerialentwürfe answered and the RIS half is not on its way', () => {
    const me = [draftSummary({ inr: 1, active: true }), draftSummary({ inr: 2, active: true })]
    const ris = [risConsultation({ id: 'a' }), risConsultation({ id: 'b' }), risConsultation({ id: 'c' })]
    expect(bundOpenTotal('ready', 'ready', me.length, ris.length)).toBe(draftRows(me, ris).length)
    expect(bundOpenTotal('loading', 'ready', 2, 3)).toBeUndefined()
    expect(bundOpenTotal('failed', 'ready', 0, 3)).toBeUndefined()
    expect(bundOpenTotal('ready', 'loading', 2, 0)).toBeUndefined()
    // A failed RIS half holds nothing back; its count is not read.
    expect(bundOpenTotal('ready', 'failed', 2, 3)).toBe(2)
  })

  it('say the RIS half\'s failure in the gap sentence of the box\'s head', () => {
    expect(BUND_RIS_GAP_DE).toBe(`${GAP_LEAD_DE.unavailable}: die Verordnungsentwürfe aus dem RIS.`)
  })

  it('count the Länder\'s open drafts as the box holds them, with the Länder not read', () => {
    const answer = laender({ sbg: 2, w: 1 }, { ktn: 'unreadable' })
    const count = laenderOpenCountOf(answer)
    expect(count.open).toBe(draftRows([], [], [], answer.items).length)
    expect(count.unread.map((s) => [s.land, s.state])).toEqual([['ktn', 'unreadable']])
    expect(laenderOpenTotal('ready', count.open)).toBe(3)
    expect(laenderOpenTotal('loading', 0)).toBeUndefined()
    expect(laenderOpenTotal('failed', 0)).toBeUndefined()
    expect(unreadLandDe(count.unread[0]!)).toBe(`${GAP_LEAD_DE.unreadable}: Kärnten.`)
  })

  it('keep of the Commission\'s windows the count and its notes, never the rows', () => {
    const data = fenster([openWindow(1, '2026-12-20'), openWindow(2, '2026-12-30')], { read: 2, total: 5 })
    const count = levelCountOf(fensterPreview(data))
    expect(count).not.toBe('unread')
    expect(count).toEqual({ total: euFensterView(data).counts.alle, empty: null, notes: (fensterPreview(data) as { notes: string[] }).notes })
    expect(levelCountOf(fensterPreview(fenster(null)))).toBe('unread')
  })
})

describe('the Bund\'s „Zuletzt Gesetz geworden" and „Wo am meisten mitgeredet wurde"', () => {
  it('know a fallback only where both periods are known and differ', () => {
    expect(isFallbackGp('XXVII', 'XXVIII')).toBe(true)
    expect(isFallbackGp('XXVIII', 'XXVIII')).toBe(false)
    expect(isFallbackGp(null, 'XXVIII')).toBe(false)
    expect(isFallbackGp('XXVII', null)).toBe(false)
  })

  it('link the Bundesgesetzblatt and the ranking, the period only during a fallback', () => {
    expect(bundEnactedHref('XXVIII', 'XXVIII')).toBe(`${BUND_DRAFTS_PATH}?station=bgbl`)
    expect(bundEnactedHref('XXVII', 'XXVIII')).toBe(`${BUND_DRAFTS_PATH}?station=bgbl&gp=XXVII`)
    expect(rankedHref('XXVIII', 'XXVIII')).toBe(`${BUND_DRAFTS_PATH}?art=gesetz&sort=stellungnahmen`)
    expect(rankedHref('XXVII', 'XXVIII')).toBe(`${BUND_DRAFTS_PATH}?art=gesetz&sort=stellungnahmen&gp=XXVII`)
  })

  it('keep their sentences, the fallback\'s in place of the ordinary one', () => {
    expect(bundEnactedLineDe('XXVIII', 'XXVIII')).toBe('Die jüngsten Kundmachungen im Bundesgesetzblatt aus der XXVIII. Gesetzgebungsperiode – und die Begutachtung, aus der sie hervorgegangen sind. Der Nationalrat beschließt in Blöcken: zwischen zwei Plenarwochen ändert sich hier nichts.')
    expect(bundEnactedLineDe('XXVII', 'XXVIII')).toBe('Aus der XXVIII. Gesetzgebungsperiode ist noch kein Entwurf kundgemacht. Hier stehen deshalb die jüngsten Kundmachungen im Bundesgesetzblatt aus der XXVII. Gesetzgebungsperiode – und die Begutachtung, aus der sie hervorgegangen sind.')
    expect(bundEnactedEmptyDe('XXVIII')).toBe('Aus der XXVIII. Gesetzgebungsperiode ist bisher kein Entwurf im Bundesgesetzblatt kundgemacht worden.')
    const from = formatDateDe(gpWindow('XXVIII')!.from)
    expect(rankedLineDe('XXVIII', 'XXVIII')).toBe(`Die Entwürfe mit den meisten Stellungnahmen der XXVIII. Gesetzgebungsperiode (seit ${from}) – offene und abgeschlossene – und daneben, was aus ihnen geworden ist.`)
    expect(rankedLineDe('XXVII', 'XXVIII')).toMatch(/^Die XXVIII\. Gesetzgebungsperiode hat dafür noch zu wenige Begutachtungen\. Hier stehen deshalb die Entwürfe mit den meisten Stellungnahmen der XXVII\. Gesetzgebungsperiode/)
  })

  it('keep three rows of each, the period of the newest laws with them', () => {
    const items = [1, 2, 3, 4, 5].map((inr) => ({ ...draftSummary({ inr }), rvCitation: null, bgblNumber: null }))
    expect(enactedPreviewOf({ gp: 'XXVIII', items })).toEqual({ gp: 'XXVIII', items: items.slice(0, LEVEL_PREVIEW_ROWS) })
    expect(rankedRowsView(items, null)).toHaveLength(LEVEL_PREVIEW_ROWS)
  })

  it('say the outcomes on their way or failed only where a closed row is shown', () => {
    const open = [draftSummary({ inr: 1, active: true })]
    const closed = [draftSummary({ inr: 2, active: false })]
    expect(rankedOutcomesLine(open, 'loading')).toBeNull()
    expect(rankedOutcomesLine(closed, 'loading')).toBe('Was aus den Entwürfen wurde, wird noch geladen.')
    expect(rankedOutcomesLine(closed, 'failed')).toBe('Was aus den Entwürfen wurde, ist gerade nicht abrufbar.')
    expect(rankedOutcomesLine(closed, 'ready')).toBeNull()
  })
})

describe('the Länder\'s open drafts without rows', () => {
  it('say none open in words true for what was read, and nothing where no Land could be read', () => {
    expect(laenderOpenEmptyDe(0)).toBe('Derzeit ist in keinem Land eine Begutachtung offen.')
    expect(laenderOpenEmptyDe(2)).toBe('In den übrigen Ländern ist derzeit keine Begutachtung offen.')
    expect(laenderOpenEmptyDe(8)).toBe('Im übrigen Land ist derzeit keine Begutachtung offen.')
    expect(laenderOpenEmptyDe(9)).toBeNull()
  })
})

describe('the Länder\'s „Zuletzt Gesetz geworden"', () => {
  it('holds the Länder the monitor follows to the Landesgesetzblatt, and names the others once', () => {
    expect(LAENDER_TO_BGBL).toEqual(['bgld', 'ktn', 'ooe', 'sbg', 'stmk', 't', 'w'])
    expect(LAENDER_NOT_TO_BGBL_DE).toBe(`${GAP_LEAD_DE.outOfScope}: die Entwürfe von Niederösterreich und Vorarlberg, sobald ihre Begutachtung endet.`)
  })

  it('links the Länder\'s list at the Landesgesetzblatt, the period only during a fallback', () => {
    expect(laenderEnactedHref(null)).toBe(`${LAENDER_DRAFTS_PATH}?station=bgbl`)
    expect(laenderEnactedHref('XXVII')).toBe(`${LAENDER_DRAFTS_PATH}?station=bgbl&gp=XXVII`)
  })

  it('names the window under the heading, and our search where a row rests on it', () => {
    const from = formatDateDe(gpWindow('XXVIII')!.from)
    expect(laenderEnactedLineDe('XXVIII', false))
      .toBe(`Die jüngsten Kundmachungen in den Landesgesetzblättern aus Begutachtungen seit dem ${from} – und die Begutachtung, aus der sie hervorgegangen sind.`)
    expect(laenderEnactedLineDe('XXVIII', true)).toMatch(/ Wo ein Land die Kundmachung nicht selbst verzeichnet, hat sie unsere Suche im RIS gefunden\.$/)
    expect(laenderEnactedLineDe(null, false)).toBe('Die jüngsten Kundmachungen in den Landesgesetzblättern – und die Begutachtung, aus der sie hervorgegangen sind.')
  })

  it('says none promulgated in words true for what was read, and nothing where none could be read', () => {
    expect(laenderEnactedEmptyDe([])).toBe('In keinem Land, das der Monitor bis zum Landesgesetzblatt verfolgt, ist aus Begutachtungen dieses Zeitraums bisher ein Gesetz kundgemacht worden.')
    expect(laenderEnactedEmptyDe(['sbg'])).toBe('In den übrigen Landesgesetzblättern ist aus Begutachtungen dieses Zeitraums bisher kein Gesetz kundgemacht worden.')
    expect(laenderEnactedEmptyDe(LAENDER_TO_BGBL.slice(1))).toBe('Im übrigen Landesgesetzblatt ist aus Begutachtungen dieses Zeitraums bisher kein Gesetz kundgemacht worden.')
    expect(laenderEnactedEmptyDe([...LAENDER_TO_BGBL])).toBeNull()
  })

  it('keeps of the answer the rows of the Länder followed that far, three at most, newest first as they came', () => {
    const row = (land: LandCode, id: string) => ({ land, id }) as unknown as Parameters<typeof laenderEnactedPreviewOf>[0]['enacted'][number]
    const enacted = [row('noe', 'a'), row('sbg', 'b'), row('vbg', 'c'), row('w', 'd'), row('t', 'e'), row('ktn', 'f')]
    const kept = laenderEnactedPreviewOf({ gp: 'XXVIII', enacted, sources: [] })
    expect(kept.rows.map((r) => r.id)).toEqual(['b', 'd', 'e'])
    expect(kept.gp).toBe('XXVIII')
  })

  it('says once why the Länder have no ranking', () => {
    expect(LAENDER_RANKED_GAP_DE).toBe(`${GAP_LEAD_DE.outOfScope}: wo in den Ländern am meisten mitgeredet wurde. Für die Länder zählt der Monitor keine Stellungnahmen.`)
  })
})

describe('the Länder that could not be read', () => {
  const ok = (land: LandCode) => ({ land, state: 'ok' as const, listUrl: `https://example.invalid/${land}` })

  it('names a Land whose source failed or could not be read, with the source\'s own state', () => {
    const sources = [ok('w'), { ...ok('sbg'), state: 'unreadable' as const }, { ...ok('t'), state: 'unavailable' as const }]
    expect(unreadLandSources(['w', 'sbg', 't'], sources).map((s) => [s.land, s.state])).toEqual([
      ['sbg', 'unreadable'],
      ['t', 'unavailable'],
    ])
  })

  it('counts a Land the answer does not name as not reached, never as none open', () => {
    expect(unreadLandSources(['w', 'ktn'], [ok('w')])).toEqual([{ land: 'ktn', state: 'unavailable', listUrl: '' }])
    expect(unreadLandSources(['w'], undefined).map((s) => s.land)).toEqual(['w'])
  })

  it('asks only about the Länder given', () => {
    expect(unreadLandSources(['w'], [ok('w'), { ...ok('sbg'), state: 'unreadable' as const }])).toEqual([])
  })
})
