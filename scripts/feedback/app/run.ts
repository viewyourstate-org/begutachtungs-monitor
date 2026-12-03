/**
 * The reading app from start to end, as `pnpm feedback:month` runs it
 * (03.12.2026): Chrome found before anything is read, the window built,
 * the inbox read, the window opened, and after it is gone the window's
 * profile searched for the month's texts and deleted.
 *
 * The originals stay in this process: in the reading (`../reading.ts`),
 * until it is applied, and in the probes for the profile's search, until
 * that search is done.
 */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildApp } from './build'
import { CHROME_ENV, chromePath, DEFAULT_CHROME, openChromeWindow } from './chrome'
import { filesHolding, probesOf } from './profileScan'
import { startAppServer } from './server'
import { T } from './ui/text'
import { localInbox, remoteInbox, type Inbox } from '../inbox'
import { ENTRIES_PATH, type AppContext, type AppOutcome } from '../monthSteps'
import { openReading, type Reading } from '../reading'
import { DEFAULT_MODEL, modelAnswers, requestRewrite } from '../rewrite'

const FONTS_DIR = fileURLToPath(new URL('../../../public/fonts', import.meta.url))

/** Every text this part shows in the terminal. German, short, plain. */
export const RUN_TEXT = {
  noChrome: `Google Chrome ist nicht zu finden (${DEFAULT_CHROME}; einen anderen Ort nennt ${CHROME_ENV}). Kein Eintrag wurde gelesen`,
  building: 'Die Auswertung wird vorbereitet …',
  open: (n: number) => `Die Auswertung ist offen, in einem eigenen Chrome-Fenster (${n === 1 ? '1 Eintrag' : `${n} Einträge`}). Wer das Fenster schließt, beendet sie; Ctrl+C hier auch.`,
  neverConnected: 'Das Chrome-Fenster hat sich nicht gemeldet',
  leak: (paths: string[]) => `ACHTUNG: Chrome hat einen Text dieser Auswertung in das Profil des Fensters geschrieben (${paths.join(', ')}). Das Profil ist jetzt gelöscht. /datenschutz#feedback sagt, dass der ursprüngliche Text nirgends sonst gespeichert wird: Bitte pnpm feedback:browser-check laufen lassen und das Fenster erst wieder nutzen, wenn geklärt ist, was Chrome schreibt.`,
} as const

export interface RunAppIo {
  print: (s: string) => void
  /** Ctrl+C in the terminal. */
  signal: AbortSignal
}

/** Every text of the reading that reached the window, for the profile's search. */
function textsOf(reading: Reading, into: Set<string>): () => void {
  const collect = () => {
    for (const e of reading.snapshot().entries) {
      into.add(e.text)
      if (e.proposal.state === 'ready') into.add(e.proposal.text)
      if (e.staged?.kind === 'keep') into.add(e.staged.text)
    }
  }
  collect()
  return reading.subscribe(collect)
}

/** Resolves once no `apply` is running: a closed window does not cut one short. */
function settled(reading: Reading): Promise<void> {
  if (reading.snapshot().phase !== 'applying') return Promise.resolve()
  return new Promise((done) => {
    const off = reading.subscribe(() => {
      if (reading.snapshot().phase === 'applying') return
      off()
      done()
    })
  })
}

export async function runApp(ctx: AppContext, io: RunAppIo): Promise<AppOutcome> {
  const failed = (why: string): AppOutcome => ({ end: 'failed', why, applied: false, incomplete: false, committed: null })
  const chrome = chromePath(process.env)
  if (!chrome) return failed(RUN_TEXT.noChrome)

  const outDir = mkdtempSync(join(tmpdir(), 'bm-fb-app-'))
  let inbox: Inbox | null = null
  const texts = new Set<string>()
  try {
    io.print(RUN_TEXT.building)
    await buildApp(outDir)
    inbox = ctx.host ? remoteInbox(ctx.host, ctx.state ?? undefined) : localInbox(resolve(ctx.dir!))
    const model = ctx.model
    const reading = await openReading({
      inbox,
      dataPath: resolve(ENTRIES_PATH),
      model,
      checkModel: () => modelAnswers({ model: model ?? DEFAULT_MODEL }),
      rewrite: (entry) => requestRewrite(entry, { model: model ?? DEFAULT_MODEL }),
      now: () => new Date(),
    })
    const first = reading.snapshot()
    if (!first.entries.length && !first.unreadable.length && !first.expired) {
      return { end: 'nothing', applied: false, incomplete: false, committed: null }
    }
    const stopCollecting = textsOf(reading, texts)

    const server = await startAppServer({
      reading,
      branch: ctx.branch,
      trial: ctx.trial,
      pendingCommit: ctx.pendingCommit,
      commit: ctx.commit,
      assetsDir: outDir,
      fontsDir: FONTS_DIR,
    })
    const window = openChromeWindow(chrome, server.url)
    io.print(RUN_TEXT.open(first.entries.length))
    const interrupt = () => server.end('interrupted')
    io.signal.addEventListener('abort', interrupt)

    let end: AppOutcome['end']
    let committed: string | null = null
    try {
      end = await Promise.race([server.ended, window.exited.then(() => 'chrome-quit' as const)])
      await settled(reading)
    } finally {
      io.signal.removeEventListener('abort', interrupt)
      stopCollecting()
      const { commit } = server.state()
      if (commit.state === 'done') committed = commit.hash
      await window.close()
      await server.close()
      const leak = filesHolding([window.profileDir], probesOf(texts)).hits.map((p) => relative(window.profileDir, p))
      texts.clear()
      window.removeProfile()
      if (leak.length) io.print(RUN_TEXT.leak(leak))
    }

    if (end === 'never-connected') return failed(RUN_TEXT.neverConnected)
    const { phase, result } = reading.snapshot()
    // What went wrong while carrying the reading out stands in the
    // terminal too: the window may be closed already, and one of these
    // tells the next reading what not to do.
    if (result) {
      if (result.writeFailed) io.print(T.writeFailed(result.writeFailed.why, result.writeFailed.notApplied))
      for (const n of result.notDeleted) io.print(T.deleteFailed(n.id, n.why))
      if (result.expired?.failed) io.print(T.expiredFailed(result.expired.failed))
      if (result.expired?.resetFailed) io.print(T.expiredResetFailed(result.expired.count, result.expired.resetFailed))
    }
    return {
      end,
      applied: phase === 'applied',
      incomplete: Boolean(result && (result.writeFailed || result.notDeleted.length || result.expired?.failed || result.expired?.resetFailed)),
      committed,
    }
  } finally {
    texts.clear()
    await inbox?.close()
    rmSync(outDir, { recursive: true, force: true })
  }
}
