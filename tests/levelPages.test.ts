import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LAENDER_COUNT_GAP_DE } from '../app/utils/draftListCopy'
import type {
  AnliegenListResponse,
  AnliegenRow,
  AntragRow,
  DraftSummary,
  EciOpenRow,
  EuBuergerinitiativenResponse,
  EuFensterResponse,
  EuOpenInitiative,
  EuUmsetzungResponse,
  EuUmsetzungRow,
  FederalLaw,
  FederalLawsOfPeriod,
  LaenderResponse,
  LandCode,
  LandSourceState,
  OpenVorlage,
} from '../shared/types'
import { compareRowsByFrist, draftRows, meRow, risRow } from '../shared/utils/draftOrder'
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
  SITE_LEVELS,
} from '../shared/utils/levelPaths'
import { anliegenOpenCount } from '../app/utils/anliegenView'
import { draftFiltersFromQuery, openVorlagenAtStations, viewAdmitsMinisterialentwurf } from '../app/utils/draftFilters'
import { landChoiceAnswerOf } from '../app/utils/landChoice'
import { euFensterView } from '../app/utils/euFenster'
import { euUmsetzungRunningCount, euUmsetzungView } from '../app/utils/euUmsetzung'
import {
  BUND_BLOCKS_DE,
  BUND_RIS_GAP_DE,
  EU_BLOCKS_DE,
  euBlockDe,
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
  fensterPreview,
  isFallbackGp,
  laenderEnactedEmptyDe,
  laenderEnactedHref,
  laenderEnactedLineDe,
  laenderEnactedPreviewOf,
  laenderOpenCountOf,
  laenderOpenBoxWithoutRows,
  laenderOpenEmptyDe,
  laenderOpenTotal,
  levelCountOf,
  parlamentTabPreview,
  PARLAMENT_TAB_VIEW,
  previewBoxState,
  previewTotal,
  type ParlamentSources,
  bundDashboardPreviewOf,
  firstRowsOf,
  laenderPagePreviewOf,
  meAtTabOf,
  risPreviewOf,
  vorlagenAtTabsOf,
  rankedHref,
  rankedLineDe,
  bgblDraftsOf,
  bgblLawsOf,
  bundDecidedRows,
  bundEnactedPreview,
  openAntraegeOf,
  type BgblDrafts,
  type BgblLaws,
  type OpenAntraege,
  type PageSource,
  rankedBoxState,
  rankedOutcomesLine,
  rankedRowsView,
  umsetzungPreview,
  unreadLaenderDe,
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
  path: `/eu/richtlinien/2024/${celex}`,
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
    // Where a reader can take part first, named by what the reader does (11.12.2026).
    expect(EU_BLOCKS_DE.map((b) => [b.heading, b.to])).toEqual([
      ['Rückmeldung geben', EU_VORHABEN_PATH],
      ['Anliegen unterstützen', EU_ANLIEGEN_PATH],
      [EU_PAGE_TITLE_DE, EU_COUNTRY_PATH],
    ])
    expect([BUND_BLOCKS_DE.stellung.heading, BUND_BLOCKS_DE.drafts.heading, BUND_BLOCKS_DE.anliegen.heading, BUND_BLOCKS_DE.enacted.heading, BUND_BLOCKS_DE.ranked.heading, LAENDER_BLOCKS_DE.drafts.heading])
      .toEqual(['Stellung nehmen', 'Begutachtung', 'Anliegen unterstützen', 'Zuletzt Gesetz geworden', 'Wo am meisten mitgeredet wurde', 'Stellung nehmen'])
    expect(BUND_BLOCKS_DE.anliegen.to).toBe(BUND_ANLIEGEN_PATH)
  })

  it('open the drafts\' heading links on the running Begutachtungen, the set the number counts', () => {
    expect(BUND_BLOCKS_DE.drafts.to).toBe(`${BUND_DRAFTS_PATH}?status=open&station=begutachtung`)
    expect(LAENDER_BLOCKS_DE.drafts.to).toBe(`${LAENDER_DRAFTS_PATH}?status=open&station=begutachtung`)
  })

  it('show the Parliament\'s stations of „Stellung nehmen" as two lists, each linking its one tab of the Bund\'s list', () => {
    // The block's own link: every station at once, the list's tab „Alle".
    expect(BUND_BLOCKS_DE.stellung).toMatchObject({ to: `${BUND_DRAFTS_PATH}?status=open`, noun: 'mit „Stellungnahme möglich“' })
    const P = BUND_BLOCKS_DE.parlament
    expect(P.subject).toBe('Die Vorlagen, zu denen Stellung genommen werden kann,')
    // Where a Stellungnahme in Parliament goes, never what it achieves (framing.md).
    expect(BUND_BLOCKS_DE.stellung.note).toMatch(/Dort gehen freigegebene Stellungnahmen an die parlamentarischen Klubs\. Eine veröffentlichte Frist gibt es dafür nicht/)
    expect(P.tabs.rv).toMatchObject({ heading: 'Regierungsvorlage', to: `${BUND_DRAFTS_PATH}?status=open&station=rv` })
    // „Parlament" narrowed to the Vorlagen (18.12.2026): the motions are „Offene Anträge"'s.
    expect(P.tabs.parlament).toMatchObject({
      heading: 'Parlament',
      to: `${BUND_DRAFTS_PATH}?status=open&station=parlament&wer=ministerien`,
      noun: 'Vorlagen unter „Parlament“',
      note: 'Vorlagen, die der Nationalrat schon im Plenum behandelt hat.',
    })
  })

  it('write no host name and spell „Paragraph", never „Paragraf"', () => {
    const words = JSON.stringify({ EU_BLOCKS_DE, BUND_BLOCKS_DE, LAENDER_BLOCKS_DE, LEVEL_PAGES_DE })
    expect(words).not.toMatch(/Paragraf/)
    expect(words).not.toMatch(/https?:/)
  })

  it('lead from the page\'s head to the whole list, by its short name', () => {
    expect(BUND_BLOCKS_DE.drafts.all).toEqual({ label: 'Alle Entwürfe', href: BUND_DRAFTS_PATH })
    expect(LAENDER_BLOCKS_DE.drafts.all).toEqual({ label: 'Alle Entwürfe', href: LAENDER_DRAFTS_PATH })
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
    expect(p.rows.every((h) => h.path.startsWith('/eu/initiativen/'))).toBe(true)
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
  const block = euBlockDe('eu-vorhaben')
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

  it('puts the RIS half\'s failure in the rows\' place only where no row stands, never an empty box (10.12.2026)', () => {
    // No Ministerialentwurf open and RIS failed: the gap is why the box may not say „keine offen".
    expect(bundOpenBoxState('ready', 'failed', 0)).toEqual({ failed: { text: BUND_RIS_GAP_DE } })
    // Beside rows that stand the page says it in the box's head, and the rows stay.
    expect(bundOpenBoxState('ready', 'failed', 2)).toBeNull()
    // The Ministerialentwürfe's own state goes first.
    expect(bundOpenBoxState('loading', 'failed', 0)).toEqual({ loading: 'Offene Entwürfe werden geladen …' })
    expect(bundOpenBoxState('failed', 'failed', 0)).toEqual({ failed: { text: 'Gerade nicht abrufbar: die offenen Entwürfe.' } })
  })
})

