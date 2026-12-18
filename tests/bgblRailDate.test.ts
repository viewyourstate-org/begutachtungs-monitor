/**
 * The Bund law's Bundesgesetzblatt row names the Kundmachung's issue day
 * beside its number (18.12.2026), as a Verordnung's and a Land law's row
 * do: the draft's own Kundmachung, a successor's and a motion's alike. A
 * day not read leaves the number alone (`bgblFactsDe` in `app/utils/spine.ts`).
 */
import { describe, expect, it } from 'vitest'
import type { EnactmentInfo, MotionPath } from '../shared/types'
import { laterStations } from '../app/utils/spine'

const TODAY = '2026-07-20'

function enactment(overrides: Partial<EnactmentInfo> = {}): EnactmentInfo {
  return {
    rvCitation: '526 d.B.', rvUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/526', rvTextUrl: null, rvDate: '2026-05-20', furtherRv: [],
    bgblNumber: 'BGBl. I Nr. 50/2026', bgblRisUrl: null, amendedIn: [], committeeReport: null, plenaryAmendments: null,
    houseStatus: '5', houseStatusText: 'Beschlossen im Nationalrat', vote: null, filingOpen: false, rvGpEnded: false,
    decidedAt: '2026-07-07', notPromulgated: null, successor: null,
    ...overrides,
  }
}

const bgblRow = (e: EnactmentInfo | null, motionPath: MotionPath | null = null) =>
  laterStations({ enactment: e, textEvolution: [], gpEnded: true, active: false, motionPath }, TODAY)[1]

describe('the Bundesgesetzblatt row of a Bund law', () => {
  it('names the issue day after the number', () => {
    expect(bgblRow(enactment({ bgblDate: '2026-07-14' })).facts).toEqual(['BGBl. I Nr. 50/2026', '14.07.2026'])
  })

  it('keeps the number alone where the day was not read', () => {
    expect(bgblRow(enactment({ bgblDate: null })).facts).toEqual(['BGBl. I Nr. 50/2026'])
    expect(bgblRow(enactment()).facts).toEqual(['BGBl. I Nr. 50/2026'])
  })

  it('names the day of a successor’s Kundmachung', () => {
    const e = enactment({
      bgblNumber: null,
      notPromulgated: { reason: 'nachfolger', successorAntrag: { gp: 'XXVIII', inr: 416, citation: '416/A' } } as never,
      successor: { citation: '416/A', url: 'https://www.parlament.gv.at/gegenstand/XXVIII/A/416', bgblNumber: 'BGBl. I Nr. 65/2025', bgblRisUrl: null, bgblDate: '2025-08-01' },
    })
    expect(bgblRow(e).facts).toEqual(['BGBl. I Nr. 65/2025', '01.08.2025', 'über Initiativantrag 416/A'])
  })

  it('names the day of a motion’s Kundmachung', () => {
    const path = {
      motion: { citation: '1065/A', inr: 1065, title: 'X', einlangen: '2021-01-01', bgblNumber: 'BGBl. I Nr. 19/2021', bgblDate: '2021-02-03' },
      draftShare: 0.9, motionShare: 0.9, duringFrist: false,
    } as MotionPath
    expect(bgblRow(null, path).facts).toEqual(['BGBl. I Nr. 19/2021', '03.02.2021'])
  })
})
