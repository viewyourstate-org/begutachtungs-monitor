/**
 * What `/feedback` publishes (30.11.2026): the shape of its data files.
 * The reader of an entry never sees its wording here, only a rewrite, and
 * the two files of feedback have one writer each.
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
 * Verein reads the draft before it is committed. `umgesetzt` is never
 * written here: a change in `site-changes.json` that names the concern
 * sets it (22.12.2026).
 *
 * `shared/data/site-changes.json` (22.12.2026): what changed on the
 * monitor, with the concerns a change answered (`SiteChange`).
 *
 * All lie in the public repository, so a rewrite is published the moment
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
 * - `umgesetzt` („Umgesetzt"): done. Never written on the concern: a
 *   concern is `umgesetzt` exactly when a change in `site-changes.json`
 *   names it (22.12.2026, the maintainer), and the card takes its
 *   sentence, its page and its month from that change. A record: written
 *   once, dated, and not checked again.
 * - `offen` („Vorgemerkt"): read and on the list; nothing decided yet, so
 *   as a rule it carries no `reason` (02.12.2026, the maintainer).
 * - `nicht-geplant` („Derzeit nicht geplant"): decided against for now,
 *   and `reason` always says why: the page promises „was nicht, und warum".
 *
 * `offen` and `nicht-geplant` are the living part: each round goes through
 * them again, and either may change. `geplant` went on 01.12.2026: it was
 * the only status that is a promise and the only one without proof, and
 * when plans change the page would have said something untrue.
 */
export const SITE_FEEDBACK_STATUSES = ['umgesetzt', 'offen', 'nicht-geplant'] as const

export type SiteFeedbackStatus = typeof SITE_FEEDBACK_STATUSES[number]

/** The answers a round writes on a concern; `umgesetzt` follows from a change. */
export const SITE_FEEDBACK_SET_STATUSES = ['offen', 'nicht-geplant'] as const

export type SiteFeedbackSetStatus = typeof SITE_FEEDBACK_SET_STATUSES[number]

/** One concern: entries that ask for the same thing. */
export interface SiteFeedbackGroup {
  /** A short slug, stable across rounds. */
  id: string
  /** The concern in a few words. */
  title: string
  /** The concern in one or two sentences, in the monitor's words. */
  summary: string
  /**
   * The answer a round set. Absent, together with `reason` and `since`,
   * once a change names the concern: then it is `umgesetzt`, and the
   * change says what was done, where and when (22.12.2026). One source
   * for the fact, so the card and the list of changes cannot disagree.
   */
  status?: SiteFeedbackSetStatus
  /**
   * The answer's sentence, one or two. Required for `nicht-geplant` (why
   * not). Optional for `offen` (02.12.2026, the maintainer): under
   * „Vorgemerkt" nothing has become of the concern yet, and the „Offen
   * ist, ob …" sentence required until then made the round invent open
   * questions nobody had decided. An `offen` one says only what the site
   * already offers that serves the need (the feed for someone who asks to
   * be notified); never an open question, never a promise.
   */
  reason?: string
  /**
   * The day this answer was set, `YYYY-MM-DD`; the page shows only its
   * month. Set in a round, so never later than the last round.
   *
   * When an answer changes, the new one replaces it in place and `since`
   * becomes the day of the new answer (01.12.2026, the maintainer). Neither
   * the file nor the page keeps the old one; the repository's history does.
   */
  since?: string
  /** Ids of the entries it gathers; an entry stands in one group. */
  entries: string[]
}

/** The longest title a change may have: one line of a row at desktop width, two on a phone. */
export const SITE_CHANGE_TITLE_MAX = 60

/**
 * One change to the monitor (22.12.2026, the maintainer), in
 * `shared/data/site-changes.json`, shown under „Was sich geändert hat" on
 * `/feedback`. Written when its branch ships (skill `ship`, step 4a); a
 * round only adds a concern it answered. Not a copy of the commit log: one or two sentences a reader
 * can follow, for what a reader would notice.
 *
 * A change that names concerns is what made them „Umgesetzt"; one that
 * names none is a change the monitor made on its own. It names a concern
 * only when it did what the concern asked: a step part of the way stands
 * without one, and the concern stays where it is. A change made before
 * any of the concern's entries came in did not come from it, and names
 * it not. The page calls it a change („Änderung"), never an improvement:
 * something removed is a change too, and „improvement" would be the
 * monitor's verdict on its own work. A source not read for the time being
 * is none (26.12.2026): the lists and `/quellen` say so at the gap.
 */
export interface SiteChange {
  /** A short slug, stable once published. */
  id: string
  /** The day its branch was merged, `YYYY-MM-DD`; the page shows its month. */
  day: string
  /** What changed, named in a few words, `SITE_CHANGE_TITLE_MAX` characters at most (26.12.2026, the maintainer): a noun phrase without a full stop. */
  title: string
  /** What changed, in one or two sentences, past tense. */
  text: string
  /** A path on this site where the change shows. */
  where: string
  /** Ids of the concerns it did what they asked; each concern in one change at most. */
  concerns?: string[]
}

export interface SiteChangesFile {
  changes: SiteChange[]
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
