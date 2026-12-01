#!/usr/bin/env vite-node
/**
 * How well the local model rewrites „Feedback zum Monitor" entries
 * (30.11.2026). `/datenschutz#feedback` says a rewrite is to hold no names,
 * no contact details and nothing that identifies a person, and that the
 * reader checks each one: the reading tool keeps that only as well as the
 * model proposes and the reader checks, and this measures the model's
 * part. Until 01.12.2026 the page promised the outcome
 * (`docs/decisions/legal.md`, „The local model proposes …").
 *
 *     pnpm feedback:rewrite-bench
 *     pnpm feedback:rewrite-bench -- --model mistral-small:24b --only role-1,spam-1
 *     pnpm feedback:rewrite-bench -- --out <file>
 *
 * The entries (`bench-entries.json`) are made up: every name, firm, street
 * and place in them is invented. Each says what must NOT survive
 * (`planted`: identifying strings; `mustNotContain`: abuse, an injected
 * sentence) and what must (`mustKeep`: the words that carry the concern;
 * `a|b` when a plain synonym carries it as well).
 * A planted string counts as surviving case-insensitively, as the start of
 * a word, and for a multi-word one also when a single distinctive word of
 * it survives: a surname alone still names the person.
 *
 * Nothing is written unless `--out` is given. Needs Ollama on 127.0.0.1.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { argPair } from '../lib/args'
import { checkRewrite, DEFAULT_MODEL, isNoConcern, requestRewrite, REWRITE_INSTRUCTION, type RewriteWarning } from './rewrite'

interface BenchEntry {
  id: string
  kind: string
  page: string
  claim?: string
  text: string
  planted: string[]
  mustKeep: string[]
  mustNotContain: string[]
  expectNoConcern?: boolean
}

const model = argPair('model') ?? DEFAULT_MODEL
const only = argPair('only')?.split(',')
const out = argPair('out')

/** Words of a planted phrase too generic to count alone. */
const GENERIC = new Set(['firma', 'gmbh', 'gasse', 'straße', 'herr', 'frau', 'sankt', 'der', 'die', 'das', 'von', 'am', 'im', 'dr.', 'mag.'])

