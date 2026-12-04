/**
 * One reading at a time per repository (04.12.2026, maintainer). Two runs
 * of `pnpm feedback:month` (a second click on the Dock icon is enough)
 * would open two windows on the same inbox, and each could carry out its
 * decisions: delete the same originals and write the entries file twice.
 *
 * Each run writes a file of its own, named by its process, into the
 * repository's shared git folder: every worktree sees it and git never
 * lists it. Then it looks at the others. A file whose process is gone, or
 * is no longer a reading (a crash, a closed Terminal, the number given to
 * another program), is removed; a crashed run must not block the next
 * month. Of the live ones the oldest file wins, by its time and then its
 * process number, which every run reads alike, so exactly one goes on and
 * the others take their files back. No run ever deletes a live run's
 * file, which is where a single shared lock file races.
 */
import { spawnSync } from 'node:child_process'
import { readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** Held: release it at the end. Refused: the process that holds it. */
export type MonthLock = { release: () => void } | { heldBy: number }

const FILE_RE = /^feedback-month\.(\d+)\.lock$/

/**
 * Whether this process runs and is a reading: its command line names
 * `feedback/month`. A bare „is it alive" would take a number the system
 * gave to another program after a crash for a reading, for good.
 */
export function isReading(pid: number): boolean {
  const ps = spawnSync('ps', ['-o', 'command=', '-p', String(pid)], { encoding: 'utf8' })
  return ps.status === 0 && ps.stdout.includes('feedback/month')
}

export const lockFileName = (pid: number): string => `feedback-month.${pid}.lock`

function remove(path: string): void {
  try {
    unlinkSync(path)
  } catch {
    // Gone already.
  }
}

/** `dir` is the repository's shared git folder; `alive` is `isReading` but in tests. */
export function takeMonthLock(dir: string, pid: number = process.pid, alive: (pid: number) => boolean = isReading): MonthLock {
  announceRun(dir, pid)
  return decideRun(dir, pid, alive)
}

/** Step one: this run's file. Apart from step two so a test can interleave two runs. */
export function announceRun(dir: string, pid: number): void {
  writeFileSync(join(dir, lockFileName(pid)), `${pid}\n`)
}

/** Step two: go on, or yield to the oldest reading that runs. */
export function decideRun(dir: string, pid: number, alive: (pid: number) => boolean): MonthLock {
  const own = join(dir, lockFileName(pid))
  const ownTime = statSync(own).mtimeMs

  const rivals: { pid: number; time: number }[] = []
  for (const name of readdirSync(dir)) {
    const other = Number(FILE_RE.exec(name)?.[1])
    if (!other || other === pid) continue
    const path = join(dir, name)
    if (!alive(other)) {
      remove(path)
      continue
    }
    try {
      rivals.push({ pid: other, time: statSync(path).mtimeMs })
    } catch {
      // Released between the listing and now.
    }
  }

  const before = (a: { pid: number; time: number }, b: { pid: number; time: number }) =>
    a.time < b.time || (a.time === b.time && a.pid < b.pid)
  const first = rivals.reduce<{ pid: number; time: number } | null>((best, r) => (!best || before(r, best) ? r : best), null)
  if (first && before(first, { pid, time: ownTime })) {
    remove(own)
    return { heldBy: first.pid }
  }
  return { release: () => remove(own) }
}
