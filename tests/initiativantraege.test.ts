/**
 * Step 3 of `docs/research/umsetzungsplan-weitere-wege.md` (14.11.2026):
 * every Initiativantrag — its state (`server/utils/parliament/antraege.ts`),
 * its row under „Alle Initiativanträge", and the row on an Antrag's page
 * that names the consulted draft whose text it carries (decision 9).
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { AntragRow, EnactmentInfo, VorlageDetail } from '../shared/types'
import { draftsCarriedBy } from '../shared/utils/motionPath'
import { ANTRAG_PATHS } from '../shared/utils/antragPathTable'
import { antragRow, compareRowsByFrist, vorlageRow } from '../shared/utils/draftOrder'
import { antragRowOf, classifyAntrag, compareAntragRows, needsReading, readAntragDetail, readAntragOutcome } from '../server/utils/parliament/antraege'
import { mapAntragRow } from '../server/utils/parliament/list101'
import { assembleVorlageDetail, type VorlageContent } from '../server/utils/parliament/vorlageDetailAssembly'
import { alsoCarriedDe, carriedDraftsDe, carriedSharesDe } from '../app/utils/itemKind'
import { listSeparatorDe } from '../app/utils/geltendeFassung'
import { houseOutcomeOf, stationFacts, vorlageStations, vorlageStatusDe } from '../app/utils/spine'
import { mergedDe, mergedWithCitation, mergedWithOf } from '../shared/utils/miterledigung'
import { entwurfFrameCredits, entwurfFrameView } from '../app/utils/entwurfFrame'
import { viewOfAntrag } from '../app/utils/entryView'
import {
  antragGapNotes,
  antragRowsOf,
  antragStationOf,
  type ArtView,
  ALL_ARTS,
  draftCountLineDe,
  draftFiltersFromQuery,
  draftRowsOf,
  draftUrlQuery,
  facetReasonsFor,
  viewAdmitsBundLaw,
  viewAdmitsDraft,
  viewAdmitsMinisterialentwurf,
  viewAdmitsOpenVorlage,
  withoutDraftRowsOf,
} from '../app/utils/draftFilters'

/** The drafts the measured table names for an Antrag (`draftsCarriedBy` over a period's table). */
const draftsOfTable = (gp: string, inr: number) => draftsCarriedBy(ANTRAG_PATHS[gp] ?? {}, gp, 'initiativantrag', inr)
/** A frame row as it reads: the links joined as the component joins them. */
const text = (l: { before: string; links: { label: string }[]; after: string }) => `${l.before}${l.links.map((k, i) => `${listSeparatorDe(i, l.links.length)}${k.label}`).join('')}${l.after}`
/** The frame row as it reads: its sentences, one after the other. */
const row = (d: Parameters<typeof carriedDraftsDe>[0]) => carriedDraftsDe(d)!.view.sentences.map(text).join(' ')
/** The rail's Begutachtung station of a motion: its state, the line that names the drafts it carries whole, and where each links. */
const railDrafts = (d: Parameters<typeof vorlageStations>[0]) => {
  const station = vorlageStations(d)[0]!
  const line = station.followUp
  return { state: station.state, text: line ? text(line) : null, hrefs: line?.links.map((l) => l.href) ?? [] }
}

describe('readAntragOutcome — Parliament’s prose, read for the end it names', () => {
  it('tells a rejection from a withdrawal and a Miterledigung (GP XXVII, read 14.11.2026)', () => {
    expect(readAntragOutcome('Gesetzesantrag abgelehnt (<a href="/gegenstand/XXVII/I/123">123 d.B.</a>)')).toBe('rejected')
    expect(readAntragOutcome('135. Sitzung des Nationalrates: Gesetzesvorschlag in zweiter Lesung abgelehnt Abgelehnt (…)')).toBe('rejected')
    expect(readAntragOutcome('Zurückgezogen')).toBe('withdrawn')
    expect(readAntragOutcome('Verfassungsausschuss: Miterledigt mit Bericht <a href="/x">1637 d.B.</a>')).toBe('merged')
    expect(readAntragOutcome('Auf der Tagesordnung der 249. Sitzung des Nationalrates<br>Miterledigung')).toBe('merged')
  })
  it('never turns a Beschluss into a rejection', () => {
    expect(readAntragOutcome('Beschlossen im Bundesrat 6/BNR<br>Beschlossen im Nationalrat 6/BNR, Dafür: …, dagegen: …')).toBe('decided')
  })
  it('names nothing while the house still has it', () => {
    expect(readAntragOutcome('Zugewiesen an: Verfassungsausschuss, Beratungen noch nicht aufgenommen')).toBeNull()
    expect(readAntragOutcome(null)).toBeNull()
  })
  it('reads the flag as `isFilingOpen` does', () => {
    expect(readAntragDetail({ statementsstate: '1', status: { description: 'Zugewiesen an: …' } })).toEqual({ filingOpen: true, outcome: null, mergedWith: null })
    expect(readAntragDetail({ statementsstate: '9 Begutachtung erst ab 1.8.2021 bei dem Doktyp "A" möglich' })).toEqual({ filingOpen: false, outcome: null, mergedWith: null })
  })
})

