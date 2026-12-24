#!/usr/bin/env vite-node
/**
 * The count of the monitor's own lists of the Länder (03.12.2026):
 * `shared/data/datenlage.json`, the dated record the figures at the cells of
 * `/datenlage` read (`shared/utils/datenlage.ts`) and `tests/datenlageRecord.test.ts`
 * holds the hand-kept states of that module against. It fetches nothing; it
 * counts saved answers of the site's own `/api/laender`:
 *
 *     # four requests to the site's own /api/laender, one at a time, saved as
 *     #   running.json      /api/laender
 *     #   gp-XXVI.json      /api/laender?gp=XXVI&status=all   (one per period)
 *     pnpm corpus:datenlage -- --responses <dir> --gps XXVI,XXVII,XXVIII --date 2026-12-03 [--out <file>] [--todo]
 *
 * The answers are fetched separately, never by this script, and from a
 * production build of the site: whether a draft's Kundmachung or Vorlage
 * was found is a join, and figures about joins are measured on a
 * production build with cold caches, never on the dev server
 * (`docs/decisions/measuring.md`). The answers carry titles; they stay
 * where they were saved and are never committed. The record holds counts
 * only.
 *
 * WHY A RECORD AND NOT THE LIVE LIST. The states of `/datenlage` are kept by
 * hand, with a day. A count that runs on every request would change under
 * them unseen; a dated record changes only on purpose, its diff is read
 * before it is committed, and the test says which state a new count
 * contradicts. The record names the day of the answers and no commit: what
 * it counts is the live site's lists on that day, not this checkout, and a
 * record committed with its script could only name the parent commit.
 *
 * THE DEFINITIONS ARE THE SHIPPED ONES (`scripts/lib/datenlageCount.ts`):
 *  - a row is one draft, de-duplicated by Land and id; of two copies the
 *    one that carries `stage` is kept (the running list does not follow a
 *    draft past its Begutachtung, the period's list does);
 *  - open, closed and neither are the list's: `active` as the answer
 *    decided it, `fristUnknown` where the monitor can read no Frist;
 *  - the Frist: rows with `startedAt`, with `deadline`, and with an end the
 *    monitor reckoned from the Land's letter (`deadlineFrom`);
 *  - the Kundmachung found is `stage.station === 'bgbl'`, found by the
 *    monitor's own search `stage.via === 'suche'`, with more than one
 *    candidate `stage.unique === false`, from the Land's own record without
 *    `via`; a search that left none says why in `lgblSearch`;
 *  - the furthest station is `stage.station`, the monitor's join
 *    `stage.joined`; no `stage` at all means the monitor does not follow the
 *    Land past the Begutachtung, `null` that nothing came yet;
 *  - a Textgegenüberstellung is a document `isDraftTgu` takes for one, the
 *    function the Land's page reads it with (`landTguService.ts`).
 *
 * A Land one answer could not read is `{ read: false }` with no counts:
 * never a zero for it.
 *
 * It prints the corpus requested beside the corpus reached (rows per answer,
 * rows after de-duplication, per Land), and stops, naming the reason, when
 * an answer is missing or unreadable, or the day is malformed or later than
 * today.
 *
 * `--todo` writes nothing and prints a working list to the terminal: the
 * cells whose gap is the monitor's, the cells whose gap is the source's,
 * and the links the monitor makes itself with their counts. In the page's
 * order (levels, alphabet, steps): no ranking, no score.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { LaenderResponse } from '../../shared/types'
import { todayIso } from '../../shared/utils/format'
import { GP_RE } from '../../shared/utils/gp'
import { LAND_CODES } from '../../shared/utils/laender'
import { argFlag, argPair } from '../lib/args'
import { datenlageCount, dedupeRows, formatDatenlageRecord, unreadLands, type DatenlageAnswer } from '../lib/datenlageCount'

const USAGE = 'Usage: pnpm corpus:datenlage -- --responses <dir> --gps <GP,GP,…> --date <YYYY-MM-DD> [--out <file>] [--todo]'

function fail(message: string): never {
  console.error(message)
  process.exit(1)
}

const dir = argPair('responses')
const gpsArg = argPair('gps')
const date = argPair('date')
const out = argPair('out') ?? join('shared', 'data', 'datenlage.json')
const todo = argFlag('todo')

if (!dir || !gpsArg || !date) fail(USAGE)
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(`--date ${date}: kein Tag der Form YYYY-MM-DD`)
const today = todayIso()
if (date > today) fail(`--date ${date} liegt nach heute (${today}): der Tag, an dem die Antworten abgerufen wurden, kann nicht in der Zukunft liegen`)
const gps = gpsArg.split(',').map((g) => g.trim()).filter(Boolean)
for (const gp of gps) if (!GP_RE.test(gp)) fail(`--gps: „${gp}" ist keine Gesetzgebungsperiode`)
if (!gps.length) fail(USAGE)

/* The answers the record is made of: the running list and one per period. */
const requested = [
  { file: 'running.json', query: '/api/laender' },
  ...gps.map((gp) => ({ file: `gp-${gp}.json`, query: `/api/laender?gp=${gp}&status=all` })),
]

