/**
 * `pnpm feedback:month` (`scripts/feedback/monthSteps.ts`, 02.12.2026):
 * the month, the branch, the model server, what the reading app is handed
 * and the commit, with git, the terminal, the processes and the app
 * faked. No real git runs here.
 */
import { describe, expect, it } from 'vitest'
import { formatEntriesFile } from '../scripts/feedback/entriesFile'
import { HOST_ENV } from '../scripts/feedback/inbox'
import type { MonthLock } from '../scripts/feedback/monthLock'
import {
  commitSubject,
  ENTRIES_PATH,
  GROUPS_PATH,
  MONTH_TEXT,
  nextRoundMonth,
  refusal,
  runMonth,
  type AppContext,
  type AppOutcome,
  type GitResult,
  type MonthDeps,
  type MonthOptions,
  type ServerHandle,
} from '../scripts/feedback/monthSteps'
import { DEFAULT_MODEL } from '../scripts/feedback/rewrite'
import type { SiteFeedbackEntriesFile, SiteFeedbackGroupsFile } from '../shared/utils/siteFeedbackData'

const EMPTY = formatEntriesFile({ entries: [], months: [] })
const READ: SiteFeedbackEntriesFile = {
  entries: [
    { id: 'f-2026-12-001', month: '2026-12', page: '/', text: 'Die Suche findet nichts.' },
    { id: 'f-2026-12-002', month: '2026-12', page: '/entwuerfe', text: 'Das Wort „ME" ist unklar.' },
  ],
  months: [{ month: '2026-12', kept: 2, dropped: 1, expired: 0 }],
}

/** Every git call of every test, for the check at the end of the file. */
const ALL_GIT: string[][] = []

interface Repo {
  inside?: boolean
  current: string
  branches: string[]
  dirty?: number
  /** The entries file at HEAD; null when HEAD has none. */
  head?: string | null
  switchFails?: string
  commitFails?: string
}

interface Run {
  deps: MonthDeps
  out: string[]
  asked: string[]
  git: string[][]
  /** What each start of the reading app was handed. */
  apps: AppContext[]
  stops: number
  started: number
  checks: number
  /** How often the lock was released. */
  released: number
}

