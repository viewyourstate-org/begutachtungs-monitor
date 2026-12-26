#!/usr/bin/env vite-node
/**
 * Burgenland's own line on what became of a draft — „Beschluss des Landtags,
 * vom 24.04.2025, LGBl. Nr. 19/2025" — over every closed draft of the
 * archive, held against RIS and against the title search (26.12.2026).
 *
 *   pnpm harness:bgld-archive -- [--fill] [--texts] [--details <dir>] [--cache <dir>] [--out <file>]
 *
 * THE FILL (`--fill`). Every view of the archive (a year and a kind, 2007 to
 * today) with all its pages, by the production's postback (`bgldNextPage`),
 * one request a second and one view at a time; and RIS's index of
 * Burgenland's Landesgesetzblätter. Each lands in the cache directory
 * (default `$HARNESS_CACHE/bgld-archive`) and is not asked again: to read a
 * view anew, delete its file. Without `--fill` the run asks nothing and says
 * which files are missing.
 *
 * THE MEASUREMENT, by the production's parser and title search:
 *  - per kind: drafts, lines read, lines in a form not read, none;
 *  - each named Landesgesetzblatt against RIS: is the number there, of the
 *    draft's kind, with the Beschluss's day, and is its title about the
 *    draft's matter (`sameMatter`);
 *  - the title search (`matchLgbl`) against the Land's line: the same, another,
 *    or none;
 *  - what the page makes of the lines (`bgldStands`): taken over, replaced, or
 *    unknown.
 * The TSV (`--out`, default `<cache>/archive.tsv`) holds every draft where one
 * of these disagrees, to be read by hand.
 *
 * THE TEXTS (`--texts`). For every draft of that list whose Landesgesetzblatt
 * RIS holds, and a fixed random sample of the others (`--sample`, default 40):
 * how much of the draft's own five-word runs each Landesgesetzblatt holds
 * (`containedIn`), the Land's and the title search's. The text is the judge
 * where the two disagree; one that is not in the cache, or that RIS holds
 * without a readable text, is said in the row and has no share. Draft PDFs
 * come from the caches the other harnesses fill, and with `--fill` from the
 * Land, one a second.
 *
 * THE COMPARISON (`--details <dir>`). Writes every draft whose
 * Landesgesetzblatt RIS holds and whose PDF is on disk (with `--fill`: every
 * one) as the page's own record (`bgldStands`), in the shape
 * `landStations.ts` reads with `--server <dir> --land bgld`: Entwurf →
 * Landesgesetzblatt, under its invariants. The page does not offer this
 * comparison yet (`LAND_LGBL_NOT_COMPARED`); this measures what it lacks.
 * From when it does: the comment there.
 *
 * MEASURED 26.12.2026, the archive of 2007–2026:
 *  - the line stands under 1,099 of 1,166 closed drafts, none in a form not
 *    read; 714 of the numbers are in RIS, 385 are from before 2015. Eight are
 *    replaced (`--texts`): each replacement holds 0.69–0.90 of the draft's
 *    five-word runs, the number the Land names at most 0.22.
 *  - Entwurf → Landesgesetzblatt (`--details`, then `landStations.ts
 *    --server`), the drafts whose PDF is on disk: 205 of 205 pairs compared;
 *    units 2,844: 1,084 unchanged, 1,296 changed, 289 new, 175 gone. Two
 *    random samples of 20 pairs, read by eye against both documents: in the
 *    first four with a false mark, two of them cured since; in the second two.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { LandConsultation, LandDraftKind, LandStage } from '../../shared/types'
import { todayIso } from '../../shared/utils/format'
import { BGLD_FIRST_YEAR, BGLD_ORIGIN, bgldArchiveUrl, bgldNextPage, parseBgldPage, type BgldEntry } from '../../server/utils/laender/burgenland'
import { LAW_TYPES } from '../../server/utils/laender/landLaws'
import { lawDecidedAt, lgblWords, matchLgbl, sameMatter, type LgblEntry } from '../../server/utils/laender/lgblSearch'
import { LandSession } from '../../server/utils/laender/session'
import type { LgblRecord } from '../../server/utils/laender/lgblIndex'
import { draftSource, pagesOfBytes, readLgbl } from '../../server/utils/laender/texts/read'
import { containedIn, MIN_SHINGLES, shingles } from '../../server/utils/laender/vorlageMatch'
import { bgldDecidedAt, bgldStands } from '../../server/utils/laender/bgldKundmachung'
import { argFlag, argPair } from '../lib/args'
import { pool } from '../lib/async'
import { getBytes } from '../lib/http'

const cache = argPair('cache') ?? join(process.env.HARNESS_CACHE ?? '.harness-cache', 'bgld-archive')
const out = argPair('out') ?? join(cache, 'archive.tsv')
const fill = argFlag('fill')
mkdirSync(cache, { recursive: true })

const PACE_MS = 1_000
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const KINDS: readonly LandDraftKind[] = ['gesetz', 'verordnung']
const missing: string[] = []

/** One view, every page: `readBgldPages` in sources.ts, at this run's pace. */
async function readView(url: string): Promise<string[]> {
  const session = new LandSession(BGLD_ORIGIN, { timeoutMs: 30_000, retries: 1, backoffMs: () => 2_000, accept: 'text/html', maxBytes: 4 * 1024 * 1024, upstreamHostsOnly: true })
  let page = await session.text(url)
  const pages = [page.html]
  for (let next = bgldNextPage(page.html); next; next = bgldNextPage(page.html)) {
    if (pages.length > 20) throw new Error(`mehr als 20 Seiten: ${url}`)
    await sleep(PACE_MS)
    page = await session.text(new URL(next.action, page.url).href, { form: next.form })
    pages.push(page.html)
  }
  await sleep(PACE_MS)
  return pages
}

