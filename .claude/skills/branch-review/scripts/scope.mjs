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
// The hints come from scripts/rules/houseRules.ts, the list `pnpm check:rules`
// enforces, read the way the test reads it (whole files, so a comment block
// is known as one). A hit of an enforced rule fails the tests; any other hit
// is a lead, not a finding, and is judged.

import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, matchesGlob } from 'node:path'
import { findBreaks, HOUSE_RULES, ruleCovers } from '../../../../scripts/rules/houseRules.ts'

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
// Regular files only: a worktree's links to node_modules or .nuxt show as
// untracked entries too.
const untracked = lines(git('ls-files', '--others', '--exclude-standard')).filter(
  (p) => statSync(p, { throwIfNoEntry: false })?.isFile(),
)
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
const newFiles = [
  ...untracked,
  ...lines(git('diff', '--name-only', '--diff-filter=A', `${base}...HEAD`)),
  ...lines(git('diff', '--name-only', '--diff-filter=A', 'HEAD')), // staged, not committed
]
if (newFiles.some((p) => matchesGlob(p, 'server/utils/{laender,eu}/**')))
  flags.push('A new reader under server/utils/laender or eu: a new source ships only with its licence checked and stated on /quellen.')
if (any('pnpm-lock.yaml'))
  flags.push('Dependencies changed: check the licence of anything new, and that nothing loads from a third party at runtime.')
if (any('server/utils/annex/annexSource.ts'))
  flags.push('annexSource.ts changed: RIS is read first and READ_PARLIAMENT_COPY does not move while the licence question is open.')
if (any('server/api/**') || any('server/routes/**'))
  flags.push('A server route changed: what reaches the SSR payload or an API response, and is a gone address kept by a 301?')

// --- Reviewers: which checklist sections the change needs --------------------
//
// A reviewer costs a wave of reading, so one runs only where its section can
// find something. The globs err towards running: a path that might carry
// reader text, a source, stored data or private matter calls its reviewer.

const SECTIONS = [
  { id: 'A', name: 'quality and architecture', globs: ['**'] },
  { id: 'B', name: 'performance', globs: ['app/**', 'server/**', 'shared/**', 'nuxt.config.ts', 'pnpm-lock.yaml'] },
  {
    id: 'C',
    name: 'legal, sources, privacy',
    globs: [
      'server/**', 'app/pages/**', 'app/composables/**', 'shared/data/**', 'nuxt.config.ts', 'pnpm-lock.yaml',
      'scripts/**', 'docs/**', 'CLAUDE.md', '.claude/**',
    ],
  },
  {
    id: 'D',
    name: 'gaps, framing, words, accessibility',
    // Also where the rules themselves are restated: a wrong paraphrase there
    // misleads every later session.
    globs: [
      'app/**', 'shared/**', 'server/api/**', 'server/routes/**', 'server/utils/**',
      'docs/decisions/{ui,framing}.md', 'CLAUDE.md', '.claude/skills/**', 'scripts/rules/**',
    ],
  },
]

const sections = SECTIONS.map((s) => ({
  ...s,
  hits: [...changed.keys()].filter((p) => s.globs.some((g) => matchesGlob(p, g))),
}))

// --- Hints on added lines ----------------------------------------------------

/**
 * The added lines per file, working tree against the base: path → 1-based
 * line numbers. A `+++` row is a file header only between `diff --git` and
 * the first hunk; inside a hunk it is an added line that starts with `++`.
 */
function addedLines() {
  /** @type {Map<string, Set<number>>} */
  const out = new Map()
  let path = null
  let inHeader = false
  let line = 0
  for (const row of git('diff', '-U0', '--no-color', base).split('\n')) {
    if (row.startsWith('diff --git ')) {
      inHeader = true
      path = null
    } else if (inHeader && row.startsWith('+++ ')) {
      path = row === '+++ /dev/null' ? null : row.slice(6)
    } else if (row.startsWith('@@')) {
      inHeader = false
      line = Number(row.match(/\+(\d+)/)[1])
    } else if (!inHeader && path && row.startsWith('+')) {
      if (!out.has(path)) out.set(path, new Set())
      out.get(path).add(line++)
    }
  }
  for (const p of untracked) {
    const count = readFileSync(p, 'utf8').replace(/\n$/, '').split('\n').length
    out.set(p, new Set(Array.from({ length: count }, (_, i) => i + 1)))
  }
  return out
}

const added = addedLines()
const addedCount = [...added.values()].reduce((n, set) => n + set.size, 0)
const hints = []
for (const [path, numbers] of added) {
  const rules = HOUSE_RULES.filter((rule) => ruleCovers(rule, path))
  if (!rules.length) continue
  const text = readFileSync(path, 'utf8')
  for (const rule of rules)
    for (const hit of findBreaks(rule, path, text))
      if (numbers.has(hit.line)) hints.push({ rule, path, line: hit.line, text: hit.text.slice(0, 140) })
}

// --- Report ------------------------------------------------------------------

const removed = lines(git('diff', '--numstat', base)).reduce((n, r) => n + (Number(r.split('\t')[1]) || 0), 0)
const branch = git('branch', '--show-current').trim()

console.log(`# Scope of ${branch} against ${baseArg} (${base.slice(0, 8)})\n`)
console.log(`${changed.size} files · +${addedCount} / −${removed} lines\n`)

console.log('## Files')
for (const [p, where] of [...changed].sort()) console.log(`- ${p}  (${[...where].join(', ')})`)
if (renames.length) console.log(`\nRenamed: ${renames.join('; ')}`)

console.log('\n## Decision areas to read')
if (!areas.length) console.log('- none matched; CLAUDE.md alone governs')
for (const a of areas) console.log(`- ${a.file}  ← ${a.hits.join(', ')}`)

console.log('\n## Reviewers (checklist sections)')
for (const s of sections) {
  const why = s.hits.length ? `← ${s.hits.slice(0, 3).join(', ')}${s.hits.length > 3 ? ', …' : ''}` : 'skip: nothing in its paths'
  console.log(`- ${s.id} ${s.name}: ${why}`)
}
const codeReview = addedCount > 400 || flags.some((f) => /privacy|legal page|new reader|annexSource/.test(f)) ? 'high' : 'medium'
console.log(`- /code-review: ${codeReview}`)

console.log('\n## Duties')
if (!flags.length) console.log('- none')
for (const f of flags) console.log(`- ${f}`)

console.log('\n## Hints on added lines (judge each; a hit is not a finding)')
if (!hints.length) console.log('- none')
for (const h of hints) {
  const mark = h.rule.enforced ? 'fails check:rules' : 'lead'
  console.log(`- ${h.path}:${h.line}  [${h.rule.id}, ${mark}] ${h.text}\n    ${h.rule.why}`)
}
