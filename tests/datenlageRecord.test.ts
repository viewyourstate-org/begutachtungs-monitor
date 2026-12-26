/**
 * The count of the monitor's own lists (`scripts/lib/datenlageCount.ts`),
 * its record (`shared/data/datenlage.json`) and the states kept by hand
 * (`shared/utils/datenlage.ts`), held against each other.
 *
 * THE FIGURES BELOW PIN THE RECORD OF 14.12.2026. A record regenerated
 * (`pnpm corpus:datenlage`) moves them on purpose: each moved number is
 * read against the answers and written here, never bent to pass. A rule of
 * the last block that fails on a new record says a state kept by hand no
 * longer holds: the state is checked against the source, and changed or
 * kept with a reason, not the rule. A missing station proves no gap: a draft
 * may not have gone on.
 */
import { describe, expect, it } from 'vitest'
import type { DatenlageLandCount, DatenlageRecord, LandCode, LandStage } from '../shared/types'
import { countLands, datenlageCount, dedupeRows, formatDatenlageRecord, fristStateOf, groupCount, hasDraftTgu, sortedKeys, type DatenlageAnswer, type DatenlageRow } from '../scripts/lib/datenlageCount'
import record from '../shared/data/datenlage.json'
import { DATENLAGE_SOURCES } from '../shared/utils/datenlage'
import { datenlageCellMark } from '../shared/utils/datenlageCell'
import { LAND_CODES } from '../shared/utils/laender'

const r = record as DatenlageRecord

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
    const text = formatDatenlageRecord(r)
    expect(text.endsWith('}\n')).toBe(true)
    expect(text).toContain('\n  "answers"')
  })
})

/* ------------------------------------------------------------------ */
/* The committed record                                                */
/* ------------------------------------------------------------------ */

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

  /* Burgenland's Textgegenüberstellungen, read by hand (datenlage-pruefung.md,
   * 14.11.2026): 6 among 241 Gesetzesentwürfe of three periods, 71 + 130 +
   * 40. The record holds the same lists and must give the same. */
  it('Burgenland\'s Textgegenüberstellung: the Gesetzesentwürfe and those with one are the memo\'s', () => {
    if (!r.lands.bgld.read) return
    const g = land('bgld').gesetz
    expect(g.rows).toBe(71 + 130 + 40)
    expect([g.open, g.closed, g.fristUnknown].reduce((s, x) => s + x.tgu.withTgu, 0)).toBe(6)
  })

  /* The end of the Frist a Land drops: the field stands on every open row
   * and on not every closed one. The count shows the list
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
