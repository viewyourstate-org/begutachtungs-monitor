/**
 * The count of the monitor's own lists (`scripts/lib/datenlageCount.ts`),
 * its record (`shared/data/datenlage.json`) and the states `/datenlage`
 * keeps by hand (`shared/utils/datenlage.ts`), held against each other.
 *
 * THE FIGURES BELOW PIN THE RECORD OF 03.12.2026. A record regenerated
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
import {
  DATENLAGE_COUNT,
  DATENLAGE_FIGURES,
  DATENLAGE_SOURCES,
  datenlageErschlossen,
  datenlageFiguresAt,
  datenlageVerschwindet,
  gesetzTguFigure,
  verordnungFristFigure,
} from '../shared/utils/datenlage'
import { LAND_CODES } from '../shared/utils/laender'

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
    expect(fristStateOf({ active: false, fristUnknown: true })).toBe('fristUnknown')
    const lands = countLands([row({ id: '1', land: 't', kind: 'verordnung', fristUnknown: true }), row({ id: '2', land: 't', active: true })], new Set())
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

describe('the record of 03.12.2026', () => {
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
    expect(r.date).toBe('2026-12-03')
    expect(r.gps).toEqual(['XXVI', 'XXVII', 'XXVIII'])
    expect(r.rows).toBe(1625)
    const perLand = { bgld: 585, ktn: 144, noe: 5, ooe: 100, sbg: 770, t: 16, vbg: 3, w: 2 }
    for (const [code, rows] of Object.entries(perLand)) expect(land(code as LandCode).rows, code).toBe(rows)
    expect(r.lands.stmk).toEqual({ read: false })

    // Salzburg: the end of the Frist on open rows only.
    expect(closedSum('sbg', (g) => g.rows)).toBe(764)
    expect(closedSum('sbg', (g) => g.frist.deadline)).toBe(0)
    expect(openSum('sbg', (g) => g.rows)).toBe(6)
    expect(openSum('sbg', (g) => g.frist.deadline)).toBe(6)

    // Kärnten's law drafts: neither start nor end once closed; its Verordnungen keep both.
    const ktn = land('ktn')
    expect([ktn.gesetz.closed.rows, ktn.gesetz.closed.frist.deadline, ktn.gesetz.closed.frist.startedAt]).toEqual([116, 0, 0])
    expect([ktn.gesetz.open.rows, ktn.gesetz.open.frist.deadline]).toEqual([3, 3])
    expect([ktn.verordnung.closed.rows, ktn.verordnung.closed.frist.deadline, ktn.verordnung.closed.frist.startedAt]).toEqual([23, 23, 18])

    // The Kundmachung.
    expect(closedSum('bgld', (g) => g.kundmachung.found)).toBe(507)
    expect(closedSum('bgld', (g) => g.rows)).toBe(580)
    expect(closedSum('bgld', (g) => g.kundmachung.bySearch)).toBe(507)
    expect(closedSum('bgld', (g) => g.kundmachung.notUnique)).toBe(204)
    expect(closedSum('sbg', (g) => g.kundmachung.found)).toBe(692)
    expect(closedSum('sbg', (g) => g.kundmachung.bySearch)).toBe(692)
    expect(closedSum('sbg', (g) => g.kundmachung.notUnique)).toBe(315)
    expect(closedSum('ktn', (g) => g.rows)).toBe(139)
    expect([ktn.gesetz.closed.kundmachung.found, ktn.verordnung.closed.kundmachung.found]).toEqual([91, 15])
    expect(closedSum('ktn', (g) => g.kundmachung.bySearch)).toBe(106)
    expect(closedSum('ktn', (g) => g.kundmachung.notUnique)).toBe(0)
    expect(closedSum('ooe', (g) => g.kundmachung.found)).toBe(83)
    expect(closedSum('ooe', (g) => g.kundmachung.bySearch)).toBe(0)
    const t = land('t').verordnung
    expect([t.rows, t.open.kundmachung.found + t.closed.kundmachung.found + t.fristUnknown.kundmachung.found]).toEqual([15, 3])
    expect([closedSum('w', (g) => g.rows), closedSum('w', (g) => g.kundmachung.found)]).toEqual([2, 0])

    // Kärnten's closed law drafts by furthest station.
    const s = ktn.gesetz.closed.stations
    expect([s.bgbl.rows, s.rv.rows, s.rv.joined, s.parlament.rows, s.parlament.joined]).toEqual([91, 15, 15, 9, 9])
    expect(s.notFollowed + s.none + s.unknown).toBe(1)

    // Vorarlberg: three drafts, each with its Textgegenüberstellung.
    const vbg = land('vbg')
    expect(vbg.rows).toBe(3)
    expect(vbg.gesetz.open.tgu.withTgu + vbg.gesetz.closed.tgu.withTgu + vbg.verordnung.open.tgu.withTgu).toBe(3)
  })
})

/* ------------------------------------------------------------------ */
/* The two tables                                                      */
/* ------------------------------------------------------------------ */

