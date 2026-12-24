/**
 * The count of the monitor's own lists (`scripts/lib/datenlageCount.ts`),
 * its record (`shared/data/datenlage.json`) and the states `/datenlage`
 * keeps by hand (`shared/utils/datenlage.ts`), held against each other.
 *
 * THE FIGURES BELOW PIN THE RECORD OF 14.12.2026. A record regenerated
 * (`pnpm corpus:datenlage`) moves them on purpose: each moved number is
 * read against the answers and written here, never bent to pass. A rule of
 * the last block that fails on a new record says a state kept by hand no
 * longer holds: the state is checked against the source, and changed or
 * kept with a reason, not the rule.
 *
 * The figures at the cells are held here too (03.12.2026): Kärnten's Frist
 * and Salzburg's Textgegenüberstellung are composed from the record,
 * Burgenland's typed one must agree with it.
 */
import { describe, expect, it } from 'vitest'
import type { DatenlageLandCount, DatenlageRecord, LandCode, LandStage } from '../shared/types'
import { countLands, datenlageCount, dedupeRows, formatDatenlageRecord, fristStateOf, groupCount, hasDraftTgu, sortedKeys, type DatenlageAnswer, type DatenlageRow } from '../scripts/lib/datenlageCount'
import { DATENLAGE_SOURCES, type DatenlageSourceKey, type DatenlageStep } from '../shared/utils/datenlage'
import { datenlageCellDerived, datenlageCellMark } from '../shared/utils/datenlageCell'
import {
  DATENLAGE_COUNT,
  DATENLAGE_FIGURES,
  DATENLAGE_ROW_FIGURES,
  datenlageLinkFigures,
  deadlineDroppedFigure,
  gesetzTguFigure,
  kundmachungFigure,
  verordnungFristFigure,
  verordnungKundmachungFigure,
} from '../shared/utils/datenlageFigures'
import { LAND_CODES } from '../shared/utils/laender'

/** The drafts' figures of one source at one step, in the order the cell shows them. */
const figuresAt = (source: DatenlageSourceKey, step: DatenlageStep) => DATENLAGE_FIGURES.filter((f) => f.source === source && f.step === step)

/* ------------------------------------------------------------------ */
/* Fixture rows: no title of a real draft                              */
/* ------------------------------------------------------------------ */

function row(over: Partial<DatenlageRow> & Pick<DatenlageRow, 'id' | 'land'>): DatenlageRow {
  return { kind: 'gesetz', startedAt: null, deadline: null, active: false, documents: [], ...over }
}
const found = (over: Partial<LandStage> = {}): LandStage => ({ station: 'bgbl', label: 'kundgemacht', detail: null, date: null, ...over })
const answer = (query: string, items: DatenlageRow[], unavailable: LandCode[] = []): DatenlageAnswer => ({
  query,
  response: { items, sources: LAND_CODES.map((land) => ({ land, state: unavailable.includes(land) ? 'unavailable' : 'ok', listUrl: '' })) },
})

