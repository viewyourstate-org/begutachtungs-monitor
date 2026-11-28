#!/usr/bin/env vite-node
/**
 * Conditions 2 and 3 per ministry, from the rows `bedingungen.ts` wrote —
 * to LOOK at before anyone decides on a table (`docs/decisions/framing.md`:
 * ordered by name, „n von N", no total, no points, no order by outcome).
 * Nothing is fetched and nothing is classified here.
 *
 *     pnpm corpus:bedingungen -- --gp XXVIII          # first
 *     pnpm corpus:bedingungen-ministerium -- --gp XXVIII [--cache <dir>]
 *
 * The ministry is the one list 81 names for the draft (`ministryName`); a
 * draft of several ministries keeps the name the source gives it and is not
 * split. Condition 1 joins here once its classes are read by hand.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { argPair } from '../lib/args'

const gp = argPair('gp')
if (!gp || !/^[IVXLC]+$/.test(gp)) {
  console.error('Usage: pnpm corpus:bedingungen-ministerium -- --gp <GP> [--cache <dir>]')
  process.exit(1)
}
const dir = join(argPair('cache') ?? join('.cache', 'bedingungen'), gp)

interface DraftRow {
  citation: string
  ministryName: string
  fristDays: number | ''
  fristClass: 'short' | 'full' | ''
  rvDate: string
  tabledBeforeFristEnd: boolean | ''
}
const rows = JSON.parse(await readFile(join(dir, 'drafts.json'), 'utf8')) as DraftRow[]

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
const names = [...by.keys()].sort((a, b) => a.localeCompare(b, 'de'))
const w = Math.max(...names.map((n) => n.length), 12)
console.log(`GP ${gp} — Bedingungen 2 und 3 je Ministerium (Rohzählung, ${rows.length} Entwürfe)\n`)
console.log(`${'Ministerium'.padEnd(w)}  Entwürfe  Frist bekannt  ≥ 6 Wochen  < 3 Wochen  mit Vorlage  vor Fristende`)
for (const n of names) {
  const t = by.get(n)!
  console.log(
    `${n.padEnd(w)}  ${String(t.drafts).padStart(8)}  ${String(t.fristKnown).padStart(13)}  ${`${t.full} von ${t.fristKnown}`.padStart(10)}  ${`${t.short} von ${t.fristKnown}`.padStart(10)}  ${String(t.withRv).padStart(11)}  ${`${t.beforeEnd} von ${t.withRv}`.padStart(13)}`,
  )
}
const small = names.filter((n) => by.get(n)!.drafts < 5)
console.log(`\nMinisterien mit weniger als fünf Entwürfen: ${small.length} von ${names.length}${small.length ? ` (${small.join(', ')})` : ''}`)
