/**
 * The Landtag motions on the Länder lists (19.12.2026,
 * `docs/research/umsetzungsplan-landtag-initiativantraege.md`, section 0),
 * driven by a stub reader with two motions: one open, one promulgated and
 * tied to its law by the route RIS names. The join, the views a motion
 * stands under, the gap sentences, the endpoint's cut and the page's 301.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { LandAntrag, LandAntragJoin, LandLaw, LandLawRoute } from '../shared/types'
import { LAND_CODES } from '../shared/utils/laender'
import {
  LAND_ANTRAEGE_FOLLOWED,
  LAND_ANTRAEGE_NOT_FOLLOWED_DE,
  LAND_ANTRAEGE_READ,
  joinLandAntraege,
  landAntraegeGapNotesDe,
  landAntraegeInWindow,
  landAntragMovedTo,
  landAntragPath,
  landAntragRowKey,
  landAntragStateDe,
  landAntragStationOf,
  landLawRowKey,
  landsOfQuery,
} from '../shared/utils/landAntraege'
import { landAntragRow, lawRow, rowDay } from '../shared/utils/draftOrder'
import { ALL_ARTS, type ArtView, draftCountLineDe, viewAdmitsLandLaw } from '../app/utils/draftFilters'
import { landAntraegeShownIn, landAntraegeWanted, landAntragOhneGapDe, landAntragStandsIn, landAntragStations, landLawFacetsOf } from '../app/utils/landAntraege'
import { viewOfLandAntrag, viewOfLandLaw } from '../app/utils/entryView'
import { joinMotionsToLaws, type JoinLaw } from '../server/utils/laender/antraege/join'
import { ALL_LAND_ANTRAG_READERS, LAND_ANTRAG_READERS } from '../server/utils/laender/antraege/index'
import { publicAntrag, type LandAntragRead, type LandAntragReader } from '../server/utils/laender/antraege/common'

const motion = (id: string, over: Partial<LandAntragRead> = {}): LandAntragRead => ({
  land: 'stmk',
  id,
  number: `EZ ${id}`,
  period: 'XIX. GP',
  title: `Gesetz, mit dem das Gesetz ${id} geändert wird`,
  date: '2026-03-10',
  clubs: ['KPÖ'],
  state: 'open',
  stateLabel: 'Zuweisung an Ausschuss',
  stateDate: '2026-03-12',
  committee: 'Ausschuss für Verfassung',
  url: `https://pallast2.stmk.gv.at/antrag/${id}`,
  lgbl: null,
  textUrl: null,
  decidedTextUrl: null,
  ...over,
})

/* The stub: an open motion and one promulgated, which RIS's route „EZ 1409/1" names. */
const OPEN = motion('1784-1')
const PROMULGATED = motion('1409-1', { state: 'promulgated', stateLabel: 'kundgemacht', stateDate: '2026-06-30', clubs: ['FPÖ', 'ÖVP'] })
const STUB: LandAntragReader = {
  land: 'stmk',
  floor: 19,
  read: async () => ({ items: [OPEN, PROMULGATED], completeFrom: null }),
  idOfRoute: (route: LandLawRoute) => (route.number === 'EZ 1409/1' ? '1409-1' : null),
}
const LAW_57: JoinLaw = { year: 2026, number: 57, route: { kind: 'antrag', number: 'EZ 1409/1', url: null }, decidedAt: '2026-06-10', date: '2026-06-30' }
const LAW_58: JoinLaw = { year: 2026, number: 58, route: { kind: 'vorlage', number: '12', url: null }, decidedAt: null, date: '2026-07-01' }
const landLaw = (number: number, over: Partial<LandLaw> = {}): LandLaw => ({
  land: 'stmk',
  nr: `LGBl. Nr. ${number}/2026`,
  year: 2026,
  number,
  typ: 'Landesgesetz',
  title: `Gesetz Nr. ${number}`,
  shortTitle: null,
  date: '2026-06-30',
  decidedAt: '2026-06-10',
  url: null,
  route: null,
  begutachtung: { kind: 'silent', reason: 'unsupported' },
  registerCovers: true,
  ...over,
})

