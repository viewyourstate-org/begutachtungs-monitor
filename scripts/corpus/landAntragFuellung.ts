#!/usr/bin/env vite-node
/**
 * „Trägerraketen" in den Ländern (decision 4A, 19.12.2026): how much text a
 * Landtag motion that carries a draft law gains between the text as filed
 * and the law as promulgated — the Länder's counterpart of
 * `antragFuellung.ts`, per Land with a reader of motions
 * (`server/utils/laender/antraege/`).
 *
 *     pnpm corpus:land-antrag-fuellung                       # every Land, since 24.10.2024
 *     pnpm corpus:land-antrag-fuellung -- --land bgld          # or a list: --land noe,ooe,w
 *     pnpm corpus:land-antrag-fuellung -- --von 2025-01-01 --budget 150 --laws http://localhost:3112
 *
 * THROUGH THE PRODUCTION FUNCTIONS, never a copy:
 *  - the motions: each Land's reader (`LandAntragReader.read`), handed a
 *    fetch over `scripts/lib/http.ts` (Burgenland's page turn form-encoded,
 *    `init.form`); Oberösterreich's through `LandSession`, which keeps the
 *    session's cookie across its hops, as its reader's head asks.
 *  - the laws: the monitor's own answer, `GET /api/laender/gesetze?gp=XXVIII`
 *    and `XXVII` of the maintainer's running preview (read-only). A law is
 *    tied to a motion by the reader's `idOfRoute`, `routeKeys` against the
 *    motion's `joinKeys`, or the Landesgesetzblatt the register names
 *    (`tieMotions`), never by title. Burgenland's key is the committee
 *    report's number RIS names (`LandLawRoute.report`, `period`); where the
 *    answer does not carry those fields yet (a preview older than them), the
 *    route is derived anew by `routeOf(lawMetaOf(…))` over RIS's index
 *    (`fetchLgblIndex`), the function the answer itself uses.
 *  - the comparison: the law's page path (`lawAsDraftDetail`: the motion's
 *    text as the step `antrag`, the Landesgesetzblatt as `lgbl`), its texts
 *    by `textSources`, compared by `compareReadTexts` and
 *    `withAnnexesUnread` — `compareLandTexts` without its one extra read,
 *    the other drafts of the Land that share the Kundmachung (a warning
 *    above the list, no count, and a read of the Land's draft registers
 *    this measurement has no business making). Where the register links the
 *    text the Landtag passed (`decidedTextUrl`), filed → passed too: that
 *    text read by `plenumSource`, compared the same way. Counts are
 *    `summarizeDiff`'s; a pair not compared carries the service's reason.
 *
 * TRAFFIC. Every request goes through `fetch`, which this script wraps: one
 * request per host every five seconds, Steiermark's every ten, under the
 * script's User-Agent; a 403 ends every further request to that host for
 * the run (and so that Land). Every answer below 500 but a 403 or 429 is
 * kept under `.cache/land-antrag-fuellung/raw/<host>/`, so a rerun asks
 * nothing again. A Land's read whose live requests exceed `--budget`
 * (default 150) is stopped and said so. Vorarlberg's documents are fetched
 * only where the motion's page was read live in the same run
 * (`foundations.md`, Vorarlberg's condition); a cached one is read from disk.
 * Vorarlberg's motion texts stand on the LIS maker's host, which the
 * server's hosts do not take: this script alone follows the PDF link of the
 * motion's page there, over https to `agi-imc.de` under `/VLR/` and nothing
 * else (`vbgFiledPdfOf`, maintainer 19.12.2026), through the wrapper above.
 *
 * WHAT IT CANNOT TELL. A count of inserted units says nothing about whether
 * an insertion is a new rule or a technical one (memo 5.8); `proben/` holds
 * the cases a person reads. And a motion's text as filed against the
 * Kundmachung carries the editing for publication too.
 *
 * Output under `.cache/land-antrag-fuellung/<run>/` (not committed):
 * `rows.tsv`, `summary.txt` (also on stdout), `proben/<land>-<id>.txt`.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { LandCode, LandLaw, LandLawDiffResponse, LandLawDetail, LawDiffUnit } from '../../shared/types'
import { todayIso } from '../../shared/utils/format'
import { getText, scriptUserAgent } from '../lib/http'
import { argPair } from '../lib/args'
import {
  fillMarks, LAND_HOSTS, landOfHost, median, paceMsOf, pickSamples, rawKeyOf, reasonKey, spanOf, tieMotions, uniqueLaws, vbgFiledPdfOf, type Tie,
} from '../lib/landAntragFuellung'

const SCRIPT = 'corpus/landAntragFuellung'
const CACHE = join('.cache', 'land-antrag-fuellung')
const RAW = join(CACHE, 'raw')
const today = todayIso()
const von = argPair('von') ?? '2024-10-24'
const onlyLands = argPair('land')?.split(',').filter(Boolean) ?? null
const budget = Number(argPair('budget') ?? 150)
const lawsBase = argPair('laws') ?? 'http://localhost:3112'
const run = argPair('run') ?? today
const LANDS = ['bgld', 'noe', 'ooe', 'sbg', 'stmk', 'vbg', 'w'] as const satisfies readonly LandCode[]
type ReadLand = (typeof LANDS)[number]
if (!/^\d{4}-\d{2}-\d{2}$/.test(von) || (onlyLands && !onlyLands.every((l) => (LANDS as readonly string[]).includes(l))) || !(budget > 0)) {
  console.error(`Usage: pnpm corpus:land-antrag-fuellung -- [--land ${LANDS.join('|')}[,…]] [--von 2024-10-24] [--budget 150] [--laws http://localhost:3112] [--run <name>]`)
  process.exit(1)
}
const out = join(CACHE, run)
await mkdir(join(out, 'proben'), { recursive: true })
const started = Date.now()
const logLines: string[] = []
const log = (s: string) => {
  logLines.push(s)
  console.error(s)
}

// ---------------------------------------------------------------------------
// Traffic: paced per host, kept on disk, a 403 ends the host
// ---------------------------------------------------------------------------

const realFetch = globalThis.fetch
const nextSlot = new Map<string, number>()
const live = new Map<string, number>()
const fromDisk = new Map<string, number>()
const blocked = new Set<string>()
/** The URLs answered live in this run (Vorarlberg's condition). */
const liveUrls = new Set<string>()
/** The Länder whose reader is reading, and their live requests so far. */
const reading = new Map<LandCode, number>()

