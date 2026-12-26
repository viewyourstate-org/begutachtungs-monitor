#!/usr/bin/env vite-node
/**
 * Which item of Parliament reaches which Kundmachung, and by which route:
 * the station „Bundesgesetzblatt" of the § comparison, item by item
 * (22.12.2026).
 *
 *   pnpm harness:bgbl-reach                          # GP XXVI to XXVIII
 *   pnpm harness:bgbl-reach -- --gp XXVIII
 *   pnpm harness:bgbl-reach -- --out reach.json      # every item's verdict
 *   pnpm harness:bgbl-reach -- --vergleich before.json  # what moved since
 *   pnpm harness:bgbl-reach -- --nur-cache           # nothing is asked
 *
 * `station.ts` and the bench start from drafts and cannot see a motion that
 * carries none; this holds those too.
 *
 * THE POPULATION is RIS's, not Parliament's: every item a Teil-I record of
 * the period names, by the keys the product reads — a Vorlage
 * (`Regierungsvorlage`), an Antrag (`Initiativantrag`), a committee's own
 * motion by its report (`committeeMotionsOfRecord`). Every type of law,
 * not only „Bundesgesetz": a filter the comparison does not have would
 * hide an item it reaches (676 d.B. XXVI, a Bundesverfassungsgesetz, was
 * missed exactly so on 22.12.2026, `docs/decisions/measuring.md`).
 *
 * THE PATH IS THE PRODUCT'S: each item's record through `getGegenstand`,
 * its Kundmachung through `kundmachungOfItem`, the one search the
 * comparison runs (Parliament's link, the Bundesrat's Einspruch, RIS by the
 * item's key). A verdict per item:
 *  - `parlament`, `einspruch`, `ris`: the route that named its law; a
 *    `ris` that set a link aside carries it in `overrode` („statt …");
 *  - `abweichend`: a route named a law that none of the records naming
 *    the item is (to read: a Parliament link to another law, or RIS
 *    keying the item on a record of another law);
 *  - `keine`: asked, and no route named a law RIS holds — the page says
 *    „bisher nicht kundgemacht" of it;
 *  - `nicht-gefragt`: no Beschluss in the record, so no step asks RIS (a
 *    Vorlage whose text came by another way, a report RIS keys alone);
 *  - `ungeprüft`: a route named a law and RIS did not answer the check of
 *    it (under `--nur-cache`, a search the cache lacks);
 *  - `fehlgeschlagen`, `nicht-gelesen`: a lookup or the record did not
 *    answer; no claim either way.
 *
 * MODE B (`.claude/skills/harness-round`): run before and after a change
 * to the search with `--out`, then `--vergleich` the earlier file; every
 * item that moved is listed with both verdicts, and is read.
 *
 * TRAFFIC. Through the harness fetch cache (`HARNESS_CACHE`, default
 * `.harness-cache`), one request per second under the script's own
 * User-Agent. An item's record is asked again only where the cached one is
 * older than its law (it may predate Parliament's link); RIS's searches and
 * Parliament's lists once a day. A cold run over three periods is some
 * 1,400 records, so about half an hour; a warm one a minute.
 *
 * Measured 22.12.2026 (`docs/decisions/comparison.md`, „The station
 * „Bundesgesetzblatt" falls back to RIS's key"): 1,372 items of GP XXVI to
 * XXVIII; the RIS route reached exactly four, all committee's motions, the
 * Einspruch six Initiativanträge; four items `abweichend`, Parliament
 * linking an unrelated law (1698, 3654 and 4068/A XXVII, the last the
 * „Mineralölsteuergesetz" linked to the „HBB-Gesetz"; and 1041 d.B.
 * XXVII, a treaty, which the comparison reads no text of). Since then
 * RIS's key overrides such a link for the three Anträge
 * (`kundmachungOfItem`).
 */
import { readFileSync, writeFileSync } from 'node:fs'
import type { ProcedureRoot } from '../../shared/types'
import { bgblShort } from '../../shared/utils/format'
import { argFlag, argPair } from '../lib/args'
import { installFetchCache, isLiveQuery, isRisSearch } from '../lib/harnessCache'
import { scriptUserAgent } from '../lib/http'
import { DERIVED_CACHE } from '../../server/utils/cache/base'
import { committeeMotionsOfRecord } from '../../server/utils/ris/bgblVorlage'
import type { BgblRecord } from '../../server/utils/ris/bgblJoin'

