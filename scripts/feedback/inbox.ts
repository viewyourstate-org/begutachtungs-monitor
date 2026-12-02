/**
 * The two ways the reading tool reaches an inbox of „Feedback zum Monitor"
 * (30.11.2026): a local state directory (trial runs, tests) and the
 * server's, over ssh.
 *
 * WHY ONE COMMAND BUILDER. A remote command is a string a shell on the
 * server reads, built from a file name the server's disk handed us. So one
 * function builds every command, a name enters it only after it matched
 * `SITE_FEEDBACK_FILE_RE`, and the state directory is single-quoted. The
 * original text never enters a command: it only comes back on ssh's
 * stdout, into memory.
 *
 * WHY THE COUNTER IS LOWERED, NOT ZEROED. `expired.json` counts what the
 * app deleted unread. The tool reads it at the start and, after the count
 * is in the local file, takes exactly that many off. An entry that expires
 * while someone reads is then counted next time instead of vanishing.
 * Without one it is the same as setting the counter to zero.
 *
 * WHY THE COUNTER IS REWRITTEN IN PLACE ON THE SERVER. The app runs as its
 * own user; ssh comes in as another. A rename would leave a file the app
 * may not overwrite; `>` into the existing file keeps its owner.
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  SITE_FEEDBACK_DIR,
  SITE_FEEDBACK_EXPIRED_FILE,
  SITE_FEEDBACK_FILE_RE,
  SITE_FEEDBACK_INBOX,
  type StoredSiteFeedback,
} from '../../shared/utils/siteFeedback'

/** The server's state directory (`deploy/infrastructure.md`, `StateDirectory=`). */
export const REMOTE_STATE_DIR = '/var/lib/begutachtungs-monitor'

/** Environment variable for the ssh target, so no host is written into code. */
export const HOST_ENV = 'BM_FEEDBACK_HOST'

export interface Inbox {
  /** Where it reads, for the start line. */
  where: string
  /** File names of the waiting entries, oldest first; only names that match. */
  list: () => Promise<string[]>
  read: (name: string) => Promise<StoredSiteFeedback>
  remove: (name: string) => Promise<void>
  /** `count` in `expired.json`; 0 when there is none. */
  readExpired: () => Promise<number>
  /** Takes `n` off the counter (see the header). */
  takeExpired: (n: number) => Promise<void>
  close: () => Promise<void>
}

/** Refuses a name a remote command must not carry. */
export function checkedName(name: string): string {
  if (!SITE_FEEDBACK_FILE_RE.test(name)) throw new Error(`Kein Eintragsname: ${JSON.stringify(name)}`)
  return name
}

