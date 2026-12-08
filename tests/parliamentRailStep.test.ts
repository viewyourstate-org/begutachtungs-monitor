/**
 * The rail's Parlament row names the step (maintainer, 08.12.2026):
 * „Parlament" stays one station, and its first fact says where the item is
 * or last was, with its day, in the words of the sub-sections of „Im
 * Parlament"; the row's link leads to that sub-section, or to the section
 * where it does not render. The days are read from the Vorlage's Verlauf
 * the server already has (`findCommitteeDates` beside `findCommitteeReport`).
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { EnactmentInfo } from '../shared/types'
import { findBundesratArrival, findBundesratDecisions, findCommitteeDates, findCommitteeReport, findHouseDecisionDate, type RawPhase } from '../server/utils/parliament/detailJson'
import { readDebates, type RawDebatePhase } from '../server/utils/parliament/debates'
import { laterStations, parliamentRailStep, parliamentStepDe } from '../app/utils/spine'
import { parliamentStepAnchor } from '../app/utils/parliamentParts'

// Inside the Kundmachung's window of the decisions below.
const TODAY = '2026-07-20'

function phaseOf(name: string): RawPhase[] {
  return (JSON.parse(readFileSync(new URL(`./fixtures/debatte/${name}.json`, import.meta.url), 'utf8')) as { content: { phase: RawPhase[] } }).content.phase
}

function enactment(overrides: Partial<EnactmentInfo> = {}): EnactmentInfo {
  return {
    rvCitation: '526 d.B.', rvUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/526', rvTextUrl: null, rvDate: '2026-05-20', furtherRv: [],
    bgblNumber: null, bgblRisUrl: null, amendedIn: [], committeeReport: null, plenaryAmendments: null,
    houseStatus: '2', houseStatusText: null, vote: null, filingOpen: true, rvGpEnded: false,
    notPromulgated: null, successor: null,
    ...overrides,
  }
}

const REPORT = { label: '568 d.B.', url: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/568' }
/* 526 d.B. XXVIII, step by step, its days as its Verlauf records them. */
const ASSIGNED = enactment({ committeeAssignedAt: '2026-06-11' })
const REPORTED = enactment({ committeeAssignedAt: '2026-06-11', committeeReport: REPORT, committeeReportedAt: '2026-06-30' })
const DECIDED = enactment({
  ...REPORTED, houseStatusText: 'Beschlossen im Nationalrat', decidedAt: '2026-07-07', filingOpen: false, houseStatus: '5',
  vote: { infavor: ['ÖVP', 'SPÖ', 'NEOS'], against: ['FPÖ', 'GRÜNE'], passed: true },
})
const AT_BUNDESRAT = enactment({ ...DECIDED, houseStatus: '4', filingOpen: true, bundesratArrivedAt: '2026-07-09' })
const NO_OBJECTION = enactment({
  ...AT_BUNDESRAT, houseStatus: '5', filingOpen: false, bundesratDecidedAt: '2026-07-15',
  bundesratDecisions: [{ kind: 'kein-einspruch', date: '2026-07-15', vote: { einstimmig: true } }],
})

const parlament = (e: EnactmentInfo, textEvolution: { title: string; url: string }[] = []) =>
  laterStations({ enactment: e, textEvolution: textEvolution as never, gpEnded: false, active: false, motionPath: null }, TODAY)[0]

describe('the days of the committee step, from the Verlauf', () => {
  it('reads the first Zuweisung and the report’s day (526 d.B. XXVIII)', () => {
    const phase = phaseOf('XXVIII-I-526')
    expect(findCommitteeReport(phase)?.label).toBe('568 d.B.')
    expect(findCommitteeDates(phase)).toEqual({ assignedAt: '2026-06-11', reportedAt: '2026-06-30' })
  })

  it('reads a Zuweisung without a report, and no day where there is no stage', () => {
    expect(findCommitteeDates(phaseOf('XXVIII-A-149'))).toEqual({ assignedAt: '2025-05-22', reportedAt: null })
    expect(findCommitteeDates(null)).toEqual({ assignedAt: null, reportedAt: null })
    expect(findCommitteeDates([{ name: 'Ausschussberatungen NR', stages: [{ text: 'Verfassungsausschuss : Selbständiger Antrag', date: '22.10.2026' }] }] as RawPhase[]))
      .toEqual({ assignedAt: null, reportedAt: null })
  })

  it('a whole Verlauf read end to end names the Bundesrat’s decision (526 d.B. XXVIII)', () => {
    const phase = phaseOf('XXVIII-I-526')
    const e = enactment({
      houseStatus: '5', filingOpen: false, committeeReport: findCommitteeReport(phase),
      committeeAssignedAt: findCommitteeDates(phase).assignedAt, committeeReportedAt: findCommitteeDates(phase).reportedAt,
      decidedAt: findHouseDecisionDate(phase), bundesratArrivedAt: findBundesratArrival(phase), bundesratDecisions: findBundesratDecisions(phase),
    })
    expect(parliamentStepDe(e)).toEqual({ step: 'bundesrat', text: 'im Bundesrat: kein Einspruch am 15.07.2026' })
  })
})