describe('joinMotionsToLaws — a motion and the law it became, on the server', () => {
  it('ties by the route RIS names, through the reader, and by the register\'s Landesgesetzblatt', async () => {
    const { items: motions } = await STUB.read({ text: async () => '' }, { id: 19, from: '2024-12-18', to: null })
    expect(joinMotionsToLaws(STUB, motions, [LAW_57, LAW_58], null)).toEqual({ '1409-1': { law: { year: 2026, number: 57 }, draftId: null, by: 'route' } })
    const named = motion('9', { lgbl: { number: 58, year: 2026 } })
    // The register's own Landesgesetzblatt: its tie, not the monitor's.
    expect(joinMotionsToLaws(STUB, [named], [LAW_58], null)['9']).toEqual({ law: { year: 2026, number: 58 }, draftId: null, by: 'register' })
  })
  it('ties nothing to a law RIS does not hold, and no law to two motions', () => {
    expect(joinMotionsToLaws(STUB, [motion('9', { lgbl: { number: 99, year: 2026 } })], [LAW_57], null)).toEqual({})
    const second = motion('10', { lgbl: { number: 57, year: 2026 } })
    expect(Object.keys(joinMotionsToLaws(STUB, [PROMULGATED, second], [LAW_57], null))).toEqual(['1409-1'])
  })
  it('ties by a key the route names only where exactly one motion carries it', () => {
    const keyed: LandAntragReader = { ...STUB, idOfRoute: () => null, routeKeys: (route) => (route.report ? [`report:xxii:${route.report}`] : []) }
    const law: JoinLaw = { ...LAW_57, route: { kind: 'antrag', number: '99', url: null, report: '2770', period: 'XXII.' } }
    const one = motion('a', { joinKeys: ['report:xxii:2770'] })
    expect(joinMotionsToLaws(keyed, [one, motion('b')], [law], null)['a']).toEqual({ law: { year: 2026, number: 57 }, draftId: null, by: 'key' })
    expect(joinMotionsToLaws(keyed, [one, motion('c', { joinKeys: ['report:xxii:2770'] })], [law], null)).toEqual({})
  })
  it('names the draft where the law is a draft\'s of the register', () => {
    expect(joinMotionsToLaws(STUB, [PROMULGATED], [LAW_57], new Map([['57/2026', 'stmk-123']]))['1409-1']?.draftId).toBe('stmk-123')
  })
})

describe('joinLandAntraege — one row per item on the list', () => {
  const joins: Record<'stmk', Record<string, LandAntragJoin>> = { stmk: { '1409-1': { law: { year: 2026, number: 57 }, draftId: null, by: 'route' } } }
  it('makes a motion that became a law its law\'s row, and no row of its own', () => {
    const j = joinLandAntraege([OPEN, PROMULGATED], joins, [landLaw(57)])
    expect(j.antragOfLaw.get(landLawRowKey('stmk', { year: 2026, number: 57 }))).toBe(PROMULGATED)
    expect(j.own).toEqual([OPEN])
  })
  it('keeps it a row of its own under its law\'s key while the laws are on their way, so nothing jumps', () => {
    const j = joinLandAntraege([OPEN, PROMULGATED], joins, null)
    expect(j.own).toEqual([OPEN, PROMULGATED])
    expect(landAntragRow(PROMULGATED, joins.stmk['1409-1']).key).toBe(lawRow(landLaw(57)).key)
    expect(landAntragRowKey(OPEN, null)).toBe('landantrag-stmk-1784-1')
  })
  it('leaves a motion whose law is a draft\'s to that draft\'s row', () => {
    const j = joinLandAntraege([PROMULGATED], { stmk: { '1409-1': { law: { year: 2026, number: 57 }, draftId: 'stmk-123', by: 'route' } } }, [landLaw(57)])
    expect(j.own).toEqual([])
    expect(j.antragOfLaw.size).toBe(0)
  })
})