class BudgetError extends Error {
  constructor(land: LandCode) {
    super(`${land}: mehr als ${budget} Anfragen beim Lesen des Registers, abgebrochen`)
    this.name = 'BudgetError'
  }
}

interface RawMeta { status: number; statusText: string; headers: [string, string][]; setCookie: string[]; url: string; at: string }

function urlOf(input: string | URL | Request): string {
  return typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
}

function bodyOf(init: RequestInit | undefined): string {
  const b = init?.body
  if (b === undefined || b === null) return ''
  return typeof b === 'string' ? b : b instanceof URLSearchParams ? b.toString() : String(b)
}

function replay(meta: RawMeta, bytes: Uint8Array): Response {
  const headers = new Headers()
  for (const [k, v] of meta.headers) headers.append(k, v)
  for (const c of meta.setCookie) headers.append('set-cookie', c)
  const nullBody = meta.status === 204 || meta.status === 304 || (meta.status >= 300 && meta.status < 400)
  return new Response(nullBody ? null : new Uint8Array(bytes), { status: meta.status, statusText: meta.statusText, headers })
}

globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = urlOf(input)
  const host = new URL(url).host
  if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) return realFetch(input, init)
  const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase()
  const body = bodyOf(init)
  const dir = join(RAW, host.replace(/[^a-z0-9.-]/gi, '_'))
  const key = rawKeyOf(method, url, body)
  try {
    const meta = JSON.parse(await readFile(join(dir, `${key}.json`), 'utf8')) as RawMeta
    const bytes = await readFile(join(dir, `${key}.bin`))
    fromDisk.set(host, (fromDisk.get(host) ?? 0) + 1)
    return replay(meta, bytes)
  } catch {
    // not kept yet
  }
  if (blocked.has(host)) throw new Error(`${host} hat in diesem Lauf mit 403 geantwortet; keine weitere Anfrage`)
  const land = landOfHost(host)
  if (land && reading.has(land)) {
    const n = reading.get(land)! + 1
    if (n > budget) throw new BudgetError(land)
    reading.set(land, n)
  }
  const now = Date.now()
  const at = Math.max(now, nextSlot.get(host) ?? 0)
  nextSlot.set(host, at + paceMsOf(host))
  if (at > now) await new Promise((r) => setTimeout(r, at - now))
  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined))
  headers.set('User-Agent', scriptUserAgent(SCRIPT))
  const n = (live.get(host) ?? 0) + 1
  live.set(host, n)
  if (n === 1 || n % 10 === 0) log(`  [${host}] ${n} Anfragen`)
  const res = await realFetch(input, { ...init, headers })
  if (res.status === 403) {
    blocked.add(host)
    log(`  [${host}] 403 — keine weitere Anfrage an diesen Host in diesem Lauf`)
    return res
  }
  if (res.status >= 500 || res.status === 429) return res
  const bytes = new Uint8Array(await res.arrayBuffer())
  liveUrls.add(url)
  const meta: RawMeta = {
    status: res.status,
    statusText: res.statusText,
    // The body is kept decoded: its encoding and length headers would lie about it.
    headers: [...res.headers].filter(([k]) => !['set-cookie', 'content-encoding', 'content-length', 'transfer-encoding'].includes(k)),
    setCookie: res.headers.getSetCookie?.() ?? [],
    url,
    at: new Date().toISOString(),
  }
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, `${key}.bin`), bytes)
  await writeFile(join(dir, `${key}.json`), JSON.stringify(meta))
  return replay(meta, bytes)
}) as typeof fetch

