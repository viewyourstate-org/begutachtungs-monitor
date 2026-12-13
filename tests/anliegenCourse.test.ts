/**
 * Step 1 of `docs/research/umsetzungsplan-petitionen-volksbegehren.md`: the
 * course of a Petition, a Bürgerinitiative and a Volksbegehren read from the
 * Verlauf (`server/utils/parliament/anliegen.ts`), each trap that step 0
 * measured (15.11.2026), and the rule that no private person's name reaches
 * the answer.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { AnliegenRoot } from '../shared/types'
import { VOLKSBEGEHREN_FIRST_GP } from '../shared/utils/anliegen'
import {
  anliegenIsFollowed,
  assembleAnliegenDetail,
  assertAnliegenContent,
  carriedFromOf,
  namesPredecessor,
  carriedToOf,
  endedWithPeriod,
  lastStageDate,
  participationOf,
  presentersOf,
  readAnliegenCourse,
  reduceAnliegenContent,
  stagesByDate,
  type AnliegenContent,
  type RawAnliegenPhase,
} from '../server/utils/parliament/anliegen'
import { readClubVote } from '../server/utils/parliament/clubVote'

const fixture = (name: string): AnliegenContent =>
  (JSON.parse(readFileSync(new URL(`./fixtures/anliegen/${name}.json`, import.meta.url), 'utf8')) as { content: AnliegenContent }).content

const PB = 'Ausschuss für Petitionen und Bürgerinitiativen'
const ALL_FIVE = ['FPÖ', 'ÖVP', 'SPÖ', 'NEOS', 'GRÜNE']

/** A record of one phase with the given stages, for the traps that need no recording. */
function record(stages: [string, string][], extra: Partial<AnliegenContent> = {}): AnliegenContent {
  return { phase: [{ name: 'Ausschussberatungen NR', stages: stages.map(([date, text]) => ({ date, text })) }], ...extra }
}

