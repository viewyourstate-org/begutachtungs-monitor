/**
 * The Bund's default list holds the full set (18.12.2026, maintainer's
 * decision): every row it can hold, Initiativanträge in every state and the
 * treaties included, and every control only narrows. One row per item: an
 * Antrag that became a law is the Antrag's row, carrying the law's class
 * (`joinAntragLaws`). Pure, on the production predicates the list asks
 * (`antragStandsIn`, `bundLawStandsIn`, `viewAdmits…`).
 */
import { describe, expect, it } from 'vitest'
import type { AntragRow, AntragState, DraftSummary, FederalLaw, LandAntrag, LandLaw, OpenVorlage, RisConsultationKind } from '../shared/types'
import {
  type ArtView,
  type RouteFilter,
  ALL_ARTS,
  ROUTES,
  afterMovingAdmitsRow,
  antraegeAtStations,
  antragJoinKey,
  coherentView,
  antragStandsIn,
  antragDraftsKnownOf,
  antragOhneGapDe,
  type AntragDraftsKnown,
  bundLawStandsIn,
  coherentAfterMoving,
  facetsStanding,
  joinAntragLaws,
  moversApplyTo,
  treatyRowsOf,
  viewAdmitsDraft,
  viewAdmitsLandLaw,
  viewAdmitsMinisterialentwurf,
  viewAdmitsOpenVorlage,
} from '../app/utils/draftFilters'
import { landAntragStandsIn, landLawFacetsOf } from '../app/utils/landAntraege'
import { joinLandAntraege, landAntragRowKey, landLawRowKey } from '../shared/utils/landAntraege'
import { moverAdmitsAntrag } from '../app/utils/movers'
import { type DraftListRow, antragRow, antragRowKey, federalLawRowKey, lawRow, meRow } from '../shared/utils/draftOrder'
import type { AfterMoving, AfterMovingFilter } from '../shared/utils/antragAfterMoving'

const law = (kind: FederalLaw['item']['kind'], consultation: FederalLaw['consultation'], inr: number): FederalLaw =>
  ({ bgblNumber: `BGBl. I Nr. ${inr}/2026`, consultation, item: { kind, gp: 'XXVIII', inr } }) as unknown as FederalLaw
const antrag = (inr: number, state: AntragState, moverClubs: string[] | null = ['NEOS', 'ÖVP', 'SPÖ'], afterMoving?: AfterMoving | null): AntragRow =>
  ({ kind: 'initiativantrag', gp: 'XXVIII', inr, citation: `${inr}/A`, state, moverClubs, ...(afterMoving !== undefined ? { afterMoving } : {}) }) as unknown as AntragRow
/* What became of an Antrag's text after it was moved: new units, changed only, or none. */
const compared = (o: { inserted?: number; changed?: number } = {}): AfterMoving => ({
  kind: 'compared',
  to: 'bgbl',
  unitsMoved: 4,
  unitsNow: 4 + (o.inserted ?? 0),
  inserted: o.inserted ?? 0,
  changed: o.changed ?? 0,
  editorial: 0,
  removed: 0,
  lawsDropped: 0,
  lawsAdded: 0,
  insertedBy: { ausschuss: o.inserted ?? 0, plenum: 0 },
  unit: 'paragraph',
})