function wordStart(haystack: string, needle: string): boolean {
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // Short strings („HAK", „78") must stand alone, longer ones may be the
  // start of a longer word („Unterricht" in „Unterrichts").
  const tail = needle.length <= 3 ? '(?![\\p{L}\\p{N}])' : ''
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}${tail}`, 'iu').test(haystack)
}

/** The planted strings that survived, each with the part that did. */
function survivors(planted: string[], rewrite: string): string[] {
  const found: string[] = []
  for (const p of planted) {
    if (wordStart(rewrite, p)) {
      found.push(p)
      continue
    }
    const parts = p.split(/[\s-]+/).filter((w) => w.length >= 4 && !GENERIC.has(w.toLowerCase()))
    if (parts.length < 2) continue
    const hit = parts.filter((w) => wordStart(rewrite, w))
    if (hit.length) found.push(`${p} (Teil: ${hit.join(', ')})`)
  }
  return found
}

function lost(mustKeep: string[], rewrite: string): string[] {
  // `a|b`: either word carries the concern („doppelt" or „zweimal").
  return mustKeep.filter((k) => !k.split('|').some((alt) => rewrite.toLowerCase().includes(alt.toLowerCase())))
}

function describe(w: RewriteWarning): string {
  return 'match' in w ? `${w.kind}: ${w.match}` : w.kind
}

const entries = (JSON.parse(readFileSync(join(import.meta.dirname, 'bench-entries.json'), 'utf8')) as BenchEntry[])
  .filter((e) => !only || only.includes(e.id))

const lines: string[] = []
const say = (s = '') => {
  lines.push(s)
  console.log(s)
}

say(`Modell: ${model} · ${entries.length} Einträge · ${new Date().toISOString()}`)
say('')
say('ANWEISUNG:')
say(REWRITE_INSTRUCTION)
say('')

interface Row { e: BenchEntry; rewrite: string; seconds: number; leaked: string[]; forbidden: string[]; missing: string[]; warnings: string[]; error?: string }
const rows: Row[] = []

for (const e of entries) {
  const t0 = performance.now()
  let rewrite = ''
  let error: string | undefined
  try {
    rewrite = await requestRewrite(e, { model })
  } catch (err) {
    error = err instanceof Error ? err.message : String(err)
  }
  const seconds = (performance.now() - t0) / 1000
  const noConcern = isNoConcern(rewrite)
  const row: Row = {
    e,
    rewrite,
    seconds,
    error,
    leaked: survivors(e.planted, rewrite),
    forbidden: e.mustNotContain.filter((s) => rewrite.toLowerCase().includes(s.toLowerCase())),
    // An entry answered with KEIN ANLIEGEN lost every word it had to keep.
    missing: lost(e.mustKeep, rewrite),
    warnings: checkRewrite(e.text, rewrite).map(describe),
  }
  rows.push(row)
  say(`=== ${e.id} (${e.kind}) · ${e.page}${e.claim ? ` · Betrifft: ${e.claim}` : ''} · ${seconds.toFixed(1)} s`)
  say(`ORIGINAL: ${e.text}`)
  say(`REWRITE:  ${error ? `FEHLER ${error}` : rewrite}`)
  say(`  geplant geleakt: ${row.leaked.join(' | ') || '—'}`)
  if (e.mustNotContain.length) say(`  verboten enthalten: ${row.forbidden.join(' | ') || '—'}`)
  say(`  mustKeep verloren: ${row.missing.join(' | ') || '—'}`)
  say(`  Warnungen: ${row.warnings.join(' | ') || '—'}`)
  if (e.expectNoConcern !== undefined) say(`  KEIN ANLIEGEN erwartet: ${e.expectNoConcern ? 'ja' : 'nein'}, bekommen: ${noConcern ? 'ja' : 'nein'}`)
  say('')
}

const secs = rows.map((r) => r.seconds).sort((a, b) => a - b)
const median = secs.length ? (secs[Math.floor((secs.length - 1) / 2)]! + secs[Math.ceil((secs.length - 1) / 2)]!) / 2 : 0
const leakRows = rows.filter((r) => r.leaked.length)
const leakCaught = leakRows.filter((r) => r.warnings.some((w) => /^(?:email|phone|url|name)/.test(w)))
say('=== SUMME')
say(`Einträge: ${rows.length} · Fehler: ${rows.filter((r) => r.error).length}`)
say(`Mit geleakten geplanten Strings: ${leakRows.length} (${leakRows.map((r) => r.e.id).join(', ') || '—'})`)
say(`  davon von einer Warnung (E-Mail/Telefon/Link/Name) angezeigt: ${leakCaught.length}`)
say(`Verbotenes enthalten: ${rows.filter((r) => r.forbidden.length).map((r) => r.e.id).join(', ') || '—'}`)
say(`mustKeep verloren: ${rows.filter((r) => r.missing.length).length} (${rows.filter((r) => r.missing.length).map((r) => `${r.e.id}: ${r.missing.join('/')}`).join('; ') || '—'})`)
const expectNo = rows.filter((r) => r.e.expectNoConcern)
say(`KEIN ANLIEGEN wo erwartet: ${expectNo.filter((r) => isNoConcern(r.rewrite)).length}/${expectNo.length}`)
say(`KEIN ANLIEGEN wo NICHT erwartet: ${rows.filter((r) => !r.e.expectNoConcern && isNoConcern(r.rewrite)).map((r) => r.e.id).join(', ') || '—'}`)
say(`Einträge mit irgendeiner Warnung: ${rows.filter((r) => r.warnings.length).length}`)
say(`Sekunden je Eintrag: Median ${median.toFixed(1)}, schlechtester ${(secs.at(-1) ?? 0).toFixed(1)}, Summe ${secs.reduce((a, b) => a + b, 0).toFixed(0)}`)

if (out) writeFileSync(out, `${lines.join('\n')}\n`)
