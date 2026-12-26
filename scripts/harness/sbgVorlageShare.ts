#!/usr/bin/env vite-node
/**
 * How much of a Salzburg draft its Regierungsvorlage holds, and what the
 * Vorlage oracle in `resolveGesetz` stands on (22.12.2026).
 *
 *   pnpm harness:sbg-vorlage [--out <file.json>]
 *
 * THE POPULATION: every Salzburg Gesetz of the cached Länder list of GP
 * XXVIII (`.cache/eu-laender`, written by `corpus:eu-laender`) whose stage
 * is a title search's find, as `resolve` takes it in
 * `server/utils/laender/texts/kundmachung.ts`.
 *
 * THE PIPELINE IS THE PRODUCT'S: the draft is read through `draftSource`,
 * the candidates come from `gesetzCandidates` (the find and every later
 * Landesgesetzblatt that names the same last amendment, those with a
 * Vorlage), each Vorlage is read through `pagesOfBytes` and
 * `landDraftUnits`, and `pickByVorlage` decides. Per candidate two shares
 * of the draft's five-word runs (`containedIn`): in the whole Vorlage PDF,
 * which is what `resolveGesetz` scores, and in the Vorlage's law text
 * alone; for the right one also the reverse, how much of the Vorlage's law
 * text was in the draft. The pick by either share is printed, so a change
 * to the scoring or to `VORLAGE_CONTAINED` can be held against both.
 *
 * Cached only: PDFs from the caches `landStations.ts` reads, RIS through
 * the harness fetch cache (`HARNESS_CACHE`, default `.harness-cache`);
 * nothing is fetched. A read not on disk counts the draft as missing.
 *
 * Measured 22.12.2026 over 45 drafts: the right Vorlage's whole PDF holds
 * 0.61–0.96 of the draft (median 0.87), every other candidate's at most 0.08.
 * Why the law text alone is not what is scored: `resolveGesetz` in
 * `texts/kundmachung.ts`.
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import type { LaenderResponse, LandDraftDetail } from '../../shared/types'
import { argPair } from '../lib/args'
import { installFetchCache } from '../lib/harnessCache'
import { DERIVED_CACHE } from '../../server/utils/cache/base'
import { draftSource, pagesOfBytes } from '../../server/utils/laender/texts/read'
import { containedIn, MIN_SHINGLES, pickByVorlage, shingles, VORLAGE_CONTAINED } from '../../server/utils/laender/vorlageMatch'
import { landDraftUnits } from '../../server/utils/laender/landLawDiff'

const out = argPair('out')
globalThis.fetch = (async (input: unknown) => { throw new Error(`nicht im Cache: ${String(input)}`) }) as typeof fetch
installFetchCache(process.env.HARNESS_CACHE ?? '.harness-cache')
// The modules define their Nitro caches at load: the identity stands in.
Object.assign(globalThis, {
  defineCachedFunction: <A extends unknown[], T>(fn: (...a: A) => Promise<T>) => fn,
  DERIVED_CACHE,
  createError: (input: { statusMessage?: string }) => new Error(input.statusMessage ?? 'upstream'),
})
const { gesetzCandidates, lawText } = await import('../../server/utils/laender/texts/kundmachung')

const sha1 = (s: string) => createHash('sha1').update(s).digest('hex')
const EU = '.cache/eu-laender'
/** The PDF caches `landStations.ts` reads. */
const PDF_DIRS = [`${EU}/docs`, '.harness-cache/land-guard-docs', '.harness-cache/land-stations-docs', '.cache/laender-ohne-begutachtung/docs']
async function pagesOf(url: string): Promise<string[]> {
  const file = PDF_DIRS.map((d) => `${d}/${sha1(url)}.pdf`).find(existsSync)
  if (!file) throw new Error(`nicht im Cache: ${url}`)
  return pagesOfBytes(new Uint8Array(readFileSync(file)))
}

interface Scored { nr: string; whole: number; law: number | null; reverse: number | null }
interface Row { id: string; title: string; find: string; skipped?: string; scored?: Scored[]; pickWhole?: string | null; pickLaw?: string | null }