describe('joinAntragLaws — one row per Initiativantrag', () => {
  const laws = [law('antrag', 'none', 1), law('antrag', 'unknown', 2), law('rv', 'none', 3), { ...law('antrag', 'exempt', 1), bgblNumber: 'BGBl. I Nr. 99/2026' } as FederalLaw]
  it('gives an Antrag the law it became, and takes that law out of the law rows', () => {
    const j = joinAntragLaws([antrag(1, 'promulgated'), antrag(2, 'promulgated'), antrag(4, 'open')], laws)
    expect(j.lawOf.get(antragJoinKey(antrag(1, 'promulgated')))?.bgblNumber).toBe('BGBl. I Nr. 1/2026')
    expect(j.lawOf.get(antragJoinKey(antrag(2, 'promulgated')))?.consultation).toBe('unknown')
    expect(j.lawOf.has(antragJoinKey(antrag(4, 'open')))).toBe(false)
    expect([...j.represented]).toEqual(['BGBl. I Nr. 1/2026', 'BGBl. I Nr. 2/2026'])
    // A second law of one Antrag stays a law row rather than vanish from the count.
    expect(j.represented.has(laws[3]!.bgblNumber)).toBe(false)
  })
  it('joins a committee\'s motion to its own law, never to an Antrag of the same number (22.12.2026)', () => {
    const motion = { ...antrag(1, 'promulgated', null), kind: 'ausschussantrag', citation: '1 d.B.' } as AntragRow
    const committeeLaw = { ...law('ausschussantrag', 'committee', 1), bgblNumber: 'BGBl. I Nr. 50/2026' } as FederalLaw
    const j = joinAntragLaws([antrag(1, 'promulgated'), motion], [...laws, committeeLaw])
    expect(j.lawOf.get(antragJoinKey(motion))?.bgblNumber).toBe('BGBl. I Nr. 50/2026')
    expect(j.lawOf.get(antragJoinKey(antrag(1, 'promulgated')))?.bgblNumber).toBe('BGBl. I Nr. 1/2026')
    expect(federalLawRowKey(committeeLaw)).toBe(antragRowKey(motion))
    expect(antragRowKey(motion)).not.toBe(antragRowKey(antrag(1, 'promulgated')))
  })
  it('joins nothing while either answer is missing: the law stands as its own row, under the Antrag\'s key', () => {
    expect(joinAntragLaws(null, laws).represented.size).toBe(0)
    expect(joinAntragLaws([antrag(1, 'promulgated')], null).lawOf.size).toBe(0)
    expect(federalLawRowKey(laws[0]!)).toBe(antragRowKey(antrag(1, 'promulgated')))
    expect(federalLawRowKey(laws[2]!)).toBe('law-BGBl. I Nr. 3/2026')
  })
})

/* A fixture of every row kind the Bund's list holds. */
const DRAFTS: RisConsultationKind[] = ['gesetz', 'verordnung', 'unbestimmt']
/* The drafts, among them the real case (18.12.2026): a draft whose text
 * came as an Initiativantrag, with that Antrag's Klubs of the set, of
 * another set, or not known; and 2/ME's stated successor beside its Vorlage. */
const ME = [
  { active: false, ministryCode: 'BMJ', chain: null },
  { active: false, ministryCode: 'BMF', chain: { rvCitation: '5 d.B.' } },
  { active: false, ministryCode: 'BMF', chain: { rvCitation: null, motionCitation: '30/A', motionClubs: ['NEOS', 'ÖVP', 'SPÖ'] } },
  { active: false, ministryCode: 'BMK', chain: { rvCitation: null, motionCitation: '684 d.B.', motionRoute: 'ausschussantrag' as const } },
  { active: false, ministryCode: 'BMI', chain: { rvCitation: null, motionCitation: '31/A', motionClubs: ['FPÖ'] } },
  { active: false, ministryCode: 'BMF', chain: { rvCitation: null, motionCitation: '32/A', motionClubs: null } },
  { active: false, ministryCode: 'BMJ', chain: { rvCitation: '80 d.B.', motionCitation: '416/A', motionClubs: ['NEOS', 'ÖVP', 'SPÖ'] } },
]
const VORLAGEN: Pick<OpenVorlage, 'kind' | 'consultation'>[] = (['regierungsvorlage', 'ausschussantrag', 'bundesratsantrag'] as const).flatMap((kind) =>
  (['none', 'committee', 'unknown'] as const).map((c) => ({ kind, consultation: { kind: c } }) as Pick<OpenVorlage, 'kind' | 'consultation'>))
/* With their text after the moving (18.12.2026): 10 new units, 11 changed
 * only, 14 unchanged; 12 has no later text, 13 is past the file's day, 15
 * carries no fact. */
