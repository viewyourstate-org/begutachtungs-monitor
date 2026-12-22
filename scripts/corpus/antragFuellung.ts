#!/usr/bin/env vite-node
/**
 * „Trägerraketen": how much text an Initiativantrag gains after it is moved
 * — at the committee (the Ausschussbericht's text), in plenary (an
 * Abänderungsantrag in second reading) and in the Bundesgesetzblatt. The
 * measurement `docs/research/abaenderungsantraege-ohne-begutachtung.md`
 * (5.3, „Nachvollziehen") ran from scripts outside the repository, made
 * repeatable.
 *
 *     pnpm corpus:antrag-fuellung                     # the running period
 *     pnpm corpus:antrag-fuellung -- --gp XXVII
 *     pnpm corpus:antrag-fuellung -- --only 372       # one Antrag
 *     pnpm corpus:antrag-fuellung -- --seed /path/to/.data/documents
 *     pnpm corpus:antrag-fuellung -- --gp XXVII --write  # the list's file
 *     pnpm corpus:antrag-fuellung -- --ausschuss --write # the committee's motions
 *
 * `--ausschuss` (22.12.2026) measures the committee's own motions instead
 * (`BUA`, „Ausschussantrag", list 101 `ITYP I`): their text as moved is the
 * committee's („Ausschussantrag", the station `rv` of their record), so
 * the steps are the Nationalrat's and the Bundesgesetzblatt's, never a
 * committee's. Their law is the Kundmachung that names them as the
 * Ausschussbericht (`pickBgblIForCommitteeMotion`). With `--write` they go
 * into the period's `ausschussantraege`, dated by `ausschussMeasured`; the
 * Initiativanträge' entries and day stay as they are.
 *
 * `--write` puts the period's decided and promulgated Anträge into
 * `shared/data/antrag-nach-einbringung.json`, the file the list's rows read
 * („Gesetzestext seit der Einbringung", `shared/utils/antragAfterMoving.ts`): the fact
 * per Antrag as `afterMovingOf` decides it from this script's comparisons,
 * the one rule for the file and the summary below. An Antrag whose
 * comparison failed for want of a source is left out, and the run says so;
 * run it again. The file is committed, after its diff has been read.
 *
 * THROUGH THE ENDPOINT'S OWN FUNCTION. Every number comes out of
 * `getRootLawDiff` (`server/utils/diff/lawDiffService.ts`), the function
 * `/api/verfahren/<gp>/antrag/<inr>/diff` returns, with the Antrag as its
 * root (`ityp: 'A'`): stations by `findLawStations`, the pair by
 * `compareStationPair`, counts by `summarizeDiff`, and every reason a pair is
 * not compared in the service's own words. Not a copy: the module itself is
 * imported. What makes that possible are two of Nitro's auto-imports, stood
 * in below before the import:
 *  - `defineCachedFunction`: the function itself, memoised for the run; the
 *    published documents (`law-html`, `bgbl-dokument`) kept on disk for good
 *    as the server keeps them for a month, an item's record (`gegenstand`)
 *    for the day — a running period's Anträge move. A document the dev
 *    server already holds (`--seed`, default `.data/documents`, Nitro's own
 *    file per key) is read from there and not asked again.
 *  - `createError`: an `Error` carrying the status, as h3's does.
 * The comparison's own cache (`law-diff`) is memoised for the run only, so
 * every run computes with the code as it stands.
 *
 * Units as moved: the Antrag's own text („Gesetzestext (Arbeitsdokument
 * ParlDion)", `findLawStations(…, 'A')`) through the service's reader
 * (`fetchDocument`) and parser (`parseLawUnits`) — the units the comparison
 * counts on its left side before any pairing.
 *
 * Where the insertions came from: committee = Antragsfassung → Ausschussfassung;
 * plenary = Ausschussfassung → Plenarfassung, or Antragsfassung →
 * Plenarfassung where the committee published no changed text. Both
 * through the same function.
 *
 * STATES as `/api/antraege` gives them (`classifyAntrag` over list 101's row,
 * the record's `readAntragDetail` and the Teil-I key `pickBgblIForItem`),
 * with every record read, as `corpus:antraege` does. The movers' Klubs are
 * list 101's (`clubsOfBetreff`), named per row and never summed.
 *
 * TRAFFIC. Everything upstream goes through `fetch`, which this script
 * wraps: one request per second, all hosts together, under the script's own
 * User-Agent (`scriptUserAgent`, `scripts/lib/http.ts`). The lists it reads
 * itself (list 101, the BGBl Jahrgänge) go through `scripts/lib/http.ts`.
 * A cold run over GP XXVIII is several hundred requests, so several minutes.
 *
 * WHAT IT CANNOT TELL. A count of inserted units says nothing about whether
 * an insertion is a new rule or a technical one (memo, 5.8). The reading
 * samples under `proben/` are for a person to judge exactly that.
 *
 * Output under `.cache/antrag-fuellung/<GP>/` (not committed): `rows.json`,
 * `rows.tsv`, `summary.txt` (also on stdout) and `proben/<n>-A.txt`.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { AntragState, LawDiffResponse, LawDiffUnit, LawStationId, ProcedureRoot } from '../../shared/types'
import { gpHasEnded, gpOfDay } from '../../shared/utils/gp'
import { gapDe } from '../../shared/utils/gaps'
import { todayIso } from '../../shared/utils/format'
import { carriesDraft } from '../../shared/utils/motionPath'
import { ANTRAG_PATHS } from '../../shared/utils/antragPathTable'
import { classifyAntrag, readAntragDetail } from '../../server/utils/parliament/antraege'
import { foreignDoktype, mapAntragRow, mapItemRow, type AntragListRow } from '../../server/utils/parliament/list101'
import { pickBgblIForCommitteeMotion, pickBgblIForItem } from '../../server/utils/ris/bgblVorlage'
import { yearsOfPeriod } from '../../server/utils/ris/skippedLaws'
import { parseLawUnits } from '../../server/utils/lawtext/lawUnits'
import { PARLIAMENT, getJson, scriptUserAgent } from '../lib/http'
import { cachedJson } from '../lib/diskCache'
import { fetchBgblRecords } from '../lib/corpus'
import { argFlag, argPair } from '../lib/args'
import { AFTER_MOVING_PERIODS, afterMovingOf, type AfterMoving, type AfterMovingOutcome, type AfterMovingPeriod } from '../../shared/utils/antragAfterMoving'

const SCRIPT = 'corpus/antragFuellung'
const CACHE = join('.cache', 'antrag-fuellung')
const today = todayIso()
const gp = (argPair('gp') ?? gpOfDay(today) ?? '').toUpperCase()
if (!/^[IVXLC]+$/.test(gp)) {
  console.error('Usage: pnpm corpus:antrag-fuellung -- [--gp XXVIII] [--only <n>] [--seed <.data/documents>]')
  process.exit(1)
}
const only = Number(argPair('only')) || 0
const seed = argPair('seed') ?? join('.data', 'documents')
const write = argFlag('write')
/** Which motions: the Initiativanträge, or with `--ausschuss` the committee's own. */
const committee = argFlag('ausschuss')
const ITYP = committee ? 'I' as const : 'A' as const
/** The station of the text as moved on the motion's own record. */
const FROM: LawStationId = committee ? 'rv' : 'antrag'
const out = join(CACHE, committee ? `${gp}-ausschuss` : gp)
await mkdir(join(out, 'proben'), { recursive: true })
const started = Date.now()

