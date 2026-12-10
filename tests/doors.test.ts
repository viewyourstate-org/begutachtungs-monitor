import { describe, expect, it } from 'vitest'
import type { AnliegenListResponse, LandCode, AnliegenRow, EciOpenRow, EuBuergerinitiativenResponse, EuFensterResponse, EuOpenInitiative, OpenVorlage } from '../shared/types'
import { GAP_LEAD_DE } from '../shared/utils/gaps'
import { LAND_CODES } from '../shared/utils/laender'
import { BUND_ANLIEGEN_PATH, BUND_PATH, EU_COUNTRY_PATH, LAENDER_PATH, SITE_LEVELS, SITE_LEVEL_LABEL_DE, landListPath } from '../shared/utils/levelPaths'
import { EU_MAP_HEADING_DE, incompleteNoteDe } from '../app/utils/euKarte'
import { anliegenCountLineDe, anliegenRowsInView } from '../app/utils/anliegenView'
import { EU_ECI_LIST_DE, euEciListView } from '../app/utils/euEciList'
import { EU_FENSTER_DE, euFensterView } from '../app/utils/euFenster'
import { EU_BUERGERINITIATIVEN_HREF, EU_FENSTER_HREF, WEGE_PATH, WEGE_STATE } from '../app/utils/wege'
import {
  DOORS,
  FOLLOW_ITEMS,
  FOLLOW_NO_COUNT,
  HOME_DE,
  LAENDER_RANKED_GAP_DE,
  bundOpenDoorAnswer,
  bundOpenDoorState,
  euActsAnswer,
  euActsCountOf,
  followStatus,
  homeFollowGroups,
  homeFollowItemOf,
  homeGrid,
  laenderNotToBgblDe,
  laenderOpenDoorAnswer,
  rankedFollowAnswer,
  rankedFollowHref,
  anliegenDoorAnswer,
  doorFailedDe,
  homeDoorGroups,
  homeDoorOf,
  laenderDoorHead,
  laenderInView,
  laenderOpenCounts,
  laenderOpenEmptyDe,
  doorStatus,
  eciDoorAnswer,
  fensterDoorAnswer,
  openDoorHref,
  openDraftsUnder,
  openTopicsEmptyDe,
  parlamentDoorAnswer,
} from '../app/utils/doors'
import { filterDraftList } from '../server/utils/parliament/draftList'
import { topicMatches } from '../shared/utils/topics'
import { draftFiltersFromQuery } from '../app/utils/draftFilters'
import { draftSummary } from './helpers/builders'

/* The homepage's doors (16.11.2026): what is open, said only once the
 * source answered, never as a zero for a failure, and the same number the
 * linked list states (docs/decisions.md, „The homepage"). */