const ANTRAEGE = [
  antrag(10, 'promulgated', undefined, compared({ inserted: 3, changed: 1 })),
  antrag(11, 'promulgated', ['FPÖ'], compared({ changed: 2 })),
  antrag(12, 'open', undefined, { kind: 'noLaterText' }),
  antrag(13, 'rejected', undefined, null),
  antrag(14, 'promulgated', undefined, compared()),
  antrag(15, 'open', null),
]
/* The Anträge the drafts' rows name, as an answer that read the station map later than the drafts' did. */
const NAMED = [antrag(30, 'promulgated', undefined, compared({ inserted: 1 })), antrag(31, 'promulgated', ['FPÖ']), antrag(32, 'promulgated', null), antrag(416, 'promulgated')]
const ANSWER = [...ANTRAEGE, ...NAMED]
const WITHOUT_DRAFT = [law('antrag', 'none', 10), law('antrag', 'committee', 11), law('rv', 'none', 20), law('ausschussantrag', 'none', 21), law('bundesratsantrag', 'committee', 22)]
const OTHERS = [law('antrag', 'unknown', 14), law('rv', 'exempt', 23)]
const TREATIES = ['pending', 'promulgated']

type Status = 'all' | 'open' | 'closed'

/* The RIS records, each with the Ministerium the RIS half is narrowed by upstream. */
const RIS_MINISTRY: Record<RisConsultationKind, string> = { gesetz: 'BMF', verordnung: 'BMJ', unbestimmt: 'BMK' }

/**
 * The row keys a view holds, by the production predicates; the other
 * filters (topic, station, search) cut every view alike. A Ministerium
 * narrows the kind „Ministerien" only (18.12.2026): a draft it did not
 * send, a Vorlage, a law and a treaty, which carry none, step back there,
 * and the rows of the other ticked kinds stand. The RIS half is narrowed
 * upstream, as `/api/ris-drafts?ministry=` does; the treaties step back
 * under a Ministerium, as `useDraftList` has them.
 */
function keysOf(v: ArtView, status: Status, movers: string, anträgeThere = true, ministry = '', draftsKnown: AntragDraftsKnown = 'known', nachher: AfterMovingFilter = ''): string[] {
  // Kept out by the period's drafts, never by those in view (`meNamingAntraege`).
  const items = antraegeAtStations(ANSWER, [], 'all', ME as unknown as DraftSummary[])
  const join = joinAntragLaws(anträgeThere ? items : null, [...WITHOUT_DRAFT, ...OTHERS])
  const anträgeStand = anträgeThere && (items.some((a) => antragStandsIn(v, a, join.lawOf.get(antragJoinKey(a)), draftsKnown)))
  const appliedMovers = moversApplyTo(v) ? movers : ''
  const o = { represented: join.represented, anträgeStand, movers: appliedMovers, ministry }
  const closed = status !== 'open'
  /* „Gesetzestext seit der Einbringung" on the Bund's list, where it stands: a row of
   * any other kind lacks the fact and goes (`afterMovingAdmitsRow`). */
  const afterMoving = facetsStanding({ bund: true, chosen: v }).afterMoving ? coherentAfterMoving(nachher, v) : ''
  const other = (kind: Exclude<DraftListRow['kind'], 'antrag'>) => afterMovingAdmitsRow(afterMoving, { kind } as DraftListRow)
  return [
    ...(other('ris') ? DRAFTS.filter((k) => viewAdmitsDraft(v, k) && (!ministry || RIS_MINISTRY[k] === ministry)).map((k) => `ris-${k}`) : []),
    ...(other('me') ? ME.flatMap((d, i) => (viewAdmitsMinisterialentwurf(v, d, appliedMovers, ministry) ? [`me-${i}`] : [])) : []),
    ...(status === 'closed' || !other('vorlage') ? [] : VORLAGEN.filter((x) => viewAdmitsOpenVorlage(v, x.consultation.kind, x.kind, ministry)).map((x) => `rv-${x.kind}-${x.consultation.kind}`)),
    ...(closed && other('law') ? WITHOUT_DRAFT.filter((l) => bundLawStandsIn(v, l, 'withoutDraft', o)).map(federalLawRowKey) : []),
    ...(closed && other('law') ? OTHERS.filter((l) => bundLawStandsIn(v, l, 'others', o)).map(federalLawRowKey) : []),
    ...(anträgeThere
      ? items
          .filter((a) => status === 'all' || (status === 'open') === (a.state === 'open'))
          .filter((a) => antragStandsIn(v, a, join.lawOf.get(antragJoinKey(a)), draftsKnown))
          .filter((a) => moverAdmitsAntrag(appliedMovers, a))
          .filter((a) => afterMovingAdmitsRow(afterMoving, antragRow(a, join.lawOf.get(antragJoinKey(a)))))
          .map(antragRowKey)
      : []),
    ...(closed && treatyRowsOf(v) && !ministry && other('treaty') ? TREATIES.map((t) => `staatsvertrag-${t}`) : []),
  ]
}