const SCRIPT = 'harness/bgblReach'
const periods = (argPair('gp') ?? 'XXVI,XXVII,XXVIII').split(',').map((g) => g.trim().toUpperCase())
const out = argPair('out')
const earlier = argPair('vergleich')
const cachedOnly = argFlag('nur-cache')
const cacheDir = process.env.HARNESS_CACHE ?? '.harness-cache'
const today = new Date(new Date().toISOString().slice(0, 10))

// ---------------------------------------------------------------------------
// Traffic: one request per second, the script's name, the harness cache
// ---------------------------------------------------------------------------

const realFetch = globalThis.fetch
let nextSlot = 0
let asked = 0
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  if (cachedOnly) throw new Error(`nicht im Cache: ${String(input)}`)
  const now = Date.now()
  const at = Math.max(now, nextSlot)
  nextSlot = at + 1_000
  if (at > now) await new Promise((r) => setTimeout(r, at - now))
  asked++
  if (asked % 50 === 0) console.error(`  ${asked} Anfragen …`)
  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined))
  headers.set('User-Agent', scriptUserAgent(SCRIPT))
  return realFetch(input, { ...init, headers })
}) as typeof fetch

/** An item's record, asked again where the cached one is older than its law. */
const itemFreshFrom = new Map<string, Date>()
const ITEM_URL = /\/gegenstand\/([IVXLC]+)\/(I|A)\/(\d+)\?json=True$/
installFetchCache(cacheDir, {
  fresh: (url) => {
    const m = ITEM_URL.exec(url)
    if (m) return itemFreshFrom.get(`${m[1]}-${m[2]}-${m[3]}`) ?? false
    return isRisSearch(url) || isLiveQuery(url) ? today : false
  },
  replay: cachedOnly,
})

// The modules define their Nitro caches at load: the identity stands in.
Object.assign(globalThis, {
  defineCachedFunction: <A extends unknown[], T>(fn: (...a: A) => Promise<T>) => fn,
  DERIVED_CACHE,
  createError: (input: { statusMessage?: string; statusCode?: number }) => Object.assign(new Error(input.statusMessage ?? 'upstream'), input),
})
for (const [k, v] of Object.entries(await import('../../server/utils/cache/ttl'))) (globalThis as Record<string, unknown>)[k] ??= v
const { getGegenstand } = await import('../../server/utils/parliament/drafts')
const { getBgblTeil1Year } = await import('../../server/utils/ris/bgblService')
const { yearsOfPeriod } = await import('../../server/utils/ris/skippedLaws')
const { kundmachungOfItem } = await import('../../server/utils/diff/kundmachungOfItem')

// ---------------------------------------------------------------------------
// The population and the verdicts
// ---------------------------------------------------------------------------

type Verdict = 'parlament' | 'einspruch' | 'ris' | 'abweichend' | 'keine' | 'nicht-gefragt' | 'ungeprüft' | 'fehlgeschlagen' | 'nicht-gelesen'
interface Row {
  gp: string
  ityp: 'I' | 'A'
  inr: number
  doktyp: string
  /** The records naming the item, „+"-joined, and the first one's short title. */
  law: string
  lawTitle: string
  reached: string | null
  /** The reached law's short title where the period's records hold it, for reading an `abweichend`. */
  reachedTitle: string | null
  verdict: Verdict
  /** The law Parliament's link or the Einspruch named, set aside because RIS names the item on another. */
  overrode: string | null
}

