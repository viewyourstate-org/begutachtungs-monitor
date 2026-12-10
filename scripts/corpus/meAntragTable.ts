#!/usr/bin/env vite-node
/**
 * Writes `shared/utils/antragPathTable.ts` — the Ministerialentwürfe whose
 * Gesetzestext came to the Nationalrat as an Initiativantrag and not as a
 * Regierungsvorlage (30.09.2026).
 *
 * Usage:   npx vite-node scripts/corpus/meAntragTable.ts [cacheDir] XXVI XXVII XXVIII
 *          (reads `<cacheDir>/<GP>-me-antrag.json` and the Gesetzestexte
 *           `corpus/meAntragJoin.ts` left in `<cacheDir>/<GP>/text/`; the
 *           default cacheDir is `.cache/begutachtung-skipped`)
 *
 * WHY A HAND-RUN TABLE and not a live join: the join reads the Gesetzestext
 * of every draft, every Antrag and every Vorlage of a period — 700 to 1.100
 * documents. No page may depend on that while somebody waits, and nothing a
 * visitor does should trigger it (`app/utils/outcomes.ts` states the rule).
 * The table moves when a period closes or a new Antrag arrives; re-run both
 * scripts then, like `rvLatency.ts` for the base rates. A draft the table
 * does not name says what it said before — „bisher keine Regierungsvorlage".
 * Since 04.12.2026 the running period is matched live on top of this table
 * (`server/utils/parliament/routePathsService.ts`), with the formulae this
 * script writes; the table is its floor, the closed periods' whole answer,
 * and the day it names is what the page says where the live match did not
 * finish (`motionCheckDe`).
 *
 * TO REFRESH (04.12.2026): the lists and the detail records are cached for
 * good, so delete every `<cacheDir>/<GP>/*.json` first and keep only
 * `<GP>/text/`. On 04.12.2026 a run on the September lists saw none of the
 * autumn's Anträge, 1162/A among them; on 05.12.2026 drafts' records kept
 * from earlier runs hid 18 of GP XXVIII's 127 documented pairs, a draft's
 * record naming its Regierungsvorlage only once that is filed. Then, per period,
 * `begutachtungSkipped.ts`, `meAntragJoin.ts`, and this script over all
 * three periods; read the join's calibration lines before the table. Then
 * `antragWording.ts` over the same texts (13.12.2026): what the list of laws
 * without a Begutachtung may release for an Antrag rests on it.
 *
 * WHAT GOES IN: only the hits `meAntragJoin.ts` calls „belegt" (containment
 * ≥ 0,55, read off a gap in the data, and a passage of 50 words both share;
 * on 05.12.2026 over the three periods 20 of 107.390 false pairs reached
 * 0,25 — Novellen to laws passed every year, read as a doubt — and one
 * would have read as a route, 287/ME against 891 d.B. XXVII, an
 * IFI-Beitragsgesetz against another), and only for drafts WITHOUT any
 * Regierungsvorlage. A draft with a Vorlage keeps the documented chain; that
 * the same text also went as an Antrag (XXVII/171, 240, 259/ME) is a finding,
 * but not for the station.
 *
 * TWO SHARES, because containment alone does not say which way round. It is
 * the share of the SHORTER text found in the longer one — 72/A (570 words)
 * sits to 77 % in 6/ME (11.934 words), while 159/ME (198 words) sits to 97 %
 * in the Gewaltschutzgesetz 2019 (12.393 words). The page has to say
 * different things about those two, so both directions are derived here from
 * containment and Jaccard on the same filtered shingles:
 *
 *   shared = C · min,  J = shared / (a + b − shared)
 *   ⇒ max / min = C · (1/J + 1) − 1,  and the larger text's share = C / that
 *
 * Which side is the shorter one is read off the word counts of the cached
 * texts.
 *
 * AND A SECOND EXPORT, `ANTRAG_PARTIAL` (09.11.2026): every Antrag whose hit
 * stays BELOW the „belegt" step (`strong: false`, containment from 0,25) —
 * a part of a consulted draft's text stands in it. It carries no claim in
 * either direction; the list of laws without a Begutachtung reads it as a
 * doubt and says nothing about such a law (`server/utils/ris/skippedLaws.ts`).
 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { MeAntragReport } from '../lib/skippedReport'

const args = process.argv.slice(2)
const cacheDir = args[0] && !/^[IVXLC]+$/.test(args[0]) ? args.shift()! : join('.cache', 'begutachtung-skipped')
const gps = args.length ? args : ['XXVI', 'XXVII', 'XXVIII']
const OUT = join('shared', 'utils', 'antragPathTable.ts')

const words = async (file: string): Promise<number | null> => {
  try {
    return (await readFile(file, 'utf8')).split(' ').length
  } catch {
    return null
  }
}
const round2 = (x: number): number => Math.round(x * 100) / 100
/** A single-quoted TS string literal — the repo's lint style. */
const lit = (x: string): string => `'${x.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`

