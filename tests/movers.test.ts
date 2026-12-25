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
  MOVERS_NONE,
  moverSelectFor,
  moverSetValue,
  MOVER_FILTER_DE,
  parseMoverFilter,
} from '../app/utils/movers'
import { ALL_ARTS, activeFilterChips, antragGapNotes, draftCountLineDe, draftFiltersFromQuery, draftUrlQuery, fullTextAppliesTo, viewAdmitsOpenVorlage } from '../app/utils/draftFilters'
import { BUND_BLOCKS_DE, LEVEL_PREVIEW_ROWS, meAtTabOf, openMotionsPreview, vorlagenAtTabsOf } from '../app/utils/levelPages'
import { draftSummary } from './helpers/builders'
import { viewOfAntrag } from '../app/utils/entryView'

const antrag = (inr: number, moverClubs: string[] | null, over: Partial<AntragRow> = {}): AntragRow => ({
  kind: 'initiativantrag', gp: 'XXVIII', inr, citation: `${inr}/A`, title: `Antrag ${inr}`, moverClubs, date: '2026-11-02',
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

  it('round-trips through the list\'s address as the value of „Klubs", which an address with it alone gains (18.12.2026)', () => {
    const f = draftFiltersFromQuery({ status: 'open', wer: ['klubs', 'ausschuesse'], eingebracht: 'SPÖ,ÖVP,NEOS' })
    expect(f.eingebracht).toBe('NEOS,ÖVP,SPÖ')
    expect(draftUrlQuery(f)).toEqual({ status: 'open', wer: ['klubs', 'ausschuesse'], eingebracht: 'NEOS,ÖVP,SPÖ' })
    expect(draftUrlQuery({ ...f, eingebracht: '' })).toEqual({ status: 'open', wer: ['klubs', 'ausschuesse'] })
    // `eingebracht=` alone writes „Klubs" in.
    expect(draftUrlQuery(draftFiltersFromQuery({ eingebracht: 'NEOS,ÖVP,SPÖ' }))).toEqual({ wer: 'klubs', eingebracht: 'NEOS,ÖVP,SPÖ' })
    // Without „Klubs" the set drops, from the state and the address.
    expect(draftUrlQuery({ ...f, weg: ['ausschuesse'] })).toEqual({ status: 'open', wer: 'ausschuesse' })
  })

  it('admits exactly one recorded set: no part of it, no set with others beside it', () => {
    const rows = [antrag(1, COALITION), antrag(2, ['ÖVP']), antrag(3, ['FPÖ']), antrag(4, ['GRÜNE', 'NEOS', 'ÖVP', 'SPÖ']), antrag(5, null), antrag(6, ['SPÖ', 'ÖVP', 'NEOS'])]
    const kept = (f: string) => rows.filter((a) => moverAdmitsAntrag(f, a)).map((a) => a.inr)
    expect(kept('')).toEqual([1, 2, 3, 4, 5, 6])
    expect(kept('ÖVP')).toEqual([2])
    expect(kept('NEOS,ÖVP,SPÖ')).toEqual([1, 6])
  })

  it('narrows „Klubs" only: a committee\'s motion stands by its own kind', () => {
    const view = { ...ALL_ARTS, weg: ['klubs', 'ausschuesse'] as const }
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

  it('stands where rows carry Klubs, and a Ministerium beside it narrows its own kind (18.12.2026)', () => {
    // Under „Mit Entwurf" it stands: a draft whose text came as an Antrag carries its Klubs.
    expect(draftFiltersFromQuery({ begutachtung: 'mit', wer: 'klubs', eingebracht: 'FPÖ' }).eingebracht).toBe('FPÖ')
    // Under a norm that is no law it is not drawn, and the set drops from the address.
    expect(draftFiltersFromQuery({ norm: 'verordnung', wer: 'klubs', eingebracht: 'FPÖ' }).eingebracht).toBe('')
    // Both values stand together, each its kind ticked.
    const both = draftFiltersFromQuery({ eingebracht: 'FPÖ', ministry: 'BMF' })
    expect([both.weg, both.eingebracht, both.ministry]).toEqual([['ministerien', 'klubs'], 'FPÖ', 'BMF'])
    // Beside „Setzt EU-Recht um" it stays.
    expect(draftFiltersFromQuery({ wer: 'klubs', eingebracht: 'FPÖ', eu: 'umsetzung' }).eingebracht).toBe('FPÖ')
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
    expect(antragMoversGapDe([{ kind: 'initiativantrag' as const, moverClubs: null }, { kind: 'initiativantrag' as const, moverClubs: ['ÖVP'] }]))
      .toBe('Nicht lesbar: bei 1 Initiativantrag, welche Klubs ihn eingebracht haben. Dieser Antrag steht unter „Kein Klub genannt“.')
    expect(antragMoversGapDe([{ kind: 'initiativantrag' as const, moverClubs: null }, { kind: 'initiativantrag' as const, moverClubs: [] }])).toMatch(/^Nicht lesbar: bei 2 Initiativanträgen, welche Klubs sie eingebracht haben\. Diese Anträge stehen/)
    expect(antragMoversGapDe([{ kind: 'initiativantrag' as const }, { kind: 'initiativantrag' as const, moverClubs: ['ÖVP'] }])).toBeNull()
    // Not among the Anträge's general notes, which `/bund`'s previews show
    // too, where no select „Eingebracht von" stands: the Bund's list adds it.
    expect(antragGapNotes({ bgblUnread: false, items: [{ state: 'open', kind: 'initiativantrag', moverClubs: null } as AntragRow] }, ['initiativantrag'])).toEqual([])
  })
})

describe('the closed panel\'s chips of „Eingebracht von" (18.12.2026)', () => {
  it('shows a kind with a value by the value\'s chip, the kinds without one in one chip with the lead', () => {
    expect(activeFilterChips({ status: 'all', gp: '', ministry: '', weg: ['klubs'], eingebracht: 'GRÜNE,ÖVP' }))
      .toEqual([{ key: 'eingebracht', label: 'Klubs: GRÜNE und ÖVP' }])
    expect(activeFilterChips({ status: 'all', gp: '', ministry: 'BMF', weg: ['ministerien', 'klubs', 'ausschuesse'], eingebracht: '' }))
      .toEqual([{ key: 'weg', label: 'Eingebracht von: Klubs und Ausschüsse' }, { key: 'ministry', label: 'BMF' }])
    expect(activeFilterChips({ status: 'all', gp: '', ministry: '', weg: ['klubs'], eingebracht: '' }))
      .toEqual([{ key: 'weg', label: 'Eingebracht von: Klubs' }])
    expect(moverChipDe('NEOS,ÖVP,SPÖ')).toBe('Klubs: NEOS, ÖVP und SPÖ')
    expect(MOVER_FILTER_DE.all).toBe('Alle Klubs')
  })
})

describe('the count line under Klubs and Ausschüsse', () => {
  const view = { ...ALL_ARTS, weg: ['klubs', 'ausschuesse'] as ('klubs' | 'ausschuesse')[] }
  const base = { me: 0, ris: null, laterStationsOnly: false, view }
  const bua = { kind: 'ausschussantrag' as const, consultation: { kind: 'none' as const } }
  it('counts each kind in its own term, never added up, and no zero while a part is on its way (one line with every view, 18.12.2026)', () => {
    expect(draftCountLineDe({ ...base, vorlagen: [bua], antraege: 8 }).shown).toBe('1 Ausschussantrag ohne Begutachtung · 8 Initiativanträge')
    expect(draftCountLineDe({ ...base, vorlagen: [], antraege: 0 }).shown).toBe('0 Anträge')
    expect(draftCountLineDe({ ...base, vorlagen: 'pending', antraege: 3 })).toEqual({ shown: '3 Initiativanträge', pending: 'Die Regierungsvorlagen ohne Entwurf werden noch geladen.' })
    expect(draftCountLineDe({ ...base, vorlagen: [], antraege: 'failed' }).shown).toBe('Die Initiativanträge sind gerade nicht abrufbar')
    expect(draftCountLineDe({ ...base, view: { ...ALL_ARTS, weg: ['ausschuesse'] }, vorlagen: [], antraege: undefined }).shown).toBe('0 Ausschussanträge')
  })
})

describe('/bund: „Offene Anträge" (18.12.2026)', () => {
  const ready = <T>(data: T) => ({ state: 'ready' as const, data })
  const sources = (antraege: AntragRow[], vorlagen: OpenVorlage[], me: DraftSummary[] = []) => ({
    vorlagen: ready(vorlagenAtTabsOf({ items: vorlagen, unread: 0 })),
    antraege: ready({ gp: 'XXVIII', items: antraege, notes: [], promulgated: [], decided: [], bgblUnread: false, committeeMotionsUnread: false, afterMovingMeasured: null }),
    me: [ready(meAtTabOf({ items: me, topicsAvailable: true })), ready(meAtTabOf({ items: [], topicsAvailable: true }))],
  })

  it('names no government and selects by none, and links the list with the two motion routes and no set', () => {
    expect(BUND_BLOCKS_DE.motions.heading).toBe('Offene Anträge')
    expect(BUND_BLOCKS_DE.motions.note).toBe('Initiativanträge und Anträge der Ausschüsse, zu denen jetzt eine Stellungnahme möglich ist. Zu einem Antrag gibt es keine Begutachtung, außer der Text war vorher schon als Entwurf in Begutachtung oder der Ausschuss hat selbst um Stellungnahmen gebeten.')
    const to = BUND_BLOCKS_DE.motions.to
    expect(to).toBe('/bund/entwuerfe?status=open&wer=klubs&wer=ausschuesse')
    const params = new URLSearchParams(to.split('?')[1])
    const f = draftFiltersFromQuery({ status: params.get('status'), wer: params.getAll('wer'), eingebracht: params.get('eingebracht') })
    expect([f.status, f.weg, f.eingebracht]).toEqual(['open', ['klubs', 'ausschuesse'], ''])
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

describe('„Kein Klub genannt" (19.12.2026)', () => {
  it('reads ?eingebracht=ohne and admits exactly the Anträge whose record names no Klub', () => {
    expect(parseMoverFilter('ohne')).toBe(MOVERS_NONE)
    expect(moverAdmitsAntrag(MOVERS_NONE, { kind: 'initiativantrag' as const, moverClubs: null })).toBe(true)
    expect(moverAdmitsAntrag(MOVERS_NONE, { kind: 'initiativantrag' as const, moverClubs: [] })).toBe(true)
    expect(moverAdmitsAntrag(MOVERS_NONE, { kind: 'initiativantrag' as const, moverClubs: ['ÖVP'] })).toBe(false)
    // An answer from before the field is no Antrag without a Klub.
    expect(moverAdmitsAntrag(MOVERS_NONE, { kind: 'initiativantrag' } as { kind: 'initiativantrag'; moverClubs: null })).toBe(false)
    expect(moverAdmitsAntrag('ÖVP', { kind: 'initiativantrag' as const, moverClubs: null })).toBe(false)
  })

  it('offers the option last, only while an Antrag names none or a link chose it', () => {
    expect(moverSelectFor({ chosen: '', sets: [['ÖVP']] }).map((o) => o.label)).toEqual(['Alle Klubs', 'ÖVP'])
    expect(moverSelectFor({ chosen: '', sets: [['ÖVP']], unnamed: true }).map((o) => o.label)).toEqual(['Alle Klubs', 'ÖVP', 'Kein Klub genannt'])
    expect(moverSelectFor({ chosen: MOVERS_NONE, sets: [] }).map((o) => o.value)).toEqual(['', MOVERS_NONE])
    expect(moverChipDe(MOVERS_NONE)).toBe('Klubs: Kein Klub genannt')
  })
})
