#!/usr/bin/env vite-node
/**
 * Kärnten's §§ composed below a whole Absatz (`landTguKaerntenWording.ts`,
 * 13.12.2026): what the reader makes of every cached Textgegenüberstellung,
 * and, with `--oracle`, each composed § held against RIS's versions of it.
 *
 *   npx vite-node -c vitest.config.ts scripts/harness/ktnWording.ts -- --out <dir> [--corpus <dir>] [--draft <id>] [--oracle [--ris]]
 *
 * MEASURED 13.12.2026 (`--oracle`) over 121 cached documents: 838 §§ composed
 * and shown, 419 withheld as `wording`. Every composed § that differs from
 * RIS's later versions was read by hand: eight were our misreadings and are
 * refused since.
 *
 * THE PIPELINE IS THE PRODUCT'S: `pagesOf` reads each PDF, `amendedLawsOf`
 * its title, `ktnTguReading` the document, and its `trace` (`WordingTrace`,
 * the one way in) hands over every § the engine was asked to compose with
 * its instructions and what became of it (`WordingResult`: the lines shown,
 * `body` the same without the heading, or the refusal). This file counts
 * and compares.
 *
 * THE POPULATION is the corpus directory (default
 * `$HARNESS_CACHE/ktn-tgu`): `entries.json`, the drafts with their titles,
 * and one `<id>.pdf` per Textgegenüberstellung. It was filled once from the
 * monitor's own list; this file never asks a Land's site, and a draft whose
 * PDF the directory lacks is counted as missing, not fetched. Not run while
 * Kärnten's drafts are not read (`closedSources.ts`, 24.12.2026): the tools
 * measure what the site does, also from copies saved before.
 *
 * THE ORACLE (`--oracle`): for every composed §, RIS's consolidated
 * Landesrecht (LrKons, Kärnten) is searched by the law's title and every
 * version of the § read (`risLawText`). The § in force the left column
 * prints is found among them (word for word, else the closest at a word
 * share of 0.97 both ways); our text is then held against the versions
 * after it. Classes: equal to a later version · every edit of ours in a
 * later version · some · none (the two „differ" classes, to be read by hand:
 * the Landtag may have changed the draft, or we misread it) · no later
 * version · old not found · no RIS versions · not reached (a request the
 * cache could not answer). Titles: exact, by `shortTitleKey`, or by a key
 * without a bracketed or trailing abbreviation; where none matches and the
 * search found one law only, that one, marked `sole`.
 *
 * NETWORK: RIS only (`data.bka.gv.at`, `ris.bka.gv.at`; any other host
 * throws), through the harness fetch cache (`HARNESS_CACHE`, default
 * `.harness-cache`). Cached only by default: what the cache lacks fails as
 * RIS failing would, and the § is counted `not reached`. `--ris` lets the
 * missing requests go out, one after the other, a second apart, through
 * `scripts/lib/http.ts`; the run prints how many did.
 *
 * Output: `<dir>/reading.jsonl` (per draft: laws, the reading, the trace),
 * `<dir>/summary.json` (per § shown/withheld, the trace's outcomes and
 * refusals), and with `--oracle` `<dir>/oracle.jsonl` (per composed §: its
 * class, our edits, the closest later version's, the overlapping ones that
 * differ) and `<dir>/differ.txt` (the two „differ" classes, each with its
 * instructions as printed, for reading by hand); `<dir>/record.json` stamps
 * the run (`harnessStamp`).
 *
 * Runs with `-c vitest.config.ts`: the readers import `#shared`.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { installFetchCache } from '../lib/harnessCache'
import { harnessStamp } from '../lib/harnessRecord'
import { argFlag, argPair } from '../lib/args'
import { getJson, getText } from '../lib/http'
import type { WordingResult } from '../../server/utils/laender/landTguKaerntenWording'
import type { TguParagraph, TguReading } from '../../server/utils/laender/landTgu'

const outDir = argPair('out')
const CACHE_DIR = process.env.HARNESS_CACHE ?? '.harness-cache'
const corpus = argPair('corpus') ?? join(CACHE_DIR, 'ktn-tgu')
const onlyDraft = argPair('draft')
const oracle = argFlag('oracle')
const askRis = argFlag('ris')
if (!outDir) {
  console.error('Usage: npx vite-node -c vitest.config.ts scripts/harness/ktnWording.ts -- --out <dir> [--corpus <dir>] [--draft <id>] [--oracle [--ris]]')
  process.exit(1)
}
mkdirSync(outDir, { recursive: true })

// --- Network: RIS only, beneath the cache; cached only unless `--ris`, then one request a second ---
let requests = 0
let last = 0
const realFetch = globalThis.fetch
let queue: Promise<unknown> = Promise.resolve()
globalThis.fetch = ((input: Parameters<typeof fetch>[0], init?: RequestInit) => {
  const url = typeof input === 'string' ? input : String((input as Request)?.url ?? input)
  const host = new URL(url).hostname
  if (host !== 'data.bka.gv.at' && host !== 'ris.bka.gv.at' && !host.endsWith('.ris.bka.gv.at')) return Promise.reject(new Error(`kein RIS-Host: ${url}`))
  if (!askRis) return Promise.reject(new Error(`nicht im Cache: ${url}`))
  const next = queue.then(async () => {
    const wait = last + 1000 - Date.now()
    if (wait > 0) await new Promise((r) => setTimeout(r, wait))
    last = Date.now()
    requests++
    const res = await realFetch(input, init)
    const body = await res.arrayBuffer()
    return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers })
  })
  queue = next.catch(() => undefined)
  return next
}) as typeof fetch
installFetchCache(CACHE_DIR)

const { pagesOf } = await import('../../server/utils/annex/annexPdfPages')
const { amendedLawsOf, comparableWords, joinLines, risLawText, shortTitleKey } = await import('../../server/utils/laender/landTgu')
const { ktnTguReading } = await import('../../server/utils/laender/landTguKaernten')

interface Traced { law: string | null; n: string; res: WordingResult; instructions: { head: string; payload: string[] }[] }
interface Doc { id: string; laws: string[]; reading: TguReading; trace: Traced[] }

// --- The reading -----------------------------------------------------------
const entries = JSON.parse(readFileSync(join(corpus, 'entries.json'), 'utf8')) as { id: string; title: string }[]
const docs: Doc[] = []
const summary = {
  drafts: 0,
  missing: [] as string[],
  empty: 0,
  shown: { all: 0, composed: 0, new: 0, gone: 0, changed: 0, same: 0 },
  withheld: {} as Record<string, number>,
  trace: {} as Record<string, number>,
  refusals: {} as Record<string, number>,
}
const bump = (m: Record<string, number>, k: string) => { m[k] = (m[k] ?? 0) + 1 }
for (const e of entries) {
  if (onlyDraft && e.id !== onlyDraft) continue
  const file = join(corpus, `${e.id}.pdf`)
  if (!existsSync(file)) { summary.missing.push(e.id); continue }
  const pages = await pagesOf(new Uint8Array(readFileSync(file)))
  const laws = amendedLawsOf(e.title)
  const trace: Traced[] = []
  const reading = ktnTguReading(pages, laws, (law, n, res, instructions) => trace.push({ law, n, res, instructions }))
  summary.drafts++
  if (!reading.paragraphs.length) summary.empty++
  for (const t of trace) {
    bump(summary.trace, 'neu' in t.res ? 'composed' : t.res.refused.replace(/:.*/, ''))
    if (!('neu' in t.res)) bump(summary.refusals, t.res.refused.slice(0, 90))
  }
  const composed = new Set(trace.filter((t) => 'neu' in t.res).map((t) => `${t.law}§${t.n}`))
  for (const p of reading.paragraphs) {
    if (p.unread) { bump(summary.withheld, p.because ?? '(none)'); continue }
    summary.shown.all++
    if (composed.has(`${p.law}§${p.number}`)) summary.shown.composed++
    if (!p.old.length) summary.shown.new++
    else if (!p.neu.length) summary.shown.gone++
    else if (p.changed) summary.shown.changed++
    else summary.shown.same++
  }
  docs.push({ id: e.id, laws, reading, trace })
}
writeFileSync(join(outDir, 'reading.jsonl'), docs.map((d) => JSON.stringify(d)).join('\n') + '\n')
writeFileSync(join(outDir, 'summary.json'), JSON.stringify(summary, null, 1) + '\n')
console.log(JSON.stringify({ ...summary, missing: summary.missing.length }, null, 1))

