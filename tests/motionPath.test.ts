/**
 * The Initiativantrag route (30.09.2026): what
 * the table claims, and what each surface makes of it.
 *
 * The table is generated (`scripts/corpus/meAntragTable.ts`), so these tests
 * check the claims that must survive a re-run — not the numbers of one run:
 * every entry is a promulgated Antrag, the shares are shares, and the
 * threshold that moves a station sits in a gap of the data rather than
 * through it.
 */
import { describe, expect, it } from 'vitest'
import type { MotionPath, MotionRecord, DraftDetail, DraftSummary, EnactmentInfo } from '../shared/types'
import { ANTRAG_PATHS } from '../shared/utils/antragPathTable'
import { CARRIES_DRAFT_SHARE, MOTION_IS_DRAFT_SHARE, draftRedirectOf, motionItemPagePath, soleCarriedDraft, antragPathFor, motionComparedOnDraftRoot, motionPagePath, carriesDraft, draftTookAntragRoute, wholeCarryingPath } from '../shared/utils/motionPath'
import { procedureStatusDe, stationFacts, stationLines, stations } from '../app/utils/spine'
import { viewOfDraft } from '../app/utils/entryView'
import { draftSummary } from './helpers/builders'

const all = Object.entries(ANTRAG_PATHS).flatMap(([gp, rows]) =>
  Object.entries(rows).map(([inr, path]) => ({ gp, inr: Number(inr), path })),
)

describe('the table', () => {
  it('names only promulgated Anträge, with shares that are shares', () => {
    expect(all.length).toBeGreaterThan(0)
    for (const { path } of all) {
      expect(path.motion.citation).toBe(`${path.motion.inr}/A`)
      expect(path.motion.bgblNumber).toMatch(/^Bundesgesetzblatt I Nr\. \d+\/\d{4}$/)
      expect(path.motion.einlangen).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      for (const share of [path.draftShare, path.motionShare]) {
        expect(share).toBeGreaterThanOrEqual(0)
        expect(share).toBeLessThanOrEqual(1)
      }
      // The join's „belegt" step: the shorter text sits to at least 0,6 in
      // the longer, so ONE of the two shares carries it.
      expect(Math.max(path.draftShare, path.motionShare)).toBeGreaterThanOrEqual(0.55)
    }
  })

  /* The threshold is read off a gap, and the gap must still be there: a
   * draft right at the boundary would move its station on a rounding. */
  it('keeps the carries-the-draft threshold inside a gap of the data', () => {
    const near = all.filter(({ path }) => Math.abs(path.draftShare - CARRIES_DRAFT_SHARE) < 0.05)
    expect(near).toEqual([])
  })

  it('looks a draft up by period and number, and nothing else', () => {
    expect(antragPathFor('XXVII', 69)?.motion.citation).toBe('1065/A')
    expect(antragPathFor('XXVIII', 69)).toBeNull()
    expect(antragPathFor('XVI', 1)).toBeNull()
    expect(motionPagePath('XXVII', antragPathFor('XXVII', 69)!)).toBe('/entwuerfe/XXVII/antrag/1065')
  })

  /* A committee's motion has its page under its Ausschussbericht, as
   * Parliament files it. */
  it('links a committee\'s motion to its own page', () => {
    const committee: MotionPath = { ...antragPathFor('XXVII', 69)!, route: 'ausschussantrag', motion: { ...antragPathFor('XXVII', 69)!.motion, citation: '684 d.B.', inr: 684 } }
    expect(motionPagePath('XXVIII', committee)).toBe('/entwuerfe/XXVIII/ausschussantrag/684')
  })

  /* XXVIII/6/ME: the Antrag's 570 words sit in the draft, but they are 3 %
   * of it — a part of the draft took that route, not the draft. */
  it('does not let a partial match carry the draft', () => {
    expect(carriesDraft(antragPathFor('XXVIII', 6))).toBe(false)
    expect(carriesDraft(antragPathFor('XXVII', 69))).toBe(true)
    expect(carriesDraft(null)).toBe(false)
  })

  /* One condition for the draft's page and its comparison (22.12.2026). */
  it('follows a motion only for a closed draft without a Vorlage that it carries whole', () => {
    const path = antragPathFor('XXVII', 69)!
    expect(wholeCarryingPath({ active: false, rvLinked: false, path })).toBe(path)
    expect(wholeCarryingPath({ active: true, rvLinked: false, path })).toBeNull()
    expect(wholeCarryingPath({ active: false, rvLinked: true, path })).toBeNull()
    expect(wholeCarryingPath({ active: false, rvLinked: false, path: antragPathFor('XXVIII', 6) })).toBeNull()
  })

  /* One rule for the page, the rail and the endpoint: only an Initiativantrag stands on the draft's root. */
  it('compares only an Initiativantrag on the draft\'s root', () => {
    expect(motionComparedOnDraftRoot('initiativantrag')).toBe(true)
    expect(motionComparedOnDraftRoot('ausschussantrag')).toBe(false)
    expect(motionComparedOnDraftRoot(null)).toBe(false)
  })
})