/** A file of the cache, read and kept where it is missing (`--fill`); null where it is missing and nothing may be asked. */
async function saved<T>(name: string, read: () => Promise<T>, worthKeeping: (value: T) => boolean = () => true): Promise<T | null> {
  const file = join(cache, name)
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')) as T
  if (!fill) {
    missing.push(name)
    return null
  }
  const value = await read()
  if (worthKeeping(value)) writeFileSync(file, JSON.stringify(value))
  return value
}

/** Names the files missed since it was last called, each once. */
function sayMissing(): void {
  if (missing.length) console.log(`Nicht im Cache (mit --fill laden): ${missing.splice(0).join(', ')}\n`)
}

const entries: (BgldEntry & { year: number })[] = []
const seen = new Set<string>()
for (const kind of KINDS) {
  for (let year = Number(todayIso().slice(0, 4)); year >= BGLD_FIRST_YEAR; year--) {
    const url = bgldArchiveUrl(year, kind)
    const pages = await saved(`archive-${year}-${kind}.json`, () => readView(url))
    for (const html of pages ?? []) {
      for (const e of parseBgldPage(html, url, kind)) {
        if (seen.has(e.draft.id)) continue
        seen.add(e.draft.id)
        entries.push({ ...e, year })
      }
    }
  }
}

// The modules define their Nitro caches at load: the identity stands in.
Object.assign(globalThis, { defineCachedFunction: <A extends unknown[], T>(fn: (...a: A) => Promise<T>) => fn })
const lgblIndex = await import('../../server/utils/laender/lgblIndex')
const index = await saved<LgblEntry[]>('ris-lgbl-index.json', () => lgblIndex.fetchLgblIndex('bgld'))
sayMissing()

const byNr = new Map((index ?? []).map((e) => [e.nr, e]))
const risFrom = (index ?? []).reduce((min, e) => (e.datum < min ? e.datum : min), '9999')
const found = matchLgbl(entries.map((e) => e.draft), index ?? [], todayIso())
const stands = bgldStands(entries, index ?? [], todayIso())
/** The stage and the number the Land names, where the draft's line was replaced; null otherwise. */
function replacedStage(e: BgldEntry): LandStage | null {
  const stage = stands[e.draft.id]?.stage
  return stage && stage !== 'unknown' && stage.named ? stage : null
}

interface Doubt { entry: BgldEntry; land: string; search: string | null; finding: string }
const doubts: Doubt[] = []
const agreed: Doubt[] = []

