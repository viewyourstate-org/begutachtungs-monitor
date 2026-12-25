/**
 * On-disk store for the last-good Stellungnahmen aggregation of one ME
 * (cache rule 4 in `parliament/drafts.ts`).
 *
 * WHY THIS EXISTS: list 142 does not merely hiccup, it loses whole
 * Ministerialentwürfe for days. Measured 2026-08-31 for GP XXVIII: list 81
 * claims 5,969 Stellungnahmen, list 142 delivers 2,908 — 47 of 132 MEs are
 * absent from the index entirely, among them 88/ME with all 707. The
 * in-memory last-good that used to be the only fallback died on every
 * restart and every deploy, so a page that had already lost its live data
 * lost the fallback too.
 *
 * NOT a history layer: exactly one record per ME, overwritten by the next
 * successful fetch. Snapshots over time (deadline extensions, statement
 * growth) are a later, grant-funded work package (persistence/history) and
 * need a real store, not this.
 *
 * GDPR: what lands here is what the API hands the client — `mapStatementRow`
 * has already dropped the names of private persons (privacy.ts) — plus list 142's `TYP` flag beside each
 * organisation's name, how its submitter registered. No new class of
 * personal data on disk.
 *
 * AND WHAT LEAVES IT IS CHECKED AGAIN (since 22.10.2026). A record outlives
 * the classifier that wrote it, so every name in it is held against today's
 * on the way out (`recheckStoredStatement`): a name is served only where
 * today's classifier would print exactly that name. Until then a record
 * written on 18.09. served the names the classifier of 18.09. let through,
 * three tightenings later — on exactly the drafts list 142 had dropped.
 *
 * AND SO IS WHAT STAYS IN IT (since 25.12.2026). Withheld on the way out, a
 * name still lay on the disk until the next successful fetch of its draft:
 * that day 106 rows in 57 of the server's 4,173 records held one, six of
 * the 43 names a person's. A new classifier comes with a new start, so at
 * every start each record is held against it once, and the names it
 * withholds are deleted (`sweepLastGoodStatements`,
 * `server/plugins/lastGoodStatements.ts`).
 *
 * PURE MODULE — only relative imports and node: builtins, so vitest can
 * execute it directly.
 */
import { renameSync } from 'node:fs'
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { StatementMeta } from '../../../shared/types'
import { GP_RE } from '../../../shared/utils/gp'
import { keptStatement, recheckStoredStatement, STATEMENTS_CAP, type StoredStatement } from './list142'

/** What the store hands back: rows as the API serves them, names re-checked. */
export interface LastGoodStatements {
  items: StatementMeta[]
  /**
   * Counted upstream and deliberately not fetched — the rest of a list above
   * `STATEMENTS_CAP`, whose institutions alone are `items`. 0 wherever the
   * whole list was read. Stored because a record without it would present
   * the institutions of 164/ME as all of its Stellungnahmen.
   */
  unlisted: number
  /** ISO timestamp of the upstream fetch these items came from. */
  fetchedAt: string
}

/** What the store writes: the rows with the `TYP` flag a re-check reads. */
export interface LastGoodRecord extends Omit<LastGoodStatements, 'items'> {
  items: StoredStatement[]
}

/**
 * Bumped whenever the shape of a stored record changes. A record from an
 * older version is dropped, not migrated — it is a fallback, the next
 * successful fetch rewrites it within the cache window.
 *
 * Version 1 is the one exception, and it is read, not migrated. It is the
 * record before `unlisted` and the `TYP` flag (22.10.2026), when every
 * record held a list read whole — so it reads as `unlisted: 0`, unless it
 * holds more rows than the cap. Those predate the cap and are refused
 * (`loadLastGoodStatements`). Its names are re-checked like every other,
 * on the string rules alone, which is all a row without the flag can be
 * checked against. Dropping these records as well would cost more than a
 * cache window: list 142 loses whole drafts for days, and their records are
 * the fallback a deploy must not take with it.
 */
const RECORD_VERSION = 2

const STATE_SUBDIR = 'statements'

