/**
 * „Feedback zum Monitor" (30.11.2026): the inbox on disk. One JSON file per
 * entry in `<state dir>/site-feedback/inbox/`, named by the minute it
 * arrived and twelve random hex digits (`SITE_FEEDBACK_FILE_RE`), so the
 * name alone says how old an entry is and which day it counts against.
 *
 * WRITTEN WHOLE OR NOT AT ALL. An entry is written under a temporary name
 * that the reading tool never takes (it does not match the regex), then
 * renamed: a crash mid-write leaves a temporary file, never a half entry
 * under a real name. Temporary files a crash left behind are removed by
 * `sweepSiteFeedback` after a day.
 *
 * AGE COMES FROM THE NAME, NEVER FROM mtime: a restore from a backup or a
 * copy to another disk changes mtime, and an entry must not live longer
 * because it was copied.
 *
 * Only `storeSiteFeedback` and `storeSiteFeedbackUnderCap` throw; the
 * endpoint turns that into `store-failed`. Counting answers 0 when the inbox cannot be read (the
 * write then fails and says so), and the sweep is the plugin's, which
 * warns.
 */
import { randomBytes } from 'node:crypto'
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  SITE_FEEDBACK_DIR,
  SITE_FEEDBACK_EXPIRED_FILE,
  SITE_FEEDBACK_FILE_RE,
  SITE_FEEDBACK_INBOX,
  SITE_FEEDBACK_KEEP_DAYS,
  type StoredSiteFeedback,
} from '#shared/utils/siteFeedback'
import { stateDir } from '../cache/stateDir'

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * How often the plugin sweeps (`server/plugins/siteFeedback.ts`). The sweep
 * deletes an entry this much BEFORE it turns `SITE_FEEDBACK_KEEP_DAYS` old,
 * so that no entry outlives the figure `/datenschutz` states while the
 * server runs, whenever between two sweeps it expires.
 */
export const SITE_FEEDBACK_SWEEP_INTERVAL_MS = 6 * 60 * 60 * 1000

/**
 * A temporary file: a leading dot and `.tmp`, so it can never match
 * `SITE_FEEDBACK_FILE_RE`, and the time it was started in the name, so the
 * sweep needs no mtime for it either.
 */
const TEMP_RE = /^\.incoming-(\d{13})-[0-9a-f]{12}\.tmp$/

/** `<state dir>/site-feedback`, resolved on every call (`stateDir`). */
export function siteFeedbackDir(): string {
  return stateDir(SITE_FEEDBACK_DIR)
}

/** `2026-12-01T08:15Z` → `20261201T0815Z`. */
function namePrefix(at: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})Z$/.exec(at)
  if (!m) throw new Error('entry has no minute of arrival')
  return `${m[1]}${m[2]}${m[3]}T${m[4]}${m[5]}Z`
}

/** The file name for an entry that arrived at `at`. */
export function siteFeedbackFileName(at: string): string {
  return `${namePrefix(at)}-${randomBytes(6).toString('hex')}.json`
}

/** A temporary name for a write started at `nowMs`; never matches `SITE_FEEDBACK_FILE_RE`. */
export function siteFeedbackTempName(nowMs: number): string {
  return `.incoming-${String(nowMs).padStart(13, '0')}-${randomBytes(6).toString('hex')}.tmp`
}

/** The minute of arrival a file name carries, in ms, or null for a name that is no entry's or no real date. */
export function arrivalOf(name: string): number | null {
  const m = SITE_FEEDBACK_FILE_RE.exec(name)
  if (!m) return null
  const [y, mo, d, h, mi] = m.slice(1, 6).map(Number) as [number, number, number, number, number]
  const ms = Date.UTC(y, mo - 1, d, h, mi)
  // Date.UTC rolls a 13th month or a 25th hour over; such a name was not ours.
  const back = new Date(ms)
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d || back.getUTCHours() !== h || back.getUTCMinutes() !== mi) return null
  return ms
}

/**
 * Stores one entry and returns its file name. Mode 0600: the text is what
 * a reader wrote to the Verein, and no other account on the box needs it.
 */
export async function storeSiteFeedback(entry: StoredSiteFeedback, dir = siteFeedbackDir(), now = new Date()): Promise<string> {
  const inbox = join(dir, SITE_FEEDBACK_INBOX)
  const name = siteFeedbackFileName(entry.at)
  const tmp = join(inbox, siteFeedbackTempName(now.getTime()))
  try {
    await mkdir(inbox, { recursive: true, mode: 0o700 })
    await writeFile(tmp, `${JSON.stringify(entry, null, 2)}\n`, { encoding: 'utf8', mode: 0o600, flag: 'wx' })
    await rename(tmp, join(inbox, name))
  } catch (err) {
    await rm(tmp, { force: true }).catch(() => {})
    throw err
  }
  return name
}

/**
 * How many entries arrived on `now`'s UTC day, by their names. A `readdir`
 * per entry is cheap at this size: the inbox holds at most
 * `SITE_FEEDBACK_DAILY_CAP` × `SITE_FEEDBACK_KEEP_DAYS` = 9,000 names
 * (200 × 45), and the rate limit keeps the calls few. 0 when the inbox
 * does not exist or cannot be read.
 */