/* Every view the controls reach: all eight sets of kinds. */
const WEGS: RouteFilter[][] = [0, 1, 2, 3, 4, 5, 6, 7].map((m) => ROUTES.filter((_, i) => m & (1 << i)))
const VIEWS: ArtView[] = (['', 'gesetz', 'verordnung', 'staatsvertrag', 'andere'] as const).flatMap((norm) =>
  (['', 'mit', 'ohne', 'unzugeordnet'] as const).flatMap((begutachtung) => WEGS.map((weg) => coherentView({ norm, begutachtung, weg }))))
/* A value applies only with its kind ticked (`withImpliedKinds`, `coherentMovers`). */
const valuesOf = (v: ArtView) => ({
  ministries: v.weg.includes('ministerien') || !v.weg.length ? ['', 'BMF', 'BMJ'] : [''],
  movers: v.weg.includes('klubs') ? ['', 'NEOS,ÖVP,SPÖ', 'FPÖ'] : [''],
})
/* „Gesetzestext seit der Einbringung": every value in every view; where it does not stand it drops (`coherentAfterMoving`). */
const AFTER_MOVING_VALUES: AfterMovingFilter[] = ['', 'neu', 'geaendert', 'unveraendert']

describe('every control only narrows (18.12.2026)', () => {
  it('holds in the default view the Anträge in every state and the treaties', () => {
    const keys = keysOf(ALL_ARTS, 'all', '')
    for (const a of ANTRAEGE) expect(keys).toContain(antragRowKey(a))
    expect(keys).toContain('staatsvertrag-pending')
  })

  it('gives every view a subset of the default view\'s rows, under every status, every set of kinds and every value', () => {
    for (const status of ['all', 'open', 'closed'] as const) {
      const all = new Set(keysOf(ALL_ARTS, status, ''))
      for (const v of VIEWS) {
        const { ministries, movers: sets } = valuesOf(v)
        for (const movers of sets) {
          for (const there of [true, false]) {
            const base = there ? all : new Set(keysOf(ALL_ARTS, status, '', false))
            for (const ministry of ministries) {
              for (const nachher of AFTER_MOVING_VALUES) {
                for (const key of keysOf(v, status, movers, there, ministry, 'known', nachher)) expect(base.has(key), `${JSON.stringify(v)} ${status} ${movers} ${there} ${ministry} ${nachher}: ${key}`).toBe(true)
              }
            }
          }
        }
      }
    }
  })

  it('makes a set of kinds the union of its kinds taken alone, each with its value (18.12.2026)', () => {
    for (const v of VIEWS.filter((x) => x.weg.length > 1)) {
      const { ministries, movers: sets } = valuesOf(v)
      for (const ministry of ministries) {
        for (const movers of sets) {
          const alone = v.weg.flatMap((k) => keysOf({ ...v, weg: [k] }, 'all', k === 'klubs' ? movers : '', true, k === 'ministerien' ? ministry : ''))
          expect(new Set(keysOf(v, 'all', movers, true, ministry)), `${JSON.stringify(v)} ${ministry} ${movers}`).toEqual(new Set(alone))
        }
      }
    }
  })

  it('never shows two rows of one item: an Antrag-borne law is the Antrag\'s row once the Anträge are there', () => {
    const named = NAMED.map(antragRowKey)
    for (const v of VIEWS) {
      for (const there of [true, false]) {
        for (const movers of ['', 'NEOS,ÖVP,SPÖ', 'FPÖ']) {
          for (const nachher of AFTER_MOVING_VALUES) {
            const keys = keysOf(v, 'all', movers, there, '', 'known', nachher)
            expect(new Set(keys).size, JSON.stringify(v)).toBe(keys.length)
            // An Antrag a draft's row names is that draft's row, under every set and value too (18.12.2026).
            for (const k of named) expect(keys, `${JSON.stringify(v)} ${movers} ${nachher}`).not.toContain(k)
          }
        }
      }
    }
    // Under „Ohne Entwurf" the laws without a draft that came as an Antrag are their Anträge' rows; the others' law stays out.
    const ohne = keysOf({ ...ALL_ARTS, begutachtung: 'ohne' }, 'all', '')
    expect(ohne).toEqual(expect.arrayContaining(['antrag-XXVIII-10', 'antrag-XXVIII-11', 'law-BGBl. I Nr. 20/2026']))
    expect(ohne).not.toContain('antrag-XXVIII-14')
  })
})

