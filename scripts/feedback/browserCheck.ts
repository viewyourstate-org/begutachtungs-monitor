#!/usr/bin/env vite-node
/**
 * Does the reading app's window write a text of the reading anywhere on
 * disk? (03.12.2026)
 *
 *     pnpm feedback:browser-check
 *
 * Runs the real app (server, build, Chrome with its flags) over made-up
 * entries that carry random marker words, with a stand-in for the model.
 * The window opens on the screen for about fifteen seconds, on „Durchgehen",
 * so its text box holds a rewrite: that is where Chrome kept one when
 * private mode was off. Then the window is closed as the app closes it, and
 * every file written during the run below the home folder and the
 * temporary folders is searched for the markers, as UTF-8 and as UTF-16
 * (`app/profileScan.ts`). The search walks the whole home folder and
 * takes several minutes (7 on 03.12.2026).
 *
 * While the window is open, the network connections of this Chrome and
 * its helper processes are taken every half second (`lsof`): every peer
 * that is not 127.0.0.1 is listed. `/datenschutz#feedback` says the
 * original is sent to no service; the flags in `app/chrome.ts` are meant
 * to keep Chrome from talking to anyone, and this is the check that they
 * do. Exit code 1 when a text is found on disk or a peer elsewhere.
 *
 * The markers live in this process only: they are never printed and never
 * written, so a hit can only be the browser's.
 *
 * EVERY RUN PROVES ITS SEARCH. A search that finds nothing proves nothing
 * until it is shown to find something on the same path. After the window
 * has closed, a control word of its own (no text of the reading) is written
 * as UTF-16 into the window's profile, where Chrome keeps what it keeps;
 * the run counts only when the search finds that file. Needed since the
 * first control (03.12.2026): Chrome without private mode wrote no text of
 * the reading either, because the text box carries `autocomplete="off"`,
 * and Chrome does not keep such a field for a restored window. That is a
 * second guard of the window, and it left the search unproven.
 *
 * Run it after a Chrome update and after any change to `app/chrome.ts`,
 * `app/guard.ts` or the window's storage. Every reading also searches its
 * own window's profile for its texts (`app/run.ts`); this search is the
 * wider one.
 *
 * MEASURED on 03.12.2026, Chrome 158.0.8127.107: no text on disk, no peer
 * elsewhere. Without private mode a prototype's rewrite stood in Chrome's
 * session file; without the lockout to 127.0.0.1 the window held 4 to about
 * ten connections, all to Google.
 */
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildApp } from './app/build'
import { chromePath, CHROME_ENV, openChromeWindow } from './app/chrome'
import { filesHolding, probesOf } from './app/profileScan'
import { startAppServer } from './app/server'
import { formatEntriesFile } from './entriesFile'
import type { Inbox } from './inbox'
import { openReading } from './reading'
import type { StoredSiteFeedback } from '../../shared/utils/siteFeedback'

const mark = () => `mk${randomBytes(12).toString('hex')}`
const marks = { original: mark(), sender: mark(), rewrite: mark() }
/** The search's own control (header); never a text of the reading. */
const control = mark()

/** Two made-up entries: one on a page of the site, one with an address the site does not know. */
const ENTRIES: Record<string, StoredSiteFeedback> = {
  '20261201T0815Z-aaaaaaaaaaaa.json': {
    v: 1,
    at: '2026-12-01T08:15Z',
    page: '/suche',
    text: `Die Suche findet den Entwurf zum Tierschutzgesetz nicht, obwohl er in der Liste steht. ${marks.original} Grüße`,
  },
  '20261202T0930Z-bbbbbbbbbbbb.json': {
    v: 1,
    at: '2026-12-02T09:30Z',
    page: `/nirgends ${marks.sender}`,
    text: `Auf der Seite fehlt bei manchen Entwürfen das Ende der Frist, das wäre wichtig. ${marks.original}`,
  },
}