const rows: Row[] = []
for (const gp of periods) {
  const years = yearsOfPeriod(gp, today.toISOString().slice(0, 10)) ?? []
  const records: BgblRecord[] = (await Promise.all(years.map((y) => getBgblTeil1Year(y)))).flat()
  // Every record that names an item: a law split in two names its item twice (1698/A XXVII).
  const items = new Map<string, { ityp: 'I' | 'A'; inr: number; laws: BgblRecord[] }>()
  const name = (ityp: 'I' | 'A', inr: number, law: BgblRecord) => {
    const item = items.get(`${ityp}-${inr}`) ?? { ityp, inr, laws: [] }
    item.laws.push(law)
    items.set(`${ityp}-${inr}`, item)
  }
  for (const law of records) {
    if (law.teil !== 'Teil1' || law.gp !== gp) continue
    for (const inr of law.regierungsvorlagen) name('I', inr, law)
    for (const inr of law.initiativantraege) name('A', inr, law)
    for (const inr of committeeMotionsOfRecord(law)) name('I', inr, law)
  }
  console.error(`GP ${gp}: ${items.size} Gegenstände in ${records.filter((r) => r.gp === gp).length} Kundmachungen`)
  for (const { ityp, inr, laws } of items.values()) {
    // A record read before its latest law may predate Parliament's link to it.
    const latest = laws.map((l) => l.datum).sort().at(-1)!
    itemFreshFrom.set(`${gp}-${ityp}-${inr}`, new Date(Date.parse(latest) + 86_400_000))
    const root: ProcedureRoot = { gp, ityp, inr }
    const row: Row = { gp, ityp, inr, doktyp: '?', law: laws.map((l) => l.nummer).join(' + '), lawTitle: titleOf(laws[0]!), reached: null, reachedTitle: null, verdict: 'nicht-gelesen', overrode: null }
    rows.push(row)
    let content
    try {
      content = (await getGegenstand(gp, ityp, inr)).content
    } catch {
      continue
    }
    row.doktyp = String(content?.doktyp ?? '?')
    const reached = await kundmachungOfItem(root, content, null)
    row.reached = reached.number
    row.overrode = reached.overrode ?? null
    const reachedRecord = reached.number ? records.find((r) => bgblShort(r.nummer) === bgblShort(reached.number!)) : undefined
    row.reachedTitle = reachedRecord ? titleOf(reachedRecord) : null
    if (reached.failed) row.verdict = 'fehlgeschlagen'
    else if (reached.unchecked) row.verdict = 'ungeprüft'
    else if (!reached.via) row.verdict = reached.askedRis ? 'keine' : 'nicht-gefragt'
    else row.verdict = laws.some((l) => bgblShort(l.nummer) === bgblShort(reached.number!)) ? reached.via : 'abweichend'
  }
}

function titleOf(r: BgblRecord): string {
  return (r.kurztitel || r.titel || '').replace(/\s+/g, ' ').slice(0, 70)
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

const tally = new Map<string, Map<Verdict, number>>()
for (const r of rows) {
  const key = `${r.gp} ${r.ityp === 'A' ? 'A' : r.doktyp}`
  const t = tally.get(key) ?? new Map<Verdict, number>()
  t.set(r.verdict, (t.get(r.verdict) ?? 0) + 1)
  tally.set(key, t)
}
console.log(`bgbl-reach · ${today.toISOString().slice(0, 10)} · ${rows.length} Gegenstände · ${asked} Anfragen${cachedOnly ? ' (nur Cache)' : ''}`)
for (const [key, t] of [...tally].sort()) console.log(`  ${key.padEnd(14)} ${[...t].map(([v, n]) => `${v} ${n}`).join(' · ')}`)
const notable = rows.filter((r) => r.verdict !== 'parlament' && r.verdict !== 'nicht-gefragt')
console.log(`\nNicht über den Link des Parlaments (${notable.length}):`)
for (const r of notable) console.log(`  ${r.gp} ${r.ityp}/${r.inr} ${r.doktyp.padEnd(4)} ${r.verdict.padEnd(14)} RIS ${r.law}${r.verdict === 'abweichend' ? ` „${r.lawTitle}" · gefunden ${r.reached} „${r.reachedTitle ?? 'nicht in den Kundmachungen der Periode'}"` : ''}${r.overrode ? ` · statt ${r.overrode}` : ''}`)

if (earlier) {
  const before = new Map((JSON.parse(readFileSync(earlier, 'utf8')) as Row[]).map((r) => [`${r.gp}-${r.ityp}-${r.inr}`, r]))
  const moved = rows.filter((r) => {
    const b = before.get(`${r.gp}-${r.ityp}-${r.inr}`)
    return !b || b.verdict !== r.verdict || b.reached !== r.reached
  })
  console.log(`\nBewegt gegenüber ${earlier} (${moved.length}):`)
  for (const r of moved) {
    const b = before.get(`${r.gp}-${r.ityp}-${r.inr}`)
    console.log(`  ${r.gp} ${r.ityp}/${r.inr} ${r.doktyp.padEnd(4)} ${b ? `${b.verdict} → ` : 'neu: '}${r.verdict}${r.reached ? ` (${r.reached})` : ''}`)
  }
}
if (out) writeFileSync(out, JSON.stringify(rows, null, 1) + '\n')
