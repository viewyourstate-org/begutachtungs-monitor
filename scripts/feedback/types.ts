/**
 * The shapes of a reading of „Feedback zum Monitor" as they cross from the
 * reading app's server to its window (03.12.2026). Types only, with no
 * import: the window's code is built from them and must not pull in a line
 * that runs on the server.
 */

/** What looks wrong in a rewrite (`checkRewrite` in `rewrite.ts`). */
export type RewriteWarning =
  | { kind: 'email' | 'phone' | 'url'; match: string }
  | { kind: 'name'; match: string }
  | { kind: 'longer' | 'short' | 'no-concern' | 'empty' }

export type ModelStatus = 'ok' | 'no-server' | 'no-model'

/** What the local model has made of an entry so far. */
export type Proposal =
  | { state: 'none' }
  | { state: 'queued' }
  | { state: 'working' }
  | { state: 'ready'; text: string; warnings: RewriteWarning[] }
  | { state: 'failed'; why: string }

/** A decision as it waits for the end of the reading. No decision leaves the entry on the server. */
export type Staged = { kind: 'keep'; text: string } | { kind: 'drop' }

export interface ReadingEntry {
  /** The entry's file name in the inbox; the app's handle for it. */
  name: string
  /** Its place in age order, from 1. */
  n: number
  at: string
  /** The page and the claim, each only where it is the site's own (`publishedParts`). */
  page?: string
  claim?: string
  /** What the request carried as page or claim and the site does not know: shown with the original, never published, never handed to the model. */
  senderPage?: string
  senderClaim?: string
  /** The original. */
  text: string
  proposal: Proposal
  staged: Staged | null
}

export interface ApplyResult {
  kept: { name: string; id: string; text: string }[]
  dropped: number
  /** Entries without a decision: they stay on the server and come back next time. */
  left: number
  /** Kept or dropped and in the file, but the original could not be deleted. It comes back next time and must then be dropped. */
  notDeleted: { name: string; id: string | null; why: string }[]
  /** The file could not be written: this entry and every decided one after it stay on the server, undecided. */
  writeFailed: { name: string; why: string; notApplied: number } | null
  /**
   * The server's count of entries it deleted unread, null when there were
   * none or a decision could not be written. `failed`: the count could not
   * be written either, it stays on the server and is counted next time.
   * `resetFailed`: it is in the file, but the server's counter still holds
   * it and must be lowered by hand.
   */
  expired: { count: number; month: string; failed: string | null; resetFailed: string | null } | null
}

export interface ReadingSnapshot {
  /** Where the inbox is, for the head line. */
  where: string
  /** Null: no model, every rewrite by hand. */
  model: { name: string; status: ModelStatus } | null
  /** Entries the server deleted unread since the last reading. */
  expired: number
  /** In age order. Empty once applied: the originals are gone. */
  entries: ReadingEntry[]
  unreadable: { name: string; why: string }[]
  phase: 'open' | 'applying' | 'applied'
  result: ApplyResult | null
}

export type StageRefusal = 'unknown' | 'empty' | 'no-concern' | 'closed'

/** What the entries file holds that HEAD does not: the counts of the local commit. */
export interface EntriesChange {
  kept: number
  dropped: number
  expired: number
}

export type CommitState =
  | { state: 'not-yet' }
  | { state: 'nothing' }
  | { state: 'pending'; change: EntriesChange }
  | { state: 'done'; hash: string }
  | { state: 'failed'; why: string }

/** Everything the window shows, sent whole after every change. */
export interface AppState {
  reading: ReadingSnapshot
  branch: string
  /** A trial with made-up entries from a local directory. */
  trial: boolean
  commit: CommitState
}