function memoryInbox(): Inbox {
  return {
    where: 'erfundene Einträge im Speicher',
    list: async () => Object.keys(ENTRIES).sort(),
    read: async (name) => ENTRIES[name]!,
    remove: async () => {},
    readExpired: async () => 0,
    takeExpired: async () => {},
    close: async () => {},
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** A process and every process below it. */
function treeOf(root: number): number[] {
  const children = new Map<number, number[]>()
  for (const line of execFileSync('ps', ['-axo', 'pid=,ppid='], { encoding: 'utf8' }).trim().split('\n')) {
    const [pid, ppid] = line.trim().split(/\s+/).map(Number)
    if (pid && ppid !== undefined) children.set(ppid, [...(children.get(ppid) ?? []), pid])
  }
  const out: number[] = []
  const queue = [root]
  while (queue.length) {
    const pid = queue.shift()!
    out.push(pid)
    queue.push(...(children.get(pid) ?? []))
  }
  return out
}

const LOCAL = /^(?:127\.0\.0\.1|\[::1\]|localhost):/

/** The peers of these processes' sockets that are not this machine's loopback, and every socket that listens beyond it. */
function farEnds(pids: number[]): string[] {
  let out: string
  try {
    out = execFileSync('lsof', ['-a', '-i', '-n', '-P', '-p', pids.join(',')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  } catch {
    // lsof ends with 1 when no process has a socket.
    return []
  }
  const ends: string[] = []
  for (const line of out.split('\n').slice(1)) {
    const name = line.trim().split(/\s+/).slice(8).join(' ')
    if (!name) continue
    const [from, to] = name.replace(/\s*\(.*\)$/, '').split('->')
    if (to) {
      if (!LOCAL.test(to)) ends.push(to)
    } else if (from && !LOCAL.test(from)) {
      ends.push(`lauscht auf ${from}`)
    }
  }
  return ends
}
const home = homedir()
/** Folders Chrome does not write to, left out so the search does not wake cloud files or mail. */
const SKIP = ['Library/Mail', 'Library/Containers/com.apple.mail', 'Library/Photos', 'Library/CloudStorage', 'Library/Mobile Documents', '.Trash'].map((p) => join(home, p))

async function main(): Promise<number> {
  const chrome = chromePath(process.env)
  if (!chrome) {
    console.error(`Google Chrome ist nicht zu finden (einen anderen Ort nennt ${CHROME_ENV}).`)
    return 2
  }
  const work = mkdtempSync(join(tmpdir(), 'bm-fb-check-'))
  const dataPath = join(work, 'entries.json')
  writeFileSync(dataPath, formatEntriesFile({ entries: [], months: [] }))
  const outDir = join(work, 'app')
  console.log('Baue das Fenster …')
  await buildApp(outDir)

  const reading = await openReading({
    inbox: memoryInbox(),
    dataPath,
    model: 'stand-in',
    checkModel: async () => 'ok',
    rewrite: async () => `Die Suche findet den Entwurf nicht ${marks.rewrite}.`,
    now: () => new Date(),
  })
  await reading.propose()
  await reading.idle()
  const first = reading.snapshot().entries[0]!
  reading.stage(first.name, { kind: 'keep', text: `Die Suche findet einen Entwurf aus der Liste nicht ${marks.rewrite}.` })

  const server = await startAppServer({
    reading,
    branch: 'probe',
    trial: true,
    pendingCommit: () => null,
    commit: () => ({ why: 'Probe' }),
    assetsDir: outDir,
    fontsDir: join(process.cwd(), 'public', 'fonts'),
    connectMs: 30_000,
  })

  const since = Date.now() - 1000
  const window = openChromeWindow(chrome, `${server.url}&ansicht=durchgehen&eintrag=1`)
  console.log('Das Fenster ist offen und schließt sich gleich wieder …')
  const peers = new Set<string>()
  let sampling = true
  const sampler = (async () => {
    while (sampling) {
      if (window.pid) for (const end of farEnds(treeOf(window.pid))) peers.add(end)
      await sleep(500)
    }
  })()
  const opened = await Promise.race([server.opened.then(() => true), sleep(30_000).then(() => false)])
  // Chrome writes its session state every few seconds; give it the chance.
  if (opened) await sleep(8000)
  sampling = false
  await sampler
  await window.close()
  await server.close()
  await sleep(1500)
  const controlFile = join(window.profileDir, 'bm-feedback-check-control')
  writeFileSync(controlFile, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(control, 'utf16le')]))

  console.log('Durchsuche jede Datei, die während des Laufs geschrieben wurde (dauert einige Minuten) …')
  const found = filesHolding([home, '/private/tmp', '/private/var/folders'], probesOf([...Object.values(marks), control]), { since, skip: SKIP })
  const controlFound = found.hits.some((p) => p.endsWith('/bm-feedback-check-control'))
  found.hits = found.hits.filter((p) => !p.endsWith('/bm-feedback-check-control'))
  // Which of the three texts a file holds: the original, the sender's
  // unpublished address, or the rewrite.
  const kinds = found.hits.map((path) => {
    let buf: Buffer
    try {
      buf = readFileSync(path)
    } catch {
      return `${path} (nicht mehr lesbar)`
    }
    const which = Object.entries(marks).filter(([, m]) => buf.includes(Buffer.from(m, 'utf8')) || buf.includes(Buffer.from(m, 'utf16le'))).map(([k]) => k)
    return `${path} (${which.join(', ')})`
  })
  window.removeProfile()
  rmSync(work, { recursive: true, force: true })

  console.log(`Fenster gemeldet: ${opened ? 'ja' : 'NEIN'} · Kontrolle gefunden: ${controlFound ? 'ja' : 'NEIN, die Suche ist ungültig'} · Verbindungen außer 127.0.0.1: ${peers.size} · Dateien geschrieben und durchsucht: ${found.scanned} · mit einem Text der Probe: ${found.hits.length}`)
  for (const p of peers) console.log(`  Verbindung: ${p}`)
  for (const k of kinds) console.log(`  ${k}`)
  if (!opened || !controlFound) return 1
  return found.hits.length || peers.size ? 1 : 0
}

main().then((code) => {
  process.exitCode = code
}, (err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err))
  process.exitCode = 1
})