// ---------------------------------------------------------------------------
// Nitro's auto-imports on these paths, stood in: a cached function is the
// function, memoised for the run (the requests under it are kept above)
// ---------------------------------------------------------------------------

/* eslint-disable @typescript-eslint/no-explicit-any */
const g = globalThis as any
g.createError ??= (o: { statusCode?: number; statusMessage?: string; cause?: unknown }) =>
  Object.assign(new Error(o.statusMessage ?? `HTTP ${o.statusCode}`, { cause: o.cause }), o)
g.defineCachedFunction ??= (fn: (...a: any[]) => Promise<unknown>, opts: { getKey?: (...a: any[]) => string } = {}) => {
  const memo = new Map<string, Promise<unknown>>()
  const keyOf = opts.getKey ?? ((...a: any[]) => a.map((x) => (typeof x === 'object' ? JSON.stringify(x) : String(x))).join('|'))
  return (...args: any[]) => {
    const key = String(keyOf(...args))
    let hit = memo.get(key)
    if (!hit) {
      hit = fn(...args)
      memo.set(key, hit)
      hit.catch(() => memo.delete(key))
    }
    return hit
  }
}
for (const mod of [await import('../../server/utils/cache/base'), await import('../../server/utils/cache/ttl')]) {
  for (const [k, v] of Object.entries(mod)) g[k] ??= v
}
/* eslint-enable @typescript-eslint/no-explicit-any */

const { bgldAntragReader } = await import('../../server/utils/laender/antraege/burgenland')
const { noeAntragReader } = await import('../../server/utils/laender/antraege/niederoesterreich')
const { ooeAntragReader } = await import('../../server/utils/laender/antraege/oberoesterreich')
const { sbgAntragReader } = await import('../../server/utils/laender/antraege/salzburg')
const { stmkAntragReader } = await import('../../server/utils/laender/antraege/steiermark')
const { vbgAntragReader } = await import('../../server/utils/laender/antraege/vorarlberg')
const { wAntragReader } = await import('../../server/utils/laender/antraege/wien')
const { antragPeriodsIn } = await import('../../server/utils/laender/antraege/common')
const { LandSession } = await import('../../server/utils/laender/session')
const { lawAsDraftDetail } = await import('../../server/utils/laender/landLawsService')
const { textSources } = await import('../../server/utils/laender/texts/stations')
const { pagesOfBytes, pdfSource, plenumSource } = await import('../../server/utils/laender/texts/read')
const { compareReadTexts, withAnnexesUnread } = await import('../../server/utils/laender/landLawDiffService')
const { fetchLgblIndex } = await import('../../server/utils/laender/lgblIndex')
const { routeOf } = await import('../../server/utils/laender/landLaws')
type AntragFetch = import('../../server/utils/laender/antraege/common').AntragFetch
type LandAntragReader = import('../../server/utils/laender/antraege/common').LandAntragReader
type LandAntragRead = import('../../server/utils/laender/antraege/common').LandAntragRead
type ReadText = import('../../server/utils/laender/texts/read').ReadText

const READERS: Record<ReadLand, LandAntragReader> = {
  bgld: bgldAntragReader, noe: noeAntragReader, ooe: ooeAntragReader, sbg: sbgAntragReader, stmk: stmkAntragReader, vbg: vbgAntragReader, w: wAntragReader,
}

const http = { script: SCRIPT, attempts: 2, backoffMs: () => 15_000, timeoutMs: 60_000 }

function fetchFor(land: ReadLand): AntragFetch {
  if (land === 'ooe') {
    // The LIS's session rides in a cookie the start page sets (the reader's head).
    const session = new LandSession('https://www2.land-oberoesterreich.gv.at', {
      timeoutMs: 60_000, retries: 1, backoffMs: () => 15_000, userAgent: scriptUserAgent(SCRIPT), maxBytes: 16 * 1024 * 1024,
    })
    return { text: async (url, init) => (await session.text(url, init?.form ? { form: init.form } : {})).html }
  }
  return {
    text: (url, init) => getText(url, {
      ...http,
      ...(init?.method ? { method: init.method } : {}),
      ...(init?.body !== undefined ? { body: init.body } : {}),
      ...(init?.form ? { form: init.form, method: 'POST' as const } : {}),
      ...(init?.accept ? { accept: init.accept } : {}),
    }),
  }
}

// ---------------------------------------------------------------------------
// The laws, from the monitor's own answer
// ---------------------------------------------------------------------------