describe('the tables of /datenlage', () => {
  it('composes the counted figures from the record, today\'s in these words', () => {
    const counted = datenlageErschlossen().rows.map((row) => `${row.source} · ${row.what}: ${row.counted}`)
    expect(counted).toEqual([
      'Bund · Der Datensatz im RIS zu einem Ministerialentwurf: 162 von 163 Ministerialentwürfen der XXVIII. GP (18.11.2026)',
      'Bund · Die Kundmachung einer Verordnung: 85,4 % von 294 Verordnungsentwürfen seit 2024 (Oktober 2026)',
      'Burgenland · Die Kundmachung: 507 von 580 abgeschlossenen Entwürfen gefunden; bei 204 gab es mehr als einen Kandidaten',
      'Kärnten · Regierungsvorlage und Beschluss: 108 von 135 Entwürfen seit 2021 (23.10.2026)',
      'Kärnten · Die Kundmachung: 106 von 139 abgeschlossenen Entwürfen gefunden, jedes Mal mit einem einzigen Kandidaten',
      'Salzburg · Die Regierungsvorlage: nicht gezählt',
      'Salzburg · Die Kundmachung: 692 von 764 abgeschlossenen Entwürfen gefunden; bei 315 gab es mehr als einen Kandidaten',
      'Steiermark · Die Kundmachung: am 03.12.2026 nicht abrufbar',
      'Tirol · Die Kundmachung einer Verordnung: 3 von 15 Verordnungsentwürfen gefunden',
      'Wien · Die Kundmachung: 2 abgeschlossene Entwürfe, zu keinem eine gefunden',
    ])
    const gone = datenlageVerschwindet().rows
    expect(gone.map((row) => row.source)).toEqual(['Kärnten', 'Niederösterreich', 'Salzburg', 'Tirol', 'Vorarlberg', 'Wien'])
    expect(gone[0]!.when).toBe('Mit dem Abschluss der Begutachtung: von 116 abgeschlossenen Gesetzesentwürfen trägt es keiner, von 3 laufenden alle')
    expect(gone[2]!.when).toBe('Mit dem Abschluss der Begutachtung: von 764 abgeschlossenen Entwürfen trägt es keiner, von 6 laufenden alle')
  })

  it('moves with the record, never with typed copy', () => {
    const moved = structuredClone(r) as DatenlageRecord
    const bgld = moved.lands.bgld as DatenlageLandCount
    bgld.gesetz.closed.kundmachung.found += 1000
    bgld.gesetz.closed.kundmachung.bySearch += 1000
    bgld.gesetz.closed.kundmachung.notUnique = 0
    bgld.verordnung.closed.kundmachung.notUnique = 0
    expect(datenlageErschlossen(moved).rows[2]!.counted).toBe('1.507 von 580 abgeschlossenen Entwürfen gefunden, jedes Mal mit einem einzigen Kandidaten')
    // A find from the Land's own record had no candidates: the clause goes.
    bgld.gesetz.closed.kundmachung.bySearch -= 1
    expect(datenlageErschlossen(moved).rows[2]!.counted).toBe('1.507 von 580 abgeschlossenen Entwürfen gefunden')
    moved.lands.ktn = { read: false }
    moved.date = '2027-01-15'
    expect(datenlageErschlossen(moved).rows[4]!.counted).toBe('am 15.01.2027 nicht abrufbar')
    expect(datenlageVerschwindet(moved).rows[0]!.when).toBe('am 15.01.2027 nicht abrufbar')
  })

  it('names each figure once: the five that moved into the table are not among the cells\' figures', () => {
    const at = (source: string, step: string) => DATENLAGE_FIGURES.filter((f) => f.source === source && f.step === step).map((f) => f.text)
    expect(at('bund', 'tgu').some((t) => t.startsWith('Zu 162 findet der Monitor'))).toBe(false)
    expect(at('bund', 'kundmachung')).toEqual([])
    expect(at('ktn', 'way')).toEqual([])
    expect(at('ktn', 'kundmachung')).toEqual([])
    expect(at('t', 'kundmachung')).toEqual([])
  })
})

