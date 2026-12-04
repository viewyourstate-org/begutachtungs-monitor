/**
 * The steps of `pnpm feedback:month` without git, the terminal, the clock
 * or a process (02.12.2026). `month.ts` hands them in; the tests hand in
 * fakes. Why the command exists and what it never does: `month.ts`.
 */
import { formatEntriesFile, parseEntriesFile } from './entriesFile'
import { HOST_ENV } from './inbox'
import type { MonthLock } from './monthLock'
import { DEFAULT_MODEL } from './rewrite'
import type { EntriesChange } from './types'
import { isDay, isMonthId, monthOfDay, siteFeedbackLastRound } from '../../shared/utils/siteFeedbackRounds'
import type { SiteFeedbackEntriesFile, SiteFeedbackGroupsFile } from '../../shared/utils/siteFeedbackData'

/** The entries file, below the current directory. */
export const ENTRIES_PATH = 'shared/data/site-feedback-entries.json'
export const GROUPS_PATH = 'shared/data/site-feedback-groups.json'

const BASE_RE = /^[A-Za-z0-9._/-]+$/
const SERVER_POLL_MS = 500
const SERVER_WAIT_MS = 20_000

/** Every text the command shows, in one place. German, short, plain. */
export const MONTH_TEXT = {
  refuseClaude: 'Abgebrochen: Dieses Werkzeug läuft hier in einer KI-Sitzung (CLAUDECODE ist gesetzt). Die Originale gingen damit an den Anbieter der KI und in das Protokoll der Sitzung. Bitte in einem normalen Terminal starten.',
  // 03.12.2026: the originals no longer pass through the terminal (they
  // stand in the app's window), but its questions do: a person answers
  // them, not a script.
  busy: (pid: number) => `Abgebrochen: In diesem Projekt läuft schon eine Auswertung (Prozess ${pid}), hier oder in einem anderen Arbeitsordner. Erst diese beenden, dann neu starten.`,
  refuseTty: 'Abgebrochen: Ein- oder Ausgabe ist kein Terminal. Die Fragen dieses Befehls beantwortet eine Person, kein Skript. Bitte direkt in einem Terminal starten.',
  usage: 'Aufruf: pnpm feedback:month -- --host <ssh-Ziel> [--state <Zustandsordner am Server>]\n   oder: pnpm feedback:month -- --dir <Zustandsordner>   (Probe mit erfundenen Einträgen)\nWeitere Optionen: --month <JJJJ-MM>, --base <Zweig, sonst main>, --model <Name>, --no-model',
  badMonth: (m: string) => `Abgebrochen: „${m}" ist kein Monat der Form JJJJ-MM.`,
  noBase: (b: string) => `Abgebrochen: Den Zweig „${b}" gibt es nicht.`,
  notARepo: 'Abgebrochen: Hier ist kein Git-Arbeitsordner.',
  detached: 'Abgebrochen: Hier ist kein Zweig ausgecheckt. Nichts wurde gelesen.',
  onBranch: (b: string) => `Zweig ${b} ist ausgecheckt.`,
  askSwitch: (current: string, dirty: number, target: string, newFrom: string | null) =>
    `Dieser Arbeitsordner steht auf „${current}"${dirty === 1 ? ', 1 geänderte Datei geht mit' : dirty > 1 ? `, ${dirty} geänderte Dateien gehen mit` : ''}.\n` +
    `Für die Auswertung auf „${target}" wechseln${newFrom ? ` (neu, von ${newFrom})` : ''}? [j] ja  [n] nein, beenden`,
  switchFailed: (why: string) => `Abgebrochen: Der Wechsel ging nicht (${why}). Nichts wurde gelesen.`,
  declined: 'Beendet. Nichts wurde gelesen.',
  serverStarting: 'Ollama läuft nicht und wird für dieses Lesen gestartet …',
  serverStarted: 'Ollama läuft.',
  serverNotStarted: 'Ollama ließ sich nicht starten. Die Auswertung zeigt es an; jede Neufassung lässt sich dort auch von Hand schreiben.',
  serverStopped: 'Ollama wieder beendet.',
  appFailed: (why: string) => `Die Auswertung ließ sich nicht öffnen oder brach ab (${why}).`,
  closedEarly: 'Das Fenster wurde geschlossen, bevor abgeschlossen war. Nichts wurde gelöscht: Alle Einträge liegen weiter am Server.',
  nothingNew: 'Die Einträge-Datei ist unverändert. Es gibt nichts zu committen.',
  diffHead: 'Das kommt in den Commit:',
  askCommit: (kept: number, dropped: number, expired: number) =>
    `Behalten: ${kept} · Verworfen: ${dropped}${expired > 0 ? ` · Ungelesen gelöscht: ${expired}` : ''}. Lokal committen (kein Push)? [j] ja  [n] nein`,
  committed: (hash: string, branch: string) => `Committet als ${hash} auf ${branch}. Nicht gepusht.`,
  notCommitted: (path: string) => `Nicht committet. ACHTUNG: Die Originale sind gelöscht. Die Umformulierungen stehen nur in ${path}, bis sie committet sind.`,
  commitFailed: (why: string, path: string) => `ACHTUNG: Der Commit ging nicht (${why}). Die Originale sind gelöscht, die Umformulierungen stehen nur in ${path}. Bitte von Hand committen.`,
  noReason: 'ohne Meldung',
  readerBroke: 'Das Lesen endete mit einem Fehler. Am Server können noch Einträge warten. Die Auswertung des Monats kommt erst nach einem Lesen, das ganz durchgelaufen ist.',
  nothingToRead: 'Nichts zu lesen: Am Server wartet kein Eintrag, und keiner wurde ungelesen gelöscht.',
  next: 'Als Nächstes: die Auswertung des Monats (.claude/skills/feedback-round). Gepusht wird erst danach.',
} as const

