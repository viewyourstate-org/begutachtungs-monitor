/**
 * „Eingebracht von" (17.12.2026; Klubs only since 18.12.2026): the Klubs
 * read off list 101's Betreff, the select's options and what each value
 * admits, its tie to the route „Initiativantrag", the count line, the
 * address, and `/bund`'s „Offene Anträge".
 */
import { describe, expect, it } from 'vitest'
import type { AntragRow, DraftSummary, OpenVorlage } from '../shared/types'
import { clubsOfBetreff, mapAntragRow, withoutClubs } from '../server/utils/parliament/list101'
import { KLUB_NAMES } from '../shared/utils/clubs'
import {
  antragMoversDe,
  antragMoversGapDe,
  committeeMoverDe,
  moverAdmitsAntrag,
  moverChipDe,
  moverSelectFor,
  moverSetValue,
  MOVER_FILTER_DE,
  parseMoverFilter,
} from '../app/utils/movers'
import { ALL_ARTS, BY_KIND_DE, activeFilterChips, byKindOnArrival, byKindShown, byKindsStanding, coherentByKind, antragGapNotes, draftCountLabel, draftFiltersFromQuery, draftUrlQuery, fullTextAppliesTo, viewAdmitsOpenVorlage } from '../app/utils/draftFilters'
import { BUND_BLOCKS_DE, LEVEL_PREVIEW_ROWS, meAtTabOf, openMotionsPreview, vorlagenAtTabsOf } from '../app/utils/levelPages'
import { draftSummary } from './helpers/builders'
import { viewOfAntrag } from '../app/utils/entryView'

const antrag = (inr: number, moverClubs: string[] | null, over: Partial<AntragRow> = {}): AntragRow => ({
  gp: 'XXVIII', inr, citation: `${inr}/A`, title: `Antrag ${inr}`, moverClubs, date: '2026-11-02',
  parliamentUrl: `https://www.parlament.gv.at/gegenstand/XXVIII/A/${inr}`, state: 'open', bgbl: null, mergedWith: null,
  statementCount: 0, statementCountState: 'ok', ...over,
})
const vorlage = (citation: string, over: Partial<OpenVorlage> = {}): OpenVorlage => ({
  kind: 'regierungsvorlage', citation, title: `Vorlage ${citation}`, date: '2026-12-01',
  parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/1', statementCount: 0, station: 'rv', consultation: { kind: 'none' }, ...over,
})
const COALITION = ['NEOS', 'ÖVP', 'SPÖ']

describe('clubsOfBetreff — the movers list 101 appends', () => {
  it('reads the suffix as a set in German collation, and keeps it off the title', () => {
    expect(clubsOfBetreff('ORF-Gesetz, Änderung (ÖVP, SPÖ, NEOS)')).toEqual(['NEOS', 'ÖVP', 'SPÖ'])
    expect(clubsOfBetreff('Fortpflanzungsmedizingesetz, Änderung (GRÜNE)')).toEqual(['GRÜNE'])
    expect(clubsOfBetreff('X-Gesetz (SPÖ, ÖVP, SPÖ)')).toEqual(['ÖVP', 'SPÖ'])
    expect(withoutClubs('ORF-Gesetz, Änderung (ÖVP, SPÖ, NEOS)')).toBe('ORF-Gesetz, Änderung')
  })

  it('names the Liberales Forum as the site does, and every name is a Klub the site knows', () => {
    expect(clubsOfBetreff('Y-Gesetz (LIF, GRÜNE)')).toEqual(['GRÜNE', 'Liberales Forum'])
    for (const t of ['A (ÖVP, SPÖ, FPÖ, NEOS, GRÜNE)', 'B (JETZT, PILZ, STRONACH, BZÖ, LIF)']) {
      for (const k of clubsOfBetreff(t)!) expect(KLUB_NAMES.has(k), k).toBe(true)
    }
  })

  it('says nothing where the Betreff ends in no list of Klubs', () => {
    expect(clubsOfBetreff('Abgabenänderungsgesetz (EU)')).toBeNull()
    expect(clubsOfBetreff('Abgabenänderungsgesetz')).toBeNull()
  })

  it('carries the set on the mapped row', () => {
    const row: unknown[] = []
    row[0] = 'XXVIII'; row[2] = 497; row[6] = 'Fortpflanzungsmedizingesetz, Änderung (GRÜNE, ÖVP)'; row[7] = '497/A'; row[8] = 20251015; row[10] = '2'; row[14] = '/gegenstand/XXVIII/A/497'
    const mapped = mapAntragRow(row)
    expect(mapped.title).toBe('Fortpflanzungsmedizingesetz, Änderung')
    expect(mapped.moverClubs).toEqual(['GRÜNE', 'ÖVP'])
  })
})

