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
 *     … --from <answer without namedInRvAvailable> --counted-on <YYYY-MM-DD> --named-index-checked --write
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
 * readable (`chainCoverage` not `linked`), when the station map was not
 * (`stationsAvailable` not true), when the match of the Antrag routes did
 * not finish (`routesCheckedThrough` names a day), when the „genannt" index
 * was not read (`namedInRvAvailable` not true), when a row is of another
 * period or has no chain — a list answered while the station map was cold
 * carries none, and those rows must never be written as „Bisher keine
 * Regierungsvorlage" —, when a row at the Nationalrat has no Beschluss, and
 * when a row at the Bundesgesetzblatt is a treaty's.
 *
 * `--named-index-checked`: an answer saved before the list said it (the
 * field came on 17.12.2026) has no `namedInRvAvailable`, and is refused.
 * With this flag, and only for `--from` and only where the field is absent,
 * the caller states that the index was read when the answer was saved —
 * checked by hand, for instance by the rows' own `namedInRvCitation` where
 * the period has a named draft (GP XXVIII: 44/ME → 298 d.B.). A field that
 * says false is never overridden.
 *
 * The record is regenerated only on purpose; `tests/bedingungenStationen.test.ts`
 * fails when a number moves.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { todayIso } from '../../shared/utils/format'
import { STATION_CLASSES, STATION_CLASS_DE, stationenRecordOf, type StationenSource } from '../../shared/utils/bedingungenStationen'
import { argFlag, argPair } from '../lib/args'

const USAGE = 'Usage: pnpm corpus:bedingungen-stationen -- --gp <GP> (--base <site address> | --from <answer.json> --counted-on <YYYY-MM-DD> [--named-index-checked]) [--write]'
const OUT = join('shared', 'data', 'bedingungen-stationen.json')

const gp = argPair('gp')
const base = argPair('base')
const from = argPair('from')
const countedOnArg = argPair('counted-on')
const namedIndexChecked = argFlag('named-index-checked')
const today = todayIso()

function stop(message: string): never {
  console.error(message)
  process.exit(1)
}

if (!gp || !/^[IVXLC]+$/.test(gp) || Boolean(base) === Boolean(from)) stop(USAGE)
if (from && (!countedOnArg || !/^\d{4}-\d{2}-\d{2}$/.test(countedOnArg))) stop(`--from needs the day the answer was fetched.\n${USAGE}`)
if (countedOnArg && countedOnArg > today) stop(`--counted-on ${countedOnArg} is later than today (${today}).`)
if (base && countedOnArg) stop(`--counted-on goes with --from only; a run against --base counts today.\n${USAGE}`)
if (base && namedIndexChecked) stop(`--named-index-checked goes with --from only; the live list says it itself.\n${USAGE}`)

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
if (answer.namedInRvAvailable === undefined) {
  if (!from || !namedIndexChecked) stop('Not written: the answer does not say whether the „genannt“ index was read (namedInRvAvailable is absent). For an answer saved before the list said it, check it by hand and pass --named-index-checked.')
  answer.namedInRvAvailable = true
} else if (namedIndexChecked) {
  console.warn(`--named-index-checked ignored: the answer says namedInRvAvailable: ${answer.namedInRvAvailable}.`)
}

let record
try {
  record = stationenRecordOf(answer, from ? countedOnArg! : today)
} catch (e) {
  stop(`Not written: ${(e as Error).message}`)
}

console.log(`GP ${record.gp}, ${record.countedOn}: ${record.drafts} Ministerialentwürfe`)
for (const c of STATION_CLASSES) console.log(`  ${STATION_CLASS_DE[c].padEnd(56)} ${String(record.classes[c]).padStart(4)}`)
console.log(`  genannt:                                       ${record.namedInRv.join(', ') || '–'}`)
console.log(`  Bisher keine, Fristende in den letzten ${record.recentDays} Tagen: ${record.noVorlageRecent.length} (${record.noVorlageRecent.join(', ') || '–'})`)
console.log(`  Gesetz geworden über einen Antrag:             ${record.viaAntrag.length} (${record.viaAntrag.join(', ') || '–'})`)

if (argFlag('write')) {
  await writeFile(OUT, `${JSON.stringify(record, null, 1)}\n`)
  console.log(`Written: ${OUT}`)
}
