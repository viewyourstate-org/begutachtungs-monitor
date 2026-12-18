/**
 * „Eingebracht von" (17.12.2026): the Klubs read off list 101's Betreff, the
 * governing Klubs as configuration per period, the select's options and
 * what each value admits, the count line, the address, and `/bund`'s
 * preview of open motions.
 */
import { describe, expect, it } from 'vitest'
import type { AntragRow, OpenVorlage } from '../shared/types'
import { clubsOfBetreff, mapAntragRow, withoutClubs } from '../server/utils/parliament/list101'
import { GOVERNING_KLUBS, governingGpOf, governingKlubsOf, type GoverningSpan } from '../shared/utils/governingKlubs'
import { KLUB_NAMES } from '../shared/utils/clubs'
import { GP_STARTS, gpOfDay } from '../shared/utils/gp'
import { todayIso } from '../shared/utils/format'
import {
  antragMoversDe,
  antragMoversGapDe,
  committeeMoverDe,
  moverAdmitsAntrag,
  moverAdmitsVorlage,
  moverChipDe,
  moverSelectFor,
  moverSetValue,
  moverUnavailableNote,
  moverValueReason,
  moverWithoutCommittees,
  MOVER_FILTER_DE,
  parseMoverFilter,
  topicCountedRowsOf,
} from '../app/utils/movers'
import { activeFilterChips, antragGapNotes, draftFiltersFromQuery, draftUrlQuery, filterSelectsOf, fullTextAppliesTo, moverCommitteesOfferedUnder, moverCommitteesReason, moversCountLabel } from '../app/utils/draftFilters'
import { BUND_BLOCKS_DE, LEVEL_PREVIEW_ROWS, openMotionsPreview, vorlagenAtTabsOf } from '../app/utils/levelPages'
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

describe('the governing Klubs, configuration per period', () => {
  it('holds every period it names with spans in order, inside the period, by Klubs the site knows', () => {
    for (const [gp, spans] of Object.entries(GOVERNING_KLUBS)) {
      expect(spans[0]!.from, gp).toBe(GP_STARTS[gp])
      for (let i = 1; i < spans.length; i++) expect(spans[i]!.from > spans[i - 1]!.from, gp).toBe(true)
      for (const s of spans) {
        for (const k of s.klubs) expect(KLUB_NAMES.has(k), k).toBe(true)
        expect([...s.klubs]).toEqual([...s.klubs].sort((a, b) => a.localeCompare(b, 'de')))
      }
    }
  })

  it('collects by the period\'s last government: XXVIII NEOS, ÖVP und SPÖ, XXVII GRÜNE und ÖVP, none where not configured', () => {
    expect(governingKlubsOf('XXVIII')).toEqual(COALITION)
    expect(governingKlubsOf('XXVII')).toEqual(['GRÜNE', 'ÖVP'])
    expect(governingKlubsOf('XXVI')).toBeNull()
    const table: Record<string, readonly GoverningSpan[]> = { X: [{ from: '2000-01-01', klubs: ['A'] }, { from: '2001-01-01', klubs: [] }] }
    expect(governingKlubsOf('X', table)).toBeNull()
  })

  it('holds the running period, so the option and /bund\'s preview never fall back for want of an entry', () => {
    // Fails once a new period begins without its row: extend GOVERNING_KLUBS.
    const running = gpOfDay(todayIso())
    expect(running).not.toBeNull()
    expect(governingKlubsOf(running!), running!).not.toBeNull()
  })

  it('takes the period chosen, else the Anträge\'s, else the calendar\'s — never waits for the drafts', () => {
    expect(governingGpOf({ chosen: 'XXVII', answered: 'XXVIII', today: '2026-12-18' })).toBe('XXVII')
    expect(governingGpOf({ chosen: '', answered: 'XXVIII', today: '2019-01-01' })).toBe('XXVIII')
    expect(governingGpOf({ chosen: '', answered: undefined, today: '2026-12-18' })).toBe('XXVIII')
    expect(governingGpOf({ today: '2021-05-01' })).toBe('XXVII')
  })
})