const PATH: MotionPath = {
  motion: { citation: '1065/A', inr: 1065, title: 'Schulorganisationsgesetz, Änderung', einlangen: '2020-11-20', bgblNumber: 'Bundesgesetzblatt I Nr. 19/2021' },
  draftShare: 0.81,
  motionShare: 0.8,
  duringFrist: false,
}

function detail(overrides: Partial<DraftDetail> = {}): DraftDetail {
  return {
    gp: 'XXVII',
    inr: 69,
    arrivedAt: '2020-10-01',
    deadline: '2020-11-03',
    active: false,
    gpEnded: true,
    handoff: null,
    textEvolution: [],
    statements: { total: 12, organisations: 10, privatePersons: 2, nonPublic: 0, organisationList: [] },
    enactment: null,
    motionPath: PATH,
    ...overrides,
  } as unknown as DraftDetail
}

describe('the spine on the Antrag route', () => {
  it('names the route in the headline', () => {
    expect(procedureStatusDe(detail())).toBe('Gesetz geworden – als Initiativantrag')
    expect(procedureStatusDe(detail({ motionPath: { ...PATH, draftShare: 0.1 } }))).toBe(
      'Ohne Regierungsvorlage – Gesetzgebungsperiode beendet',
    )
  })

  it('skips the Vorlage and reaches the house and the Bundesgesetzblatt', () => {
    const rows = Object.fromEntries(stations(detail()).map((s) => [s.id, s]))
    expect(rows.rv).toMatchObject({ state: 'never', facts: ['keine – als Initiativantrag eingebracht'] })
    expect(rows.parlament).toMatchObject({ state: 'done' })
    expect(stationFacts(rows.parlament!)).toEqual(['Initiativantrag 1065/A', '20.11.2020'])
    expect(rows.bgbl).toMatchObject({ state: 'done', facts: ['BGBl. I Nr. 19/2021'] })
  })

  /* A partial match moves nothing: the bar says what it says without one. */
  it('leaves the stations alone on a partial match', () => {
    const rows = Object.fromEntries(stations(detail({ motionPath: { ...PATH, draftShare: 0.1 } })).map((s) => [s.id, s]))
    expect(rows.rv).toMatchObject({ state: 'never', facts: ['keine – GP beendet'] })
    expect(rows.bgbl).toMatchObject({ state: 'never', facts: [] })
  })
})

/* The motion's record on the draft's page (22.12.2026, `MotionRecord`): the
 * rows read it as the motion's own page does, so they say what „Im
 * Parlament" and „Im Bundesgesetzblatt" below them say. */
