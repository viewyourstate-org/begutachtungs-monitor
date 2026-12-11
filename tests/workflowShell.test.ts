/**
 * Every `run:` script in `.github/workflows/` must parse as bash. GitHub
 * runs a step through `bash -e {0}`, and bash reads the whole script before
 * the first command, so a syntax error anywhere in a step means the step
 * does nothing at all, whatever it found. Such a step fails only where
 * GitHub runs it, often on a scheduled run hours later: on 11.12.2026 a
 * stray `)` at the end of the Volksbegehren issue body in `uptime.yml` had
 * kept that alarm from ever opening, updating or closing its issue.
 *
 * Syntax only (`bash -n`): no command runs. `${{ … }}` is replaced by a
 * plain word first, as GitHub substitutes it before the shell sees the
 * script.
 */
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

const DIR = '.github/workflows'

interface Step { name?: string; run?: string; shell?: string; uses?: string }
interface Workflow { jobs?: Record<string, { steps?: Step[] }> }

const scripts = readdirSync(DIR)
  .filter((f) => /\.ya?ml$/.test(f))
  .flatMap((file) => {
    const wf = parse(readFileSync(join(DIR, file), 'utf8')) as Workflow
    return Object.entries(wf.jobs ?? {}).flatMap(([job, { steps = [] }]) =>
      steps.flatMap((step, i) =>
        typeof step.run === 'string' && (step.shell ?? 'bash') === 'bash'
          ? [{ where: `${file} › ${job} › ${step.name ?? `step ${i + 1}`}`, run: step.run }]
          : [],
      ),
    )
  })

describe('the workflows’ run scripts', () => {
  it('finds the scripts it checks', () => {
    expect(scripts.length).toBeGreaterThan(10)
  })

  it.each(scripts)('$where parses as bash', ({ run }) => {
    const script = run.replace(/\$\{\{[\s\S]*?\}\}/g, 'EXPR')
    const r = spawnSync('bash', ['-n'], { input: script, encoding: 'utf8' })
    expect(r.stderr).toBe('')
    expect(r.status).toBe(0)
  })
})