const anliegenRow = (over: Partial<AnliegenRow> & { kind?: AnliegenRow['root']['kind']; inr?: number }): AnliegenRow => ({
  root: { gp: 'XXVIII', kind: over.kind ?? 'petition', inr: over.inr ?? 1 },
  title: 'Titel',
  arrivedAt: '2026-01-01',
  lastStepAt: '2026-02-01',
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
const vorlage = (citation: string): OpenVorlage => ({
  kind: 'regierungsvorlage',
  citation,
  title: 'Titel',
  date: '2026-11-01',
  parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/1',
  statementCount: 0,
  consultation: { kind: 'unknown' },
})
const openWindow = (id: number): EuOpenInitiative => ({
  id, reference: null, actType: null, title: `Vorhaben ${id}`, titleIsGerman: true, topics: [],
  windows: [{ stage: 'PLANNING_WORKFLOW', start: '2026-11-01', end: '2026-12-31' }],
})
const fenster = (initiatives: EuOpenInitiative[] | null, cut: EuFensterResponse['cut'] = null): EuFensterResponse =>
  ({ initiatives, cut, portalUrl: 'https://ec.europa.eu/info/law/better-regulation/have-your-say_de' })
const eciRow = (number: number): EciOpenRow => ({ year: 2026, number, reference: `ECI(2026)00000${number}`, title: 'Titel', titleIsGerman: true, status: 'ONGOING', supporters: 10, updated: null, deadline: '2027-01-01', details: 'gelesen' })
const eci = (initiatives: EciOpenRow[] | null): EuBuergerinitiativenResponse => ({ initiatives, counts: null, registerUrl: 'https://citizens-initiative.europa.eu/_de' })

describe('the doors as data', () => {
  /* Top down by level, the header's order (10.12.2026). */
  it('run top down by level, each tagged with its level and jurisdiction', () => {
    expect(DOORS.map((d) => [d.id, d.level, d.jurisdiction])).toEqual([
      ['eu-rueckmeldung', 'eu', 'eu'],
      ['eu-buergerinitiative', 'eu', 'eu'],
      ['begutachtung', 'bund', WEGE_STATE],
      ['parlament', 'bund', WEGE_STATE],
      ['anliegen', 'bund', WEGE_STATE],
      ['laender-begutachtung', 'laender', WEGE_STATE],
    ])
  })

  it('group under the header\'s level words, in its order', () => {
    const groups = homeDoorGroups()
    expect(groups.map((g) => g.level)).toEqual([...SITE_LEVELS])
    expect(groups.map((g) => g.label)).toEqual(SITE_LEVELS.map((l) => SITE_LEVEL_LABEL_DE[l]))
    expect(groups.map((g) => g.doors.map((d) => d.id))).toEqual([
      ['eu-rueckmeldung', 'eu-buergerinitiative'],
      ['begutachtung', 'parlament', 'anliegen'],
      ['laender-begutachtung'],
    ])
  })

  /* Every door a row since 10.12.2026, the two open lists too. */
  it('give the Bund\'s and the Länder\'s open drafts one label: the level says whose', () => {
    expect(homeDoorOf('laender-begutachtung').label).toBe(homeDoorOf('begutachtung').label)
    expect(homeDoorOf('laender-begutachtung').subject).toBe('Die offenen Entwürfe der Länder')
  })

  it('lead to the lists that state the same set', () => {
    expect(homeDoorOf('begutachtung').href).toBe(`${BUND_PATH}?status=open&station=begutachtung`)
    expect(homeDoorOf('parlament').href).toBe(`${BUND_PATH}?status=open&station=parlament`)
    expect(homeDoorOf('anliegen').href).toBe(BUND_ANLIEGEN_PATH)
    expect(homeDoorOf('laender-begutachtung').href).toBe(`${LAENDER_PATH}?status=open&station=begutachtung`)
    expect(homeDoorOf('eu-rueckmeldung').href).toBe(EU_FENSTER_HREF)
    expect(homeDoorOf('eu-buergerinitiative').href).toBe(EU_BUERGERINITIATIVEN_HREF)
    expect(HOME_DE.wegeLink.href).toBe(WEGE_PATH)
  })

  it('write no host name: every address is a path of this site', () => {
    for (const d of DOORS) expect(d.href.startsWith('/'), d.id).toBe(true)
  })

  it('open the lede with where, then who may, then what follows', () => {
    expect(HOME_DE.lede).toEqual([
      'Bei Gesetzen von EU, Bund und Ländern: wo Sie jetzt mitreden können.',
      'Eine Stellungnahme abgeben kann jede und jeder, ohne Organisation, juristische Ausbildung oder bestimmte Form.',
      'Und was danach aus jedem Entwurf wurde – Regierungsvorlage, Beschluss, Gesetzblatt –, soweit Bund und Länder es veröffentlichen.',
    ])
  })

  it('keep the product name at the head of the title', () => {
    expect(HOME_DE.title.startsWith('Begutachtungs-Monitor')).toBe(true)
    expect(HOME_DE.ogTitle.startsWith('Begutachtungs-Monitor')).toBe(true)
  })

  it('spell „Paragraph", never „Paragraf"', () => {
    expect(JSON.stringify({ DOORS, FOLLOW_ITEMS, HOME_DE })).not.toMatch(/Paragraf/)
  })
})

/* One grid (10.12.2026): the levels as rows, the two questions as columns. */
describe('the homepage\'s grid', () => {
  it('has one row per level, top down, with the level\'s doors and its items of „Was daraus wurde"', () => {
    const grid = homeGrid()
    expect(grid.map((r) => [r.level, r.label])).toEqual(SITE_LEVELS.map((l) => [l, SITE_LEVEL_LABEL_DE[l]]))
    expect(grid.map((r) => [r.doors.map((d) => d.id), r.follow.map((i) => i.id)])).toEqual([
      [['eu-rueckmeldung', 'eu-buergerinitiative'], ['eu-umsetzung', 'eu-akte']],
      [['begutachtung', 'parlament', 'anliegen'], ['bund-kundgemacht', 'bund-mitgeredet']],
      [['laender-begutachtung'], ['laender-kundgemacht']],
    ])
  })

  it('takes every door and every item, so a new entry is a row without a template change', () => {
    const grid = homeGrid()
    expect(grid.flatMap((r) => r.doors)).toEqual([...DOORS])
    expect(grid.flatMap((r) => r.follow)).toEqual([...FOLLOW_ITEMS])
  })

  it('says in the Länder\'s cell why they have no ranking, and nothing of the kind elsewhere', () => {
    expect(homeGrid().map((r) => r.followGaps)).toEqual([[], [], [LAENDER_RANKED_GAP_DE]])
  })

  it('names the grid and the chapter under it', () => {
    expect(HOME_DE.gridHeading).toBe('EU, Bund und Länder im Überblick')
    expect(HOME_DE.openHeading).toBe('Jetzt in Begutachtung')
  })
})

describe('a door\'s status', () => {
  const door = homeDoorOf('eu-rueckmeldung')

  it('says it is on its way while the block is, never a zero', () => {
    expect(doorStatus(door, 'loading', null)).toEqual({ kind: 'loading', text: 'Die offenen Fristen der Kommission werden noch geladen.' })
  })

  it('says a failure as a gap sentence with the lead word', () => {
    const s = doorStatus(door, 'failed', null)
    expect(s).toEqual({ kind: 'failed', text: `${GAP_LEAD_DE.unavailable}: die offenen Fristen der Kommission.` })
  })

  it('reads an answer that says the source could not be read as a failure', () => {
    expect(doorStatus(door, 'ready', 'unread').kind).toBe('failed')
  })

  it('drops the clause\'s comma in the gap sentence', () => {
    expect(doorFailedDe(homeDoorOf('parlament'))).toBe(`${GAP_LEAD_DE.unavailable}: die Vorlagen, zu denen Stellung genommen werden kann.`)
    expect(doorStatus(homeDoorOf('parlament'), 'loading', null)).toEqual({
      kind: 'loading',
      text: 'Die Vorlagen, zu denen Stellung genommen werden kann, werden noch geladen.',
    })
  })
})

describe('Stellung nehmen im Parlament', () => {
  it('says „Derzeit möglich" where some are open, without a figure: the list behind it prints none for the set', () => {
    expect(parlamentDoorAnswer({ items: [vorlage('1 d.B.'), vorlage('2 d.B.')], unread: 0 })).toMatchObject({ text: 'Derzeit möglich', notes: [] })
  })

  it('says a true zero in words', () => {
    expect(parlamentDoorAnswer({ items: [], unread: 0 })).toMatchObject({ text: 'Derzeit zu keiner Vorlage möglich', notes: [] })
  })

  /* Records that did not answer (05.12.2026): an absence needs its proof. */
  it('says how many Vorlagen were not read, and no zero while any were not', () => {
    const note = 'Gerade nicht abrufbar: ob eine Stellungnahme möglich ist, bei 3 Vorlagen.'
    expect(parlamentDoorAnswer({ items: [], unread: 3 })).toEqual({ text: null, notes: [note], open: false })
    expect(parlamentDoorAnswer({ items: [vorlage('1 d.B.')], unread: 3 })).toEqual({ text: 'Derzeit möglich', notes: [note], open: true })
    expect(parlamentDoorAnswer({ items: [], unread: 1 })).toMatchObject({ notes: ['Gerade nicht abrufbar: ob eine Stellungnahme möglich ist, bei 1 Vorlage.'] })
  })
})

describe('Anliegen an das Parlament', () => {
  it('counts what the list\'s count line counts as „offen", the Petitionen an den Bundesrat of the period included', () => {
    const data = anliegenList(
      [anliegenRow({ inr: 1 }), anliegenRow({ inr: 2, open: false }), anliegenRow({ inr: 3, kind: 'volksbegehren' })],
      { bundesrat: { rows: [anliegenRow({ inr: 9, kind: 'petition-bundesrat', root: { gp: 'BR', kind: 'petition-bundesrat', inr: 9 }, arrivedAt: '2025-01-10' })], unread: false } },
    )
    const answer = anliegenDoorAnswer(data)
    expect(answer).toMatchObject({ text: '3 offen', notes: [] })
    // The list's own line on arrival: „Alle", „Nur offene".
    expect(anliegenCountLineDe(data.gp, anliegenRowsInView(data, 'alle'), 'alle', true)).toMatch(/^3 offen von 4 /)
  })

  it('says a true zero in words, and only then', () => {
    expect(anliegenDoorAnswer(anliegenList([anliegenRow({ open: false })]))).toMatchObject({ text: 'Derzeit kein Anliegen offen', notes: [] })
  })

  it('claims no zero while a kind could not be read, and names it as the list does', () => {
    const answer = anliegenDoorAnswer(anliegenList([], { unread: { kinds: ['buergerinitiative'] } }))
    expect(answer).toMatchObject({ text: null, notes: [`${GAP_LEAD_DE.unavailable}: die Bürgerinitiativen.`] })
  })

  it('counts rows whose participation was not read apart, never as closed', () => {
    const answer = anliegenDoorAnswer(anliegenList([anliegenRow({ inr: 1 }), anliegenRow({ inr: 2, open: null })]))
    expect(answer).toMatchObject({ text: '1 offen', notes: [`${GAP_LEAD_DE.unreadable}: ob Unterstützung und Stellungnahme möglich sind, bei 1 Anliegen.`] })
  })
})

describe('Rückmeldung an die EU-Kommission', () => {
  it('states the list\'s own count line on its first tab', () => {
    const data = fenster([openWindow(1), openWindow(2), openWindow(3)])
    expect(fensterDoorAnswer(data)).toMatchObject({ text: EU_FENSTER_DE.count(euFensterView(data).counts.alle), notes: [] })
    expect(fensterDoorAnswer(data)).toMatchObject({ text: '3 offene Fristen', notes: [] })
  })

  it('carries the list\'s note where the page cap cut what was read', () => {
    const answer = fensterDoorAnswer(fenster([openWindow(1)], { read: 1, total: 4 }))
    expect(answer).not.toBe('unread')
    expect((answer as { notes: string[] }).notes).toEqual([`${GAP_LEAD_DE.outOfScope}: ${EU_FENSTER_DE.cut(1, 4)}`])
  })

  it('is a failure where the portal could not be read, and a zero in words where it lists none', () => {
    expect(fensterDoorAnswer(fenster(null))).toBe('unread')
    expect(fensterDoorAnswer(fenster([]))).toMatchObject({ text: 'Derzeit keine offene Frist', notes: [] })
  })
})

describe('Europäische Bürgerinitiative unterstützen', () => {
  it('states the list\'s own count line', () => {
    const data = eci([eciRow(1), eciRow(2)])
    expect(eciDoorAnswer(data)).toMatchObject({ text: EU_ECI_LIST_DE.count(euEciListView(data).rows!.length), notes: [] })
    expect(eciDoorAnswer(data)).toMatchObject({ text: '2 Initiativen in der Sammlung', notes: [] })
  })

  it('is a failure where the register could not be read, and a zero in words where it lists none', () => {
    expect(eciDoorAnswer(eci(null))).toBe('unread')
    expect(eciDoorAnswer(eci([]))).toMatchObject({ text: 'Derzeit keine Initiative in der Sammlung', notes: [] })
  })
})

describe('a door\'s `open` flag — whether the row shows the blue chip (16.11.2026)', () => {
  it('is set exactly where something is open behind the door', () => {
    const answers = [
      parlamentDoorAnswer({ items: [], unread: 0 }),
      anliegenDoorAnswer(anliegenList([anliegenRow({ open: false })])),
      fensterDoorAnswer(fenster([])),
      eciDoorAnswer(eci([])),
    ]
    for (const a of answers) expect(a).toMatchObject({ open: false })
    expect(parlamentDoorAnswer({ items: [vorlage('1 d.B.')], unread: 0 })).toMatchObject({ open: true })
    expect(anliegenDoorAnswer(anliegenList([anliegenRow({ open: true })]))).toMatchObject({ open: true })
  })
})

describe('the open list under the topics ticked in its head (03.12.2026)', () => {
  const open = [
    draftSummary({ inr: 1, active: true, topics: ['Bildung'] }),
    draftSummary({ inr: 2, active: true, topics: ['Soziales', 'Bildung'] }),
    draftSummary({ inr: 3, active: true, topics: [] }),
    draftSummary({ inr: 4, active: true }),
    // Carried over from the period before, its own map read.
    draftSummary({ gp: 'XXVII', inr: 1, active: true, topics: ['Klima, Umwelt und Energie'] }),
  ]

  it('keeps the drafts that carry any chosen topic, and all of them where none is chosen or the topics are not at hand', () => {
    expect(openDraftsUnder(open, ['Soziales', 'ohne'], true).map((d) => d.inr)).toEqual([2, 3])
    expect(openDraftsUnder(open, [], true)).toHaveLength(5)
    expect(openDraftsUnder(open, ['Bildung'], false)).toHaveLength(5)
  })

  it('links the door\'s own list with every chosen topic, each its own parameter', () => {
    expect(openDoorHref([])).toBe(`${BUND_PATH}?status=open&station=begutachtung`)
    expect(openDoorHref(['Bildung', 'Klima, Umwelt und Energie']))
      .toBe(`${BUND_PATH}?status=open&station=begutachtung&thema=Bildung&thema=Klima%2C%20Umwelt%20und%20Energie`)
  })

  it('says a choice no open draft carries, for one and for several', () => {
    expect(openTopicsEmptyDe(1)).toBe('Derzeit trägt kein offener Ministerialentwurf dieses Thema.')
    expect(openTopicsEmptyDe(2)).toBe('Derzeit trägt kein offener Ministerialentwurf eines dieser Themen.')
  })

  /* The box's total under a choice is the number of rows its link opens:
   * the list's steps for its Ministerialentwürfe — the endpoint's filter
   * under the link's status and station, then the page's topic cut — over
   * the rows the list holds besides: a draft in the second round, open on
   * its Regierungsvorlage and not on its Frist. */
  it('totals what the list behind its link shows', () => {
    const secondRound = draftSummary({ inr: 9, active: false, topics: ['Bildung'], chain: { station: 'rv', rvCitation: '9 d.B.', rvDate: null, bgblNumber: null, filingOpen: true } })
    const listRows = [...open, secondRound]
    for (const chosen of [['Bildung'], ['Soziales', 'ohne'], ['ohne'], ['Klima, Umwelt und Energie', 'Bildung'], ['Verkehr']]) {
      const params = new URLSearchParams(openDoorHref(chosen).split('?')[1])
      const f = draftFiltersFromQuery({ ...Object.fromEntries(params), thema: params.getAll('thema') })
      expect(f.thema).toEqual(chosen.slice().sort((a, b) => (a === 'ohne' ? 1 : b === 'ohne' ? -1 : a.localeCompare(b, 'de'))))
      const served = filterDraftList(listRows, { status: f.status, stations: f.stations, ministry: undefined, q: undefined, stationsUsable: true })
      expect(served.filter((d) => topicMatches(d.topics, f.thema))).toHaveLength(openDraftsUnder(open, chosen, true).length)
    }
  })
})

/* The Länder's open list (10.12.2026): all nine unless the reader narrows
 * them, its number only once the Länder answered and only where the linked
 * list holds the same Länder. */
describe('the Länder\'s open list', () => {
  it('shows all nine while none is chosen, else the chosen, in the nine\'s order', () => {
    expect(laenderInView([])).toEqual([...LAND_CODES])
    expect(laenderInView(['w', 'sbg'])).toEqual(['sbg', 'w'])
  })

  /* A tick narrows, as with the topics: none ticked is all nine, one
   * ticked is that one, unticking the last is all again. */
  it('narrows by ticking: none is all, one is that one, unticking the last is all again', () => {
    let chosen: LandCode[] = []
    expect(laenderInView(chosen)).toHaveLength(LAND_CODES.length)
    chosen = ['sbg']
    expect(laenderInView(chosen)).toEqual(['sbg'])
    chosen = ['sbg', 'w']
    expect(laenderInView(chosen)).toEqual(['sbg', 'w'])
    chosen = chosen.filter((l) => l !== 'w')
    expect(laenderInView(chosen)).toEqual(['sbg'])
    chosen = chosen.filter((l) => l !== 'sbg')
    expect(laenderInView(chosen)).toEqual([...LAND_CODES])
    expect(laenderInView([...LAND_CODES])).toEqual([...LAND_CODES])
  })

  it('states its number only once the Länder answered', () => {
    expect(laenderDoorHead([], 'loading', 0).total).toBeUndefined()
    expect(laenderDoorHead([], 'failed', 0).total).toBeUndefined()
    expect(laenderDoorHead([], 'ready', 21).total).toBe(21)
    expect(laenderDoorHead(['sbg'], 'loading', 3).total).toBeUndefined()
  })

  it('links the list of all nine while none is chosen, and while all nine are', () => {
    const href = `${LAENDER_PATH}?status=open&station=begutachtung`
    expect(laenderDoorHead([], 'ready', 21)).toEqual({ href, noun: 'offenen Entwürfe', total: 21 })
    expect(laenderDoorHead([...LAND_CODES], 'ready', 21)).toEqual({ href, noun: 'offenen Entwürfe', total: 21 })
  })

  it('links one Land\'s own list with its number', () => {
    expect(laenderDoorHead(['sbg'], 'ready', 3)).toEqual({ href: `${landListPath('sbg')}?status=open&station=begutachtung`, noun: 'offenen Entwürfe', total: 3 })
  })

  it('links the Länder\'s list without a number where several are chosen: it would hold more', () => {
    expect(laenderDoorHead(['sbg', 'w'], 'ready', 5)).toEqual({
      href: `${LAENDER_PATH}?status=open&station=begutachtung`,
      noun: 'offenen Entwürfe der Länder',
      total: undefined,
    })
  })

  it('counts each Land that answered, a zero included, and none that did not', () => {
    const counts = laenderOpenCounts(
      [{ land: 'sbg' }, { land: 'sbg' }, { land: 'w' }, { land: 'ktn' }],
      [{ land: 'sbg', state: 'ok' }, { land: 'w', state: 'ok' }, { land: 't', state: 'ok' }, { land: 'ktn', state: 'unavailable' }],
    )
    expect(counts).toEqual({ sbg: 2, w: 1, t: 0 })
  })

  it('says none open in words true for the Länder in view, and nothing where none could be read', () => {
    expect(laenderOpenEmptyDe(9, 0)).toBe('Derzeit ist in keinem Land eine Begutachtung offen.')
    expect(laenderOpenEmptyDe(1, 0)).toBe('Derzeit ist im gewählten Land keine Begutachtung offen.')
    expect(laenderOpenEmptyDe(3, 0)).toBe('Derzeit ist in den gewählten Ländern keine Begutachtung offen.')
    expect(laenderOpenEmptyDe(9, 2)).toBe('In den übrigen Ländern ist derzeit keine Begutachtung offen.')
    expect(laenderOpenEmptyDe(9, 8)).toBe('Im übrigen Land ist derzeit keine Begutachtung offen.')
    expect(laenderOpenEmptyDe(3, 1)).toBe('In den übrigen gewählten Ländern ist derzeit keine Begutachtung offen.')
    expect(laenderOpenEmptyDe(2, 1)).toBe('Im übrigen gewählten Land ist derzeit keine Begutachtung offen.')
    expect(laenderOpenEmptyDe(3, 3)).toBeNull()
  })
})

/* „Was daraus wurde" by level (maintainer, 10.12.2026), every item a row. */
describe('the chapter „Was daraus wurde"', () => {
  it('groups its items under the header\'s level words, top down', () => {
    const groups = homeFollowGroups()
    expect(groups.map((g) => [g.level, g.label])).toEqual(SITE_LEVELS.map((l) => [l, SITE_LEVEL_LABEL_DE[l]]))
    expect(groups.map((g) => g.items.map((i) => i.id))).toEqual([
      ['eu-umsetzung', 'eu-akte'],
      ['bund-kundgemacht', 'bund-mitgeredet'],
      ['laender-kundgemacht'],
    ])
  })

  it('leads the EU\'s row to the acts list of „EU-Recht in Österreich“, under that list\'s own heading', () => {
    const row = homeFollowItemOf('eu-akte')
    expect(row.label).toBe(EU_MAP_HEADING_DE)
    expect(row.href).toBe(`${EU_COUNTRY_PATH}#eu-akte-heading`)
  })

  it('opens the EU\'s cell with the directives to transpose, under their list\'s heading and with its subject', () => {
    const row = homeFollowItemOf('eu-umsetzung')
    expect(row.label).toBe('Richtlinien, die Österreich umzusetzen hat')
    expect(row.href).toBe(`${EU_COUNTRY_PATH}#eu-umsetzung`)
    expect(followStatus(row, 'loading', null)).toEqual({ kind: 'loading', text: 'Die Richtlinien mit laufender Frist werden noch geladen.' })
    expect(followStatus(row, 'ready', { text: '47 Richtlinien mit laufender Frist', notes: [], open: false })).toEqual({ kind: 'answered', text: '47 Richtlinien mit laufender Frist', notes: [], open: false })
  })

  it('leads each row to the list its heading led to', () => {
    expect(homeFollowItemOf('bund-kundgemacht').href).toBe(`${BUND_PATH}?station=bgbl`)
    expect(homeFollowItemOf('bund-mitgeredet').href).toBe(`${BUND_PATH}?art=gesetz&sort=stellungnahmen`)
    expect(homeFollowItemOf('laender-kundgemacht').href).toBe(`${LAENDER_PATH}?station=bgbl`)
    for (const i of FOLLOW_ITEMS) expect(i.href.startsWith('/'), i.id).toBe(true)
  })

  it('gives the Länder\'s row the Bund\'s label: the level says whose', () => {
    expect(homeFollowItemOf('laender-kundgemacht').label).toBe(homeFollowItemOf('bund-kundgemacht').label)
  })

  it('stands a row without a request answered and without a status', () => {
    expect(followStatus(homeFollowItemOf('bund-kundgemacht'), 'ready', FOLLOW_NO_COUNT)).toEqual({ kind: 'answered', text: null, notes: [], open: false })
  })
})

describe('the ranking\'s row: Wo am meisten mitgeredet wurde', () => {
  const row = homeFollowItemOf('bund-mitgeredet')

  it('states the number its list states, as plain text, and a zero in words', () => {
    expect(followStatus(row, 'ready', rankedFollowAnswer(312))).toEqual({ kind: 'answered', text: '312 Ministerialentwürfe', notes: [], open: false })
    expect(rankedFollowAnswer(1)).toMatchObject({ text: '1 Ministerialentwurf' })
    expect(rankedFollowAnswer(0)).toMatchObject({ text: 'Bisher kein Ministerialentwurf' })
  })

  it('says it is on its way and a failure in the doors\' words', () => {
    expect(followStatus(row, 'loading', null)).toEqual({ kind: 'loading', text: 'Die Entwürfe mit den meisten Stellungnahmen werden noch geladen.' })
    expect(followStatus(row, 'failed', null)).toEqual({ kind: 'failed', text: `${GAP_LEAD_DE.unavailable}: die Entwürfe mit den meisten Stellungnahmen.` })
  })

  it('names the period in its link only during a fallback', () => {
    expect(rankedFollowHref('XXVIII', 'XXVIII')).toBe(row.href)
    expect(rankedFollowHref(null, 'XXVIII')).toBe(row.href)
    expect(rankedFollowHref('XXVII', 'XXVIII')).toBe(`${row.href}&gp=XXVII`)
  })
})

describe('the EU\'s row: Rechtsakte, die Entwürfe dieser Periode umsetzen', () => {
  const row = homeFollowItemOf('eu-akte')
  const count = (acts: number, builtAt: string | null = '2026-12-10T03:00:00Z', incomplete: ReturnType<typeof euActsCountOf>['incomplete'] = []) =>
    ({ builtAt, acts, incomplete })

  it('keeps of the answer only the count, the build and the unread publishers', () => {
    const acts = [{ celex: 'a' }, { celex: 'b' }] as unknown as Parameters<typeof euActsCountOf>[0]['acts']
    expect(euActsCountOf({ builtAt: 'x', acts, incomplete: [] })).toEqual({ builtAt: 'x', acts: 2, incomplete: [] })
  })

  it('says it is on its way, never a zero', () => {
    expect(doorStatus(row, 'loading', null)).toEqual({ kind: 'loading', text: 'Die Rechtsakte, die Entwürfe dieser Periode umsetzen, werden noch geladen.' })
  })

  it('says a failure as a gap sentence', () => {
    expect(doorStatus(row, 'failed', null)).toEqual({ kind: 'failed', text: `${GAP_LEAD_DE.unavailable}: die Rechtsakte, die Entwürfe dieser Periode umsetzen.` })
  })

  it('states the number the list\'s search field states, as plain text', () => {
    expect(doorStatus(row, 'ready', euActsAnswer(count(37)))).toEqual({ kind: 'answered', text: '37 Rechtsakte', notes: [], open: false })
    expect(euActsAnswer(count(1))).toMatchObject({ text: '1 Rechtsakt' })
  })

  it('says a map not built yet in the page\'s words, and a true zero in words', () => {
    expect(euActsAnswer(count(0, null))).toEqual({ text: 'Die Karte ist noch nicht gebaut', notes: [], open: false })
    expect(euActsAnswer(count(0))).toEqual({ text: 'Bisher kein Rechtsakt, den der Monitor kennt', notes: [], open: false })
  })

  it('carries the page\'s note where a publisher could not be read, and then claims no zero', () => {
    const note = incompleteNoteDe(['sbg'])!
    expect(euActsAnswer(count(3, 'x', ['sbg']))).toEqual({ text: '3 Rechtsakte', notes: [note], open: false })
    expect(euActsAnswer(count(0, 'x', ['sbg']))).toEqual({ text: null, notes: [note], open: false })
  })
})

describe('the Länder\'s „Zuletzt Gesetz geworden"', () => {
  it('names under the row, in the gap wording, the Länder the monitor does not follow that far', () => {
    const note = `${GAP_LEAD_DE.outOfScope}: die Entwürfe von Niederösterreich und Vorarlberg, sobald ihre Begutachtung endet.`
    expect(laenderNotToBgblDe([...LAND_CODES])).toBe(note)
    expect(laenderNotToBgblDe(['vbg', 'sbg'])).toBe(`${GAP_LEAD_DE.outOfScope}: die Entwürfe von Vorarlberg, sobald ihre Begutachtung endet.`)
    expect(laenderNotToBgblDe(['sbg', 'w'])).toBeNull()
    expect(homeFollowItemOf('laender-kundgemacht').gaps).toEqual([note])
    expect(followStatus(homeFollowItemOf('laender-kundgemacht'), 'ready', FOLLOW_NO_COUNT)).toEqual({ kind: 'answered', text: null, notes: [note], open: false })
  })

  it('says once why the Länder have no ranking', () => {
    expect(LAENDER_RANKED_GAP_DE).toBe(`${GAP_LEAD_DE.outOfScope}: wo in den Ländern am meisten mitgeredet wurde. Für die Länder zählt der Monitor keine Stellungnahmen.`)
  })
})

/* The two open lists as rows of the grid (10.12.2026), by the door rule. */
describe('the Bund\'s open drafts as a row', () => {
  const door = homeDoorOf('begutachtung')

  it('leads to the box\'s own list with no topic', () => {
    expect(door.href).toBe(openDoorHref([]))
  })

  it('waits for both halves, and fails only with the dashboard', () => {
    expect(bundOpenDoorState('loading', 'ready')).toBe('loading')
    expect(bundOpenDoorState('ready', 'loading')).toBe('loading')
    expect(bundOpenDoorState('failed', 'loading')).toBe('failed')
    expect(bundOpenDoorState('ready', 'failed')).toBe('ready')
    expect(bundOpenDoorState('ready', 'ready')).toBe('ready')
    expect(doorStatus(door, 'loading', null)).toEqual({ kind: 'loading', text: 'Die offenen Entwürfe werden noch geladen.' })
    expect(doorStatus(door, 'failed', null)).toEqual({ kind: 'failed', text: `${GAP_LEAD_DE.unavailable}: die offenen Entwürfe.` })
  })

  it('states the box\'s number as „N offen" with the blue chip, and a zero in words', () => {
    expect(bundOpenDoorAnswer(14, false)).toEqual({ text: '14 offen', notes: [], open: true })
    expect(bundOpenDoorAnswer(0, false)).toEqual({ text: 'Derzeit keine Begutachtung offen', notes: [], open: false })
  })

  it('claims no number while the RIS half failed, and says so', () => {
    expect(bundOpenDoorAnswer(6, true)).toEqual({ text: null, notes: [`${GAP_LEAD_DE.unavailable}: die Verordnungsentwürfe aus dem RIS.`], open: false })
  })
})

describe('the Länder\'s open drafts as a row', () => {
  const ok = LAND_CODES.map((land) => ({ land, state: 'ok' as const }))

  it('leads to the list of all nine and states the number of all nine, whatever the reader chose below', () => {
    expect(homeDoorOf('laender-begutachtung').href).toBe(laenderDoorHead([], 'ready', 25).href)
    expect(laenderOpenDoorAnswer(25, ok)).toEqual({ text: `${laenderDoorHead([], 'ready', 25).total} offen`, notes: [], open: true })
  })

  it('names a Land that could not be read, by its lead word, and then claims no zero', () => {
    const sources = ok.map((s) => (s.land === 'sbg' ? { land: s.land, state: 'unavailable' as const } : s.land === 't' ? { land: s.land, state: 'unreadable' as const } : s))
    const notes = [`${GAP_LEAD_DE.unavailable}: Salzburg.`, `${GAP_LEAD_DE.unreadable}: Tirol.`]
    expect(laenderOpenDoorAnswer(3, sources)).toEqual({ text: '3 offen', notes, open: true })
    expect(laenderOpenDoorAnswer(0, sources)).toEqual({ text: null, notes, open: false })
  })

  it('counts a Land the answer does not name as not read, never as none open', () => {
    expect(laenderOpenDoorAnswer(0, ok.filter((s) => s.land !== 'w'))).toEqual({ text: null, notes: [`${GAP_LEAD_DE.unavailable}: Wien.`], open: false })
  })

  it('says a true zero in words, and a failure where no Land could be read', () => {
    expect(laenderOpenDoorAnswer(0, ok)).toEqual({ text: 'Derzeit keine Begutachtung offen', notes: [], open: false })
    expect(laenderOpenDoorAnswer(0, [])).toBe('unread')
    expect(doorStatus(homeDoorOf('laender-begutachtung'), 'ready', 'unread')).toEqual({ kind: 'failed', text: `${GAP_LEAD_DE.unavailable}: die offenen Entwürfe der Länder.` })
  })
})