export async function countTodaysSiteFeedback(dir = siteFeedbackDir(), now = new Date()): Promise<number> {
  let names: string[]
  try {
    names = await readdir(join(dir, SITE_FEEDBACK_INBOX))
  } catch {
    return 0
  }
  const today = now.toISOString().slice(0, 10).replace(/-/g, '')
  return names.filter((n) => SITE_FEEDBACK_FILE_RE.test(n) && n.startsWith(`${today}T`)).length
}

/**
 * The tail of the queue every capped store joins: count and write run for
 * one entry at a time, in the order the requests arrived.
 */
let capQueue: Promise<unknown> = Promise.resolve()

/**
 * Stores one entry unless `cap` entries of `now`'s UTC day lie in the inbox
 * already; returns the file name, or null when the day is full.
 *
 * WHY A QUEUE (01.12.2026). Counting and writing are two awaits. Run side by
 * side, every request in flight counted the same number before any of them
 * wrote: 300 requests at 199 stored entries stored all 300. Chained, each
 * counts only after the one before has written, so the cap holds exactly
 * within this process. One process serves the site; a second one writing
 * to the same inbox would need a lock on disk.
 *
 * Chosen over a count held in memory: that one would have to be loaded from
 * the directory at each UTC midnight and after every restart, and would
 * drift from the disk whenever the reading tool deletes an entry. The queue
 * keeps the directory the only record. Its cost is that entries are written
 * one after another, which at a few per minute is no cost.
 *
 * A failed write rejects this call only: the queue goes on with the next.
 */
export function storeSiteFeedbackUnderCap(
  entry: StoredSiteFeedback,
  cap: number,
  dir = siteFeedbackDir(),
  now = new Date(),
): Promise<string | null> {
  const run = capQueue.then(async () => {
    if ((await countTodaysSiteFeedback(dir, now)) >= cap) return null
    return storeSiteFeedback(entry, dir, now)
  })
  capQueue = run.catch(() => {})
  return run
}

export interface SweepResult {
  /** Entries deleted because they reached their age. */
  expired: number
  /** Temporary files a crashed write left behind. */
  temps: number
}

/**
 * Deletes every entry whose name says it arrived `SITE_FEEDBACK_KEEP_DAYS`
 * minus one sweep interval ago or earlier, adds their number to
 * `expired.json`, and removes temporary files older than a day. A name
 * that matches neither pattern is left alone: it is not ours to delete.
 *
 * Goes on past a file it cannot delete, counts only what it deleted, and
 * throws the first error at the end, so the plugin can warn.
 */
export async function sweepSiteFeedback(dir = siteFeedbackDir(), now = new Date()): Promise<SweepResult> {
  const inbox = join(dir, SITE_FEEDBACK_INBOX)
  let names: string[]
  try {
    names = await readdir(inbox)
  } catch (err) {
    // No inbox yet: nothing was ever taken.
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return { expired: 0, temps: 0 }
    throw err
  }
  const nowMs = now.getTime()
  const expireBefore = nowMs - SITE_FEEDBACK_KEEP_DAYS * DAY_MS + SITE_FEEDBACK_SWEEP_INTERVAL_MS
  const result: SweepResult = { expired: 0, temps: 0 }
  let firstError: unknown = null

  for (const name of names) {
    const arrived = arrivalOf(name)
    const temp = TEMP_RE.exec(name)
    const due = arrived !== null ? arrived <= expireBefore : temp !== null && Number(temp[1]) <= nowMs - DAY_MS
    if (!due) continue
    try {
      await rm(join(inbox, name))
      if (arrived !== null) result.expired++
      else result.temps++
    } catch (err) {
      // Gone in between — the reading tool deleted it after reading: not ours to count.
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') continue
      firstError ??= err
    }
  }

  if (result.expired > 0) {
    try {
      await addExpired(dir, result.expired)
    } catch (err) {
      firstError ??= err
    }
  }
  if (firstError) throw firstError
  return result
}

/** The number `expired.json` holds, 0 when there is none or it does not parse. */
export async function readExpired(dir = siteFeedbackDir()): Promise<number> {
  try {
    const parsed = JSON.parse(await readFile(join(dir, SITE_FEEDBACK_EXPIRED_FILE), 'utf8')) as { count?: unknown }
    return typeof parsed.count === 'number' && Number.isInteger(parsed.count) && parsed.count >= 0 ? parsed.count : 0
  } catch {
    return 0
  }
}

/** Read, add, write-then-rename: the reading tool never sees a half-written counter. */
async function addExpired(dir: string, n: number): Promise<void> {
  const count = (await readExpired(dir)) + n
  const file = join(dir, SITE_FEEDBACK_EXPIRED_FILE)
  const tmp = `${file}.${process.pid}-${randomBytes(4).toString('hex')}.tmp`
  try {
    await writeFile(tmp, `${JSON.stringify({ count })}\n`, { encoding: 'utf8', mode: 0o600 })
    await rename(tmp, file)
  } catch (err) {
    await rm(tmp, { force: true }).catch(() => {})
    throw err
  }
}