describe('the spine with the motion\'s record', () => {
  const record = (over: Partial<EnactmentInfo> = {}): MotionRecord => ({
    kind: 'initiativantrag',
    textEvolution: [],
    enactment: {
      rvCitation: '1065/A',
      rvUrl: 'https://www.parlament.gv.at/gegenstand/XXVII/A/1065',
      rvTextUrl: null,
      rvDate: '2020-11-20',
      furtherRv: [],
      bgblNumber: 'Bundesgesetzblatt I Nr. 19/2021',
      bgblRisUrl: null,
      bgblDate: '2021-01-08',
      amendedIn: [],
      committeeReport: null,
      plenaryAmendments: null,
      houseStatus: '5',
      houseStatusText: null,
      decidedAt: '2020-12-10',
      vote: null,
      filingOpen: false,
      rvGpEnded: true,
      notPromulgated: null,
      successor: null,
      ...over,
    },
  })
  const rows = (over: Partial<DraftDetail>) => Object.fromEntries(stations(detail(over)).map((s) => [s.id, s]))

  it('opens „Parlament" with the motion\'s arrival, then the house\'s steps from its record', () => {
    const r = rows({ motionRecord: record() })
    expect(r.rv).toMatchObject({ state: 'never', facts: ['keine – als Initiativantrag eingebracht'] })
    expect(r.parlament).toMatchObject({ state: 'done' })
    expect(stationLines(r.parlament!)[0]).toEqual(['Initiativantrag 1065/A', '20.11.2020'])
    expect(stationLines(r.parlament!).slice(1).flat().join(' ')).toMatch(/^im Nationalrat unverändert beschlossen am 10\.12\.2020/)
    expect(r.bgbl).toMatchObject({ state: 'done', facts: ['BGBl. I Nr. 19/2021', '08.01.2021'] })
  })

  it('links the comparison where Parliament changed the motion\'s text', () => {
    const changed = record({ amendedIn: ['ausschuss'] })
    changed.textEvolution = [{ title: 'Geändert im Ausschuss', formats: [{ type: 'html', url: 'https://www.parlament.gv.at/a.html' }] }]
    expect(rows({ motionRecord: changed }).parlament?.comparison).toMatchObject({ id: 'parlament' })
    expect(rows({ motionRecord: record() }).parlament?.comparison).toBeNull()
  })

  /* The step into the Antrag stands in „Die Regierungsvorlage" (22.12.2026). */
  it('links the comparison of draft and Initiativantrag from the Regierungsvorlage\'s row, not a committee\'s motion\'s', () => {
    expect(rows({ motionRecord: record() }).rv?.comparison).toEqual({ id: 'begutachtung', question: 'Was sich vom Entwurf bis zum Initiativantrag geändert hat' })
    expect(rows({ motionRecord: { ...record(), kind: 'ausschussantrag' } }).rv?.comparison).toBeNull()
    expect(rows({ motionRecord: null }).rv?.comparison).toBeNull()
  })

  it('keeps the route\'s two facts without the record, and moves nothing on a partial match', () => {
    expect(stationLines(rows({ motionRecord: null }).parlament!)).toEqual([['Initiativantrag 1065/A', '20.11.2020']])
    const partial = rows({ motionPath: { ...PATH, draftShare: 0.1 }, motionRecord: record() })
    expect(partial.parlament).toMatchObject({ state: 'never' })
    expect(partial.bgbl).toMatchObject({ state: 'never', facts: [] })
  })
})

describe('the list row on the Antrag route', () => {
  const row = (over: Partial<DraftSummary> = {}) => viewOfDraft(draftSummary({ deadline: '2020-11-03', active: false, ...over }))

  it('reads Kundgemacht, and names the route beside the citation', () => {
    const v = row({
      chain: { station: 'bgbl', rvCitation: null, rvDate: null, bgblNumber: PATH.motion.bgblNumber, filingOpen: false, motionCitation: '1065/A' },
    })
    expect(v.state).toMatchObject({ label: 'Kundgemacht', detail: 'BGBl. I Nr. 19/2021' })
    expect(v.note).toBe('als Initiativantrag 1065/A')
  })

  it('carries no note on the Vorlage route', () => {
    const v = row({
      chain: { station: 'bgbl', rvCitation: '594 d.B.', rvDate: null, bgblNumber: PATH.motion.bgblNumber, filingOpen: false },
    })
    expect(v.note).toBeNull()
  })
})

describe('draftTookAntragRoute (the page\'s side of the list option, 14.11.2026)', () => {
  const enacted = (bgblNumber: string | null, successorBgbl: string | null | undefined) => ({
    bgblNumber,
    successor: successorBgbl === undefined ? null : { bgblNumber: successorBgbl },
  })

  it('takes the inferred route: no Vorlage, the Antrag carries the draft', () => {
    expect(draftTookAntragRoute({ active: false, motionPath: PATH, enactment: null })).toBe(true)
    expect(draftTookAntragRoute({ active: true, motionPath: PATH, enactment: null })).toBe(false)
    expect(draftTookAntragRoute({ active: false, motionPath: { ...PATH, draftShare: 0.3 }, enactment: null })).toBe(false)
  })

  it('takes the stated route: a Beschluss not promulgated, its successor Antrag promulgated (80 d.B. → 416/A)', () => {
    expect(draftTookAntragRoute({ active: false, motionPath: null, enactment: enacted(null, 'BGBl. I Nr. 65/2025') })).toBe(true)
    expect(draftTookAntragRoute({ active: false, motionPath: null, enactment: enacted(null, null) })).toBe(false)
    expect(draftTookAntragRoute({ active: false, motionPath: null, enactment: enacted('BGBl. I Nr. 1/2025', undefined) })).toBe(false)
  })
})