// --- The oracle --------------------------------------------------------------
const record: Record<string, unknown> = { ...harnessStamp(), corpus, drafts: summary.drafts, missing: summary.missing.length, shown: summary.shown, trace: summary.trace }
if (oracle) {
  const HTTP = { script: 'harness/ktnWording', attempts: 2, timeoutMs: 30_000, retryOnHttpError: true }
  const arr = <T>(x: T | T[] | null | undefined): T[] => (x == null ? [] : Array.isArray(x) ? x : [x])
  type Version = { from: string; to: string | null; xml: string }
  const versionsOf = new Map<string, { byPara: Map<string, Version[]>; match: string; reached: boolean }>()
  /** A Kurztitel as a key: without an abbreviation after a dash or comma or in brackets („(K-LSG 2002)"), hyphens joined as one prints them. */
  const key = (t: string) => t.replace(/\s+/g, ' ').trim()
    .replace(/\s*\([^()]*\)$/, '')
    .replace(/\s*[,–-]\s*[\p{Lu}][\p{L}.\d-]{0,15}(?:\s+\d{4})?$/u, '')
    .replace(/-\s+(?=\p{Lu})/gu, '-').replace(/\s-\s+/g, ' -')
    .toLowerCase()
  /* eslint-disable @typescript-eslint/no-explicit-any -- RIS's envelope, read where it is used */
  const versionOf = (ref: any): [string, Version] | null => {
    const m = ref?.Data?.Metadaten?.Landesrecht
    const p = /^§\s*(\d+[a-z]*)$/.exec(String(m?.LrKons?.ArtikelParagraphAnlage ?? '').trim())?.[1]
    const xml = arr<any>(arr<any>(ref?.Data?.Dokumentliste?.ContentReference)[0]?.Urls?.ContentUrl).map((u) => String(u?.Url ?? '')).find((u) => u.endsWith('.xml'))
    return p && xml ? [p, { from: String(m.LrKons.Inkrafttretensdatum ?? ''), to: m.LrKons.Ausserkrafttretensdatum ?? null, xml }] : null
  }
  async function versions(law: string) {
    const known = versionsOf.get(law)
    if (known) return known
    const want = shortTitleKey(law)
    const byPara = new Map<string, Version[]>()
    const add = ([p, v]: [string, Version]) => byPara.set(p, [...(byPara.get(p) ?? []), v])
    const titles = new Set<string>()
    const rejected: any[] = []
    let reached = true
    for (let page = 1; page <= 40; page++) {
      const params = new URLSearchParams({ Applikation: 'LrKons', Bundesland_SucheInKaernten: 'true', Titel: law, DokumenteProSeite: 'OneHundred', Seitennummer: String(page) })
      let body: any
      // The envelope as RIS sends it; an error in it is RIS answering that it has nothing to give.
      try { body = (await getJson<any>(`https://data.bka.gv.at/ris/api/v2.6/Landesrecht?${params}`, HTTP))?.OgdSearchResult } catch { reached = false; break }
      if (!body || body.Error) break
      for (const ref of arr<any>(body?.OgdDocumentResults?.OgdDocumentReference)) {
        const title = String(ref?.Data?.Metadaten?.Landesrecht?.Kurztitel ?? '').replace(/\s+/g, ' ').trim()
        titles.add(title)
        if (title !== law && shortTitleKey(title) !== want && key(title) !== key(law)) { rejected.push(ref); continue }
        const v = versionOf(ref)
        if (v) add(v)
      }
      if (page * 100 >= Number(body?.OgdDocumentResults?.Hits?.['#text'] ?? 0)) break
    }
    let match = 'exact'
    const rejectedTitles = new Set(rejected.map((ref) => key(String(ref?.Data?.Metadaten?.Landesrecht?.Kurztitel ?? ''))))
    // No title matched and the search found one law only: that one, marked; the old text must still match a version.
    if (!byPara.size && rejectedTitles.size === 1) {
      match = 'sole'
      for (const ref of rejected) { const v = versionOf(ref); if (v) add(v) }
    } else if (byPara.size && [...titles].some((t) => t !== law && shortTitleKey(t) !== want && key(t) === key(law))) match = 'key'
    /* eslint-enable @typescript-eslint/no-explicit-any */
    for (const v of byPara.values()) v.sort((a, b) => a.from.localeCompare(b.from))
    const out = { byPara, match, reached }
    versionsOf.set(law, out)
    return out
  }
  const words = (s: string) => comparableWords(s.replace(/[–—]/g, ' ')).join(' ')
  const lcs = (a: string[], b: string[]) => {
    const dp = Array.from({ length: a.length + 1 }, () => new Int32Array(b.length + 1))
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!)
    return dp
  }
  const share = (x: string, y: string) => {
    const a = x.split(' '), b = y.split(' ')
    if (a.length * b.length > 4e6) return 0
    const k = lcs(a, b)[0]![0]!
    return Math.min(k / a.length, k / b.length)
  }
  /** The edits that turn x into y, each as „position in x | removed | inserted". */
  const edits = (x: string, y: string): string[] => {
    const a = x.split(' '), b = y.split(' ')
    if (a.length * b.length > 4e6) return ['(too long)']
    const dp = lcs(a, b)
    const out: string[] = []
    let i = 0, j = 0, start = -1, ins: string[] = [], rem: string[] = []
    const flush = () => { if (rem.length || ins.length) out.push(`${start}|${rem.join(' ')}|${ins.join(' ')}`); rem = []; ins = []; start = -1 }
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && a[i] === b[j]) { flush(); i++; j++ } else if (j < b.length && (i === a.length || dp[i]![j + 1]! >= dp[i + 1]![j]!)) { if (start < 0) start = i; ins.push(b[j++]!) } else { if (start < 0) start = i; rem.push(a[i++]!) }
    }
    flush()
    return out
  }
  const span = (e: string) => { const [at, rem] = e.split('|'); const a = +at!; return [a, a + (rem ? rem.split(' ').length : 0)] as const }

  const classes: Record<string, number> = {}
  const rows: Record<string, unknown>[] = []
  const differ: string[] = []
  for (const d of docs) for (const t of d.trace) {
    if (!('neu' in t.res)) continue
    const p = d.reading.paragraphs.find((q: TguParagraph) => q.law === t.law && q.number === t.n && !q.unread)
    if (!t.law || !p) { bump(classes, 'no law'); continue }
    // The printed § in force, without its heading where the § has one: `neu` is `body` behind the heading.
    const heading = t.res.neu.length > t.res.body.length
    const oldW = words(joinLines(heading ? p.old.slice(1) : p.old))
    const newW = words(joinLines(t.res.body))
    const { byPara, match, reached: found } = await versions(t.law)
    const vs = byPara.get(t.n) ?? []
    let reached = found
    const texts: string[] = []
    for (const v of vs) {
      let xml = ''
      try { xml = await getText(v.xml, HTTP) } catch { reached = false }
      texts.push(words(risLawText(xml.slice(Math.max(0, xml.indexOf('<nutzdaten')))) ?? ''))
    }
    let oldAt = texts.findIndex((w) => w === oldW)
    const oldExact = oldAt >= 0
    if (oldAt < 0) {
      let best = -1, score = 0
      texts.forEach((w, i) => { const s = share(oldW, w); if (s > score) { score = s; best = i } })
      if (score >= 0.97) oldAt = best
    }
    const newAt = texts.findIndex((w, i) => w === newW && i > oldAt)
    const ours = edits(oldW, newW)
    let agree = 0, agreeAt = -1
    for (let i = oldAt + 1; oldAt >= 0 && i < texts.length; i++) {
      const a = ours.length ? ours.filter((e) => edits(oldW, texts[i]!).includes(e)).length / ours.length : 0
      if (a > agree) { agree = a; agreeAt = i }
    }
    const cls = !reached
      ? 'not reached'
      : !vs.length
          ? 'no RIS versions'
          : oldAt < 0
            ? 'old not found'
            : newAt >= 0
              ? 'equal to a later version'
              : oldAt === texts.length - 1 ? 'no later version' : agree === 1 ? 'every edit of ours in a later version' : agree > 0 ? 'some edits of ours in a later version' : 'no edit of ours in a later version'
    bump(classes, cls)
    const next = oldAt >= 0 ? texts[agreeAt >= 0 ? agreeAt : oldAt + 1] ?? null : null
    const theirs = next === null ? [] : edits(oldW, next)
    const conflicts = ours.filter((e) => !theirs.includes(e) && theirs.some((f) => { const [a1, a2] = span(e), [b1, b2] = span(f); return a1 <= b2 && b1 <= a2 }))
    const row = { match, draft: d.id, law: t.law, n: t.n, instructions: t.instructions, cls, oldExact, agree, ours, theirs, conflicts, old: oldW, neu: newW, next, versions: vs.map((v) => v.from) }
    rows.push(row)
    if (cls.endsWith('of ours in a later version') && cls !== 'every edit of ours in a later version') {
      differ.push([
        `${'='.repeat(80)}\n${d.id} | ${t.law} § ${t.n} | ${cls} | agree ${agree.toFixed(2)} | RIS ${match} ${row.versions.join(' ')}`,
        ...t.instructions.flatMap((i) => [`  INSTR: ${i.head}`, ...i.payload.map((l) => `         ${l}`)]),
        `  OURS : ${JSON.stringify(ours)}`,
        `  RIS  : ${JSON.stringify(theirs)}`,
        `  CONFL: ${JSON.stringify(conflicts)}`,
      ].join('\n'))
    }
  }
  writeFileSync(join(outDir, 'oracle.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
  writeFileSync(join(outDir, 'differ.txt'), differ.join('\n') + '\n')
  record.oracle = { classes, risRequests: requests, ris: askRis ? 'paced' : 'cached only' }
  console.log(JSON.stringify(classes, null, 1))
  console.log(`RIS-Anfragen außerhalb des Caches: ${requests}${askRis ? '' : ' (nur Cache)'}`)
}
writeFileSync(join(outDir, 'record.json'), JSON.stringify(record, null, 1) + '\n')