async function lawsOf(gp: string): Promise<LandLaw[]> {
  const file = join(RAW, 'localhost', `gesetze-${gp}-${today}.json`)
  try {
    return (JSON.parse(await readFile(file, 'utf8')) as { items: LandLaw[] }).items
  } catch {
    const res = await realFetch(`${lawsBase}/api/laender/gesetze?gp=${gp}`)
    if (!res.ok) throw new Error(`/api/laender/gesetze?gp=${gp}: HTTP ${res.status}`)
    const text = await res.text()
    await mkdir(join(RAW, 'localhost'), { recursive: true })
    await writeFile(file, text)
    return (JSON.parse(text) as { items: LandLaw[] }).items
  }
}
const allLaws = uniqueLaws([...(await lawsOf('XXVIII')), ...(await lawsOf('XXVII'))])
log(`Gesetze aus ${lawsBase}/api/laender/gesetze (XXVIII, XXVII): ${allLaws.length}`)

/**
 * Burgenland's routes with the report's number and the period, where the
 * answer lacks the fields: `routeOf` over the index entry's `meta`, as the
 * answer builds it (`landLaws.ts`).
 */
async function withRouteKeys(land: ReadLand, laws: LandLaw[]): Promise<{ laws: LandLaw[]; note: string | null }> {
  if (!READERS[land].routeKeys) return { laws, note: null }
  const lacking = laws.filter((l) => l.route?.kind === 'antrag' && !('report' in l.route) && !('period' in l.route))
  if (!lacking.length) return { laws, note: null }
  const index = await fetchLgblIndex(land)
  const metaOf = new Map(index.map((e) => [e.nr, e.meta]))
  let n = 0
  const next = laws.map((l) => {
    if (!lacking.includes(l)) return l
    const meta = metaOf.get(l.nr)
    if (!meta) return l
    n++
    return { ...l, route: routeOf(land, meta) }
  })
  return { laws: next, note: `${n} von ${lacking.length} Wegen „Antrag“ ohne Berichtsnummer in der Antwort: neu abgeleitet durch routeOf über den RIS-Index` }
}

// ---------------------------------------------------------------------------
// One motion's comparison
// ---------------------------------------------------------------------------

type Outcome =
  | {
    kind: 'compared'
    filed: number
    stats: LandLawDiffResponse['stats']
    addedLaws: number
    droppedLaws: number
    withheld: number
    droppedPages: number
    inserted: LawDiffUnit[]
    changed: LawDiffUnit[]
  }
  | { kind: 'not'; reason: string }

const errText = (err: unknown) => String((err as Error)?.message ?? err).replace(/\s+/g, ' ').slice(0, 220)

function outcomeOf(r: LandLawDiffResponse, filed: number): Outcome {
  if (!r.available) return { kind: 'not', reason: r.unavailableReason ?? '?' }
  return {
    kind: 'compared',
    filed,
    stats: r.stats,
    addedLaws: r.addedLaws.length,
    droppedLaws: r.droppedLaws.length,
    withheld: r.withheld.length,
    droppedPages: r.droppedPages ?? 0,
    inserted: r.units.filter((u) => u.change === 'inserted'),
    changed: r.units.filter((u) => u.change === 'changed'),
  }
}

interface Pair { law: LandLaw; tie: Tie['by']; lgbl: Outcome }

interface Row {
  land: ReadLand
  m: LandAntragRead
  span: 'in' | 'before' | 'undated'
  pairs: Pair[]
  /** Filed → the text the Landtag passed, where the register links it. */
  passed: Outcome | null
  filedNote: string | null
}

/** The motion page as this run read it, from disk: the reader fetched it through the wrapper above. */
async function vbgFiledPdf(m: LandAntragRead): Promise<string | null> {
  try {
    return vbgFiledPdfOf(await readFile(join(RAW, new URL(m.url).host, `${rawKeyOf('GET', m.url, '')}.bin`), 'utf8'))
  } catch {
    return null
  }
}

