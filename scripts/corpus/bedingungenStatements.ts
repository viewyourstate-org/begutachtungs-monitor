#!/usr/bin/env vite-node
/**
 * When Parliament lists the Stellungnahmen to the drafts behind the counted
 * Vorlagen, against the day each Vorlage was tabled (01.12.2026): how many
 * are dated after it, and which Vorlagen were tabled before a single one was
 * listed.
 *
 *     pnpm corpus:bedingungen -- --gp XXVIII              # drafts.json, vorlagen.json
 *     pnpm corpus:bedingungen-statements -- --gp XXVIII [--cache <dir>]
 *     pnpm corpus:bedingungen-record -- --gp XXVIII --since 2025-03-03
 *
 * Writes `<cache>/<gp>/statements.json`: per draft the number of
 * Stellungnahmen per day, and the day they were read. NO NAME AND NO ROW IS
 * KEPT: list 142 names private persons, and this count needs dates alone.
 *
 * Its own day, not the record's `countedOn`: the Frist of a draft can end
 * after the rest was counted, and its last days bring most of what comes.
 *
 * The date is the one Parliament's list gives (column 5, else 4). It may lie
 * after the day somebody sent theirs, and a ministry may have received one
 * directly: nothing here says when a ministry knew of a Stellungnahme.
 *
 * Fails, and writes nothing, when the list is short of its own count, a row
 * belongs to another parent, or a draft's rows differ from the counter of
 * list 81: list 142 can under-deliver silently (`docs/api-exploration.md`).
 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseGermanDate, parseIsoDate } from '../../server/utils/parliament/dates'
import { dedupeDraftList } from '../../server/utils/parliament/draftList'
import { mapDraftRow } from '../../server/utils/parliament/list81'
import { statementRowMatchesParent } from '../../server/utils/parliament/list142'
import { checkListHeader } from '../../server/utils/parliament/listHeaders'
import { asString } from '../../server/utils/parliament/rowCells'
import { todayIso } from '../../shared/utils/format'
import { argPair } from '../lib/args'
import { PARLIAMENT as BASE, getJson } from '../lib/http'

const gp = argPair('gp')
if (!gp || !/^[IVXLC]+$/.test(gp)) {
  console.error('Usage: pnpm corpus:bedingungen-statements -- --gp <GP, e.g. XXVIII> [--cache <dir>]')
  process.exit(1)
}
const dir = join(argPair('cache') ?? join('.cache', 'bedingungen'), gp)
const http = { script: 'corpus/bedingungen-statements', attempts: 3, backoffMs: (n: number) => 500 * n, timeoutMs: 60_000 }

function fail(message: string): never {
  console.error(message)
  process.exit(1)
}

interface FilterList {
  count?: number
  header?: unknown
  rows?: unknown[][]
}
async function filterList(id: number, body: Record<string, unknown>): Promise<unknown[][]> {
  const list = await getJson<FilterList>(`${BASE}/Filter/api/filter/data/${id}?js=eval&showAll=true`, { ...http, method: 'POST', body })
  const rows = list.rows ?? []
  if (rows.length !== list.count) fail(`Liste ${id}: ${rows.length} Zeilen, gezählt ${list.count}`)
  // An empty answer carries no row to read a column from.
  const wrong = rows.length ? checkListHeader(id, list.header) : null
  if (wrong) fail(`Liste ${id}: ${wrong}`)
  return rows
}

const vorlagen = JSON.parse(await readFile(join(dir, 'vorlagen.json'), 'utf8')) as { linkedDrafts: string }[]
const draftRows = JSON.parse(await readFile(join(dir, 'drafts.json'), 'utf8')) as { inr: number; tabledBeforeFristEnd: boolean | '' }[]
const wanted = new Set(vorlagen.flatMap((v) => v.linkedDrafts.split(' | ').filter(Boolean)))
for (const d of draftRows) if (d.tabledBeforeFristEnd === true) wanted.add(`${d.inr}/ME ${gp}`)

const parsed = [...wanted].map((citation) => {
  const m = /^(\d+)\/ME ([IVXLC]+)$/.exec(citation)
  if (!m) fail(`Entwurf nicht lesbar: „${citation}"`)
  return { citation, inr: Number(m[1]), gp: m[2]! }
})

/* One read for the period, one per draft of an earlier one. */
const whole = await filterList(142, { BEZUG_GP_CODE: [gp], BEZUG_ITYP: ['ME'] })
const byParent = new Map<string, unknown[][]>()
for (const row of whole) {
  const parent = asString(row[18]).trim().replace(/\/+$/, '')
  byParent.set(parent, [...(byParent.get(parent) ?? []), row])
}

const counters = new Map<string, number>()
for (const period of new Set(parsed.map((d) => d.gp))) {
  const rows = (await filterList(81, { GP_CODE: [period] })).filter((r) => r[0] === period)
  for (const d of dedupeDraftList(rows.map(mapDraftRow))) counters.set(`${d.inr}/ME ${period}`, d.statementCount)
}

const drafts: Record<string, Record<string, number>> = {}
for (const d of parsed.sort((a, b) => a.gp.localeCompare(b.gp) || a.inr - b.inr)) {
  const rows = d.gp === gp
    ? byParent.get(`/gegenstand/${gp}/ME/${d.inr}`) ?? []
    : await filterList(142, { BEZUG_GP_CODE: [d.gp], BEZUG_ITYP: ['ME'], BEZUG_INR: [d.inr] })
  if (rows.length !== counters.get(d.citation)) fail(`${d.citation}: ${rows.length} Stellungnahmen in Liste 142, ${counters.get(d.citation) ?? 'keine Zahl'} in Liste 81`)
  const days: Record<string, number> = {}
  for (const row of rows) {
    if (!statementRowMatchesParent(row, d.gp, 'ME', d.inr)) fail(`${d.citation}: eine Zeile der Liste 142 gehört zu einem anderen Gegenstand`)
    const day = parseIsoDate(row[5]) ?? parseGermanDate(asString(row[4]))
    if (!day) fail(`${d.citation}: eine Stellungnahme ohne Datum`)
    days[day] = (days[day] ?? 0) + 1
  }
  drafts[d.citation] = Object.fromEntries(Object.entries(days).sort(([a], [b]) => a.localeCompare(b)))
}

await writeFile(join(dir, 'statements.json'), `${JSON.stringify({ gp, readOn: todayIso(), drafts }, null, 1)}\n`)
console.log(`${join(dir, 'statements.json')}: ${parsed.length} Entwürfe, gelesen am ${todayIso()}`)
