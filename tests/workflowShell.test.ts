/**
 * Every `run:` script in `.github/workflows/` must parse as bash. GitHub
 * runs a step through `bash -e {0}`, and bash reads the whole script before
 * the first command, so a syntax error anywhere in a step means the step
 * does nothing at all, whatever it found. Such a step fails only where
 * GitHub runs it, often on a scheduled run hours later: on 11.12.2026 a
 * stray `)` at the end of the Volksbegehren issue body in `uptime.yml` had
 * kept that alarm from ever opening, updating or closing its issue.
 *
 * Syntax only (`bash -n`): no command runs. Three limits, each accepted:
 * - `${{ … }}` is replaced by a plain word. GitHub pastes the value's text
 *   in, so a value with quotes can still break a script that passes here;
 *   a value that is not a fixed word goes into the step through `env:`.
 * - The bash is the one on the machine, 3.2 on macOS, 5 on GitHub's
 *   runners. Syntax only the newer one knows (`|&`, `${v,,}`) turns this
 *   red on a Mac: a loud false alarm, never a silent pass.
 * - A step whose shell is not bash (`sh`, `pwsh`, `python`) is not checked;
 *   the list of those is asserted below, so a new one is seen.
 *
 * And a `curl` that retries and writes its answer to stdout carries
 * `--fail`: without it a failed try's error page is written before the
 * retry's answer, and a `jq` behind it reads two documents. On 22.12.2026 a
 * retried 5xx gave the Volksbegehren probe „api" and „read" in one value,
 * which broke the step's output file. With `-o <file>` curl empties the file
 * before each try, so a probe that reads the status code keeps it.
 */
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

const DIR = '.github/workflows'

interface Defaults { run?: { shell?: string } }
interface Step { name?: string; run?: string; shell?: string }
interface Job { defaults?: Defaults; steps?: Step[] }
interface Workflow { defaults?: Defaults; jobs?: Record<string, Job> }

/** `bash`, `bash -e {0}`, `bash --noprofile --norc -eo pipefail {0}`: GitHub's default on Linux. */
const isBash = (shell: string) => /^bash(\s|$)/.test(shell)

const steps = readdirSync(DIR)
  .filter((f) => /\.ya?ml$/.test(f))
  .flatMap((file) => {
    const wf = parse(readFileSync(join(DIR, file), 'utf8')) as Workflow
    return Object.entries(wf.jobs ?? {}).flatMap(([job, j]) =>
      (j.steps ?? []).flatMap((step, i) =>
        typeof step.run === 'string'
          ? [{
              where: `${file} › ${job} › ${step.name ?? `step ${i + 1}`}`,
              run: step.run,
              shell: step.shell ?? j.defaults?.run?.shell ?? wf.defaults?.run?.shell ?? 'bash',
            }]
          : [],
      ),
    )
  })
const scripts = steps.filter((s) => isBash(s.shell))

describe('the workflows’ run scripts', () => {
  it('finds the scripts it checks, and every step it does not', () => {
    expect(scripts.length).toBeGreaterThan(10)
    expect(steps.filter((s) => !isBash(s.shell)).map((s) => `${s.where}: ${s.shell}`)).toEqual([])
  })

  it.each(scripts)('$where parses as bash', ({ run }) => {
    const script = run.replace(/\$\{\{[\s\S]*?\}\}/g, 'EXPR')
    const r = spawnSync('bash', ['-n'], { input: script, encoding: 'utf8' })
    expect(r.stderr).toBe('')
    expect(r.status).toBe(0)
  })
})

/** Each `curl` command of a script, its continued lines joined. */
function curlCommands(run: string): string[] {
  return run
    .replace(/\\\n/g, ' ')
    .split('\n')
    .flatMap((line) => [...line.matchAll(/\bcurl\s[^|;)]*/g)].map((m) => m[0]))
}

/** `--fail`, or a cluster of short flags with `f` in it (`-fsS`); not `--fail-with-body`, which writes the error page. */
const fails = (cmd: string) => /(^|\s)(--fail(?![-\w])|-[a-zA-Z]*f[a-zA-Z]*\b)/.test(cmd)
const toFile = (cmd: string) => /(^|\s)(-o|--output)\s/.test(cmd)

describe('the workflows’ curl calls', () => {
  const retrying = steps.flatMap(({ where, run }) => curlCommands(run).filter((c) => /--retry\b/.test(c)).map((cmd) => ({ where, cmd })))

  it('finds the calls it checks', () => {
    expect(retrying.length).toBeGreaterThan(4)
  })

  it('a retrying curl that writes to stdout fails on an HTTP error, so one document reaches what reads it', () => {
    expect(retrying.filter(({ cmd }) => !toFile(cmd) && !fails(cmd)).map(({ where, cmd }) => `${where}: ${cmd}`)).toEqual([])
  })

  it('tells the two cases apart', () => {
    expect(fails('curl --fail -sS -L "$X"')).toBe(true)
    expect(fails('curl -fsS -L "$X"')).toBe(true)
    expect(fails('curl -sS -L --retry-all-errors "$X"')).toBe(false)
    expect(fails('curl --fail-with-body -sS "$X"')).toBe(false)
    expect(toFile('curl -sS -L -o "$tmp" -w x "$X"')).toBe(true)
    expect(curlCommands('a=$(curl -sS \\\n  -o "$t" "$X")')).toEqual(['curl -sS    -o "$t" "$X"'])
  })
})
