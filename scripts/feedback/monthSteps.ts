/**
 * The steps of `pnpm feedback:month` without git, the terminal, the clock
 * or a process (02.12.2026). `month.ts` hands them in; the tests hand in
 * fakes. Why the command exists and what it never does: `month.ts`.
 */
import { formatEntriesFile, parseEntriesFile } from './entriesFile'
import { HOST_ENV } from './inbox'
import { refusal, TEXT } from './session'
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
  serverNotStarted: 'Ollama ließ sich nicht starten. Das Lesewerkzeug sagt gleich, wie es ohne Modell weitergeht.',
  serverStopped: 'Ollama wieder beendet.',
  readerFailed: (why: string) => `Das Lesewerkzeug ließ sich nicht starten (${why}).`,
  nothingNew: 'Die Einträge-Datei ist unverändert. Es gibt nichts zu committen.',
  diffHead: 'Das kommt in den Commit:',
  askCommit: (kept: number, dropped: number, expired: number) =>
    `Behalten: ${kept} · Verworfen: ${dropped}${expired > 0 ? ` · Ungelesen gelöscht: ${expired}` : ''}. Lokal committen (kein Push)? [j] ja  [n] nein`,
  committed: (hash: string, branch: string) => `Committet als ${hash} auf ${branch}. Nicht gepusht.`,
  notCommitted: (path: string) => `Nicht committet. ACHTUNG: Die Originale sind gelöscht. Die Umformulierungen stehen nur in ${path}, bis sie committet sind.`,
  commitFailed: (why: string, path: string) => `ACHTUNG: Der Commit ging nicht (${why}). Die Originale sind gelöscht, die Umformulierungen stehen nur in ${path}. Bitte von Hand committen.`,
  noReason: 'ohne Meldung',
  readerBroke: 'Das Lesen endete mit einem Fehler. Am Server können noch Einträge warten. Die Auswertung des Monats kommt erst nach einem Lesen, das ganz durchgelaufen ist.',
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
  /** `pnpm feedback:read` with these arguments; resolves with its exit code. */
  runReader: (args: string[]) => Promise<number>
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

/** Step 4. What the reading tool gets: only what was given on the command line. */
export function readerArgs(o: MonthOptions): string[] {
  const args: string[] = []
  if (o.host) args.push('--host', o.host)
  if (o.dir) args.push('--dir', o.dir)
  if (o.state) args.push('--state', o.state)
  if (o.model) args.push('--model', o.model)
  if (o.noModel) args.push('--no-model')
  return args
}

const sum = (f: SiteFeedbackEntriesFile, key: 'dropped' | 'expired') => f.months.reduce((n, m) => n + m[key], 0)

/** Step 5. The exit code. */
async function commitEntries(deps: MonthDeps, day: string, branch: string, trial: boolean): Promise<number> {
  const { git, ui } = deps
  const path = ENTRIES_PATH
  const shown = git(['show', `HEAD:${path}`])
  const before = shown.ok ? parseEntriesFile(shown.stdout) : EMPTY
  const after = parseEntriesFile(deps.readFile(path))
  if (formatEntriesFile(before) === formatEntriesFile(after)) {
    ui.print(MONTH_TEXT.nothingNew)
    return 0
  }
  ui.print(MONTH_TEXT.diffHead)
  ui.print(git(['--no-pager', 'diff', '--', path]).stdout.trimEnd())
  const known = new Set(before.entries.map((e) => e.id))
  const kept = after.entries.filter((e) => !known.has(e.id)).length
  const dropped = sum(after, 'dropped') - sum(before, 'dropped')
  const expired = sum(after, 'expired') - sum(before, 'expired')
  if (await ui.ask(MONTH_TEXT.askCommit(kept, dropped, expired)) !== 'j') {
    ui.print(MONTH_TEXT.notCommitted(path))
    return 0
  }
  const committed = git(['commit', '-q', '-m', commitSubject(day, kept, dropped, expired, trial), '-m', COMMIT_BODY, '--', path])
  if (!committed.ok) {
    ui.fail(MONTH_TEXT.commitFailed(why(committed), path))
    return 1
  }
  ui.print(MONTH_TEXT.committed(git(['rev-parse', '--short', 'HEAD']).stdout.trim(), branch))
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
    ui.fail(TEXT.refuseTty)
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

  const today = deps.today()
  const branch = `feedback-${o.month ?? nextRoundMonth(readGroups(deps), today)}`
  const stop = await onMonthBranch(deps, branch, base)
  if (stop !== null) return stop

  const server = o.noModel ? null : await startModelServer(deps)
  let code: number
  let readerBroke: boolean
  try {
    try {
      readerBroke = (await deps.runReader(readerArgs(o))) !== 0
    } catch (err) {
      readerBroke = true
      ui.print(MONTH_TEXT.readerFailed(err instanceof Error ? err.message : String(err)))
    }
    // Also after a broken reading: each original is deleted as it is decided,
    // so the rewrites of a reading that stopped half-way still need the commit.
    code = await commitEntries(deps, today, branch, Boolean(o.dir))
  } finally {
    if (server) {
      server.stop()
      ui.print(MONTH_TEXT.serverStopped)
    }
  }
  if (readerBroke) {
    ui.print(MONTH_TEXT.readerBroke)
    return code !== 0 ? code : 1
  }
  ui.print(MONTH_TEXT.next)
  return code
}
