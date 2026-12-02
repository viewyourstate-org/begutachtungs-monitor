#!/usr/bin/env vite-node
/**
 * Read the entries of „Feedback zum Monitor" once, keep a rewrite of each
 * and delete the original (30.11.2026). Run by someone from the Verein in a
 * plain terminal, never inside an AI coding session.
 *
 *     pnpm feedback:read -- --host <ssh target> [--state /var/lib/begutachtungs-monitor]
 *     pnpm feedback:read -- --dir <local state dir> --data <entries file>
 *
 * The ssh target can also come from `BM_FEEDBACK_HOST`; no host is written
 * here. `--model <name>` picks the local model (Ollama on 127.0.0.1),
 * `--no-model` has every rewrite written by hand, `--data` names the entries
 * file (default `shared/data/site-feedback-entries.json` below the current
 * directory). For the monthly run, `pnpm feedback:month` wraps this tool:
 * branch, model server, reading, local commit (`month.ts`).
 *
 * WHY IT REFUSES TO RUN AGAINST THE SERVER IN AN AI SESSION OR A PIPE. The
 * originals may exist on this screen only. In an AI coding session (the
 * session sets `CLAUDECODE`) they would go to the AI's provider and into
 * the session's transcript; with stdin or stdout redirected they would sit
 * in a file or another program. A local directory holds made-up entries for
 * a trial and is not refused.
 *
 * The logic is `session.ts` and `entriesFile.ts`; this file only wires the
 * keyboard and the screen to it.
 */
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { argFlag, argPair } from '../lib/args'
import { HOST_ENV, localInbox, remoteInbox, type Inbox } from './inbox'
import { DEFAULT_MODEL, modelAnswers, requestRewrite } from './rewrite'
import { CLEAR, refusal, runSession, TEXT, type Ui } from './session'

const dir = argPair('dir')
const host = argPair('host') ?? (dir ? null : process.env[HOST_ENV]?.trim() || null)
const dataPath = resolve(argPair('data') ?? join('shared', 'data', 'site-feedback-entries.json'))
const model = argFlag('no-model') ? null : argPair('model') ?? DEFAULT_MODEL

if (!dir === !host) {
  console.error(TEXT.usage)
  process.exit(2)
}

if (host) {
  const why = refusal(process.env, Boolean(process.stdin.isTTY), Boolean(process.stdout.isTTY))
  if (why) {
    console.error(why)
    process.exit(1)
  }
}

let inbox: Inbox
try {
  inbox = host ? remoteInbox(host, argPair('state') ?? undefined) : localInbox(resolve(dir!))
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err))
  process.exit(2)
}

// No history: what is typed here is a rewrite, and it goes to the file
// only through a decision.
const rl = createInterface({ input: process.stdin, output: process.stdout, historySize: 0 })
// Ctrl+C leaves at once: every decision so far is in the file already, and
// the screen is cleared so no original stays on it.
rl.on('SIGINT', () => {
  process.stdout.write(CLEAR)
  process.exit(130)
})

const ui: Ui = {
  print: (s) => process.stdout.write(`${s}\n`),
  clear: () => process.stdout.write(CLEAR),
  ask: async (prompt) => (await rl.question(`${prompt}\n> `)).trim().toLowerCase(),
  edit: async (prompt, text) => {
    const answer = rl.question(`${prompt}\n> `)
    if (text) rl.write(text)
    return (await answer).trim()
  },
}

try {
  await runSession({
    inbox,
    ui,
    dataPath,
    model,
    checkModel: () => modelAnswers({ model: model ?? DEFAULT_MODEL }),
    rewrite: (entry) => requestRewrite(entry, { model: model ?? DEFAULT_MODEL }),
    now: () => new Date(),
  })
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err))
  process.exitCode = 1
} finally {
  rl.close()
  await inbox.close()
}
