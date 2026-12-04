#!/usr/bin/env vite-node
/**
 * The monthly reading of „Feedback zum Monitor" as one command
 * (02.12.2026). Once a month someone from the Verein reads the inbox; that
 * was five steps by hand: start Ollama, open the month's branch, run the
 * reading tool, read the diff, commit without pushing. Since 03.12.2026 the
 * reading and the commit happen in the reading app, a Chrome window of its
 * own (`app/`); the terminal keeps the branch, the model server, and the
 * commit when the window closed without one.
 *
 *     pnpm feedback:month -- --host <ssh target> [--state <state dir on the server>]
 *     pnpm feedback:month -- --dir <local state dir>        # trial with made-up entries
 *     options: --month <YYYY-MM>  --base <branch, default main>  --model <name>  --no-model
 *
 * The ssh target can also come from `BM_FEEDBACK_HOST`. The double-click
 * launcher `Feedback lesen.command` relies on that: it runs this command in
 * Terminal without arguments.
 *
 * WHY ONE COMMAND. The step that can hurt is the commit: once the reading
 * is carried out the originals are deleted, so until the commit the
 * rewrites exist only in an uncommitted file. Carried by one command, no
 * step is forgotten, and a declined or failed commit says so loudly.
 *
 * WHY IT NEVER PUSHES. The month's round reads the new rewrites before
 * they are published (`.claude/skills/feedback-round`); the push comes
 * after it. Nor does it add, stash, reset or check out anything: the
 * commit names the entries file alone.
 *
 * WHY ONE AT A TIME. A second run (a second click on the Dock icon)
 * would open a second window on the same inbox, and both could carry out
 * their decisions. The second one stops before it touches the branch
 * (`monthLock.ts`).
 *
 * WHY IT REFUSES TO READ THE SERVER IN AN AI SESSION. The originals may
 * exist in the reading app's window only. A session that started the app
 * could ask its server for them, and they would go to the AI's provider
 * and into the session's transcript. A local directory holds made-up
 * entries for a trial and is not refused.
 *
 * The steps are `monthSteps.ts`; this file only wires git, the terminal and
 * the processes to them.
 */
import { spawn, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { todayIso } from '../../shared/utils/format'
import { argFlag, argPair } from '../lib/args'
import { runApp } from './app/run'
import { LOCK_NAME, takeMonthLock } from './monthLock'
import { runMonth, type GitResult, type ServerHandle } from './monthSteps'
import { DEFAULT_MODEL, modelAnswers } from './rewrite'

const model = argPair('model')

function git(args: string[]): GitResult {
  const r = spawnSync('git', args, { encoding: 'utf8' })
  return { ok: r.status === 0, stdout: r.stdout ?? '', stderr: r.stderr || (r.error?.message ?? '') }
}

/** A fresh interface per question, closed before anything else runs. */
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

// Ctrl+C while the window is open ends the reading as closing it does:
// nothing not carried out is carried out, and this command goes on to the
// commit.
const interrupt = new AbortController()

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
    lock: () => {
      // Outside a repository there is nothing to lock; the branch step stops it.
      const dir = git(['rev-parse', '--git-common-dir'])
      return dir.ok ? takeMonthLock(join(resolve(dir.stdout.trim()), LOCK_NAME)) : { release: () => {} }
    },
    runApp: async (ctx) => {
      const onSigint = () => interrupt.abort()
      process.on('SIGINT', onSigint)
      try {
        return await runApp(ctx, { print: (s) => process.stdout.write(`${s}\n`), signal: interrupt.signal })
      } finally {
        process.off('SIGINT', onSigint)
      }
    },
  })
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err))
  process.exitCode = 1
}
