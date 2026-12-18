/**
 * The Bund's default list holds the full set (18.12.2026, maintainer's
 * decision): every row it can hold, Initiativanträge in every state and the
 * treaties included, and every control only narrows. One row per item: an
 * Antrag that became a law is the Antrag's row, carrying the law's class
 * (`joinAntragLaws`). Pure, on the production predicates the list asks
 * (`antragStandsIn`, `bundLawStandsIn`, `viewAdmits…`).
 */
import { describe, expect, it } from 'vitest'
import type { AntragRow, AntragState, DraftSummary, FederalLaw, OpenVorlage, RisConsultationKind } from '../shared/types'
import {
  type ArtView,
  type RouteFilter,
  ALL_ARTS,
  ROUTES,
  antraegeAtStations,
  antragJoinKey,
  antragStandsIn,
  bundLawStandsIn,
  joinAntragLaws,
  moversApplyTo,
  treatyRowsOf,
  viewAdmitsDraft,
  viewAdmitsMinisterialentwurf,
  viewAdmitsOpenVorlage,
} from '../app/utils/draftFilters'
import { moverAdmitsAntrag } from '../app/utils/movers'
import { antragRowKey, federalLawRowKey } from '../shared/utils/draftOrder'

const law = (kind: FederalLaw['item']['kind'], consultation: FederalLaw['consultation'], inr: number): FederalLaw =>
  ({ bgblNumber: `BGBl. I Nr. ${inr}/2026`, consultation, item: { kind, gp: 'XXVIII', inr } }) as unknown as FederalLaw
const antrag = (inr: number, state: AntragState, moverClubs: string[] | null = ['NEOS', 'ÖVP', 'SPÖ']): AntragRow =>
  ({ gp: 'XXVIII', inr, citation: `${inr}/A`, state, moverClubs }) as unknown as AntragRow

