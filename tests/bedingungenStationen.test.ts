import { describe, expect, it } from 'vitest'
import type { DraftChain } from '../shared/types'
import { DRAFT_STATION_ORDER } from '../shared/utils/draftStations'
import {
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
const draft = (inr: number, active: boolean, c: DraftChain | undefined) => ({ gp: 'XXVIII', citation: `${inr}/ME`, active, chain: c })
const source = (items: StationenSource['items'], extra: Partial<StationenSource> = {}): StationenSource => ({
  gp: 'XXVIII',
  total: items.length,
  chainCoverage: 'linked',
  items,
  ...extra,
})

describe('the classification of a draft', () => {
  it('puts each draft at its chain\'s station, the Begutachtung split by its running Frist', () => {
    expect(stationClassOf(draft(1, true, chain('begutachtung')))).toBe('running')
    expect(stationClassOf(draft(2, false, chain('begutachtung')))).toBe('noVorlage')
    expect(stationClassOf(draft(3, false, chain('rv')))).toBe('rv')
    expect(stationClassOf(draft(4, false, chain('parlament')))).toBe('parlament')
    expect(stationClassOf(draft(5, false, chain('bgbl')))).toBe('bgbl')
  })

  it('refuses a draft without a chain: no station map is not „Bisher keine Regierungsvorlage"', () => {
    expect(() => stationClassOf(draft(6, false, undefined))).toThrow('6/ME')
  })

  it('keeps the procedure\'s order, from the stations\' own list', () => {
    expect(STATION_CLASSES).toEqual(['running', 'noVorlage', 'rv', 'parlament', 'bgbl'])
    expect(STATION_CLASSES.filter((c) => c !== 'running' && c !== 'noVorlage')).toEqual(DRAFT_STATION_ORDER.slice(1))
  })
})

describe('the record of one answer', () => {
  const items = [
    draft(1, true, chain('begutachtung')),
    draft(2, false, chain('begutachtung')),
    draft(3, false, chain('begutachtung', { namedInRvCitation: '298 d.B.' })),
    draft(4, false, chain('rv')),
    draft(5, false, chain('parlament')),
    draft(6, false, chain('bgbl')),
    // An Initiativantrag carried the text …
    draft(7, false, chain('bgbl', { rvCitation: null, motionCitation: '1162/A' })),
    // … a committee's motion …
    draft(8, false, chain('bgbl', { rvCitation: null, motionCitation: '684 d.B.', motionRoute: 'ausschussantrag' })),
    // … and a Vorlage whose Beschluss was replaced by an Antrag.
    draft(9, false, chain('bgbl', { rvCitation: '80 d.B.', motionCitation: '416/A' })),
  ]

  it('counts every class and the two parts named apart', () => {
    expect(stationenRecordOf(source(items), '2026-12-17')).toEqual({
      gp: 'XXVIII',
      countedOn: '2026-12-17',
      drafts: 9,
      classes: { running: 1, noVorlage: 2, rv: 1, parlament: 1, bgbl: 4 },
      namedInRv: ['3/ME'],
      viaAntrag: ['7/ME', '8/ME', '9/ME'],
    })
  })

  it('stops when the links to the Vorlagen are not readable', () => {
    expect(() => stationenRecordOf(source(items, { chainCoverage: 'unknown' }), '2026-12-17')).toThrow('chainCoverage: unknown')
    expect(() => stationenRecordOf(source(items, { chainCoverage: 'unlinked' }), '2026-12-17')).toThrow('chainCoverage: unlinked')
  })

  it('stops when the answer is cut short, holds another period, or a row has no chain', () => {
    expect(() => stationenRecordOf(source(items, { total: 10 }), '2026-12-17')).toThrow('9 von 10')
    expect(() => stationenRecordOf(source([...items, { ...draft(10, false, chain('rv')), gp: 'XXVII' }]), '2026-12-17')).toThrow('XXVII/10/ME')
    expect(() => stationenRecordOf(source([...items, draft(11, false, undefined)]), '2026-12-17')).toThrow('11/ME')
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
    expect(r.classes).toEqual({ running: 9, noVorlage: 21, rv: 10, parlament: 27, bgbl: 105 })
    expect(r.namedInRv).toEqual(['44/ME'])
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
    expect(rows.map((m) => [m.count, m.figure])).toEqual([
      ['9', '5 %'],
      ['21', '12 %'],
      ['10', '6 %'],
      ['27', '16 %'],
      ['105', '61 %'],
    ])
    expect(rows.map((m) => m.note)).toEqual([
      undefined,
      'davon 1 in der Regierungsvorlage eines anderen Entwurfs genannt',
      undefined,
      undefined,
      'davon 8 über einen Antrag statt einer Regierungsvorlage',
    ])
  })

  it('names a part apart only where there is one', () => {
    const none: BedingungenStationenRecord = { ...r, namedInRv: [], viaAntrag: [] }
    expect(stationClassNoteDe('noVorlage', none)).toBeUndefined()
    expect(stationClassNoteDe('bgbl', none)).toBeUndefined()
    const two: BedingungenStationenRecord = { ...r, namedInRv: ['1/ME', '2/ME'], viaAntrag: ['3/ME'] }
    expect(stationClassNoteDe('noVorlage', two)).toBe('davon 2 in der Regierungsvorlage eines anderen Entwurfs genannt')
    expect(stationClassNoteDe('bgbl', two)).toBe('davon 1 über einen Antrag statt einer Regierungsvorlage')
    expect(stationClassNoteDe('rv', two)).toBeUndefined()
  })

  it('says a rest no class holds as a gap, in the singular and the plural', () => {
    expect(stationenRestGapDe({ ...r, drafts: r.drafts + 1 })).toBe('Nicht lesbar: Bei 1 Entwurf ist nicht festgestellt, welchen Schritt er erreicht hat.')
    expect(stationenRestGapDe({ ...r, drafts: r.drafts + 2 })).toBe('Nicht lesbar: Bei 2 Entwürfen ist nicht festgestellt, welchen Schritt sie erreicht haben.')
  })

  it('links each class to the period\'s Gesetzesentwürfe at its station', () => {
    expect(stationListQuery('running')).toEqual({ art: 'gesetz', gp: 'XXVIII', station: 'begutachtung', status: 'open' })
    expect(stationListQuery('noVorlage')).toBeNull()
    expect(stationListQuery('rv')).toEqual({ art: 'gesetz', gp: 'XXVIII', station: 'rv' })
    expect(stationListQuery('parlament')).toEqual({ art: 'gesetz', gp: 'XXVIII', station: 'parlament' })
    expect(stationListQuery('bgbl')).toEqual({ art: 'gesetz', gp: 'XXVIII', station: 'bgbl' })
  })
})