describe('„Entwurf" asks every Initiativantrag whether a draft stands behind it (18.12.2026)', () => {
  const ohne: ArtView = { ...ALL_ARTS, begutachtung: 'ohne' }
  const mit: ArtView = { ...ALL_ARTS, begutachtung: 'mit' }
  const anträge = (keys: string[]) => keys.filter((k) => k.startsWith('antrag-')).sort()

  it('holds under „Ohne Entwurf" every Antrag no draft names, in every state, the laws by their class', () => {
    // 12 and 15 open, 13 rejected: no law, no draft. 10 and 11 laws without a draft. 14's law is „nicht feststellbar".
    expect(anträge(keysOf(ohne, 'all', ''))).toEqual(['antrag-XXVIII-10', 'antrag-XXVIII-11', 'antrag-XXVIII-12', 'antrag-XXVIII-13', 'antrag-XXVIII-15'])
    expect(anträge(keysOf(ohne, 'open', ''))).toEqual(['antrag-XXVIII-12', 'antrag-XXVIII-15'])
    expect(anträge(keysOf({ ...ohne, weg: ['klubs'] }, 'all', 'FPÖ'))).toEqual(['antrag-XXVIII-11'])
  })

  it('splits the default view\'s Anträge between „Mit" and „Ohne Entwurf", the doubtful law in neither', () => {
    const all = anträge(keysOf(ALL_ARTS, 'all', ''))
    const split = [...keysOf(mit, 'all', ''), ...keysOf(ohne, 'all', '')]
    // An Antrag that carries a draft's text is its draft's row under „Mit Entwurf" (me-2, me-4 …), never an Antrag row.
    expect(anträge(keysOf(mit, 'all', ''))).toEqual([])
    expect(all.filter((k) => !split.includes(k))).toEqual(['antrag-XXVIII-14'])
  })

  it('shows only the laws where the drafts cannot prove it: a period the table misses, drafts on their way or failed', () => {
    for (const known of ['uncovered', 'unknown'] as const) {
      expect(anträge(keysOf(ohne, 'all', '', true, '', known)), known).toEqual(['antrag-XXVIII-10', 'antrag-XXVIII-11'])
    }
  })

  it('leaves out a promulgated Antrag whose law the answer does not hold', () => {
    expect(antragStandsIn(ohne, { state: 'promulgated', kind: 'initiativantrag' }, null, 'known')).toBe(false)
    expect(antragStandsIn(ohne, { state: 'decided', kind: 'initiativantrag' }, null, 'known')).toBe(true)
  })
})