describe('the values of „Eingebracht von"', () => {
  it('reads the address: a set of known Klubs sorted, anything else as none — no keyword', () => {
    // The branch's keywords never shipped: they read as none.
    expect(parseMoverFilter('koalition')).toBe('')
    expect(parseMoverFilter('ausschuesse')).toBe('')
    expect(parseMoverFilter('koalition-ausschuesse')).toBe('')
    expect(parseMoverFilter('SPÖ,ÖVP, NEOS')).toBe('NEOS,ÖVP,SPÖ')
    expect(parseMoverFilter(['GRÜNE', 'x'])).toBe('GRÜNE')
    expect(parseMoverFilter('ÖVP,XYZ')).toBe('')
    expect(parseMoverFilter(undefined)).toBe('')
    expect(moverSetValue(['ÖVP', 'GRÜNE', 'ÖVP'])).toBe('GRÜNE,ÖVP')
  })

  it('round-trips through the list\'s address beside the route „Initiativantrag", and drops without it', () => {
    const f = draftFiltersFromQuery({ status: 'open', weg: ['initiativantrag', 'ausschussantrag'], eingebracht: 'SPÖ,ÖVP,NEOS' })
    expect(f.eingebracht).toBe('NEOS,ÖVP,SPÖ')
    expect(draftUrlQuery(f)).toEqual({ status: 'open', weg: ['initiativantrag', 'ausschussantrag'], eingebracht: 'NEOS,ÖVP,SPÖ' })
    expect(draftUrlQuery({ ...f, eingebracht: '' })).toEqual({ status: 'open', weg: ['initiativantrag', 'ausschussantrag'] })
    // A property of the route: without „Initiativantrag" the set drops, from the state and the address.
    expect(draftFiltersFromQuery({ eingebracht: 'NEOS,ÖVP,SPÖ' }).eingebracht).toBe('')
    expect(draftFiltersFromQuery({ weg: 'ausschussantrag', eingebracht: 'FPÖ' }).eingebracht).toBe('')
    expect(draftUrlQuery({ ...f, weg: ['ausschussantrag'] })).toEqual({ status: 'open', weg: 'ausschussantrag' })
  })

  it('admits exactly one recorded set: no part of it, no set with others beside it', () => {
    const rows = [antrag(1, COALITION), antrag(2, ['ÖVP']), antrag(3, ['FPÖ']), antrag(4, ['GRÜNE', 'NEOS', 'ÖVP', 'SPÖ']), antrag(5, null), antrag(6, ['SPÖ', 'ÖVP', 'NEOS'])]
    const kept = (f: string) => rows.filter((a) => moverAdmitsAntrag(f, a)).map((a) => a.inr)
    expect(kept('')).toEqual([1, 2, 3, 4, 5, 6])
    expect(kept('ÖVP')).toEqual([2])
    expect(kept('NEOS,ÖVP,SPÖ')).toEqual([1, 6])
  })

  it('narrows the Initiativanträge only: a committee\'s motion stands by its own chip', () => {
    const view = { ...ALL_ARTS, weg: ['initiativantrag', 'ausschussantrag'] as const }
    expect(viewAdmitsOpenVorlage({ ...view, weg: [...view.weg] }, 'none', 'ausschussantrag')).toBe(true)
    expect(viewAdmitsOpenVorlage({ ...view, weg: [...view.weg] }, 'none', 'regierungsvorlage')).toBe(false)
  })
})