const rows: string[] = [['Art', 'Jahr', 'Befund', 'Land', 'Beschluss', 'Suche', 'im RIS', 'Frist', 'Titel Entwurf', 'Titel Land-LGBl', 'Titel Suche-LGBl', 'id'].join('\t')]
for (const kind of KINDS) {
  const own = entries.filter((e) => e.draft.kind === kind)
  const n: Record<string, number> = {}
  const add = (key: string) => { n[key] = (n[key] ?? 0) + 1 }
  for (const e of own) {
    const o = e.outcome
    const search = found.get(e.draft.id)
    const hit = search?.state === 'gefunden' ? search.stage.detail : null
    const problems: string[] = []
    if (o === null) {
      add('ohne Zeile')
      if (hit) problems.push('nur Suche')
    } else if (o === 'unread') {
      add('Zeile nicht gelesen')
      problems.push('nicht gelesen')
    } else {
      add('Zeile gelesen')
      add(`  ${o.organ}`)
      const ris = byNr.get(o.nr)
      if (!ris) {
        const before = Number(o.nr.slice(-4)) < Number(risFrom.slice(0, 4))
        add(before ? 'LGBl vor RIS' : 'LGBl fehlt im RIS')
        if (!before) problems.push('fehlt im RIS')
      } else {
        add('LGBl im RIS')
        const decided = lawDecidedAt(ris)
        if (LAW_TYPES.has(ris.typ) !== (kind === 'gesetz')) problems.push(`andere Art: ${ris.typ}`)
        if (decided && decided !== o.decidedAt) problems.push(`anderer Beschlusstag: ${decided}`)
        const words = lgblWords(e.draft.title)
        const titled = lgblWords(ris.titel)
        if (words.size && !sameMatter(e.draft.title, ris.titel)) problems.push(`Titel ${[...words].filter((w) => titled.has(w)).length}/${words.size}`)
        if (ris.datum < e.draft.deadline!) problems.push('kundgemacht vor Fristende')
        add(hit === o.nr ? 'Suche: gleich' : hit ? 'Suche: anderes' : 'Suche: keines')
        if (hit !== o.nr) problems.push(hit ? 'Suche anders' : 'Suche ohne Fund')
        ;(problems.length ? doubts : agreed).push({ entry: e, land: o.nr, search: replacedStage(e)?.detail ?? (hit === o.nr ? null : hit), finding: problems.join('; ') })
      }
    }
    if (problems.length) {
      const named = o && o !== 'unread' ? o : null
      rows.push([kind, e.year, problems.join('; '), named?.nr ?? '', named?.decidedAt ?? '', hit ?? '', named ? (byNr.has(named.nr) ? 'ja' : 'nein') : '', e.draft.deadline, e.draft.title, named ? byNr.get(named.nr)?.titel ?? '' : '', hit ? byNr.get(hit)?.titel ?? '' : '', e.draft.id].join('\t'))
    }
  }
  console.log(`${kind}: ${own.length} abgeschlossene Entwürfe`)
  for (const [key, count] of Object.entries(n)) console.log(`  ${key}: ${count}`)
}
// The decision the page shows, over every line: which were replaced, and by what, and which it cannot say.
const replaced = entries.flatMap((e) => {
  const stage = replacedStage(e)
  return stage ? [{ e, stage }] : []
})
const unknown = Object.values(stands).filter((s) => s.stage === 'unknown').length
console.log(`Zeilen übernommen: ${Object.keys(stands).length - replaced.length - unknown}, ersetzt: ${replaced.length}, nicht lesbar oder im RIS nicht gefunden: ${unknown}`)
for (const { e, stage } of replaced) console.log(`  ${stage.named} → ${stage.detail} | ${e.draft.title.slice(0, 110)}`)
const days = entries.flatMap((e) => (e.outcome && e.outcome !== 'unread' && byNr.has(e.outcome.nr) && !replacedStage(e) ? [{ e, o: e.outcome, ris: bgldDecidedAt(byNr.get(e.outcome.nr)!) }] : []))
console.log(`Tag des Beschlusses gegen das RIS: ${days.filter((d) => d.ris === d.o.decidedAt).length} gleich, ${days.filter((d) => d.ris && d.ris !== d.o.decidedAt).length} anders, ${days.filter((d) => !d.ris).length} ohne Tag im RIS`)
for (const d of days) if (d.ris !== d.o.decidedAt) console.log(`  ${d.o.nr}: Land ${d.o.decidedAt}, RIS ${d.ris}, kundgemacht ${byNr.get(d.o.nr)!.datum} | ${byNr.get(d.o.nr)!.titel.slice(0, 90)}`)
writeFileSync(out, `${rows.join('\n')}\n`)
console.log(`\n${rows.length - 1} Zeilen zum Lesen: ${out}`)

// ---------------------------------------------------------------------------
// The texts as judge
// ---------------------------------------------------------------------------

/** A fixed order for the sample: the same drafts on every run. */
const sha1 = (text: string) => createHash('sha1').update(text).digest('hex')
const DOCS = join(cache, 'docs')
const PDF_DIRS = ['.cache/eu-laender/docs', '.harness-cache/land-guard-docs', '.harness-cache/land-stations-docs', DOCS]

let turn = Promise.resolve()
/** The Land's site gets one request a second, however many drafts are read at once. */
function paced<T>(ask: () => Promise<T>): Promise<T> {
  const mine = turn.then(ask)
  turn = mine.then(() => sleep(PACE_MS), () => sleep(PACE_MS)).then(() => undefined)
  return mine
}

