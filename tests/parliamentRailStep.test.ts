/**
 * The rail's Parlament row lists the steps (maintainer, 08.12.2026):
 * „Parlament" stays one station, with one line per step the item reached,
 * in the order they happened, each with its day, in the words of the
 * sub-sections of „Im Parlament"; the row's one link leads to the latest
 * step's sub-section, or to the section where it does not render. The days are read from the Vorlage's Verlauf
 * the server already has (`findCommitteeDates` beside `findCommitteeReport`).
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { EnactmentInfo } from '../shared/types'
import { findBundesratArrival, findBundesratDecisions, findCommitteeDates, findCommitteeReport, findHouseDecisionDate } from '../server/utils/parliament/detailJson'
import { readDebates } from '../server/utils/parliament/debates'
import type { RawVerlaufPhase } from '../server/utils/parliament/phases'
import { laterStations, parliamentRailStep, parliamentStepDe, stationFacts } from '../app/utils/spine'
import { parliamentStepAnchor } from '../app/utils/parliamentParts'

// Inside the Kundmachung's window of the decisions below.
const TODAY = '2026-07-20'

function phaseOf(name: string): RawVerlaufPhase[] {
  return (JSON.parse(readFileSync(new URL(`./fixtures/debatte/${name}.json`, import.meta.url), 'utf8')) as { content: { phase: RawVerlaufPhase[] } }).content.phase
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
    expect(findCommitteeDates([{ name: 'Ausschussberatungen NR', stages: [{ text: 'Verfassungsausschuss : Selbständiger Antrag', date: '22.10.2026' }] }] as RawVerlaufPhase[]))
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

describe('the Parlament row: one line per step reached', () => {
  const VOTE = 'ÖVP, SPÖ und NEOS dafür, FPÖ und GRÜNE dagegen'
  const lines = (e: EnactmentInfo) => parlament(e).factLines

  it('assigned, no report yet: „im Ausschuss seit …"', () => {
    expect(lines(ASSIGNED)).toEqual([['im Ausschuss seit 11.06.2026']])
  })

  it('reported: „im Ausschuss: Bericht am …", and „Text geändert" on that line where the committee changed it', () => {
    expect(lines(REPORTED)).toEqual([['im Ausschuss: Bericht am 30.06.2026']])
    expect(lines({ ...REPORTED, amendedIn: ['ausschuss'] })).toEqual([['im Ausschuss: Bericht am 30.06.2026', 'Text geändert']])
  })

  it('decided in the Nationalrat: each change on its step, the vote on the Nationalrat’s line', () => {
    expect(lines({ ...DECIDED, amendedIn: ['ausschuss', 'plenum'] })).toEqual([
      ['im Ausschuss: Bericht am 30.06.2026', 'Text geändert'],
      ['im Nationalrat geändert beschlossen am 07.07.2026', VOTE],
    ])
    // The flat facts are the same, line after line.
    expect(stationFacts(parlament(DECIDED))).toEqual(['im Ausschuss: Bericht am 30.06.2026', 'im Nationalrat beschlossen am 07.07.2026', VOTE])
  })

  it('at the Bundesrat while its window is open: „im Bundesrat seit …" below the Nationalrat’s line', () => {
    expect(lines(AT_BUNDESRAT)).toEqual([
      ['im Ausschuss: Bericht am 30.06.2026'],
      ['im Nationalrat beschlossen am 07.07.2026', VOTE],
      ['im Bundesrat seit 09.07.2026'],
    ])
  })

  it('the Bundesrat raised no Einspruch: „im Bundesrat: kein Einspruch am …" as the last line', () => {
    expect(lines({ ...NO_OBJECTION, amendedIn: ['ausschuss'] })).toEqual([
      ['im Ausschuss: Bericht am 30.06.2026', 'Text geändert'],
      ['im Nationalrat beschlossen am 07.07.2026', VOTE],
      ['im Bundesrat: kein Einspruch am 15.07.2026'],
    ])
    // Promulgated, the text list names no change: „Text unverändert" on the Nationalrat’s line.
    expect(lines({ ...NO_OBJECTION, bgblNumber: 'BGBl. I Nr. 80/2026', vote: null })).toEqual([
      ['im Ausschuss: Bericht am 30.06.2026'],
      ['im Nationalrat unverändert beschlossen am 07.07.2026'],
      ['im Bundesrat: kein Einspruch am 15.07.2026'],
    ])
    // No text list: nothing about the text.
    expect(lines({ ...NO_OBJECTION, bgblNumber: 'BGBl. I Nr. 80/2026', vote: null, amendedIn: null })).toEqual([
      ['im Ausschuss: Bericht am 30.06.2026'],
      ['im Nationalrat beschlossen am 07.07.2026'],
      ['im Bundesrat: kein Einspruch am 15.07.2026'],
    ])
  })

  it('a Zustimmung only, or the Bundesrat’s day alone: its form, or „Beschluss"', () => {
    const zustimmung = { ...NO_OBJECTION, vote: null, bundesratDecisions: [{ kind: 'zustimmung-laender' as const, date: '2024-02-15', vote: null }] }
    expect(parliamentStepDe(zustimmung)?.text).toBe('im Bundesrat: Zustimmung am 15.02.2024')
    expect(parliamentStepDe({ ...NO_OBJECTION, bundesratDecisions: null })?.text).toBe('im Bundesrat: Beschluss am 15.07.2026')
  })

  it('the Bundesrat objected: „im Bundesrat: Einspruch am …" and what followed, with its day, on the Bundesrat’s line', () => {
    const objected = { ...DECIDED, vote: null, bundesratObjection: { date: '2019-12-19', ebr: null, outcome: 'beharrung' as const, decidedAt: '2020-02-27' } }
    expect(lines({ ...objected, bgblNumber: 'BGBl. I Nr. 11/2020' })).toEqual([
      ['im Ausschuss: Bericht am 30.06.2026'],
      ['im Nationalrat unverändert beschlossen am 07.07.2026'],
      ['im Bundesrat: Einspruch am 19.12.2019', 'Beharrungsbeschluss am 27.02.2020'],
    ])
    // Without a Kundmachung long after the Beharrungsbeschluss: the gap as the last line.
    expect(lines(objected)!.at(-1)).toEqual(['seit 27.02.2020 nicht kundgemacht'])
    const pending = { ...objected, bundesratObjection: { ...objected.bundesratObjection, outcome: 'pending' as const, decidedAt: null } }
    expect(lines(pending)!.at(-1)).toEqual(['im Bundesrat: Einspruch am 19.12.2019', 'noch nicht entschieden'])
  })

  it('a budget law: promulgated without the Bundesrat, so no Bundesrat line', () => {
    const budget = { ...DECIDED, bgblNumber: 'BGBl. I Nr. 70/2026', houseStatus: '5', amendedIn: ['ausschuss'] as ['ausschuss'] }
    expect(lines(budget)).toEqual([
      ['im Ausschuss: Bericht am 30.06.2026', 'Text geändert'],
      ['im Nationalrat beschlossen am 07.07.2026', VOTE],
    ])
  })

  it('no committee line where none was assigned', () => {
    const direct = enactment({ houseStatusText: 'Beschlossen im Nationalrat', decidedAt: '2026-07-07', filingOpen: false, houseStatus: '5' })
    expect(lines(direct)).toEqual([['im Nationalrat beschlossen am 07.07.2026']])
  })

  it('names a step without its day where the day was not read, never a guessed one', () => {
    expect(lines({ ...REPORTED, committeeReportedAt: null })).toEqual([['im Ausschuss: Bericht']])
    expect(lines({ ...DECIDED, decidedAt: null, vote: null })).toEqual([['im Ausschuss: Bericht am 30.06.2026'], ['im Nationalrat beschlossen']])
    expect(parliamentStepDe({ ...NO_OBJECTION, bundesratDecidedAt: null, bundesratDecisions: [{ kind: 'kein-einspruch', date: null, vote: null }] })?.text)
      .toBe('im Bundesrat: kein Einspruch')
    // No step known at all: the one line „in Behandlung".
    expect(lines(enactment())).toEqual([['in Behandlung']])
  })

  it('an erste Lesung after any Zuweisung gets a line, placed by its day; on the same day the Zuweisung follows it', () => {
    const debate = (date: string) => ({ step: 'erste-lesung-nr' as const, date, sitting: 27, speeches: [], protocol: [], agenda: null })
    expect(parliamentStepDe(enactment({ debates: [debate('2025-05-22')] }))?.text).toBe('erste Lesung am 22.05.2025')
    expect(lines(enactment({ committeeAssignedAt: '2025-05-01', debates: [debate('2025-05-22')] })))
      .toEqual([['im Ausschuss seit 01.05.2025'], ['erste Lesung am 22.05.2025']])
    expect(lines(enactment({ committeeAssignedAt: '2025-05-01', committeeReport: REPORT, committeeReportedAt: '2025-06-30', debates: [debate('2025-05-22')] })))
      .toEqual([['erste Lesung am 22.05.2025'], ['im Ausschuss: Bericht am 30.06.2025']])
    // 149/A XXVIII: first reading and Zuweisung on 22.05.2025, the Zuweisung after it.
    const phase = phaseOf('XXVIII-A-149')
    const a149 = enactment({ debates: readDebates(phase as RawVerlaufPhase[]), committeeAssignedAt: findCommitteeDates(phase).assignedAt })
    expect(parliamentStepDe(a149)?.text).toBe('im Ausschuss seit 22.05.2025')
    expect(lines(a149)).toEqual([['im Ausschuss seit 22.05.2025']])
  })

  it('a treaty is „genehmigt", with no change fact, and the Bundesrat’s line after it', () => {
    const treaty = { ...DECIDED, vote: null, treaty: 'staatsvertrag' as const }
    expect(lines(treaty)).toEqual([['im Ausschuss: Bericht am 30.06.2026'], ['im Nationalrat genehmigt am 07.07.2026']])
    expect(lines({ ...NO_OBJECTION, vote: null, treaty: 'staatsvertrag', bgblNumber: 'BGBl. III Nr. 9/2026' })).toEqual([
      ['im Ausschuss: Bericht am 30.06.2026'],
      ['im Nationalrat genehmigt am 07.07.2026'],
      ['im Bundesrat: kein Einspruch am 15.07.2026'],
    ])
    // Its one vote, where a law has its third reading's (26.12.2026).
    expect(lines({ ...treaty, plenaryDecision: { kind: 'genehmigung', vote: { infavor: ['ÖVP', 'SPÖ'], against: ['FPÖ'] } } }))
      .toEqual([['im Ausschuss: Bericht am 30.06.2026'], ['im Nationalrat genehmigt am 07.07.2026', 'ÖVP und SPÖ dafür, FPÖ dagegen']])
  })

  // „dafür" would be for taking note of the refusal: the row says so, the rail leaves it out.
  it('a refused motion\'s line names no vote', () => {
    expect(lines({ ...REPORTED, filingOpen: false, houseStatusText: 'Gesetzesantrag abgelehnt', plenaryDecision: { kind: 'ablehnender-bericht', vote: { infavor: ['ÖVP'], against: ['SPÖ'] } } })?.flat())
      .not.toContain('ÖVP dafür, SPÖ dagegen')
  })

  it('an outcome that ended the procedure otherwise is the last line, in its own words', () => {
    const ended = (o: Partial<EnactmentInfo>) => ({ ...REPORTED, filingOpen: false, ...o })
    const report = ['im Ausschuss: Bericht am 30.06.2026']
    expect(lines(ended({ houseStatusText: 'in dritter Lesung abgelehnt' }))).toEqual([report, ['abgelehnt']])
    expect(lines(ended({ houseStatusText: 'Zurückgezogen' }))).toEqual([report, ['zurückgezogen']])
    expect(lines(ended({ houseStatus: '3' }))).toEqual([report, ['an den Ausschuss zurückverwiesen']])
    expect(lines(ended({ houseStatusText: 'Miterledigt mit Bericht 565 d.B.' }))).toEqual([report, ['mit 565 d.B. miterledigt']])
    expect(lines(ended({ rvGpEnded: true }))).toEqual([report, ['GP beendet']])
    expect(lines(ended({ rvGpEnded: true, amendedIn: ['ausschuss'] }))).toEqual([[...report, 'Text geändert'], ['GP beendet']])
    // Nothing reached before it: the outcome alone.
    expect(lines(enactment({ houseStatusText: 'Zurückgezogen', filingOpen: false }))).toEqual([['zurückgezogen']])
    // The row's link then opens the section, not a step.
    for (const o of [{ houseStatusText: 'abgelehnt' }, { rvGpEnded: true }]) expect(parliamentRailStep({ enactment: ended(o), textEvolution: [] }, TODAY)).toBeNull()
  })
})

describe('where the Parlament row leads', () => {
  const NONE = { parliamentTexts: [], showDiff: false }
  const anchor = (e: EnactmentInfo, options: Parameters<typeof parliamentStepAnchor>[1] = NONE) =>
    parliamentStepAnchor({ enactment: e, textEvolution: [] }, options, TODAY)

  it('to the sub-section of the latest step', () => {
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