function setup(over: {
  options?: Partial<MonthOptions>
  env?: NodeJS.ProcessEnv
  tty?: boolean
  repo?: Partial<Repo>
  answers?: string[]
  entries?: string
  groups?: SiteFeedbackGroupsFile
  models?: ('ok' | 'no-server' | 'no-model')[]
  server?: () => ServerHandle
  /** The lock as another run holds it; by default this run gets it. */
  lock?: MonthLock
} = {}): Run {
  const repo: Repo = { current: 'feedback-2026-12', branches: ['main', 'feedback-2026-12'], dirty: 0, head: EMPTY, ...over.repo }
  const answers = [...(over.answers ?? [])]
  const models = [...(over.models ?? ['ok'])]
  const run: Run = { out: [], asked: [], git: [], apps: [], stops: 0, started: 0, checks: 0, released: 0, deps: undefined as unknown as MonthDeps }
  const ok = (stdout = ''): GitResult => ({ ok: true, stdout, stderr: '' })
  const no = (stderr = ''): GitResult => ({ ok: false, stdout: '', stderr })
  const git = (args: string[]): GitResult => {
    run.git.push(args)
    ALL_GIT.push(args)
    const [a, b] = args
    if (a === 'rev-parse' && b === '--is-inside-work-tree') return repo.inside === false ? no('fatal: not a git repository') : ok('true\n')
    if (a === 'branch') return ok(`${repo.current}\n`)
    if (a === 'rev-parse' && b === '--verify') {
      const name = args[3]!.replace(/^refs\/heads\//, '').replace(/\^\{commit\}$/, '')
      return repo.branches.includes(name) ? ok('abc\n') : no()
    }
    if (a === 'rev-parse' && b === '--short') return ok('abc1234\n')
    if (a === 'status') return ok(Array.from({ length: repo.dirty ?? 0 }, (_, i) => ` M f${i}.ts\n`).join(''))
    if (a === 'switch') {
      if (repo.switchFails) return no(repo.switchFails)
      repo.current = b === '-c' ? args[2]! : b!
      return ok()
    }
    if (a === 'show') return repo.head == null ? no('fatal: path does not exist in HEAD') : ok(repo.head)
    if (a === '--no-pager' && b === 'diff') return ok('diff --git a/x b/x\n')
    if (a === 'commit') return repo.commitFails ? no(repo.commitFails) : ok()
    throw new Error(`unexpected git ${args.join(' ')}`)
  }
  run.deps = {
    options: { host: null, dir: '/tmp/probe', state: null, month: '2026-12', base: null, model: null, noModel: false, ...over.options },
    env: over.env ?? {},
    stdinTty: over.tty ?? true,
    stdoutTty: over.tty ?? true,
    ui: {
      print: (s) => run.out.push(s),
      fail: (s) => run.out.push(s),
      ask: async (p) => {
        run.asked.push(p)
        return answers.shift() ?? 'n'
      },
    },
    git,
    readFile: (path) => {
      if (path === ENTRIES_PATH) return over.entries ?? EMPTY
      if (path === GROUPS_PATH) return JSON.stringify(over.groups ?? { collectingSince: null, rounds: [], groups: [] })
      throw new Error(`unexpected file ${path}`)
    },
    today: () => '2026-12-02',
    checkModel: async () => {
      run.checks++
      return models.length > 1 ? models.shift()! : models[0]!
    },
    startServer: over.server ?? (() => {
      run.started++
      return { failed: () => null, stop: () => run.stops++ }
    }),
    sleep: async () => {},
    runApp: async (ctx) => {
      run.apps.push(ctx)
      return CARRIED_OUT
    },
    lock: () => over.lock ?? { release: () => run.released++ },
  }
  return run
}

/** A reading that was carried out and closed without a commit in the window. */
const CARRIED_OUT: AppOutcome = { end: 'finished', applied: true, incomplete: false, committed: null }

const groups = (rounds: string[], collectingSince: string | null = null): SiteFeedbackGroupsFile =>
  ({ collectingSince, rounds: rounds.map((month) => ({ month, published: `${month}-28` })), groups: [] })

describe('the month', () => {
  it('is the one after the last round, else the first collected, else today’s', () => {
    expect(nextRoundMonth(groups(['2026-09', '2026-10']), '2026-12-02')).toBe('2026-11')
    expect(nextRoundMonth(groups(['2026-12']), '2027-01-03')).toBe('2027-01')
    expect(nextRoundMonth(groups([], '2026-12-08'), '2027-01-03')).toBe('2026-12')
    expect(nextRoundMonth(groups([], null), '2027-02-14')).toBe('2027-02')
    expect(nextRoundMonth(null, '2027-02-14')).toBe('2027-02')
  })

  it('names the branch after the month from the groups file when none is given', async () => {
    const run = setup({ options: { month: null }, groups: groups(['2026-10']), repo: { current: 'feedback-2026-11' } })
    expect(await runMonth(run.deps)).toBe(0)
    expect(run.out).toContain(MONTH_TEXT.onBranch('feedback-2026-11'))
  })

  it('refuses a month that is not YYYY-MM and a base that is not a branch name', async () => {
    const bad = setup({ options: { month: '2026-13' } })
    expect(await runMonth(bad.deps)).toBe(2)
    expect(bad.out).toEqual([MONTH_TEXT.badMonth('2026-13')])
    const base = setup({ options: { base: '--force' } })
    expect(await runMonth(base.deps)).toBe(2)
    expect(base.git).toEqual([])
  })
})

describe('the branch', () => {
  it('goes on without a question on the month’s branch', async () => {
    const run = setup()
    expect(await runMonth(run.deps)).toBe(0)
    expect(run.asked).toEqual([])
    expect(run.git.some((a) => a[0] === 'switch')).toBe(false)
    expect(run.apps).toHaveLength(1)
  })

  it('creates a new branch from the base after one question, once the base is verified', async () => {
    const run = setup({ repo: { current: 'main', branches: ['main'] }, answers: ['j'] })
    expect(await runMonth(run.deps)).toBe(0)
    expect(run.asked).toHaveLength(1)
    expect(run.asked[0]).toBe(MONTH_TEXT.askSwitch('main', 0, 'feedback-2026-12', 'main'))
    expect(run.asked[0]).not.toContain('geänderte')
    const verify = run.git.findIndex((a) => a.join(' ') === 'rev-parse --verify --quiet main^{commit}')
    const sw = run.git.findIndex((a) => a.join(' ') === 'switch -c feedback-2026-12 main')
    expect(verify).toBeGreaterThan(-1)
    expect(sw).toBeGreaterThan(verify)
  })

  it('does not switch when the base is missing', async () => {
    const run = setup({ options: { base: 'release' }, repo: { current: 'main', branches: ['main'] }, answers: ['j'] })
    expect(await runMonth(run.deps)).toBe(1)
    expect(run.out).toContain(MONTH_TEXT.noBase('release'))
    expect(run.git.some((a) => a[0] === 'switch')).toBe(false)
    expect(run.apps).toEqual([])
  })

  it('switches to a branch that exists', async () => {
    const run = setup({ repo: { current: 'main' }, answers: ['j'] })
    await runMonth(run.deps)
    expect(run.asked[0]).not.toContain('neu, von')
    expect(run.git).toContainEqual(['switch', 'feedback-2026-12'])
  })

  it('ends without reading when the answer is no', async () => {
    const run = setup({ repo: { current: 'main' }, answers: ['n'] })
    expect(await runMonth(run.deps)).toBe(0)
    expect(run.out).toEqual([MONTH_TEXT.declined])
    expect(run.git.some((a) => a[0] === 'switch')).toBe(false)
    expect(run.apps).toEqual([])
  })

  it('stops on a detached HEAD and outside a repository', async () => {
    const run = setup({ repo: { current: '' } })
    expect(await runMonth(run.deps)).toBe(1)
    expect(run.out).toEqual([MONTH_TEXT.detached])
    expect(run.asked).toEqual([])
    expect(run.git.map((a) => a[0])).toEqual(['rev-parse', 'branch'])
    const outside = setup({ repo: { inside: false } })
    expect(await runMonth(outside.deps)).toBe(1)
    expect(outside.out).toEqual([MONTH_TEXT.notARepo])
  })

  it('carries git’s reason when the switch fails, and reads nothing', async () => {
    const run = setup({ repo: { current: 'main', switchFails: 'error: Your local changes would be overwritten' }, answers: ['j'] })
    expect(await runMonth(run.deps)).toBe(1)
    expect(run.out).toContain(MONTH_TEXT.switchFailed('error: Your local changes would be overwritten'))
    expect(run.apps).toEqual([])
  })

  it('names the changed files that go along, only when there are some', async () => {
    const three = setup({ repo: { current: 'main', dirty: 3 } })
    await runMonth(three.deps)
    expect(three.asked[0]).toContain('„main", 3 geänderte Dateien gehen mit.')
    const one = setup({ repo: { current: 'main', dirty: 1 } })
    await runMonth(one.deps)
    expect(one.asked[0]).toContain('„main", 1 geänderte Datei geht mit.')
  })
})

describe('the model server', () => {
  it('starts nothing and stops nothing when Ollama answers', async () => {
    const run = setup({ models: ['ok'] })
    await runMonth(run.deps)
    expect(run.started).toBe(0)
    expect(run.stops).toBe(0)
    expect(run.out).not.toContain(MONTH_TEXT.serverStopped)
  })

  it('starts Ollama when it does not run, and stops it at the end', async () => {
    const run = setup({ models: ['no-server', 'no-server', 'ok'] })
    expect(await runMonth(run.deps)).toBe(0)
    expect(run.started).toBe(1)
    expect(run.stops).toBe(1)
    const at = (s: string) => run.out.indexOf(s)
    expect(at(MONTH_TEXT.serverStarting)).toBeGreaterThan(-1)
    expect(at(MONTH_TEXT.serverStarted)).toBeGreaterThan(at(MONTH_TEXT.serverStarting))
    expect(at(MONTH_TEXT.serverStopped)).toBeGreaterThan(at(MONTH_TEXT.serverStarted))
    expect(run.out.at(-1)).toBe(MONTH_TEXT.next)
  })

  it('stops it also when a later step throws', async () => {
    const run = setup({ models: ['no-server', 'ok'], entries: 'not json' })
    await expect(runMonth(run.deps)).rejects.toThrow()
    expect(run.stops).toBe(1)
    expect(run.out).toContain(MONTH_TEXT.serverStopped)
  })

  it('goes on when Ollama cannot be started', async () => {
    const thrown = setup({ models: ['no-server'], server: () => { throw new Error('spawn ollama ENOENT') } })
    expect(await runMonth(thrown.deps)).toBe(0)
    expect(thrown.out).toContain(MONTH_TEXT.serverNotStarted)
    expect(thrown.apps).toHaveLength(1)
    let stopped = 0
    const gone = setup({ models: ['no-server'], server: () => ({ failed: () => 'spawn ollama ENOENT', stop: () => stopped++ }) })
    expect(await runMonth(gone.deps)).toBe(0)
    expect(gone.out).toContain(MONTH_TEXT.serverNotStarted)
    expect(gone.out).not.toContain(MONTH_TEXT.serverStopped)
    expect(stopped).toBe(1)
    expect(gone.apps).toHaveLength(1)
  })

  it('gives up after twenty seconds', async () => {
    const run = setup({ models: ['no-server'] })
    let slept = 0
    run.deps.sleep = async (ms) => {
      slept += ms
    }
    await runMonth(run.deps)
    expect(slept).toBe(20_000)
    expect(run.stops).toBe(1)
    expect(run.out).toContain(MONTH_TEXT.serverNotStarted)
  })

  it('never checks with --no-model', async () => {
    const run = setup({ options: { noModel: true } })
    await runMonth(run.deps)
    expect(run.checks).toBe(0)
    expect(run.apps[0]).toMatchObject({ dir: '/tmp/probe', model: null })
  })
})

describe('the reading app', () => {
  it('is handed only what was given on the command line, and the default model', async () => {
    const run = setup({ options: { dir: null, host: 'reader@box', state: '/srv/state', model: 'qwen3:14b' } })
    await runMonth(run.deps)
    expect(run.apps).toHaveLength(1)
    expect(run.apps[0]).toMatchObject({ host: 'reader@box', dir: null, state: '/srv/state', model: 'qwen3:14b', branch: 'feedback-2026-12', trial: false })
    const env = setup({ options: { dir: null }, env: { [HOST_ENV]: 'reader@box' } })
    expect(await runMonth(env.deps)).toBe(0)
    expect(env.apps[0]).toMatchObject({ host: 'reader@box', state: null, model: DEFAULT_MODEL })
    const byHand = setup({ options: { noModel: true } })
    await runMonth(byHand.deps)
    expect(byHand.apps[0]).toMatchObject({ dir: '/tmp/probe', model: null, trial: true })
  })

  it('counts the app\'s commit against HEAD and commits the entries file alone', async () => {
    const run = setup({ entries: formatEntriesFile(READ) })
    run.deps.runApp = async (ctx) => {
      expect(ctx.pendingCommit()).toEqual({ kept: 2, dropped: 1, expired: 0 })
      const done = ctx.commit()
      expect(done).toEqual({ hash: 'abc1234' })
      return { ...CARRIED_OUT, committed: 'abc1234' }
    }
    expect(await runMonth(run.deps)).toBe(0)
    // The window committed: the terminal asks nothing.
    expect(run.asked).toEqual([])
    const commits = run.git.filter((a) => a[0] === 'commit')
    expect(commits).toHaveLength(1)
    expect(commits[0]!.slice(-2)).toEqual(['--', ENTRIES_PATH])
    expect(commits[0]![3]).toBe('Feedback entries read on 2026-12-02: 2 kept, 1 dropped (trial with a local directory)')
    expect(run.out).toContain(MONTH_TEXT.committed('abc1234', 'feedback-2026-12'))
    expect(run.out.at(-1)).toBe(MONTH_TEXT.next)
  })

  it('hands the app nothing to commit when the file equals HEAD', async () => {
    const run = setup()
    run.deps.runApp = async (ctx) => {
      expect(ctx.pendingCommit()).toBeNull()
      expect(ctx.commit()).toEqual({ why: MONTH_TEXT.nothingNew })
      return CARRIED_OUT
    }
    await runMonth(run.deps)
    expect(run.git.some((a) => a[0] === 'commit')).toBe(false)
  })

  it('says that nothing was deleted when the window closed before the end, and still offers the commit', async () => {
    const run = setup({ entries: formatEntriesFile(READ), answers: ['n'] })
    run.deps.runApp = async () => ({ end: 'window-closed', applied: false, incomplete: false, committed: null })
    expect(await runMonth(run.deps)).toBe(0)
    expect(run.out).toContain(MONTH_TEXT.closedEarly)
    expect(run.out).toContain(MONTH_TEXT.notCommitted(ENTRIES_PATH))
    expect(run.out).not.toContain(MONTH_TEXT.next)
  })

  it('says so when nothing waited', async () => {
    const run = setup()
    run.deps.runApp = async () => ({ end: 'nothing', applied: false, incomplete: false, committed: null })
    expect(await runMonth(run.deps)).toBe(0)
    expect(run.out).toContain(MONTH_TEXT.nothingToRead)
    expect(run.out).not.toContain(MONTH_TEXT.closedEarly)
  })

  it('still offers the commit after a failed or incomplete reading, but announces no round and ends non-zero', async () => {
    const failing: (() => Promise<AppOutcome>)[] = [
      async () => ({ end: 'failed', why: 'Google Chrome ist nicht zu finden', applied: false, incomplete: false, committed: null }),
      async () => {
        throw new Error('ssh endete mit 255')
      },
      async () => ({ ...CARRIED_OUT, incomplete: true }),
    ]
    for (const app of failing) {
      const run = setup({ entries: formatEntriesFile(READ), answers: ['j'] })
      run.deps.runApp = app
      expect(await runMonth(run.deps)).not.toBe(0)
      expect(run.git.filter((a) => a[0] === 'commit')).toHaveLength(1)
      expect(run.out).not.toContain(MONTH_TEXT.next)
      expect(run.out.at(-1)).toBe(MONTH_TEXT.readerBroke)
    }
    const thrown = setup()
    thrown.deps.runApp = failing[1]!
    await runMonth(thrown.deps)
    expect(thrown.out).toContain(MONTH_TEXT.appFailed('ssh endete mit 255'))
  })

  it('announces the round after a reading that was carried out', async () => {
    const run = setup({ entries: formatEntriesFile(READ), answers: ['j'] })
    expect(await runMonth(run.deps)).toBe(0)
    expect(run.out.at(-1)).toBe(MONTH_TEXT.next)
    expect(run.out).not.toContain(MONTH_TEXT.readerBroke)
  })
})

describe('the commit', () => {
  it('commits nothing when the file is unchanged', async () => {
    const run = setup()
    await runMonth(run.deps)
    expect(run.out).toContain(MONTH_TEXT.nothingNew)
    expect(run.git.some((a) => a[0] === 'commit')).toBe(false)
  })

  it('commits the entries file alone after one question in the terminal, with the counts', async () => {
    const run = setup({ entries: formatEntriesFile(READ), answers: ['j'] })
    expect(await runMonth(run.deps)).toBe(0)
    expect(run.asked).toEqual([MONTH_TEXT.askCommit(2, 1, 0)])
    const commits = run.git.filter((a) => a[0] === 'commit')
    expect(commits).toHaveLength(1)
    expect(commits[0]!.slice(-2)).toEqual(['--', ENTRIES_PATH])
    expect(commits[0]![3]).toBe('Feedback entries read on 2026-12-02: 2 kept, 1 dropped (trial with a local directory)')
    expect(run.out).toContain(MONTH_TEXT.diffHead)
    expect(run.out).toContain(MONTH_TEXT.committed('abc1234', 'feedback-2026-12'))
  })

  it('counts against HEAD and names the unread deletions in host mode', async () => {
    const before: SiteFeedbackEntriesFile = { entries: [READ.entries[0]!], months: [{ month: '2026-12', kept: 1, dropped: 0, expired: 0 }] }
    const after: SiteFeedbackEntriesFile = { entries: READ.entries, months: [{ month: '2026-12', kept: 2, dropped: 1, expired: 3 }] }
    const run = setup({ options: { dir: null, host: 'reader@box' }, repo: { head: formatEntriesFile(before) }, entries: formatEntriesFile(after), answers: ['j'] })
    await runMonth(run.deps)
    expect(run.asked).toEqual([MONTH_TEXT.askCommit(1, 1, 3)])
    expect(run.git.find((a) => a[0] === 'commit')![3]).toBe(commitSubject('2026-12-02', 1, 1, 3, false))
    expect(commitSubject('2026-12-02', 1, 1, 3, false)).toBe('Feedback entries read on 2026-12-02: 1 kept, 1 dropped, 3 deleted unread')
  })

  it('counts from an empty file when HEAD has none', async () => {
    const run = setup({ repo: { head: null }, entries: formatEntriesFile(READ), answers: ['j'] })
    await runMonth(run.deps)
    expect(run.asked).toEqual([MONTH_TEXT.askCommit(2, 1, 0)])
  })

  it('warns when the answer is no', async () => {
    const run = setup({ entries: formatEntriesFile(READ), answers: ['n'] })
    expect(await runMonth(run.deps)).toBe(0)
    expect(run.git.some((a) => a[0] === 'commit')).toBe(false)
    expect(run.out).toContain(MONTH_TEXT.notCommitted(ENTRIES_PATH))
  })

  it('warns with git’s reason when the commit fails', async () => {
    const run = setup({ entries: formatEntriesFile(READ), answers: ['j'], repo: { commitFails: 'fatal: unable to create index.lock' } })
    expect(await runMonth(run.deps)).toBe(1)
    expect(run.out).toContain(MONTH_TEXT.commitFailed('fatal: unable to create index.lock', ENTRIES_PATH))
  })
})

describe('the early refusals', () => {
  it('refuses without a terminal before any git call, in both modes', async () => {
    for (const options of [{}, { dir: null, host: 'reader@box' }]) {
      const run = setup({ options, tty: false })
      expect(await runMonth(run.deps)).toBe(1)
      expect(run.out).toEqual([MONTH_TEXT.refuseTty])
      expect(run.git).toEqual([])
    }
  })

  it('refuses the server in an AI session before any git call', async () => {
    const run = setup({ options: { dir: null, host: 'reader@box' }, env: { CLAUDECODE: '1' } })
    expect(await runMonth(run.deps)).toBe(1)
    expect(run.out).toEqual([MONTH_TEXT.refuseClaude])
    expect(run.git).toEqual([])
  })

  it('stops a second reading before it touches git, and names the one that runs', async () => {
    const run = setup({ lock: { heldBy: 4242 } })
    expect(await runMonth(run.deps)).toBe(1)
    expect(run.out).toEqual([MONTH_TEXT.busy(4242)])
    expect(run.git).toEqual([])
    expect(run.apps).toEqual([])
    expect(run.started).toBe(0)
  })

  it('releases the lock after the reading, also when a step throws', async () => {
    const done = setup()
    expect(await runMonth(done.deps)).toBe(0)
    expect(done.released).toBe(1)
    const thrown = setup({ entries: 'not json' })
    await expect(runMonth(thrown.deps)).rejects.toThrow()
    expect(thrown.released).toBe(1)
  })

  it('takes no lock when it refuses early', async () => {
    const run = setup({ tty: false })
    run.deps.lock = () => {
      throw new Error('locked too early')
    }
    expect(await runMonth(run.deps)).toBe(1)
  })

  it('runs a trial with a local directory in an AI session', async () => {
    const run = setup({ env: { CLAUDECODE: '1' } })
    expect(await runMonth(run.deps)).toBe(0)
    expect(run.out).not.toContain(MONTH_TEXT.refuseClaude)
    expect(run.apps).toHaveLength(1)
  })

  it('names why: an AI session, or no terminal for the questions', () => {
    expect(refusal({ CLAUDECODE: '1' }, true, true)).toBe(MONTH_TEXT.refuseClaude)
    expect(refusal({}, false, true)).toBe(MONTH_TEXT.refuseTty)
    expect(refusal({}, true, false)).toBe(MONTH_TEXT.refuseTty)
    expect(refusal({}, true, true)).toBeNull()
    expect(MONTH_TEXT.refuseClaude).toContain('CLAUDECODE')
  })

  it('asks for exactly one of --host and --dir', async () => {
    const neither = setup({ options: { dir: null } })
    expect(await runMonth(neither.deps)).toBe(2)
    expect(neither.out).toEqual([MONTH_TEXT.usage])
    const both = setup({ options: { host: 'reader@box' } })
    expect(await runMonth(both.deps)).toBe(2)
  })
})

describe('git', () => {
  it('is never asked to push, stash, reset, check out or add', () => {
    expect(ALL_GIT.length).toBeGreaterThan(0)
    const subcommands = ALL_GIT.map((a) => a.find((x) => !x.startsWith('-')))
    for (const forbidden of ['push', 'stash', 'reset', 'checkout', 'add']) expect(subcommands).not.toContain(forbidden)
  })
})