describe('the select', () => {
  it('offers „alle" and every recorded set by name — Klubs only: no committees, no governing set first, no count, never by size', () => {
    const options = moverSelectFor({ chosen: '', sets: [['SPÖ'], COALITION, ['FPÖ'], ['FPÖ'], ['GRÜNE', 'ÖVP'], []] })
    expect(options.map((o) => o.label)).toEqual([MOVER_FILTER_DE.all, 'FPÖ', 'GRÜNE und ÖVP', 'NEOS, ÖVP und SPÖ', 'SPÖ'])
    expect(options.map((o) => o.value)).toEqual(['', 'FPÖ', 'GRÜNE,ÖVP', 'NEOS,ÖVP,SPÖ', 'SPÖ'])
    for (const o of options) {
      expect(o.label).not.toMatch(/\d/)
      expect(o.label).not.toMatch(/Ausschüsse|Koalition|Regierungsfraktion|Trägerrakete/)
    }
  })

  it('keeps a chosen set before the Anträge arrive', () => {
    expect(moverSelectFor({ chosen: 'FPÖ', sets: [] }).map((o) => o.value)).toEqual(['', 'FPÖ'])
  })

  it('is drawn only where the Initiativanträge can be rows, and is the Ministerium\'s other kind (18.12.2026)', () => {
    // Under a value of „Entwurf" or a norm that is no law it is not drawn, and the set drops from the address.
    expect(draftFiltersFromQuery({ begutachtung: 'mit', weg: 'initiativantrag', eingebracht: 'FPÖ' }).eingebracht).toBe('')
    expect(draftFiltersFromQuery({ norm: 'verordnung', weg: 'initiativantrag', eingebracht: 'FPÖ' }).eingebracht).toBe('')
    // An address with a Ministerium and a set keeps the set and drops the Ministerium.
    const both = draftFiltersFromQuery({ weg: 'initiativantrag', eingebracht: 'FPÖ', ministry: 'BMF' })
    expect([both.eingebracht, both.ministry]).toEqual(['FPÖ', ''])
    // A set the view drops leaves the Ministerium standing.
    expect(draftFiltersFromQuery({ begutachtung: 'mit', weg: 'initiativantrag', eingebracht: 'FPÖ', ministry: 'BMF' }).ministry).toBe('BMF')
    // Beside „Setzt EU-Recht um" it stays, as round 7 left it.
    expect(draftFiltersFromQuery({ weg: 'initiativantrag', eingebracht: 'FPÖ', eu: 'umsetzung' }).eingebracht).toBe('FPÖ')
  })
})

describe('„Ministerien" or „Klubs": one control, two kinds (18.12.2026)', () => {
  it('draws both kinds where both can apply, one where one can, none on a Land\'s list', () => {
    expect(byKindsStanding({ bund: true, withoutDraft: false, movers: true })).toEqual(['ministerien', 'klubs'])
    expect(byKindsStanding({ bund: true, withoutDraft: true, movers: true })).toEqual(['klubs'])
    expect(byKindsStanding({ bund: true, withoutDraft: false, movers: false })).toEqual(['ministerien'])
    expect(byKindsStanding({ bund: false, withoutDraft: false, movers: false })).toEqual([])
  })
  it('opens on the kind the address carries, and shows the one that stands', () => {
    expect(byKindOnArrival('NEOS,ÖVP,SPÖ')).toBe('klubs')
    expect(byKindOnArrival('')).toBe('ministerien')
    expect(byKindShown('klubs', ['ministerien'])).toBe('ministerien')
    expect(byKindShown('ministerien', ['klubs'])).toBe('klubs')
    expect(byKindShown('klubs', ['ministerien', 'klubs'])).toBe('klubs')
    expect(byKindShown('klubs', [])).toBeNull()
  })
  it('keeps one or the other: with both, the set stays and the Ministerium drops', () => {
    expect(coherentByKind({ ministry: 'BMF', eingebracht: 'FPÖ' })).toEqual({ ministry: '', eingebracht: 'FPÖ' })
    expect(coherentByKind({ ministry: 'BMF', eingebracht: '' })).toEqual({ ministry: 'BMF', eingebracht: '' })
  })
  it('names the select\'s first option by its kind', () => {
    expect(MOVER_FILTER_DE.all).toBe('Alle Klubs')
    expect(BY_KIND_DE.chips).toEqual({ ministerien: 'Ministerien', klubs: 'Klubs' })
  })

  it('states the value as a chip of the closed panel, with its lead, after the route\'s', () => {
    expect(activeFilterChips({ status: 'all', gp: '', ministry: '', weg: ['initiativantrag'], eingebracht: 'GRÜNE,ÖVP' }))
      .toEqual([{ key: 'weg', label: 'Eingebracht als: Initiativantrag' }, { key: 'eingebracht', label: 'Eingebracht von: GRÜNE und ÖVP' }])
    expect(moverChipDe('NEOS,ÖVP,SPÖ')).toBe('Eingebracht von: NEOS, ÖVP und SPÖ')
  })
})

