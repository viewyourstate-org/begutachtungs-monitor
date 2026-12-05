/**
 * The Klub named where Parliament's record names it (05.12.2026,
 * docs/decisions/framing.md): the movers of an adopted Abänderungsantrag and
 * the Bundesrat's decision with its Klub vote. The decision stages are cut from the
 * records named at each case (GP XXVII/XXVIII, read 05.12.2026); a stage that
 * names Bundesräte has the names replaced by „…".
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { BundesratObjection, PlenaryAmendments } from '../shared/types'
import { findBundesratDecisions, type RawPhase } from '../server/utils/parliament/detailJson'
import { amendmentMoverClubsOf, amendmentOfUrl } from '../server/utils/parliament/vorlageDetailAssembly'
import { bundesratDecisionRowDe, plenaryAmendmentsRowDe } from '../app/utils/spine'

const brPlenary = (...stages: { date: string; text: string }[]): RawPhase[] => [
  { name: 'Plenarberatungen NR', stages: [{ date: '09.07.2025', text: '35. Sitzung des Nationalrates: Gesetzesvorschlag in dritter Lesung <b>angenommen</b><br>Dafür: ÖVP, SPÖ, NEOS, dagegen: FPÖ, GRÜNE' }] },
  { name: 'Plenarberatungen BR', stages: [{ date: '17.07.2025', text: '980. Sitzung: Debatte' }, ...stages] },
]

// XXVIII/I/129
const KEIN_EINSPRUCH_129 = { date: '17.07.2025', text: '980. Sitzung: Antrag, keinen Einspruch zu erheben, <b>angenommen</b><br>Dafür: ÖVP, SPÖ, NEOS, dagegen: FPÖ, GRÜNE' }
// XXVIII/I/656, a treaty: three stages, the third a second „keinen Einspruch"
const TREATY_656 = [
  { date: '26.11.2026', text: '998. Sitzung: Antrag, keinen Einspruch zu erheben, <b>angenommen</b><br>Dafür: ÖVP, SPÖ, GRÜNE, dagegen: FPÖ' },
  { date: '26.11.2026', text: '998. Sitzung: Antrag, Zustimmung in Angelegenheiten des selbständigen Wirkungsbereiches der Länder, <b>angenommen</b><br>Dafür: ÖVP, SPÖ, GRÜNE, dagegen: FPÖ' },
  { date: '26.11.2026', text: '998. Sitzung: Antrag, keinen Einspruch zu erheben: Erfüllungsvorbehalt, <b>angenommen</b><br>Dafür: ÖVP, SPÖ, GRÜNE, dagegen: FPÖ' },
]
// XXVIII/I/248
const EINSTIMMIG_248 = { date: '04.12.2025', text: '983. Sitzung: Antrag, keinen Einspruch zu erheben, <b>angenommen</b><br>Einstimmig' }
// XXVII/I/2082: rejected, then the eight weeks ran out
const ABGELEHNT_2082 = { date: '12.07.2023', text: '956. Sitzung: Antrag, keinen Einspruch zu erheben, <b>abgelehnt</b><br>Namentliche Abstimmung (abgegebene Stimmen: 58; 29 Ja-Stimmen, 29 Nein-Stimmen)' }
// XXVII/I/19: the members' motion beside the canonical stage, names cut
const MEMBERS_MOTION_19 = { date: '21.03.2020', text: '<a href="/gegenstand/BR/BRSITZ/904">904. Sitzung</a>: Antrag der Bundesräte <a href="/person/1">…</a> und <a href="/person/2">…</a>, keinen Einspruch zu erheben (<a href="/gegenstand/BR/GO-BR/1281">1281/GO-BR/2020</a>)<br><b>angenommen</b><br>Einhellig' }
const CANONICAL_19 = { date: '21.03.2020', text: '<a href="/gegenstand/BR/BRSITZ/904">904. Sitzung</a>: Antrag, keinen Einspruch zu erheben, <b>angenommen</b><br>Einhellig' }
// XXVII/I/1029 and XXVII/I/1043: „OF", the Bundesrat's members without a Klub, against and for
const OF_AGAINST_1029 = { date: '02.12.2021', text: '934. Sitzung: Antrag, keinen Einspruch zu erheben, <b>angenommen</b><br>Dafür: ÖVP, GRÜNE, dagegen: SPÖ, FPÖ, OF' }
const OF_FOR_1043 = { date: '21.10.2021', text: '931. Sitzung: Antrag, keinen Einspruch zu erheben, <b>angenommen</b><br>Dafür: ÖVP, FPÖ, GRÜNE, OF, dagegen: SPÖ' }
// XXVII/I/2608: every Klub for, only „OF" against, on two decisions
const OF_ALONE_2608 = [
  { date: '10.07.2024', text: '969. Sitzung: Antrag, keinen Einspruch zu erheben, <b>angenommen</b><br>Dafür: ÖVP, SPÖ, FPÖ, GRÜNE, dagegen: OF' },
  { date: '10.07.2024', text: '969. Sitzung: Antrag, Zustimmung zu Verfassungsgesetzen bzw. -bestimmungen, <b>angenommen</b><br>Dafür: ÖVP, SPÖ, FPÖ, GRÜNE, dagegen: OF' },
]
// XXVII/I/1847: the word with a remark that contradicts it — not the record's plain word
const EINSTIMMIG_REMARK_1847 = { date: '14.04.2023', text: '952. Sitzung: Antrag, keinen Einspruch zu erheben, <b>angenommen</b><br>Einstimmig (dafür: V, tlw. S, F, G, A; dagegen: tlw. S)' }
// XXVII/I/1043's line with a code nobody measured in place of one Klub (constructed from OF_FOR_1043)
const UNKNOWN_CODE = { date: '21.10.2021', text: '931. Sitzung: Antrag, keinen Einspruch zu erheben, <b>angenommen</b><br>Dafür: ÖVP, XY, GRÜNE, OF, dagegen: SPÖ' }

describe('findBundesratDecisions', () => {
  it('reads the decision and its Klub vote (XXVIII/I/129)', () => {
    expect(findBundesratDecisions(brPlenary(KEIN_EINSPRUCH_129))).toEqual([
      { kind: 'kein-einspruch', date: '2025-07-17', vote: { infavor: ['ÖVP', 'SPÖ', 'NEOS'], against: ['FPÖ', 'GRÜNE'] } },
    ])
  })

  it('reads each form once, in the record’s order (XXVIII/I/656)', () => {
    expect(findBundesratDecisions(brPlenary(...TREATY_656)).map((d) => d.kind)).toEqual(['kein-einspruch', 'zustimmung-laender'])
  })

  it('quotes the record’s own word „Einstimmig“, and „Einhellig“ as the same word (XXVIII/I/248, XXVII/I/19)', () => {
    expect(findBundesratDecisions(brPlenary(EINSTIMMIG_248))).toEqual([{ kind: 'kein-einspruch', date: '2025-12-04', vote: { einstimmig: true } }])
    expect(findBundesratDecisions(brPlenary(CANONICAL_19, MEMBERS_MOTION_19))).toEqual([{ kind: 'kein-einspruch', date: '2020-03-21', vote: { einstimmig: true } }])
  })

  it('keeps the decision without a vote where the stage records it otherwise', () => {
    expect(findBundesratDecisions(brPlenary(EINSTIMMIG_REMARK_1847))).toEqual([{ kind: 'kein-einspruch', date: '2023-04-14', vote: null }])
    // XXVII/I/1029's own words with „mehrstimmig"
    expect(findBundesratDecisions(brPlenary({ date: '02.12.2021', text: '934. Sitzung: Antrag, keinen Einspruch zu erheben, <b>angenommen</b><br>mehrstimmig' }))[0]?.vote).toBeNull()
  })

  it('keeps the members without a Klub („OF“) beside the Klub lists, on their side (XXVII/I/1029, /1043)', () => {
    expect(findBundesratDecisions(brPlenary(OF_AGAINST_1029))[0]?.vote).toEqual({ infavor: ['ÖVP', 'GRÜNE'], against: ['SPÖ', 'FPÖ'], withoutKlub: 'against' })
    expect(findBundesratDecisions(brPlenary(OF_FOR_1043))[0]?.vote).toEqual({ infavor: ['ÖVP', 'FPÖ', 'GRÜNE'], against: ['SPÖ'], withoutKlub: 'infavor' })
  })

  it('keeps no vote that also names a code nobody measured: one thing less, never a guess', () => {
    expect(findBundesratDecisions(brPlenary(UNKNOWN_CODE))[0]?.vote).toBeNull()
  })

  it('reads no rejected motion, no members’ motion, nothing outside the Bundesrat’s plenary phase', () => {
    expect(findBundesratDecisions(brPlenary(ABGELEHNT_2082))).toEqual([])
    expect(findBundesratDecisions(brPlenary(MEMBERS_MOTION_19))).toEqual([])
    expect(findBundesratDecisions([{ name: 'Plenarberatungen NR', stages: [KEIN_EINSPRUCH_129] }])).toEqual([])
    expect(findBundesratDecisions(null)).toEqual([])
  })

  it('reads none of the Einspruch: that is `findBundesratObjection`’s', () => {
    // XXVII/I/2455, 10.07.2024
    expect(findBundesratDecisions(brPlenary({ date: '10.07.2024', text: '969. Sitzung: Antrag, Einspruch zu erheben, <b>angenommen</b> <a href="/gegenstand/XXVII/I/2705">2705 d.B.</a><br>Einstimmig' }))).toEqual([])
  })
})

describe('bundesratDecisionRowDe', () => {
  const row = (...stages: { date: string; text: string }[]) =>
    bundesratDecisionRowDe({ bundesratDecisions: findBundesratDecisions(brPlenary(...stages)), bundesratObjection: null })

  it('says the decision and the vote in the third reading’s words', () => {
    expect(row(KEIN_EINSPRUCH_129)).toBe('Kein Einspruch, ÖVP, SPÖ und NEOS dafür, FPÖ und GRÜNE dagegen.')
    expect(row(...TREATY_656)).toBe(
      'Kein Einspruch, ÖVP, SPÖ und GRÜNE dafür, FPÖ dagegen; Zustimmung in Angelegenheiten des selbständigen Wirkungsbereichs der Länder erteilt, ÖVP, SPÖ und GRÜNE dafür, FPÖ dagegen.',
    )
  })

  it('says „alle Klubs dafür“ where a club list has nobody against, „einstimmig“ only where the record says so', () => {
    expect(row({ date: '17.07.2025', text: '980. Sitzung: Antrag, keinen Einspruch zu erheben, <b>angenommen</b><br>Dafür: ÖVP, SPÖ, NEOS, FPÖ, GRÜNE, dagegen: -' }))
      .toBe('Kein Einspruch, alle Klubs dafür.')
    expect(row(EINSTIMMIG_248)).toBe('Kein Einspruch, einstimmig.')
    expect(row(CANONICAL_19)).toBe('Kein Einspruch, einstimmig.')
    expect(row(EINSTIMMIG_REMARK_1847)).toBe('Kein Einspruch.')
  })

  it('names the members without a Klub as „Bundesräte ohne Klub“', () => {
    expect(row(OF_AGAINST_1029)).toBe('Kein Einspruch, ÖVP und GRÜNE dafür, SPÖ, FPÖ und Bundesräte ohne Klub dagegen.')
    expect(row(OF_FOR_1043)).toBe('Kein Einspruch, ÖVP, FPÖ, GRÜNE und Bundesräte ohne Klub dafür, SPÖ dagegen.')
    expect(row(...OF_ALONE_2608)).toBe(
      'Kein Einspruch, ÖVP, SPÖ, FPÖ und GRÜNE dafür, Bundesräte ohne Klub dagegen; Zustimmung zu Verfassungsbestimmungen erteilt, ÖVP, SPÖ, FPÖ und GRÜNE dafür, Bundesräte ohne Klub dagegen.',
    )
  })

  it('is null without a measured decision, and where an Einspruch stands', () => {
    expect(row(ABGELEHNT_2082)).toBeNull()
    const objection: BundesratObjection = { date: '2024-07-10', ebr: null, outcome: 'lapsed', decidedAt: null }
    expect(bundesratDecisionRowDe({ bundesratDecisions: findBundesratDecisions(brPlenary(KEIN_EINSPRUCH_129)), bundesratObjection: objection })).toBeNull()
    expect(bundesratDecisionRowDe({ bundesratDecisions: null })).toBeNull()
  })
})

describe('the movers of an adopted Abänderungsantrag', () => {
  const aa19 = JSON.parse(readFileSync(new URL('./fixtures/vorlage/XXVIII-AA-19.json', import.meta.url), 'utf8')).content

  it('names their Klubs off the motion’s own record (XXVIII/AA/19)', () => {
    expect(amendmentOfUrl('https://www.parlament.gv.at/gegenstand/XXVIII/AA/19')).toEqual({ gp: 'XXVIII', inr: 19 })
    expect(amendmentMoverClubsOf(aa19, { gp: 'XXVIII', inr: 19 })).toEqual(['ÖVP', 'SPÖ', 'NEOS'])
  })

  it('names none where the record is another item, or a code is unknown', () => {
    expect(amendmentMoverClubsOf(aa19, { gp: 'XXVIII', inr: 20 })).toBeNull()
    expect(amendmentMoverClubsOf(aa19, { gp: 'XXVII', inr: 19 })).toBeNull()
    expect(amendmentMoverClubsOf({ ...aa19, ityp: 'A' }, { gp: 'XXVIII', inr: 19 })).toBeNull()
    expect(amendmentMoverClubsOf({ ...aa19, names: [...aa19.names, { funktext: 'Eingebracht von', frak_code: 'A' }] }, { gp: 'XXVIII', inr: 19 })).toBeNull()
    expect(amendmentMoverClubsOf(null, { gp: 'XXVIII', inr: 19 })).toBeNull()
    expect(amendmentOfUrl('https://example.org/gegenstand/XXVIII/AA/19')).toBeNull()
  })
})

describe('plenaryAmendmentsRowDe', () => {
  const session = { label: '35. Sitzung des Nationalrates', url: 'https://www.parlament.gv.at/gegenstand/XXVIII/NRSITZ/35' }
  const motion = (nr: number, moverClubs?: string[] | null) => ({ label: `AA-${nr}`, url: `https://www.parlament.gv.at/gegenstand/XXVIII/AA/${nr}`, moverClubs })

  it('names one motion with its movers’ Klubs and the session (129 d.B. XXVIII)', () => {
    const row = plenaryAmendmentsRowDe({ session, amendments: [motion(19, ['ÖVP', 'SPÖ', 'NEOS'])] })
    expect(row?.text).toBe('Angenommen: Abänderungsantrag AA-19 von ÖVP, SPÖ und NEOS, 35. Sitzung des Nationalrates')
    expect(row?.parts.filter((p) => p.href).map((p) => p.text)).toEqual(['AA-19', '35. Sitzung des Nationalrates'])
  })

  it('joins several, and names a motion without Klubs where they could not be named', () => {
    const p: PlenaryAmendments = { session, amendments: [motion(19, ['ÖVP', 'SPÖ', 'NEOS']), motion(20, ['GRÜNE']), motion(21, null)] }
    expect(plenaryAmendmentsRowDe(p)?.text).toBe('Angenommen: Abänderungsanträge AA-19 von ÖVP, SPÖ und NEOS, AA-20 von GRÜNE und AA-21, 35. Sitzung des Nationalrates')
    expect(plenaryAmendmentsRowDe({ session: null, amendments: [motion(19), motion(20, ['FPÖ'])] })?.text).toBe('Angenommen: Abänderungsanträge AA-19 und AA-20 von FPÖ')
  })

  it('is null where none was adopted', () => {
    expect(plenaryAmendmentsRowDe({ session, amendments: [] })).toBeNull()
    expect(plenaryAmendmentsRowDe(null)).toBeNull()
  })
})