describe('the views a motion stands under', () => {
  const o = { status: 'all' as const, stations: [], eu: false }
  const v = (over: Partial<ArtView>): ArtView => ({ ...ALL_ARTS, ...over })
  it('stands with nothing chosen, under „Gesetze", „Entwurf: mit und ohne" and „Eingebracht von: Klubs"', () => {
    for (const view of [ALL_ARTS, v({ norm: 'gesetz' }), v({ weg: ['klubs'] }), v({ weg: ['ministerien', 'klubs'] })]) expect(landAntragStandsIn(view, OPEN, o), JSON.stringify(view)).toBe(true)
  })
  it('never under „Landesregierung", „Mit" or „Ohne Entwurf", a norm that is no law, or „Stellungnahme möglich"', () => {
    for (const view of [v({ weg: ['ministerien'] }), v({ begutachtung: 'mit' }), v({ begutachtung: 'ohne' }), v({ begutachtung: 'unzugeordnet' }), v({ norm: 'verordnung' })]) {
      expect(landAntragStandsIn(view, OPEN, o), JSON.stringify(view)).toBe(false)
    }
    expect(landAntragStandsIn(ALL_ARTS, OPEN, { ...o, status: 'open' })).toBe(false)
    expect(landAntragStandsIn(ALL_ARTS, OPEN, { ...o, status: 'closed' })).toBe(true)
    expect(landAntragStandsIn(ALL_ARTS, OPEN, { ...o, eu: true })).toBe(false)
  })
  it('stands at „Landtag" until promulgated, then at the Landesgesetzblatt', () => {
    expect(landAntragStationOf('decided')).toBe('parlament')
    expect(landAntragStationOf('promulgated')).toBe('bgbl')
    expect(landAntragStandsIn(ALL_ARTS, OPEN, { ...o, stations: ['parlament'] })).toBe(true)
    expect(landAntragStandsIn(ALL_ARTS, OPEN, { ...o, stations: ['bgbl'] })).toBe(false)
    expect(landAntragStandsIn(ALL_ARTS, PROMULGATED, { ...o, stations: ['bgbl'] })).toBe(true)
  })
  it('puts the law a motion became under „Klubs" where RIS names no route', () => {
    const law = landLaw(57)
    expect(viewAdmitsLandLaw(v({ weg: ['klubs'] }), law)).toBe(false)
    expect(viewAdmitsLandLaw(v({ weg: ['klubs'] }), landLawFacetsOf(law, PROMULGATED))).toBe(true)
    expect(viewAdmitsLandLaw(v({ weg: ['ministerien'] }), landLawFacetsOf(law, PROMULGATED))).toBe(false)
    // RIS's own route stays what the facets read.
    const vorlage = landLaw(58, { route: { kind: 'vorlage', number: '12', url: null } })
    expect(landLawFacetsOf(vorlage, PROMULGATED)).toBe(vorlage)
  })
  it('is wanted where a motion or its law\'s row can stand', () => {
    expect(landAntraegeWanted(ALL_ARTS)).toBe(true)
    expect(landAntraegeWanted(v({ begutachtung: 'ohne' }))).toBe(true)
    expect(landAntraegeWanted(v({ begutachtung: 'mit' }))).toBe(false)
    expect(landAntraegeWanted(v({ weg: ['ministerien'] }))).toBe(false)
    expect(landAntraegeShownIn(ALL_ARTS, { ...o, stations: ['begutachtung'] })).toBe(false)
  })
})

