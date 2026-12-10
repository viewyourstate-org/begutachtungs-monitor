import { describe, expect, it } from 'vitest'
import type { AnliegenListResponse, LandCode, AnliegenRow, EciOpenRow, EuBuergerinitiativenResponse, EuFensterResponse, EuOpenInitiative, OpenVorlage } from '../shared/types'
import { GAP_LEAD_DE } from '../shared/utils/gaps'
import { LAND_CODES } from '../shared/utils/laender'
import { BUND_ANLIEGEN_PATH, BUND_DRAFTS_PATH, EU_COUNTRY_PATH, LAENDER_DRAFTS_PATH, SITE_LEVELS, SITE_LEVEL_LABEL_DE, landListPath } from '../shared/utils/levelPaths'
import { gpWindow } from '../shared/utils/gp'
import { formatDateDe } from '../shared/utils/format'
import { EU_MAP_HEADING_DE, incompleteNoteDe } from '../app/utils/euKarte'
import { anliegenCountLineDe, anliegenRowsInView } from '../app/utils/anliegenView'
import { EU_ECI_LIST_DE, euEciListView } from '../app/utils/euEciList'
import { EU_FENSTER_DE, euFensterView } from '../app/utils/euFenster'
import { EU_BUERGERINITIATIVEN_HREF, EU_FENSTER_HREF, WEGE_PATH, WEGE_STATE } from '../app/utils/wege'
import {
  DOORS,
  FOLLOW_ITEMS,
  HOME_DE,
  LAENDER_RANKED_GAP_DE,
  euActsAnswer,
  euActsCountOf,
  homeFollowGroups,
  homeFollowItemOf,
  laenderEnactedEmptyDe,
  laenderEnactedHref,
  laenderEnactedLineDe,
  laenderNotToBgblDe,
  laenderToBgbl,
  anliegenDoorAnswer,
  doorFailedDe,
  homeDoorGroups,
  homeDoorOf,
  laenderDoorHead,
  laenderInView,
  laenderOpenCounts,
  laenderOpenEmptyDe,
  unreadLandSources,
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

  it('expand the Bund\'s and the Länder\'s open list, under one label', () => {
    expect(DOORS.filter((d) => d.expanded).map((d) => d.id)).toEqual(['begutachtung', 'laender-begutachtung'])
    expect(homeDoorOf('laender-begutachtung').label).toBe(homeDoorOf('begutachtung').label)
    expect(homeDoorOf('laender-begutachtung').subject).toBe('Die offenen Entwürfe der Länder')
  })

  it('lead to the lists that state the same set', () => {
    expect(homeDoorOf('begutachtung').href).toBe(`${BUND_DRAFTS_PATH}?status=open&station=begutachtung`)
    expect(homeDoorOf('parlament').href).toBe(`${BUND_DRAFTS_PATH}?status=open&station=parlament`)
    expect(homeDoorOf('anliegen').href).toBe(BUND_ANLIEGEN_PATH)
    expect(homeDoorOf('laender-begutachtung').href).toBe(`${LAENDER_DRAFTS_PATH}?status=open&station=begutachtung`)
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
    expect(JSON.stringify({ DOORS, HOME_DE })).not.toMatch(/Paragraf/)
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
    expect(openDoorHref([])).toBe(`${BUND_DRAFTS_PATH}?status=open&station=begutachtung`)
    expect(openDoorHref(['Bildung', 'Klima, Umwelt und Energie']))
      .toBe(`${BUND_DRAFTS_PATH}?status=open&station=begutachtung&thema=Bildung&thema=Klima%2C%20Umwelt%20und%20Energie`)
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
    const href = `${LAENDER_DRAFTS_PATH}?status=open&station=begutachtung`
    expect(laenderDoorHead([], 'ready', 21)).toEqual({ href, noun: 'offenen Entwürfe', total: 21 })
    expect(laenderDoorHead([...LAND_CODES], 'ready', 21)).toEqual({ href, noun: 'offenen Entwürfe', total: 21 })
  })

  it('links one Land\'s own list with its number', () => {
    expect(laenderDoorHead(['sbg'], 'ready', 3)).toEqual({ href: `${landListPath('sbg')}?status=open&station=begutachtung`, noun: 'offenen Entwürfe', total: 3 })
  })

  it('links the Länder\'s list without a number where several are chosen: it would hold more', () => {
    expect(laenderDoorHead(['sbg', 'w'], 'ready', 5)).toEqual({
      href: `${LAENDER_DRAFTS_PATH}?status=open&station=begutachtung`,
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

/* „Was daraus wurde" by level (maintainer, 10.12.2026). */
describe('the chapter „Was daraus wurde"', () => {
  it('groups its items under the header\'s level words, top down', () => {
    const groups = homeFollowGroups()
    expect(groups.map((g) => [g.level, g.label])).toEqual(SITE_LEVELS.map((l) => [l, SITE_LEVEL_LABEL_DE[l]]))
    expect(groups.map((g) => g.items.map((i) => i.id))).toEqual([
      ['eu-akte'],
      ['bund-kundgemacht', 'bund-mitgeredet'],
      ['laender-kundgemacht'],
    ])
    expect(FOLLOW_ITEMS.filter((i) => !i.expanded).map((i) => i.id)).toEqual(['eu-akte'])
  })

  it('leads the EU\'s row to the acts list of „EU-Recht in Österreich“, under that list\'s own heading', () => {
    const row = homeFollowItemOf('eu-akte')
    expect(row.label).toBe(EU_MAP_HEADING_DE)
    expect(row.href).toBe(`${EU_COUNTRY_PATH}#eu-akte-heading`)
  })

  it('gives the Länder\'s list the Bund\'s heading: the level heading says whose', () => {
    expect(homeFollowItemOf('laender-kundgemacht').label).toBe(homeFollowItemOf('bund-kundgemacht').label)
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
  it('holds the Länder in view the monitor follows to the Landesgesetzblatt', () => {
    expect(laenderToBgbl([...LAND_CODES])).toEqual(['bgld', 'ktn', 'ooe', 'sbg', 'stmk', 't', 'w'])
    expect(laenderToBgbl(['noe', 'vbg'])).toEqual([])
  })

  it('names once, in the gap wording, the Länder in view it does not follow that far', () => {
    expect(laenderNotToBgblDe([...LAND_CODES])).toBe(`${GAP_LEAD_DE.outOfScope}: die Entwürfe von Niederösterreich und Vorarlberg, sobald ihre Begutachtung endet.`)
    expect(laenderNotToBgblDe(['vbg', 'sbg'])).toBe(`${GAP_LEAD_DE.outOfScope}: die Entwürfe von Vorarlberg, sobald ihre Begutachtung endet.`)
    expect(laenderNotToBgblDe(['sbg', 'w'])).toBeNull()
  })

  it('links the Länder\'s list at the Landesgesetzblatt, or one Land\'s, the period only during a fallback', () => {
    expect(laenderEnactedHref([], null)).toBe(`${LAENDER_DRAFTS_PATH}?station=bgbl`)
    expect(laenderEnactedHref(['sbg'], null)).toBe(`${landListPath('sbg')}?station=bgbl`)
    expect(laenderEnactedHref(['sbg', 'w'], null)).toBe(`${LAENDER_DRAFTS_PATH}?station=bgbl`)
    expect(laenderEnactedHref([], 'XXVII')).toBe(`${LAENDER_DRAFTS_PATH}?station=bgbl&gp=XXVII`)
  })

  it('names the gazettes and the window under the heading', () => {
    const from = formatDateDe(gpWindow('XXVIII')!.from)
    expect(laenderEnactedLineDe([], 'XXVIII', false))
      .toBe(`Die jüngsten Kundmachungen in den Landesgesetzblättern aus Begutachtungen seit dem ${from} – und die Begutachtung, aus der sie hervorgegangen sind.`)
    expect(laenderEnactedLineDe(['stmk', 'noe'], 'XXVIII', true)).toBe(
      `Die jüngsten Kundmachungen im Landesgesetzblatt für die Steiermark aus Begutachtungen seit dem ${from} – und die Begutachtung, aus der sie hervorgegangen sind. Wo ein Land die Kundmachung nicht selbst verzeichnet, hat sie unsere Suche im RIS gefunden.`)
    expect(laenderEnactedLineDe(['bgld', 'w'], null, false))
      .toBe('Die jüngsten Kundmachungen in den Landesgesetzblättern für das Burgenland und Wien – und die Begutachtung, aus der sie hervorgegangen sind.')
  })

  it('says none promulgated in words true for the Länder in view, and nothing where none could be read', () => {
    const all = laenderToBgbl([...LAND_CODES])
    expect(laenderEnactedEmptyDe([], all, [])).toBe('In keinem Land, das der Monitor bis zum Landesgesetzblatt verfolgt, ist aus Begutachtungen dieses Zeitraums bisher ein Gesetz kundgemacht worden.')
    expect(laenderEnactedEmptyDe([], all, ['sbg'])).toBe('In den übrigen Landesgesetzblättern ist aus Begutachtungen dieses Zeitraums bisher kein Gesetz kundgemacht worden.')
    expect(laenderEnactedEmptyDe(['stmk'], ['stmk'], [])).toBe('Im Landesgesetzblatt für die Steiermark ist aus Begutachtungen dieses Zeitraums bisher kein Gesetz kundgemacht worden.')
    expect(laenderEnactedEmptyDe(['sbg', 'w', 't'], ['sbg', 'w', 't'], ['t'])).toBe('In den Landesgesetzblättern für Salzburg und Wien ist aus Begutachtungen dieses Zeitraums bisher kein Gesetz kundgemacht worden.')
    expect(laenderEnactedEmptyDe(['sbg'], ['sbg'], ['sbg'])).toBeNull()
    expect(laenderEnactedEmptyDe(['noe'], [], [])).toBeNull()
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

  it('asks only about the Länder in view', () => {
    expect(unreadLandSources(['w'], [ok('w'), { ...ok('sbg'), state: 'unreadable' as const }])).toEqual([])
  })
})