/* ------------------------------------------------------------------ */
/* A figure built from the record                                      */
/* ------------------------------------------------------------------ */

describe('Kärnten\'s Frist of its Verordnungsentwürfe, from the record', () => {
  it('composes the figure at its cell from the counts, with the record\'s day', () => {
    expect(datenlageFiguresAt('ktn', 'frist')).toEqual([{
      source: 'ktn',
      step: 'frist',
      text: 'Die Frist steht bei 14 auf der Seite, bei 11 ist sie aus dem Anschreiben gerechnet.',
      population: '25 Verordnungsentwürfe',
      date: '03.12.2026',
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
    expect(verordnungFristFigure('ktn', moved)).toEqual({ text: 'am 15.01.2027 nicht abrufbar', population: 'Verordnungsentwürfe', date: '15.01.2027' })
  })
})

describe('Salzburg\'s Textgegenüberstellung of its Gesetzesentwürfe, from the record (03.12.2026)', () => {
  it('composes the figure at its cell from the counts, with the record\'s periods and day', () => {
    expect(datenlageFiguresAt('sbg', 'tgu')).toEqual([{
      source: 'sbg',
      step: 'tgu',
      text: '93 haben eine Textgegenüberstellung (39 %).',
      population: '239 Gesetzesentwürfe in den Zeiträumen der XXVI. bis XXVIII. GP',
      date: '03.12.2026',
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
      population: '1.239 Gesetzesentwürfe im Zeitraum der XXVIII. GP',
      date: '15.01.2027',
    })
    moved.gps = ['XXVII', 'XXVIII']
    expect(gesetzTguFigure('sbg', moved).population).toBe('1.239 Gesetzesentwürfe in den Zeiträumen der XXVII. und XXVIII. GP')
    moved.lands.sbg = { read: false }
    expect(gesetzTguFigure('sbg', moved)).toEqual({ text: 'am 15.01.2027 nicht abrufbar', population: 'Gesetzesentwürfe', date: '15.01.2027' })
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

describe('the states kept by hand, against the record', () => {
  it('reads at least one Land, so no rule passes by silence', () => {
    expect(readLands.length).toBeGreaterThan(0)
  })

  /* A list count sees what the monitor's list holds, not what the Land's
   * site holds beyond it: „no closed row" is what a Land without an archive
   * leaves, but also what a reader that stopped at the running page would. */
  it('Archive „nicht veröffentlicht": the lists hold no closed draft', () => {
    for (const { source, c } of readLands.filter(({ source }) => source.cells.archive.state === 'notPublished')) {
      expect(kinds(c).reduce((s, k) => s + k.closed.rows, 0), source.key).toBe(0)
    }
  })

  /* Closed rows prove an archive is read; they cannot show how far back it
   * reaches or whether it is complete. */
  it('Archive „veröffentlicht": the lists hold closed drafts', () => {
    for (const { source, c } of readLands.filter(({ source }) => source.cells.archive.state === 'published')) {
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
    for (const { source, c } of readLands.filter(({ source }) => source.cells.frist.state === 'published')) {
      for (const g of groups(c)) {
        expect(g.frist.startedAt, `${source.key} start`).toBe(g.rows)
        expect(g.frist.deadline, `${source.key} end`).toBe(g.rows)
      }
    }
  })

  /* „Inferred" says the Land names none: every find is then the monitor's
   * search. A count cannot show the Land names none where its list is not
   * read, only that the monitor took none from the Land. */
  it('Kundmachung „nicht genannt, vom Monitor erschlossen": every find is the monitor\'s search', () => {
    for (const { source, c } of readLands.filter(({ source }) => source.cells.kundmachung.state === 'inferred')) {
      const all = groups(c)
      expect(all.reduce((s, g) => s + g.kundmachung.bySearch, 0), source.key).toBe(all.reduce((s, g) => s + g.kundmachung.found, 0))
    }
  })

  /* Verordnung rows show the Land publishes some and the monitor reads
   * them; not that it publishes all. */
  it('Verordnungsentwürfe „veröffentlicht": the lists hold Verordnungsentwürfe', () => {
    for (const { source, c } of readLands.filter(({ source }) => source.cells.verordnungen.state === 'published')) {
      expect(c.verordnung.rows, source.key).toBeGreaterThan(0)
    }
  })

  /* Burgenland's typed figure (datenlage-pruefung.md, 14.11.2026): 6 with a
   * Textgegenüberstellung among 71 + 130 + 40 Gesetzesentwürfe of three
   * periods. The record holds the same lists and must give the same total
   * and the same 6. It has no split by period, so that all 6 lie in the
   * period of GP XXVII and none in the two others, it cannot show. */
  it('Burgenland\'s figure „Textgegenüberstellung": its Gesetzesentwürfe and those with a Textgegenüberstellung are the record\'s', () => {
    if (!r.lands.bgld.read) return
    const [figure] = datenlageFiguresAt('bgld', 'tgu')
    const numbers = `${figure!.text} ${figure!.population}`.match(/\d+/g)!.map(Number)
    // „6 haben …; … der XXVI. GP (71) und der XXVIII. GP (40) …" and „130 Gesetzesentwürfe …".
    const [withTgu, xxvi, xxviii, xxvii] = numbers
    expect([withTgu, xxvi, xxviii, xxvii]).toEqual([6, 71, 40, 130])
    const g = land('bgld').gesetz
    expect(xxvi! + xxvii! + xxviii!, 'Gesetzesentwürfe').toBe(g.rows)
    expect([g.open, g.closed, g.fristUnknown].reduce((s, x) => s + x.tgu.withTgu, 0), 'with a Textgegenüberstellung').toBe(withTgu)
  })

  /* The two rows of „Was wieder verschwindet" that name a field: it stands
   * on every open row and on no closed one. The count shows the list drops
   * it; that the Land drops it, and not the monitor's reading of the
   * archive, rests on the reader's source (the archive page carries no
   * such field). */
  it('„Was wieder verschwindet": the end of the Frist stands on every open row and on no closed one', () => {
    const cases: [LandCode, ('gesetz' | 'verordnung')[]][] = [['ktn', ['gesetz']], ['sbg', ['gesetz', 'verordnung']]]
    for (const [code, ks] of cases) {
      if (!r.lands[code].read) continue
      const c = r.lands[code] as DatenlageLandCount
      for (const kind of ks) {
        expect(c[kind].open.frist.deadline, `${code} ${kind} open`).toBe(c[kind].open.rows)
        expect(c[kind].closed.frist.deadline, `${code} ${kind} closed`).toBe(0)
      }
    }
  })
})