describe('what a row says', () => {
  it('names an Antrag\'s Klubs by their act, as /zahlen does, and nothing where they were not read', () => {
    expect(antragMoversDe(antrag(1, ['NEOS', 'ÖVP', 'SPÖ']))).toBe('eingebracht von NEOS, ÖVP und SPÖ')
    expect(viewOfAntrag(antrag(1, ['GRÜNE'])).movers).toBe('eingebracht von GRÜNE')
    expect(viewOfAntrag(antrag(1, null)).movers).toBeNull()
  })

  it('names a committee\'s motion by its committee, never a Klub', () => {
    expect(committeeMoverDe({ kind: 'ausschussantrag', committee: 'Ausschuss für Arbeit und Soziales' })).toBe('eingebracht vom Ausschuss für Arbeit und Soziales')
    expect(committeeMoverDe({ kind: 'ausschussantrag', committee: null })).toBe('eingebracht von einem Ausschuss')
    expect(committeeMoverDe({ kind: 'regierungsvorlage' })).toBeNull()
  })

  it('says once how many Anträge name no Klubs, and nothing for an answer from before the field', () => {
    expect(antragMoversGapDe([{ moverClubs: null }, { moverClubs: ['ÖVP'] }]))
      .toBe('Nicht lesbar: bei 1 Initiativantrag, welche Klubs ihn eingebracht haben; er steht unter keiner Auswahl von „Eingebracht von“.')
    expect(antragMoversGapDe([{ moverClubs: null }, { moverClubs: [] }])).toMatch(/^Nicht lesbar: bei 2 Initiativanträgen, welche Klubs sie eingebracht haben; sie stehen/)
    expect(antragMoversGapDe([{}, { moverClubs: ['ÖVP'] }])).toBeNull()
    // Not among the Anträge's general notes, which `/bund`'s previews show
    // too, where no select „Eingebracht von" stands: the Bund's list adds it.
    expect(antragGapNotes({ bgblUnread: false, items: [{ state: 'open', moverClubs: null } as AntragRow] })).toEqual([])
  })
})

describe('the count line under the two motion routes', () => {
  const view = { ...ALL_ARTS, weg: ['initiativantrag', 'ausschussantrag'] as ('initiativantrag' | 'ausschussantrag')[] }
  const base = { me: 0, ris: null, laterStationsOnly: false, view }
  const bua = { kind: 'ausschussantrag' as const, consultation: { kind: 'none' as const } }
  it('counts each kind in its own term, never added up, and no zero while a part is on its way (one line with every view, 18.12.2026)', () => {
    expect(draftCountLabel({ ...base, vorlagen: [bua], antraege: 8 })).toBe('1 Ausschussantrag ohne Begutachtung · 8 Initiativanträge')
    expect(draftCountLabel({ ...base, vorlagen: [], antraege: 0 })).toBe('0 Anträge')
    expect(draftCountLabel({ ...base, vorlagen: 'pending', antraege: 3 })).toBe('3 Initiativanträge · die Regierungsvorlagen ohne Entwurf werden noch geladen')
    expect(draftCountLabel({ ...base, vorlagen: [], antraege: 'failed' })).toBe('Die Initiativanträge sind gerade nicht abrufbar')
    expect(draftCountLabel({ ...base, view: { ...ALL_ARTS, weg: ['ausschussantrag'] }, vorlagen: [], antraege: undefined })).toBe('0 Ausschussanträge')
  })
})

