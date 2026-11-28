#!/usr/bin/env vite-node
/**
 * Conditions 1, 2 and 3 per ministry, from the rows `bedingungen.ts` wrote —
 * to LOOK at before anyone decides on a table (`docs/decisions/framing.md`:
 * ordered by name, „n von N", no total, no points, no order by outcome).
 * Nothing is fetched and nothing is classified here.
 *
 *     pnpm corpus:bedingungen -- --gp XXVIII          # first
 *     pnpm corpus:bedingungen-ministerium -- --gp XXVIII [--cache <dir>] [--since <YYYY-MM-DD>] [--classes <file>]
 *
 * The ministry is the one list 81 names for the draft (`ministryName`); a
 * draft of several ministries keeps the name the source gives it and is not
 * split.
 *
 * `--since` counts only the drafts that arrived on or after that day (the
 * caller names the cut, e.g. the day a government took office; no date is
 * fixed here), and says how many earlier ones were left out.
 *
 * Condition 1 (28.11.2026) is the second table: the classes read by hand
 * from `candidates.md`, in `<cache>/<gp>/classes.json` (or `--classes`), a
 * JSON array of `{ citation, class }` with class 1–5, joined to the Vorlagen
 * of `vorlagen.json`. A Vorlage counts when a draft of this period is linked
 * to it and, with `--since`, every such draft arrived on or after the cut.
 * Its row is its `ministries` exactly as written, so a Vorlage of several
 * ministries is one row under the joined name. Every Vorlage with a linked
 * draft that is left out is listed with its reason; nothing drops silently.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { argPair } from '../lib/args'

const USAGE = 'Usage: pnpm corpus:bedingungen-ministerium -- --gp <GP> [--cache <dir>] [--since <YYYY-MM-DD>] [--classes <file>]'
const gp = argPair('gp')
if (!gp || !/^[IVXLC]+$/.test(gp)) {
  console.error(USAGE)
  process.exit(1)
}
const since = argPair('since')
if (since !== null && !/^\d{4}-\d{2}-\d{2}$/.test(since)) {
  console.error(USAGE)
  process.exit(1)
}
const dir = join(argPair('cache') ?? join('.cache', 'bedingungen'), gp)
const classesFile = argPair('classes') ?? join(dir, 'classes.json')

interface DraftRow {
  citation: string
  ministryName: string
  arrivedAt: string
  fristDays: number | ''
  fristClass: 'short' | 'full' | ''
  rvDate: string
  tabledBeforeFristEnd: boolean | ''
}
const allRows = JSON.parse(await readFile(join(dir, 'drafts.json'), 'utf8')) as DraftRow[]
/* ISO dates compare as strings. A draft without a start date cannot be
 * shown to fall after the cut, so it is left out with the earlier ones. */
const inCut = (d: DraftRow) => since === null || (d.arrivedAt !== '' && d.arrivedAt >= since)
const rows = allRows.filter(inCut)

// --- conditions 2 and 3: per draft ------------------------------------------
interface Tally {
  drafts: number
  fristKnown: number
  full: number
  short: number
  withRv: number
  beforeEnd: number
}
const by = new Map<string, Tally>()
for (const r of rows) {
  const t = by.get(r.ministryName) ?? { drafts: 0, fristKnown: 0, full: 0, short: 0, withRv: 0, beforeEnd: 0 }
  t.drafts++
  if (r.fristDays !== '' && r.fristDays >= 1) t.fristKnown++
  if (r.fristClass === 'full') t.full++
  if (r.fristClass === 'short') t.short++
  if (r.tabledBeforeFristEnd !== '') t.withRv++
  if (r.tabledBeforeFristEnd === true) t.beforeEnd++
  by.set(r.ministryName, t)
}

/* Ordered by name, never by a result. */
const byName = (a: string, b: string) => a.localeCompare(b, 'de')
const names = [...by.keys()].sort(byName)
const w = Math.max(...names.map((n) => n.length), 12)
const cut = since === null ? `${rows.length} Entwürfe` : `${rows.length} Entwürfe ab ${since}; ${allRows.length - rows.length} frühere nicht gezählt`
console.log(`GP ${gp} — Bedingungen 2 und 3 je Ministerium (Rohzählung, ${cut})\n`)
console.log(`${'Ministerium'.padEnd(w)}  Entwürfe  Frist bekannt  ≥ 6 Wochen  < 3 Wochen  mit Vorlage  vor Fristende`)
for (const n of names) {
  const t = by.get(n)!
  console.log(
    `${n.padEnd(w)}  ${String(t.drafts).padStart(8)}  ${String(t.fristKnown).padStart(13)}  ${`${t.full} von ${t.fristKnown}`.padStart(10)}  ${`${t.short} von ${t.fristKnown}`.padStart(10)}  ${String(t.withRv).padStart(11)}  ${`${t.beforeEnd} von ${t.withRv}`.padStart(13)}`,
  )
}
const small = names.filter((n) => by.get(n)!.drafts < 5)
console.log(`\nMinisterien mit weniger als fünf Entwürfen: ${small.length} von ${names.length}${small.length ? ` (${small.join(', ')})` : ''}`)

