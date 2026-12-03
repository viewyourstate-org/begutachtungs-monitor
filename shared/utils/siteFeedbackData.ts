/**
 * What `/feedback` publishes (30.11.2026): the shape of its two data files.
 * The reader of an entry never sees its wording here, only a rewrite, and
 * the two files have one writer each.
 *
 * `shared/data/site-feedback-entries.json`: written by the reading app
 * (`scripts/feedback/`), which someone from the Verein starts from a plain
 * terminal with `pnpm feedback:month`. For each entry read it keeps the rewrite, or counts the entry
 * as dropped (spam, nothing to act on). Nothing else writes this file,
 * with one exception: a rewrite the round finds still pointing to a person
 * is changed or taken out by hand before it is pushed (01.12.2026).
 *
 * `shared/data/site-feedback-groups.json`: written in the round at the end
 * of each month (`.claude/skills/feedback-round`). An AI service orders the
 * rewrites into concerns and drafts what became of each; someone from the
 * Verein reads the draft before it is committed. Since 01.12.2026 a commit
 * that does what a concern asked may also set its answer to `umgesetzt`,
 * on any day; `offen` and `nicht-geplant` are still set in a round.
 *
 * Both lie in the public repository, so a rewrite is published the moment
 * it is pushed and cannot be taken back out of the history. That is why
 * the reading app asks for a decision per entry, and why the round reads
 * a month's new rewrites once more before they are pushed.
 */

/** A month as `YYYY-MM`. */
export type SiteFeedbackMonthId = string

/** One entry as published: the rewrite, never the original. */
export interface SiteFeedbackEntry {
  /** `f-<month>-<running number>`, e.g. `f-2026-12-007`; never reused. */
  id: string
  /** The month the entry was written in. The day is not kept. */
  month: SiteFeedbackMonthId
  /**
   * The path of the page it was written on. Absent where the entry's
   * address is none the site can check (02.12.2026, `isSitePage`): a
   * missing page, a draft of Niederösterreich, or words somebody put into
   * a request by hand. The field is published as sent, so it holds only
   * what cannot carry a stranger's sentence.
   */
  page?: string
  /**
   * What the section called ours, when it came from „Fehler melden"; only
   * a claim a credit line can send (`isSectionClaim`), for the same reason.
   */
  claim?: string
  /** The concern in the reader's or the local model's words. */
  text: string
}

/** What was read of one month's entries, counted by the reading app. */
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
 * What became of a concern. Three answers and no fourth (01.12.2026, the
 * maintainer); the array is also the order the page shows them in.
 *
 * - `umgesetzt` („Umgesetzt"): done, and `where` leads to the place on the
 *   site. A record: written once, dated, and not checked again, because it
 *   says what was done on that day and stays true of that day.
 * - `offen` („Vorgemerkt"): read and on the list; nothing decided yet, so
 *   as a rule it carries no `reason` (02.12.2026, the maintainer).
 * - `nicht-geplant` („Derzeit nicht geplant"): decided against for now,
 *   and `reason` says why.
 *
 * `offen` and `nicht-geplant` are the living part: each round goes through
 * them again, and either may change. `geplant` went on 01.12.2026: it was
 * the only status that is a promise and the only one without proof, and
 * when plans change the page would have said something untrue.
 */
export const SITE_FEEDBACK_STATUSES = ['umgesetzt', 'offen', 'nicht-geplant'] as const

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
  /**
   * The answer's sentence, one or two. Required for `umgesetzt` (what was
   * done) and `nicht-geplant` (why not). Optional for `offen` (02.12.2026,
   * the maintainer): under „Vorgemerkt" nothing has become of the concern
   * yet, and the „Offen ist, ob …" sentence required until then made the
   * round invent open questions nobody had decided. An `offen` one says
   * only what the site already offers that serves the need (the feed for
   * someone who asks to be notified); never an open question, never a
   * promise.
   */
  reason?: string
  /** For `umgesetzt`: a path on this site where the change shows. */
  where?: string
  /**
   * The day this answer was set, `YYYY-MM-DD`; the page shows only its
   * month. An `offen` or `nicht-geplant` answer is set in a round, so it is
   * never later than the last round; an `umgesetzt` answer may be set on
   * any day up to today, in the commit that does what the concern asked.
   *
   * When an answer changes, the new one replaces it in place and `since`
   * becomes the day of the new answer (01.12.2026, the maintainer). Neither
   * the file nor the page keeps the old one; the repository's history does.
   */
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