const blocks: string[] = []
const measured: string[] = []
const partial: string[] = []
for (const gp of gps) {
  const report = JSON.parse(await readFile(join(cacheDir, `${gp}-me-antrag.json`), 'utf8')) as MeAntragReport & {
    hits: (MeAntragReport['hits'][number])[]
  }
  measured.push(`  ${gp}: '${report.measuredAt}',`)
  const weak = new Set(report.hits.filter((h) => !h.strong).map((h) => Number(h.inr)))
  /* A motion that carries several drafts is the route of each (`alsoCarries`,
   * 05.12.2026). A draft two motions carry gets the one that carries more of
   * it, and the other is a doubt, as on the server (`matchRoutes`). */
  const byDraft = new Map<string, { motion: number; draftShare: number; row: string }>()
  const carried = report.hits.flatMap((h) => [h, ...(h.alsoCarries ?? []).map((x) => ({ ...h, ...x, strong: true }))])
  for (const h of carried) {
    if (!h.strong || h.meBecameRv) continue
    const wa = await words(join(cacheDir, gp, 'text', `A-${h.inr}.txt`))
    const wm = await words(join(cacheDir, gp, 'text', `ME-${h.meInr}.txt`))
    if (wa === null || wm === null) throw new Error(`${gp}: Text fehlt für ${h.citation} oder ${h.meInr}/ME — erst meAntragJoin.ts laufen lassen`)
    const ratio = h.score * (1 / h.jaccard + 1) - 1
    const larger = h.score / ratio
    const antragShorter = wa <= wm
    const motionShare = round2(antragShorter ? h.score : larger)
    const draftShare = round2(antragShorter ? larger : h.score)
    const bgbl = /^I\s+(\d+)\/(\d{4})$/.exec(h.bgbl.trim())
    if (!bgbl) throw new Error(`${gp}: unerwartete BGBl-Angabe „${h.bgbl}" bei ${h.citation}`)
    const row =
      `    ${h.meInr}: { motion: { citation: ${lit(h.citation)}, inr: ${h.inr}, title: ${lit(h.title)}, ` +
      `einlangen: '${h.einlangen}', bgblNumber: 'Bundesgesetzblatt I Nr. ${bgbl[1]}/${bgbl[2]}' }, ` +
      `draftShare: ${draftShare}, motionShare: ${motionShare}, duringFrist: ${h.fristOffen} },`
    const held = byDraft.get(h.meInr)
    if (held && held.draftShare >= draftShare) {
      weak.add(Number(h.inr))
      continue
    }
    if (held) weak.add(held.motion)
    byDraft.set(h.meInr, { motion: Number(h.inr), draftShare, row })
  }
  // A motion that is some draft's route is no doubt, though it lost another draft.
  const routes = new Set([...byDraft.values()].map((v) => v.motion))
  partial.push(`  ${gp}: [${[...weak].filter((inr) => !routes.has(inr)).sort((a, b) => a - b).join(', ')}],`)
  const rows = [...byDraft.values()].map((v) => v.row)
  blocks.push(`  ${gp}: {\n${rows.join('\n')}\n  },`)
  console.error(`${gp}: ${rows.length} Entwürfe ohne Regierungsvorlage mit belegtem Initiativantrag`)
}

await writeFile(OUT, `/**
 * GENERATED by \`scripts/corpus/meAntragTable.ts\` — do not edit by hand;
 * re-run it (and \`corpus/meAntragJoin.ts\` before it) when a period closes.
 * What the numbers mean and why this is a table: \`motionPath.ts\`.
 */
import type { MotionPath } from '../types'

export const ANTRAG_PATHS_MEASURED: Readonly<Record<string, string>> = {
${measured.join('\n')}
}

export const ANTRAG_PATHS: Readonly<Record<string, Readonly<Record<number, MotionPath>>>> = {
${blocks.join('\n')}
}

/**
 * The Anträge, keyed by THEIR period, in which a part of a consulted
 * draft's text stands — a hit below the „belegt" step of \`meAntragJoin.ts\`
 * (containment from 0,25, below „belegt"). No claim in either direction: not that the Antrag
 * continues the draft, not that it does not. Read as a doubt by the list of
 * laws without a Begutachtung, which says nothing about such a law.
 */
export const ANTRAG_PARTIAL: Readonly<Record<string, readonly number[]>> = {
${partial.join('\n')}
}
`)
console.error(`Geschrieben: ${OUT}`)

/* The formulae every Gesetzestext shares, as the join filtered them, for the
 * server's live match (`routePathsService.ts`, 04.12.2026): one list over
 * the periods, since the current period's own grows with every document. */
const FORMULAE_OUT = join('shared', 'data', 'law-text-formulae.json')
const formulae = new Set<number>()
for (const gp of gps) {
  for (const h of JSON.parse(await readFile(join(cacheDir, `${gp}-formulae.json`), 'utf8')) as number[]) formulae.add(h)
}
await writeFile(FORMULAE_OUT, `${JSON.stringify([...formulae].sort((a, b) => a - b))}\n`)
console.error(`Geschrieben: ${FORMULAE_OUT} (${formulae.size} Schindeln)`)