/**
 * Where records live. Resolution order:
 * 1. `BM_STATE_DIR` — explicit override (tests, unusual deployments).
 * 2. `STATE_DIRECTORY` — set by systemd from `StateDirectory=` in the unit
 *    (bootstrap.sh) → `/var/lib/begutachtungs-monitor`. Deliberately
 *    OUTSIDE the app dir: deploy.sh rsyncs `.output/` with `--delete`, so
 *    anything under /srv is gone on the next deploy.
 * 3. `./.data` — dev default (gitignored). Also what a production unit
 *    predating `StateDirectory=` falls back to: the store then survives
 *    restarts but not deploys. Degraded, not broken.
 */
function stateDir(): string {
  const explicit = process.env.BM_STATE_DIR?.trim()
  if (explicit) return join(explicit, STATE_SUBDIR)
  // systemd hands over a colon-separated list; ours is the only entry.
  const systemd = process.env.STATE_DIRECTORY?.split(':')[0]?.trim()
  if (systemd) return join(systemd, STATE_SUBDIR)
  return join(process.cwd(), '.data', STATE_SUBDIR)
}

/**
 * File name for one ME. The name is built from request input, so it is
 * VALIDATED, never sanitized: anything that is not a GP code plus a
 * positive integer has no business producing a path here.
 */
function recordPath(gp: string, inr: number): string | null {
  if (!GP_RE.test(gp)) return null
  if (!Number.isInteger(inr) || inr < 1) return null
  return join(stateDir(), `${gp}-${inr}.json`)
}

const warned = new Set<string>()

/**
 * A broken data directory must be visible in `journalctl` — but once per
 * process and operation, not once per request: a read-only volume would
 * otherwise fill the journal at request rate.
 */
function warnOnce(operation: 'save' | 'load', err: unknown): void {
  if (warned.has(operation)) return
  warned.add(operation)
  console.warn(
    `[last-good] ${operation} failed — the statements fallback is degraded until fixed:`,
    err,
  )
}

/** What a write in flight is called until it is renamed into place. */
const TMP_SUFFIX = '.tmp'

/** A temp file this old belongs to no write in flight: a crash left it behind. */
const STRAY_TMP_AGE_MS = 60 * 60 * 1000

/** Distinguishes concurrent temp files of the same process. */
let tmpSeq = 0

/**
 * Write-then-rename: a crash mid-write must not leave a truncated record
 * where a valid one was. The temp file is a sibling, so the rename stays
 * inside one filesystem and is atomic. Throws, and leaves no temp file.
 *
 * `superseded` is asked last, with nothing between the answer and the
 * rename, which is synchronous for that: where it says yes the record on
 * disk stays, and the answer is false.
 */
async function writeRecord(file: string, record: object, superseded = () => false): Promise<boolean> {
  const tmp = `${file}.${process.pid}-${++tmpSeq}${TMP_SUFFIX}`
  try {
    await writeFile(tmp, JSON.stringify(record), 'utf8')
    if (superseded()) {
      await rm(tmp, { force: true })
      return false
    }
    renameSync(tmp, file)
    return true
  } catch (err) {
    await rm(tmp, { force: true }).catch(() => {})
    throw err
  }
}

/** While a sweep runs, the records a live fetch has begun to write; null otherwise. */
let savedDuringSweep: Set<string> | null = null

/**
 * Writes the record for one ME. Never throws: persistence is a fallback,
 * and a failing disk must not take down a request whose live data was fine.
 */
export async function saveLastGoodStatements(
  gp: string,
  inr: number,
  record: LastGoodRecord,
): Promise<void> {
  const file = recordPath(gp, inr)
  if (!file) return
  savedDuringSweep?.add(file)
  try {
    await mkdir(stateDir(), { recursive: true })
    await writeRecord(file, { version: RECORD_VERSION, ...record })
  } catch (err) {
    warnOnce('save', err)
  }
}

