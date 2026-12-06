/**
 * The sections after a Land's Begutachtung and the rail's links into them
 * (`app/utils/landStationView.ts`), on the draft's page and the law's page
 * alike: a row of the rail links into a section of its own name, and a
 * station the rail marks reached has its section — never a row that links
 * into another station's section, never a reached row the page is silent on.
 */
import { describe, expect, it } from 'vitest'
import type { LandConsultation, LandLaw, LandProcedureStep, LandStage } from '../shared/types'
import { landStationAnchors, landStationView } from '../app/utils/landStationView'
import { landLawStations, landStations } from '../app/utils/spine'

const rv: LandProcedureStep = { date: '2026-04-22', label: 'Regierungsvorlage, GZ 135/2026, eingebracht', url: 'https://example.org/rv.pdf', station: 'rv' }
const committee: LandProcedureStep = { date: '2026-05-06', label: 'Sitzung des Ausschusses', url: null }
const plenary: LandProcedureStep = { date: '2026-05-20', label: 'Annahme im Landtag', url: null, station: 'parlament' }
const lgblStep: LandProcedureStep = { date: '2026-05-22', label: 'Kundmachung im Landesgesetzblatt LGBl. Nr. 39/2026', url: 'https://example.org/lgbl', station: 'bgbl' }
const kundgemacht: LandStage = { station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 39/2026', date: '2026-05-22', url: 'https://example.org/lgbl' }

function draft(stage: LandConsultation['stage']): Pick<LandConsultation, 'land' | 'active' | 'startedAt' | 'deadline' | 'stage' | 'lgblSearch' | 'lgblRefuted' | 'fristUnknown'> {
  return { land: 't', active: false, startedAt: '2026-01-10', deadline: '2026-02-20', stage }
}

const DRAFT_CASES: { name: string; procedure: LandProcedureStep[] | null; stage: LandConsultation['stage'] }[] = [
  { name: 'the whole record (Tirol)', procedure: [rv, committee, plenary, lgblStep], stage: kundgemacht },
  { name: 'a Vorlage alone', procedure: [rv], stage: { station: 'rv', label: 'Regierungsvorlage', detail: null, date: '2026-04-22' } },
  { name: 'a Beschluss joined without its Vorlage (Kärnten)', procedure: [{ ...plenary, label: 'Gesetzesbeschluss' }], stage: { station: 'parlament', label: 'Im Landtag beschlossen', detail: null, date: '2026-05-20', joined: true } },
  { name: 'a record without a Vorlage step (Tirol, not filed as one)', procedure: [committee, plenary, lgblStep], stage: kundgemacht },
  { name: 'a Kundmachung the title search found', procedure: null, stage: { ...kundgemacht, via: 'suche' } },
  { name: 'a search find RIS links to the Vorlage (Salzburg)', procedure: [rv, plenary, lgblStep], stage: { ...kundgemacht, via: 'suche', certainBy: 'vorlage' } },
  { name: 'nothing after the Begutachtung', procedure: null, stage: null },
  { name: 'a stage that could not be told', procedure: null, stage: 'unknown' },
]

describe('a Land draft page', () => {
  it.each(DRAFT_CASES)('links a reached station into its own section: $name', ({ procedure, stage }) => {
    const view = landStationView({ procedure, stage })
    const anchors = landStationAnchors(view)
    for (const s of landStations(draft(stage), null, procedure)) {
      const reached = s.state === 'done' || s.state === 'current'
      if (s.id === 'rv') expect(!!anchors.rv, 'Regierungsvorlage').toBe(reached && s.state === 'done')
      if (s.id === 'bgbl' && s.state === 'done') expect(anchors.bgbl).toBe('#landesgesetzblatt')
    }
    expect(anchors.rv ?? '#regierungsvorlage').toBe('#regierungsvorlage')
    expect(anchors.parlament ?? '#landtag').toBe('#landtag')
  })

  it('gives a Vorlage the rail marks reached but the record does not list a section that says so', () => {
    const view = landStationView({ procedure: [committee, plenary, lgblStep], stage: kundgemacht })
    expect(view.rv).toEqual({ step: null })
  })

  it('folds the whole record under „Im Landtag", the Vorlage and the Kundmachung with it', () => {
    const view = landStationView({ procedure: [rv, committee, plenary, lgblStep], stage: kundgemacht })
    expect(view.record).toHaveLength(4)
    expect(view.landtag).toBe(true)
  })

  it('has no Landtag section where the record holds only the Vorlage and the Kundmachung', () => {
    expect(landStationView({ procedure: [rv, lgblStep], stage: kundgemacht }).landtag).toBe(false)
  })
})

const law = (route: LandLaw['route']): Pick<LandLaw, 'land' | 'route' | 'decidedAt' | 'nr' | 'date' | 'begutachtung' | 'registerCovers'> => ({
  land: 'sbg', route, decidedAt: '2017-10-04', nr: 'LGBl. Nr. 96/2017', date: '2017-10-25', begutachtung: { kind: 'consulted', by: 'heading' }, registerCovers: false,
})
const lawStage: LandStage = { station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 96/2017', date: '2017-10-25', url: 'https://example.org/lgbl' }

describe('a Land law page', () => {
  it('gives the Vorlage its own section, as the draft page does (Salzburg, LGBl. Nr. 96/2017)', () => {
    const procedure: LandProcedureStep[] = [
      { date: null, label: 'Regierungsvorlage, Nr 36 der Beilagen (6. Session der 15. GP)', url: 'https://example.org/036.pdf', station: 'rv' },
      { date: '2017-10-04', label: 'Ausschussbericht, Nr 59 der Beilagen (6. Session der 15. GP)', url: 'https://example.org/059.pdf' },
      { date: '2017-10-04', label: 'Beschluss des Salzburger Landtages, mehrstimmig', url: null, station: 'parlament' },
      { date: '2017-10-25', label: 'Kundmachung, LGBl. Nr. 96/2017', url: 'https://example.org/lgbl', station: 'bgbl' },
    ]
    const view = landStationView({ procedure, stage: lawStage, law: true, recordFrom: 'landtag' })
    expect(landStationAnchors(view)).toEqual({ rv: '#regierungsvorlage', parlament: '#landtag', bgbl: '#landesgesetzblatt' })
    expect(view.record).toHaveLength(4)
    const rail = landLawStations(law({ kind: 'vorlage', number: '36', url: 'https://example.org/036.pdf' }), procedure)
    expect(rail.map((s) => s.id)).toContain('rv')
  })

  it('keeps an Initiativantrag under „Im Landtag": no section of its own, so its row does not link', () => {
    const procedure: LandProcedureStep[] = [
      { date: null, label: 'Initiativantrag, Nr. 547', url: null, kind: 'antrag' },
      { date: '2017-10-25', label: 'Kundmachung, LGBl. Nr. 96/2017', url: 'https://example.org/lgbl', station: 'bgbl' },
    ]
    const view = landStationView({ procedure, stage: lawStage, law: true, recordFrom: 'ris' })
    expect(landStationAnchors(view)).toEqual({ parlament: '#landtag', bgbl: '#landesgesetzblatt' })
  })

  it('has „Im Landtag" where RIS names no step of the Landtag, and folds no record built from RIS', () => {
    const procedure: LandProcedureStep[] = [{ date: '2017-10-25', label: 'Kundmachung, LGBl. Nr. 96/2017', url: 'https://example.org/lgbl', station: 'bgbl' }]
    const view = landStationView({ procedure, stage: lawStage, law: true, recordFrom: 'ris' })
    expect(view.landtag).toBe(true)
    expect(view.record).toEqual([])
    expect(view.rv).toBeNull()
  })
})
