/**
 * One reading at a time (`scripts/feedback/monthLock.ts`, 04.12.2026):
 * each run's own file in a real temporary folder, with the question
 * whether a process is a running reading faked, and once asked of `ps`.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { announceRun, decideRun, isReading, lockFileName, takeMonthLock } from '../scripts/feedback/monthLock'

const dirs: string[] = []
function lockDir(): string {
  const d = mkdtempSync(join(tmpdir(), 'bm-month-lock-'))
  dirs.push(d)
  return d
}
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true })
})

const running = (pids: number[]) => (pid: number) => pids.includes(pid)
/** A run's file as if written `secondsAgo` before now. */
function fileOf(dir: string, pid: number, secondsAgo: number): void {
  const path = join(dir, lockFileName(pid))
  writeFileSync(path, `${pid}\n`)
  const t = Date.now() / 1000 - secondsAgo
  utimesSync(path, t, t)
}

function timesOf(dir: string, pid: number): [Date, Date] {
  const t = statSync(join(dir, lockFileName(pid))).mtime
  return [t, t]
}

describe('takeMonthLock', () => {
  it('holds when no other reading runs, and takes its file back on release', () => {
    const dir = lockDir()
    const lock = takeMonthLock(dir, 100, running([100]))
    expect('release' in lock).toBe(true)
    expect(readdirSync(dir)).toEqual([lockFileName(100)])
    if ('release' in lock) lock.release()
    expect(readdirSync(dir)).toEqual([])
  })

  it('yields to a reading that runs, names it, and leaves its file alone', () => {
    const dir = lockDir()
    fileOf(dir, 100, 5)
    expect(takeMonthLock(dir, 200, running([100, 200]))).toEqual({ heldBy: 100 })
    expect(readdirSync(dir)).toEqual([lockFileName(100)])
  })

  it('counts a file that is still being written as a running reading', () => {
    // The race of a single lock file: created empty, written a moment later.
    const dir = lockDir()
    writeFileSync(join(dir, lockFileName(100)), '')
    expect(takeMonthLock(dir, 200, running([100, 200]))).toEqual({ heldBy: 100 })
  })

  it('lets exactly one of two runs that announce themselves at once go on, the same one for both', () => {
    const dir = lockDir()
    announceRun(dir, 300)
    announceRun(dir, 200)
    // The same moment for both: then the lower process number wins.
    fileOf(dir, 300, 0)
    utimesSync(join(dir, lockFileName(200)), ...timesOf(dir, 300))
    const both = running([200, 300])
    expect('release' in decideRun(dir, 200, both)).toBe(true)
    expect(decideRun(dir, 300, both)).toEqual({ heldBy: 200 })
  })

  it('lets the older of two interleaved runs go on, and the newer yield', () => {
    const dir = lockDir()
    announceRun(dir, 200)
    fileOf(dir, 200, 2)
    announceRun(dir, 100)
    const both = running([100, 200])
    expect(decideRun(dir, 100, both)).toEqual({ heldBy: 200 })
    expect('release' in decideRun(dir, 200, both)).toBe(true)
  })

  it('removes the file of a reading that is gone, or whose number another program has now', () => {
    const dir = lockDir()
    fileOf(dir, 100, 60)
    const lock = takeMonthLock(dir, 200, running([200]))
    expect('release' in lock).toBe(true)
    expect(existsSync(join(dir, lockFileName(100)))).toBe(false)
  })

  it('ignores files that are no lock of a reading', () => {
    const dir = lockDir()
    writeFileSync(join(dir, 'HEAD'), 'ref: refs/heads/main\n')
    writeFileSync(join(dir, 'feedback-month.lock'), '100\n')
    expect('release' in takeMonthLock(dir, 200, running([100, 200]))).toBe(true)
  })
})

describe('isReading', () => {
  it('knows a reading by its command line, and nothing else by its number alone', async () => {
    expect(isReading(process.pid)).toBe(false)
    const child = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 5000)', 'scripts/feedback/month.ts'], { stdio: 'ignore' })
    try {
      await new Promise((r) => setTimeout(r, 200))
      expect(isReading(child.pid!)).toBe(true)
    } finally {
      child.kill()
    }
    expect(isReading(2 ** 22 + 12345)).toBe(false)
  })
})
