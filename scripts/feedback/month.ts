#!/usr/bin/env vite-node
/**
 * The monthly reading of „Feedback zum Monitor" as one command
 * (02.12.2026). Once a month someone from the Verein reads the inbox; that
 * was five steps by hand: start Ollama, open the month's branch, run the
 * reading tool, read the diff, commit without pushing.
 *
 *     pnpm feedback:month -- --host <ssh target> [--state <state dir on the server>]
 *     pnpm feedback:month -- --dir <local state dir>        # trial with made-up entries
 *     options: --month <YYYY-MM>  --base <branch, default main>  --model <name>  --no-model
 *
 * The ssh target can also come from `BM_FEEDBACK_HOST`, as in `read.ts`.
 *
 * WHY ONE COMMAND. The step that can hurt is the commit: each original is
 * deleted as soon as it is decided, so until the commit the rewrites exist
 * only in an uncommitted file. Carried by one command, no step is
 * forgotten, and a declined or failed commit says so loudly.
 *
 * WHY IT NEVER PUSHES. The month's round reads the new rewrites before
 * they are published (`.claude/skills/feedback-round`); the push comes
 * after it. Nor does it add, stash, reset or check out anything: the
 * commit names the entries file alone.
 *
 * The steps are `monthSteps.ts`; this file only wires git, the terminal and
 * the processes to them.
 */
import { spawn, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { todayIso } from '../../shared/utils/format'
import { argFlag, argPair } from '../lib/args'
import { runMonth, type GitResult, type ServerHandle } from './monthSteps'
import { DEFAULT_MODEL, modelAnswers } from './rewrite'

const model = argPair('model')

function git(args: string[]): GitResult {
  const r = spawnSync('git', args, { encoding: 'utf8' })
  return { ok: r.status === 0, stdout: r.stdout ?? '', stderr: r.stderr || (r.error?.message ?? '') }
}

/** A fresh interface per question, closed before anything else runs: the reading tool needs stdin to itself. */
async function ask(prompt: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout, historySize: 0 })
  const abort = new AbortController()
  rl.on('SIGINT', () => abort.abort())
  try {
    return (await rl.question(`${prompt}\n> `, { signal: abort.signal })).trim().toLowerCase()
  } catch {
    // Ctrl+C at a question answers no.
    process.stdout.write('\n')
    return ''
  } finally {
    rl.close()
  }
}

function startServer(): ServerHandle {
  let gone: string | null = null
  const child = spawn('ollama', ['serve'], { stdio: 'ignore' })
  child.on('error', (err) => {
    gone = err.message
  })
  child.on('exit', (code, signal) => {
    gone ??= `exit ${code ?? signal}`
  })
  return {
    failed: () => gone,
    stop: () => {
      if (child.pid !== undefined && child.exitCode === null && child.signalCode === null) child.kill('SIGTERM')
    },
  }
}

function runReader(args: string[]): Promise<number> {
  // Ctrl+C reaches the reading tool too; it clears the screen and exits,
  // and this command goes on to the commit.
  const ignore = () => {}
  process.on('SIGINT', ignore)
  return new Promise<number>((done, fail) => {
    const child = spawn('pnpm', ['-s', 'feedback:read', '--', ...args], { stdio: 'inherit' })
    child.on('error', fail)
    child.on('exit', (code) => done(code ?? 130))
  }).finally(() => process.off('SIGINT', ignore))
}

try {
  process.exitCode = await runMonth({
    options: {
      host: argPair('host'),
      dir: argPair('dir'),
      state: argPair('state'),
      month: argPair('month'),
      base: argPair('base'),
      model,
      noModel: argFlag('no-model'),
    },
    env: process.env,
    stdinTty: Boolean(process.stdin.isTTY),
    stdoutTty: Boolean(process.stdout.isTTY),
    ui: {
      print: (s) => process.stdout.write(`${s}\n`),
      fail: (s) => process.stderr.write(`${s}\n`),
      ask,
    },
    git,
    readFile: (path) => readFileSync(resolve(path), 'utf8'),
    today: () => todayIso(),
    checkModel: () => modelAnswers({ model: model ?? DEFAULT_MODEL }),
    startServer,
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    runReader,
  })
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err))
  process.exitCode = 1
}