/**
 * Reads the record for one ME, or null when there is none, it is
 * unreadable, from an older version, or empty. Anything unexpected is
 * treated as "nothing stored" — the caller's degraded path is a valid
 * answer, a half-parsed record is not.
 *
 * And null where it holds more rows than `STATEMENTS_CAP`. Only a version-1
 * record can: it is the whole list of one of the mass drafts of GP XXVII,
 * written before the cap — or, at exactly 100,000 rows, one that `showAll`
 * cut short, whose counts would be served as the whole list's. Serving
 * either would put back the load the cap takes away, on the failure path;
 * the next successful fetch writes the institutions instead.
 *
 * Every row leaves through `recheckStoredStatement`: with its name only
 * where today's classifier prints that name, and as the six fields the API
 * serves — never the stored flag.
 */
export async function loadLastGoodStatements(
  gp: string,
  inr: number,
): Promise<LastGoodStatements | null> {
  const file = recordPath(gp, inr)
  if (!file) return null

  let raw: string
  try {
    raw = await readFile(file, 'utf8')
  } catch (err) {
    // No record yet is the normal case on a fresh server — not a warning.
    if ((err as { code?: string }).code !== 'ENOENT') warnOnce('load', err)
    return null
  }

  try {
    const parsed = JSON.parse(raw) as Partial<LastGoodRecord> & { version?: unknown }
    if (parsed.version !== RECORD_VERSION && parsed.version !== 1) return null
    if (typeof parsed.fetchedAt !== 'string' || !parsed.fetchedAt) return null
    // An empty list carries no information and is exactly the shape the
    // list-142 outage takes — never serve it as a last-good.
    if (!Array.isArray(parsed.items) || parsed.items.length === 0) return null
    if (parsed.items.length > STATEMENTS_CAP) return null
    const unlisted = parsed.version === 1 ? 0 : parsed.unlisted
    if (typeof unlisted !== 'number' || !Number.isInteger(unlisted) || unlisted < 0) return null
    return { items: parsed.items.map(recheckStoredStatement), unlisted, fetchedAt: parsed.fetchedAt }
  } catch {
    return null
  }
}

/** What one sweep did — counts only, so that a log line can name nobody. */
export interface LastGoodSweep {
  /** Records rewritten because they held a name that is withheld today. */
  records: number
  /** The names deleted from them. */
  names: number
  /** Files that could not be read or rewritten, left as they were. */
  failed: number
}

/**
 * Deletes from every stored record the names today's classifier withholds,
 * and the temp files a crash left behind, which may hold an unfinished
 * record. The rows stay, with their date and link, and so does everything
 * else of the record: what `loadLastGoodStatements` answers is the same
 * before and after.
 *
 * One record at a time, so a start does not hold them all in memory. A
 * record a live fetch writes meanwhile is left alone, its names were
 * classified a moment ago; the older list must not take its place.
 */
export async function sweepLastGoodStatements(now: number = Date.now()): Promise<LastGoodSweep> {
  // Set before the first await, so that no save slips in unseen.
  const live = (savedDuringSweep = new Set<string>())
  try {
    return await sweepRecords(now, live)
  } finally {
    savedDuringSweep = null
  }
}

async function sweepRecords(now: number, live: ReadonlySet<string>): Promise<LastGoodSweep> {
  const swept: LastGoodSweep = { records: 0, names: 0, failed: 0 }
  const dir = stateDir()
  let files: string[]
  try {
    files = await readdir(dir)
  } catch (err) {
    // No directory yet is the normal case on a fresh server.
    if ((err as { code?: string }).code !== 'ENOENT') swept.failed++
    return swept
  }
  for (const name of files) {
    const file = join(dir, name)
    try {
      if (name.endsWith(TMP_SUFFIX)) {
        if (now - (await stat(file)).mtimeMs > STRAY_TMP_AGE_MS) await rm(file, { force: true })
        continue
      }
      if (!name.endsWith('.json')) continue
      const record = JSON.parse(await readFile(file, 'utf8')) as { items?: StoredStatement[] }
      if (!Array.isArray(record.items)) continue
      const items = record.items.map(keptStatement)
      const names = items.filter((item, i) => item !== record.items![i]).length
      if (names === 0 || !(await writeRecord(file, { ...record, items }, () => live.has(file)))) continue
      swept.records++
      swept.names += names
    } catch {
      // The error is not passed on: a parse error quotes the record's text.
      swept.failed++
    }
  }
  return swept
}