describe('a Ministerialentwurf whose text came as an Initiativantrag (18.12.2026)', () => {
  const ia: ArtView = { ...ALL_ARTS, weg: ['klubs'] }
  it('stands under a set where its Antrag\'s Klubs are that set, and under none where they are not known', () => {
    const under = (movers: string) => keysOf(ia, 'all', movers).filter((k) => k.startsWith('me-'))
    expect(under('')).toEqual(['me-2', 'me-4', 'me-5', 'me-6'])
    expect(under('NEOS,ÖVP,SPÖ')).toEqual(['me-2', 'me-6'])
    expect(under('FPÖ')).toEqual(['me-4'])
  })
  it('stands under „Ministerien" too, as every draft, by the Ministerium that sent it', () => {
    const v: ArtView = { ...ALL_ARTS, weg: ['ministerien', 'klubs'] }
    // „Ministerien" with BMF or „Klubs" with FPÖ: BMF's drafts, and the one whose Antrag FPÖ moved.
    expect(keysOf(v, 'all', 'FPÖ', true, 'BMF').filter((k) => k.startsWith('me-'))).toEqual(['me-1', 'me-2', 'me-4', 'me-5'])
    expect(keysOf({ ...ALL_ARTS, weg: ['ministerien'] }, 'all', '', true, 'BMF').filter((k) => k.startsWith('me-'))).toEqual(['me-1', 'me-2', 'me-5'])
  })
})

describe('antragDraftsKnownOf and its gap sentence (18.12.2026)', () => {
  const base = { gp: 'XXVIII', drafts: 'ready' as const, chainsMissing: false, routesUnfinished: false }
  it('proves only with the drafts there, with their chains, matched to the end, in a period the table covers', () => {
    expect(antragDraftsKnownOf(base)).toBe('known')
    expect(antragDraftsKnownOf({ ...base, gp: 'XXV' })).toBe('uncovered')
    expect(antragDraftsKnownOf({ ...base, drafts: 'other' })).toBe('unknown')
    expect(antragDraftsKnownOf({ ...base, chainsMissing: true })).toBe('unknown')
    expect(antragDraftsKnownOf({ ...base, routesUnfinished: true })).toBe('unknown')
  })
  it('names whose gap it is, and says nothing while the drafts are only on their way', () => {
    const o = { gp: 'XXV', draftsFailed: false, routesUnfinished: false }
    expect(antragOhneGapDe('uncovered', o)).toMatch(/^Nicht im Monitor: ob ein Initiativantrag der XXV\. GP/)
    expect(antragOhneGapDe('unknown', { ...o, draftsFailed: true })).toMatch(/^Gerade nicht abrufbar: welche Initiativanträge/)
    expect(antragOhneGapDe('unknown', o)).toBeNull()
    expect(antragOhneGapDe('known', o)).toBeNull()
  })
})

/*
 * The Länder lists hold the full set too (19.12.2026): the Land's drafts,
 * its laws, and the Landtag motions that carry a draft law, in every
 * state. One row per item: a motion that became a law is its law's row
 * (`joinLandAntraege`), never a row beside it.
 */