const answers: DatenlageAnswer[] = []
for (const { file, query } of requested) {
  const path = join(dir, file)
  let raw: string
  try {
    raw = await readFile(path, 'utf8')
  } catch {
    fail(`Antwort fehlt: ${path} (${query})`)
  }
  let response: LaenderResponse
  try {
    response = JSON.parse(raw) as LaenderResponse
  } catch {
    fail(`Antwort nicht lesbar: ${path} ist kein JSON`)
  }
  if (!Array.isArray(response.items) || !Array.isArray(response.sources)) fail(`Antwort nicht lesbar: ${path} hat nicht die Form von /api/laender`)
  const gp = /^gp-(.+)\.json$/.exec(file)?.[1]
  if (gp && response.gp !== gp) fail(`${path} gilt für GP ${response.gp ?? '–'}, nicht ${gp}`)
  answers.push({ query, response })
}

// --- the corpus requested beside the corpus reached ----------------------------

const rows = dedupeRows(answers)
const unread = unreadLands(answers)
console.log(`Angefragt: ${requested.length} Antworten (laufende Liste, GP ${gps.join(', ')}), abgerufen am ${date}`)
for (const a of answers) {
  const per = LAND_CODES.map((l) => `${l} ${a.response.items.filter((r) => r.land === l).length}`).join(', ')
  const notOk = a.response.sources.filter((s) => s.state !== 'ok').map((s) => s.land)
  /* A period's answer names the drafts a Land publishes that no period can hold (`undated`): requested, never reached. */
  const undated = Object.entries(a.response.undated ?? {}).map(([l, k]) => `${l} ${k}`)
  console.log(`  ${a.query}: ${a.response.items.length} Zeilen (${per})${notOk.length ? `; nicht gelesen: ${notOk.join(', ')}` : ''}${undated.length ? `; in keinem Zeitraum: ${undated.join(', ')}` : ''}`)
}
console.log(`Erreicht: ${rows.length} Zeilen nach Entdoppelung (${LAND_CODES.map((l) => `${l} ${unread.has(l) ? 'nicht gelesen' : rows.filter((r) => r.land === l).length}`).join(', ')})`)
for (const [land, queries] of unread) console.log(`  ${land}: nicht gezählt, nicht gelesen in ${queries.join(', ')}`)

const record = datenlageCount(answers, { date, gps })

// --- the working list ----------------------------------------------------------

if (todo) {
  const { DATENLAGE_SOURCES, DATENLAGE_STEPS } = await import('../../shared/utils/datenlage')
  const { datenlageCellLabel, datenlageCellMonitor, datenlageCellRest } = await import('../../shared/utils/datenlageCell')
  const { datenlageLinkFigures } = await import('../../shared/utils/datenlageFigures')
  // Each cell answers for the source and for the monitor apart since 04.12.2026, so a cell
  // can stand in both lists (Burgenland's Textgegenüberstellung).
  const cells = (gap: (cell: import('../../shared/utils/datenlageCell').DatenlageCell) => boolean) =>
    DATENLAGE_SOURCES.flatMap((source) =>
      DATENLAGE_STEPS.flatMap((step) => {
        const cell = source.cells[step.key]
        return gap(cell) ? [`  ${source.name} · ${step.label}: ${datenlageCellLabel(cell)}${datenlageCellRest(cell)}`] : []
      }),
    )
  console.log('\nLücken des Monitors (der Monitor liest einen Teil davon, der Monitor liest es nicht):')
  for (const line of cells((c) => datenlageCellMonitor(c) === 'part' || datenlageCellMonitor(c) === 'none')) console.log(line)
  console.log('\nLücken der Quelle (teilweise veröffentlicht, nicht veröffentlicht, für Programme gesperrt):')
  for (const line of cells((c) => c.source === 'partial' || c.source === 'none' || c.source === 'closed')) console.log(line)
  // The links with their counts, from the figures at their cells (the table „Was der Monitor
  // selbst erschließt" until 04.12.2026): the cell's words say how, the figure how often.
  console.log(`\nWas der Monitor selbst erschließt (Zählung vom ${date}):`)
  for (const f of datenlageLinkFigures(record)) {
    const source = DATENLAGE_SOURCES.find((s) => s.key === f.source)!
    const step = DATENLAGE_STEPS.find((s) => s.key === f.step)!
    console.log(`  ${source.name} · ${step.label}${datenlageCellRest(source.cells[f.step])}: ${f.text} ${f.population}, ${f.date}`)
  }
  process.exit(0)
}

await writeFile(out, formatDatenlageRecord(record))
console.log(`${out}: abgerufen am ${record.date}, ${record.rows} Zeilen`)
