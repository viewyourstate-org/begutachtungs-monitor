/**
 * One reading at a time per checkout (04.12.2026, maintainer). Two runs of
 * `pnpm feedback:month` (a second click on the Dock icon is enough) would
 * open two windows on the same inbox, and each could carry out its
 * decisions: delete the same originals and write the entries file twice.
 *
 * The lock is a file holding the process number, created exclusively, in
 * the repository's shared git folder, so every worktree of the checkout
 * sees it and git never lists it. A lock whose process is gone (a crash, a
 * closed Terminal) is taken over: a run that died must not block the next
 * month. Releasing removes the file only while it is still this run's.
 */
import { closeSync, openSync, readFileSync, unlinkSync, writeSync } from 'node:fs'

/** Held: release it at the end. Refused: the process that holds it. */
export type MonthLock = { release: () => void } | { heldBy: number }

/** The file's name in the git folder. */
export const LOCK_NAME = 'feedback-month.lock'

/** Whether a process with this number runs; one of another user counts as running. */
export function processAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === 'EPERM'
  }
}

function holderOf(path: string): number | null {
  try {
    const pid = Number(readFileSync(path, 'utf8').trim())
    return Number.isInteger(pid) && pid > 0 ? pid : null
  } catch {
    return null
  }
}

export function takeMonthLock(path: string, pid: number = process.pid, alive: (pid: number) => boolean = processAlive): MonthLock {
  // Twice at most: once more after taking over a lock whose process is gone.
  for (let attempt = 0; attempt < 2; attempt++) {
    let fd: number
    try {
      fd = openSync(path, 'wx')
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err
      const holder = holderOf(path)
      if (holder !== null && holder !== pid && alive(holder)) return { heldBy: holder }
      try {
        unlinkSync(path)
      } catch {
        // Another run removed it first; the next attempt sees which of us wins.
      }
      continue
    }
    try {
      writeSync(fd, `${pid}\n`)
    } finally {
      closeSync(fd)
    }
    return {
      release: () => {
        if (holderOf(path) !== pid) return
        try {
          unlinkSync(path)
        } catch {
          // Gone already.
        }
      },
    }
  }
  // Two runs took over the same dead lock at once and the other won.
  return { heldBy: holderOf(path) ?? 0 }
}