export const COMMIT_BODY = 'Rewrites of readers\' entries to the monitor, each kept by a person\'s decision in pnpm feedback:month. Not to be pushed before the month\'s round has read them (.claude/skills/feedback-round).'

export function commitSubject(day: string, kept: number, dropped: number, expired: number, trial: boolean): string {
  return `Feedback entries read on ${day}: ${kept} kept, ${dropped} dropped` +
    (expired > 0 ? `, ${expired} deleted unread` : '') +
    (trial ? ' (trial with a local directory)' : '')
}

/** What was given on the command line; null where absent. */
export interface MonthOptions {
  host: string | null
  dir: string | null
  state: string | null
  month: string | null
  base: string | null
  model: string | null
  noModel: boolean
}

export interface GitResult {
  ok: boolean
  stdout: string
  stderr: string
}

/** A model server this command started. */
export interface ServerHandle {
  /** Why it is gone (it could not be spawned or it exited), or null while it runs. */
  failed: () => string | null
  stop: () => void
}

/**
 * Why the reading must not run here, or null. Remote mode only: a local
 * directory holds made-up entries for a trial, and the tests drive it.
 */
export function refusal(env: NodeJS.ProcessEnv, stdinTty: boolean, stdoutTty: boolean): string | null {
  if (env.CLAUDECODE) return MONTH_TEXT.refuseClaude
  if (!stdinTty || !stdoutTty) return MONTH_TEXT.refuseTty
  return null
}

/** What the reading app is handed: where to read, and the commit as two calls. */
export interface AppContext {
  host: string | null
  dir: string | null
  state: string | null
  /** Null: no model, every rewrite by hand. */
  model: string | null
  branch: string
  trial: boolean
  /** What the entries file holds that HEAD does not; null when nothing. */
  pendingCommit: () => EntriesChange | null
  /** The local commit of the entries file alone. Never a push. */
  commit: () => { hash: string } | { why: string }
}

/**
 * How the reading app ended. `nothing`: no entry waited and none expired,
 * so no window opened. `applied`: the decisions were carried out;
 * `incomplete`: then not all of them (a file that could not be written, an
 * original that could not be deleted), and the app said which.
 */
export interface AppOutcome {
  end: 'finished' | 'window-closed' | 'chrome-quit' | 'interrupted' | 'never-connected' | 'nothing' | 'failed'
  why?: string
  applied: boolean
  incomplete: boolean
  /** The short hash, when the app committed. */
  committed: string | null
}

export interface MonthUi {
  print: (s: string) => void
  /** A message that ends the command. */
  fail: (s: string) => void
  /** One line of input, lower-cased and trimmed. */
  ask: (prompt: string) => Promise<string>
}

export interface MonthDeps {
  options: MonthOptions
  env: NodeJS.ProcessEnv
  stdinTty: boolean
  stdoutTty: boolean
  ui: MonthUi
  /** git with these arguments, no shell. */
  git: (args: string[]) => GitResult
  readFile: (path: string) => string
  /** The Vienna calendar day, `YYYY-MM-DD`. */
  today: () => string
  checkModel: () => Promise<'ok' | 'no-server' | 'no-model'>
  startServer: () => ServerHandle
  sleep: (ms: number) => Promise<void>
  /** The reading app; resolves when its window is gone. */
  runApp: (ctx: AppContext) => Promise<AppOutcome>
  /** The one reading this repository may run at a time, in any worktree (`monthLock.ts`). */
  lock: () => MonthLock
}

const EMPTY: SiteFeedbackEntriesFile = { entries: [], months: [] }

