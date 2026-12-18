import { describe, expect, it } from 'vitest'
import type { DraftChain } from '../shared/types'
import { DRAFT_STATION_ORDER } from '../shared/utils/draftStations'
import { RV_LATENCY_CONTEXT_DAYS } from '../shared/utils/rvLatency'
import {
  assertStationenRecord,
  BEDINGUNGEN_STATIONEN,
  STATION_CLASSES,
  STATION_CLASS_DE,
  stationClassNoteDe,
  stationClassOf,
  stationListQuery,
  stationMeters,
  stationenIntroDe,
  stationenRecordOf,
  stationenRestGapDe,
  type BedingungenStationenRecord,
  type StationenSource,
} from '../shared/utils/bedingungenStationen'

/**
 * What became of the drafts (17.12.2026): the record holds the count of
 * one day. A regenerated record that moves a number fails here; the
 * expectation is changed only with a new count on purpose, never to make a
 * run pass.
 */

const r = BEDINGUNGEN_STATIONEN

const chain = (station: DraftChain['station'], extra: Partial<DraftChain> = {}): DraftChain => ({
  station,
  rvCitation: station === 'begutachtung' ? null : '1 d.B.',
  rvDate: null,
  bgblNumber: station === 'bgbl' ? 'BGBl. I Nr. 1/2026' : null,
  filingOpen: false,
  ...extra,
})
const draft = (inr: number, active: boolean, c: DraftChain | undefined, deadline: string | null = '2026-01-15') => ({ gp: 'XXVIII', citation: `${inr}/ME`, active, deadline, chain: c })
const source = (items: StationenSource['items'], extra: Partial<StationenSource> = {}): StationenSource => ({
  gp: 'XXVIII',
  chainCoverage: 'linked',
  stationsAvailable: true,
  routesCheckedThrough: null,
  namedInRvAvailable: true,
  items,
  ...extra,
})

describe('the classification of a draft', () => {
  it('puts each draft at its chain\'s station, the Begutachtung split by its running Frist and by „genannt"', () => {
    expect(stationClassOf(draft(1, true, chain('begutachtung')))).toBe('running')
    expect(stationClassOf(draft(2, false, chain('begutachtung')))).toBe('noVorlage')
    expect(stationClassOf(draft(7, false, chain('begutachtung', { namedInRvCitation: '298 d.B.' })))).toBe('named')
    expect(stationClassOf(draft(3, false, chain('rv')))).toBe('rv')
    expect(stationClassOf(draft(4, false, chain('parlament')))).toBe('parlament')
    expect(stationClassOf(draft(5, false, chain('bgbl')))).toBe('bgbl')
  })

  it('refuses a draft without a chain: no station map is not „Bisher keine Regierungsvorlage"', () => {
    expect(() => stationClassOf(draft(6, false, undefined))).toThrow('6/ME')
  })

  it('keeps the procedure\'s order, from the stations\' own list', () => {
    expect(STATION_CLASSES).toEqual(['running', 'noVorlage', 'named', 'rv', 'parlament', 'bgbl'])
    expect(STATION_CLASSES.filter((c) => c !== 'running' && c !== 'noVorlage' && c !== 'named')).toEqual(DRAFT_STATION_ORDER.slice(1))
  })
})