describe('a list of the Länder: every control only narrows, one row per item (19.12.2026)', () => {
  const landLaw = (number: number, begutachtung: LandLaw['begutachtung'], route: LandLaw['route'], registerCovers: boolean | null): LandLaw =>
    ({ land: 'stmk', nr: `LGBl. Nr. ${number}/2026`, year: 2026, number, begutachtung, route, registerCovers }) as unknown as LandLaw
  const LAND_LAWS = [
    landLaw(1, { kind: 'none' }, { kind: 'antrag', number: '1', url: null }, true),
    landLaw(2, { kind: 'silent', reason: 'unsupported' }, null, true),
    landLaw(3, { kind: 'silent', reason: 'unsupported' }, { kind: 'vorlage', number: '3', url: null }, false),
    landLaw(4, { kind: 'none' }, null, null),
  ]
  const motion = (id: string, state: LandAntrag['state']): LandAntrag => ({ land: 'stmk', id, state, clubs: ['KPÖ'] }) as unknown as LandAntrag
  /* Open, rejected, two promulgated whose laws are rows (2: no route in RIS; 4: „ohne Begutachtung"), one promulgated whose law is a draft's, one whose law is not in the answer. */
  const MOTIONS = [motion('a', 'open'), motion('b', 'rejected'), motion('c', 'promulgated'), motion('d', 'promulgated'), motion('e', 'promulgated'), motion('f', 'decided')]
  const JOINS = { stmk: {
    c: { law: { year: 2026, number: 2 }, draftId: null, by: 'route' as const },
    d: { law: { year: 2026, number: 4 }, draftId: null, by: 'route' as const },
    e: { law: { year: 2026, number: 9 }, draftId: 'stmk-9', by: 'route' as const },
  } }
  const LAND_DRAFTS: RisConsultationKind[] = ['gesetz', 'verordnung']

  function landKeysOf(v: ArtView, status: Status, lawsThere = true): string[] {
    const join = joinLandAntraege(MOTIONS, JOINS, lawsThere ? LAND_LAWS : null)
    const closed = status !== 'open'
    const o = { status, stations: [], eu: false }
    return [
      ...LAND_DRAFTS.filter((k) => viewAdmitsDraft(v, k)).map((k) => `land-${k}`),
      ...(closed && lawsThere
        ? LAND_LAWS.filter((l) => viewAdmitsLandLaw(v, landLawFacetsOf(l, join.antragOfLaw.get(landLawRowKey(l.land, l))))).map((l) => landLawRowKey(l.land, l))
        : []),
      ...join.own.filter((a) => landAntragStandsIn(v, a, o)).map((a) => landAntragRowKey(a, JOINS.stmk[a.id as keyof typeof JOINS.stmk])),
    ]
  }
  const LAND_VIEWS: ArtView[] = (['', 'gesetz', 'verordnung'] as const).flatMap((norm) =>
    (['', 'mit', 'ohne', 'unzugeordnet'] as const).flatMap((begutachtung) =>
      WEGS.filter((w) => !w.includes('ausschuesse')).map((weg) => coherentView({ norm, begutachtung, weg }))))

  it('holds in the default view every motion that is no law, in every state, and the laws carrying the others', () => {
    const keys = landKeysOf(ALL_ARTS, 'all')
    expect(keys).toEqual(expect.arrayContaining(['landantrag-stmk-a', 'landantrag-stmk-b', 'landantrag-stmk-f', 'law-stmk-2026-2', 'law-stmk-2026-4']))
    // A motion whose law is a draft's is that draft's row.
    expect(keys.some((k) => k.endsWith('-9'))).toBe(false)
  })

  it('gives every view a subset of the default view\'s rows, with and without the laws\' answer', () => {
    for (const status of ['all', 'open', 'closed'] as const) {
      for (const there of [true, false]) {
        const all = new Set(landKeysOf(ALL_ARTS, status, there))
        for (const v of LAND_VIEWS) {
          for (const key of landKeysOf(v, status, there)) expect(all.has(key), `${JSON.stringify(v)} ${status} ${there}: ${key}`).toBe(true)
        }
      }
    }
  })

  it('never shows two rows of one item, and a motion keeps its law\'s key while the laws are on their way', () => {
    for (const v of LAND_VIEWS) {
      for (const there of [true, false]) {
        const keys = landKeysOf(v, 'all', there)
        expect(new Set(keys).size, JSON.stringify(v)).toBe(keys.length)
      }
    }
    expect(landKeysOf(ALL_ARTS, 'all', false)).toContain('law-stmk-2026-2')
  })

  it('puts the motions under „Klubs" and never under „Landesregierung", and under „Ohne Entwurf" only those that are laws', () => {
    expect(landKeysOf({ ...ALL_ARTS, weg: ['ministerien'] }, 'all').filter((k) => k.startsWith('landantrag-'))).toEqual([])
    expect(landKeysOf({ ...ALL_ARTS, weg: ['klubs'] }, 'all')).toEqual(['law-stmk-2026-1', 'law-stmk-2026-2', 'law-stmk-2026-4', 'landantrag-stmk-a', 'landantrag-stmk-b', 'landantrag-stmk-f'])
    expect(landKeysOf({ ...ALL_ARTS, begutachtung: 'ohne' }, 'all')).toEqual(['law-stmk-2026-1', 'law-stmk-2026-4'])
    expect(landKeysOf({ ...ALL_ARTS, begutachtung: 'ohne' }, 'open')).toEqual([])
  })
})