describe('classifyAntrag', () => {
  const pending = { status: '2', voteCarried: false }
  it('says „open" only on the item’s own flag in the running period', () => {
    expect(classifyAntrag(pending, { running: true, promulgated: false, reading: { filingOpen: true, outcome: null, mergedWith: null } })).toBe('open')
    expect(classifyAntrag(pending, { running: true, promulgated: false, reading: { filingOpen: false, outcome: null, mergedWith: null } })).toBe('pending')
    expect(classifyAntrag(pending, { running: true, promulgated: false })).toBe('pending-unverified')
  })
  it('keeps an Antrag at the Bundesrat open while its flag is (status 4, § 23b GOG-NR)', () => {
    expect(classifyAntrag({ status: '4', voteCarried: true }, { running: true, promulgated: false, reading: { filingOpen: true, outcome: null, mergedWith: null } })).toBe('open')
    expect(classifyAntrag({ status: '4', voteCarried: true }, { running: true, promulgated: false, reading: { filingOpen: false, outcome: null, mergedWith: null } })).toBe('decided')
  })
  it('lets a found Kundmachung win', () => {
    expect(classifyAntrag({ status: '5', voteCarried: true }, { running: false, promulgated: true })).toBe('promulgated')
  })
  it('reads an erledigtes Antrag without a carried vote by its record, else as „erledigt"', () => {
    const done = { status: '5', voteCarried: false }
    expect(classifyAntrag(done, { running: true, promulgated: false, reading: { filingOpen: false, outcome: 'rejected', mergedWith: null } })).toBe('rejected')
    expect(classifyAntrag(done, { running: false, promulgated: false, reading: { filingOpen: false, outcome: 'merged', mergedWith: null } })).toBe('merged')
    expect(classifyAntrag(done, { running: false, promulgated: false })).toBe('ended')
  })
  it('lets one still in the house lapse with its period — and a failed second reading stays a rejection', () => {
    expect(classifyAntrag(pending, { running: false, promulgated: false })).toBe('lapsed')
    expect(classifyAntrag({ status: '4', voteCarried: false }, { running: false, promulgated: false, reading: { filingOpen: false, outcome: null, mergedWith: null } })).toBe('lapsed')
    expect(classifyAntrag({ status: '4', voteCarried: false }, { running: false, promulgated: false, reading: { filingOpen: false, outcome: 'rejected', mergedWith: null } })).toBe('rejected')
  })
  it('reads a record only where the row cannot answer', () => {
    expect(needsReading(pending, true, false)).toBe(true)
    expect(needsReading(pending, false, false)).toBe(false)
    expect(needsReading({ status: '5', voteCarried: true }, true, false)).toBe(false)
    expect(needsReading({ status: '5', voteCarried: false }, false, false)).toBe(true)
    expect(needsReading({ status: '5', voteCarried: false }, false, true)).toBe(false)
  })
})

describe('the Antrag row of list 101', () => {
  const ROW = ['XXVIII', 'A', '497', null, '15.10.2025', 'A', 'Fortpflanzungsmedizingesetz, Änderung (GRÜNE)', '497/A', '20251015', '02', '2', 'A', 'N', 'Selbständiger Antrag', '/gegenstand/XXVIII/A/497', null, '2025-10-15T00:00:00', 'ANTR', 'SELBST', '', '["5672"]', '["GRÜNE"]', '[]', '[]', '[]', '', 1, 497, 'XXVIII', 'NR', null, null, null, null, null, null]
  it('carries whether the third reading carried, and no club', () => {
    expect(mapAntragRow(ROW)).toMatchObject({ inr: 497, status: '2', voteCarried: false, title: 'Fortpflanzungsmedizingesetz, Änderung' })
    const voted = [...ROW]
    voted[31] = '1'
    expect(mapAntragRow(voted).voteCarried).toBe(true)
  })
  it('keeps the Kundmachung in Parliament’s spelling, and only on a promulgated row', () => {
    const row = mapAntragRow(ROW)
    expect(antragRowOf(row, 'promulgated', { nummer: 'BGBl. I Nr. 6/2025', datum: '2025-03-01' }, undefined, { count: 0, state: 'ok' }).bgbl).toEqual({ number: 'Bundesgesetzblatt I Nr. 6/2025', date: '2025-03-01' })
    expect(antragRowOf(row, 'decided', { nummer: 'BGBl. I Nr. 6/2025', datum: '2025-03-01' }, undefined, { count: 0, state: 'ok' }).bgbl).toBeNull()
  })
  it('sorts by participation, then by date — never by outcome', () => {
    const r = (state: AntragRow['state'], date: string, inr: number) => ({ state, date, inr })
    const sorted = [r('rejected', '2026-01-01', 1), r('open', '2025-01-01', 2), r('promulgated', '2025-06-01', 3), r('open', '2025-05-01', 4)].sort(compareAntragRows)
    expect(sorted.map((x) => x.inr)).toEqual([4, 2, 1, 3])
  })
})