/* One law's path, one page (22.12.2026, docs/decisions/routes.md): an
 * Initiativantrag that is one draft leads to the draft's page. The list is
 * pinned, so a re-measured table that adds or drops one shows in review —
 * each is a 301 that browsers keep a day (`MOTION_REDIRECT_MAX_AGE_S`). */
describe('soleCarriedDraft — the Anträge whose page leads to their draft\'s', () => {
  const sole = (gp: string) => {
    const rows = ANTRAG_PATHS[gp] ?? {}
    const motions = [...new Set(Object.values(rows).map((p) => p.motion.inr))].sort((a, b) => a - b)
    return motions.flatMap((m) => {
      const d = soleCarriedDraft(rows, gp, 'initiativantrag', m)
      return d ? [`${m}/A→${d.inr}/ME`] : []
    })
  }
  it('are these 36 of the measured table', () => {
    expect(sole('XXVI')).toEqual(['387/A→68/ME', '871/A→138/ME', '887/A→136/ME', '907/A→140/ME', '910/A→130/ME', '984/A→147/ME', '985/A→135/ME'])
    expect(sole('XXVII')).toEqual([
      '1065/A→69/ME', '1289/A→87/ME', '2173/A→164/ME', '2224/A→173/ME', '2653/A→208/ME', '2654/A→206/ME', '2655/A→204/ME', '2656/A→205/ME',
      '2893/A→214/ME', '3087/A→210/ME', '3292/A→233/ME', '3293/A→228/ME', '3865/A→298/ME', '3868/A→301/ME', '3975/A→311/ME', '4095/A→343/ME',
      '4113/A→334/ME', '4114/A→324/ME', '4117/A→315/ME', '4118/A→320/ME', '4119/A→321/ME', '4124/A→319/ME', '4132/A→342/ME',
    ])
    expect(sole('XXVIII')).toEqual(['460/A→42/ME', '763/A→91/ME', '764/A→90/ME', '917/A→106/ME', '952/A→105/ME', '1162/A→123/ME'])
  })
  it('keeps a bundle, a motion mostly of other laws and a partial match on their own page', () => {
    expect(soleCarriedDraft(ANTRAG_PATHS.XXVI!, 'XXVI', 'initiativantrag', 970)).toBeNull()
    expect(soleCarriedDraft(ANTRAG_PATHS.XXVII!, 'XXVII', 'initiativantrag', 2586)).toBeNull()
    // 983/A carries all of 132/ME, but is to 61 % other laws.
    expect(ANTRAG_PATHS.XXVI![132]!.motionShare).toBeLessThan(MOTION_IS_DRAFT_SHARE)
    expect(soleCarriedDraft(ANTRAG_PATHS.XXVI!, 'XXVI', 'initiativantrag', 983)).toBeNull()
    // 72/A XXVIII holds only a part of 6/ME.
    expect(soleCarriedDraft(ANTRAG_PATHS.XXVIII!, 'XXVIII', 'initiativantrag', 72)).toBeNull()
  })
  it('never a committee\'s motion, which the draft\'s root does not compare', () => {
    const path = { motion: { citation: '684 d.B.', inr: 684, title: 'x', einlangen: '2026-11-05', bgblNumber: 'Bundesgesetzblatt I Nr. 108/2026' }, draftShare: 0.9, motionShare: 0.9, duringFrist: false, route: 'ausschussantrag' as const }
    expect(soleCarriedDraft({ 129: path }, 'XXVIII', 'ausschussantrag', 684)).toBeNull()
  })
  it('redirects for good on Parliament\'s record, for a day on a measured pair, for now on a live one', () => {
    expect(draftRedirectOf(null)).toEqual({ code: 301, cacheControl: null })
    expect(draftRedirectOf('measured')).toEqual({ code: 301, cacheControl: 'max-age=86400' })
    expect(draftRedirectOf('live')).toEqual({ code: 302, cacheControl: null })
  })
  it('links a motion found some other way to the page it lives on', () => {
    expect(motionItemPagePath('XXVII', 4095)).toBe('/entwuerfe/XXVII/343')
    expect(motionItemPagePath('XXVI', 970)).toBe('/entwuerfe/XXVI/antrag/970')
    expect(motionItemPagePath('XXVIII', 372)).toBe('/entwuerfe/XXVIII/antrag/372')
  })
})