describe('the row and the state', () => {
  it('says number, Klubs and the state in the house\'s row grammar, never a deputy', () => {
    const view = viewOfLandAntrag(OPEN)
    expect(view.kindLabel).toBe('Initiativantrag')
    expect(view.citation).toBe('EZ 1784-1')
    expect(view.movers).toBe('eingebracht von KPÖ')
    expect(view.to).toBe(landAntragPath('stmk', '1784-1'))
    expect(view.state).toMatchObject({ label: 'Im Landtag in Behandlung', detail: 'eingebracht am 10.03.2026', actionable: false })
    expect(landAntragStateDe(motion('1', { state: 'unknown', stateLabel: 'ruhend' })).detail).toBe('Stand laut Landtag: „ruhend“')
    expect(landAntragStateDe(PROMULGATED, { law: { year: 2026, number: 57 }, draftId: null, by: 'route' }).detail).toBe('LGBl. Nr. 57/2026')
    // The committee's report, with its day, never a claim about the plenary.
    expect(landAntragStateDe(motion('1', { state: 'committee', stateDate: '2026-11-12' }))).toEqual({ label: 'Ausschussbericht', detail: 'vom 12.11.2026' })
    // No Klub named: the row says nothing of Klubs.
    expect(viewOfLandAntrag(motion('2', { clubs: null })).movers).toBeNull()
  })
  it('lets the law row carry the motion\'s number and Klubs', () => {
    const view = viewOfLandLaw(landLaw(57), PROMULGATED)
    expect(view.note).toBe('Initiativantrag EZ 1409-1')
    expect(view.movers).toBe('eingebracht von FPÖ und ÖVP')
  })
  it('dates a motion by its Einbringung, a promulgated one by its state\'s day', () => {
    expect(rowDay(landAntragRow(OPEN))).toBe('2026-03-10')
    expect(rowDay(landAntragRow(PROMULGATED))).toBe('2026-06-30')
  })
  it('counts them under „Initiativanträge", in its own term, said while on their way', () => {
    const base = { me: null, vorlagen: [] as [], ris: null, laterStationsOnly: false }
    expect(draftCountLineDe({ ...base, landAntraege: 2 }).shown).toBe('2 Initiativanträge')
    expect(draftCountLineDe({ ...base, landAntraege: { pending: ['stmk'] } })).toEqual({ shown: '', pending: 'Die Initiativanträge des Landes Steiermark werden noch geladen.' })
    expect(draftCountLineDe({ ...base, landAntraege: 'failed' }).shown).toBe('Die Initiativanträge der Landtage sind gerade nicht abrufbar')
  })
  it('shows no term for what is on its way: the stripe does, a hidden line says it', () => {
    const base = { me: null, vorlagen: [] as [], ris: null, laterStationsOnly: false }
    expect(draftCountLineDe({ ...base, landAntraege: { pending: ['stmk'] }, treaties: 2 })).toEqual({
      shown: '2 Staatsverträge',
      pending: 'Die Initiativanträge des Landes Steiermark werden noch geladen.',
    })
    expect(draftCountLineDe({ ...base, landAntraege: { pending: ['stmk'] } })).toEqual({ shown: '', pending: 'Die Initiativanträge des Landes Steiermark werden noch geladen.' })
    expect(draftCountLineDe({ ...base, landAntraege: 'failed', treaties: 'pending' }).shown).toBe('Die Initiativanträge der Landtage sind gerade nicht abrufbar')
    expect(draftCountLineDe({ ...base, landAntraege: 3 })).toEqual({ shown: '3 Initiativanträge', pending: '' })
    // A register asked again beside the motions read: counted as read, the rest on its way, never a zero.
    expect(draftCountLineDe({ ...base, landAntraege: 3, landAntraegeRetrying: ['stmk'] })).toEqual({ shown: '3 Initiativanträge', pending: 'Die Initiativanträge des Landes Steiermark werden noch geladen.' })
    expect(draftCountLineDe({ ...base, landAntraege: 0, landAntraegeRetrying: ['stmk'] }).shown).toBe('')
    // Each pending part a sentence: the line is heard, not seen.
    expect(draftCountLineDe({ ...base, laws: 'pending', treaties: 'pending' }).pending).toBe('Die Gesetze des Bundes ohne Entwurf werden noch geladen. Die Staatsverträge werden noch geladen.')
  })
})