describe('/bund: „Offene Anträge" (18.12.2026)', () => {
  const ready = <T>(data: T) => ({ state: 'ready' as const, data })
  const sources = (antraege: AntragRow[], vorlagen: OpenVorlage[], me: DraftSummary[] = []) => ({
    vorlagen: ready(vorlagenAtTabsOf({ items: vorlagen, unread: 0 })),
    antraege: ready({ gp: 'XXVIII', items: antraege, notes: [] }),
    me: [ready(meAtTabOf({ items: me, topicsAvailable: true })), ready(meAtTabOf({ items: [], topicsAvailable: true }))],
  })

  it('names no government and selects by none, and links the list with the two motion routes and no set', () => {
    expect(BUND_BLOCKS_DE.motions.heading).toBe('Offene Anträge')
    expect(BUND_BLOCKS_DE.motions.note).toBe('Initiativanträge und Anträge der Ausschüsse, zu denen jetzt eine Stellungnahme möglich ist. Zu einem Antrag gibt es keine Begutachtung, außer der Text war vorher schon als Entwurf in Begutachtung oder der Ausschuss hat selbst um Stellungnahmen gebeten.')
    const to = BUND_BLOCKS_DE.motions.to
    expect(to).toBe('/bund/entwuerfe?status=open&weg=initiativantrag&weg=ausschussantrag')
    const params = new URLSearchParams(to.split('?')[1])
    const f = draftFiltersFromQuery({ status: params.get('status'), weg: params.getAll('weg'), eingebracht: params.get('eingebracht') })
    expect([f.status, f.weg, f.eingebracht]).toEqual(['open', ['initiativantrag', 'ausschussantrag'], ''])
    for (const text of [BUND_BLOCKS_DE.motions.heading, BUND_BLOCKS_DE.motions.note]) {
      expect(text).not.toMatch(/Bundesregierung|Regierungsfraktion|Koalition|Trägerrakete|NEOS|ÖVP|SPÖ/)
    }
  })

  it('shows every open Antrag, the committees\' motions and the drafts a motion carries, newest first, the first rows only', () => {
    const carried = draftSummary({ inr: 129, title: 'Getragen', active: false, deadline: '2026-11-01', chain: { motionCitation: '684 d.B.', motionRoute: 'ausschussantrag', rvCitation: null } as DraftSummary['chain'] })
    const preview = openMotionsPreview(sources(
      [antrag(1, COALITION, { date: '2026-12-01' }), antrag(2, ['FPÖ'], { date: '2026-12-10' }), antrag(3, ['ÖVP'], { date: '2026-12-07' }), antrag(4, null, { date: '2026-12-05' })],
      [vorlage('5 d.B.', { kind: 'ausschussantrag', date: '2026-12-08', committee: 'Budgetausschuss' }), vorlage('6 d.B.', { date: '2026-12-09' })],
      [carried],
    ))
    expect(preview.rows.map((r) => r.citation)).toEqual(['2/A', '5 d.B.', '3/A'])
    expect(preview.rows).toHaveLength(LEVEL_PREVIEW_ROWS)
    expect(preview.rows[1]!.movers).toBe('eingebracht vom Budgetausschuss')
    expect(preview.rows[0]!.movers).toBe('eingebracht von FPÖ')
    // The draft a committee's motion carries is a row of the list.
    expect(openMotionsPreview(sources([], [], [carried])).rows.map((r) => r.citation)).toEqual([carried.citation])
  })

  it('shows an Antrag a draft\'s row names once, as that draft\'s row', () => {
    const viaAntrag = draftSummary({ inr: 2, title: 'Als Antrag', active: false, deadline: '2026-11-02', chain: { station: 'parlament', motionCitation: '416/A', rvCitation: null, filingOpen: true } as DraftSummary['chain'] })
    const rows = openMotionsPreview(sources([antrag(416, COALITION, { citation: '416/A' })], [], [viaAntrag])).rows
    expect(rows.map((r) => r.citation)).toEqual([viaAntrag.citation])
  })

  it('says none plainly, a failure as a gap, and waits for every source', () => {
    expect(openMotionsPreview(sources([], [])).empty).toBe(BUND_BLOCKS_DE.motions.empty)
    const failed = openMotionsPreview({ ...sources([], []), antraege: { state: 'failed' as const, data: null } })
    expect(failed.box).toEqual({ failed: { text: 'Gerade nicht abrufbar: die offenen Anträge.' } })
    const loading = openMotionsPreview({ ...sources([], []), vorlagen: { state: 'loading' as const, data: null } })
    expect(loading.box).toEqual({ loading: BUND_BLOCKS_DE.motions.loading })
  })
})

describe('what the list searches under „Eingebracht von"', () => {
  it('does not run the full text under a value: the Anträge it narrows to are not in RIS', () => {
    const base = { bund: true, gp: 'XXVIII', eu: '', movers: '', view: ALL_ARTS }
    expect(fullTextAppliesTo(base)).toBe(true)
    expect(fullTextAppliesTo({ ...base, movers: 'NEOS,ÖVP,SPÖ' })).toBe(false)
    expect(fullTextAppliesTo({ ...base, eu: 'umsetzung' })).toBe(false)
    expect(fullTextAppliesTo({ ...base, gp: '' })).toBe(false)
    expect(fullTextAppliesTo({ ...base, bund: false })).toBe(false)
  })
})