describe('the three pages', () => {
  const page = (level: string) => readFileSync(`app/pages/${level}/index.vue`, 'utf8')

  /* Lists inside a block (11.12.2026), on `/bund` only: the three stations
   * and „Offene Anträge" of „Stellung nehmen", „Wo am meisten mitgeredet
   * wurde" in „Was aus den Entwürfen wurde" until 19.12.2026, each an h3 by
   * `ListHeader` with its rows h4 (since then a section of its own); and since 19.12.2026 „Im Nationalrat beschlossen,
   * noch nicht kundgemacht" in „Zuletzt Gesetz geworden", an h3 without a
   * link, its rows h4. */
  it('open with the level\'s word as H1 and keep the outline: h1, the blocks\' h2, the rows\' h3', () => {
    for (const level of ['eu', 'bund', 'laender'] as const) {
      const source = page(level)
      expect(source, level).toMatch(new RegExp(`<h1 class="page-title">\\s*\\{\\{ SITE_LEVEL_LABEL_DE\\.${level} \\}\\}\\s*</h1>`))
      expect(source, level).not.toMatch(/<h[456]\b/)
      expect(source, level).not.toMatch(/heading-level="5"/)
      const nested = [...source.matchAll(/heading-level="4"/g)].length
      const subHeadings = [...source.matchAll(/:level="3"|<h3 /g)].length
      // Five since 17.12.2026: „Offene Anträge" in „Stellung nehmen". Four
      // since 19.12.2026: „Wo am meisten mitgeredet wurde" is a section of
      // its own, its rows h3, and „Im Nationalrat beschlossen …" came in.
      expect(nested, level).toBe(level === 'bund' ? 4 : 0)
      expect(subHeadings, level).toBe(level === 'bund' ? 4 : 0)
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
    expect(unreadLaenderDe(count.unread)).toEqual([`${GAP_LEAD_DE.unreadable}: Kärnten.`])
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
    expect(bundEnactedHref('XXVIII', 'XXVIII')).toBe(`${BUND_DRAFTS_PATH}?station=bgbl&norm=gesetz`)
    expect(bundEnactedHref('XXVII', 'XXVIII')).toBe(`${BUND_DRAFTS_PATH}?station=bgbl&norm=gesetz&gp=XXVII`)
    expect(rankedHref('XXVIII', 'XXVIII')).toBe(`${BUND_DRAFTS_PATH}?norm=gesetz&begutachtung=mit&sort=stellungnahmen`)
    expect(rankedHref('XXVII', 'XXVIII')).toBe(`${BUND_DRAFTS_PATH}?norm=gesetz&begutachtung=mit&sort=stellungnahmen&gp=XXVII`)
  })

  it('keep their sentences, the fallback\'s in place of the ordinary one', () => {
    expect(bundEnactedLineDe('XXVIII', 'XXVIII')).toBe('Die jüngsten Gesetze im Bundesgesetzblatt aus der XXVIII. Gesetzgebungsperiode, gleich auf welchem Weg sie in den Nationalrat kamen: aus einer Begutachtung, als Regierungsvorlage oder als Antrag. Der Nationalrat beschließt in Blöcken: zwischen zwei Plenarwochen ändert sich hier nichts.')
    expect(bundEnactedLineDe('XXVII', 'XXVIII')).toBe('Aus der XXVIII. Gesetzgebungsperiode ist noch kein Gesetz kundgemacht. Hier stehen deshalb die jüngsten Gesetze im Bundesgesetzblatt aus der XXVII. Gesetzgebungsperiode, gleich auf welchem Weg sie in den Nationalrat kamen: aus einer Begutachtung, als Regierungsvorlage oder als Antrag.')
    expect(bundEnactedEmptyDe('XXVIII')).toBe('Aus der XXVIII. Gesetzgebungsperiode ist bisher kein Gesetz im Bundesgesetzblatt kundgemacht worden.')
    const from = formatDateDe(gpWindow('XXVIII')!.from)
    expect(rankedLineDe('XXVIII', 'XXVIII')).toBe(`Die Entwürfe der XXVIII. Gesetzgebungsperiode (seit ${from}) mit den meisten Stellungnahmen in der Begutachtung – offene und abgeschlossene – und daneben, was aus ihnen geworden ist.`)
    expect(rankedLineDe('XXVII', 'XXVIII')).toMatch(/^Die XXVIII\. Gesetzgebungsperiode hat dafür noch zu wenige Begutachtungen\. Hier stehen deshalb die Entwürfe der XXVII\. Gesetzgebungsperiode \(seit [\d.]+\) mit den meisten Stellungnahmen in der Begutachtung/)
  })

  it('keep three rows of the ranking', () => {
    const items = [1, 2, 3, 4, 5].map((inr) => draftSummary({ inr }))
    expect(rankedRowsView(items, null)).toHaveLength(LEVEL_PREVIEW_ROWS)
  })

  it('say the outcomes on their way or failed only where a closed row is shown', () => {
    const open = [draftSummary({ inr: 1, active: true })]
    const closed = [draftSummary({ inr: 2, active: false })]
    expect(rankedOutcomesLine(open, 'loading')).toBeNull()
    expect(rankedOutcomesLine(closed, 'loading')).toBe('Was aus den Entwürfen wurde, wird noch geladen.')
    // A failure is a gap sentence with its lead word, as every note in a box's head (10.12.2026).
    expect(rankedOutcomesLine(closed, 'failed')).toBe('Gerade nicht abrufbar: was aus den Entwürfen wurde.')
    expect(rankedOutcomesLine(closed, 'ready')).toBeNull()
  })

  it('give the ranking the dashboard\'s wait and failure in the rows\' place, never silence (11.12.2026)', () => {
    expect(rankedBoxState('loading')).toEqual({ loading: BUND_BLOCKS_DE.ranked.loading })
    expect(rankedBoxState('failed')).toEqual({ failed: { text: `${GAP_LEAD_DE.unavailable}: die Entwürfe mit den meisten Stellungnahmen.` } })
    expect(rankedBoxState('ready')).toBeNull()
  })
})

describe('„Zuletzt Gesetz geworden": every new law of the Bund (19.12.2026)', () => {
  const gazette = (n: number) => `Bundesgesetzblatt I Nr. ${n}/2026`
  /** A Ministerialentwurf whose law is promulgated; `motion` the Initiativantrag its text came as. */
  const meAt = (inr: number, n: number, motion?: string): DraftSummary =>
    draftSummary({ inr, citation: `${inr}/ME`, chain: { station: 'bgbl', bgblNumber: gazette(n), ...(motion ? { motionCitation: motion, motionRoute: 'antrag' } : {}) } as DraftSummary['chain'] })
  const law = (n: number, item: Partial<FederalLaw['item']> = {}): FederalLaw => ({
    bgblNumber: `BGBl. I Nr. ${n}/2026`,
    bgblDate: '2026-12-01',
    item: { kind: 'rv', gp: 'XXVIII', inr: 500 + n, citation: `${500 + n} d.B.`, parliamentUrl: '', ...item } as FederalLaw['item'],
    title: `Gesetz ${n}`,
    decidedAt: null,
    consultation: 'none',
    committee: null,
  } as FederalLaw)
  const antrag = (inr: number, over: Partial<AntragRow> = {}): AntragRow => ({
    kind: 'initiativantrag', gp: 'XXVIII', inr, citation: `${inr}/A`, title: `Antrag ${inr}`, moverClubs: [], date: '2026-11-18',
    parliamentUrl: '', state: 'promulgated', bgbl: null, mergedWith: null, statementCount: 0, statementCountState: 'ok', ...over,
  } as AntragRow)
  const ready = <T>(data: T): PageSource<T> => ({ state: 'ready', data })
  const loading: PageSource<never> = { state: 'loading', data: null }
  const failed: PageSource<never> = { state: 'failed', data: null }
  const drafts = (items: DraftSummary[], stationsAvailable = true): BgblDrafts => bgblDraftsOf({ gp: 'XXVIII', items, stationsAvailable })
  const laws = (withoutDraft: FederalLaw[], over: Partial<FederalLawsOfPeriod> = {}): BgblLaws =>
    bgblLawsOf({ gp: 'XXVIII', available: true, gap: null, coversFrom: '2024-01-01', withoutDraft: withoutDraft as FederalLawsOfPeriod['withoutDraft'], others: [], ...over })
  const anträge = (items: AntragRow[], over: Partial<OpenAntraege> = {}): OpenAntraege =>
    ({ ...openAntraegeOf({ gp: 'XXVIII', items, bgblUnread: false } as unknown as Parameters<typeof openAntraegeOf>[0]), ...over })
  const titles = (p: { rows: { title: string }[] }) => p.rows.map((r) => r.title)

  it('merges drafts, laws and Anträge by the Bundesgesetzblatt\'s number, the newest first', () => {
    const p = bundEnactedPreview({
      drafts: ready(drafts([meAt(1, 90), meAt(2, 104)])),
      laws: ready(laws([law(100), law(95), law(80)])),
      antraege: ready(anträge([])),
    })
    expect(p.box).toBeNull()
    expect(titles(p)).toEqual(['Umsatzsteuergesetz, Änderung', 'Gesetz 100', 'Gesetz 95'])
    expect(p.rows.map((r) => r.key)).toEqual(['me-XXVIII-2', 'law-BGBl. I Nr. 100/2026', 'law-BGBl. I Nr. 95/2026'])
    expect(p.notes).toEqual([])
    expect(p.empty).toBe(false)
    expect(p.gp).toBe('XXVIII')
  })

  it('makes a law that came as an Initiativantrag its Antrag\'s row, in place, under the same key', () => {
    const viaAntrag = law(104, { kind: 'antrag', inr: 1163, citation: '1163/A' })
    const before = bundEnactedPreview({ drafts: ready(drafts([])), laws: ready(laws([viaAntrag, law(90)])), antraege: loading })
    expect(before.rows.map((r) => r.key)).toEqual(['antrag-XXVIII-1163', 'law-BGBl. I Nr. 90/2026'])
    expect(before.rows[0]!.title).toBe('Gesetz 104')
    const after = bundEnactedPreview({
      drafts: ready(drafts([])),
      laws: ready(laws([viaAntrag, law(90)])),
      antraege: ready(anträge([antrag(1163, { bgbl: { number: gazette(104), date: '2026-12-02' } })])),
    })
    expect(after.rows.map((r) => r.key)).toEqual(['antrag-XXVIII-1163', 'law-BGBl. I Nr. 90/2026'])
    expect(after.rows[0]!.title).toBe('Antrag 1163')
  })

  it('holds one row per item, never two', () => {
    // 123/ME's text came as 1162/A: the Antrag is the draft's row, and a law with the draft's Kundmachung is no row of its own.
    const p = bundEnactedPreview({
      drafts: ready(drafts([meAt(123, 106, '1162/A')])),
      laws: ready(laws([law(106), law(104, { kind: 'antrag', inr: 1163, citation: '1163/A' })])),
      antraege: ready(anträge([
        antrag(1162, { bgbl: { number: gazette(106), date: '2026-12-03' } }),
        antrag(1163, { bgbl: { number: gazette(104), date: '2026-12-02' } }),
      ])),
    })
    expect(p.rows.map((r) => r.key)).toEqual(['me-XXVIII-123', 'antrag-XXVIII-1163'])
    expect(new Set(p.rows.map((r) => r.key)).size).toBe(p.rows.length)
  })

  it('waits for the drafts and the laws, not for the Anträge', () => {
    expect(bundEnactedPreview({ drafts: loading, laws: ready(laws([law(1)])), antraege: ready(anträge([])) }).box).toEqual({ loading: BUND_BLOCKS_DE.enacted.loading })
    expect(bundEnactedPreview({ drafts: ready(drafts([])), laws: loading, antraege: ready(anträge([])) }).rows).toEqual([])
    expect(titles(bundEnactedPreview({ drafts: ready(drafts([])), laws: ready(laws([law(1)])), antraege: loading }))).toEqual(['Gesetz 1'])
  })

  it('says each source that failed beside the others\' rows, and the failure in the rows\' place where all did', () => {
    const lawsOnly = bundEnactedPreview({ drafts: failed, laws: ready(laws([law(1)])), antraege: failed })
    expect(titles(lawsOnly)).toEqual(['Gesetz 1'])
    expect(lawsOnly.notes).toEqual([
      `${GAP_LEAD_DE.unavailable}: die Ministerialentwürfe, die Gesetz wurden.`,
      `${GAP_LEAD_DE.unavailable}: die Initiativanträge.`,
    ])
    expect(bundEnactedPreview({ drafts: failed, laws: failed, antraege: failed }).box).toEqual({ failed: { text: `${GAP_LEAD_DE.unavailable}: die Gesetze im Bundesgesetzblatt.` } })
    // Drafts the server could not place at their stations are no Kundmachungen: said, never shown.
    const unplaced = bundEnactedPreview({ drafts: ready(drafts([meAt(1, 90)], false)), laws: ready(laws([])), antraege: ready(anträge([])) })
    expect(unplaced.rows).toEqual([])
    expect(unplaced.notes).toEqual([`${GAP_LEAD_DE.unavailable}: die Ministerialentwürfe, die Gesetz wurden.`])
    expect(unplaced.empty).toBe(false)
  })

  it('says a period whose laws are not available, never „keine"', () => {
    const p = bundEnactedPreview({ drafts: ready(drafts([])), laws: ready(laws([], { available: false, gap: 'unread' })), antraege: ready(anträge([])) })
    expect(p.notes).toEqual([`${GAP_LEAD_DE.unavailable}: die Gesetze des Bundes ohne Entwurf.`])
    expect(p.empty).toBe(false)
    expect(bundEnactedPreview({ drafts: ready(drafts([])), laws: ready(laws([])), antraege: ready(anträge([])) }).empty).toBe(true)
  })

  it('keeps of each source only what the first rows can need', () => {
    const many = Array.from({ length: 20 }, (_, i) => law(i + 1))
    expect(laws(many).first.map((l) => l.bgblNumber)).toEqual([20, 19, 18, 17, 16, 15].map((n) => `BGBl. I Nr. ${n}/2026`))
    expect(drafts([meAt(1, 5), meAt(2, 9), meAt(3, 7), meAt(4, 1)]).first.map((d) => d.inr)).toEqual([2, 3, 1])
  })

  it('shows the decided Initiativanträge under their own heading, the newest Einlangen first, and none where there is none', () => {
    const a = anträge([
      antrag(1, { state: 'decided', date: '2026-10-14' }),
      antrag(2, { state: 'decided', date: '2026-11-18' }),
      antrag(3, { state: 'open', date: '2026-12-01' }),
      antrag(4, { state: 'decided', date: '2026-11-18' }),
    ])
    expect(bundDecidedRows(ready(a)).rows.map((r) => r.key)).toEqual(['antrag-XXVIII-4', 'antrag-XXVIII-2', 'antrag-XXVIII-1'])
    expect(bundDecidedRows(ready(a), ['2/A']).rows.map((r) => r.key)).toEqual(['antrag-XXVIII-4', 'antrag-XXVIII-1'])
    expect(bundDecidedRows(ready(anträge([antrag(3, { state: 'open' })]))).rows).toEqual([])
    expect(bundDecidedRows(loading).rows).toEqual([])
    expect(bundDecidedRows(failed).rows).toEqual([])
    expect(BUND_BLOCKS_DE.enacted.decided.noun).toBe('Anträge unter „Parlament“')
  })

  it('says why a shown decided row has no line, and says nothing where every row has one', () => {
    const counted = { kind: 'compared', to: 'plenum', unitsMoved: 2, unitsNow: 5, inserted: 3, changed: 0, editorial: 0, removed: 0, lawsDropped: 0, lawsAdded: 0, insertedBy: { ausschuss: 3, plenum: 0 }, unit: 'anweisung' } as const
    const a = (second: AntragRow['afterMoving']) => anträge([
      antrag(1, { state: 'decided', date: '2026-12-01', afterMoving: counted }),
      antrag(2, { state: 'decided', date: '2026-12-02', afterMoving: second }),
    ], { afterMovingMeasured: '2026-12-18' })
    expect(bundDecidedRows(ready(a(counted))).notes).toEqual([])
    expect(bundDecidedRows(ready(a(null))).notes).toEqual(['Gerade nicht abrufbar: bei 1 beschlossenen Antrag, was seit der Einbringung am Gesetzestext geändert wurde. Die Seite jedes Antrags vergleicht die Texte.'])
    expect(bundDecidedRows(loading).notes).toEqual([])
  })

  it('links the Anträge with new provisions to a view the list keeps as written', () => {
    const { to } = BUND_BLOCKS_DE.enacted.decided.newProvisions
    const params = new URL(to, 'http://x').searchParams
    const query = Object.fromEntries([...params.keys()].map((k) => [k, params.getAll(k).length > 1 ? params.getAll(k) : params.get(k)]))
    const filters = draftFiltersFromQuery(query)
    expect(filters.nachher).toBe('neu')
    // Both kinds of motion carry the line since 22.12.2026.
    expect(filters.weg).toEqual(['klubs', 'ausschuesse'])
    expect(filters.status).toBe('all')
  })
})

describe('the Länder\'s open drafts without rows', () => {
  it('say none open in words true for what was read, and nothing where no Land could be read', () => {
    expect(laenderOpenEmptyDe(0)).toBe('Derzeit ist in keinem Land eine Begutachtung offen.')
    expect(laenderOpenEmptyDe(2)).toBe('In den übrigen Ländern ist derzeit keine Begutachtung offen.')
    expect(laenderOpenEmptyDe(8)).toBe('Im übrigen Land ist derzeit keine Begutachtung offen.')
    expect(laenderOpenEmptyDe(9)).toBeNull()
    // A Land whose list names a running entry without the Landtag's number has one open, though no row (23.12.2026).
    expect(laenderOpenEmptyDe(0, 1)).toBe('In den übrigen Ländern ist derzeit keine Begutachtung offen.')
    expect(laenderOpenEmptyDe(7, 1)).toBe('Im übrigen Land ist derzeit keine Begutachtung offen.')
  })

  it('leaves the box never empty: the words for none, or the failure where no Land is left to say them of', () => {
    expect(laenderOpenBoxWithoutRows(2, 1)).toEqual({ empty: 'In den übrigen Ländern ist derzeit keine Begutachtung offen.' })
    expect(laenderOpenBoxWithoutRows(9, 0)).toEqual({ failed: { text: 'Gerade nicht abrufbar' } })
    // Eight Länder unread and the ninth with an entry without the Landtag's number (23.12.2026).
    expect(laenderOpenBoxWithoutRows(8, 1)).toEqual({ failed: { text: 'Gerade nicht abrufbar' } })
  })
})

describe('the Länder\'s „Zuletzt Gesetz geworden"', () => {
  it('holds the Länder the monitor follows to the Landesgesetzblatt, and names the others once', () => {
    expect(LAENDER_TO_BGBL).toEqual(['bgld', 'ktn', 'ooe', 'sbg', 'stmk', 't', 'w'])
    // The lead word is the one each Land's own list carries: Niederösterreich takes a draft offline itself.
    expect(LAENDER_NOT_TO_BGBL_DE).toEqual([
      `${GAP_LEAD_DE.notPublished}: die Entwürfe von Niederösterreich, sobald ihre Begutachtung endet.`,
      `${GAP_LEAD_DE.outOfScope}: die Entwürfe von Vorarlberg, sobald ihre Begutachtung endet.`,
    ])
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
    expect(LAENDER_RANKED_GAP_DE).toBe(`${GAP_LEAD_DE.notPublished}: wie viele Stellungnahmen in den Ländern eingehen. Kein Land zählt sie öffentlich, deshalb zeigt der Monitor für die Länder nicht, wo am meisten mitgeredet wurde.`)
  })

  it('names one owner for the count the Länder do not have: no Land publishes it (10.12.2026)', () => {
    // The Länder lists' closing line; until then a row said „nicht gezählt" and the page „zählt der Monitor keine".
    expect(LAENDER_COUNT_GAP_DE).toBe(`${GAP_LEAD_DE.notPublished}: wie viele Stellungnahmen zu einem Entwurf eingehen. Kein Land zählt sie öffentlich.`)
    // One owner on both pages: the source's lead word and its reason (11.12.2026).
    expect(LAENDER_RANKED_GAP_DE.startsWith(`${GAP_LEAD_DE.notPublished}:`)).toBe(true)
    expect(LAENDER_RANKED_GAP_DE).toContain('Kein Land zählt sie öffentlich')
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
    expect(unreadLandSources(['w', 'noe'], [ok('w')])).toEqual([{ land: 'noe', state: 'unavailable', listUrl: '' }])
    // One whose drafts are not read (24.12.2026) is no outage, whatever the answer.
    expect(unreadLandSources(['w', 'ktn'], [ok('w')])).toEqual([{ land: 'ktn', state: 'outOfScope', listUrl: '' }])
    expect(unreadLandSources(['w'], undefined).map((s) => s.land)).toEqual(['w'])
  })

  it('asks only about the Länder given', () => {
    expect(unreadLandSources(['w'], [ok('w'), { ...ok('sbg'), state: 'unreadable' as const }])).toEqual([])
  })
})

describe('„Stellung nehmen im Parlament": a tab\'s first rows (11.12.2026)', () => {
  const vorlage = (citation: string, over: Partial<OpenVorlage> = {}): OpenVorlage => ({
    kind: 'regierungsvorlage',
    citation,
    title: `Vorlage ${citation}`,
    date: '2026-11-01',
    parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/1',
    statementCount: 0,
    station: 'rv',
    consultation: { kind: 'none' },
    ...over,
  })
  const sources = (over: Partial<ParlamentSources> = {}): ParlamentSources => ({
    me: { state: 'ready', data: meAtTabOf({ items: [], topicsAvailable: true }) },
    vorlagen: { state: 'ready', data: vorlagenAtTabsOf({ items: [], unread: 0 }) },
    ...over,
  })

  it('files each row under its own tab, and „Parlament" holds the Vorlagen alone: the motions are „Offene Anträge"\'s (18.12.2026)', () => {
    const s = sources({
      vorlagen: { state: 'ready', data: vorlagenAtTabsOf({ unread: 0, items: [
        vorlage('1 d.B.'),
        vorlage('2 d.B.', { station: 'parlament' }),
        vorlage('3 d.B.', { kind: 'ausschussantrag' }),
      ] }) },
    })
    expect(parlamentTabPreview('rv', s).rows.map((r) => r.citation)).toEqual(['1 d.B.'])
    expect(parlamentTabPreview('parlament', s).rows.map((r) => r.citation)).toEqual(['2 d.B.'])
  })

  it('shows a Vorlage with a draft behind it as that draft\'s row only, as the list does', () => {
    const me = draftSummary({ inr: 99, citation: '99/ME' })
    const s = sources({
      me: { state: 'ready', data: meAtTabOf({ items: [me], topicsAvailable: true }) },
      vorlagen: { state: 'ready', data: vorlagenAtTabsOf({ unread: 0, items: [vorlage('826 d.B.', { consultation: { kind: 'draft', gp: 'XXVIII', inr: 99 } })] }) },
    })
    expect(parlamentTabPreview('rv', s).rows.map((r) => r.citation)).toEqual(['99/ME'])
  })

  it('cuts to the first three in the list\'s own order', () => {
    const items = ['2026-11-01', '2026-12-09', '2026-10-01', '2026-11-20'].map((date, i) => vorlage(`${i + 1} d.B.`, { date }))
    const p = parlamentTabPreview('rv', sources({ vorlagen: { state: 'ready', data: vorlagenAtTabsOf({ unread: 0, items }) } }))
    expect(p.rows).toHaveLength(LEVEL_PREVIEW_ROWS)
    const listOrder = draftRows([], [], items).sort((a, b) => compareRowsByFrist(a, b)).slice(0, LEVEL_PREVIEW_ROWS)
    expect(p.rows.map((r) => r.key)).toEqual(listOrder.map((r) => r.key))
  })

  it('orders a tab\'s rows as the tab does: a draft by its Vorlage\'s day, not its Fristende (18.12.2026)', () => {
    // Its Frist ended months ago; its Vorlage came yesterday and takes Stellungnahmen.
    const me = draftSummary({ inr: 50, citation: '50/ME', active: false, deadline: '2026-06-01', chain: { station: 'rv', rvCitation: '900 d.B.', rvDate: '2026-12-17', bgblNumber: null, filingOpen: true } })
    const older = ['2026-11-01', '2026-10-15', '2026-10-01'].map((date, i) => vorlage(`${i + 1} d.B.`, { date }))
    const p = parlamentTabPreview('rv', sources({
      me: { state: 'ready', data: meAtTabOf({ items: [me], topicsAvailable: true }, undefined, 'rv') },
      vorlagen: { state: 'ready', data: vorlagenAtTabsOf({ unread: 0, items: older }) },
    }))
    expect(p.rows.map((r) => r.citation)).toEqual(['50/ME', '1 d.B.', '2 d.B.'])
  })

  it('waits for every source of the tab', () => {
    const s = sources({ vorlagen: { state: 'loading', data: null } })
    expect(parlamentTabPreview('parlament', s).box).toEqual({ loading: BUND_BLOCKS_DE.parlament.loading })
    expect(parlamentTabPreview('rv', s).box).toEqual({ loading: BUND_BLOCKS_DE.parlament.loading })
  })

  it('says a true zero in words, and none while a gap stands', () => {
    expect(parlamentTabPreview('rv', sources()).empty).toBe(BUND_BLOCKS_DE.parlament.empty)
    const unread = parlamentTabPreview('rv', sources({ vorlagen: { state: 'ready', data: vorlagenAtTabsOf({ items: [], unread: 3 }) } }))
    expect(unread.empty).toBeNull()
    expect(unread.notes).toEqual([`${GAP_LEAD_DE.unavailable}: ob eine Stellungnahme möglich ist, bei 3 Vorlagen.`])
  })

  it('says a failed source beside the others\' rows, and in the rows\' place where there are none', () => {
    const failedMe = { me: { state: 'failed' as const, data: null } }
    const beside = parlamentTabPreview('rv', sources({ ...failedMe, vorlagen: { state: 'ready', data: vorlagenAtTabsOf({ unread: 0, items: [vorlage('1 d.B.')] }) } }))
    expect(beside.box).toBeNull()
    expect(beside.notes).toEqual([`${GAP_LEAD_DE.unavailable}: die Ministerialentwürfe.`])
    expect(parlamentTabPreview('rv', sources(failedMe)).box).toEqual({
      failed: { text: `${GAP_LEAD_DE.unavailable}: die Vorlagen, zu denen Stellung genommen werden kann.` },
    })
  })
})

describe('what a page keeps of a list: the rows it shows, unchanged (11.12.2026)', () => {
  /* Rows with ties on purpose: open drafts without a Frist sort by their
   * start alone, so the stable sort's order of the parts decides. */
  const meOpen = [
    draftSummary({ inr: 1, title: 'B', active: true, deadline: '2026-12-20' }),
    draftSummary({ inr: 2, title: 'A', active: true, deadline: '2026-12-20' }),
    draftSummary({ inr: 3, title: 'C', active: true, deadline: null, arrivedAt: '2026-12-01' }),
    draftSummary({ inr: 4, title: 'D', active: true, deadline: null, arrivedAt: '2026-12-01' }),
    draftSummary({ inr: 5, title: 'E', active: true, deadline: '2026-12-15' }),
  ]
  const risOpen = [
    risConsultation({ id: 'r1', title: 'R1', deadline: '2026-12-18' }),
    risConsultation({ id: 'r2', title: 'R2', deadline: null, startedAt: '2026-12-01' }),
    risConsultation({ id: 'r3', title: 'R3', deadline: '2026-12-14' }),
    risConsultation({ id: 'r4', title: 'R4', deadline: '2026-12-30' }),
  ]
  const keysOf = (rows: ReturnType<typeof draftRows>) => rows.sort(compareRowsByFrist).slice(0, LEVEL_PREVIEW_ROWS).map((r) => r.key)

  it('keeps of each source its own first rows, which hold the first rows of the merge', () => {
    for (let n = 0; n <= meOpen.length; n++) {
      const me = meOpen.slice(0, n)
      expect(keysOf(draftRows(firstRowsOf(me, meRow), firstRowsOf(risOpen, risRow)))).toEqual(keysOf(draftRows(me, risOpen)))
    }
  })

  it('shows the Bund\'s open box with the same rows and the same number', () => {
    const dashboard = { gp: 'XXVIII', open: meOpen, ranked: { gp: 'XXVIII', items: meOpen, canRank: true } } as unknown as Parameters<typeof bundDashboardPreviewOf>[0]
    const kept = bundDashboardPreviewOf(dashboard)
    const ris = risPreviewOf({ items: risOpen })
    expect(keysOf(draftRows(kept.open.first, ris.first))).toEqual(keysOf(draftRows(meOpen, risOpen)))
    expect(bundOpenTotal('ready', 'ready', kept.open.count, ris.count)).toBe(bundOpenTotal('ready', 'ready', meOpen.length, risOpen.length))
    expect(kept.ranked.items).toHaveLength(LEVEL_PREVIEW_ROWS)
  })

  it('shows each Parliament tab with the rows of the uncut sources, under the tab\'s view', () => {
    const vorlage = (citation: string, date: string, over: Partial<OpenVorlage> = {}): OpenVorlage => ({
      kind: 'regierungsvorlage', citation, title: `Vorlage ${citation}`, date,
      parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/1', statementCount: 0, station: 'rv', consultation: { kind: 'none' }, ...over,
    })
    // A closed draft whose text went on as an Antrag: a ministry's draft, under „Ministerien" too (18.12.2026).
    const named = draftSummary({ inr: 9, citation: '9/ME', title: 'Z', active: false, deadline: '2026-11-01', chain: { motionCitation: '107/A' } as DraftSummary['chain'] })
    const viaRv = (inr: number) => draftSummary({ inr, citation: `${inr}/ME`, title: `M${inr}`, active: false, deadline: `2026-10-0${inr}`, chain: { rvCitation: `${inr}0 d.B.` } as DraftSummary['chain'] })
    const me = [named, viaRv(1), viaRv(2), viaRv(3), draftSummary({ inr: 4, title: 'M4', active: false, deadline: '2026-10-04' })]
    const vorlagen = [
      vorlage('1 d.B.', '2026-12-01'), vorlage('2 d.B.', '2026-12-05'), vorlage('3 d.B.', '2026-11-20'), vorlage('4 d.B.', '2026-12-09'),
      vorlage('5 d.B.', '2026-12-08', { station: 'parlament' }), vorlage('6 d.B.', '2026-12-07', { kind: 'ausschussantrag', station: 'parlament' }),
    ]
    const uncut = (tab: 'rv' | 'parlament') => draftRows(
      me.filter((d) => viewAdmitsMinisterialentwurf(PARLAMENT_TAB_VIEW[tab], d)),
      [],
      openVorlagenAtStations(vorlagen, [tab], PARLAMENT_TAB_VIEW[tab]),
    ).sort((a, b) => compareRowsByFrist(a, b)).slice(0, LEVEL_PREVIEW_ROWS).map((r) => r.key)
    for (const tab of ['rv', 'parlament'] as const) {
      const kept: ParlamentSources = {
        me: { state: 'ready', data: meAtTabOf({ items: me, topicsAvailable: true }, PARLAMENT_TAB_VIEW[tab]) },
        vorlagen: { state: 'ready', data: vorlagenAtTabsOf({ items: vorlagen, unread: 0 }) },
      }
      expect(kept.me.data!.topics.named).toEqual(['107/A'])
      expect(parlamentTabPreview(tab, kept).rows.map((r) => r.key), tab).toEqual(uncut(tab))
    }
    const parlament = parlamentTabPreview('parlament', {
      me: { state: 'ready', data: meAtTabOf({ items: me, topicsAvailable: true }, PARLAMENT_TAB_VIEW.parlament) },
      vorlagen: { state: 'ready', data: vorlagenAtTabsOf({ items: vorlagen, unread: 0 }) },
    }).rows.map((r) => r.citation)
    expect(parlament).toContain(named.citation)
    expect(parlament).not.toContain('6 d.B.')
  })

  it('shows the Länder\'s box, its number and the choice\'s numbers as of the whole answer', () => {
    const land = (id: string, code: LandCode, deadline: string | null, startedAt = '2026-12-01') =>
      ({ id, land: code, kind: 'gesetz', title: id, startedAt, deadline, active: true, path: `/laender/x/entwuerfe/${id}` }) as unknown as LaenderResponse['items'][number]
    const items = [land('a', 'sbg', '2026-12-20'), land('b', 'w', '2026-12-12'), land('c', 'w', null), land('d', 't', '2026-12-12'), land('e', 'sbg', null, '2026-12-03')]
    const answer = { items, sources: laender({}, { ktn: 'unreadable' }).sources }
    const kept = laenderPagePreviewOf(answer)
    expect(keysOf(draftRows([], [], [], kept.first))).toEqual(keysOf(draftRows([], [], [], items)))
    expect(kept.count).toEqual(laenderOpenCountOf(answer))
    expect(kept.choice).toEqual(landChoiceAnswerOf(answer))
    expect(kept.choice.open).toEqual({ sbg: 2, w: 2, t: 1 })
  })
})
