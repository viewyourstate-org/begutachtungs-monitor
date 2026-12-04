/**
 * One reading at a time (`scripts/feedback/monthLock.ts`, 04.12.2026):
 * the lock file, with real files in a temporary folder and the question
 * whether a process runs faked.
 */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { processAlive, takeMonthLock } from '../scripts/feedback/monthLock'

const dirs: string[] = []
function lockPath(): string {
  const d = mkdtempSync(join(tmpdir(), 'bm-month-lock-'))
  dirs.push(d)
  return join(d, 'feedback-month.lock')
}
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true })
})

const running = (pids: number[]) => (pid: number) => pids.includes(pid)

describe('takeMonthLock', () => {
  it('takes a free lock, writes its process and removes the file on release', () => {
    const path = lockPath()
    const lock = takeMonthLock(path, 100, running([100]))
    expect('release' in lock).toBe(true)
    expect(readFileSync(path, 'utf8')).toBe('100\n')
    if ('release' in lock) lock.release()
    expect(existsSync(path)).toBe(false)
  })

  it('refuses while the holder runs, and names it', () => {
    const path = lockPath()
    takeMonthLock(path, 100, running([100]))
    expect(takeMonthLock(path, 200, running([100, 200]))).toEqual({ heldBy: 100 })
    expect(readFileSync(path, 'utf8')).toBe('100\n')
  })

  it('takes over a lock whose process is gone', () => {
    const path = lockPath()
    writeFileSync(path, '100\n')
    const lock = takeMonthLock(path, 200, running([200]))
    expect('release' in lock).toBe(true)
    expect(readFileSync(path, 'utf8')).toBe('200\n')
  })

  it('takes over a lock file that names no process', () => {
    for (const content of ['', 'kaputt', '-3']) {
      const path = lockPath()
      writeFileSync(path, content)
      expect('release' in takeMonthLock(path, 200, running([200]))).toBe(true)
    }
  })

  it('leaves a lock alone on release once another run has taken it over', () => {
    const path = lockPath()
    const first = takeMonthLock(path, 100, running([100]))
    writeFileSync(path, '300\n')
    if ('release' in first) first.release()
    expect(readFileSync(path, 'utf8')).toBe('300\n')
  })

  it('counts this process as running and a free number as gone', () => {
    expect(processAlive(process.pid)).toBe(true)
    expect(processAlive(2 ** 22 + 12345)).toBe(false)
  })
})