describe('the count of the lists', () => {
  it('keeps one row per Land and id, and of two copies the one that carries `stage`', () => {
    const running = row({ id: 'x-1', land: 'ooe', active: true })
    const period = row({ id: 'x-1', land: 'ooe', active: true, stage: null })
    const other = row({ id: 'x-1', land: 'sbg' })
    const rows = dedupeRows([answer('running', [running, other]), answer('gp', [period])])
    expect(rows).toHaveLength(2)
    expect(rows.find((r) => r.land === 'ooe')).toBe(period)
    // The first copy stays where neither or both carry `stage`.
    const first = row({ id: 'y', land: 'w', stage: null })
    expect(dedupeRows([answer('a', [first]), answer('b', [row({ id: 'y', land: 'w', stage: found() })])])[0]).toBe(first)
  })

  it('counts no Land an answer could not read: no zero, no counts', () => {
    const rec = datenlageCount([answer('a', [row({ id: 's', land: 'stmk' })]), answer('b', [], ['stmk'])], { date: '2026-12-03', gps: ['XXVIII'] })
    expect(rec.lands.stmk).toEqual({ read: false })
    expect(rec.lands.bgld).toMatchObject({ read: true, rows: 0 })
    expect(rec.answers).toEqual([{ query: 'a', rows: 1 }, { query: 'b', rows: 0 }])
  })

  it('splits open, closed and neither as the list does', () => {
    expect(fristStateOf({ active: true })).toBe('open')
    expect(fristStateOf({ active: false })).toBe('closed')
    expect(fristStateOf({ active: false, fristUnknown: 'notPublished' })).toBe('fristUnknown')
    const lands = countLands([row({ id: '1', land: 't', kind: 'verordnung', fristUnknown: 'notPublished' }), row({ id: '2', land: 't', active: true })], new Set())
    const t = lands.t as DatenlageLandCount
    expect([t.verordnung.fristUnknown.rows, t.verordnung.closed.rows, t.gesetz.open.rows]).toEqual([1, 0, 1])
  })

  it('counts the Frist: a start, an end, an end reckoned from a letter, and the oldest of each', () => {
    const g = groupCount([
      row({ id: '1', land: 'ktn', startedAt: '2024-01-02', deadline: '2024-02-01', deadlineFrom: { letterDate: '2024-01-02', weeks: 4 } }),
      row({ id: '2', land: 'ktn', deadline: '2023-05-01' }),
      row({ id: '3', land: 'ktn' }),
    ])
    expect(g.frist).toEqual({ startedAt: 1, deadline: 2, deadlineFrom: 1 })
    expect(g.oldest).toEqual({ startedAt: '2024-01-02', deadline: '2023-05-01' })
    expect(groupCount([]).oldest).toEqual({ startedAt: null, deadline: null })
  })

  it('counts the Kundmachung: found, by the monitor\'s search, with a second candidate, from the Land\'s record, and why a search left none', () => {
    const g = groupCount([
      row({ id: '1', land: 'sbg', stage: found({ via: 'suche', unique: false }) }),
      row({ id: '2', land: 'sbg', stage: found({ via: 'suche', unique: true }) }),
      row({ id: '3', land: 'sbg', stage: found({ via: 'suche' }) }),
      row({ id: '4', land: 'ooe', stage: found() }),
      row({ id: '5', land: 'sbg', lgblSearch: 'nicht-gefunden' }),
      row({ id: '6', land: 'sbg', lgblSearch: 'widerlegt' }),
      row({ id: '7', land: 'ooe', stage: { ...found(), station: 'rv' } }),
    ])
    expect(g.kundmachung).toEqual({ found: 4, bySearch: 3, notUnique: 1, byLand: 1, lgblSearch: { 'nicht-gefunden': 1, widerlegt: 1 } })
  })

  it('counts the furthest station, and how many are the monitor\'s join or search', () => {
    const g = groupCount([
      row({ id: '1', land: 'ktn', stage: { ...found(), station: 'rv', joined: true } }),
      row({ id: '2', land: 'ktn', stage: { ...found(), station: 'parlament', joined: true } }),
      row({ id: '3', land: 'ktn', stage: found({ via: 'suche' }) }),
      row({ id: '4', land: 'ooe', stage: null }),
      row({ id: '5', land: 'ooe', stage: 'unknown' }),
      row({ id: '6', land: 'bgld' }),
    ])
    expect(g.stations).toEqual({
      notFollowed: 1,
      none: 1,
      unknown: 1,
      rv: { rows: 1, joined: 1, bySearch: 0 },
      parlament: { rows: 1, joined: 1, bySearch: 0 },
      bgbl: { rows: 1, joined: 0, bySearch: 1 },
    })
  })

  it('takes a Textgegenüberstellung as the Land\'s page does, never the Regierungsvorlage\'s', () => {
    expect(hasDraftTgu({ documents: [{ title: 'Textgegenüberstellung' }] })).toBe(true)
    expect(hasDraftTgu({ documents: [{ title: 'TGÜ zum Entwurf' }] })).toBe(true)
    expect(hasDraftTgu({ documents: [{ title: 'Regierungsvorlage Textgegenüberstellung' }] })).toBe(false)
    expect(hasDraftTgu({ documents: [{ title: 'Entwurf' }, { title: 'Erläuterungen' }] })).toBe(false)
    const g = groupCount([row({ id: '1', land: 'vbg', documents: [{ title: 'Textgegenüberstellung' }] }), row({ id: '2', land: 'vbg', documents: [{ title: 'Entwurf' }] }), row({ id: '3', land: 'vbg' })])
    expect(g.tgu).toEqual({ withDocuments: 2, withTgu: 1 })
  })

  it('writes the record with sorted keys, two spaces and a trailing newline', () => {
    expect(JSON.stringify(sortedKeys({ b: 1, a: { d: [{ z: 1, y: 2 }], c: 2 } }))).toBe('{"a":{"c":2,"d":[{"y":2,"z":1}]},"b":1}')
    const text = formatDatenlageRecord(DATENLAGE_COUNT)
    expect(text.endsWith('}\n')).toBe(true)
    expect(text).toContain('\n  "answers"')
  })
})

/* ------------------------------------------------------------------ */
/* The committed record                                                */
/* ------------------------------------------------------------------ */