// ---------------------------------------------------------------------------
// Traffic: one request per second, under the script's name
// ---------------------------------------------------------------------------

const PACE_MS = 1_000
const realFetch = globalThis.fetch
let nextSlot = 0
let requests = 0
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const now = Date.now()
  const at = Math.max(now, nextSlot)
  nextSlot = at + PACE_MS
  if (at > now) await new Promise((r) => setTimeout(r, at - now))
  requests++
  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined))
  headers.set('User-Agent', scriptUserAgent(SCRIPT))
  return realFetch(input, { ...init, headers })
}) as typeof fetch

// ---------------------------------------------------------------------------
// Nitro's two auto-imports on this path, stood in (see the header)
// ---------------------------------------------------------------------------

/** Which cached functions are kept on disk, and for how long. */
const PERSIST: Readonly<Record<string, 'document' | 'day'>> = { 'law-html': 'document', 'bgbl-dokument': 'document', gegenstand: 'day' }
const safeName = (key: string) => key.replace(/[/\\]/g, '_')
async function readJson<T>(file: string): Promise<T | undefined> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T
  } catch {
    return undefined
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const g = globalThis as any
g.createError = (o: { statusCode?: number; statusMessage?: string; cause?: unknown }) =>
  Object.assign(new Error(o.statusMessage ?? `HTTP ${o.statusCode}`, { cause: o.cause }), o)
g.defineCachedFunction = (fn: (...a: any[]) => Promise<unknown>, opts: { name?: string; getKey?: (...a: any[]) => string } = {}) => {
  const name = opts.name ?? 'anon'
  const keyOf = opts.getKey ?? ((...a: any[]) => a.map(String).join('-'))
  const mode = PERSIST[name]
  const memo = new Map<string, Promise<unknown>>()
  const load = async (key: string, args: any[]): Promise<unknown> => {
    if (!mode) return fn(...args)
    const dir = mode === 'document' ? join(CACHE, 'fn', name) : join(CACHE, 'fn', name, today)
    const file = join(dir, `${safeName(key)}.json`)
    const mine = await readJson<{ value: unknown }>(file)
    if (mine) return mine.value
    if (mode === 'document') {
      const dev = await readJson<{ value: unknown }>(join(seed, 'nitro', 'functions', name, `${key}.json`))
      if (dev && dev.value !== null && dev.value !== undefined) return dev.value
    }
    const value = await fn(...args)
    // A Kundmachung RIS does not offer yet is an answer of today, not kept.
    if (value !== null && value !== undefined) {
      await mkdir(dir, { recursive: true })
      await writeFile(file, JSON.stringify({ value }))
    }
    return value
  }
  return (...args: any[]) => {
    const key = String(keyOf(...args))
    let hit = memo.get(key)
    if (!hit) {
      hit = load(key, args)
      memo.set(key, hit)
      hit.catch(() => memo.delete(key))
    }
    return hit
  }
}
// Some modules on the path read the cache layers' names and TTLs as
// auto-imports too (`drafts.ts`: `DERIVED_CACHE`), as `productionSources.ts`
// stands one of them in.
for (const mod of [await import('../../server/utils/cache/base'), await import('../../server/utils/cache/ttl')]) {
  for (const [k, v] of Object.entries(mod)) g[k] ??= v
}
/* eslint-enable @typescript-eslint/no-explicit-any */

const { getRootLawDiff } = await import('../../server/utils/diff/lawDiffService')
const { getGegenstand } = await import('../../server/utils/parliament/drafts')
const { findLawStations } = await import('../../server/utils/diff/stationDocuments')
const { fetchDocument } = await import('../../server/utils/upstream/fetchDocument')

// ---------------------------------------------------------------------------
// The period's Anträge and their states
// ---------------------------------------------------------------------------

const http = { script: SCRIPT, attempts: 3, backoffMs: (n: number) => 1_500 * n, timeoutMs: 60_000 }
await mkdir(join(CACHE, 'lists'), { recursive: true })
const listBody = committee ? { GP_CODE: [gp], ITYP: ['I'], DOKTYP: ['BUA'] } : { GP_CODE: [gp], ITYP: ['A'], ART: ['A'] }
const rawRows = (await cachedJson<{ rows?: unknown[][] }>(join(CACHE, 'lists', `${gp}-list101${committee ? '-bua' : ''}-${today}.json`), () =>
  getJson(`${PARLIAMENT}/Filter/api/filter/data/101?js=eval&showAll=true`, { ...http, method: 'POST', body: listBody }))).rows ?? []
if (rawRows.some((r) => !Array.isArray(r) || r[0] !== gp || (committee ? foreignDoktype([r], ['BUA']) !== null : r[5] !== 'A'))) {
  throw new Error(`Liste 101: GP- oder ${committee ? 'DOKTYP' : 'ART'}-Filter hat nicht gegriffen`)
}
// A committee's motion in the shape of an Antrag's row: no Klubs, its vote and status as list 101 gives them.
const listRows: AntragListRow[] = (committee ? rawRows.map((r) => ({ ...mapItemRow(r), moverClubs: null })) : rawRows.map(mapAntragRow)).sort((a, b) => a.inr - b.inr)

const years = yearsOfPeriod(gp, today) ?? []
const records: Awaited<ReturnType<typeof fetchBgblRecords>> = []
for (const y of years) {
  // A closed year's Jahrgang does not change; the running one is read per day.
  const file = join(CACHE, 'lists', y < Number(today.slice(0, 4)) ? `bgbl-${y}.json` : `bgbl-${y}-${today}.json`)
  records.push(...(await cachedJson(file, () => fetchBgblRecords(SCRIPT, `${y}-01-01`, `${y}-12-31`))))
}
const running = !gpHasEnded(gp, gpOfDay(today)) && gp === gpOfDay(today)
// Of the motions measured: an Antrag's number and a committee's motion's d.B. number are different items.
const carried = new Set(Object.values(ANTRAG_PATHS[gp] ?? {}).filter((p) => carriesDraft(p) && (p.route === 'ausschussantrag') === committee).map((p) => p.motion.inr))

// ---------------------------------------------------------------------------
// One Antrag through getRootLawDiff
// ---------------------------------------------------------------------------

type Stats = LawDiffResponse['stats']
type Outcome =
  | {
    kind: 'compared'
    stats: Stats
    lawsOnlyInTo: number
    lawsOnlyInToUnits: number
    lawsOnlyInFrom: number
    lawsOnlyInFromUnits: number
    addedLaws: number
    unitIds: string[]
    /** Units on the left that took part (total − inserted) plus the laws only the left carries. */
    fromUnits: number
    /** Units on the right (total − removed). */
    toUnits: number
    inserted: LawDiffUnit[]
  }
  /** The station does not exist: no changed text published, not promulgated, … */
  | { kind: 'absent'; reason: string }
  /** The station exists, its text is no comparable document (PDF only). */
  | { kind: 'pdf'; reason: string }
  /** Both texts read, the comparison refused them (no §, no pair). */
  | { kind: 'unreadable'; reason: string }
  /** The call threw: a source did not answer. */
  | { kind: 'error'; reason: string }

async function compare(root: ProcedureRoot, from: LawStationId, to: LawStationId): Promise<Outcome> {
  let r: LawDiffResponse
  try {
    r = await getRootLawDiff(root, from, to)
  } catch (err) {
    return { kind: 'error', reason: String((err as Error)?.message ?? err).slice(0, 200) }
  }
  if (r.available) {
    const s = r.stats
    return {
      kind: 'compared',
      stats: s,
      lawsOnlyInTo: r.lawsOnlyInTo.length,
      lawsOnlyInToUnits: r.lawsOnlyInTo.reduce((n, e) => n + e.units, 0),
      lawsOnlyInFrom: r.lawsOnlyInFrom.length,
      lawsOnlyInFromUnits: r.lawsOnlyInFrom.reduce((n, e) => n + e.units, 0),
      addedLaws: r.addedLaws.length,
      unitIds: r.units.map((u) => u.id),
      fromUnits: s.total - s.inserted + r.lawsOnlyInFrom.reduce((n, e) => n + e.units, 0),
      toUnits: s.total - s.removed,
      inserted: r.units.filter((u) => u.change === 'inserted'),
    }
  }
  const reason = r.unavailableReason ?? '?'
  const station = (id: LawStationId) => r.stations.find((s) => s.id === id)
  if (!station(to)) return { kind: 'absent', reason }
  // The Antrag's own text missing beside a later one: a comparison the
  // service could not make, in its own sentence — never „no later text".
  if (!station(from)) return { kind: 'unreadable', reason }
  if (!station(to)!.comparable || !station(from)!.comparable) return { kind: 'pdf', reason }
  return { kind: 'unreadable', reason }
}

/** The script's outcome in the shape `afterMovingOf` reads. */
function toShared(o: Outcome): AfterMovingOutcome {
  if (o.kind !== 'compared') return o
  return { kind: 'compared', stats: o.stats, lawsOnlyInFrom: { laws: o.lawsOnlyInFrom, units: o.lawsOnlyInFromUnits }, lawsOnlyInTo: o.lawsOnlyInTo, unitIds: o.unitIds }
}

const LATER = ['ausschuss', 'plenum', 'bgbl'] as const
type Later = (typeof LATER)[number]
type Origin = 'Ausschuss' | 'Plenum' | 'beide' | 'keine' | 'nur BGBl'

interface Row {
  inr: number
  citation: string
  title: string
  clubs: string[] | null
  url: string
  state: AntragState | 'unread'
  carriesDraft: boolean
  /** The Antrag's own text: units, or why none. */
  moved: number | null
  movedNote: string | null
  at: Record<Later, Outcome>
  /** Ausschussfassung → Plenarfassung, where both exist. */
  committeeToPlenary: Outcome | null
  /** The latest station compared, or the evidence that no later text exists. */
  final: { basis: Later | 'kein geänderter Text'; inserted: number; removed: number; total: number } | null
  finalNote: string | null
  origin: Origin | null
  committeeInserted: number
  plenaryInserted: number
  /** What the list's row says (`afterMovingOf`); null where a source failed. */
  fact: AfterMoving | null
}

async function measure(list: AntragListRow): Promise<Row> {
  const root: ProcedureRoot = { gp, ityp: ITYP, inr: list.inr }
  const row: Row = {
    inr: list.inr,
    citation: list.citation,
    title: list.title,
    clubs: list.moverClubs,
    url: list.parliamentUrl ?? `${PARLIAMENT}/gegenstand/${gp}/${ITYP}/${list.inr}`,
    state: 'unread',
    carriesDraft: carried.has(list.inr),
    moved: null,
    movedNote: null,
    at: {} as Record<Later, Outcome>,
    committeeToPlenary: null,
    final: null,
    finalNote: null,
    origin: null,
    committeeInserted: 0,
    plenaryInserted: 0,
    fact: null,
  }
  let content: Parameters<typeof readAntragDetail>[0] & Parameters<typeof findLawStations>[0]
  try {
    content = (await getGegenstand(gp, ITYP, list.inr)).content ?? {}
  } catch (err) {
    row.movedNote = `Datensatz nicht gelesen: ${String((err as Error)?.message ?? err).slice(0, 120)}`
    return row
  }
  const bgbl = committee ? pickBgblIForCommitteeMotion(records, gp, list.inr) : pickBgblIForItem(records, gp, { ityp: 'A', inr: list.inr })
  row.state = classifyAntrag(list, { running, promulgated: bgbl !== null, reading: readAntragDetail(content) })

  // The text as moved, as the service reads it.
  const own = findLawStations(content, ITYP).get(FROM)
  if (!own) row.movedNote = committee ? 'kein Gesetzestext des Ausschussantrags' : 'kein Gesetzestext (Arbeitsdokument ParlDion)'
  else if (!own.html) row.movedNote = 'Gesetzestext nur als PDF'
  else {
    try {
      row.moved = parseLawUnits(await fetchDocument(own.html)).length
      if (!row.moved) row.movedNote = 'in keine Einheit gegliedert'
    } catch (err) {
      row.movedNote = `Text nicht gelesen: ${String((err as Error)?.message ?? err).slice(0, 120)}`
    }
  }

  // A committee's motion is the committee's text: no step of a committee
  // after it, so that station is absent by construction, never compared.
  for (const to of LATER) row.at[to] = committee && to === 'ausschuss' ? { kind: 'absent', reason: 'Der Ausschussantrag ist der Text des Ausschusses.' } : await compare(root, FROM, to)
  const { ausschuss, plenum, bgbl: law } = row.at
  if (ausschuss.kind === 'compared' && plenum.kind !== 'absent') row.committeeToPlenary = await compare(root, 'ausschuss', 'plenum')

  // The one rule for the file and the summary (`afterMovingOf`).
  row.fact = afterMovingOf(
    { ausschuss: toShared(ausschuss), plenum: toShared(plenum), bgbl: toShared(law) },
    row.committeeToPlenary && toShared(row.committeeToPlenary),
  )
  // RIS names a Kundmachung while the item's record links no text of it
  // (22.12.2026: 368 and 441 d.B. XXVII, 676 d.B. XXVI): „no later text"
  // would be false of a promulgated motion, so it is written as a gap and
  // counted under „Nicht im Monitor", never dropped in silence.
  if (row.fact?.kind === 'noLaterText' && row.state === 'promulgated') {
    row.fact = { kind: 'gap', reason: gapDe('outOfScope', 'der Text der Kundmachung: Das Parlament verknüpft ihn bei diesem Antrag nicht.') }
  }
  const f = row.fact
  if (f?.kind === 'compared') {
    row.committeeInserted = f.insertedBy.ausschuss
    row.plenaryInserted = f.insertedBy.plenum
    row.final = { basis: f.to, inserted: f.inserted, removed: f.removed, total: (row.at[f.to] as Extract<Outcome, { kind: 'compared' }>).stats.total }
    const c = f.insertedBy.ausschuss > 0
    const p = f.insertedBy.plenum > 0
    row.origin = c && p ? 'beide' : c ? 'Ausschuss' : p ? 'Plenum' : f.inserted > 0 ? 'nur BGBl' : 'keine'
  } else if (f?.kind === 'noLaterText' && row.moved) {
    row.final = { basis: 'kein geänderter Text', inserted: 0, removed: 0, total: row.moved }
    row.origin = 'keine'
  } else {
    row.finalNote = f?.kind === 'gap' ? f.reason : f === null ? 'Quelle nicht erreicht' : row.movedNote ?? 'kein Text wie eingebracht'
  }
  return row
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

const todo = only ? listRows.filter((r) => r.inr === only) : listRows
console.error(`GP ${gp}: ${listRows.length} Anträge in Liste 101 (${running ? 'laufende Periode' : 'Periode beendet'}); ${todo.length} zu messen, eine Anfrage je Sekunde …`)
const rows: Row[] = []
for (const list of todo) {
  rows.push(await measure(list))
  if (rows.length % 20 === 0) console.error(`  ${rows.length}/${todo.length} · ${requests} Anfragen · ${((Date.now() - started) / 1000).toFixed(0)} s`)
}

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------

await writeFile(join(out, 'rows.json'), JSON.stringify(rows.map((r) => ({
  ...r,
  at: Object.fromEntries(LATER.map((id) => [id, slim(r.at[id])])),
  committeeToPlenary: r.committeeToPlenary && slim(r.committeeToPlenary),
})), null, 1))

function slim(o: Outcome): unknown {
  return o.kind === 'compared' ? { ...o, unitIds: undefined, inserted: o.inserted.map((u) => `${u.article ?? '—'} · ${u.id}`) } : o
}

const tsvCols = ['inr', 'citation', 'state', 'clubs', 'carriesDraft', 'moved', 'movedNote',
  ...LATER.flatMap((id) => [`${id}.kind`, `${id}.total`, `${id}.unchanged`, `${id}.changed`, `${id}.editorial`, `${id}.inserted`, `${id}.removed`, `${id}.lawsOnlyInTo`, `${id}.lawsOnlyInToUnits`, `${id}.addedLaws`, `${id}.reason`]),
  'ausschuss>plenum.inserted', 'final.basis', 'final.inserted', 'origin', 'finalNote', 'title']
const cell = (v: unknown) => String(v ?? '').replace(/[\t\n]/g, ' ')
const tsv = [tsvCols.join('\t'), ...rows.map((r) => [
  r.inr, r.citation, r.state, r.clubs?.join(', '), r.carriesDraft, r.moved, r.movedNote,
  ...LATER.flatMap((id) => {
    const o = r.at[id]
    if (!o) return Array(11).fill('')
    return o.kind === 'compared'
      ? [o.kind, o.stats.total, o.stats.unchanged, o.stats.changed, o.stats.editorial, o.stats.inserted, o.stats.removed, o.lawsOnlyInTo, o.lawsOnlyInToUnits, o.addedLaws, '']
      : [o.kind, '', '', '', '', '', '', '', '', '', o.reason]
  }),
  r.committeeToPlenary?.kind === 'compared' ? r.committeeToPlenary.stats.inserted : r.committeeToPlenary?.kind ?? '',
  r.final?.basis, r.final?.inserted, r.origin, r.finalNote, r.title,
].map(cell).join('\t'))].join('\n')
await writeFile(join(out, 'rows.tsv'), tsv + '\n')

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------

const lines: string[] = []
const say = (s = '') => lines.push(s)
const pad = (s: unknown, n: number) => String(s).padStart(n)
const size = (o: Outcome | undefined) => (!o ? '' : o.kind === 'compared' ? `${o.toUnits} (+${o.stats.inserted}${o.stats.removed ? ` −${o.stats.removed}` : ''}${o.lawsOnlyInTo ? `, ${o.lawsOnlyInTo} Ges. nur rechts/${o.lawsOnlyInToUnits} E.` : ''})` : o.kind === 'absent' ? '–' : o.kind)
const who = (r: Row) => r.clubs?.join(', ') ?? '(keine Klubs im Betreff)'

say(`GP ${gp} · ${committee ? 'Ausschussanträge' : 'Initiativanträge'} und was ihr Text nach der Einbringung gewinnt · ${today}`)
say(`Durch getRootLawDiff (server/utils/diff/lawDiffService.ts), die Funktion des Endpunkts /api/verfahren/<gp>/${committee ? 'ausschussantrag' : 'antrag'}/<n>/diff.`)
say(`${rows.length} Anträge gemessen · ${requests} Anfragen · ${((Date.now() - started) / 1000).toFixed(0)} s`)

const states = new Map<string, number>()
for (const r of rows) states.set(r.state, (states.get(r.state) ?? 0) + 1)
say(`\n── Zustände (classifyAntrag): ${[...states].sort((a, b) => b[1] - a[1]).map(([s, n]) => `${s} ${n}`).join(' · ')}`)
const carriedRows = rows.filter((r) => r.carriesDraft)
if (carriedRows.length) say(`   davon trägt laut Tabelle einen begutachteten Entwurf (Zeile des Entwurfs in /api/antraege): ${carriedRows.map((r) => r.citation).join(', ')}`)

const noText = rows.filter((r) => r.moved === null || r.moved === 0)
say(`\n── Text wie eingebracht nicht lesbar: ${noText.length}`)
const byNote = new Map<string, string[]>()
for (const r of noText) byNote.set(r.movedNote ?? '?', [...(byNote.get(r.movedNote ?? '?') ?? []), `${r.citation} (${r.state})`])
for (const [note, list] of byNote) say(`   ${pad(list.length, 3)}  ${note}: ${list.join(', ')}`)

say(`\n── Je spätere Station (Antragsfassung → Station), alle Anträge`)
for (const id of LATER) {
  const kinds = new Map<string, number>()
  for (const r of rows) if (r.at[id]) kinds.set(r.at[id].kind, (kinds.get(r.at[id].kind) ?? 0) + 1)
  say(`   ${id.padEnd(10)} ${[...kinds].map(([k, n]) => `${k} ${n}`).join(' · ')}`)
  const reasons = new Map<string, string[]>()
  for (const r of rows) {
    const o = r.at[id]
    if (!o || o.kind === 'compared') continue
    const k = `${o.kind}: ${o.reason}`
    reasons.set(k, [...(reasons.get(k) ?? []), r.citation])
  }
  for (const [k, list] of [...reasons].sort((a, b) => b[1].length - a[1].length)) say(`      ${pad(list.length, 3)}  ${k.slice(0, 170)}${list.length <= 12 ? `  [${list.join(', ')}]` : ''}`)
}

// The figures below are of the rows `/api/antraege` shows: an Antrag that
// carries a consulted draft is its draft's row there, and is listed apart.
// „Verglichen" means a later text was compared; an Antrag passed without a
// changed text and not promulgated yet has none, and is listed apart too.
const ins = (r: Row) => r.final!.inserted
const decidedAll = rows.filter((r) => r.state === 'decided' || r.state === 'promulgated')
const carriedDone = decidedAll.filter((r) => r.carriesDraft)
const done = decidedAll.filter((r) => !r.carriesDraft)
const noTextYet = done.filter((r) => r.final?.basis === 'kein geänderter Text')
const cmp = done.filter((r) => r.final && r.final.basis !== 'kein geänderter Text')
const notCmp = done.filter((r) => !r.final)
say(`\n── Beschlossen oder kundgemacht: ${decidedAll.length}, davon ${carriedDone.length} mit dem Text eines begutachteten Entwurfs (keine eigene Zeile der Liste, unten nicht gezählt)`)
say(`   gezählt: ${done.length} (beschlossen ${done.filter((r) => r.state === 'decided').length}, kundgemacht ${done.filter((r) => r.state === 'promulgated').length})`)
say(`   verglichen: ${cmp.length} (gegen BGBl ${cmp.filter((r) => r.final!.basis === 'bgbl').length}, Plenarfassung ${cmp.filter((r) => r.final!.basis === 'plenum').length}, Ausschussfassung ${cmp.filter((r) => r.final!.basis === 'ausschuss').length})`)
say(`   ohne Vergleich, weil kein geänderter Text veröffentlicht und noch nicht kundgemacht (also wie eingebracht beschlossen): ${noTextYet.length}${noTextYet.length ? `  ${noTextYet.map((r) => `${r.citation} (${r.moved} Einh.)`).join(', ')}` : ''}`)
say(`   nicht verglichen, Text nicht lesbar: ${notCmp.length}${notCmp.length ? `  ${notCmp.map((r) => `${r.citation} (${r.finalNote})`).join('; ')}` : ''}`)
if (carriedDone.length) say(`   die ${carriedDone.length} mit Entwurfstext: ${carriedDone.map((r) => `${r.citation} ${r.moved ?? '?'} Einh., eingefügt ${r.final ? ins(r) : '?'}`).join(' · ')}`)
const withNote = cmp.filter((r) => r.finalNote)
if (withNote.length) say(`   verglichen, aber eine spätere Station nicht lesbar: ${withNote.map((r) => `${r.citation} (${r.finalNote})`).join('; ')}`)
say(`   nichts eingefügt:            ${pad(cmp.filter((r) => ins(r) === 0).length, 3)}`)
for (const k of [1, 3, 5]) say(`   eingefügt ≥ ${k}:                ${pad(cmp.filter((r) => ins(r) >= k).length, 3)}`)
say(`   eingefügt ≥ Einheiten wie eingebracht (mind. verdoppelt): ${cmp.filter((r) => r.moved && ins(r) >= r.moved).length}`)
const filled5 = cmp.filter((r) => ins(r) >= 5)
say(`   davon mit ≥ 5 eingefügt: ${filled5.filter((r) => r.moved && ins(r) >= r.moved).length} von ${filled5.length} mind. verdoppelt`)
const origins = new Map<string, number>()
for (const r of cmp.filter((x) => ins(x) > 0)) origins.set(r.origin!, (origins.get(r.origin!) ?? 0) + 1)
say(`   woher (eingefügt ≥ 1): ${[...origins].map(([o, n]) => `${o} ${n}`).join(' · ')}`)

say(`\n── Kreuztabelle (beschlossen/kundgemacht, verglichen): Einheiten wie eingebracht × eingefügt`)
const short = cmp.filter((r) => (r.moved ?? 0) <= 3)
const long = cmp.filter((r) => (r.moved ?? 0) > 3)
say(`                     eingefügt ≥ 5   weniger   (davon 0)   zusammen`)
for (const [label, set] of [['≤ 3 Einheiten', short], ['> 3 Einheiten', long]] as const) {
  say(`   ${label.padEnd(16)} ${pad(set.filter((r) => ins(r) >= 5).length, 10)} ${pad(set.filter((r) => ins(r) < 5).length, 9)} ${pad(`(${set.filter((r) => ins(r) === 0).length})`, 11)} ${pad(set.length, 10)}`)
}

say(`\n── Gefüllt (eingefügt ≥ 5), nach eingefügt`)
say(`   Antrag   eingebr. → Ausschuss → Plenum → BGBl   | eingef. woher      | Einbringer · Titel`)
for (const r of [...filled5].sort((a, b) => ins(b) - ins(a))) {
  say(`   ${r.citation.padEnd(8)} ${pad(r.moved ?? '?', 4)} → ${size(r.at.ausschuss)} → ${size(r.at.plenum)} → ${size(r.at.bgbl)} | ${pad(ins(r), 4)} ${String(r.origin).padEnd(9)} | ${who(r)} · ${r.title.slice(0, 80)}`)
}

const open = rows.filter((r) => r.state === 'open' || r.state === 'pending' || r.state === 'pending-unverified')
say(`\n── Offen oder in Behandlung: ${open.length}`)
for (const r of open) {
  const a = r.at.ausschuss
  const committee = !a ? '' : a.kind === 'compared' ? `Ausschussfassung ${a.toUnits} (+${a.stats.inserted}${a.stats.removed ? ` −${a.stats.removed}` : ''})` : a.kind === 'absent' ? 'keine Ausschussfassung' : `Ausschuss: ${a.kind}`
  say(`   ${r.citation.padEnd(8)} ${r.state.padEnd(8)} ${pad(r.moved ?? '?', 4)} Einh. · ${committee} · ${who(r)} · ${r.title.slice(0, 70)}${r.movedNote ? ` · ${r.movedNote}` : ''}`)
}

say(`\n── Übrige Zustände (abgelehnt, zurückgezogen, miterledigt, …): ${rows.length - decidedAll.length - open.length}`)
say(`\nDateien: ${join(out, 'rows.tsv')} · ${join(out, 'rows.json')} · ${join(out, 'proben')}/`)

// ---------------------------------------------------------------------------
// Reading samples, for a person to judge rule or technique (memo 5.8)
// ---------------------------------------------------------------------------

const pick = (set: Row[], n: number, taken: Set<number>) => set.filter((r) => !taken.has(r.inr)).slice(0, n).map((r) => (taken.add(r.inr), { r }))
const taken = new Set<number>()
const byIns = [...cmp].sort((a, b) => ins(b) - ins(a))
const classes: [string, Row[], number][] = [
  ['stark gefüllt', byIns.filter((r) => ins(r) >= 5 && (r.moved ?? 0) <= 3), 3],
  ['lang und gefüllt', byIns.filter((r) => ins(r) >= 5 && (r.moved ?? 0) > 3), 2],
  ['leicht geändert', byIns.filter((r) => ins(r) >= 1 && ins(r) < 5), 3],
  ['kurz und unverändert', cmp.filter((r) => ins(r) === 0 && (r.moved ?? 0) <= 3), 2],
  ['unverändert', cmp.filter((r) => ins(r) === 0 && (r.moved ?? 0) > 3), 2],
]
const samples: { klass: string; r: Row }[] = []
for (const [klass, set, n] of classes) for (const { r } of pick(set, n, taken)) samples.push({ klass, r })
// `--proben-alle`: every compared Antrag with a new unit, and the five
// with the fewest (0–2) after them, for reading by hand (maintainer, 18.12.2026).
if (argFlag('proben-alle')) {
  for (const r of byIns.filter((x) => ins(x) >= 1 && !taken.has(x.inr))) {
    taken.add(r.inr)
    samples.push({ klass: `eingefügt ${ins(r)}`, r })
  }
}
for (const { klass, r } of samples) {
  const o = r.final!.basis === 'kein geänderter Text' ? null : (r.at[r.final!.basis as Later] as Extract<Outcome, { kind: 'compared' }>)
  const body = [
    `${r.citation} XXVIII. GP · ${klass}`.replace('XXVIII', gp),
    r.title,
    `Einbringer (Klubs laut Liste 101): ${who(r)}`,
    `Zustand: ${r.state}`,
    `Parlament: ${r.url}`,
    `Einheiten wie eingebracht ${r.moved} → Ausschuss ${size(r.at.ausschuss)} → Plenum ${size(r.at.plenum)} → BGBl ${size(r.at.bgbl)}`,
    `Verglichen mit: ${r.final!.basis} · eingefügt ${r.final!.inserted} (Ausschuss ${r.committeeInserted}, Plenum ${r.plenaryInserted})`,
    '',
    ...(o?.inserted.length
      ? o.inserted.map((u, i) => `[${i + 1}] ${u.article ?? '—'} · ${u.id}${u.quotedHeading ? ` · „${u.quotedHeading}"` : ''}\n    ${(u.toText ?? '').replace(/\s+/g, ' ').slice(0, 200)}`)
      : ['Keine eingefügte Einheit.']),
  ]
  await writeFile(join(out, 'proben', `${r.inr}-${committee ? 'BUA' : 'A'}.txt`), body.join('\n') + '\n')
}
say(`Leseproben (${samples.length}): ${samples.map(({ klass, r }) => `${r.citation} ${klass}`).join(' · ')}`)

const summary = lines.join('\n')
console.log(summary)
await writeFile(join(out, 'summary.txt'), summary + '\n')

// ---------------------------------------------------------------------------
// The list's file (`--write`)
// ---------------------------------------------------------------------------

if (write) {
  if (only) {
    console.error('--write schreibt nur über die ganze Periode, nicht mit --only.')
    process.exit(1)
  }
  const file = join('shared', 'data', 'antrag-nach-einbringung.json')
  const all = JSON.parse(await readFile(file, 'utf8')) as Record<string, AfterMovingPeriod>
  const decided = rows.filter((r) => r.state === 'decided' || r.state === 'promulgated')
  // A record that could not be read leaves its state unknown (`unread`):
  // whether it was decided is not known, so it is named among the failed
  // rather than left out in silence.
  const failed = [...decided.filter((r) => r.fact === null), ...rows.filter((r) => r.state === 'unread')]
  const antraege: Record<string, AfterMoving> = {}
  for (const r of decided) if (r.fact) antraege[String(r.inr)] = r.fact
  if (committee) {
    // The committee's motions beside the period's Initiativanträge, which keep their entries and their day.
    const period = all[gp]
    if (!period) {
      console.error(`GP ${gp} hält noch keine Initiativanträge: zuerst ohne --ausschuss schreiben.`)
      process.exit(1)
    }
    all[gp] = { ...period, ausschussMeasured: today, ausschussantraege: antraege }
  } else {
    // A run of the Initiativanträge keeps the committee's motions and their day.
    all[gp] = { ...all[gp], measured: today, antraege }
  }
  const ordered = Object.fromEntries(Object.keys(all).sort((a, b) => a.localeCompare(b)).map((k) => [k, all[k]]))
  await writeFile(file, JSON.stringify(ordered, null, 1) + '\n')
  if (!AFTER_MOVING_PERIODS.includes(gp)) console.error(`GP ${gp} fehlt in AFTER_MOVING_PERIODS (shared/utils/antragAfterMoving.ts): dort eintragen, sonst nennt die Methode sie nicht.`)
  console.error(`${file}: GP ${gp}, ${Object.keys(antraege).length} ${committee ? 'Ausschussanträge' : 'Anträge'} geschrieben${failed.length ? `; nicht geschrieben, weil eine Quelle nicht antwortete: ${failed.map((r) => r.citation).join(', ')} — noch einmal laufen lassen` : ''}`)
}