/** The month after `month`: `2026-12` → `2027-01`. */
export function nextMonth(month: string): string {
  const y = Number(month.slice(0, 4))
  const m = Number(month.slice(5, 7))
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`
}

/** The month the next round closes: after the last round, else the first collected, else today's. */
export function nextRoundMonth(groups: SiteFeedbackGroupsFile | null, today: string): string {
  const last = groups ? siteFeedbackLastRound(groups) : null
  if (last && isMonthId(last.month)) return nextMonth(last.month)
  if (groups?.collectingSince && isDay(groups.collectingSince)) return monthOfDay(groups.collectingSince)
  return monthOfDay(today)
}

function readGroups(deps: MonthDeps): SiteFeedbackGroupsFile | null {
  try {
    const raw = JSON.parse(deps.readFile(GROUPS_PATH)) as Partial<SiteFeedbackGroupsFile>
    if (!raw || !Array.isArray(raw.rounds)) return null
    return { collectingSince: typeof raw.collectingSince === 'string' ? raw.collectingSince : null, rounds: raw.rounds, groups: [] }
  } catch {
    return null
  }
}

function why(r: GitResult): string {
  return r.stderr.trim() || r.stdout.trim() || MONTH_TEXT.noReason
}

/** Step 2. Null: on the month's branch, go on. A number: stop with that exit code. */
async function onMonthBranch(deps: MonthDeps, target: string, base: string): Promise<number | null> {
  const { git, ui } = deps
  if (!git(['rev-parse', '--is-inside-work-tree']).ok) {
    ui.fail(MONTH_TEXT.notARepo)
    return 1
  }
  const current = git(['branch', '--show-current']).stdout.trim()
  if (!current) {
    ui.fail(MONTH_TEXT.detached)
    return 1
  }
  if (current === target) {
    ui.print(MONTH_TEXT.onBranch(target))
    return null
  }
  const exists = git(['rev-parse', '--verify', '--quiet', `refs/heads/${target}`]).ok
  const dirty = git(['status', '--porcelain']).stdout.split('\n').filter((l) => l.trim()).length
  if (await ui.ask(MONTH_TEXT.askSwitch(current, dirty, target, exists ? null : base)) !== 'j') {
    ui.print(MONTH_TEXT.declined)
    return 0
  }
  if (!exists && !git(['rev-parse', '--verify', '--quiet', `${base}^{commit}`]).ok) {
    ui.fail(MONTH_TEXT.noBase(base))
    return 1
  }
  const switched = git(exists ? ['switch', target] : ['switch', '-c', target, base])
  if (!switched.ok) {
    ui.fail(MONTH_TEXT.switchFailed(why(switched)))
    return 1
  }
  ui.print(MONTH_TEXT.onBranch(target))
  return null
}

/** Step 3. The server when this command started it, else null. */
async function startModelServer(deps: MonthDeps): Promise<ServerHandle | null> {
  const { ui } = deps
  if (await deps.checkModel() !== 'no-server') return null
  ui.print(MONTH_TEXT.serverStarting)
  let server: ServerHandle
  try {
    server = deps.startServer()
  } catch {
    ui.print(MONTH_TEXT.serverNotStarted)
    return null
  }
  for (let waited = 0; waited < SERVER_WAIT_MS; waited += SERVER_POLL_MS) {
    await deps.sleep(SERVER_POLL_MS)
    if (server.failed() !== null) break
    if (await deps.checkModel() !== 'no-server') {
      ui.print(MONTH_TEXT.serverStarted)
      return server
    }
  }
  server.stop()
  ui.print(MONTH_TEXT.serverNotStarted)
  return null
}

const sum = (f: SiteFeedbackEntriesFile, key: 'dropped' | 'expired') => f.months.reduce((n, m) => n + m[key], 0)

type FileDeps = Pick<MonthDeps, 'git' | 'readFile'>

/** What the entries file holds that HEAD does not; null when they are the same. */
export function entriesChange(deps: FileDeps): EntriesChange | null {
  const shown = deps.git(['show', `HEAD:${ENTRIES_PATH}`])
  const before = shown.ok ? parseEntriesFile(shown.stdout) : EMPTY
  const after = parseEntriesFile(deps.readFile(ENTRIES_PATH))
  if (formatEntriesFile(before) === formatEntriesFile(after)) return null
  const known = new Set(before.entries.map((e) => e.id))
  return {
    kept: after.entries.filter((e) => !known.has(e.id)).length,
    dropped: sum(after, 'dropped') - sum(before, 'dropped'),
    expired: sum(after, 'expired') - sum(before, 'expired'),
  }
}

/** The local commit of the entries file alone: no add, no push. */
export function commitEntriesFile(deps: FileDeps, day: string, change: EntriesChange, trial: boolean): { hash: string } | { why: string } {
  const committed = deps.git(['commit', '-q', '-m', commitSubject(day, change.kept, change.dropped, change.expired, trial), '-m', COMMIT_BODY, '--', ENTRIES_PATH])
  if (!committed.ok) return { why: why(committed) }
  return { hash: deps.git(['rev-parse', '--short', 'HEAD']).stdout.trim() }
}

/**
 * Step 5, in the terminal: the commit the app did not make, because its
 * window was closed before or the commit was declined there. The exit code.
 */
async function commitEntries(deps: MonthDeps, day: string, branch: string, trial: boolean): Promise<number> {
  const { git, ui } = deps
  const change = entriesChange(deps)
  if (!change) {
    ui.print(MONTH_TEXT.nothingNew)
    return 0
  }
  ui.print(MONTH_TEXT.diffHead)
  ui.print(git(['--no-pager', 'diff', '--', ENTRIES_PATH]).stdout.trimEnd())
  if (await ui.ask(MONTH_TEXT.askCommit(change.kept, change.dropped, change.expired)) !== 'j') {
    ui.print(MONTH_TEXT.notCommitted(ENTRIES_PATH))
    return 0
  }
  const committed = commitEntriesFile(deps, day, change, trial)
  if ('why' in committed) {
    ui.fail(MONTH_TEXT.commitFailed(committed.why, ENTRIES_PATH))
    return 1
  }
  ui.print(MONTH_TEXT.committed(committed.hash, branch))
  return 0
}

/** The whole command. Resolves with the exit code. */
export async function runMonth(deps: MonthDeps): Promise<number> {
  const { options: o, ui } = deps
  const host = o.host ?? (o.dir ? null : deps.env[HOST_ENV]?.trim() || null)
  if (!o.dir === !host) {
    ui.fail(MONTH_TEXT.usage)
    return 2
  }
  if (!deps.stdinTty || !deps.stdoutTty) {
    ui.fail(MONTH_TEXT.refuseTty)
    return 1
  }
  if (host) {
    const refused = refusal(deps.env, deps.stdinTty, deps.stdoutTty)
    if (refused) {
      ui.fail(refused)
      return 1
    }
  }
  if (o.month !== null && !isMonthId(o.month)) {
    ui.fail(MONTH_TEXT.badMonth(o.month))
    return 2
  }
  const base = o.base ?? 'main'
  if (!BASE_RE.test(base) || base.startsWith('-')) {
    ui.fail(MONTH_TEXT.noBase(base))
    return 2
  }

  // Before the branch: a second run must not even switch it.
  const lock = deps.lock()
  if ('heldBy' in lock) {
    ui.fail(MONTH_TEXT.busy(lock.heldBy))
    return 1
  }
  try {
    return await readMonth(deps, host, base)
  } finally {
    lock.release()
  }
}

/** The command once the lock is held: the branch, the model, the app, the commit. */
async function readMonth(deps: MonthDeps, host: string | null, base: string): Promise<number> {
  const { options: o, ui } = deps
  const today = deps.today()
  const branch = `feedback-${o.month ?? nextRoundMonth(readGroups(deps), today)}`
  const stop = await onMonthBranch(deps, branch, base)
  if (stop !== null) return stop

  const trial = Boolean(o.dir)
  const server = o.noModel ? null : await startModelServer(deps)
  let code: number
  let outcome: AppOutcome
  try {
    try {
      outcome = await deps.runApp({
        host,
        dir: o.dir,
        state: o.state,
        model: o.noModel ? null : o.model ?? DEFAULT_MODEL,
        branch,
        trial,
        pendingCommit: () => entriesChange(deps),
        commit: () => {
          const change = entriesChange(deps)
          return change ? commitEntriesFile(deps, today, change, trial) : { why: MONTH_TEXT.nothingNew }
        },
      })
    } catch (err) {
      outcome = { end: 'failed', why: err instanceof Error ? err.message : String(err), applied: false, incomplete: false, committed: null }
    }
    if (outcome.end === 'failed') ui.print(MONTH_TEXT.appFailed(outcome.why ?? MONTH_TEXT.noReason))
    else if (outcome.end === 'nothing') ui.print(MONTH_TEXT.nothingToRead)
    else if (!outcome.applied) ui.print(MONTH_TEXT.closedEarly)
    if (outcome.committed) {
      ui.print(MONTH_TEXT.committed(outcome.committed, branch))
      code = 0
    } else {
      // Also after a broken reading: what the app carried out before it
      // broke is in the file, the originals are deleted, and only the
      // commit keeps the rewrites.
      code = await commitEntries(deps, today, branch, trial)
    }
  } finally {
    if (server) {
      server.stop()
      ui.print(MONTH_TEXT.serverStopped)
    }
  }
  if (outcome.end === 'failed' || outcome.incomplete) {
    ui.print(MONTH_TEXT.readerBroke)
    return code !== 0 ? code : 1
  }
  if (outcome.applied) ui.print(MONTH_TEXT.next)
  return code
}