describe('the step the Parlament row names', () => {
  it('assigned, no report yet: „im Ausschuss seit …"', () => {
    expect(parlament(ASSIGNED).facts).toEqual(['im Ausschuss seit 11.06.2026'])
  })

  it('reported: „im Ausschuss: Bericht am …", and what the committee changed beside it', () => {
    expect(parlament(REPORTED).facts).toEqual(['im Ausschuss: Bericht am 30.06.2026'])
    expect(parlament({ ...REPORTED, amendedIn: ['ausschuss'] }).facts).toEqual(['im Ausschuss: Bericht am 30.06.2026', 'im Ausschuss geändert'])
  })

  it('decided in the Nationalrat: „im Nationalrat beschlossen am …", the vote after it', () => {
    expect(parlament(DECIDED).facts).toEqual(['im Nationalrat beschlossen am 07.07.2026', 'ÖVP, SPÖ und NEOS dafür, FPÖ und GRÜNE dagegen'])
  })

  it('at the Bundesrat while its window is open: „im Bundesrat seit …", the vote named as the Nationalrat’s', () => {
    expect(parlament(AT_BUNDESRAT).facts).toEqual(['im Bundesrat seit 09.07.2026', 'im Nationalrat ÖVP, SPÖ und NEOS dafür, FPÖ und GRÜNE dagegen'])
  })

  it('the Bundesrat raised no Einspruch: „im Bundesrat: kein Einspruch am …"', () => {
    expect(parlament(NO_OBJECTION).facts).toEqual(['im Bundesrat: kein Einspruch am 15.07.2026', 'im Nationalrat ÖVP, SPÖ und NEOS dafür, FPÖ und GRÜNE dagegen'])
    // Promulgated and changed in both steps: the step, then what the text went through.
    const law = { ...NO_OBJECTION, bgblNumber: 'BGBl. I Nr. 80/2026', amendedIn: ['ausschuss', 'plenum'] as const, vote: null }
    expect(parlament({ ...law, amendedIn: [...law.amendedIn] }).facts).toEqual(['im Bundesrat: kein Einspruch am 15.07.2026', 'im Ausschuss und im Nationalrat geändert'])
    // Unchanged: the step says the Beschluss, the change fact what it did to the text.
    expect(parlament({ ...NO_OBJECTION, bgblNumber: 'BGBl. I Nr. 80/2026', vote: null }).facts).toEqual(['im Bundesrat: kein Einspruch am 15.07.2026', 'Text unverändert'])
  })

  it('a Zustimmung only, or the Bundesrat’s day alone: its form, or „Beschluss"', () => {
    const zustimmung = { ...NO_OBJECTION, vote: null, bundesratDecisions: [{ kind: 'zustimmung-laender' as const, date: '2024-02-15', vote: null }] }
    expect(parliamentStepDe(zustimmung)?.text).toBe('im Bundesrat: Zustimmung am 15.02.2024')
    expect(parliamentStepDe({ ...NO_OBJECTION, bundesratDecisions: null })?.text).toBe('im Bundesrat: Beschluss am 15.07.2026')
  })

  it('the Bundesrat objected: „im Bundesrat: Einspruch am …" and what followed, with its day', () => {
    const objected = { ...DECIDED, vote: null, bundesratObjection: { date: '2019-12-19', ebr: null, outcome: 'beharrung' as const, decidedAt: '2020-02-27' } }
    expect(parlament(objected).facts.slice(0, 2)).toEqual(['im Bundesrat: Einspruch am 19.12.2019', 'Beharrungsbeschluss am 27.02.2020'])
    const pending = { ...objected, bundesratObjection: { ...objected.bundesratObjection, outcome: 'pending' as const, decidedAt: null } }
    expect(parlament(pending).facts).toEqual(['im Bundesrat: Einspruch am 19.12.2019', 'noch nicht entschieden'])
  })

  it('names a step without its day where the day was not read, never a guessed one', () => {
    expect(parlament({ ...REPORTED, committeeReportedAt: null }).facts).toEqual(['im Ausschuss: Bericht'])
    expect(parlament({ ...DECIDED, decidedAt: null, vote: null }).facts).toEqual(['im Nationalrat beschlossen'])
    expect(parliamentStepDe({ ...NO_OBJECTION, bundesratDecidedAt: null, bundesratDecisions: [{ kind: 'kein-einspruch', date: null, vote: null }] })?.text)
      .toBe('im Bundesrat: kein Einspruch')
    // No committee day and nothing else: the row keeps „in Behandlung".
    expect(parlament(enactment()).facts).toEqual(['in Behandlung'])
  })

  it('an erste Lesung after any Zuweisung is the step; on the same day the Zuweisung follows it', () => {
    const debate = (date: string) => ({ step: 'erste-lesung-nr' as const, date, sitting: 27, speeches: [], protocol: [], agenda: null })
    expect(parliamentStepDe(enactment({ debates: [debate('2025-05-22')] }))?.text).toBe('erste Lesung am 22.05.2025')
    // 149/A XXVIII: first reading and Zuweisung on 22.05.2025, the Zuweisung after it.
    const phase = phaseOf('XXVIII-A-149')
    const a149 = enactment({ debates: readDebates(phase as RawDebatePhase[]), committeeAssignedAt: findCommitteeDates(phase).assignedAt })
    expect(parliamentStepDe(a149)?.text).toBe('im Ausschuss seit 22.05.2025')
  })

  it('a treaty is „genehmigt", at the Nationalrat and after the Bundesrat', () => {
    const treaty = { ...DECIDED, vote: null, treaty: 'staatsvertrag' as const }
    expect(parlament(treaty).facts).toEqual(['im Nationalrat genehmigt am 07.07.2026'])
    expect(parlament({ ...NO_OBJECTION, vote: null, treaty: 'staatsvertrag' }).facts).toEqual(['im Bundesrat: kein Einspruch am 15.07.2026', 'im Nationalrat genehmigt'])
  })

  it('keeps the outcome’s own word where the procedure ended otherwise, and names no step', () => {
    const ended = (o: Partial<EnactmentInfo>) => ({ ...REPORTED, filingOpen: false, ...o })
    expect(parlament(ended({ houseStatusText: 'in dritter Lesung abgelehnt' })).facts).toEqual(['abgelehnt'])
    expect(parlament(ended({ houseStatusText: 'Zurückgezogen' })).facts).toEqual(['zurückgezogen'])
    expect(parlament(ended({ houseStatus: '3' })).facts).toEqual(['an den Ausschuss zurückverwiesen'])
    expect(parlament(ended({ houseStatusText: 'Miterledigt mit Bericht 565 d.B.' })).facts).toEqual(['mit 565 d.B. miterledigt'])
    expect(parlament(ended({ rvGpEnded: true })).facts).toEqual(['GP beendet'])
    expect(parlament(ended({ rvGpEnded: true, amendedIn: ['ausschuss'] })).facts).toEqual(['GP beendet', 'im Ausschuss geändert'])
    for (const o of [{ houseStatusText: 'abgelehnt' }, { rvGpEnded: true }]) expect(parliamentRailStep({ enactment: ended(o), textEvolution: [] }, TODAY)).toBeNull()
  })
})