/** Single quotes for a POSIX shell; a quote inside becomes '\''. */
export function shellQuote(s: string): string {
  return `'${s.replace(/'/g, `'\\''`)}'`
}

/** Parses and checks one stored entry. */
export function parseStored(text: string): StoredSiteFeedback {
  const raw = JSON.parse(text) as Partial<StoredSiteFeedback>
  if (raw?.v !== 1 || typeof raw.at !== 'string' || typeof raw.page !== 'string' || typeof raw.text !== 'string' ||
    (raw.claim !== undefined && typeof raw.claim !== 'string')) {
    throw new Error('Kein Eintrag in der erwarteten Form (v: 1).')
  }
  return { v: 1, at: raw.at, page: raw.page, ...(raw.claim ? { claim: raw.claim } : {}), text: raw.text }
}

export function parseExpired(text: string): number {
  const n = (JSON.parse(text) as { count?: unknown }).count
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 0) throw new Error('expired.json hat keine gültige Zahl.')
  return n
}

function sortedNames(names: string[]): string[] {
  // The name starts with the minute it arrived, so the order is the age.
  return names.filter((n) => SITE_FEEDBACK_FILE_RE.test(n)).sort()
}

export function localInbox(stateDir: string): Inbox {
  const base = join(stateDir, SITE_FEEDBACK_DIR)
  const inbox = join(base, SITE_FEEDBACK_INBOX)
  const expired = join(base, SITE_FEEDBACK_EXPIRED_FILE)
  const readCount = () => {
    try {
      return parseExpired(readFileSync(expired, 'utf8'))
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return 0
      throw err
    }
  }
  return {
    where: inbox,
    list: async () => {
      try {
        return sortedNames(readdirSync(inbox))
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code === 'ENOENT') return []
        throw err
      }
    },
    read: async (name) => parseStored(readFileSync(join(inbox, checkedName(name)), 'utf8')),
    remove: async (name) => unlinkSync(join(inbox, checkedName(name))),
    readExpired: async () => readCount(),
    takeExpired: async (n) => {
      const now = readCount()
      if (now === 0 && n === 0) return
      const tmp = `${expired}.${process.pid}.tmp`
      writeFileSync(tmp, `${JSON.stringify({ count: Math.max(0, now - n) })}\n`)
      renameSync(tmp, expired)
    },
    close: async () => {},
  }
}

export type RemoteOp =
  | { kind: 'list' }
  | { kind: 'read'; name: string }
  | { kind: 'delete'; name: string }
  | { kind: 'read-expired' }
  | { kind: 'write-expired'; count: number }

/**
 * The one place a remote command is built. Absolute state directory only;
 * names only after the pattern; a count only as an integer.
 */
export function remoteCommand(stateDir: string, op: RemoteOp): string {
  if (!stateDir.startsWith('/') || /[\0\n\r]/.test(stateDir)) throw new Error(`Kein absoluter Pfad: ${JSON.stringify(stateDir)}`)
  const base = `${stateDir.replace(/\/+$/, '')}/${SITE_FEEDBACK_DIR}`
  const inbox = shellQuote(`${base}/${SITE_FEEDBACK_INBOX}`)
  const expired = shellQuote(`${base}/${SITE_FEEDBACK_EXPIRED_FILE}`)
  switch (op.kind) {
    case 'list':
      return `if [ -d ${inbox} ]; then ls -1 -- ${inbox}; fi`
    case 'read':
      return `cat -- ${inbox}/${checkedName(op.name)}`
    case 'delete':
      return `rm -- ${inbox}/${checkedName(op.name)}`
    case 'read-expired':
      return `if [ -f ${expired} ]; then cat -- ${expired}; else echo '{"count":0}'; fi`
    case 'write-expired': {
      if (!Number.isInteger(op.count) || op.count < 0) throw new Error(`Keine Anzahl: ${op.count}`)
      return `if [ -f ${expired} ]; then printf '%s\\n' '{"count":${op.count}}' > ${expired}; fi`
    }
  }
}

/** An ssh target such as `user@host` or a `Host` from `~/.ssh/config`; never an option. */
export function checkedHost(host: string): string {
  if (!/^[A-Za-z0-9_.@-]+$/.test(host) || host.startsWith('-')) throw new Error(`Kein ssh-Ziel: ${JSON.stringify(host)}`)
  return host
}

/**
 * ssh's own arguments for one command over the shared connection. The
 * first call opens it (and asks for a passphrase, if any, on the terminal);
 * the rest reuse it.
 */
export function sshArgs(controlPath: string, host: string, command: string): string[] {
  return ['-o', 'ControlMaster=auto', '-o', `ControlPath=${controlPath}`, '-o', 'ControlPersist=300', checkedHost(host), command]
}

/**
 * The bytes a Unix socket's path may use: `sun_path` holds 104 on macOS
 * (108 on Linux), one of them the closing NUL.
 */
export const SOCKET_PATH_MAX = 103

/**
 * What ssh appends to the control path while it sets up the listener: a dot
 * and 16 random characters, before it renames the socket into place.
 */
export const SSH_SOCKET_SUFFIX = 17

/**
 * The control path inside `socketDir`. The directory is unique to the run,
 * so the socket's name is the one letter `s`. The first run against the real
 * server (02.12.2026) failed with `tmpdir()` and `%C`: 62 characters of
 * `/var/folders/…/T/bm-fb-XXXXXX/`, 40 of `%C` and 17 of ssh's suffix make
 * 119, more than the 103 a socket's path may hold. Throws where even `s`
 * does not fit, before ssh is asked.
 */
export function controlPathIn(socketDir: string): string {
  const path = join(socketDir, 's')
  const over = Buffer.byteLength(path) + SSH_SOCKET_SUFFIX - SOCKET_PATH_MAX
  if (over > 0) {
    throw new Error(`Der Pfad für die ssh-Verbindung ist ${over} Byte zu lang für einen Unix-Socket (höchstens ${SOCKET_PATH_MAX} Byte samt ${SSH_SOCKET_SUFFIX} Byte, die ssh anhängt): ${path}`)
  }
  return path
}

function run(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    // stdin is not handed over: ssh must not read the keys meant for the tool.
    const child = spawn('ssh', args, { stdio: ['ignore', 'pipe', 'pipe'] })
    const out: Buffer[] = []
    const err: Buffer[] = []
    child.stdout.on('data', (b: Buffer) => out.push(b))
    child.stderr.on('data', (b: Buffer) => err.push(b))
    child.on('error', reject)
    child.on('close', (code) => code === 0
      ? resolve(Buffer.concat(out).toString('utf8'))
      : reject(new Error(`ssh endete mit ${code}: ${Buffer.concat(err).toString('utf8').trim().slice(0, 300)}`)))
  })
}

export function remoteInbox(host: string, stateDir: string = REMOTE_STATE_DIR): Inbox {
  checkedHost(host)
  remoteCommand(stateDir, { kind: 'list' })
  // The socket only, never content. Under `/tmp`, not `tmpdir()`: macOS's
  // `/var/folders/…/T/` is too long for a socket (see `controlPathIn`).
  // `/tmp` is world-writable, but `mkdtemp` makes the directory with mode
  // 0700, so only this user reaches the socket in it.
  const socketDir = mkdtempSync('/tmp/bm-fb-')
  const controlPath = controlPathIn(socketDir)
  const call = (op: RemoteOp) => run(sshArgs(controlPath, host, remoteCommand(stateDir, op)))
  return {
    where: `${host}:${stateDir}/${SITE_FEEDBACK_DIR}/${SITE_FEEDBACK_INBOX}`,
    list: async () => sortedNames((await call({ kind: 'list' })).split('\n').map((s) => s.trim())),
    read: async (name) => parseStored(await call({ kind: 'read', name })),
    remove: async (name) => {
      await call({ kind: 'delete', name })
    },
    readExpired: async () => parseExpired(await call({ kind: 'read-expired' })),
    takeExpired: async (n) => {
      const now = parseExpired(await call({ kind: 'read-expired' }))
      await call({ kind: 'write-expired', count: Math.max(0, now - n) })
    },
    close: async () => {
      await run(['-o', `ControlPath=${controlPath}`, '-O', 'exit', checkedHost(host)]).catch(() => {})
      rmSync(socketDir, { recursive: true, force: true })
    },
  }
}
