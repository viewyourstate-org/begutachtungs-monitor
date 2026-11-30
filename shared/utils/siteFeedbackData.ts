/**
 * What `/feedback` publishes (30.11.2026): the shape of its two data files.
 * The reader of an entry never sees its wording here, only a rewrite, and
 * the two files have one writer each.
 *
 * `shared/data/site-feedback-entries.json`: written by the reading tool
 * (`pnpm feedback:read`), run by someone from the Verein in a plain
 * terminal. For each entry read it keeps the rewrite, or counts the entry
 * as dropped (spam, nothing to act on). Nothing else writes this file.
 *
 * `shared/data/site-feedback-groups.json`: written in the round at the end
 * of each month (`.claude/skills/feedback-round`). An AI service orders the
 * rewrites into concerns and drafts what became of each; someone from the
 * Verein reads the draft before it is committed.
 *
 * Both lie in the public repository, so a rewrite is published the moment
 * it is pushed and cannot be taken back out of the history. That is why
 * the reading tool asks for a decision per entry.
 */

/** A month as `YYYY-MM`. */
export type SiteFeedbackMonthId = string

/** One entry as published: the rewrite, never the original. */
export interface SiteFeedbackEntry {
  /** `f-<month>-<running number>`, e.g. `f-2026-12-007`; never reused. */
  id: string
  /** The month the entry was written in. The day is not kept. */
  month: SiteFeedbackMonthId
  /** The path of the page it was written on. */
  page: string
  /** What the section called ours, when it came from „Fehler melden". */
  claim?: string
  /** The concern in the reader's or the local model's words. */
  text: string
}

/** What was read of one month's entries, counted by the reading tool. */
export interface SiteFeedbackMonth {
  month: SiteFeedbackMonthId
  /** Entries whose rewrite was kept. */
  kept: number
  /** Entries read and not kept: spam, abuse, nothing to act on. */
  dropped: number
  /** Entries the server deleted unread (`SITE_FEEDBACK_KEEP_DAYS`). */
  expired: number
}

export interface SiteFeedbackEntriesFile {
  entries: SiteFeedbackEntry[]
  months: SiteFeedbackMonth[]
}

/**
 * What became of a concern. Four states and no fifth: each is a fact the
 * page can show.
 *
 * - `umgesetzt`: done, and `where` leads to the place on the site.
 * - `geplant`: the Verein has decided to do it; no date is promised.
 * - `offen`: read, not decided.
 * - `nicht-geplant`: decided against, and `reason` says why.
 */
export const SITE_FEEDBACK_STATUSES = ['umgesetzt', 'geplant', 'offen', 'nicht-geplant'] as const

export type SiteFeedbackStatus = typeof SITE_FEEDBACK_STATUSES[number]

/** One concern: entries that ask for the same thing. */
export interface SiteFeedbackGroup {
  /** A short slug, stable across rounds. */
  id: string
  /** The concern in a few words. */
  title: string
  /** The concern in one or two sentences, in the monitor's words. */
  summary: string
  status: SiteFeedbackStatus
  /** What became of it and why, in one or two sentences. Required for every status. */
  reason: string
  /** For `umgesetzt`: a path on this site where the change shows. */
  where?: string
  /** The day the status was set, `YYYY-MM-DD`; never later than the round. */
  since: string
  /** Ids of the entries it gathers; an entry stands in one group. */
  entries: string[]
}

/** One published round. */
export interface SiteFeedbackRound {
  /** The month the round closes. */
  month: SiteFeedbackMonthId
  /** The day it was published, `YYYY-MM-DD`. */
  published: string
}

export interface SiteFeedbackGroupsFile {
  /**
   * The day the form went live, `YYYY-MM-DD`; `null` before that. From it
   * the page knows which months owe a round.
   */
  collectingSince: string | null
  rounds: SiteFeedbackRound[]
  groups: SiteFeedbackGroup[]
}