describe('joinAntragLaws — one row per Initiativantrag', () => {
  const laws = [law('antrag', 'none', 1), law('antrag', 'unknown', 2), law('rv', 'none', 3), { ...law('antrag', 'exempt', 1), bgblNumber: 'BGBl. I Nr. 99/2026' } as FederalLaw]
  it('gives an Antrag the law it became, and takes that law out of the law rows', () => {
    const j = joinAntragLaws([antrag(1, 'promulgated'), antrag(2, 'promulgated'), antrag(4, 'open')], laws)
    expect(j.lawOf.get('XXVIII-1')?.bgblNumber).toBe('BGBl. I Nr. 1/2026')
    expect(j.lawOf.get('XXVIII-2')?.consultation).toBe('unknown')
    expect(j.lawOf.has('XXVIII-4')).toBe(false)
    expect([...j.represented]).toEqual(['BGBl. I Nr. 1/2026', 'BGBl. I Nr. 2/2026'])
    // A second law of one Antrag stays a law row rather than vanish from the count.
    expect(j.represented.has(laws[3]!.bgblNumber)).toBe(false)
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
const ANTRAEGE = [antrag(10, 'promulgated'), antrag(11, 'promulgated', ['FPÖ']), antrag(12, 'open'), antrag(13, 'rejected'), antrag(14, 'promulgated'), antrag(15, 'open', null)]
/* The Anträge the drafts' rows name, as an answer that read the station map later than the drafts' did. */
const NAMED = [antrag(30, 'promulgated'), antrag(31, 'promulgated', ['FPÖ']), antrag(32, 'promulgated', null), antrag(416, 'promulgated')]
const ANSWER = [...ANTRAEGE, ...NAMED]
const WITHOUT_DRAFT = [law('antrag', 'none', 10), law('antrag', 'committee', 11), law('rv', 'none', 20), law('ausschussantrag', 'none', 21), law('bundesratsantrag', 'committee', 22)]
const OTHERS = [law('antrag', 'unknown', 14), law('rv', 'exempt', 23)]
const TREATIES = ['pending', 'promulgated']

type Status = 'all' | 'open' | 'closed'

/**
 * The row keys a view holds, by the production predicates; the other
 * filters (topic, station, search) cut every view alike. A Ministerium
 * keeps the drafts it sent and nothing that carries none — the RIS records
 * of the fixture, the Vorlagen, laws, Anträge and treaties — as
 * `useDraftList` does; since 18.12.2026 it applies beside a set of Klubs.
 */
function keysOf(v: ArtView, status: Status, movers: string, anträgeThere = true, ministry = ''): string[] {
  if (ministry) {
    const appliedMovers = moversApplyTo(v) ? movers : ''
    return ME.flatMap((d, i) => (d.ministryCode === ministry && viewAdmitsMinisterialentwurf(v, d, appliedMovers) ? [`me-${i}`] : []))
  }
  // Kept out by the period's drafts, never by those in view (`meNamingAntraege`).
  const items = antraegeAtStations(ANSWER, [], 'all', ME as unknown as DraftSummary[])
  const join = joinAntragLaws(anträgeThere ? items : null, [...WITHOUT_DRAFT, ...OTHERS])
  const anträgeStand = anträgeThere && (items.some((a) => antragStandsIn(v, join.lawOf.get(antragJoinKey(a)))))
  const appliedMovers = moversApplyTo(v) ? movers : ''
  const o = { represented: join.represented, anträgeStand, movers: appliedMovers }
  const closed = status !== 'open'
  return [
    ...DRAFTS.filter((k) => viewAdmitsDraft(v, k)).map((k) => `ris-${k}`),
    ...ME.flatMap((d, i) => (viewAdmitsMinisterialentwurf(v, d, appliedMovers) ? [`me-${i}`] : [])),
    ...(status === 'closed' ? [] : VORLAGEN.filter((x) => viewAdmitsOpenVorlage(v, x.consultation.kind, x.kind)).map((x) => `rv-${x.kind}-${x.consultation.kind}`)),
    ...(closed ? WITHOUT_DRAFT.filter((l) => bundLawStandsIn(v, l, 'withoutDraft', o)).map(federalLawRowKey) : []),
    ...(closed ? OTHERS.filter((l) => bundLawStandsIn(v, l, 'others', o)).map(federalLawRowKey) : []),
    ...(anträgeThere
      ? items
          .filter((a) => status === 'all' || (status === 'open') === (a.state === 'open'))
          .filter((a) => antragStandsIn(v, join.lawOf.get(antragJoinKey(a))))
          .filter((a) => moverAdmitsAntrag(appliedMovers, a))
          .map(antragRowKey)
      : []),
    ...(closed && treatyRowsOf(v) ? TREATIES.map((t) => `staatsvertrag-${t}`) : []),
  ]
}

/* Every view the controls reach. */
const WEGS: RouteFilter[][] = [[], ...ROUTES.map((r) => [r]), ['initiativantrag', 'ausschussantrag'], ['regierungsvorlage', 'initiativantrag'], [...ROUTES]]
const VIEWS: ArtView[] = (['', 'gesetz', 'verordnung', 'staatsvertrag', 'andere'] as const).flatMap((norm) =>
  (['', 'mit', 'ohne', 'unzugeordnet'] as const).flatMap((begutachtung) => WEGS.map((weg) => ({ norm, begutachtung, weg }))))

describe('every control only narrows (18.12.2026)', () => {
  it('holds in the default view the Anträge in every state and the treaties', () => {
    const keys = keysOf(ALL_ARTS, 'all', '')
    for (const a of ANTRAEGE) expect(keys).toContain(antragRowKey(a))
    expect(keys).toContain('staatsvertrag-pending')
  })

  it('gives every view a subset of the default view\'s rows, under every status, with and without a set of Klubs', () => {
    for (const status of ['all', 'open', 'closed'] as const) {
      const all = new Set(keysOf(ALL_ARTS, status, ''))
      for (const v of VIEWS) {
        for (const movers of ['', 'NEOS,ÖVP,SPÖ', 'FPÖ']) {
          for (const there of [true, false]) {
            const base = there ? all : new Set(keysOf(ALL_ARTS, status, '', false))
            for (const ministry of ['', 'BMF', 'BMJ']) {
              for (const key of keysOf(v, status, movers, there, ministry)) expect(base.has(key), `${JSON.stringify(v)} ${status} ${movers} ${there} ${ministry}: ${key}`).toBe(true)
            }
          }
        }
      }
    }
  })

  it('never shows two rows of one item: an Antrag-borne law is the Antrag\'s row once the Anträge are there', () => {
    const named = NAMED.map(antragRowKey)
    for (const v of VIEWS) {
      for (const there of [true, false]) {
        for (const movers of ['', 'NEOS,ÖVP,SPÖ', 'FPÖ']) {
          const keys = keysOf(v, 'all', movers, there)
          expect(new Set(keys).size, JSON.stringify(v)).toBe(keys.length)
          // An Antrag a draft's row names is that draft's row, under every set too (18.12.2026).
          for (const k of named) expect(keys, `${JSON.stringify(v)} ${movers}`).not.toContain(k)
        }
      }
    }
    // Under „Ohne Entwurf" the laws without a draft that came as an Antrag are their Anträge' rows; the others' law stays out.
    const ohne = keysOf({ ...ALL_ARTS, begutachtung: 'ohne' }, 'all', '')
    expect(ohne).toEqual(expect.arrayContaining(['antrag-XXVIII-10', 'antrag-XXVIII-11', 'law-BGBl. I Nr. 20/2026']))
    expect(ohne).not.toContain('antrag-XXVIII-14')
    expect(ohne).not.toContain('antrag-XXVIII-12')
  })
})

describe('a Ministerialentwurf whose text came as an Initiativantrag (18.12.2026)', () => {
  const ia: ArtView = { ...ALL_ARTS, weg: ['initiativantrag'] }
  it('stands under a set where its Antrag\'s Klubs are that set, and under none where they are not known', () => {
    const under = (movers: string) => keysOf(ia, 'all', movers).filter((k) => k.startsWith('me-'))
    expect(under('')).toEqual(['me-2', 'me-4', 'me-5', 'me-6'])
    expect(under('NEOS,ÖVP,SPÖ')).toEqual(['me-2', 'me-6'])
    expect(under('FPÖ')).toEqual(['me-4'])
  })
  it('narrows with a Ministerium beside a set, as any two filters (18.12.2026)', () => {
    expect(keysOf(ia, 'all', 'NEOS,ÖVP,SPÖ', true, 'BMF')).toEqual(['me-2'])
    expect(keysOf(ia, 'all', 'FPÖ', true, 'BMF')).toEqual([])
  })
  it('stands by another ticked route of its own whatever the set', () => {
    const v: ArtView = { ...ALL_ARTS, weg: ['regierungsvorlage', 'initiativantrag'] }
    expect(keysOf(v, 'all', 'FPÖ').filter((k) => k.startsWith('me-'))).toEqual(['me-1', 'me-4', 'me-6'])
  })
})