describe('readAnliegenCourse — recorded items', () => {
  // XXVIII/BI/5: carried over from XXVII/BI/53, Kenntnisnahme im Ausschuss,
  // reported in the Sammelbericht 159 d.B., which the plenary took note of.
  it('reads a Kenntnisnahme im Ausschuss and the plenary’s vote on the report (XXVIII/BI/5)', () => {
    const c = readAnliegenCourse(fixture('XXVIII-BI-5'), 'buergerinitiative')
    expect(c.arrivedAt).toBe('2024-10-24')
    expect(c.carriedFrom).toEqual({ gp: 'XXVII', inr: 53 })
    expect(c.carriedTo).toBeNull()
    expect(c.committee).toEqual({
      name: PB,
      assignedAt: '2025-02-26',
      reassignedFrom: null,
      sittings: [{ date: '2025-04-03', adjourned: false }, { date: '2025-06-26', adjourned: false }],
      statementRequests: [{ date: '2025-04-03', adopted: true }],
    })
    const report = { citation: '159 d.B.', url: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/159' }
    expect(c.disposal).toEqual({
      kind: 'kenntnisnahme',
      date: '2025-06-26',
      to: null,
      vote: { for: ['ÖVP', 'SPÖ', 'NEOS'], against: ['FPÖ', 'GRÜNE'] },
      majorityOnly: false,
      report,
    })
    expect(c.plenary).toEqual({ date: '2025-09-24', kind: 'bericht-zur-kenntnis', report, vote: { for: ALL_FIVE, against: [] }, majorityOnly: false })
    expect(c.subjectCommittee).toBeNull()
    expect(c.end).toBe('plenum')
    expect(c.unreadStages).toBe(0)
  })

  // XXVIII/BI/1: forwarded to the Bildungsausschuss, adjourned there on
  // 25.06.2025 — the record goes on after the Zuweisung.
  it('follows a forwarded item into the subject committee (XXVIII/BI/1)', () => {
    const c = readAnliegenCourse(fixture('XXVIII-BI-1'), 'buergerinitiative')
    expect(c.disposal).toMatchObject({ kind: 'zuweisung', date: '2025-04-03', to: 'Bildungsausschuss', vote: { for: ALL_FIVE, against: [] } })
    expect(c.subjectCommittee).toEqual({
      name: 'Bildungsausschuss',
      assignedAt: '2025-04-10',
      report: null,
      lastSitting: '2025-06-25',
      adjourned: true,
      noEntry: false,
    })
    expect(c.plenary).toMatchObject({ date: '2025-04-24', report: { citation: '65 d.B.' } })
    expect(c.carriedFrom).toEqual({ gp: 'XXVII', inr: 25 })
    expect(c.unreadStages).toBe(0)
  })

  // XXVIII/PET/13: still in deliberation, adjourned twice and resumed.
  it('leaves an item in deliberation open (XXVIII/PET/13)', () => {
    const content = fixture('XXVIII-PET-13')
    const c = readAnliegenCourse(content, 'petition')
    expect(c.end).toBe('offen')
    expect(c.disposal).toBeNull()
    expect(c.plenary).toBeNull()
    expect(c.committee?.sittings.map((s) => s.adjourned)).toEqual([false, true, true, false])
    expect(c.committee?.statementRequests.length).toBeGreaterThan(0)
    expect(c.unreadStages).toBe(0)
    expect(participationOf(content)).toEqual({ statements: 'open', support: 'open' })
  })

  // GP XXV: „Ersuchen an die Präsidentin". The forwarded-to committee has no
  // stage of its own — 34 of 59 forwarded items of GP XXVI and XXVII.
  it('reads a Zuweisung asked of „die Präsidentin“, and says when the subject committee left no entry (XXV/BI/1)', () => {
    const c = readAnliegenCourse(fixture('XXV-BI-1'), 'buergerinitiative')
    expect(c.disposal).toMatchObject({ kind: 'zuweisung', to: 'Ausschuss für Arbeit und Soziales', date: '2014-03-25' })
    expect(c.subjectCommittee).toEqual({
      name: 'Ausschuss für Arbeit und Soziales',
      assignedAt: '2014-03-26',
      report: null,
      lastSitting: null,
      adjourned: false,
      noEntry: true,
    })
    expect(c.unreadStages).toBe(0)
  })

  // GP XXV: „mehrstimmig ( dafür: S,V dagegen: F,G,N nicht anwesend: T )" —
  // no clubs read, „mit Mehrheit" only.
  it('reads the older „mehrstimmig“ vote as majority only (XXV/BI/12)', () => {
    const c = readAnliegenCourse(fixture('XXV-BI-12'), 'buergerinitiative')
    expect(c.disposal).toMatchObject({ kind: 'kenntnisnahme', vote: null, majorityOnly: true })
    expect(c.plenary?.vote).toEqual({ for: ['SPÖ', 'ÖVP', 'GRÜNE', 'STRONACH', 'NEOS'], against: ['FPÖ'] })
    // „Die Sitzung wurde am 18. März 2014 unterbrochen!" is a sitting, not an adjournment.
    expect(c.committee?.sittings[0]).toEqual({ date: '2014-03-18', adjourned: false })
    expect(c.carriedFrom).toEqual({ gp: 'XXIV', inr: 40 })
  })

  // XXVIII/I/98: erste Lesung, Verfassungsausschuss with both dated duties,
  // Bericht 200 d.B., „41. Sitzung des Nationalrates: Kenntnisnahme Dafür: …".
  it('reads a Volksbegehren’s erste Lesung, duties, report and Kenntnisnahme (XXVIII/I/98)', () => {
    const content = fixture('XXVIII-I-98')
    const c = readAnliegenCourse(content, 'volksbegehren')
    const report = { citation: '200 d.B.', url: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/200' }
    expect(c.firstReading).toBe('2025-07-11')
    expect(c.committee).toMatchObject({ name: 'Verfassungsausschuss', assignedAt: '2025-07-11', sittings: [{ date: '2025-09-15', adjourned: false }] })
    expect(c.duties).toEqual({ deliberationBy: '2025-10-05', reportBy: '2026-02-05' })
    expect(c.committeeReport).toEqual(report)
    expect(c.plenary).toEqual({ date: '2025-09-24', kind: 'kenntnisnahme', report, vote: { for: ALL_FIVE, against: [] }, majorityOnly: false })
    expect(c.disposal).toBeNull()
    expect(c.resolutions).toEqual([])
    expect(c.end).toBe('plenum')
    expect(c.unreadStages).toBe(0)
    expect(participationOf(content)).toEqual({ statements: 'closed', support: 'impossible' })
  })

  // XXVIII/I/2: carried over from 2547 d.B. XXVII, adjourned and resumed in
  // the Umweltausschuss, an adopted Entschließung 6/AEA with the report.
  it('reads a carried-over Volksbegehren with an adopted Entschließung (XXVIII/I/2)', () => {
    const c = readAnliegenCourse(fixture('XXVIII-I-2'), 'volksbegehren')
    expect(c.carriedFrom).toEqual({ gp: 'XXVII', inr: 2547 })
    expect(c.firstReading).toBeNull()
    expect(c.committee?.sittings).toEqual([{ date: '2025-03-26', adjourned: true }, { date: '2025-07-03', adjourned: false }])
    expect(c.duties).toEqual({ deliberationBy: '2025-03-26', reportBy: '2025-09-19' })
    expect(c.committeeReport?.citation).toBe('180 d.B.')
    expect(c.resolutions).toEqual([{ date: '2025-07-10', ref: '6/AEA' }])
    expect(c.unreadStages).toBe(0)
  })
})

describe('readAnliegenCourse — the traps of step 0', () => {
  // A reader anchored on „den Präsidenten" missed every Zuweisung of GP XXV.
  it('takes „den Präsidenten“ and „die Präsidentin“ alike', () => {
    for (const whom of ['den Präsidenten', 'die Präsidentin']) {
      const c = readAnliegenCourse(record([['01.03.2016', `${PB}: Ersuchen an ${whom} um Zuweisung an den <a href="/ausschuss/XXV/A-VE/1/1">Verkehrsausschuss</a><br>Dafür: SPÖ, ÖVP, dagegen: -`]]), 'petition')
      expect(c.disposal).toMatchObject({ kind: 'zuweisung', to: 'Verkehrsausschuss' })
      expect(c.end).toBe('zuweisung')
    }
  })

  // The motion names the kind: „die Petition" and „die parlamentarische Bürgerinitiative".
  it('reads the Kenntnisnahme motion for both kinds', () => {
    for (const [kind, words] of [['petition', 'die Petition'], ['buergerinitiative', 'die parlamentarische Bürgerinitiative']] as const) {
      const c = readAnliegenCourse(record([['26.06.2025', `${PB}: Antrag, ${words} durch Kenntnisnahme im Ausschuss zu erledigen<br>Dafür: ÖVP, SPÖ, NEOS, dagegen: FPÖ, GRÜNE`]]), kind)
      expect(c.disposal?.kind).toBe('kenntnisnahme')
      expect(c.end).toBe('kenntnisnahme-ausschuss')
    }
  })

  // „Antrag auf Kenntnisnahme angenommen" is the older wording of the same
  // vote on the report (19 times in GP XXV–XXVIII).
  it('reads the plenary’s older „Antrag auf Kenntnisnahme angenommen“ as a vote on the report', () => {
    const c = readAnliegenCourse(record([['09.07.2014', '36. Sitzung des Nationalrates: Antrag auf Kenntnisnahme angenommen<br>Dafür: SPÖ, ÖVP, dagegen: FPÖ']]), 'petition')
    expect(c.plenary).toMatchObject({ kind: 'bericht-zur-kenntnis', vote: { for: ['SPÖ', 'ÖVP'], against: ['FPÖ'] } })
  })

  // „In der Sitzung vom 25. Juni 2025 vertagt" adjourns; „Wiederaufnahme der
  // am … vertagten Verhandlungen" is a sitting that did not.
  it('tells an adjourned sitting from a resumed one', () => {
    const c = readAnliegenCourse(record([
      ['25.06.2025', `${PB}: auf <a href="/x">Tagesordnung</a> in der <a href="/y">6. Sitzung des Ausschusses</a><br>In der Sitzung vom 25. Juni 2025 vertagt`],
      ['22.10.2025', `${PB}: auf Tagesordnung in der 7. Sitzung des Ausschusses<br>Wiederaufnahme der am 25. Juni 2025 vertagten Verhandlungen`],
    ]), 'petition')
    expect(c.committee?.sittings).toEqual([{ date: '2025-06-25', adjourned: true }, { date: '2025-10-22', adjourned: false }])
  })

  // The report's link is the stage's own href, not one we build.
  it('takes the Sammelbericht’s number and link from the stage', () => {
    const c = readAnliegenCourse(record([
      ['26.06.2025', `${PB}: Antrag, die Petition durch Kenntnisnahme im Ausschuss zu erledigen`],
      ['26.06.2025', `${PB}: <a href="/gegenstand/XXVIII/I/159">Sammelbericht des Ausschusses für Petitionen und Bürgerinitiativen (159 d.B.)</a>`],
    ]), 'petition')
    expect(c.disposal?.report).toEqual({ citation: '159 d.B.', url: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/159' })
  })

  // „Zuweisung an den Gesundheitsausschuss (Frist: 23.03.2022)" is the older
  // spelling of the Frist für die Aufnahme der Vorberatung (1179 d.B. XXVII).
  it('reads the Frist in a Volksbegehren’s Zuweisung as the deliberation duty', () => {
    const c = readAnliegenCourse(record([['23.02.2022', '141. Sitzung des Nationalrates: Zuweisung an den <a href="/a">Gesundheitsausschuss</a> (Frist: 23.03.2022)']]), 'volksbegehren')
    expect(c.committee).toMatchObject({ name: 'Gesundheitsausschuss', assignedAt: '2022-02-23' })
    expect(c.duties).toEqual({ deliberationBy: '2022-03-23', reportBy: null })
  })

  // Only an adopted Entschließung is an event.
  it('keeps adopted Entschließungen only', () => {
    const c = readAnliegenCourse(record([
      ['10.07.2025', '37. Sitzung des Nationalrates: Abstimmung über die dem Auschussbericht beigedruckten Entschließung <a href="/gegenstand/XXVIII/AEA/6">6/AEA</a><br><b>angenommen</b> (6/AEA)'],
      ['10.07.2025', '37. Sitzung des Nationalrates: Abstimmung über die dem Ausschussbericht beigedruckten Entschließung 7/AEA<br><b>abgelehnt</b>'],
    ]), 'volksbegehren')
    expect(c.resolutions).toEqual([{ date: '2025-07-10', ref: '6/AEA' }])
  })

  // A request names no committee; with none named in the whole record it is
  // counted, not dropped.
  it('counts requests as unread where no committee is named', () => {
    const c = readAnliegenCourse(record([['03.04.2025', 'Antrag auf Einholung einer Stellungnahme von (gekürzt) - <b>angenommen</b>']]), 'petition')
    expect(c.committee).toBeNull()
    expect(c.unreadStages).toBe(1)
  })

  // Known lines without a fact do not count as unread.
  it('counts no known line as unread', () => {
    const c = readAnliegenCourse(record([
      ['24.09.2025', 'Wortmeldungen in der Debatte'],
      ['24.09.2025', 'Auf der <a href="/t">Tagesordnung</a> der <a href="/s">41. Sitzung des Nationalrates</a>'],
      ['15.07.2025', 'Vorgesehen für den <a href="/a">Ausschuss für Petitionen und Bürgerinitiativen</a>'],
      ['24.10.2024', '<a href="/s">1. Sitzung des Nationalrates</a>: Mitteilung des Einlangens'],
      ['03.04.2025', 'Antrag auf Ausschussbegutachtung der Vorlage (<a href="/a">6/AUA</a>)'],
      ['03.04.2025', `${PB}: Beschlussfassung auf Einholung schriftlicher Stellungnahmen im Rahmen eines "Ausschussbegutachtungsverfahrens"`],
      ['09.07.2014', '36. Sitzung des Nationalrates: Debatte'],
      ['24.04.2025', '17. Sitzung des Nationalrates: Mitteilung der auf Ersuchen des Ausschusses für Petitionen und Bürgerinitiativen erfolgten Zuweisung an den <a href="/a">Bildungsausschuss</a>'],
    ]), 'petition')
    expect(c.unreadStages).toBe(0)
  })

  // A line no pattern knows is counted — and its text is nowhere in the answer.
  it('counts an unknown line and returns no text of it', () => {
    const c = readAnliegenCourse(record([
      ['01.01.2026', 'Eine Zeile, die niemand kennt: Unbekanntwort'],
      // „… Miterledigung" is known since GP XXII–XXIV were read (15.11.2026); this line is not.
      ['02.01.2026', 'Auf der Tagesordnung der 12. Sitzung des Nationalrates<br>Zurückgestellt'],
    ]), 'petition')
    expect(c.unreadStages).toBe(2)
    expect(JSON.stringify(c)).not.toContain('Unbekanntwort')
    expect(JSON.stringify(c)).not.toContain('Zurückgestellt')
  })

  // A step of the other kind's vocabulary is not this kind's fact.
  it('counts a Volksbegehren line on a Petition as unread', () => {
    const c = readAnliegenCourse(record([['11.07.2025', '39. Sitzung des Nationalrates: Erste Lesung']]), 'petition')
    expect(c.firstReading).toBeNull()
    expect(c.unreadStages).toBe(1)
  })
})

describe('readAnliegenCourse — the forms of GP XX and XXI (12.12.2026)', () => {
  const PB_OLD = 'Ausschuß für Petitionen und Bürgerinitiativen'
  const SAMMEL_444 = `<a href="/ausschuss/XXI/A-PB/1/00145">${PB}</a>: <a href="/gegenstand/XXI/I/444">SAMMELBERICHT des Ausschusses für Petitionen und Bürgerinitiativen (444 d.B.)</a>`

  // GP XXI writes the report in capitals, and with „ : " where the committee's name is no link.
  it('reads the Sammelbericht in capitals as the report of the disposal and of the plenary', () => {
    for (const stage of [SAMMEL_444, `${PB} : <a href="/gegenstand/XXI/I/444">SAMMELBERICHT des Ausschusses für Petitionen und Bürgerinitiativen (444 d.B.)</a>`]) {
      const c = readAnliegenCourse(record([
        ['27.02.2001', `${PB}: Antrag, die Petition durch Kenntnisnahme im Ausschuss zu erledigen`],
        ['27.02.2001', stage],
        ['28.03.2001', '60. Sitzung des Nationalrates: Antrag, den Ausschussbericht zur Kenntnis zu nehmen, <b>angenommen</b><br>Dafür: SPÖ, F, ÖVP, dagegen: GRÜNE'],
      ]), 'petition')
      const ref = { citation: '444 d.B.', url: 'https://www.parlament.gv.at/gegenstand/XXI/I/444' }
      expect(c.unreadStages).toBe(0)
      expect(c.disposal?.report).toEqual(ref)
      expect(c.plenary?.report).toEqual(ref)
    }
  })

  // The committee's decision to stop deliberating, in every shape its tail takes.
  it('reads „Abstandnahme von der weiteren Verhandlung“ as the committee’s decision with its vote', () => {
    const read = (tail: string) => readAnliegenCourse(record([['19.03.1999', `${PB_OLD}: Abstandnahme von der weiteren Verhandlung${tail}`]]), 'petition').disposal
    expect(read('<br>Dafür: SPÖ, ÖVP, L, GRÜNE, dagegen: F')).toMatchObject({ kind: 'abstandnahme', date: '1999-03-19', to: null, vote: { for: ['SPÖ', 'ÖVP', 'Liberales Forum', 'GRÜNE'], against: ['FPÖ'] }, majorityOnly: false })
    // „(im Sinne des) § 100b Abs. 1 GOG" after the vote cites the rule; it is no remark on the vote.
    expect(read('<br>Dafür: SPÖ, ÖVP, F, L, GRÜNE, dagegen: - (im Sinne des § 100b Abs. 1 GOG)')).toMatchObject({ vote: { for: ['SPÖ', 'ÖVP', 'FPÖ', 'Liberales Forum', 'GRÜNE'], against: [] }, majorityOnly: false })
    expect(read('<br>Dafür: SPÖ, ÖVP, F, L, GRÜNE, dagegen: - (§ 100b Abs. 1 GOG)')).toMatchObject({ vote: { for: ['SPÖ', 'ÖVP', 'FPÖ', 'Liberales Forum', 'GRÜNE'], against: [] } })
    expect(read('<br>mehrstimmig (im Sinne des § 100b Abs. 1 GOG)')).toMatchObject({ kind: 'abstandnahme', vote: null, majorityOnly: true })
    expect(read('')).toMatchObject({ kind: 'abstandnahme', vote: null, majorityOnly: false })
  })

  // In XX–XXII every Abstandnahme goes on to the Sammelbericht and the
  // plenary: the plenary's step is the item's end, as after a Zuweisung.
  it('ends an item with an Abstandnahme at the plenary that follows it', async () => {
    const { anliegenStateOf } = await import('../shared/utils/anliegen')
    const c = readAnliegenCourse(record([
      ['19.03.1999', `${PB_OLD}: Abstandnahme von der weiteren Verhandlung<br>Dafür: SPÖ, ÖVP, F, L, GRÜNE, dagegen: -`],
      ['19.03.1999', `${PB_OLD}: <a href="/gegenstand/XX/I/1700">Sammelbericht des Ausschusses für Petitionen und Bürgerinitiativen (1700 d.B.)</a>`],
      ['16.04.1999', '166. Sitzung des Nationalrates: Antrag, den Ausschussbericht zur Kenntnis zu nehmen, <b>angenommen</b><br>Dafür: SPÖ, ÖVP, dagegen: F, L, GRÜNE'],
    ]), 'petition')
    expect(c.unreadStages).toBe(0)
    expect(c.disposal).toMatchObject({ kind: 'abstandnahme', report: { citation: '1700 d.B.' } })
    expect(c.end).toBe('plenum')
    expect(anliegenStateOf({ gp: 'XX', kind: 'petition', inr: 32 }, c, true)).toEqual({ kind: 'bericht-zur-kenntnis', date: '1999-04-16' })
  })

  // Only GP XIX's records stop after it: the committee's decision and no more —
  // neither „offen" (in deliberation, or ended undecided) nor the plenary's step.
  it('says no more than the committee’s decision where the record stops after an Abstandnahme', async () => {
    const { anliegenStateOf } = await import('../shared/utils/anliegen')
    const c = readAnliegenCourse(record([['01.06.1995', `${PB_OLD}: Abstandnahme von der weiteren Verhandlung`]]), 'buergerinitiative')
    expect(c.end).toBe('abstandnahme')
    expect(endedWithPeriod(c, 'XIX', 'XXVIII')).toBe(false)
    expect(anliegenStateOf({ gp: 'XIX', kind: 'buergerinitiative', inr: 3 }, c, false)).toEqual({ kind: 'abstandnahme', date: '1995-06-01' })
  })

  // „Unterausschuß" with „ß" (GP XX) is the subject committee's subcommittee as „Unterausschuss" is.
  it('reads a subcommittee spelt with „ß“ as the subject committee’s', () => {
    const c = readAnliegenCourse(record([
      ['01.02.1999', `Zuweisung an den <a href="/a">${PB_OLD}</a>`],
      ['09.03.1999', `${PB_OLD}: Ersuchen an den Präsidenten um Zuweisung an den <a href="/a">Familienausschuß</a><br>Dafür: SPÖ, ÖVP, F, L, GRÜNE, dagegen: -`],
      ['10.03.1999', 'Zuweisung an den Familienausschuß'],
      ['11.05.1999', '<a href="/a">Unterausschuß des Familienausschusses</a>: Vorbehandlung in der <a href="/s">1. Sitzung des Ausschusses</a>'],
      ['08.06.1999', 'Unterausschuß des Familienausschusses: Vorbehandlung in der <a href="/s">2. Sitzung des Ausschusses</a><br>In der Sitzung vom 08.06.99 vertagt!'],
      ['09.06.1999', 'Unterausschuß des Familienausschusses: Vorbehandlung abgeschlossen'],
    ]), 'petition')
    expect(c.unreadStages).toBe(0)
    expect(c.subjectCommittee).toMatchObject({ name: 'Familienausschuß', assignedAt: '1999-03-10', lastSitting: '1999-06-08', adjourned: true, noEntry: false })
  })

  // A members' amendment in the plenary, without its sitting (8/BI XX): their
  // step, not the item's, as their motions in a sitting; and no name is kept.
  it('knows a members’ Abänderungsantrag in the plenary and keeps none of their names', () => {
    const raw = record([['16.06.1998', 'Abänderungsantrag der Abgeordneten <a href="/person/1" target="_blank">Erste Abgeordnete</a>, <a href="/person/2" target="_blank">Zweiter Abgeordneter</a> und Genossen (<a href="/gegenstand/XX/AA/333">AA-333</a>)<br><b>angenommen</b><br>Dafür: SPÖ, ÖVP, dagegen: F, L, GRÜNE']])
    expect(readAnliegenCourse(raw, 'buergerinitiative').unreadStages).toBe(0)
    const reduced = reduceAnliegenContent(raw)!
    const text = reduced.phase![0]!.stages![0]!.text!
    expect(text).toBe('Abänderungsantrag der Abgeordneten (gekürzt) (AA-333)<br><b>angenommen</b>')
    expect(JSON.stringify(reduced)).not.toMatch(/Erste Abgeordnete|Zweiter Abgeordneter|\/person\//)
    expect(readAnliegenCourse(reduced, 'buergerinitiative').unreadStages).toBe(0)
  })

  // 4/PET XX: a Zuweisung to a third committee on the day the plenary took
  // note of the subject committee's report, which no other stage explains.
  // Not the reader's to guess: it stays unread and the page says so.
  it('leaves a Zuweisung to a committee neither the first nor the subject committee unread', () => {
    const c = readAnliegenCourse(record([
      ['06.03.1996', `Zuweisung an den <a href="/a">${PB_OLD}</a>`],
      ['17.10.1996', `${PB_OLD}: Ersuchen an den Präsidenten um Zuweisung an den <a href="/a">Wirtschaftsausschuß</a>`],
      ['24.10.1996', 'Zuweisung an den Wirtschaftsausschuß'],
      ['07.07.1998', 'Zuweisung an den <a href="/a">Ausschuß für Arbeit und Soziales</a>'],
    ]), 'petition')
    expect(c.subjectCommittee?.name).toBe('Wirtschaftsausschuß')
    expect(c.unreadStages).toBe(1)
  })
})

describe('stagesByDate — the stages come phase by phase, not in order of time', () => {
  const phases: RawAnliegenPhase[] = [
    { name: 'Ausschussberatungen NR', stages: [
      { date: '26.02.2025', text: 'b' },
      { date: '26.06.2025', text: 'c' },
    ] },
    { name: 'Plenarberatungen NR', stages: [
      { date: '10.12.2024', text: 'a' },
      { date: '26.06.2025', text: 'd' },
    ] },
  ]

  // The plenary's „Mitteilung des Einlangens" of December stands after the
  // committee's sitting of February.
  it('sorts by date, a later phase’s earlier stage first, and keeps the order within a day', () => {
    expect(stagesByDate(phases).map((s) => s.html)).toEqual(['a', 'b', 'c', 'd'])
    expect(lastStageDate(phases)).toBe('2025-06-26')
  })

  // The last sitting is the last by date, not the last in the record.
  it('judges „adjourned“ by the latest sitting, wherever its phase stands', () => {
    const c = readAnliegenCourse({
      phase: [
        { name: 'Ausschussberatungen NR', stages: [
          { date: '03.04.2025', text: `${PB}: Ersuchen an den Präsidenten um Zuweisung an den Bildungsausschuss` },
          { date: '25.06.2025', text: 'Bildungsausschuss: auf Tagesordnung in der 5. Sitzung des Ausschusses<br>In der Sitzung vom 25. Juni 2025 vertagt' },
        ] },
        { name: 'Ausschussberatungen NR', stages: [
          { date: '01.05.2025', text: 'Bildungsausschuss: auf Tagesordnung in der 4. Sitzung des Ausschusses' },
        ] },
      ],
    }, 'buergerinitiative')
    expect(c.subjectCommittee).toMatchObject({ lastSitting: '2025-06-25', adjourned: true })
  })
})

describe('the period’s end', () => {
  // A Bürgerinitiative is carried over: the status names the successor.
  it('reads the successor from the status, by link or by citation', () => {
    expect(carriedToOf('Verhandlungsgegenstand der nächstfolgenden GP gem. § 21 Abs. 1a GOG (5/BI/XXVI. GP)')).toEqual({ gp: 'XXVI', inr: 5 })
    expect(carriedToOf('Verhandlungsgegenstand der nächstfolgenden GP gem. § 21 Abs. 1a GOG (<a href="/gegenstand/XXVIII/I/1">1 d.B./XXVIII. GP</a>)')).toEqual({ gp: 'XXVIII', inr: 1 })
    const c = readAnliegenCourse({ status: { description: 'Verhandlungsgegenstand der nächstfolgenden GP gem. § 21 Abs. 1a GOG ( 5/BI/XXVI. GP )' }, phase: [] }, 'buergerinitiative')
    expect(c.carriedTo).toEqual({ gp: 'XXVI', inr: 5 })
    expect(c.end).toBe('uebernommen')
  })

  it('reads the predecessor from „Neuverteilung gem. § 21 Abs. 1a GOG-NR“ only', () => {
    expect(carriedFromOf([{ text: 'Neuverteilung gem. § 21 Abs. 1a GOG-NR', url: '/gegenstand/XXVII/BI/53' }])).toEqual({ gp: 'XXVII', inr: 53 })
    expect(carriedFromOf([{ text: 'Bezug zu', url: '/gegenstand/XXVII/BI/53' }])).toBeNull()
    // The reference alone says it was carried, even where its link cannot be read (corpus:wege-nutzung stops on that).
    expect(namesPredecessor([{ text: 'Neuverteilung gem. § 21 Abs. 1a GOG-NR', url: null }])).toBe(true)
    expect(carriedFromOf([{ text: 'Neuverteilung gem. § 21 Abs. 1a GOG-NR', url: null }])).toBeNull()
    expect(namesPredecessor([{ text: 'Bezug zu', url: '/gegenstand/XXVII/BI/53' }])).toBe(false)
  })

  // A Petition is never carried over; that it ended with the period is said
  // from the period, not from a field.
  it('says an open item of a past period ended with it', () => {
    expect(endedWithPeriod({ end: 'offen' }, 'XXVII', 'XXVIII')).toBe(true)
    expect(endedWithPeriod({ end: 'offen' }, 'XXVIII', 'XXVIII')).toBe(false)
    expect(endedWithPeriod({ end: 'plenum' }, 'XXVII', 'XXVIII')).toBe(false)
    expect(endedWithPeriod({ end: 'offen' }, 'XXVII', null)).toBe(false)
  })
})

describe('readClubVote', () => {
  it('reads „Dafür: …, dagegen: …“, and „dagegen: -“ as no club against', () => {
    expect(readClubVote('… Dafür: ÖVP, SPÖ, NEOS, dagegen: FPÖ, GRÜNE')).toEqual({ vote: { for: ['ÖVP', 'SPÖ', 'NEOS'], against: ['FPÖ', 'GRÜNE'] }, majorityOnly: false })
    expect(readClubVote('… Dafür: FPÖ, ÖVP, SPÖ, NEOS, GRÜNE, dagegen: -')).toEqual({ vote: { for: ALL_FIVE, against: [] }, majorityOnly: false })
  })

  // A remark after the clubs makes the split ours to misread.
  it('reads no clubs where a remark or the older shape follows', () => {
    expect(readClubVote('Dafür: SPÖ, ÖVP, dagegen: FPÖ, GRÜNE, NEOS (dafür teilweise STRONACH)')).toEqual({ vote: null, majorityOnly: true })
    expect(readClubVote('mehrstimmig ( dafür S, V; dagegen F, G, N; nicht anwesend T )')).toEqual({ vote: null, majorityOnly: true })
    expect(readClubVote('Einstimmig')).toEqual({ vote: null, majorityOnly: false })
  })

  it('names the older periods\' club codes as the club table does, never as a bare letter', () => {
    expect(readClubVote('Dafür: SPÖ, ÖVP, dagegen: F, L, GRÜNE')).toEqual({ vote: { for: ['SPÖ', 'ÖVP'], against: ['FPÖ', 'Liberales Forum', 'GRÜNE'] }, majorityOnly: false })
    expect(readClubVote('Dafür: ÖVP, F-BZÖ, dagegen: SPÖ, GRÜNE')).toEqual({ vote: { for: ['ÖVP', 'F-BZÖ'], against: ['SPÖ', 'GRÜNE'] }, majorityOnly: false })
    // Only the table's own keys: a word that names an Object member stays a word.
    expect(readClubVote('Dafür: ÖVP, constructor, dagegen: toString')).toEqual({ vote: { for: ['ÖVP', 'constructor'], against: ['toString'] }, majorityOnly: false })
  })
})

describe('participationOf', () => {
  it('reads the two doors from the two flags', () => {
    expect(participationOf({ statementsstate: '1', approvalstate: '1' })).toEqual({ statements: 'open', support: 'open' })
    expect(participationOf({ statementsstate: '0', approvalstate: '0' })).toEqual({ statements: 'closed', support: 'closed' })
    // Every Volksbegehren: „9 Keine Zustimmung bei dem Doktyp "VOLKBG" möglich".
    expect(participationOf({ statementsstate: '0', approvalstate: '9 Keine Zustimmung bei dem Doktyp "VOLKBG" möglich' })).toEqual({ statements: 'closed', support: 'impossible' })
    expect(participationOf(null)).toEqual({ statements: 'closed', support: 'closed' })
  })
})

describe('assertAnliegenContent — the endpoint has answered with another item of the same number', () => {
  const pet: AnliegenRoot = { gp: 'XXVIII', kind: 'petition', inr: 13 }
  const vb: AnliegenRoot = { gp: 'XXVIII', kind: 'volksbegehren', inr: 98 }
  it('holds the type of the record to the kind asked for', () => {
    expect(assertAnliegenContent({ ityp: 'PET' }, pet)).toBe(true)
    expect(assertAnliegenContent({ ityp: 'BI' }, pet)).toBe(false)
    expect(assertAnliegenContent({ ityp: 'I', doktyp: 'VOLKBG' }, vb)).toBe(true)
    expect(assertAnliegenContent({ ityp: 'I', doktyp: 'RV' }, vb)).toBe(false)
    expect(assertAnliegenContent(null, vb)).toBe(false)
  })
})

describe('no private person’s name reaches the answer', () => {
  const PLACEHOLDER = 'Mustername, Vorname'
  const root: AnliegenRoot = { gp: 'XXVIII', kind: 'buergerinitiative', inr: 99 }
  const content: AnliegenContent = {
    ityp: 'BI',
    doktyp: 'BI',
    title: 'Eine Bürgerinitiative',
    zitation: '99/BI',
    einlangen: '2025-01-01T00:00:00',
    statementsstate: '1',
    approvalstate: '1',
    names: [
      { funktext: 'Erstunterzeichnerin/Erstunterzeichner', name: PLACEHOLDER, frak_code: null },
      { funktext: 'Petition überreicht von', name: 'Abg. Beispiel', url: '/person/0', frak_code: 'V' },
      // An entry of that function text without a member's page (XXV/BI/58 has one): its club alone.
      { funktext: 'Petition überreicht von', name: PLACEHOLDER, frak_code: null },
    ],
    phase: [{ name: 'Ausschussberatungen NR', stages: [
      { date: '26.02.2025', text: `Zuweisung an den <a href="/ausschuss/XXVIII/A-PB/1/00932">${PB}</a>` },
      { date: '03.04.2025', text: `Antrag auf Einholung einer Stellungnahme von Beispielbehörde; ${PLACEHOLDER} - <b>angenommen</b>` },
      { date: '04.04.2025', text: `Antrag auf Einholung einer Stellungnahme von ${PLACEHOLDER}` },
      { date: '05.04.2025', text: `Eine unbekannte Zeile über ${PLACEHOLDER}` },
    ] }],
  }

  // `names[]`: the function text decides, whatever the kind — the
  // Erstunterzeichner goes; a member who handed it in stays, by name and club
  // since 08.12.2026 (until then by club only), the name only beside the member's page.
  it('keeps a member who handed the item in by name and club, and no one else', () => {
    expect(presentersOf(content.names)).toEqual([{ name: 'Abg. Beispiel', club: 'V' }, { name: null, club: null }])
  })

  // The presenter's name reaches the answer and the cached record; the Erstunterzeichner's never.
  it('keeps the presenter’s name in the detail and the reduced record, and only theirs', () => {
    const detail = assembleAnliegenDetail(root, content, { statements: null, support: null })
    expect(detail.presenters).toEqual([{ name: 'Abg. Beispiel', club: 'V' }, { name: null, club: null }])
    const reduced = reduceAnliegenContent(content)
    expect(reduced?.names).toEqual([
      { funktext: 'Petition überreicht von', name: 'Abg. Beispiel', url: '/person/0', frak_code: 'V' },
      { funktext: 'Petition überreicht von', name: null, url: null, frak_code: null },
    ])
    for (const text of [JSON.stringify(detail), JSON.stringify(reduced?.names)]) {
      expect(text).toContain('Abg. Beispiel')
      expect(text).not.toContain('Mustername')
      expect(text).not.toContain('Erstunterzeichner')
    }
    // The reduced record yields the same presenters.
    expect(presentersOf(reduced?.names)).toEqual(detail.presenters)
  })

  // The request keeps its date and result; the addressee goes, alone or behind „;".
  it('keeps no addressee of a request, and no text of an unread line', () => {
    const detail = assembleAnliegenDetail(root, content, { statements: null, support: null })
    expect(detail.course.committee?.statementRequests).toEqual([{ date: '2025-04-03', adopted: true }, { date: '2025-04-04', adopted: false }])
    expect(detail.course.unreadStages).toBe(1)
    expect(JSON.stringify(detail)).not.toContain('Mustername')
  })

  // The record as the cache keeps it.
  it('reduces the record before it is cached', () => {
    const reduced = reduceAnliegenContent(content)
    expect(JSON.stringify(reduced)).not.toContain('Antrag auf Einholung einer Stellungnahme von Beispielbehörde')
    expect(JSON.stringify(reduced?.names)).not.toContain('Mustername')
    // The reduced record reads the same course.
    expect(readAnliegenCourse(reduced, 'buergerinitiative')).toEqual(readAnliegenCourse(content, 'buergerinitiative'))
  })

  // The speakers' tables (08.12.2026): a member beside their page is named,
  // in the cached record and the answer; a cell without that link names
  // nobody, wherever the record goes next.
  it('keeps a speaker only by the /person/ gate, in the cached record and the answer', () => {
    // A placeholder of its own: the record keeps an unread line's text (above), never returns it.
    const SPEAKER_PLACEHOLDER = 'Rednerin Ohnemandat'
    const withDebate: AnliegenContent = {
      ...content,
      phase: [...(content.phase ?? []), { name: 'Plenarberatungen NR', stages: [
        { date: '24.09.2025', text: 'Wortmeldungen in der Debatte', reden: { rendertype: 'table', data: { rows: [
          ['<a href="/person/1" target="_blank">Abg. Rednerin (V)</a>', 'Pro', [{ sitzung_id: 40, fund_von: 12, url: '/dokument/XXVIII/NRSITZ/40/x.html#RU_1' }], { url: '/aktuelles/mediathek/XXVIII/NRSITZ/40?TS=1' }],
          [`${SPEAKER_PLACEHOLDER} (G)`, 'Contra', [], null],
          [`<a href="/gegenstand/XXVIII/BI/99">${SPEAKER_PLACEHOLDER}</a>`, 'Wortmeldung', [], null],
        ] } } },
      ] }],
    }
    const reduced = reduceAnliegenContent(withDebate)
    const detail = assembleAnliegenDetail(root, withDebate, { statements: null, support: null })
    expect(detail.debates[0]?.speeches.map((s) => s.name)).toEqual(['Abg. Rednerin', null, null])
    for (const text of [JSON.stringify(reduced), JSON.stringify(detail), JSON.stringify(assembleAnliegenDetail(root, reduced!, { statements: null, support: null }))]) {
      expect(text).toContain('Abg. Rednerin')
      expect(text).not.toContain(SPEAKER_PLACEHOLDER)
    }
    expect(JSON.stringify(detail)).not.toContain('Mustername')
  })
})

describe('Parliament’s topics', () => {
  const root: AnliegenRoot = { gp: 'XXVIII', kind: 'petition', inr: 13 }
  const raw = (topics: unknown): AnliegenContent => ({ ...fixture('XXVIII-PET-13'), topics })
  const bubbles = (labels: string[]) => ({ rendertype: 'bubbles', data: { title: '', bubbles: labels.map((label) => ({ label, link: `/suche?thema=${label}` })) } })

  it('carries the recorded labels into the detail, in Parliament’s order', () => {
    const detail = assembleAnliegenDetail(root, fixture('XXVIII-PET-13'), { statements: null, support: null })
    expect(detail.topics).toEqual(['Klima, Umwelt und Energie', 'Parlament und Demokratie', 'Verkehr und Infrastruktur'])
  })

  it('keeps the labels and drops the links before the record is cached, and reads the same from either', () => {
    const content = raw(bubbles(['Soziales', 'Bildung']))
    const reduced = reduceAnliegenContent(content)
    expect(JSON.stringify(reduced?.topics)).not.toContain('/suche')
    const counts = { statements: null, support: null }
    expect(assembleAnliegenDetail(root, reduced!, counts).topics).toEqual(['Soziales', 'Bildung'])
    expect(assembleAnliegenDetail(root, content, counts).topics).toEqual(['Soziales', 'Bildung'])
  })

  it('says „none yet“ for a record without the key and „unknown“ for a shape it does not know, before and after the cache', () => {
    const { topics: _, ...untagged } = fixture('XXVIII-PET-13')
    const counts = { statements: null, support: null }
    expect(assembleAnliegenDetail(root, untagged, counts).topics).toEqual([])
    expect(assembleAnliegenDetail(root, reduceAnliegenContent(untagged)!, counts).topics).toEqual([])
    const odd = raw({ rendertype: 'list', data: [] })
    expect(assembleAnliegenDetail(root, odd, counts)).not.toHaveProperty('topics')
    expect(assembleAnliegenDetail(root, reduceAnliegenContent(odd)!, counts)).not.toHaveProperty('topics')
  })
})

describe('anliegenIsFollowed', () => {
  // A Volksbegehren's page is true from GP XXII on (step 0: single-stage records
  // in GP X–XVIII, reports without a plenary step in GP XX–XXI).
  it('follows a Volksbegehren from GP XXII on and refuses the ones before', () => {
    expect(VOLKSBEGEHREN_FIRST_GP).toBe('XXII')
    expect(anliegenIsFollowed({ gp: 'XXII', kind: 'volksbegehren', inr: 206 })).toBe(true)
    expect(anliegenIsFollowed({ gp: 'XXVIII', kind: 'volksbegehren', inr: 98 })).toBe(true)
    expect(anliegenIsFollowed({ gp: 'XXI', kind: 'volksbegehren', inr: 1 })).toBe(false)
    expect(anliegenIsFollowed({ gp: 'XVI', kind: 'volksbegehren', inr: 607 })).toBe(false)
  })

  // Petitionen and Bürgerinitiativen of any period are followed.
  it('follows a Petition and a Bürgerinitiative of any period', () => {
    expect(anliegenIsFollowed({ gp: 'XX', kind: 'petition', inr: 1 })).toBe(true)
    expect(anliegenIsFollowed({ gp: 'XXV', kind: 'buergerinitiative', inr: 1 })).toBe(true)
  })
})