async function pagesOf(url: string): Promise<string[]> {
  const file = onDisk(url)
  if (file) return pagesOfBytes(new Uint8Array(readFileSync(file)))
  if (!fill) throw new Error('PDF nicht im Cache')
  const bytes = await paced(() => getBytes(url, { script: 'harness/bgld-archive', timeoutMs: 60_000 }))
  writeFileSync(join(DOCS, `${sha1(url)}.pdf`), bytes)
  return pagesOfBytes(new Uint8Array(bytes))
}

const onDisk = (url: string) => PDF_DIRS.map((dir) => join(dir, `${sha1(url)}.pdf`)).find(existsSync)

const details = argPair('details')
if (details) {
  mkdirSync(details, { recursive: true })
  const { textSources } = await import('../../server/utils/laender/texts/stations')
  const items: LandConsultation[] = []
  for (const e of entries) {
    const stand = stands[e.draft.id]
    if (stand?.enacted?.from !== 'ris') continue
    const record = { draft: { ...e.draft, stage: stand.stage }, statements: null, statementsUrl: null, statementsGap: null, filing: { kind: 'document' as const }, summary: null, procedure: stand.procedure, landtag: stand.landtag, enacted: stand.enacted, retentionNote: null, listUrl: '' }
    // Without `--fill`, only what is on disk: the run after this one then asks the Land for nothing.
    const pdf = textSources('bgld', record).entwurf?.document.url
    if (!fill && !(pdf && onDisk(pdf))) continue
    items.push(record.draft)
    writeFileSync(join(details, `${sha1(`/api/laender/bgld/${e.draft.id.slice('bgld-'.length)}`)}.json`), JSON.stringify({ ...record, comparisons: [['entwurf', 'lgbl']] }))
  }
  writeFileSync(join(details, `${sha1('/api/laender?gp=XXVIII&status=all')}.json`), JSON.stringify({ items, sources: [] }))
  console.log(`${items.length} Entwürfe für landStations.ts: ${details}`)
}

if (argFlag('texts')) {
  mkdirSync(DOCS, { recursive: true })
  const records = new Map((await saved<LgblRecord[]>('ris-lgbl-records.json', () => lgblIndex.lgblIndexRecords('bgld')) ?? []).map((r) => [r.nr, r]))
  const lgblRuns = new Map<string, Promise<Set<string>>>()
  /** Throws where there is no text to hold the draft against: a share of 0.00 would say that it holds nothing of the draft. */
  async function readRuns(nr: string): Promise<Set<string>> {
    const text = await saved(`lgbl-${nr.replace(/\D+/g, '-')}.json`, async () => (await readLgbl(records.get(nr)?.xmlUrl ?? null)).text, (read) => !!read.trim())
    if (text === null) throw new Error(`${nr}: Text nicht im Cache`)
    const runs = shingles(text)
    if (runs.size < MIN_SHINGLES) throw new Error(`${nr}: ohne lesbaren Text`)
    return runs
  }
  const runsOf = (nr: string) => {
    let runs = lgblRuns.get(nr)
    if (!runs) lgblRuns.set(nr, runs = readRuns(nr))
    return runs
  }
  const sample = agreed.sort((a, b) => sha1(a.entry.draft.id).localeCompare(sha1(b.entry.draft.id))).slice(0, Number(argPair('sample') ?? '40'))
  const judged = [['Befund', 'Anteil Land', 'Anteil Suche', 'Land', 'Suche', 'Titel Entwurf', 'Titel Land-LGBl', 'id'].join('\t')]
  await pool([...doubts, ...sample], 4, async ({ entry, land, search, finding }) => {
    let shares: [string, string]
    try {
      const read = await draftSource(entry.draft.documents, '', pagesOf)!.read()
      const own = shingles(read.units?.length ? read.units.map((u) => `${u.heading ?? ''} ${u.text}`).join(' ') : read.text)
      if (own.size < MIN_SHINGLES) throw new Error('Entwurf ohne lesbaren Text')
      const share = async (nr: string | null) => (nr ? containedIn(own, await runsOf(nr)).toFixed(2) : '')
      shares = [await share(land), await share(search)]
    } catch (err) {
      shares = [err instanceof Error ? err.message.slice(0, 60) : String(err), '']
    }
    judged.push([finding || 'Stichprobe', ...shares, land, search ?? '', entry.draft.title, byNr.get(land)?.titel ?? '', entry.draft.id].join('\t'))
  })
  const file = join(cache, 'texts.tsv')
  writeFileSync(file, `${judged.join('\n')}\n`)
  console.log(`${judged.length - 1} Entwürfe gegen die Texte gehalten: ${file}`)
  sayMissing()
}