function antrag(overrides: Partial<AntragRow> = {}): AntragRow {
  return { kind: 'initiativantrag', gp: 'XXVIII', inr: 497, citation: '497/A', title: 'Fortpflanzungsmedizingesetz, Änderung', date: '2025-10-15', parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/A/497', state: 'open', bgbl: null, mergedWith: null, statementCount: 0, statementCountState: 'ok', moverClubs: ['GRÜNE'], ...overrides }
}

describe('viewOfAntrag — a row under „Alle Initiativanträge"', () => {
  it('is loud only on its own flag, and dates itself by the Einlangen', () => {
    expect(viewOfAntrag(antrag()).state).toEqual({ label: 'Stellungnahme möglich', detail: 'eingebracht am 15.10.2025', tone: 'neutral', actionable: true })
    expect(viewOfAntrag(antrag({ state: 'pending-unverified', kind: 'initiativantrag' as const })).state).toMatchObject({ label: 'Im Nationalrat in Behandlung', actionable: false })
  })
  it('names each end in one label', () => {
    expect(viewOfAntrag(antrag({ state: 'rejected', kind: 'initiativantrag' as const })).state.label).toBe('Im Nationalrat abgelehnt')
    expect(viewOfAntrag(antrag({ state: 'lapsed', kind: 'initiativantrag' as const })).state.label).toBe('Ohne Beschluss – Gesetzgebungsperiode beendet')
    expect(viewOfAntrag(antrag({ state: 'merged', kind: 'initiativantrag' as const })).state.label).toBe('Miterledigt')
    expect(viewOfAntrag(antrag({ state: 'promulgated', bgbl: { number: 'Bundesgesetzblatt I Nr. 6/2025', date: '2025-03-01' } })).state).toMatchObject({ label: 'Kundgemacht', detail: 'BGBl. I Nr. 6/2025', day: '01.03.2025' })
  })
  it('never says „ohne Begutachtung", names no club and links its own page', () => {
    const v = viewOfAntrag(antrag())
    expect(v.note).toBeNull()
    expect(v.ministry).toBeNull()
    expect(v.to).toBe('/bund/antraege/XXVIII/497')
    expect(v.kindLabel).toBe('Initiativantrag')
  })
  it('counts its Stellungnahmen, and says why where it cannot (15.12.2026)', () => {
    expect(viewOfAntrag(antrag({ statementCount: 466 })).participation).toEqual({ kind: 'count', count: 466, whose: 'an den Nationalrat' })
    expect(viewOfAntrag(antrag({ statementCount: 0 })).participation).toEqual({ kind: 'count', count: 0, whose: 'an den Nationalrat' })
    // A period too large for one read: the cell claims nothing, the list says why once.
    expect(viewOfAntrag(antrag({ statementCount: null, statementCountState: 'tooMany' })).participation).toEqual({ kind: 'unasked' })
    // A read that failed is never a 0.
    expect(viewOfAntrag(antrag({ statementCount: null, statementCountState: 'failed' })).participation).toEqual({ kind: 'unavailable' })
  })
  it('carries its topics, none where unknown (15.12.2026)', () => {
    expect(viewOfAntrag(antrag({ topics: ['Bildung'] })).topics).toEqual(['Bildung'])
    expect(viewOfAntrag(antrag()).topics).toEqual([])
  })
  it('sorts an open Antrag as an open Vorlage: by its Einlangen, never ahead for being open (16.11.2026)', () => {
    const open = antragRow(antrag())
    const closed = antragRow(antrag({ inr: 1, state: 'rejected', date: '2026-01-01' }))
    // The closed one came in later, so it stands first.
    expect([open, closed].sort((a, b) => compareRowsByFrist(a, b))[0]).toBe(closed)
    // Beside an open Vorlage the dates decide, not the kind.
    const vorlage = vorlageRow({ kind: 'regierungsvorlage', citation: '711 d.B.', title: 'X', date: '2026-11-11', parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/711', statementCount: 0, consultation: { kind: 'unknown' } })
    expect([open, vorlage].sort((a, b) => compareRowsByFrist(a, b))[0]).toBe(vorlage)
  })
})

/* „Eingebracht von: Klubs" with „Entwurf" all: the old „Alle Initiativanträge" (18.12.2026). */
const IA: ArtView = { norm: '', begutachtung: '', weg: ['klubs'] }

describe('the chip „Initiativantrag" (the option „Alle Initiativanträge" until 18.12.2026)', () => {
  it('round-trips through the URL as `wer=klubs`, and reads the old `art=initiativantraege` as it', () => {
    expect(draftFiltersFromQuery({ wer: 'klubs' }).weg).toEqual(['klubs'])
    expect(draftUrlQuery(draftFiltersFromQuery({ art: 'initiativantraege' }))).toEqual({ wer: 'klubs' })
    // A mismatched old pair as the old select read it: „Alle ohne Entwurf", „Alle mit Entwurf".
    expect(draftUrlQuery(draftFiltersFromQuery({ art: 'initiativantraege', begutachtung: 'ohne' }))).toEqual({ begutachtung: 'ohne' })
    expect(draftUrlQuery(draftFiltersFromQuery({ art: 'initiativantraege', begutachtung: 'mit' }))).toEqual({ begutachtung: 'mit' })
  })
  it('stands in the default list in every state, and under the chip (18.12.2026: the full set)', () => {
    expect(antragRowsOf(ALL_ARTS, 'initiativantrag')).toBe(true)
    expect(antragRowsOf(IA, 'initiativantrag')).toBe(true)
    expect(antragRowsOf({ ...ALL_ARTS, norm: 'gesetz' }, 'initiativantrag')).toBe(true)
    // Never beside „Entwurf": under „Ohne Entwurf" only as its law (`joinAntragLaws`), under „Mit Entwurf" none.
    expect(antragRowsOf({ ...IA, begutachtung: 'mit' }, 'initiativantrag')).toBe(false)
    expect(antragRowsOf({ ...ALL_ARTS, begutachtung: 'ohne' }, 'initiativantrag')).toBe(false)
    // Another route ticked alone holds none; a norm that is no law none.
    expect(antragRowsOf({ ...ALL_ARTS, weg: ['ausschuesse'] }, 'initiativantrag')).toBe(false)
    expect(antragRowsOf({ ...ALL_ARTS, norm: 'verordnung' }, 'initiativantrag')).toBe(false)
  })
  it('holds the Antrag rows and the drafts whose row names their Antrag — nothing else', () => {
    expect(draftRowsOf(IA)).toEqual({ me: true, ris: false, laender: false })
    expect(viewAdmitsMinisterialentwurf(IA, { active: false, chain: { motionCitation: '1065/A', rvCitation: null } })).toBe(true)
    expect(viewAdmitsMinisterialentwurf(IA, { active: false, chain: null })).toBe(false)
    // Under a Klub set the draft's row stands by its Antrag's Klubs (round 6), never where they are not known.
    expect(viewAdmitsMinisterialentwurf(IA, { active: false, chain: { motionCitation: '1065/A', rvCitation: null } }, 'NEOS,ÖVP,SPÖ')).toBe(false)
    expect(viewAdmitsMinisterialentwurf(IA, { active: false, chain: { motionCitation: '1065/A', rvCitation: null, motionClubs: ['NEOS', 'ÖVP', 'SPÖ'] } }, 'NEOS,ÖVP,SPÖ')).toBe(true)
    expect(viewAdmitsDraft(IA, 'gesetz')).toBe(false)
    expect(viewAdmitsOpenVorlage(IA, 'none')).toBe(false)
    // Its law is admitted, and its row is the Antrag's (`joinAntragLaws`).
    expect(viewAdmitsBundLaw(IA, 'antrag')).toBe(true)
    expect(withoutDraftRowsOf(IA)).toMatchObject({ vorlagen: false, bundLaws: true })
  })
  it('stands on a list of the Länder wherever a law carries its route (18.12.2026), not for a draft', () => {
    expect(facetReasonsFor({ bund: false, landsApply: true, ohneLandsApply: true, routeLandsApply: true }, {}, '').weg.klubs).toBeNull()
    expect(facetReasonsFor({ bund: false, landsApply: true, ohneLandsApply: true, routeLandsApply: true }, {}, 'ohne').weg.klubs).toBeNull()
    expect(facetReasonsFor({ bund: false, landsApply: true, ohneLandsApply: true, routeLandsApply: true }, {}, 'mit').weg.klubs).toBe('bei Entwürfen der Länder nicht erfasst')
    expect(facetReasonsFor({ bund: true, landsApply: false, ohneLandsApply: false }, {}, '').weg.klubs).toBeUndefined()
  })
  it('puts each state at its station', () => {
    // Parlament from its Einlangen, as /wege draws a motion's path (16.11.2026).
    expect(antragStationOf('open')).toBe('parlament')
    expect(antragStationOf('pending')).toBe('parlament')
    expect(antragStationOf('pending-unverified')).toBe('parlament')
    expect(antragStationOf('promulgated')).toBe('bgbl')
    expect(antragStationOf('rejected')).toBe('parlament')
  })
  it('counts them in a term of their own, and says a gap instead of a zero', () => {
    const base = { me: 6, vorlagen: [], ris: null, laterStationsOnly: false, view: IA }
    expect(draftCountLineDe({ ...base, antraege: 177 }).shown).toBe('6 Gesetzesentwürfe · 177 Initiativanträge')
    expect(draftCountLineDe({ ...base, me: 0, antraege: 'pending' })).toEqual({ shown: '', pending: 'Die Initiativanträge werden noch geladen.' })
    expect(draftCountLineDe({ ...base, antraege: 'failed' }).shown).toBe('6 Gesetzesentwürfe · die Initiativanträge sind gerade nicht abrufbar')
    expect(draftCountLineDe({ ...base, me: 0, antraege: 0 }).shown).toBe('0 Initiativanträge')
  })
  it('states each gap in a sentence of its own', () => {
    expect(antragGapNotes({ bgblUnread: false, items: [{ state: 'open', kind: 'initiativantrag' as const }] }, ['initiativantrag'])).toEqual([])
    expect(antragGapNotes({ bgblUnread: true, items: [{ state: 'pending-unverified', kind: 'initiativantrag' as const }, { state: 'pending-unverified', kind: 'initiativantrag' as const }] }, ['initiativantrag'])).toEqual([
      'Gerade nicht abrufbar: ob ein Antrag kundgemacht ist.',
      'Gerade nicht abrufbar: ob eine Stellungnahme möglich ist, bei 2 Initiativanträgen.',
    ])
  })
  it('says once why the rows carry no count of Stellungnahmen (15.12.2026)', () => {
    expect(antragGapNotes({ bgblUnread: false, statementCounts: 'ok', items: [{ state: 'open', kind: 'initiativantrag' as const }] }, ['initiativantrag'])).toEqual([])
    expect(antragGapNotes({ bgblUnread: false, statementCounts: 'failed', items: [{ state: 'open', kind: 'initiativantrag' as const }] }, ['initiativantrag'])).toEqual([
      'Gerade nicht abrufbar: wie viele Stellungnahmen zu den Initiativanträgen eingelangt sind.',
    ])
    expect(antragGapNotes({ bgblUnread: false, statementCounts: 'tooMany', items: [{ state: 'decided', kind: 'initiativantrag' as const }] }, ['initiativantrag'])).toEqual([
      'Nicht im Monitor: die Zahl der Stellungnahmen je Initiativantrag in dieser Gesetzgebungsperiode. Für eine Abfrage sind es zu viele Stellungnahmen; die Seite jedes Antrags nennt die Zahl.',
    ])
  })
  it('says a period before the Bundesgesetzblatt in RIS cannot be checked — never „gerade"', () => {
    const coversFrom = '2004-01-01'
    expect(antragGapNotes({ gp: 'XXI', coversFrom, bgblUnread: false, items: [{ state: 'decided', kind: 'initiativantrag' as const }] }, ['initiativantrag'])).toEqual([
      'Nicht veröffentlicht: Das Bundesgesetzblatt dieser Gesetzgebungsperiode steht nicht im RIS; ob der Antrag kundgemacht wurde, lässt sich deshalb nicht prüfen.',
    ])
    expect(antragGapNotes({ gp: 'XXII', coversFrom, bgblUnread: false, items: [] }, ['initiativantrag'])).toEqual([
      'Nicht veröffentlicht: Das Bundesgesetzblatt steht im RIS erst ab 2004; ob ein Initiativantrag vor dem 01.01.2004 kundgemacht wurde, lässt sich deshalb nicht prüfen.',
    ])
    expect(antragGapNotes({ gp: 'XXIII', coversFrom, bgblUnread: false, items: [] }, ['initiativantrag'])).toEqual([])
  })
})

function record(name: string): VorlageContent {
  return JSON.parse(readFileSync(new URL(`./fixtures/vorlage/${name}.json`, import.meta.url), 'utf8')).content
}

function enactment(): EnactmentInfo {
  return {
    rvCitation: '372/A', rvUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/A/372', rvTextUrl: null, rvDate: '2025-07-09', furtherRv: [],
    bgblNumber: 'Bundesgesetzblatt I Nr. 56/2025', bgblRisUrl: null, amendedIn: [], committeeReport: null, plenaryAmendments: null,
    houseStatus: '5', houseStatusText: 'Beschlossen im Bundesrat', vote: null, filingOpen: false, rvGpEnded: false, notPromulgated: null, successor: null,
  }
}

/* An Antrag's page record, renumbered: the fixture is 372/A, the cases are
 * the table's 72/A (XXVIII, a part of 6/ME) and 2173/A (XXVII, all of 164/ME). */
function antragDetail(gp: string, inr: number): VorlageDetail {
  return {
    ...assembleVorlageDetail({ root: { gp: 'XXVIII', ityp: 'A', inr: 372 }, content: record('XXVIII-A-372'), enactment: enactment(), currentGp: 'XXVIII', withoutBegutachtung: false }),
    gp,
    inr,
    withoutBegutachtung: false,
    committeeConsultation: null,
    // What the server reads off the motion routes (`draftsCarriedBy`); for a
    // measured period, the table.
    carriedDrafts: draftsOfTable(gp, inr),
  }
}

describe('an Antrag that carries a consulted draft’s text (decision 9)', () => {
  it('finds the drafts from the Antrag', () => {
    expect(draftsOfTable('XXVIII', 72)).toMatchObject([{ gp: 'XXVIII', inr: 6 }])
    expect(draftsOfTable('XXVII', 2173)).toMatchObject([{ gp: 'XXVII', inr: 164 }])
    expect(draftsOfTable('XXVIII', 497)).toEqual([])
    // 2586/A joined the Tierschutz and the Tiertransport draft (05.12.2026).
    expect(draftsOfTable('XXVII', 2586).map((d) => d.inr)).toEqual([198, 200])
  })
  it('words the row by the match', () => {
    const full = carriedDraftsDe(antragDetail('XXVII', 2173))!
    expect(full.whole).toEqual(['164/ME'])
    expect(row(antragDetail('XXVII', 2173))).toBe('Der Text dieses Antrags ist der des Ministerialentwurfs 164/ME, der begutachtet wurde.')
    expect(full.view.sentences[0]!.links.map((l) => l.href)).toEqual(['/bund/entwuerfe/XXVII/164'])
    expect(carriedDraftsDe(antragDetail('XXVIII', 72))!.whole).toEqual([])
    expect(row(antragDetail('XXVIII', 72))).toBe('Ein Teil dieses Antrags steht wörtlich im Ministerialentwurf 6/ME.')
    expect(carriedDraftsDe(antragDetail('XXVIII', 497))).toBeNull()
  })
  it('names every draft a motion joined, each linked', () => {
    const both = carriedDraftsDe(antragDetail('XXVII', 2586))!
    expect(both.whole).toEqual(['198/ME', '200/ME'])
    expect(row(antragDetail('XXVII', 2586))).toBe('Dieser Antrag enthält die Texte der Ministerialentwürfe 198/ME und 200/ME, die begutachtet wurden.')
    expect(both.view.sentences[0]!.links.map((l) => l.href)).toEqual(['/bund/entwuerfe/XXVII/198', '/bund/entwuerfe/XXVII/200'])
    expect(railDrafts(antragDetail('XXVII', 2586))).toEqual({ state: 'done', text: 'Ministerialentwürfe 198/ME und 200/ME', hrefs: ['/bund/entwuerfe/XXVII/198#begutachtung', '/bund/entwuerfe/XXVII/200#begutachtung'] })
    expect(entwurfFrameView({ carried: both.view }).facts[0]).toEqual({ key: 'begutachtet', title: 'Ministerialentwürfe' })
    const credits = entwurfFrameCredits({ carried: both.view }, entwurfFrameView({ carried: both.view }))
    expect(credits.items).toContain('Ministerialentwürfe über den Wortlaut zugeordnet, das Parlament verweist nicht darauf')
    // The method behind the credit says how much of each draft stands in the motion.
    expect(credits.methods).toContain('antrag-zuordnung')
    expect(carriedSharesDe(carriedDraftsDe(antragDetail('XXVI', 970))!.view.shares)).toMatch(/^Von 155\/ME stehen \d+\s%, von 158\/ME \d+\s% und von 159\/ME \d+\s% des Entwurfstexts wörtlich im Antrag\.$/)
    expect(carriedSharesDe(carriedDraftsDe(antragDetail('XXVII', 2173))!.view.shares)).toMatch(/^\d+\s% des Entwurfstexts stehen wörtlich im Antrag\.$/)
    expect(row(antragDetail('XXVI', 970))).toBe('Dieser Antrag enthält die Texte der Ministerialentwürfe 155/ME, 158/ME und 159/ME, die begutachtet wurden.')
  })
  it('says of drafts carried whole and of drafts carried in part each its own sentence, so a part never weakens the whole', () => {
    const d = antragDetail('XXVII', 2586)
    const partOf = (x: NonNullable<typeof d.carriedDrafts>[number]) => ({ ...x, path: { ...x.path, draftShare: 0.4 } })
    const mixed = { ...d, carriedDrafts: d.carriedDrafts!.map((x, i) => (i ? partOf(x) : x)) }
    expect(carriedDraftsDe(mixed)!.whole).toEqual(['198/ME'])
    expect(row(mixed)).toBe('Dieser Antrag enthält den Text des Ministerialentwurfs 198/ME, der begutachtet wurde. Ein Teil dieses Antrags steht wörtlich im Ministerialentwurf 200/ME.')
    expect(railDrafts(mixed)).toEqual({ state: 'done', text: 'Ministerialentwurf 198/ME', hrefs: ['/bund/entwuerfe/XXVII/198#begutachtung'] })
    const parts = { ...d, carriedDrafts: d.carriedDrafts!.map(partOf) }
    expect(row(parts)).toBe('Teile dieses Antrags stehen wörtlich in den Ministerialentwürfen 198/ME und 200/ME.')
    expect(vorlageStations(parts)[0]).toMatchObject({ trail: 'unknown', facts: ['nicht feststellbar', 'für den Antrag als Ganzes'] })
  })
  it('gives, for a draft the motion holds only a part of, the share the match rests on: the Antrag’s', () => {
    const nbsp = (t: string) => t.replace(/\s%/g, ' %')
    expect(nbsp(carriedSharesDe(carriedDraftsDe(antragDetail('XXVI', 872))!.view.shares)))
      .toBe('Der Antrag steht zu 87 % wörtlich im Ministerialentwurf 146/ME, umfasst aber nur einen Teil davon (10 % des Entwurfstexts).')
    const mixed = [
      { citation: '198/ME', draftShare: 1, motionShare: 0.6, whole: true },
      { citation: '200/ME', draftShare: 0.3, motionShare: 0.7, whole: false },
    ]
    expect(nbsp(carriedSharesDe(mixed))).toBe('Von 198/ME stehen 100 % des Entwurfstexts wörtlich im Antrag. ' +
      'Der Antrag steht zu 70 % wörtlich im Ministerialentwurf 200/ME, umfasst aber nur einen Teil davon (30 % des Entwurfstexts).')
  })
  it('names, on a draft’s page, the other drafts its motion carries, in place of „weitere Änderungen"', () => {
    const two = alsoCarriedDe('Gewaltschutzgesetz 2019', [{ gp: 'XXVI', inr: 155 }, { gp: 'XXVI', inr: 159 }])!
    expect(text(two)).toBe('Der Antrag („Gewaltschutzgesetz 2019“) enthält auch die Ministerialentwürfe 155/ME und 159/ME, die ebenfalls begutachtet wurden.')
    expect(two.links.map((l) => l.href)).toEqual(['/bund/entwuerfe/XXVI/155', '/bund/entwuerfe/XXVI/159'])
    expect(text(alsoCarriedDe('Tierschutzgesetz, Tiertransportgesetz, Änderung', [{ gp: 'XXVII', inr: 198 }])!))
      .toBe('Der Antrag („Tierschutzgesetz, Tiertransportgesetz, Änderung“) enthält auch den Ministerialentwurf 198/ME, der ebenfalls begutachtet wurde.')
    expect(alsoCarriedDe('x', [])).toBeNull()
  })
  /* 04.12.2026: the committee's own motion that carried 129/ME XXVIII
   * (684 d.B., matched live): its page names the draft as an Antrag's does. */
  it('words a committee motion’s row as an Antrag’s', () => {
    const path = { motion: { citation: '684 d.B.', inr: 684, title: 'Zeitungszustellungs-Förderungsgesetz', einlangen: '2026-11-05', bgblNumber: 'Bundesgesetzblatt I Nr. 108/2026' }, draftShare: 0.63, motionShare: 0.52, duringFrist: false, route: 'ausschussantrag' as const }
    const committee = { ...antragDetail('XXVIII', 684), itemKind: 'ausschussantrag' as const, carriedDrafts: [{ gp: 'XXVIII', inr: 129, path }] }
    expect(row(committee)).toBe('Der Text dieses Antrags ist der des Ministerialentwurfs 129/ME, der begutachtet wurde.')
    expect(carriedDraftsDe({ ...committee, carriedDrafts: [] })).toBeNull()
    expect(carriedDraftsDe({ ...committee, itemKind: 'regierungsvorlage' })).toBeNull()
    // The motion's own text outranks its parent: 684 d.B. relates to
    // 1162/A, which carries 123/ME, and carries 129/ME itself.
    const parent = { gp: 'XXVIII', ityp: 'A' as const, inr: 1162, citation: '1162/A', title: 'Qualitäts-Journalismus-Förderungs-Gesetz, Änderung', kind: 'initiativantrag' as const, path: '/bund/entwuerfe/XXVIII/initiativantrag/1162', consultedDraft: { gp: 'XXVIII', inr: 123, path: '/bund/entwuerfe/XXVIII/123' } }
    expect(railDrafts({ ...committee, relatedItems: [parent] })).toEqual({ state: 'done', text: 'Ministerialentwurf 129/ME', hrefs: ['/bund/entwuerfe/XXVIII/129#begutachtung'] })
  })
  it('shows the draft’s Begutachtung as reached only where the Antrag carries the draft', () => {
    expect(railDrafts(antragDetail('XXVII', 2173))).toEqual({ state: 'done', text: 'Ministerialentwurf 164/ME', hrefs: ['/bund/entwuerfe/XXVII/164#begutachtung'] })
    expect(vorlageStations(antragDetail('XXVIII', 72))[0]).toMatchObject({ state: 'never', trail: 'unknown', facts: ['nicht feststellbar', 'für den Antrag als Ganzes'] })
    // The sentence naming the draft is the frame's row, once: the station
    // links each draft by its number alone (22.12.2026), and a part names none.
    expect(vorlageStations(antragDetail('XXVIII', 72))[0]!.followUp).toBeUndefined()
    expect(vorlageStations(antragDetail('XXVII', 2173))[0]!.facts).toEqual([])
  })
  it('opens the frame with the row, and credits the match by wording', () => {
    const carried = carriedDraftsDe(antragDetail('XXVII', 2173))!.view
    const view = entwurfFrameView({ carried })
    expect(view.facts[0]).toEqual({ key: 'begutachtet', title: 'Ministerialentwurf' })
    expect(entwurfFrameCredits({ carried }, view).items).toContain('Ministerialentwurf über den Wortlaut zugeordnet, das Parlament verweist nicht darauf')
  })
})

describe('a Miterledigung is neither a decision nor a lapse (14.11.2026)', () => {
  // Parliament's wording, read 14.11.2026: the committee's form (XXVII/34/A,
  // XXVI/496) and the plenary's (XXVII/60/A).
  const COMMITTEE = 'Verfassungsausschuss: Miterledigt mit Bericht <a href="/gegenstand/XXVII/I/1637">1637 d.B.</a>'
  const PLENARY = 'Auf der Tagesordnung der <a href="/gegenstand/XXVII/NRSITZ/249">249. Sitzung des Nationalrates</a><br>Miterledigung'
  it('reads the item it went with, where the record names one', () => {
    expect(mergedWithCitation(COMMITTEE)).toBe('1637 d.B.')
    expect(mergedWithCitation('Miterledigt mit Bericht 565 d.B.')).toBe('565 d.B.')
    expect(mergedWithCitation(PLENARY)).toBeNull()
    expect(mergedDe('565 d.B.')).toBe('Mit 565 d.B. miterledigt')
    expect(mergedDe(null)).toBe('Miterledigt')
  })
  it('falls back to the Verlauf where the status names the plenary only (XXVI/496)', () => {
    const status = 'Auf der Tagesordnung der <a href="/gegenstand/XXVI/NRSITZ/72">72. Sitzung des Nationalrates</a> Miterledigung'
    const phases = [{ stages: [
      { text: 'Ausschuss für Wirtschaft, Industrie und Energie: Miterledigt mit Bericht <a href="/gegenstand/XXVI/I/565">565 d.B.</a>' },
      { text: status },
    ] }]
    expect(mergedWithOf(status, phases)).toBe('565 d.B.')
    expect(mergedWithOf('Zugewiesen an: Verfassungsausschuss', phases)).toBeNull()
    expect(readAntragDetail({ statementsstate: '0', status: { description: status }, phase: phases }).mergedWith).toBe('565 d.B.')
  })
  it('is its own house outcome, ahead of every other word', () => {
    expect(houseOutcomeOf('5', COMMITTEE)).toBe('merged')
    expect(houseOutcomeOf('5', PLENARY)).toBe('merged')
  })
  it('heads the item’s page instead of „Ohne Beschluss – Gesetzgebungsperiode beendet"', () => {
    const lapsedTemplate = antragDetail('XXVII', 34)
    const d = { ...lapsedTemplate, enactment: { ...lapsedTemplate.enactment, bgblNumber: null, houseStatusText: COMMITTEE, rvGpEnded: true, amendedIn: [] } }
    expect(vorlageStatusDe(d)).toBe('Mit 1637 d.B. miterledigt')
    const parlament = vorlageStations(d).find((s) => s.id === 'parlament')!
    // The motion enters at „Parlament" (16.11.2026): its kind first.
    expect(parlament.state).toBe('done')
    expect(stationFacts(parlament)[0]).toBe('Initiativantrag')
    expect(stationFacts(parlament).at(-1)).toBe('mit 1637 d.B. miterledigt')
    expect(vorlageStations(d).find((s) => s.id === 'bgbl')).toMatchObject({ state: 'never', facts: [] })
  })
  it('names the item on the list’s row', () => {
    expect(readAntragDetail({ statementsstate: '0', status: { description: COMMITTEE } })).toEqual({ filingOpen: false, outcome: 'merged', mergedWith: '1637 d.B.' })
    expect(viewOfAntrag(antrag({ state: 'merged', mergedWith: '1637 d.B.' })).state.label).toBe('Mit 1637 d.B. miterledigt')
    expect(viewOfAntrag(antrag({ state: 'merged', mergedWith: null })).state.label).toBe('Miterledigt')
  })
})

/* An Antrag that is one draft leads to the draft's page (22.12.2026,
 * `soleDraftPageOf`): the status follows how the pair was found. */
describe('the address of an Antrag that is one draft', () => {
  const base = { root: { gp: 'XXVIII', ityp: 'A' as const, inr: 372 }, content: record('XXVIII-A-372'), enactment: enactment(), currentGp: 'XXVIII', withoutBegutachtung: false }
  it('leads to the draft, permanently for a pair of the measured table, for now for one of the live match', () => {
    expect(assembleVorlageDetail({ ...base, soleDraft: { gp: 'XXVIII', inr: 42, match: 'measured' } })).toMatchObject({ draftPath: '/bund/entwuerfe/XXVIII/42', draftPathMatch: 'measured' })
    expect(assembleVorlageDetail({ ...base, soleDraft: { gp: 'XXVIII', inr: 42, match: 'live' } })).toMatchObject({ draftPath: '/bund/entwuerfe/XXVIII/42', draftPathMatch: 'live' })
    expect(assembleVorlageDetail(base)).toMatchObject({ draftPath: null, draftPathMatch: null })
  })
})