describe('the values of „Eingebracht von"', () => {
  it('reads the address: keywords, a set of known Klubs sorted, anything else as none', () => {
    // The governing Klubs' set is a set like any other; no keyword of its own.
    expect(parseMoverFilter('koalition')).toBe('')
    expect(parseMoverFilter('ausschuesse')).toBe('ausschuesse')
    expect(parseMoverFilter('koalition-ausschuesse')).toBe('koalition-ausschuesse')
    expect(parseMoverFilter('SPÖ,ÖVP, NEOS')).toBe('NEOS,ÖVP,SPÖ')
    expect(parseMoverFilter(['GRÜNE', 'x'])).toBe('GRÜNE')
    expect(parseMoverFilter('ÖVP,XYZ')).toBe('')
    expect(parseMoverFilter(undefined)).toBe('')
    expect(moverSetValue(['ÖVP', 'GRÜNE', 'ÖVP'])).toBe('GRÜNE,ÖVP')
  })

  it('round-trips through the list\'s address', () => {
    const f = draftFiltersFromQuery({ status: 'open', eingebracht: 'koalition-ausschuesse' })
    expect(f.eingebracht).toBe('koalition-ausschuesse')
    expect(draftUrlQuery(f)).toEqual({ status: 'open', eingebracht: 'koalition-ausschuesse' })
    expect(draftUrlQuery({ ...f, eingebracht: '' })).toEqual({ status: 'open' })
  })

  it('admits exactly one recorded set, for the governing Klubs too: no part of it, no set with others beside it', () => {
    const rows = [antrag(1, COALITION), antrag(2, ['ÖVP']), antrag(3, ['FPÖ']), antrag(4, ['GRÜNE', 'NEOS', 'ÖVP', 'SPÖ']), antrag(5, null), antrag(6, ['SPÖ', 'ÖVP', 'NEOS'])]
    const kept = (f: string) => rows.filter((a) => moverAdmitsAntrag(f, a, COALITION)).map((a) => a.inr)
    expect(kept('')).toEqual([1, 2, 3, 4, 5, 6])
    expect(kept('koalition-ausschuesse')).toEqual([1, 6])
    expect(kept('ÖVP')).toEqual([2])
    expect(kept('NEOS,ÖVP,SPÖ')).toEqual([1, 6])
    expect(kept('ausschuesse')).toEqual([])
    // No configuration for the period: the governing Klubs' value admits none.
    expect(rows.filter((a) => moverAdmitsAntrag('koalition-ausschuesse', a, null))).toEqual([])
  })

  it('admits a committee\'s motion only where the value takes the committees, and nothing else of the open Vorlagen', () => {
    const rv = vorlage('1 d.B.')
    const bua = vorlage('2 d.B.', { kind: 'ausschussantrag' })
    const br = vorlage('3 d.B.', { kind: 'bundesratsantrag' })
    const kept = (f: string) => [rv, bua, br].filter((v) => moverAdmitsVorlage(f, v)).map((v) => v.citation)
    expect(kept('')).toEqual(['1 d.B.', '2 d.B.', '3 d.B.'])
    expect(kept('ausschuesse')).toEqual(['2 d.B.'])
    expect(kept('koalition-ausschuesse')).toEqual(['2 d.B.'])
    expect(kept('NEOS,ÖVP,SPÖ')).toEqual([])
    expect(kept('ÖVP')).toEqual([])
  })
})

