#!/usr/bin/env vite-node
/**
 * What became of the period's Ministerialentwürfe, on one day (17.12.2026):
 * the record `shared/data/bedingungen-stationen.json` that `/zahlen`'s
 * section „Was aus den Entwürfen wurde" lays out
 * (`shared/utils/bedingungenStationen.ts`).
 *
 *     pnpm corpus:bedingungen-stationen -- --gp XXVIII --base <site address>            # print, write nothing
 *     pnpm corpus:bedingungen-stationen -- --gp XXVIII --base <site address> --write    # and write the record
 *     pnpm corpus:bedingungen-stationen -- --gp XXVIII --from <saved answer.json> --counted-on <YYYY-MM-DD> --write
 *
 * FROM THE SITE'S OWN LIST, NOT FROM THE SOURCES. It reads one answer of
 * `/api/drafts?gp=<GP>`, the list a reader sees, so the count is the rows'
 * stations exactly as the site shows them that day, by the production code
 * that decides them (`server/utils/parliament/stationMap.ts`). The address
 * is the caller's (`--base`): a copy of the site counts its own list, and
 * no host name stands in code. `--from` reads an answer saved before, with
 * the day it was fetched (`--counted-on`); a run against `--base` counts
 * today.
 *
 * It stops rather than write a count that hides a gap
 * (`stationenRecordOf`): when the period's links to the Vorlagen are not
 * readable (`chainCoverage` not `linked`), when the answer holds fewer rows
 * than its `total`, when a row is of another period, and when any row has
 * no chain — a list answered while the station map was cold carries none,
 * and those rows must never be written as „Bisher keine Regierungsvorlage".
 *
 * The record is regenerated only on purpose; `tests/bedingungenStationen.test.ts`
 * fails when a number moves.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { todayIso } from '../../shared/utils/format'
import { STATION_CLASSES, STATION_CLASS_DE, stationenRecordOf, type StationenSource } from '../../shared/utils/bedingungenStationen'
import { argFlag, argPair } from '../lib/args'

const USAGE = 'Usage: pnpm corpus:bedingungen-stationen -- --gp <GP> (--base <site address> | --from <answer.json> --counted-on <YYYY-MM-DD>) [--write]'
const OUT = join('shared', 'data', 'bedingungen-stationen.json')

const gp = argPair('gp')
const base = argPair('base')
const from = argPair('from')
const countedOnArg = argPair('counted-on')
const today = todayIso()

function stop(message: string): never {
  console.error(message)
  process.exit(1)
}

if (!gp || !/^[IVXLC]+$/.test(gp) || Boolean(base) === Boolean(from)) stop(USAGE)
if (from && (!countedOnArg || !/^\d{4}-\d{2}-\d{2}$/.test(countedOnArg))) stop(`--from needs the day the answer was fetched.\n${USAGE}`)
if (countedOnArg && countedOnArg > today) stop(`--counted-on ${countedOnArg} is later than today (${today}).`)
if (base && countedOnArg) stop(`--counted-on goes with --from only; a run against --base counts today.\n${USAGE}`)

async function readAnswer(): Promise<StationenSource> {
  if (from) return JSON.parse(await readFile(from, 'utf8')) as StationenSource
  // Relative to the base's own path: a copy of the site need not sit at the root.
  const url = new URL(`api/drafts?gp=${encodeURIComponent(gp!)}`, base!.endsWith('/') ? base! : `${base}/`)
  const res = await fetch(url, { signal: AbortSignal.timeout(120_000) })
  if (!res.ok) stop(`${url}: HTTP ${res.status}`)
  return (await res.json()) as StationenSource
}

const answer = await readAnswer()
if (answer.gp !== gp) stop(`The answer is of GP ${answer.gp}, not ${gp}.`)

let record
try {
  record = stationenRecordOf(answer, from ? countedOnArg! : today)
} catch (e) {
  stop(`Not written: ${(e as Error).message}`)
}

console.log(`GP ${record.gp}, ${record.countedOn}: ${record.drafts} Ministerialentwürfe`)
for (const c of STATION_CLASSES) console.log(`  ${STATION_CLASS_DE[c].padEnd(32)} ${String(record.classes[c]).padStart(4)}`)
console.log(`  davon in der Vorlage eines anderen Entwurfs genannt: ${record.namedInRv.length} (${record.namedInRv.join(', ') || '–'})`)
console.log(`  davon über einen Antrag Gesetz geworden:            ${record.viaAntrag.length} (${record.viaAntrag.join(', ') || '–'})`)

if (argFlag('write')) {
  await writeFile(OUT, `${JSON.stringify(record, null, 1)}\n`)
  console.log(`Written: ${OUT}`)
}
