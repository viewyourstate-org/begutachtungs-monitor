/**
 * `shared/data/site-feedback-entries.json` as the reading tool changes it
 * (30.11.2026): one decision on one entry at a time.
 *
 * WHY PURE. What a decision does to the published file (a new id, a count)
 * and what it does on the server (delete, or leave the entry) is the part
 * that must be right; the terminal around it is thin. So every decision is
 * a function from the file and the entry to the new file and the action,
 * and the tests hold it without a terminal. The one function with a side
 * effect, `writeEntriesFile`, writes then renames, so a crash between two
 * decisions leaves the previous file, never half of one.
 *
 * ONLY THE REWRITE IS A STRANGER'S TEXT IN THE FILE (02.12.2026). An entry
 * also carries the page it was written on and, from „Fehler melden", what
 * the section called ours. Both were copied into the file as sent, and a
 * request written by hand can send any words there: a name and a phone
 * number in the claim reached the published file with no rewrite and no
 * warning. `publishedParts` therefore keeps each only where it is the
 * site's own, an address of a page (`isSitePage`) and a claim a credit
 * line can send (`isSectionClaim`). It is the one place that decides, and
 * `session.ts` asks it too, for what it shows and what the model reads.
 */
import { renameSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { isSectionClaim } from '../../shared/utils/sectionClaims'
import type { SiteFeedbackEntriesFile, SiteFeedbackEntry, SiteFeedbackMonth } from '../../shared/utils/siteFeedbackData'
import type { StoredSiteFeedback } from '../../shared/utils/siteFeedback'
import { isSitePage } from '../../shared/utils/sitePages'

const MONTH_RE = /^\d{4}-(?:0[1-9]|1[0-2])$/
const ID_RE = /^f-(\d{4}-\d{2})-(\d{3,})$/

/** The month of an entry's `at` (`2026-12-01T08:15Z` → `2026-12`). */
export function monthOf(at: string): string {
  const month = at.slice(0, 7)
  if (!MONTH_RE.test(month)) throw new Error(`Kein Monat in ${JSON.stringify(at)}`)
  return month
}

/** The file as committed: 2-space JSON and a trailing newline. */
export function formatEntriesFile(file: SiteFeedbackEntriesFile): string {
  return `${JSON.stringify(file, null, 2)}\n`
}

/** Reads the file and refuses one that is not this shape. */
export function parseEntriesFile(text: string): SiteFeedbackEntriesFile {
  const raw = JSON.parse(text) as Partial<SiteFeedbackEntriesFile>
  if (!raw || !Array.isArray(raw.entries) || !Array.isArray(raw.months)) {
    throw new Error('Die Einträge-Datei hat nicht die Form { entries: [], months: [] }.')
  }
  return { entries: raw.entries, months: raw.months }
}

/**
 * The next id of a month. Never reused: higher than every id of that month
 * still in the file AND than the month's `kept` count, so an entry taken out
 * of the file by hand does not free its number.
 */
export function nextId(file: SiteFeedbackEntriesFile, month: string): string {
  let max = file.months.find((m) => m.month === month)?.kept ?? 0
  for (const e of file.entries) {
    const m = ID_RE.exec(e.id)
    if (m && m[1] === month) max = Math.max(max, Number(m[2]))
  }
  return `f-${month}-${String(max + 1).padStart(3, '0')}`
}

type Count = 'kept' | 'dropped' | 'expired'

/** The months with `n` added to one count; months stay sorted. */
function count(months: SiteFeedbackMonth[], month: string, what: Count, n: number): SiteFeedbackMonth[] {
  const existing = months.find((m) => m.month === month)
  const updated: SiteFeedbackMonth = existing
    ? { ...existing, [what]: existing[what] + n }
    : { month, kept: 0, dropped: 0, expired: 0, [what]: n }
  return [...months.filter((m) => m.month !== month), updated].sort((a, b) => a.month.localeCompare(b.month))
}

/** What of an entry is published beside its rewrite. */
export interface PublishedParts {
  page?: string
  claim?: string
}

/**
 * The entry's page and claim, each only where it is the site's own
 * (header). What is left out here is never published; the reading tool
 * shows it to the reader with the original and says so.
 */
export function publishedParts(entry: Pick<StoredSiteFeedback, 'page' | 'claim'>): PublishedParts {
  return {
    ...(isSitePage(entry.page) ? { page: entry.page } : {}),
    ...(entry.claim && isSectionClaim(entry.claim) ? { claim: entry.claim } : {}),
  }
}

export type Decision =
  | { kind: 'keep'; text: string }
  | { kind: 'drop' }
  | { kind: 'skip' }

export interface DecisionResult {
  file: SiteFeedbackEntriesFile
  /** What to do with the original on the server, after the file is written. */
  action: 'delete' | 'leave'
  /** The id the kept rewrite got. */
  id?: string
}

/**
 * One decision on one entry. `keep` with an empty text is refused: an
 * entry kept without words would publish nothing and count as kept.
 */
export function applyDecision(file: SiteFeedbackEntriesFile, entry: StoredSiteFeedback, decision: Decision): DecisionResult {
  if (decision.kind === 'skip') return { file, action: 'leave' }
  const month = monthOf(entry.at)
  if (decision.kind === 'drop') {
    return { file: { ...file, months: count(file.months, month, 'dropped', 1) }, action: 'delete' }
  }
  const text = decision.text.trim()
  if (!text) throw new Error('Leerer Text wird nicht behalten.')
  const id = nextId(file, month)
  const kept: SiteFeedbackEntry = { id, month, ...publishedParts(entry), text }
  return {
    file: { entries: [...file.entries, kept], months: count(file.months, month, 'kept', 1) },
    action: 'delete',
    id,
  }
}

/** The entries the server deleted unread, counted to `month` (the month of the round). */
export function addExpired(file: SiteFeedbackEntriesFile, month: string, n: number): SiteFeedbackEntriesFile {
  if (!MONTH_RE.test(month)) throw new Error(`Kein Monat: ${month}`)
  if (!Number.isInteger(n) || n < 0) throw new Error(`Keine Anzahl: ${n}`)
  return n === 0 ? file : { ...file, months: count(file.months, month, 'expired', n) }
}

/**
 * Write then rename, in the same directory: a rename within one file
 * system replaces the file whole or not at all.
 */
export function writeEntriesFile(path: string, file: SiteFeedbackEntriesFile): void {
  const tmp = join(dirname(path), `.${basename(path)}.${process.pid}.tmp`)
  writeFileSync(tmp, formatEntriesFile(file))
  renameSync(tmp, path)
}
