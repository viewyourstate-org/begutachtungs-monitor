#!/usr/bin/env node
// What a branch changed, which decision areas govern it, and the added lines
// that a pattern can already hold against a rule. Read-only: it runs git and
// reads files, and writes nothing.
//
//   node .claude/skills/branch-review/scripts/scope.mjs [--base <ref>]
//
// The base defaults to the merge base with `main`. The changes are the
// branch's commits plus the working tree (tracked and untracked), because a
// review at the end of a branch often runs before the last commit.
//
// The hints come from scripts/lib/houseRules.ts, the list `pnpm check:rules`
// enforces. A hit of an enforced rule will fail the tests; any other hit is a
// lead, not a finding, and is judged.

import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, matchesGlob } from 'node:path'
import { HOUSE_RULES, lineBreaks, ruleCovers } from '../../../../scripts/lib/houseRules.ts'

const args = process.argv.slice(2)
const baseArg = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'main'

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
const lines = (s) => s.split('\n').filter(Boolean)

const root = git('rev-parse', '--show-toplevel').trim()
process.chdir(root)
const base = git('merge-base', baseArg, 'HEAD').trim()

// --- Changed files -----------------------------------------------------------

/** @type {Map<string, Set<string>>} path → where the change stands */
const changed = new Map()
const mark = (path, where) => changed.set(path, (changed.get(path) ?? new Set()).add(where))

const renames = []
for (const row of lines(git('diff', '--name-status', '-M', `${base}...HEAD`))) {
  const [status, ...paths] = row.split('\t')
  if (status.startsWith('R')) renames.push(`${paths[0]} → ${paths[1]}`)
  mark(paths.at(-1), status.startsWith('D') ? 'deleted (committed)' : 'committed')
}
for (const row of lines(git('diff', '--name-status', '-M', 'HEAD'))) {
  const [status, ...paths] = row.split('\t')
  if (status.startsWith('R')) renames.push(`${paths[0]} → ${paths[1]}`)
  mark(paths.at(-1), status.startsWith('D') ? 'deleted (uncommitted)' : 'uncommitted')
}
const untracked = lines(git('ls-files', '--others', '--exclude-standard'))
for (const path of untracked) mark(path, 'untracked')

// --- Decision areas ----------------------------------------------------------

function rulePaths(file) {
  const text = readFileSync(file, 'utf8')
  const front = text.match(/^---\n([\s\S]*?)\n---/)
  if (!front) return []
  return [...front[1].matchAll(/^\s+-\s+"([^"]+)"/gm)].map((m) => m[1])
}

const areas = []
for (const name of readdirSync('.claude/rules').filter((f) => f.endsWith('.md')).sort()) {
  const globs = rulePaths(join('.claude/rules', name))
  const hits = [...changed.keys()].filter((p) => globs.some((g) => matchesGlob(p, g)))
  if (hits.length) areas.push({ file: join('docs/decisions', name), hits })
}

// --- Flags: changes that carry a duty of their own ---------------------------

const any = (glob) => [...changed.keys()].some((p) => matchesGlob(p, glob))
const flags = []
if (renames.length || [...changed.values()].some((s) => [...s].some((w) => w.startsWith('deleted'))))
  flags.push('Files moved or deleted: run `pnpm build` (a relative import passes dev and tests and breaks the build).')
if (any('server/utils/parliament/privacy.ts'))
  flags.push('privacy.ts changed: the old-vs-new corpus comparison over list 142 is required (docs/decisions/legal.md, „Privacy"). Tests are not enough.')
if (any('app/pages/{impressum,datenschutz,quellen,ueber}.vue'))
  flags.push('A legal page changed: name every old and new wording to the maintainer; never a fix in passing.')
if (any('server/utils/{laender,eu}/**') && untracked.concat(lines(git('diff', '--name-only', '--diff-filter=A', `${base}...HEAD`))).some((p) => matchesGlob(p, 'server/utils/{laender,eu}/**')))
  flags.push('A new reader under server/utils/laender or eu: a new source ships only with its licence checked and stated on /quellen.')
if (any('package.json') || any('pnpm-lock.yaml'))
  flags.push('Dependencies changed: check the licence of anything new, and that nothing loads from a third party at runtime.')
if (any('server/utils/annex/annexSource.ts'))
  flags.push('annexSource.ts changed: RIS is read first and READ_PARLIAMENT_COPY does not move while the licence question is open.')
if (any('server/api/**') || any('server/routes/**'))
  flags.push('A server route changed: what reaches the SSR payload or an API response, and is a gone address kept by a 301?')

// --- Hints on added lines ----------------------------------------------------

/** Added lines per file from the working tree against the base. */
function addedLines() {
  /** @type {{ path: string, line: number, text: string }[]} */
  const out = []
  let path = null
  let line = 0
  for (const row of git('diff', '-U0', '--no-color', base).split('\n')) {
    if (row.startsWith('+++ ')) path = row === '+++ /dev/null' ? null : row.slice(6)
    else if (row.startsWith('@@')) line = Number(row.match(/\+(\d+)/)[1])
    else if (row.startsWith('+') && path) out.push({ path, line: line++, text: row.slice(1) })
  }
  for (const p of untracked) {
    if (!existsSync(p)) continue
    const text = readFileSync(p, 'utf8')
    if (text.includes('\0')) continue
    text.split('\n').forEach((t, i) => out.push({ path: p, line: i + 1, text: t }))
  }
  return out
}

const added = addedLines()
const hints = []
for (const { path, line, text } of added)
  for (const rule of HOUSE_RULES)
    if (ruleCovers(rule, path) && lineBreaks(rule, text)) hints.push({ rule, path, line, text: text.trim().slice(0, 140) })

// --- Report ------------------------------------------------------------------

const removed = lines(git('diff', '--numstat', base)).reduce((n, r) => n + (Number(r.split('\t')[1]) || 0), 0)
const branch = git('branch', '--show-current').trim()

console.log(`# Scope of ${branch} against ${baseArg} (${base.slice(0, 8)})\n`)
console.log(`${changed.size} files · +${added.length} / −${removed} lines\n`)

console.log('## Files')
for (const [p, where] of [...changed].sort()) console.log(`- ${p}  (${[...where].join(', ')})`)
if (renames.length) console.log(`\nRenamed: ${renames.join('; ')}`)

console.log('\n## Decision areas to read')
if (!areas.length) console.log('- none matched; CLAUDE.md alone governs')
for (const a of areas) console.log(`- ${a.file}  ← ${a.hits.join(', ')}`)

console.log('\n## Duties')
if (!flags.length) console.log('- none')
for (const f of flags) console.log(`- ${f}`)

console.log('\n## Hints on added lines (judge each; a hit is not a finding)')
if (!hints.length) console.log('- none')
for (const h of hints) {
  const mark = h.rule.enforced ? 'fails check:rules' : 'lead'
  console.log(`- ${h.path}:${h.line}  [${h.rule.id}, ${mark}] ${h.text}\n    ${h.rule.why}`)
}