describe('the record of one answer', () => {
  const items = [
    draft(1, true, chain('begutachtung')),
    // Fristende 180 days before the count: still inside the window …
    draft(2, false, chain('begutachtung'), '2026-06-20'),
    draft(3, false, chain('begutachtung', { namedInRvCitation: '298 d.B.' })),
    draft(4, false, chain('rv')),
    draft(5, false, chain('parlament', { decidedAt: '2026-12-10' })),
    draft(6, false, chain('bgbl')),
    // An Initiativantrag carried the text …
    draft(7, false, chain('bgbl', { rvCitation: null, motionCitation: '1162/A' })),
    // … a committee's motion …
    draft(8, false, chain('bgbl', { rvCitation: null, motionCitation: '684 d.B.', motionRoute: 'ausschussantrag' })),
    // … and a Vorlage whose Beschluss was replaced by an Antrag.
    draft(9, false, chain('bgbl', { rvCitation: '80 d.B.', motionCitation: '416/A' })),
    // … and one day more: outside it.
    draft(10, false, chain('begutachtung'), '2026-06-19'),
  ]

  it('counts every class and the parts named apart', () => {
    expect(stationenRecordOf(source(items), '2026-12-17')).toEqual({
      gp: 'XXVIII',
      countedOn: '2026-12-17',
      drafts: 10,
      classes: { running: 1, noVorlage: 2, named: 1, rv: 1, parlament: 1, bgbl: 4 },
      namedInRv: ['3/ME'],
      noVorlageRecent: ['2/ME'],
      recentDays: RV_LATENCY_CONTEXT_DAYS,
      viaAntrag: ['7/ME', '8/ME', '9/ME'],
    })
  })

  it('stops when the links to the Vorlagen are not readable', () => {
    expect(() => stationenRecordOf(source(items, { chainCoverage: 'unknown' }), '2026-12-17')).toThrow('chainCoverage: unknown')
    expect(() => stationenRecordOf(source(items, { chainCoverage: 'unlinked' }), '2026-12-17')).toThrow('chainCoverage: unlinked')
  })

  it('stops when the station map was not read: its rows carry no chain', () => {
    expect(() => stationenRecordOf(source(items, { stationsAvailable: false }), '2026-12-17')).toThrow('stationsAvailable: false')
  })

  it('stops when the match of the Antrag routes did not finish, and names the day it reached', () => {
    expect(() => stationenRecordOf(source(items, { routesCheckedThrough: '2026-11-30' }), '2026-12-17')).toThrow('30.11.2026')
    // An older answer without the field reads as null, as `DraftsResponse` says.
    expect(() => stationenRecordOf(source(items, { routesCheckedThrough: undefined }), '2026-12-17')).not.toThrow()
  })

  it('stops when the „genannt" index was not read, or the answer does not say', () => {
    expect(() => stationenRecordOf(source(items, { namedInRvAvailable: false }), '2026-12-17')).toThrow('namedInRvAvailable: false')
    expect(() => stationenRecordOf(source(items, { namedInRvAvailable: undefined }), '2026-12-17')).toThrow('namedInRvAvailable: undefined')
  })

  it('stops when a row holds another period, or has no chain', () => {
    expect(() => stationenRecordOf(source([...items, { ...draft(11, false, chain('rv')), gp: 'XXVII' }]), '2026-12-17')).toThrow('XXVII/11/ME')
    expect(() => stationenRecordOf(source([...items, draft(12, false, undefined)]), '2026-12-17')).toThrow('12/ME')
  })

  it('stops at a row in Parliament without a Beschluss: the class says „Im Nationalrat beschlossen"', () => {
    // A Vorlage sent back to committee stands at `parlament` without one.
    expect(() => stationenRecordOf(source([...items, draft(13, false, chain('parlament'))]), '2026-12-17')).toThrow('13/ME')
    expect(() => stationenRecordOf(source([...items, draft(14, false, chain('parlament', { decidedAt: null }))]), '2026-12-17')).toThrow('14/ME')
  })

  it('stops at a treaty in the Bundesgesetzblatt: the site says „Kundgemacht", not „Gesetz geworden"', () => {
    expect(() => stationenRecordOf(source([...items, draft(15, false, chain('bgbl', { treaty: 'staatsvertrag' }))]), '2026-12-17')).toThrow('15/ME')
  })

  it('stops at „Bisher keine" without a Fristende: the window cannot place it', () => {
    expect(() => stationenRecordOf(source([...items, draft(16, false, chain('begutachtung'), null)]), '2026-12-17')).toThrow('16/ME')
  })
})

describe('bedingungen-stationen record, GP XXVIII counted 17.12.2026', () => {
  it('is of the period and the day', () => {
    expect(r.gp).toBe('XXVIII')
    expect(r.countedOn).toBe('2026-12-17')
  })

  // Pinned: a new run that moves a figure fails here and is looked at.
  it('holds the count of 17.12.2026', () => {
    expect(r.drafts).toBe(172)
    expect(r.classes).toEqual({ running: 9, noVorlage: 20, named: 1, rv: 10, parlament: 27, bgbl: 105 })
    expect(r.namedInRv).toEqual(['44/ME'])
    expect(r.recentDays).toBe(RV_LATENCY_CONTEXT_DAYS)
    expect(r.noVorlageRecent).toEqual(['119/ME', '120/ME', '124/ME', '128/ME', '131/ME', '132/ME', '134/ME', '140/ME', '145/ME', '149/ME', '165/ME', '166/ME'])
    expect(r.viaAntrag).toEqual(['2/ME', '42/ME', '90/ME', '91/ME', '105/ME', '106/ME', '123/ME', '129/ME'])
  })

  it('holds every draft in exactly one class', () => {
    expect(Object.keys(r.classes)).toEqual([...STATION_CLASSES])
    expect(STATION_CLASSES.reduce((n, c) => n + r.classes[c], 0)).toBe(r.drafts)
    expect(stationenRestGapDe()).toBeNull()
  })
})