describe('what the list says of the motions', () => {
  it('names each Land once, by whose gap it is', () => {
    expect(landAntraegeGapNotesDe({ ktn: 'notFollowed', t: 'notFollowed', noe: 'notFollowed', w: 'notFollowed', stmk: 'unavailable', vbg: 'unreadable' })).toEqual([
      'Nicht im Monitor: Initiativanträge in den Landtagen Kärnten, Niederösterreich, Tirol und Wien. Die Website des Landes Kärnten ist für Programme gesperrt. Tirols Landtag lässt seine Landtagsevidenz nicht von Programmen lesen. Ob der Monitor die Initiativanträge der Landtage Niederösterreich und Wien lesen darf, ist mit diesen Landtagen noch nicht geklärt.',
      'Gerade nicht abrufbar: Initiativanträge im Landtag Steiermark.',
      'Nicht lesbar: Initiativanträge im Landtag Vorarlberg.',
    ])
    expect(landAntraegeGapNotesDe({ stmk: 'ok' })).toEqual([])
    // A Land whose register may be read, without a reader yet: named without a reason.
    expect(landAntraegeGapNotesDe({ stmk: 'notFollowed', vbg: 'notFollowed' })).toEqual(['Nicht im Monitor: Initiativanträge in den Landtagen Steiermark und Vorarlberg.'])
  })
  it('says what an answer does not show of the span, from data, whatever the Land\'s state', () => {
    const before = { kind: 'beforeFloor' as const, from: '2020-02-17' }
    expect(landAntraegeGapNotesDe({ stmk: 'notFollowed' }, { stmk: [before] })).toEqual([
      'Nicht im Monitor: Initiativanträge im Landtag Steiermark, eingebracht vor dem 17.02.2020, dem Beginn der ersten Landtagsperiode, die der Monitor liest.',
    ])
    expect(landAntraegeGapNotesDe({ bgld: 'ok', vbg: 'ok' }, { bgld: [{ kind: 'olderForm', from: '2022-02-04' }], vbg: [before] })).toEqual([
      'Nicht im Monitor: Initiativanträge im Landtag Burgenland, eingebracht vor dem 04.02.2022. Das Register des Landtags Burgenland zeigt diese Anträge nur in einer älteren Seitenform, die der Monitor nicht liest.',
      'Nicht im Monitor: Initiativanträge im Landtag Vorarlberg, eingebracht vor dem 17.02.2020, dem Beginn der ersten Landtagsperiode, die der Monitor liest.',
    ])
    expect(landAntraegeGapNotesDe({ stmk: 'ok', w: 'ok' }, { stmk: [{ kind: 'joinsUnread' }], w: [{ kind: 'joinsUnread' }] })).toEqual([
      'Gerade nicht abrufbar: welche Initiativanträge in den Landtagen Steiermark und Wien Gesetz wurden.',
    ])
  })
  it('says no sentence of a read still on its way: the stripe shows it', () => {
    expect(landAntraegeGapNotesDe({ bgld: 'pending' })).toEqual([])
    expect(landAntraegeGapNotesDe({ bgld: 'pending', w: 'pending', stmk: 'unavailable' })).toEqual([
      'Gerade nicht abrufbar: Initiativanträge im Landtag Steiermark.',
    ])
  })
  it('says under „Ohne Entwurf" why the motions that are no law are missing, where a Land\'s motions are read', () => {
    expect(landAntragOhneGapDe({ ...ALL_ARTS, begutachtung: 'ohne' }, ['stmk'])).toMatch(/^Nicht im Monitor: ob hinter einem Initiativantrag im Landtag ein Entwurf des Landes stand\. Unter „Ohne Entwurf“/)
    expect(landAntragOhneGapDe({ ...ALL_ARTS, begutachtung: 'unzugeordnet' }, ['stmk'])).toContain('„Ohne zugeordneten Entwurf“')
    expect(landAntragOhneGapDe({ ...ALL_ARTS, begutachtung: 'ohne' }, [])).toBeNull()
    expect(landAntragOhneGapDe(ALL_ARTS, ['stmk'])).toBeNull()
  })
})