// --- condition 1: per Vorlage, from the classes read by hand ----------------
console.log('')
let classesRaw: string
try {
  classesRaw = await readFile(classesFile, 'utf8')
} catch {
  console.log(`Bedingung 1: keine Klassen unter ${classesFile} – nicht gezählt.`)
  process.exit(0)
}
const classOf = new Map<string, number>()
for (const c of JSON.parse(classesRaw) as { citation: string; class: number }[]) classOf.set(c.citation, c.class)

interface VorlageRow {
  citation: string
  linkedDrafts: string
  draftGps: string
  ministries: string
}
const vorlagen = JSON.parse(await readFile(join(dir, 'vorlagen.json'), 'utf8')) as VorlageRow[]
/* „12/ME XXVIII" in `linkedDrafts` is „12/ME" in drafts.json. */
const draftByCitation = new Map(allRows.map((d) => [d.citation, d]))
const split = (s: string) => s.split(' | ').filter((x) => x !== '')

const CLASSES = [1, 2, 3, 4, 5] as const
const perMinistry = new Map<string, number[]>()
const leftOut: string[] = []
let withoutDraft = 0
for (const v of vorlagen) {
  const linked = split(v.linkedDrafts)
  if (!linked.length) {
    withoutDraft++
    continue
  }
  if (!split(v.draftGps).includes(gp)) {
    leftOut.push(`${v.citation}: Entwurf aus einer anderen Periode (${v.linkedDrafts})`)
    continue
  }
  if (since !== null) {
    /* Every linked draft of this period must fall inside the cut: a Vorlage
     * that carries an earlier draft is not this cut's work alone. A draft
     * missing from drafts.json cannot be dated and counts as outside. */
    const own = linked.filter((c) => c.split(/\s+/).pop() === gp)
    if (!own.every((c) => {
      const d = draftByCitation.get(c.split(/\s+/)[0]!)
      return d !== undefined && inCut(d)
    })) {
      leftOut.push(`${v.citation}: Entwurf vor dem ${since} (${v.linkedDrafts})`)
      continue
    }
  }
  const k = classOf.get(v.citation)
  if (k === undefined || !(CLASSES as readonly number[]).includes(k)) {
    leftOut.push(`${v.citation}: keine Klasse in ${classesFile}`)
    continue
  }
  const t = perMinistry.get(v.ministries) ?? [0, 0, 0, 0, 0]
  t[k - 1]!++
  perMinistry.set(v.ministries, t)
}

/* Ordered by name, never by a result; no total row. */
const vNames = [...perMinistry.keys()].sort(byName)
const label = (n: string) => n || '(ohne Ministerium)'
/* A Vorlage of many ministries has a name of several hundred characters
 * (129 d.B. XXVIII: eleven). Such a name stands on a line of its own, so the
 * columns of the other rows stay readable. */
const NAME_MAX = 110
const vw = Math.max(...vNames.map((n) => Math.min(label(n).length, NAME_MAX)), 12)
const counted = [...perMinistry.values()].reduce((s, t) => s + t.reduce((a, b) => a + b, 0), 0)
console.log(`GP ${gp} — Bedingung 1 je Ministerium (Rohzählung, ${counted} Regierungsvorlagen${since === null ? '' : ` mit Entwürfen ab ${since}`})`)
console.log('Maßstab: Entschließung 200/E XXV. GP, Punkt 2e.\n')
console.log(`${'Ministerium'.padEnd(vw)}  Vorlagen (N)  ${CLASSES.map((c) => `Klasse ${c}`.padStart(10)).join('  ')}`)
for (const n of vNames) {
  const t = perMinistry.get(n)!
  const total = t.reduce((a, b) => a + b, 0)
  const cells = `${String(total).padStart(12)}  ${t.map((x) => `${x} von ${total}`.padStart(10)).join('  ')}`
  if (label(n).length > NAME_MAX) console.log(`${label(n)}\n${''.padEnd(vw)}  ${cells}`)
  else console.log(`${label(n).padEnd(vw)}  ${cells}`)
}
console.log('\nKlasse 1: sagt im Ganzen, welchen Anregungen aus der Begutachtung gefolgt wurde · 2: sagt es bei einzelnen Bestimmungen · 3: erwähnt die Begutachtung, ohne zu sagen, was übernommen wurde · 4: sagt nichts · 5: nicht lesbar')
console.log(`\nRegierungsvorlagen ohne verknüpften Entwurf (außerhalb der Tabelle): ${withoutDraft}`)
console.log(`\nNicht in der Tabelle: ${leftOut.length}`)
for (const line of leftOut) console.log(`  ${line}`)