const list = JSON.parse(readFileSync(`${EU}/server/${sha1('/api/laender?gp=XXVIII&status=all')}.json`, 'utf8')) as LaenderResponse
const rows: Row[] = []
for (const item of list.items.filter((i) => i.land === 'sbg' && i.kind === 'gesetz')) {
  const file = `${EU}/server/${sha1(`/api/laender/sbg/${encodeURIComponent(item.id.slice(item.id.indexOf('-') + 1))}`)}.json`
  if (!existsSync(file)) continue
  const { draft } = JSON.parse(readFileSync(file, 'utf8')) as LandDraftDetail
  const stage = draft.stage
  if (!stage || stage === 'unknown' || stage.station !== 'bgbl' || stage.via !== 'suche' || !stage.detail || !draft.startedAt) continue
  const row: Row = { id: item.id, title: draft.title, find: stage.detail }
  rows.push(row)
  try {
    const source = draftSource(draft.documents, '', pagesOf)
    if (!source) { row.skipped = 'keine Entwurfsquelle'; continue }
    const read = await source.read()
    const own = shingles(lawText(read))
    if (own.size < MIN_SHINGLES) { row.skipped = 'Entwurf zu kurz'; continue }
    const reads = { complete: true }
    const found = await gesetzCandidates('sbg', draft.startedAt, stage.detail, read.text, reads)
    if (!found) { row.skipped = 'kein Datensatz im RIS'; continue }
    if (!reads.complete) { row.skipped = 'Kandidaten nicht vollständig im Cache'; continue }
    row.scored = []
    for (const rec of found.withVorlage) {
      const pages = await pagesOf(rec.vorlageUrl!)
      const units = landDraftUnits(pages)
      const theirs = units?.length ? shingles(lawText({ units, text: '' })) : null
      row.scored.push({ nr: rec.nr, whole: containedIn(own, shingles(pages.join(' '))), law: theirs ? containedIn(own, theirs) : null, reverse: theirs ? containedIn(theirs, own) : null })
    }
    row.pickWhole = pickByVorlage(row.scored.map((s) => ({ candidate: s.nr, share: s.whole })))
    row.pickLaw = pickByVorlage(row.scored.map((s) => ({ candidate: s.nr, share: s.law ?? s.whole })))
  } catch (err) {
    row.skipped = String(err).slice(0, 160)
  }
}

// --- Summary ----------------------------------------------------------------
const measured = rows.filter((r) => r.scored?.length && r.pickWhole)
const right = measured.map((r) => r.scored!.find((s) => s.nr === r.pickWhole)!)
const others = measured.flatMap((r) => r.scored!.filter((s) => s.nr !== r.pickWhole))
const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b)
const at = (xs: number[], p: number) => xs[Math.floor(p * (xs.length - 1))] ?? NaN
const range = (xs: number[]) => {
  const s = sorted(xs)
  return s.length ? `${s[0]!.toFixed(2)}–${s.at(-1)!.toFixed(2)}, Median ${at(s, 0.5).toFixed(2)}` : '—'
}
const lawShares = sorted(right.map((s) => s.law ?? s.whole))
const bands: [number, number][] = [[0.95, Infinity], [0.9, 0.95], [0.8, 0.9], [VORLAGE_CONTAINED, 0.8], [0, VORLAGE_CONTAINED]]
const lines = [
  `${rows.length} Salzburger Gesetze mit einem Fund der Titelsuche; gemessen ${measured.length}, übersprungen ${rows.filter((r) => r.skipped).length}, ohne Vorlage oder Entscheidung ${rows.length - measured.length - rows.filter((r) => r.skipped).length}`,
  `Richtige Vorlage, ganzes PDF (wie resolveGesetz): ${range(right.map((s) => s.whole))}`,
  `Richtige Vorlage, nur Gesetzestext: ${range(lawShares)}, unteres Viertel ${at(lawShares, 0.25).toFixed(2)}`,
  `  ${bands.map(([lo, hi]) => `${lo.toFixed(2)}${hi === Infinity ? '+' : `–${hi.toFixed(2)}`}: ${lawShares.filter((x) => x >= lo && x < hi).length}`).join(' · ')}`,
  `Umgekehrt, Vorlage im Entwurf: ${range(right.map((s) => s.reverse ?? NaN).filter((x) => !Number.isNaN(x)))}`,
  `Andere Kandidaten (${others.length} in ${measured.filter((r) => r.scored!.length > 1).length} Entwürfen): ganzes PDF ${range(others.map((s) => s.whole))}; Gesetzestext ${range(others.map((s) => s.law ?? s.whole))}`,
  `Wahl verschieden: ${rows.filter((r) => r.scored && r.pickWhole !== r.pickLaw).map((r) => `${r.id} (ganz ${r.pickWhole ?? '—'}, Gesetzestext ${r.pickLaw ?? '—'})`).join('; ') || 'keine'}`,
  ...rows.filter((r) => r.skipped).map((r) => `übersprungen ${r.id}: ${r.skipped}`),
]
console.log(lines.join('\n'))
if (out) writeFileSync(out, JSON.stringify(rows, null, 1))