describe('the select', () => {
  it('offers „alle", the governing Klubs\' set first and with the committees, every other set by name, „Ausschüsse" — no count, never by size', () => {
    const options = moverSelectFor({ chosen: '', sets: [['SPÖ'], COALITION, ['FPÖ'], ['FPÖ'], ['GRÜNE', 'ÖVP'], []], governing: COALITION, committeesOffered: true, committeesOut: null })
    expect(options.map((o) => o.label)).toEqual([
      MOVER_FILTER_DE.all,
      'NEOS, ÖVP und SPÖ',
      'NEOS, ÖVP und SPÖ und Ausschüsse',
      'FPÖ',
      'GRÜNE und ÖVP',
      'SPÖ',
      'Ausschüsse',
    ])
    expect(options.map((o) => o.value).slice(0, 3)).toEqual(['', 'NEOS,ÖVP,SPÖ', 'koalition-ausschuesse'])
    expect(options.every((o) => !o.disabled)).toBe(true)
    for (const o of options) expect(o.label).not.toMatch(/\d/)
  })

  it('keeps a chosen set before the Anträge arrive, and disables what cannot apply with its reason', () => {
    const open = MOVER_FILTER_DE.reasons.committeesOpen
    const before = moverSelectFor({ chosen: 'FPÖ', sets: [], governing: COALITION, committeesOffered: true, committeesOut: open })
    expect(before.map((o) => o.value)).toContain('FPÖ')
    expect(before.find((o) => o.value === 'ausschuesse')).toMatchObject({ disabled: true, label: `Ausschüsse – ${open}` })
    expect(before.find((o) => o.value === 'koalition-ausschuesse')?.disabled).toBe(true)
    expect(before.find((o) => o.value === 'NEOS,ÖVP,SPÖ')?.disabled).toBe(false)
    const unconfigured = moverSelectFor({ chosen: 'koalition-ausschuesse', sets: [], governing: null, committeesOffered: true, committeesOut: null })
    expect(unconfigured.find((o) => o.value === 'koalition-ausschuesse')?.disabled).toBe(true)
    expect(moverSelectFor({ chosen: '', sets: [], governing: null, committeesOffered: true, committeesOut: null }).map((o) => o.value)).toEqual(['', 'ausschuesse'])
    expect(moverValueReason('ausschuesse', COALITION, open)).toBe(open)
    expect(moverValueReason('koalition-ausschuesse', null, null)).toBe(MOVER_FILTER_DE.reasons.coalition)
    expect(moverValueReason('FPÖ', COALITION, open)).toBeNull()
    expect(moverUnavailableNote('ausschuesse', COALITION, open))
      .toBe('„Ausschüsse“: nur mit „Stellungnahme möglich“; die Liste ist deshalb nicht danach gefiltert.')
    // True for a view-level reason too, where the list shows drafts, not „alle, die etwas eingebracht haben".
    expect(moverUnavailableNote('FPÖ', COALITION, MOVER_FILTER_DE.reasons.ministry))
      .toBe('„FPÖ“: Anträge sind keinem Ministerium zugeordnet; die Liste ist deshalb nicht danach gefiltert.')
  })

  it('offers no committees\' option under „Alle Initiativanträge", and a value there keeps its Klubs only', () => {
    const options = moverSelectFor({ chosen: '', sets: [['FPÖ'], COALITION], governing: COALITION, committeesOffered: false, committeesOut: null })
    expect(options.map((o) => o.value)).toEqual(['', 'NEOS,ÖVP,SPÖ', 'FPÖ'])
    expect(moverWithoutCommittees('koalition-ausschuesse', COALITION)).toBe('NEOS,ÖVP,SPÖ')
    expect(moverWithoutCommittees('koalition-ausschuesse', null)).toBe('')
    expect(moverWithoutCommittees('ausschuesse', COALITION)).toBe('')
    expect(moverWithoutCommittees('FPÖ', COALITION)).toBe('FPÖ')
  })

  it('stands where its rows can: both selects under „Alle Arten" in every state, „Eingebracht von" alone under „Alle Initiativanträge", „Ministerium" alone under every other Art', () => {
    expect(filterSelectsOf('')).toEqual({ ministry: true, movers: true })
    expect(filterSelectsOf('initiativantraege')).toEqual({ ministry: false, movers: true })
    for (const art of ['gesetz', 'verordnung', 'ohne', 'ohne-antrag', 'staatsvertraege'] as const) expect(filterSelectsOf(art)).toEqual({ ministry: true, movers: false })
    expect(moverCommitteesOfferedUnder('initiativantraege')).toBe(false)
    expect(moverCommitteesOfferedUnder('')).toBe(true)
    expect(moverCommitteesReason('open')).toBeNull()
    expect(moverCommitteesReason('all')).toBe(MOVER_FILTER_DE.reasons.committeesOpen)
    expect(moverCommitteesReason('closed')).toBe(MOVER_FILTER_DE.reasons.committeesOpen)
  })

  it('states the value as a chip of the closed panel, with its lead', () => {
    expect(activeFilterChips({ status: 'all', art: '', gp: '', ministry: '', eingebracht: 'GRÜNE,ÖVP', governing: COALITION }))
      .toEqual([{ key: 'eingebracht', label: 'Eingebracht von: GRÜNE und ÖVP' }])
    expect(moverChipDe('koalition-ausschuesse', COALITION)).toBe('Eingebracht von: NEOS, ÖVP und SPÖ und Ausschüsse')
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

describe('the count line under „Eingebracht von"', () => {
  it('counts each kind in its own term, never added up, and no zero while a part is on its way', () => {
    expect(moversCountLabel({ movers: 'NEOS,ÖVP,SPÖ', antraege: 12, vorlagen: [] })).toBe('12 Initiativanträge')
    expect(moversCountLabel({ movers: 'NEOS,ÖVP,SPÖ', antraege: 0, vorlagen: [] })).toBe('0 Initiativanträge')
    expect(moversCountLabel({ movers: 'ausschuesse', antraege: undefined, vorlagen: [1, 2] })).toBe('2 Ausschussanträge')
    expect(moversCountLabel({ movers: 'ausschuesse', antraege: undefined, vorlagen: [] })).toBe('0 Ausschussanträge')
    expect(moversCountLabel({ movers: 'koalition-ausschuesse', antraege: 3, vorlagen: [1] })).toBe('3 Initiativanträge · 1 Ausschussantrag')
    expect(moversCountLabel({ movers: 'koalition-ausschuesse', antraege: 0, vorlagen: [] })).toBe('0 Anträge')
    expect(moversCountLabel({ movers: 'koalition-ausschuesse', antraege: 3, vorlagen: 'pending' })).toBe('3 Initiativanträge · die Ausschussanträge werden noch geladen')
    expect(moversCountLabel({ movers: 'koalition-ausschuesse', antraege: 0, vorlagen: 'pending' })).toBe('Die Ausschussanträge werden noch geladen')
    expect(moversCountLabel({ movers: 'NEOS,ÖVP,SPÖ', antraege: 'failed', vorlagen: [] })).toBe('Die Initiativanträge sind gerade nicht abrufbar')
  })
})

describe('/bund: open motions of the governing Klubs and of the committees', () => {
  const ready = <T>(data: T) => ({ state: 'ready' as const, data })
  const sources = (antraege: AntragRow[], vorlagen: OpenVorlage[]) => ({
    vorlagen: ready(vorlagenAtTabsOf({ items: vorlagen, unread: 0 })),
    antraege: ready({ gp: 'XXVIII', items: antraege, notes: [] }),
  })

  it('names the Klubs in heading and note, and links the list with the same choice', () => {
    expect(BUND_BLOCKS_DE.motions.heading(COALITION)).toBe('Offene Anträge von NEOS, ÖVP und SPÖ und der Ausschüsse')
    expect(BUND_BLOCKS_DE.motions.to(COALITION)).toBe('/bund/entwuerfe?status=open&eingebracht=koalition-ausschuesse')
    for (const text of [BUND_BLOCKS_DE.motions.heading(COALITION), BUND_BLOCKS_DE.motions.note(COALITION)]) {
      expect(text).not.toMatch(/Trägerrakete|Regierungsfraktion/)
    }
  })

  it('shows the Anträge of exactly the Klubs\' set and the committees\' motions, newest first, the first rows only', () => {
    const preview = openMotionsPreview(COALITION, sources(
      [antrag(1, COALITION, { date: '2026-12-01' }), antrag(2, ['FPÖ'], { date: '2026-12-10' }), antrag(3, ['ÖVP'], { date: '2026-12-07' }), antrag(4, COALITION, { date: '2026-12-05' }), antrag(7, ['NEOS', 'SPÖ'], { date: '2026-12-06' })],
      [vorlage('5 d.B.', { kind: 'ausschussantrag', date: '2026-12-08', committee: 'Budgetausschuss' }), vorlage('6 d.B.', { date: '2026-12-09' })],
    ))
    expect(preview.rows.map((r) => r.citation)).toEqual(['5 d.B.', '4/A', '1/A'])
    expect(preview.rows).toHaveLength(LEVEL_PREVIEW_ROWS)
    expect(preview.rows[0]!.movers).toBe('eingebracht vom Budgetausschuss')
    expect(preview.rows[1]!.movers).toBe('eingebracht von NEOS, ÖVP und SPÖ')
  })

  it('says none plainly, a failure as a gap, and waits for every source', () => {
    expect(openMotionsPreview(COALITION, sources([antrag(2, ['FPÖ'])], [])).empty).toBe(BUND_BLOCKS_DE.motions.empty)
    const failed = openMotionsPreview(COALITION, { ...sources([], []), antraege: { state: 'failed' as const, data: null } })
    expect(failed.box).toEqual({ failed: { text: 'Gerade nicht abrufbar: die offenen Anträge.' } })
    const loading = openMotionsPreview(COALITION, { ...sources([], []), vorlagen: { state: 'loading' as const, data: null } })
    expect(loading.box).toEqual({ loading: BUND_BLOCKS_DE.motions.loading })
  })
})

describe('/bund without the period\'s governing Klubs configured', () => {
  const ready = <T>(data: T) => ({ state: 'ready' as const, data })
  const sources = (antraege: AntragRow[], vorlagen: OpenVorlage[]) => ({
    vorlagen: ready(vorlagenAtTabsOf({ items: vorlagen, unread: 0 })),
    antraege: ready({ gp: 'XXVIII', items: antraege, notes: [] }),
  })

  it('keeps the committees\' motions under a heading without Klubs and says why the Klubs\' are missing', () => {
    expect(BUND_BLOCKS_DE.motions.heading(null)).toBe('Offene Anträge der Ausschüsse')
    expect(BUND_BLOCKS_DE.motions.to(null)).toBe('/bund/entwuerfe?status=open&eingebracht=ausschuesse')
    expect(BUND_BLOCKS_DE.motions.note(null)).toMatch(/^Anträge der Ausschüsse, zu denen jetzt eine Stellungnahme möglich ist\./)
    const preview = openMotionsPreview(null, sources(
      [antrag(1, COALITION, { date: '2026-12-01' })],
      [vorlage('5 d.B.', { kind: 'ausschussantrag', date: '2026-12-08', committee: 'Budgetausschuss' })],
    ))
    expect(preview.rows.map((r) => r.citation)).toEqual(['5 d.B.'])
    expect(preview.notes).toEqual(['Nicht im Monitor: welche Klubs in dieser Gesetzgebungsperiode die Bundesregierung bilden; ihre Initiativanträge stehen deshalb nicht hier.'])
    // „keine" still stands for the committees' motions beside that gap.
    expect(openMotionsPreview(null, sources([], [])).empty).toBe(BUND_BLOCKS_DE.motions.empty)
  })
})

describe('what the list counts and searches under „Eingebracht von"', () => {
  it('counts under a topic only the kinds the view holds: the motions, no draft', () => {
    const rows = { me: ['ME'], vorlagen: ['V'], antraege: ['A'] }
    expect(topicCountedRowsOf('', rows)).toEqual(['ME', 'V', 'A'])
    expect(topicCountedRowsOf('NEOS,ÖVP,SPÖ', rows)).toEqual(['V', 'A'])
  })

  it('does not run the full text under a value: its hits are drafts and Vorlagen, never motions', () => {
    const base = { bund: true, gp: 'XXVIII', eu: '', movers: '', art: '' as const }
    expect(fullTextAppliesTo(base)).toBe(true)
    expect(fullTextAppliesTo({ ...base, movers: 'koalition-ausschuesse' })).toBe(false)
    expect(fullTextAppliesTo({ ...base, eu: 'umsetzung' })).toBe(false)
    expect(fullTextAppliesTo({ ...base, gp: '' })).toBe(false)
    expect(fullTextAppliesTo({ ...base, bund: false })).toBe(false)
  })
})
