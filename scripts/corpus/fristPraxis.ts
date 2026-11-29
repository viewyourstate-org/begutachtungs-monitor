#!/usr/bin/env vite-node
/**
 * The Frist practice per Gesetzgebungsperiode — the rows of
 * `FRIST_PRACTICE.entwurf` (`app/utils/deadlines.ts`), which the `FristBar`
 * draws as the period's median.
 *
 *     pnpm corpus:frist-praxis -- [--cache <dir>]
 *
 * For GP XXV–XXVIII: list 81 of the period, folded as the site folds it
 * (`dedupeDraftList`), joined with the RIS Begut corpus through the SHIPPED
 * join (`joinRisToMe`), and per period: the drafts; those with a Frist of at
 * least a day; how many the join pairs with a RIS record; the median and the
 * share at `FULL_FRIST_DAYS` or more and under `SHORT_FRIST_DAYS`, counted
 * from the Frist's start (`fristStartOf`: the ministry's start in RIS where
 * the join has the record, else Einlangen; decided 28.11.2026) and, for
 * comparison, from Einlangen alone. The end is Parliament's Fristende.
 *
 * Until 28.11.2026 the rows were measured from Einlangen through the site's
 * endpoints (21.10.2026) and no script reproduced them; this one does.
 *
 * Cache (default `.cache/frist-praxis/`): `<GP>-list81.json` per period and
 * ONE `ris-begut.json` for all periods. Whatever is missing is fetched, one
 * request at a time; a rerun is free.
 */
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { DraftSummary } from '../../shared/types'
import { dedupeDraftList } from '../../server/utils/parliament/draftList'
import { mapDraftRow } from '../../server/utils/parliament/list81'
import { dedupeMeRows, joinRisToMe, toMeListRows } from '../../server/utils/ris/risJoin'
import { FULL_FRIST_DAYS, SHORT_FRIST_DAYS } from '../../app/utils/deadlines'
import { spanInDays } from '../../shared/utils/format'
import { fristStartOf } from '../../shared/utils/fristStart'
import { cachedJson } from '../lib/diskCache'
import { fetchRisBegutCorpus, type RisCorpus } from '../lib/corpus'
import { PARLIAMENT as BASE, getJson } from '../lib/http'
import { argPair } from '../lib/args'

const SCRIPT = 'corpus/frist-praxis'
const PERIODS = ['XXV', 'XXVI', 'XXVII', 'XXVIII'] as const

const cacheDir = argPair('cache') ?? join('.cache', 'frist-praxis')
await mkdir(cacheDir, { recursive: true })
const http = { script: SCRIPT, attempts: 3, backoffMs: (n: number) => 500 * n, timeoutMs: 20_000 }

interface FilterList {
  count?: number
  rows?: unknown[][]
}

/* Ascending is the order of the site's own corpus; the join is stable, so the
 * order matters only for ties. */
const corpus = await cachedJson<RisCorpus>(join(cacheDir, 'ris-begut.json'), () => fetchRisBegutCorpus(SCRIPT, 'Ascending'))

function median(days: readonly number[]): number | null {
  if (!days.length) return null
  const sorted = [...days].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}
const pct = (n: number, of: number) => (of ? `${((100 * n) / of).toFixed(1)} %` : '–')

interface Measure {
  drafts: number
  median: number | null
  full: number
  short: number
}
function measure(days: readonly (number | null)[]): Measure {
  const known = days.filter((n): n is number => n !== null && n >= 1)
  return {
    drafts: known.length,
    median: median(known),
    full: known.filter((n) => n >= FULL_FRIST_DAYS).length,
    short: known.filter((n) => n < SHORT_FRIST_DAYS).length,
  }
}

const out: string[] = []
const practice: string[] = []
out.push('| GP | Entwürfe | Frist ≥ 1 Tag | mit RIS-Record | ab Fristbeginn: Median · ≥ 6 Wochen · < 3 Wochen | ab Einlangen: Median · ≥ 6 Wochen · < 3 Wochen |')
out.push('|---|---|---|---|---|---|')
for (const gp of PERIODS) {
  // One request at a time: the periods are read in turn, never together.
  const list = await cachedJson<FilterList>(join(cacheDir, `${gp}-list81.json`), () =>
    getJson<FilterList>(`${BASE}/Filter/api/filter/data/81?js=eval&showAll=true`, { ...http, method: 'POST', body: { GP_CODE: [gp] } }),
  )
  const raw = (list.rows ?? []).filter((r) => Array.isArray(r) && r[0] === gp)
  if (typeof list.count === 'number' && list.count !== raw.length) {
    throw new Error(`${gp}: list 81 says ${list.count} rows, ${raw.length} read`)
  }
  const drafts: DraftSummary[] = dedupeDraftList(raw.map(mapDraftRow))
  const joined = new Map(joinRisToMe(dedupeMeRows(toMeListRows(drafts)), corpus.records).map((row) => [row.inr, row]))

  let paired = 0
  const byStart: (number | null)[] = []
  const byArrival: (number | null)[] = []
  for (const d of drafts) {
    const row = joined.get(d.inr)
    const risBeginn = row?.risId ? (row.candidates.find((c) => c.risId === row.risId)?.beginn ?? null) : null
    if (risBeginn) paired++
    byStart.push(spanInDays(fristStartOf(d.arrivedAt, risBeginn), d.deadline))
    byArrival.push(spanInDays(d.arrivedAt, d.deadline))
  }
  const s = measure(byStart)
  const a = measure(byArrival)
  out.push(
    `| ${gp} | ${drafts.length} | ${s.drafts} | ${paired} (${pct(paired, drafts.length)}) | ` +
    `${s.median} · ${s.full} (${pct(s.full, s.drafts)}) · ${s.short} (${pct(s.short, s.drafts)}) | ` +
    `${a.median} · ${a.full} (${pct(a.full, a.drafts)}) · ${a.short} (${pct(a.short, a.drafts)}) |`,
  )
  practice.push(`    ${gp}: { drafts: ${s.drafts}, median: ${s.median}, fullShare: ${s.drafts ? +(s.full / s.drafts).toFixed(3) : 0} },`)
}

console.log(out.join('\n'))
console.log(`\nRIS Begut corpus: ${corpus.records.length} records (RIS states ${corpus.hits})`)
console.log('\nFRIST_PRACTICE.entwurf, from the Frist\'s start:')
console.log(practice.reverse().join('\n'))