describe('the endpoint and the page', () => {
  it('cuts a reader\'s periods to the span by the day of Einbringung, keeping an undated motion', () => {
    const items = [motion('a', { date: '2024-12-31' }), motion('b', { date: '2025-01-01' }), motion('c', { date: '' })]
    expect(landAntraegeInWindow(items, { from: '2025-01-01', to: null }).map((a) => a.id)).toEqual(['b', 'c'])
    expect(landAntraegeInWindow(items, { from: '2020-01-01', to: '2024-12-31' }).map((a) => a.id)).toEqual(['a', 'c'])
  })
  it('reads `?land=` as one, repeated or comma-separated, every Land without it, and refuses an unknown code', () => {
    expect(landsOfQuery(undefined)).toEqual([...LAND_CODES])
    expect(landsOfQuery('w,stmk')).toEqual(['stmk', 'w'])
    expect(landsOfQuery(['sbg', 'bgld'])).toEqual(['bgld', 'sbg'])
    expect(landsOfQuery('xx')).toBeNull()
  })
  it('moves a motion that became a law to its law\'s page, or its draft\'s, with a 301', () => {
    expect(landAntragMovedTo('stmk', null)).toBeNull()
    expect(landAntragMovedTo('stmk', { law: { year: 2026, number: 57 }, draftId: null, by: 'route' })).toBe('/laender/steiermark/gesetze/2026/57')
    expect(landAntragMovedTo('stmk', { law: { year: 2026, number: 57 }, draftId: 'stmk-0815', by: 'route' })).toBe('/laender/steiermark/entwuerfe/0815')
    const page = readFileSync(new URL('../app/components/land/LandAntragPage.vue', import.meta.url), 'utf8')
    expect(page).toMatch(/navigateTo\(data\.value\.movedTo, \{ redirectCode: 301/)
    expect(page).toContain('statusCode: 404')
  })
})

describe('the page\'s rail', () => {
  const rail = (over: Partial<LandAntragRead>, join: LandAntragJoin | null = null) =>
    landAntragStations(motion('1', over), join).map((s) => ({ id: s.id, state: s.state, lines: s.factLines ?? (s.facts.length ? [s.facts] : []) }))

  it('draws the whole path of an open motion, as on the Bund\'s, with the Landesgesetzblatt ahead', () => {
    expect(rail({ state: 'committee', stateDate: '2026-03-20' })).toEqual([
      { id: 'begutachtung', state: 'never', lines: [['nicht feststellbar', 'ob der Antrag begutachtet wurde, ist hier nicht belegt']] },
      { id: 'rv', state: 'never', lines: [['keine', 'Initiativantrag im Landtag']] },
      { id: 'parlament', state: 'current', lines: [['Initiativantrag', '10.03.2026'], ['Ausschussbericht vom 20.03.2026']] },
      { id: 'bgbl', state: 'open', lines: [['ausstehend']] },
    ])
    expect(rail({ state: 'decided', stateDate: '2026-04-01' }).at(-1)).toEqual({ id: 'bgbl', state: 'open', lines: [['ausstehend']] })
  })
  it('draws no Landesgesetzblatt where the motion cannot or may not get there, and never claims it was missed', () => {
    for (const state of ['rejected', 'withdrawn', 'ended', 'unknown'] as const) {
      expect(rail({ state }).map((s) => s.id)).toEqual(['begutachtung', 'rv', 'parlament'])
    }
    expect(rail({ state: 'rejected' }).at(-1)!.state).toBe('done')
    expect(rail({ state: 'unknown' }).at(-1)!.state).toBe('current')
  })
  it('does not repeat the motion\'s day for a state the register does not name', () => {
    expect(rail({ state: 'unknown', stateLabel: '', stateDate: '' }).at(-1)!.lines).toEqual([['Initiativantrag', '10.03.2026']])
    expect(rail({ state: 'unknown', stateLabel: 'Erledigt' }).at(-1)!.lines).toEqual([['Initiativantrag', '10.03.2026'], ['Stand laut Landtag: „Erledigt“']])
  })
  it('names the Landesgesetzblatt of a promulgated motion, or its day where no number is known', () => {
    expect(rail({ state: 'promulgated' }, { law: { year: 2026, number: 57 }, draftId: null, by: 'route' }).at(-1)).toEqual({ id: 'bgbl', state: 'done', lines: [['LGBl. Nr. 57/2026']] })
    expect(rail({ state: 'promulgated', stateDate: '2026-05-02' }).at(-1)).toEqual({ id: 'bgbl', state: 'done', lines: [['am 02.05.2026']] })
  })
})

describe('what a client is handed', () => {
  it('leaves the reader\'s working fields out of the motion the lists and the page get', () => {
    const read: LandAntragRead = motion('1', { textUrl: 'https://example.org/a.pdf', decidedTextUrl: 'https://example.org/b.pdf', joinKeys: ['report:xix:1'] })
    const shown: LandAntrag = publicAntrag(read)
    expect(Object.keys(shown)).not.toEqual(expect.arrayContaining(['textUrl']))
    expect(shown).not.toHaveProperty('decidedTextUrl')
    expect(shown).not.toHaveProperty('joinKeys')
    expect(shown).toMatchObject({ id: '1', title: read.title, state: read.state })
  })
})

describe('the registry', () => {
  it('reads only the Länder that are followed and whose register is read, and every Land is followed or not, with its reason', () => {
    for (const land of Object.keys(ALL_LAND_ANTRAG_READERS)) expect(LAND_ANTRAEGE_FOLLOWED).toContain(land)
    expect(Object.keys(LAND_ANTRAG_READERS)).toEqual([...LAND_ANTRAEGE_READ])
    const notFollowed = Object.keys(LAND_ANTRAEGE_NOT_FOLLOWED_DE)
    expect(notFollowed.sort()).toEqual(['ktn', 't'])
    expect(LAND_ANTRAEGE_FOLLOWED.filter((l) => notFollowed.includes(l))).toEqual([])
    expect([...LAND_ANTRAEGE_FOLLOWED, ...notFollowed].sort()).toEqual([...LAND_CODES].sort())
  })
})