describe('where the Parlament row leads', () => {
  const NONE = { parliamentTexts: [], showDiff: false }
  const anchor = (e: EnactmentInfo, options: Parameters<typeof parliamentStepAnchor>[1] = NONE) =>
    parliamentStepAnchor({ enactment: e, textEvolution: [] }, options, TODAY)

  it('to the sub-section of the step the fact names', () => {
    expect(anchor(REPORTED)).toBe('#parlament-ausschuss')
    expect(anchor(DECIDED)).toBe('#parlament-nationalrat')
    expect(anchor(NO_OBJECTION)).toBe('#parlament-bundesrat')
    expect(anchor({ ...DECIDED, bundesratObjection: { date: '2019-12-19', ebr: null, outcome: 'pending', decidedAt: null } })).toBe('#parlament-bundesrat')
  })

  it('to the section where that sub-section does not render', () => {
    // Assigned, nothing to say yet: „Im Ausschuss" has no sub-section.
    expect(anchor(ASSIGNED)).toBe('#parlament')
    // At the Bundesrat, undecided: no „Beschluss", no debate — no sub-section.
    expect(anchor(AT_BUNDESRAT)).toBe('#parlament')
    // Decided without a vote, a motion or a comparison: „Im Nationalrat" has nothing to say.
    expect(anchor({ ...DECIDED, vote: null })).toBe('#parlament')
    // … and with Parliament's changed text compared there, it renders.
    expect(anchor({ ...DECIDED, vote: null }, { parliamentTexts: ['plenum'], showDiff: true, origin: 'rv' })).toBe('#parlament-nationalrat')
  })

  it('to the section where the row names no step', () => {
    expect(anchor({ ...REPORTED, houseStatusText: 'abgelehnt' })).toBe('#parlament')
    expect(anchor(enactment())).toBe('#parlament')
  })
})