const r = DATENLAGE_COUNT
const land = (code: LandCode): DatenlageLandCount => {
  const c = r.lands[code]
  if (!c.read) throw new Error(`${code} is not read in the record`)
  return c
}
const closedSum = (code: LandCode, pick: (g: DatenlageLandCount['gesetz']['closed']) => number) => pick(land(code).gesetz.closed) + pick(land(code).verordnung.closed)
const openSum = (code: LandCode, pick: (g: DatenlageLandCount['gesetz']['open']) => number) => pick(land(code).gesetz.open) + pick(land(code).verordnung.open)

describe('the record of 14.12.2026', () => {
  it('has its shape: a day not in the future, the periods, every answer, every Land', () => {
    expect(r.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(r.gps.length).toBeGreaterThan(0)
    expect(r.answers.length).toBe(r.gps.length + 1)
    expect(Object.keys(r.lands).sort()).toEqual([...LAND_CODES].sort())
    for (const code of LAND_CODES) {
      const c = r.lands[code]
      if (!c.read) {
        expect(Object.keys(c), code).toEqual(['read'])
        continue
      }
      expect(c.gesetz.rows + c.verordnung.rows, code).toBe(c.rows)
      for (const kind of [c.gesetz, c.verordnung]) expect(kind.open.rows + kind.closed.rows + kind.fristUnknown.rows, code).toBe(kind.rows)
    }
    expect(LAND_CODES.reduce((s, code) => s + (r.lands[code].read ? (r.lands[code] as DatenlageLandCount).rows : 0), 0)).toBe(r.rows)
  })

  it('is the file as the script writes it', async () => {
    const { readFile } = await import('node:fs/promises')
    expect(await readFile(new URL('../shared/data/datenlage.json', import.meta.url), 'utf8')).toBe(formatDatenlageRecord(r))
  })

  it('holds the figures recounted from the four answers', () => {
    expect(r.date).toBe('2026-12-14')
    expect(r.gps).toEqual(['XXVI', 'XXVII', 'XXVIII'])
    expect(r.rows).toBe(1812)
    const perLand = { bgld: 585, ktn: 151, noe: 2, ooe: 102, sbg: 771, stmk: 176, t: 17, vbg: 3, w: 5 }
    for (const [code, rows] of Object.entries(perLand)) expect(land(code as LandCode).rows, code).toBe(rows)

    // Salzburg: the end of the Frist on open rows only.
    expect(closedSum('sbg', (g) => g.rows)).toBe(767)
    expect(closedSum('sbg', (g) => g.frist.deadline)).toBe(0)
    expect(openSum('sbg', (g) => g.rows)).toBe(4)
    expect(openSum('sbg', (g) => g.frist.deadline)).toBe(4)

    // Kärnten's law drafts: no start once closed, the end only in the archive of 2021; its
    // Verordnungen keep both.
    const ktn = land('ktn')
    expect([ktn.gesetz.closed.rows, ktn.gesetz.closed.frist.deadline, ktn.gesetz.closed.frist.startedAt]).toEqual([123, 23, 0])
    expect([ktn.gesetz.open.rows, ktn.gesetz.open.frist.deadline]).toEqual([3, 3])
    expect([ktn.verordnung.closed.rows, ktn.verordnung.closed.frist.deadline, ktn.verordnung.closed.frist.startedAt]).toEqual([23, 23, 18])

    // The Kundmachung.
    expect(closedSum('bgld', (g) => g.kundmachung.found)).toBe(508)
    expect(closedSum('bgld', (g) => g.rows)).toBe(583)
    expect(closedSum('bgld', (g) => g.kundmachung.bySearch)).toBe(508)
    expect(closedSum('bgld', (g) => g.kundmachung.notUnique)).toBe(203)
    expect(closedSum('sbg', (g) => g.kundmachung.found)).toBe(696)
    expect(closedSum('sbg', (g) => g.kundmachung.bySearch)).toBe(696)
    expect(closedSum('sbg', (g) => g.kundmachung.notUnique)).toBe(317)
    expect(closedSum('ktn', (g) => g.rows)).toBe(146)
    expect([ktn.gesetz.closed.kundmachung.found, ktn.verordnung.closed.kundmachung.found]).toEqual([98, 15])
    expect(closedSum('ktn', (g) => g.kundmachung.bySearch)).toBe(113)
    expect(closedSum('ktn', (g) => g.kundmachung.notUnique)).toBe(3)
    expect(closedSum('ooe', (g) => g.kundmachung.found)).toBe(83)
    expect(closedSum('ooe', (g) => g.kundmachung.bySearch)).toBe(0)
    const t = land('t').verordnung
    expect([t.rows, t.open.kundmachung.found + t.closed.kundmachung.found + t.fristUnknown.kundmachung.found]).toEqual([16, 3])
    expect([closedSum('w', (g) => g.rows), closedSum('w', (g) => g.kundmachung.found)]).toEqual([3, 0])

    // Kärnten's closed law drafts by furthest station.
    const s = ktn.gesetz.closed.stations
    expect([s.bgbl.rows, s.rv.rows, s.rv.joined, s.parlament.rows, s.parlament.joined]).toEqual([98, 15, 15, 7, 7])
    expect(s.notFollowed + s.none + s.unknown).toBe(3)

    // Vorarlberg: three drafts, each with its Textgegenüberstellung.
    const vbg = land('vbg')
    expect(vbg.rows).toBe(3)
    expect(vbg.gesetz.open.tgu.withTgu + vbg.gesetz.closed.tgu.withTgu + vbg.verordnung.open.tgu.withTgu).toBe(3)
  })
})

/* ------------------------------------------------------------------ */
/* The counts at their cells (04.12.2026)                              */
/* ------------------------------------------------------------------ */

/* The links the monitor makes itself and the end of the Frist a Land drops
 * stood as two tables between the first and the second sheet until
 * 04.12.2026 („Was der Monitor selbst erschließt", „Was wieder
 * verschwindet"); their counts are figures at their cells since. */
describe('the counts at their cells', () => {
  const line = (f: { source: string; step: string; text: string; population: string; date: string }) => `${f.source} · ${f.step}: ${f.text} — ${f.population}, ${f.date}`

  it('composes the link figures from the record, today\'s in these words', () => {
    expect(datenlageLinkFigures().map(line)).toEqual([
      'bund · kundmachung: Zu 263 fand der Monitor die Kundmachung. — 304 Verordnungsentwürfe seit 2024, 14.11.2026',
      'bgld · kundmachung: Zu 508 fand der Monitor die Kundmachung; bei 203 gab es mehr als einen Kandidaten. — 583 abgeschlossene Entwürfe, 14.12.2026',
      'ktn · way: Zu 108 fand der Monitor Regierungsvorlage und Beschluss. — 135 Entwürfe seit 2021, 23.10.2026',
      'ktn · kundmachung: Zu 113 fand der Monitor die Kundmachung; bei 3 gab es mehr als einen Kandidaten. — 146 abgeschlossene Entwürfe, 14.12.2026',
      'sbg · kundmachung: Zu 696 fand der Monitor die Kundmachung; bei 317 gab es mehr als einen Kandidaten. — 767 abgeschlossene Entwürfe, 14.12.2026',
      'stmk · kundmachung: Zu 147 fand der Monitor die Kundmachung; bei 28 gab es mehr als einen Kandidaten. — 175 abgeschlossene Entwürfe, 14.12.2026',
      't · kundmachung: Zu 3 fand der Monitor die Kundmachung. — 16 Verordnungsentwürfe, 14.12.2026',
      'w · kundmachung: Zu keinem fand der Monitor eine Kundmachung. — 3 abgeschlossene Entwürfe, 14.12.2026',
    ])
    for (const f of datenlageLinkFigures()) expect(DATENLAGE_FIGURES, `${f.source} · ${f.step}`).toContainEqual(f)
  })

  it('composes the dropped Frist from the record: Kärnten\'s Gesetzesentwürfe first at the cell, then the Verordnungsentwürfe; Salzburg\'s all', () => {
    expect(figuresAt('ktn', 'frist').map(line)).toEqual([
      'ktn · frist: Von 123 abgeschlossenen tragen 23 das Ende der Frist, von 3 laufenden alle. — 126 Gesetzesentwürfe in den Zeiträumen der XXVI. bis XXVIII. Gesetzgebungsperiode, 14.12.2026',
      'ktn · frist: Die Frist steht bei 14 auf der Seite, bei 11 ist sie aus dem Anschreiben gerechnet. — 25 Verordnungsentwürfe, 14.12.2026',
    ])
    expect(figuresAt('sbg', 'frist').map(line)).toEqual([
      'sbg · frist: Von 767 abgeschlossenen trägt keiner das Ende der Frist, von 4 laufenden tragen es alle. — 771 Entwürfe in den Zeiträumen der XXVI. bis XXVIII. Gesetzgebungsperiode, 14.12.2026',
    ])
  })

  it('puts the Bund\'s join of RIS and Parliament under its row, at no step', () => {
    expect(DATENLAGE_ROW_FIGURES).toEqual({ bund: [{ text: 'Zu 162 fand der Monitor den Datensatz im RIS.', population: '163 Ministerialentwürfe der XXVIII. Gesetzgebungsperiode', date: '18.11.2026' }] })
    expect(DATENLAGE_FIGURES.some((f) => f.text.includes('Datensatz im RIS'))).toBe(false)
  })

  it('stands every count of the two old tables at a cell the monitor works out itself, or one whose mark is `partial`', () => {
    const counts = [...datenlageLinkFigures(), ...figuresAt('ktn', 'frist').slice(0, 1), ...figuresAt('sbg', 'frist')]
    expect(counts).toHaveLength(10)
    for (const f of counts) {
      const cell = DATENLAGE_SOURCES.find((s) => s.key === f.source)!.cells[f.step]
      // Burgenland's Kundmachung is worked out beside a source that names it (04.12.2026).
      // Kärnten's keep their dated counts from before 24.12.2026, when its reading ended.
      expect(datenlageCellDerived(cell) || datenlageCellMark(cell) === 'partial' || f.source === 'ktn', `${f.source} · ${f.step}`).toBe(true)
    }
  })

  it('moves with the record, never with typed copy: the three endings of the Kundmachung sentence, one and none', () => {
    const moved = structuredClone(r) as DatenlageRecord
    const bgld = moved.lands.bgld as DatenlageLandCount
    bgld.gesetz.closed.kundmachung.found += 1000
    bgld.gesetz.closed.kundmachung.bySearch += 1000
    bgld.gesetz.closed.kundmachung.notUnique = 0
    bgld.verordnung.closed.kundmachung.notUnique = 0
    expect(kundmachungFigure('bgld', moved).text).toBe('Zu 1.508 fand der Monitor die Kundmachung, jedes Mal mit einem einzigen Kandidaten.')
    // A find from the Land's own record had no candidates: the clause goes.
    bgld.gesetz.closed.kundmachung.bySearch -= 1
    expect(kundmachungFigure('bgld', moved).text).toBe('Zu 1.508 fand der Monitor die Kundmachung.')
    // One find is „einem", one closed draft „1 abgeschlossener Entwurf".
    const w = moved.lands.w as DatenlageLandCount
    w.gesetz.closed.kundmachung.found = 1
    w.gesetz.closed.kundmachung.bySearch = 1
    w.verordnung.closed.kundmachung.found = 0
    w.verordnung.closed.kundmachung.bySearch = 0
    w.gesetz.closed.kundmachung.notUnique = 0
    w.verordnung.closed.kundmachung.notUnique = 0
    w.verordnung.closed.rows = 0
    w.gesetz.closed.rows = 1
    expect(kundmachungFigure('w', moved)).toEqual({ text: 'Zu einem fand der Monitor die Kundmachung, jedes Mal mit einem einzigen Kandidaten.', population: '1 abgeschlossener Entwurf', date: '14.12.2026' })
    const t = moved.lands.t as DatenlageLandCount
    for (const g of [t.verordnung.open, t.verordnung.closed, t.verordnung.fristUnknown]) g.kundmachung.found = 0
    expect(verordnungKundmachungFigure('t', moved).text).toBe('Zu keinem fand der Monitor eine Kundmachung.')
    // A Land the record could not read says so, never a zero.
    moved.lands.sbg = { read: false }
    moved.date = '2027-01-15'
    expect(kundmachungFigure('sbg', moved)).toEqual({ text: 'Gerade nicht abrufbar: die Liste des Landes, als am 15.01.2027 gezählt wurde.', population: 'abgeschlossene Entwürfe', date: '15.01.2027' })
    expect(deadlineDroppedFigure('sbg', ['gesetz'], moved)).toEqual({ text: 'Gerade nicht abrufbar: die Liste des Landes, als am 15.01.2027 gezählt wurde.', population: 'Gesetzesentwürfe', date: '15.01.2027' })
    // Kärnten's drafts are not read since 24.12.2026: a later count says that, no outage.
    moved.lands.ktn = { read: false }
    expect(kundmachungFigure('ktn', moved).text).toBe('Nicht im Monitor: Entwürfe aus Kärnten. Die Website des Landes ist für Programme gesperrt.')
    moved.lands.t = { read: false }
    expect(verordnungKundmachungFigure('t', moved)).toEqual({ text: 'Gerade nicht abrufbar: die Liste des Landes, als am 15.01.2027 gezählt wurde.', population: 'Verordnungsentwürfe', date: '15.01.2027' })
  })

  it('moves the dropped Frist with the record: „trägt" with „keiner" and one, „tragen" otherwise', () => {
    const moved = structuredClone(r) as DatenlageRecord
    const g = (moved.lands.sbg as DatenlageLandCount).gesetz
    g.closed.frist.deadline = 1
    expect(deadlineDroppedFigure('sbg', ['gesetz', 'verordnung'], moved).text).toBe('Von 767 abgeschlossenen trägt 1 das Ende der Frist, von 4 laufenden tragen es alle.')
    g.closed.frist.deadline = 5
    expect(deadlineDroppedFigure('sbg', ['gesetz', 'verordnung'], moved).text).toBe('Von 767 abgeschlossenen tragen 5 das Ende der Frist, von 4 laufenden alle.')
  })

  it('says „alle" only of more than one, and gives each half the verb its number takes', () => {
    const moved = structuredClone(r) as DatenlageRecord
    const g = (moved.lands.ktn as DatenlageLandCount).gesetz
    const set = (closed: [number, number], open: [number, number]) => {
      ;[g.closed.rows, g.closed.frist.deadline] = closed
      ;[g.open.rows, g.open.frist.deadline] = open
      return deadlineDroppedFigure('ktn', ['gesetz'], moved)
    }
    // One of one is „1", never „alle", with „trägt" on both halves.
    expect(set([1, 1], [1, 1]).text).toBe('Von 1 abgeschlossenen trägt 1 das Ende der Frist, von 1 laufenden 1.')
    expect(set([1, 0], [1, 1]).text).toBe('Von 1 abgeschlossenen trägt keiner das Ende der Frist, von 1 laufenden 1.')
    // „alle" of more than one takes „tragen"; the half whose number differs says its own verb.
    expect(set([2, 2], [3, 3]).text).toBe('Von 2 abgeschlossenen tragen alle das Ende der Frist, von 3 laufenden alle.')
    expect(set([2, 2], [1, 0]).text).toBe('Von 2 abgeschlossenen tragen alle das Ende der Frist, von 1 laufenden trägt es keiner.')
    expect(set([3, 0], [2, 2]).text).toBe('Von 3 abgeschlossenen trägt keiner das Ende der Frist, von 2 laufenden tragen es alle.')
    // One draft in all is „1 Gesetzesentwurf".
    expect(set([1, 0], [0, 0]).population).toMatch(/^1 Gesetzesentwurf in /)
  })

  it('counts one Verordnungsentwurf in the singular', () => {
    const moved = structuredClone(r) as DatenlageRecord
    const t = moved.lands.t as DatenlageLandCount
    t.verordnung.rows = 1
    expect(verordnungKundmachungFigure('t', moved).population).toBe('1 Verordnungsentwurf')
    const k = moved.lands.ktn as DatenlageLandCount
    k.verordnung.rows = 1
    expect(verordnungFristFigure('ktn', moved).population).toBe('1 Verordnungsentwurf')
  })

  it('names each figure once: no link figure stands twice at its cell', () => {
    const keys = DATENLAGE_FIGURES.map((f) => `${f.source} · ${f.step} · ${f.text}`)
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([])
    expect(DATENLAGE_FIGURES.filter((f) => f.step === 'tgu' && f.source === 'bund').some((f) => f.text.startsWith('Zu 162'))).toBe(false)
  })
})

/* ------------------------------------------------------------------ */
/* A figure built from the record                                      */
/* ------------------------------------------------------------------ */

describe('Kärnten\'s Frist of its Verordnungsentwürfe, from the record', () => {
  it('composes the figure at its cell from the counts, with the record\'s day', () => {
    // Second at the cell since 04.12.2026: the dropped end of the Gesetzesentwürfe's Frist stands first.
    expect(figuresAt('ktn', 'frist').slice(1)).toEqual([{
      source: 'ktn',
      step: 'frist',
      text: 'Die Frist steht bei 14 auf der Seite, bei 11 ist sie aus dem Anschreiben gerechnet.',
      population: '25 Verordnungsentwürfe',
      date: '14.12.2026',
    }])
    const v = land('ktn').verordnung
    const all = [v.open, v.closed, v.fristUnknown]
    expect(v.rows).toBe(25)
    expect(all.reduce((s, g) => s + g.frist.deadline, 0)).toBe(25)
    expect(all.reduce((s, g) => s + g.frist.deadlineFrom, 0)).toBe(11)
  })

  it('moves with the record: a missing Frist gets its clause, a zero none, an unread Land no count', () => {
    const moved = structuredClone(r) as DatenlageRecord
    const v = (moved.lands.ktn as DatenlageLandCount).verordnung
    v.closed.rows += 3
    v.rows += 3
    expect(verordnungFristFigure('ktn', moved).text).toBe('Die Frist steht bei 14 auf der Seite, bei 11 ist sie aus dem Anschreiben gerechnet, bei 3 fehlt sie.')
    v.closed.frist.deadlineFrom = 0
    v.open.frist.deadlineFrom = 0
    expect(verordnungFristFigure('ktn', moved).text).toBe('Die Frist steht bei 25 auf der Seite, bei 3 fehlt sie.')
    moved.lands.ktn = { read: false }
    moved.date = '2027-01-15'
    // Not read since 24.12.2026 (`closedSources.ts`), so no outage.
    expect(verordnungFristFigure('ktn', moved)).toEqual({ text: 'Nicht im Monitor: Entwürfe aus Kärnten. Die Website des Landes ist für Programme gesperrt.', population: 'Verordnungsentwürfe', date: '15.01.2027' })
  })
})

describe('Salzburg\'s Textgegenüberstellung of its Gesetzesentwürfe, from the record (03.12.2026)', () => {
  it('composes the figure at its cell from the counts, with the record\'s periods and day', () => {
    expect(figuresAt('sbg', 'tgu')).toEqual([{
      source: 'sbg',
      step: 'tgu',
      text: '93 haben eine Textgegenüberstellung (39 %).',
      population: '239 Gesetzesentwürfe in den Zeiträumen der XXVI. bis XXVIII. Gesetzgebungsperiode',
      date: '14.12.2026',
    }])
    const g = land('sbg').gesetz
    expect(g.rows).toBe(239)
    expect([g.open, g.closed, g.fristUnknown].reduce((s, x) => s + x.tgu.withTgu, 0)).toBe(93)
  })

  it('moves with the record: its counts, its periods, an unread Land no count', () => {
    const moved = structuredClone(r) as DatenlageRecord
    const g = (moved.lands.sbg as DatenlageLandCount).gesetz
    g.open.tgu.withTgu += 1000
    g.open.rows += 1000
    g.rows += 1000
    moved.gps = ['XXVIII']
    moved.date = '2027-01-15'
    expect(gesetzTguFigure('sbg', moved)).toEqual({
      text: '1.093 haben eine Textgegenüberstellung (88 %).',
      population: '1.239 Gesetzesentwürfe im Zeitraum der XXVIII. Gesetzgebungsperiode',
      date: '15.01.2027',
    })
    moved.gps = ['XXVII', 'XXVIII']
    expect(gesetzTguFigure('sbg', moved).population).toBe('1.239 Gesetzesentwürfe in den Zeiträumen der XXVII. und XXVIII. Gesetzgebungsperiode')
    moved.lands.sbg = { read: false }
    expect(gesetzTguFigure('sbg', moved)).toEqual({ text: 'Gerade nicht abrufbar: die Liste des Landes, als am 15.01.2027 gezählt wurde.', population: 'Gesetzesentwürfe', date: '15.01.2027' })
  })
})

/* ------------------------------------------------------------------ */
/* The hand-kept states against the record                             */
/* ------------------------------------------------------------------ */

const LANDS = DATENLAGE_SOURCES.filter((s): s is typeof s & { key: LandCode } => (LAND_CODES as readonly string[]).includes(s.key))
/** The Länder the record could read, with their counts; an unread Land is skipped by every rule. */
const readLands = LANDS.flatMap((source) => (r.lands[source.key].read ? [{ source, c: r.lands[source.key] as DatenlageLandCount }] : []))
const kinds = (c: DatenlageLandCount) => [c.gesetz, c.verordnung]
const groups = (c: DatenlageLandCount) => kinds(c).flatMap((k) => [k.open, k.closed, k.fristUnknown])

/* „Abstimmung" (05.12.2026) has no rule here: the lists carry no vote, so no count of
 * them can decide its cells. They rest on the readers' caches and the memos named beside
 * them (`LAND_VOTE` in `shared/utils/datenlage.ts`). */
describe('the states kept by hand, against the record', () => {
  it('reads at least one Land, so no rule passes by silence', () => {
    expect(readLands.length).toBeGreaterThan(0)
  })

  /* A list count sees what the monitor's list holds, not what the Land's
   * site holds beyond it: „no closed row" is what a Land without an archive
   * leaves, but also what a reader that stopped at the running page would. */
  it('Archive „nicht veröffentlicht": the lists hold no closed draft', () => {
    for (const { source, c } of readLands.filter(({ source }) => datenlageCellMark(source.cells.archive) === 'none')) {
      expect(kinds(c).reduce((s, k) => s + k.closed.rows, 0), source.key).toBe(0)
    }
  })

  /* Closed rows prove an archive is read; they cannot show how far back it
   * reaches or whether it is complete. */
  it('Archive „veröffentlicht": the lists hold closed drafts', () => {
    for (const { source, c } of readLands.filter(({ source }) => datenlageCellMark(source.cells.archive) === 'published')) {
      expect(kinds(c).reduce((s, k) => s + k.closed.rows, 0), source.key).toBeGreaterThan(0)
    }
  })

  /* No start on any row shows the monitor's reading has none; whether the
   * Land prints one where the reader does not look, a count cannot tell.
   * „Beginn nicht genannt" until the cell's two texts became one (03.12.2026). */
  it('Frist „ohne Beginn": no row has a start', () => {
    const noStart = readLands.filter(({ source }) => source.cells.frist.text === 'ohne Beginn')
    expect(noStart.map(({ source }) => source.key)).toEqual(['bgld', 'noe', 'vbg'])
    for (const { source, c } of noStart) {
      expect(groups(c).reduce((s, g) => s + g.frist.startedAt, 0), source.key).toBe(0)
    }
  })

  /* Every row with both dates shows the list carries them; it cannot show
   * the Land's dates are right. */
  it('Frist „veröffentlicht": every row has a start and an end', () => {
    for (const { source, c } of readLands.filter(({ source }) => datenlageCellMark(source.cells.frist) === 'published')) {
      for (const g of groups(c)) {
        expect(g.frist.startedAt, `${source.key} start`).toBe(g.rows)
        expect(g.frist.deadline, `${source.key} end`).toBe(g.rows)
      }
    }
  })

  /* „Derived" (`inferred` until 04.12.2026) says the Land names none: every find is then the monitor's
   * search. A count cannot show the Land names none where its list is not
   * read, only that the monitor took none from the Land. */
  it('Kundmachung „nicht veröffentlicht, vom Monitor selbst zugeordnet": every find is the monitor\'s search', () => {
    for (const { source, c } of readLands.filter(({ source }) => datenlageCellMark(source.cells.kundmachung) === 'derived')) {
      const all = groups(c)
      expect(all.reduce((s, g) => s + g.kundmachung.bySearch, 0), source.key).toBe(all.reduce((s, g) => s + g.kundmachung.found, 0))
    }
  })

  /* Verordnung rows show the Land publishes some and the monitor reads
   * them; not that it publishes all. */
  it('Verordnungsentwürfe „veröffentlicht": the lists hold Verordnungsentwürfe', () => {
    for (const { source, c } of readLands.filter(({ source }) => datenlageCellMark(source.cells.verordnungen) === 'published')) {
      expect(c.verordnung.rows, source.key).toBeGreaterThan(0)
    }
  })

  /* Burgenland's typed figure (datenlage-pruefung.md, 14.11.2026): 6 with a
   * Textgegenüberstellung among 241 Gesetzesentwürfe of three periods,
   * 71 + 130 + 40 (one line per period until 04.12.2026). The record holds
   * the same lists and must give the same total and the same 6. It has no
   * split by period, so that all 6 lie in the period of GP XXVII and none
   * in the two others, it cannot show. */
  it('Burgenland\'s figure „Textgegenüberstellung": its Gesetzesentwürfe and those with a Textgegenüberstellung are the record\'s', () => {
    if (!r.lands.bgld.read) return
    const [figure] = figuresAt('bgld', 'tgu')
    const numbers = `${figure!.text} ${figure!.population}`.match(/\d+/g)!.map(Number)
    // „6 haben …" and „241 Gesetzesentwürfe …", the periods written out, so no other digit.
    const [withTgu, total] = numbers
    expect(numbers).toEqual([6, 241])
    expect(71 + 130 + 40, 'the three periods of datenlage-pruefung.md').toBe(total)
    const g = land('bgld').gesetz
    expect(total, 'Gesetzesentwürfe').toBe(g.rows)
    expect([g.open, g.closed, g.fristUnknown].reduce((s, x) => s + x.tgu.withTgu, 0), 'with a Textgegenüberstellung').toBe(withTgu)
  })

  /* The two figures of the dropped Frist (`deadlineDroppedFigure`, two rows
   * of „Was wieder verschwindet" until 04.12.2026): the field stands on
   * every open row and on not every closed one. The count shows the list
   * drops it; that the Land drops it, and not the monitor's reading of the
   * archive, rests on the reader's source (the archive page carries no
   * such field). Salzburg drops it on every closed row; Kärnten keeps it
   * in its archive of 2021 („Begutachtungsfrist: 16.12.2021", read since
   * 14.12.2026), which the cell names. */
  it('the dropped Frist: the end of the Frist stands on every open row and not on every closed one', () => {
    const cases: [LandCode, ('gesetz' | 'verordnung')[]][] = [['ktn', ['gesetz']], ['sbg', ['gesetz', 'verordnung']]]
    for (const [code, ks] of cases) {
      if (!r.lands[code].read) continue
      const c = r.lands[code] as DatenlageLandCount
      for (const kind of ks) {
        expect(c[kind].open.frist.deadline, `${code} ${kind} open`).toBe(c[kind].open.rows)
        if (code === 'sbg') expect(c[kind].closed.frist.deadline, `${code} ${kind} closed`).toBe(0)
      }
    }
    // Kärnten: the end on some closed rows, the oldest from the archive of 2021, never on all.
    if (r.lands.ktn.read) {
      const closed = (r.lands.ktn as DatenlageLandCount).gesetz.closed
      expect(closed.frist.deadline, 'ktn gesetz closed').toBeGreaterThan(0)
      expect(closed.frist.deadline, 'ktn gesetz closed').toBeLessThan(closed.rows)
      expect(closed.oldest.deadline?.slice(0, 4), 'ktn gesetz closed, oldest end').toBe('2021')
    }
  })
})