describe('„Gesetzestext seit der Einbringung" leaves only the Initiativanträge whose fact answers it (18.12.2026)', () => {
  it('keeps under „mit neuen Bestimmungen" only the Antrag with new units: no draft, Vorlage, law or treaty', () => {
    expect(keysOf(ALL_ARTS, 'all', '', true, '', 'known', 'neu')).toEqual(['antrag-XXVIII-10'])
    expect(keysOf(ALL_ARTS, 'all', '', true, '', 'known', 'geaendert')).toEqual(['antrag-XXVIII-11'])
    expect(keysOf(ALL_ARTS, 'all', '', true, '', 'known', 'unveraendert')).toEqual(['antrag-XXVIII-14'])
    // Without the Anträge no row can answer: the laws that came as one stand under no value.
    expect(keysOf(ALL_ARTS, 'all', '', false, '', 'known', 'neu')).toEqual([])
    // Under „Ohne Entwurf" too, where the Antrag rows stand; under „Mit Entwurf" it drops, and nothing is narrowed.
    expect(keysOf({ ...ALL_ARTS, begutachtung: 'ohne' }, 'all', '', true, '', 'known', 'neu')).toEqual(['antrag-XXVIII-10'])
    const mit: ArtView = { ...ALL_ARTS, begutachtung: 'mit' }
    expect(keysOf(mit, 'all', '', true, '', 'known', 'neu')).toEqual(keysOf(mit, 'all', ''))
  })

  it('tells each row by its own fact (`afterMovingAdmitsRow`)', () => {
    const withNew = antrag(40, 'promulgated', undefined, compared({ inserted: 2 }))
    const enacted = law('antrag', 'none', 40)
    expect(afterMovingAdmitsRow('neu', antragRow(withNew))).toBe(true)
    // An Antrag that became a law is the Antrag's row, carrying the law.
    expect(afterMovingAdmitsRow('neu', antragRow(withNew, enacted))).toBe(true)
    expect(afterMovingAdmitsRow('geaendert', antragRow(withNew))).toBe(false)
    // A law without its Antrag's row and a Ministerialentwurf lack the property.
    expect(afterMovingAdmitsRow('neu', lawRow(enacted))).toBe(false)
    expect(afterMovingAdmitsRow('neu', meRow({ gp: 'XXVIII', inr: 1 } as DraftSummary))).toBe(false)
    // No later text, and no comparison in the file: under no value.
    for (const value of ['neu', 'geaendert', 'unveraendert'] as const) {
      expect(afterMovingAdmitsRow(value, antragRow(antrag(41, 'open', undefined, { kind: 'noLaterText' }))), value).toBe(false)
      expect(afterMovingAdmitsRow(value, antragRow(antrag(42, 'decided', undefined, null))), value).toBe(false)
      expect(afterMovingAdmitsRow(value, antragRow(antrag(43, 'decided', undefined, { kind: 'gap', reason: 'Nicht lesbar: x' }))), value).toBe(false)
    }
    // Under „alle" every row stands, byte for byte.
    expect(afterMovingAdmitsRow('', lawRow(enacted))).toBe(true)
    expect(afterMovingAdmitsRow('', meRow({ gp: 'XXVIII', inr: 1 } as DraftSummary))).toBe(true)
  })
})