describe('the section\'s words', () => {
  it('names the whole, the period and the day', () => {
    expect(stationenIntroDe()).toBe('Wo die 172 Ministerialentwürfe der XXVIII. Gesetzgebungsperiode am 17.12.2026 standen. Jeder Entwurf steht einmal, bei dem Schritt, den er zuletzt erreicht hat.')
  })

  it('lays out the classes as one whole, rounded by largest remainder', () => {
    const rows = stationMeters()
    expect(rows.map((m) => m.label)).toEqual(STATION_CLASSES.map((c) => STATION_CLASS_DE[c]))
    expect(rows.map((m) => m.label)).toEqual([
      'Begutachtung läuft',
      'Bisher keine Regierungsvorlage',
      'In der Regierungsvorlage eines anderen Entwurfs genannt',
      'Regierungsvorlage liegt vor',
      'Im Nationalrat beschlossen',
      'Gesetz geworden',
    ])
    expect(rows.map((m) => [m.count, m.figure])).toEqual([
      ['9', '5 %'],
      ['20', '12 %'],
      ['1', 'unter 1 %'],
      ['10', '6 %'],
      ['27', '16 %'],
      ['105', '61 %'],
    ])
    expect(rows.map((m) => m.note)).toEqual([
      undefined,
      'davon 12 mit Fristende in den letzten 6 Monaten',
      undefined,
      undefined,
      undefined,
      'davon 8 über einen Antrag',
    ])
  })

  it('names a part apart only where there is one, the window in months from its days', () => {
    const none: BedingungenStationenRecord = { ...r, noVorlageRecent: [], viaAntrag: [] }
    expect(stationClassNoteDe('noVorlage', none)).toBeUndefined()
    expect(stationClassNoteDe('bgbl', none)).toBeUndefined()
    const one: BedingungenStationenRecord = { ...r, noVorlageRecent: ['1/ME'], viaAntrag: ['3/ME'], recentDays: 365 }
    expect(stationClassNoteDe('noVorlage', one)).toBe('davon 1 mit Fristende in den letzten 12 Monaten')
    expect(stationClassNoteDe('bgbl', one)).toBe('davon 1 über einen Antrag')
    expect(stationClassNoteDe('named', one)).toBeUndefined()
    expect(stationClassNoteDe('rv', one)).toBeUndefined()
  })

  it('throws on classes that add up to more than the whole, and on parts their class cannot hold', () => {
    expect(() => stationenRestGapDe({ ...r, drafts: r.drafts - 1 })).toThrow('172 Entwürfe, der Datensatz hält 171')
    expect(() => stationMeters({ ...r, drafts: r.drafts - 1 })).toThrow('171')
    expect(() => assertStationenRecord({ ...r, namedInRv: [] })).toThrow('genannt')
    expect(() => assertStationenRecord({ ...r, noVorlageRecent: Array.from({ length: 21 }, (_, i) => `${i}/ME`) })).toThrow('21')
    expect(() => assertStationenRecord({ ...r, viaAntrag: Array.from({ length: 106 }, (_, i) => `${i}/ME`) })).toThrow('106')
    expect(assertStationenRecord(r)).toBe(r)
  })

  it('says a rest no class holds as a gap, in the singular and the plural', () => {
    expect(stationenRestGapDe({ ...r, drafts: r.drafts + 1 })).toBe('Nicht lesbar: Bei 1 Entwurf ist nicht festgestellt, welchen Schritt er erreicht hat.')
    expect(stationenRestGapDe({ ...r, drafts: r.drafts + 2 })).toBe('Nicht lesbar: Bei 2 Entwürfen ist nicht festgestellt, welchen Schritt sie erreicht haben.')
  })

  it('links each class to the period\'s Gesetzesentwürfe at its station', () => {
    expect(stationListQuery('running')).toEqual({ norm: 'gesetz', begutachtung: 'mit', gp: 'XXVIII', station: 'begutachtung', status: 'open' })
    expect(stationListQuery('noVorlage')).toBeNull()
    expect(stationListQuery('named')).toBeNull()
    expect(stationListQuery('rv')).toEqual({ norm: 'gesetz', begutachtung: 'mit', gp: 'XXVIII', station: 'rv' })
    expect(stationListQuery('parlament')).toEqual({ norm: 'gesetz', begutachtung: 'mit', gp: 'XXVIII', station: 'parlament' })
    expect(stationListQuery('bgbl')).toEqual({ norm: 'gesetz', begutachtung: 'mit', gp: 'XXVIII', station: 'bgbl' })
  })
})