/** A document's pages through the wrapper above (paced, kept, 403 respected), not the server's upstream fetch. */
async function scriptPages(url: string): Promise<string[]> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status} für ${url}`)
  return pagesOfBytes(new Uint8Array(await res.arrayBuffer()))
}

async function measure(land: ReadLand, m: LandAntragRead, ties: Tie[]): Promise<Row> {
  const row: Row = { land, m, span: spanOf(m, von), pairs: [], passed: null, filedNote: null }
  if (!ties.length) return row
  // Vorarlberg: the PDF its page links on agi-imc.de, for this measurement only (`vbgFiledPdfOf`).
  const vbgPdf = land === 'vbg' && !m.textUrl ? await vbgFiledPdf(m) : null
  const filedUrl = m.textUrl ?? vbgPdf
  if (!filedUrl) {
    row.filedNote = land === 'vbg'
      ? 'kein Text des Antrags: die Seite des Antrags verlinkt kein PDF unter agi-imc.de/VLR/'
      : 'kein Text des Antrags im Register (textUrl null)'
    for (const t of ties) row.pairs.push({ law: t.law, tie: t.by, lgbl: { kind: 'not', reason: row.filedNote } })
    return row
  }
  // Vorarlberg's condition: a document only where the page that links it was read live in this run.
  if (land === 'vbg' && !liveUrls.has(m.url)) {
    const reason = 'Vorarlbergs Bedingung: die Seite des Antrags kam in diesem Lauf aus dem Zwischenspeicher, das Dokument wird nicht abgerufen'
    try {
      await readFile(join(RAW, new URL(filedUrl).host, `${rawKeyOf('GET', filedUrl, '')}.json`))
    } catch {
      for (const t of ties) row.pairs.push({ law: t.law, tie: t.by, lgbl: { kind: 'not', reason } })
      return row
    }
  }
  let filedRead: ReadText | null = null
  let filedSource: ReturnType<typeof textSources>['antrag'] = undefined
  for (const t of ties) {
    const detail: LandLawDetail = {
      law: t.law,
      draftPath: null,
      procedure: [],
      landtag: null,
      materials: null,
      materialsText: null,
      procedureFrom: 'ris',
      periode: t.law.route?.period ?? null,
      comparisons: [['antrag', 'lgbl']],
      firstText: { station: 'antrag', label: `Initiativantrag ${m.number}`, url: filedUrl },
      text: null,
    }
    const sources = textSources(land, lawAsDraftDetail(detail))
    const a = sources.antrag ?? (vbgPdf ? pdfSource(`Initiativantrag ${m.number}`, vbgPdf, 'Vorarlberger Landtag', scriptPages) : undefined)
    const b = sources.lgbl
    if (!a || !b) {
      row.pairs.push({ law: t.law, tie: t.by, lgbl: { kind: 'not', reason: !a ? 'Adresse des Antragstexts nicht auf der Liste der Quellen (safeExternalUrl)' : 'keine Kundmachung' } })
      continue
    }
    filedSource ??= a
    try {
      filedRead ??= await a.read()
    } catch (err) {
      row.filedNote = `Text des Antrags nicht gelesen: ${errText(err)}`
      row.pairs.push({ law: t.law, tie: t.by, lgbl: { kind: 'not', reason: row.filedNote } })
      continue
    }
    let lawRead: ReadText
    try {
      lawRead = await b.read()
    } catch (err) {
      row.pairs.push({ law: t.law, tie: t.by, lgbl: { kind: 'not', reason: `Kundmachung nicht gelesen: ${errText(err)}` } })
      continue
    }
    const r = withAnnexesUnread(compareReadTexts('antrag', 'lgbl', [filedRead, lawRead], [a.document, b.document]), a, b)
    row.pairs.push({ law: t.law, tie: t.by, lgbl: outcomeOf(r, filedRead.units?.length ?? 0) })
  }
  if (m.decidedTextUrl && filedRead && filedSource) {
    const p = plenumSource(m.decidedTextUrl, 'Landtag')
    try {
      const passedRead = await p.read()
      row.passed = outcomeOf(compareReadTexts('antrag', 'plenum', [filedRead, passedRead], [filedSource.document, p.document]), filedRead.units?.length ?? 0)
    } catch (err) {
      row.passed = { kind: 'not', reason: `beschlossener Text nicht gelesen: ${errText(err)}` }
    }
  }
  return row
}

// ---------------------------------------------------------------------------
// One Land
// ---------------------------------------------------------------------------

interface LandRun {
  land: ReadLand
  error: string | null
  motions: LandAntragRead[]
  rows: Row[]
  antragLaws: LandLaw[]
  untied: LandLaw[]
  conflicts: { law: LandLaw; motions: string[] }[]
  routeNote: string | null
  readRequests: number
}

async function runLand(land: ReadLand): Promise<LandRun> {
  const r: LandRun = { land, error: null, motions: [], rows: [], antragLaws: [], untied: [], conflicts: [], routeNote: null, readRequests: 0 }
  log(`${land}: Register lesen …`)
  reading.set(land, 0)
  try {
    // The reader reads whole Landtag periods, those of its calendar from `von` on, as the server asks them.
    r.motions = []
    for (const period of antragPeriodsIn(land, READERS[land].floor, { from: von, to: null }).periods) r.motions.push(...(await READERS[land].read(fetchFor(land), period)).items)
  } catch (err) {
    r.error = `${(err as Error)?.name ?? 'Error'}: ${errText(err)}`
    log(`${land}: Register nicht gelesen — ${r.error}`)
    return r
  } finally {
    r.readRequests = reading.get(land) ?? 0
    reading.delete(land)
  }
  log(`${land}: ${r.motions.length} Anträge mit Gesetzentwurf gelesen (${r.readRequests} Anfragen an das Register)`)

  let laws = allLaws.filter((l) => l.land === land)
  try {
    const keyed = await withRouteKeys(land, laws)
    laws = keyed.laws
    r.routeNote = keyed.note
  } catch (err) {
    r.routeNote = `Wege nicht neu abgeleitet: ${errText(err)}`
  }
  const { ties, conflicts } = tieMotions(r.motions, laws, READERS[land])
  r.conflicts = conflicts
  const tiedLaws = new Set([...ties.values()].flat().map((t) => t.law.nr))
  r.antragLaws = laws.filter((l) => l.route?.kind === 'antrag' && l.date >= von)
  r.untied = r.antragLaws.filter((l) => !tiedLaws.has(l.nr))

  const inSpan = r.motions.filter((m) => spanOf(m, von) !== 'before')
  log(`${land}: ${inSpan.length} im Zeitraum, ${inSpan.filter((m) => ties.has(m.id)).length} mit Gesetz verbunden — vergleichen …`)
  for (const m of inSpan) r.rows.push(await measure(land, m, ties.get(m.id) ?? []))
  log(`${land}: fertig`)
  return r
}

const lands = onlyLands ? (onlyLands as ReadLand[]) : [...LANDS]
const runs = await Promise.all(lands.map(runLand))

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------

const cell = (v: unknown) => String(v ?? '').replace(/[\t\n]/g, ' ')
const kindOfUrl = (u: string | null) => (!u ? '' : /\.docx?(?:$|[?#])/i.test(u) ? 'docx' : /#dok=/.test(u) ? 'dok' : /\.pdf(?:$|[?#])/i.test(u) ? 'pdf' : 'other')
const cols = ['land', 'id', 'number', 'period', 'date', 'span', 'state', 'stateLabel', 'clubs', 'text', 'passedText', 'lgbl', 'tie',
  'filed', 'total', 'unchanged', 'changed', 'editorial', 'inserted', 'removed', 'addedLaws', 'droppedLaws', 'withheld', 'reason',
  'passed.kind', 'passed.inserted', 'passed.changed', 'passed.removed', 'passed.reason', 'title']
const lines = [cols.join('\t')]
for (const { rows } of runs) {
  for (const row of rows) {
    const base = [row.land, row.m.id, row.m.number, row.m.period, row.m.date, row.span, row.m.state, row.m.stateLabel, row.m.clubs?.join(', '), kindOfUrl(row.m.textUrl), kindOfUrl(row.m.decidedTextUrl)]
    const passed = row.passed
    const tail = [passed?.kind ?? '', passed?.kind === 'compared' ? passed.stats.inserted : '', passed?.kind === 'compared' ? passed.stats.changed : '', passed?.kind === 'compared' ? passed.stats.removed : '', passed?.kind === 'not' ? passed.reason : '', row.m.title]
    const pairs = row.pairs.length ? row.pairs : [null]
    for (const p of pairs) {
      const o = p?.lgbl
      const mid = !p
        ? ['', '', ...Array(10).fill(''), row.filedNote ?? '']
        : o!.kind === 'compared'
          ? [p.law.nr, p.tie.join('+'), o!.filed, o!.stats.total, o!.stats.unchanged, o!.stats.changed, o!.stats.editorial, o!.stats.inserted, o!.stats.removed, o!.addedLaws, o!.droppedLaws, o!.withheld, '']
          : [p.law.nr, p.tie.join('+'), ...Array(10).fill(''), o!.reason]
      lines.push([...base, ...mid, ...tail].map(cell).join('\t'))
    }
  }
}
await writeFile(join(out, 'rows.tsv'), lines.join('\n') + '\n')

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------

const say: string[] = []
const p = (s = '') => say.push(s)
const pad = (s: unknown, n: number) => String(s).padStart(n)
type Compared = Extract<Outcome, { kind: 'compared' }>
/** The comparison a row's figures stand on: its first law that compared. */
const mainOf = (row: Row): { pair: Pair; o: Compared } | null => {
  const pair = row.pairs.find((x) => x.lgbl.kind === 'compared')
  return pair ? { pair, o: pair.lgbl as Compared } : null
}

p(`Landtagsanträge mit Gesetzentwurf: was ihr Text bis zur Kundmachung gewinnt · ${today} · Anträge eingebracht ab ${von}`)
p('Durch die Leser (server/utils/laender/antraege), die Gesetze aus /api/laender/gesetze (XXVIII, XXVII), den Vergleich der Landesgesetz-Seite (textSources → compareReadTexts, summarizeDiff).')
p(`Anfragen live je Host: ${[...live].map(([h, n]) => `${h} ${n}`).join(' · ') || 'keine'}`)
p(`Aus dem Zwischenspeicher je Host: ${[...fromDisk].map(([h, n]) => `${h} ${n}`).join(' · ') || 'keine'}`)
if (blocked.size) p(`403 von: ${[...blocked].join(', ')}`)
p(`Dauer: ${((Date.now() - started) / 1000).toFixed(0)} s`)

for (const r of runs) {
  p(`\n══ ${r.land} ══`)
  if (r.error) {
    p(`   Register nicht gelesen: ${r.error} (${r.readRequests} Anfragen)`)
    p(`   Wege „Antrag“ im RIS ab ${von}: ${allLaws.filter((l) => l.land === r.land && l.route?.kind === 'antrag' && l.date >= von).length} Gesetze, keines verbunden`)
    continue
  }
  const inSpan = r.rows
  const passedReg = inSpan.filter((x) => x.m.state === 'decided' || x.m.state === 'promulgated')
  const tied = inSpan.filter((x) => x.pairs.length)
  const compared = tied.filter((x) => mainOf(x))
  const notCompared = tied.filter((x) => !mainOf(x))
  const before = r.motions.filter((m) => spanOf(m, von) === 'before').length
  const undated = inSpan.filter((x) => x.span === 'undated').length
  p(`   gelesen (Anträge mit Gesetzentwurf, alle berührten Perioden): ${r.motions.length} · Anfragen an das Register ${r.readRequests}`)
  p(`   im Zeitraum (eingebracht ab ${von}): ${inSpan.length}${undated ? ` (davon ${undated} ohne Datum)` : ''} · davor ${before}`)
  p(`   Zustand laut Register: ${[...new Map(inSpan.map((x) => [x.m.state, inSpan.filter((y) => y.m.state === x.m.state).length]))].map(([s, n]) => `${s} ${n}`).join(' · ')}`)
  p(`   beschlossen oder kundgemacht laut Register: ${passedReg.length}`)
  p(`   mit Gesetz verbunden: ${tied.length} (${['route', 'routeKey', 'lgbl'].map((b) => `${b} ${tied.filter((x) => x.pairs.some((q) => q.tie.includes(b as never))).length}`).join(', ')})`)
  const passedUntied = passedReg.filter((x) => !x.pairs.length)
  if (passedUntied.length) p(`   beschlossen/kundgemacht, aber mit keinem Gesetz verbunden: ${passedUntied.map((x) => `${x.m.number} (${x.m.state}${x.m.lgbl ? `, LGBl. ${x.m.lgbl.number}/${x.m.lgbl.year}` : ''})`).join('; ')}`)
  p(`   Gesetze mit Weg „Antrag“ im RIS, kundgemacht ab ${von}: ${r.antragLaws.length}, davon mit keinem gelesenen Antrag verbunden: ${r.untied.length}${r.untied.length ? `  [${r.untied.map((l) => `${l.nr.replace('LGBl. Nr. ', '')} ${l.route?.number ?? ''}`.trim()).join(', ')}]` : ''}`)
  if (r.routeNote) p(`   ${r.routeNote}`)
  if (r.conflicts.length) p(`   widersprüchliche Signale, nicht verbunden: ${r.conflicts.map((c) => `${c.law.nr} → ${c.motions.join(' / ')}`).join('; ')}`)
  p(`   verglichen (Antrag → Kundmachung): ${compared.length} · nicht verglichen: ${notCompared.length}`)
  const reasons = new Map<string, string[]>()
  for (const x of notCompared) {
    const o = x.pairs[0]!.lgbl as Extract<Outcome, { kind: 'not' }>
    const k = reasonKey(o.reason)
    reasons.set(k, [...(reasons.get(k) ?? []), x.m.number])
  }
  for (const [k, list] of [...reasons].sort((a, b) => b[1].length - a[1].length)) p(`      ${pad(list.length, 3)}  ${k}  [${list.join(', ')}]`)
  if (compared.length) {
    const fills = compared.map((x) => ({ x, f: { filed: mainOf(x)!.o.filed, inserted: mainOf(x)!.o.stats.inserted } }))
    p(`   nichts eingefügt: ${fills.filter(({ f }) => !fillMarks(f).any).length} · eingefügt ≥ 1: ${fills.filter(({ f }) => fillMarks(f).any).length} · ≥ 5: ${fills.filter(({ f }) => fillMarks(f).five).length} · mind. verdoppelt (eingefügt ≥ Einheiten wie eingebracht): ${fills.filter(({ f }) => fillMarks(f).doubled).length}`)
    p(`   Median eingefügt: ${median(fills.map(({ f }) => f.inserted))} · Median Einheiten wie eingebracht: ${median(fills.map(({ f }) => f.filed))}`)
    const filled = fills.filter(({ f }) => fillMarks(f).five).sort((a, b) => b.f.inserted - a.f.inserted)
    if (filled.length) {
      p(`   Gefüllt (eingefügt ≥ 5):`)
      p(`      Antrag            eingebr. → Kundmachung (+eingef. ~geänd. −entf.) | beschl. Text | Klubs · Titel`)
      for (const { x } of filled) {
        const { pair, o } = mainOf(x)!
        const pas = x.passed?.kind === 'compared' ? `+${x.passed.stats.inserted} ~${x.passed.stats.changed}` : x.passed ? 'n. v.' : '–'
        p(`      ${x.m.number.padEnd(17)} ${pad(o.filed, 4)} → ${pair.law.nr.replace('LGBl. Nr. ', '')} (+${o.stats.inserted} ~${o.stats.changed} −${o.stats.removed}) | ${pas} | ${x.m.clubs?.join(', ') ?? '–'} · ${x.m.title.slice(0, 90)}`)
      }
    }
  }
  const withPassed = tied.filter((x) => x.passed)
  if (withPassed.length) {
    const ok = withPassed.filter((x) => x.passed!.kind === 'compared')
    p(`   eingebracht → beschlossener Text (Register): ${withPassed.length} mit Text, verglichen ${ok.length}; eingefügt ≥ 1: ${ok.filter((x) => (x.passed as Compared).stats.inserted >= 1).length}, ≥ 5: ${ok.filter((x) => (x.passed as Compared).stats.inserted >= 5).length}`)
    for (const x of withPassed.filter((y) => y.passed!.kind === 'not')) p(`      nicht verglichen ${x.m.number}: ${(x.passed as Extract<Outcome, { kind: 'not' }>).reason}`)
    const lgblVsPassed = ok.filter((x) => mainOf(x)).map((x) => `${x.m.number} Kundm. +${mainOf(x)!.o.stats.inserted} / beschl. +${(x.passed as Compared).stats.inserted}`)
    if (lgblVsPassed.length) p(`      je Antrag: ${lgblVsPassed.join(' · ')}`)
  }
}

// ---------------------------------------------------------------------------
// Reading samples
// ---------------------------------------------------------------------------

const sampleNames: string[] = []
for (const r of runs) {
  const compared = r.rows.filter((x) => mainOf(x)).map((x) => ({ x, filed: mainOf(x)!.o.filed, inserted: mainOf(x)!.o.stats.inserted }))
  for (const { klass, row } of pickSamples(compared)) {
    const { x } = row
    const { pair, o } = mainOf(x)!
    const unit = (u: LawDiffUnit, i: number, text: string | null) => `[${i + 1}] ${u.article ?? '—'} · ${u.id}\n    ${(text ?? '').replace(/\s+/g, ' ').slice(0, 600)}`
    const body = [
      `${r.land} · ${x.m.number} (${x.m.period}) · ${klass}`,
      x.m.title,
      `Klubs laut Register: ${x.m.clubs?.join(', ') ?? '–'} · Zustand: ${x.m.state} („${x.m.stateLabel}“)`,
      `Register: ${x.m.url}`,
      `Text wie eingebracht: ${x.m.textUrl}`,
      `Gesetz: ${pair.law.nr} · ${pair.law.title}`,
      `RIS: ${pair.law.url ?? '–'} · verbunden über ${pair.tie.join('+')}`,
      `Einheiten wie eingebracht ${o.filed} · gesamt ${o.stats.total}: unverändert ${o.stats.unchanged}, geändert ${o.stats.changed}, redaktionell ${o.stats.editorial}, eingefügt ${o.stats.inserted}, entfallen ${o.stats.removed}; Gesetze neu ${o.addedLaws}, weg ${o.droppedLaws}; zurückgehalten ${o.withheld}`,
      x.passed ? `Eingebracht → beschlossener Text: ${x.passed.kind === 'compared' ? `eingefügt ${x.passed.stats.inserted}, geändert ${x.passed.stats.changed}, entfallen ${x.passed.stats.removed}` : x.passed.reason}` : '',
      '',
      '── eingefügt',
      ...(o.inserted.length ? o.inserted.map((u, i) => unit(u, i, u.toText)) : ['(keine)']),
      '',
      '── geändert (Text der Kundmachung)',
      ...(o.changed.length ? o.changed.slice(0, 12).map((u, i) => unit(u, i, u.toText)) : ['(keine)']),
    ]
    const name = `${r.land}-${x.m.id}.txt`
    await writeFile(join(out, 'proben', name), body.join('\n') + '\n')
    sampleNames.push(name)
  }
}
p(`\nLeseproben (${sampleNames.length}) in ${join(out, 'proben')}/: ${sampleNames.join(' · ')}`)
p(`Hosts je Land: ${Object.entries(LAND_HOSTS).map(([l, h]) => `${l} ${h!.join('/')}`).join(' · ')}`)

const summary = say.join('\n')
console.log(summary)
await writeFile(join(out, 'summary.txt'), summary + '\n')
await writeFile(join(out, 'log.txt'), logLines.join('\n') + '\n')
