/**
 * `/feedback` (30.11.2026): what the page makes of its data files, and
 * the check that holds every round to the shape the page relies on. Pure:
 * no Vue, no I/O, no clock. The files and today's date come in as
 * arguments, so a test can pin both.
 *
 * WHY A CHECK AND NOT A SCHEMA ALONE. The files are written by hand-run
 * tools and an AI draft that a person reads; the page trusts them. What can
 * go wrong is mostly between the two files (an id a concern names that no
 * entry carries, a count that does not match its entries, a round dated
 * before its concerns), which no type catches. `siteFeedbackProblems`
 * names each in plain English, and `tests/siteFeedbackRounds.test.ts` runs
 * it over the real files: a round that does not pass does not ship.
 *
 * WHY THE PAGE NAMES THE LAST ROUND'S MONTH AND NOTHING ELSE (01.12.2026,
 * the maintainer). Above the list stands „Letzte Auswertung: Oktober 2026".
 * Until then the line named every month that had ended without a round as
 * owed and announced the next one. The month alone lets a reader see how
 * current the list is, and it promises nothing (`siteFeedbackState`).
 *
 * WHY NOTHING FOLDS BY AGE (01.12.2026). „Umgesetzt" records older than a
 * year stood behind a fold until the list got tabs and a pager; the newest
 * answer stands first, so the pager alone keeps the page short, and the
 * same way under every answer.
 */
import {
  SITE_CHANGE_TITLE_MAX,
  SITE_FEEDBACK_SET_STATUSES,
  SITE_FEEDBACK_STATUSES,
  type SiteChange,
  type SiteChangesFile,
  type SiteFeedbackEntriesFile,
  type SiteFeedbackEntry,
  type SiteFeedbackGroup,
  type SiteFeedbackGroupsFile,
  type SiteFeedbackMonthId,
  type SiteFeedbackRound,
  type SiteFeedbackStatus,
} from './siteFeedbackData'

/* ------------------------------------------------------------------ */
/* Months and days                                                      */
/* ------------------------------------------------------------------ */

const MONTH_RE = /^(\d{4})-(\d{2})$/
const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/
/** `f-2026-12-007`: the month, then a running number of at least three digits. */
const ENTRY_ID_RE = /^f-(\d{4}-\d{2})-\d{3,}$/
/** A concern's or a change's slug: lowercase words joined by single hyphens. */
const GROUP_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Whether `s` is a month `YYYY-MM` with a month from 01 to 12. */
export function isMonthId(s: unknown): s is SiteFeedbackMonthId {
  if (typeof s !== 'string') return false
  const m = MONTH_RE.exec(s)
  if (!m) return false
  const month = Number(m[2])
  return month >= 1 && month <= 12
}

/** Whether `s` is a calendar day `YYYY-MM-DD` that exists (no 31 June). */
export function isDay(s: unknown): s is string {
  if (typeof s !== 'string') return false
  const m = DAY_RE.exec(s)
  if (!m) return false
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const date = new Date(Date.UTC(y, mo - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d
}

/** The day `days` before `day`: `2026-12-01`, 7 → `2026-11-24`. */
function daysBefore(day: string, days: number): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  return new Date(Date.UTC(y, m - 1, d - days)).toISOString().slice(0, 10)
}

/** The month a day lies in: `2026-11-30` → `2026-11`. */
export function monthOfDay(day: string): SiteFeedbackMonthId {
  return day.slice(0, 7)
}

/** The last day of a month: `2026-02` → `2026-02-28`. */
export function lastDayOfMonth(month: SiteFeedbackMonthId): string {
  const y = Number(month.slice(0, 4))
  const m = Number(month.slice(5, 7))
  // Day 0 of the next month is the last day of this one.
  const d = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return `${month}-${String(d).padStart(2, '0')}`
}

/* ------------------------------------------------------------------ */
/* The state line                                                       */
/* ------------------------------------------------------------------ */

/** The newest round by the month it closes, or null before the first. */
export function siteFeedbackLastRound(groups: SiteFeedbackGroupsFile): SiteFeedbackRound | null {
  let last: SiteFeedbackRound | null = null
  for (const r of groups.rounds) if (!last || r.month > last.month) last = r
  return last
}

/**
 * What the section's first line says. One of three:
 *
 * - `current`: a round exists. The line names the month of the newest one
 *   and nothing else.
 * - `first-pending`: collecting has begun, no round has appeared and the
 *   first month has not ended. The line says when the first one comes.
 * - `none`: no round and none announced: the form is not live, or the
 *   first month ended without its round.
 */
export type SiteFeedbackState =
  | { kind: 'current'; lastRound: SiteFeedbackRound }
  | { kind: 'first-pending'; firstMonth: SiteFeedbackMonthId }
  | { kind: 'none' }

export function siteFeedbackState(groups: SiteFeedbackGroupsFile, today: string): SiteFeedbackState {
  const lastRound = siteFeedbackLastRound(groups)
  if (lastRound) return { kind: 'current', lastRound }
  if (groups.collectingSince && isDay(groups.collectingSince)) {
    const firstMonth = monthOfDay(groups.collectingSince)
    if (lastDayOfMonth(firstMonth) >= today) return { kind: 'first-pending', firstMonth }
  }
  return { kind: 'none' }
}

/* ------------------------------------------------------------------ */
/* Figures per round                                                    */
/* ------------------------------------------------------------------ */

/** One round's line of figures: what was read of the entries of the month it closes. */
export interface SiteFeedbackRoundFigures {
  month: SiteFeedbackMonthId
  published: string
  /** Entries read: kept and dropped together. */
  read: number
  /** Of them, not taken over (spam, nothing to act on). */
  dropped: number
  /** Deleted unread after `SITE_FEEDBACK_KEEP_DAYS`; the page shows the column once any month had some. */
  expired: number
}

/**
 * The figures of every round, newest first. A round whose month has no
 * record in `months` read nothing that month: its figures are zero, and
 * the page says so in words.
 */
export function siteFeedbackRoundFigures(
  entries: SiteFeedbackEntriesFile,
  groups: SiteFeedbackGroupsFile,
): SiteFeedbackRoundFigures[] {
  const byMonth = new Map(entries.months.map((m) => [m.month, m]))
  return [...groups.rounds]
    .sort((a, b) => b.month.localeCompare(a.month))
    .map((r) => {
      const m = byMonth.get(r.month)
      return {
        month: r.month,
        published: r.published,
        read: m ? m.kept + m.dropped : 0,
        dropped: m?.dropped ?? 0,
        expired: m?.expired ?? 0,
      }
    })
}

/* ------------------------------------------------------------------ */
/* Concerns by status                                                   */
/* ------------------------------------------------------------------ */

/** Rewrites newest month first, then by id (the running number) within a month. */
function byMonthDesc(a: SiteFeedbackEntry, b: SiteFeedbackEntry): number {
  return b.month.localeCompare(a.month) || a.id.localeCompare(b.id)
}

/** A concern with its answer worked out and its rewrites looked up, newest first. */
export interface SiteFeedbackGroupView {
  group: SiteFeedbackGroup
  /** `umgesetzt` where a change names the concern, else the answer a round set. */
  status: SiteFeedbackStatus
  /** The day of that answer: the change's, or the round's. */
  since: string
  /** The change that did what the concern asked; only under `umgesetzt`. */
  change?: SiteChange
  entries: SiteFeedbackEntry[]
}

/**
 * Which change answered which concern (22.12.2026). A concern stands in one
 * change at most; should two name it, the check says so and the older one
 * counts here.
 */
function siteChangeOfConcern(changes: SiteChangesFile): Map<string, SiteChange> {
  const byConcern = new Map<string, SiteChange>()
  for (const change of [...changes.changes].sort(byDayAsc)) {
    for (const id of change.concerns ?? []) if (!byConcern.has(id)) byConcern.set(id, change)
  }
  return byConcern
}

function byDayAsc(a: SiteChange, b: SiteChange): number {
  return a.day.localeCompare(b.day) || a.id.localeCompare(b.id)
}

/**
 * A concern's answer as the page shows it: a change that names it makes it
 * `umgesetzt`, with the change's day; otherwise the answer and day a round
 * wrote. A concern with neither is a fault the check names; the page shows
 * it under „Vorgemerkt" rather than drop it.
 */
function answerOf(group: SiteFeedbackGroup, change: SiteChange | undefined): { status: SiteFeedbackStatus; since: string } {
  if (change) return { status: 'umgesetzt', since: change.day }
  return { status: group.status ?? 'offen', since: group.since ?? '' }
}

/** The concerns of one status, possibly none. */
export interface SiteFeedbackStatusBlock {
  status: SiteFeedbackStatus
  groups: SiteFeedbackGroupView[]
}

/**
 * The concerns under their status: always all three, in the order the
 * contract lists them (done first, decided against last), since each is a
 * tab that stands with or without concerns. Within a status the most
 * recently answered first. No order by how often a concern was named: that
 * would rank readers' concerns against one another, and the page ranks
 * nothing.
 */
export function siteFeedbackByStatus(
  entries: SiteFeedbackEntriesFile,
  groups: SiteFeedbackGroupsFile,
  changes: SiteChangesFile,
): SiteFeedbackStatusBlock[] {
  const byId = new Map(entries.entries.map((e) => [e.id, e]))
  const changeOf = siteChangeOfConcern(changes)
  const views: SiteFeedbackGroupView[] = groups.groups.map((group) => {
    const change = changeOf.get(group.id)
    return {
      group,
      ...answerOf(group, change),
      ...(change ? { change } : {}),
      entries: group.entries
        .map((id) => byId.get(id))
        .filter((e): e is SiteFeedbackEntry => e !== undefined)
        .sort(byMonthDesc),
    }
  })
  return SITE_FEEDBACK_STATUSES.map((status) => ({
    status,
    groups: views
      .filter((v) => v.status === status)
      .sort((a, b) => b.since.localeCompare(a.since) || a.group.id.localeCompare(b.group.id)),
  }))
}

/**
 * The months the list can be narrowed to, newest first: those a card's
 * current answer was given in, under any status, so the choice stays the
 * same from tab to tab.
 */
export function siteFeedbackAnswerMonths(blocks: readonly SiteFeedbackStatusBlock[]): SiteFeedbackMonthId[] {
  const months = new Set(blocks.flatMap((b) => b.groups.map((v) => monthOfDay(v.since))))
  return [...months].sort((a, b) => b.localeCompare(a))
}

/** The blocks with only the concerns answered in `month`; '' keeps all. */
export function siteFeedbackInMonth(
  blocks: readonly SiteFeedbackStatusBlock[],
  month: SiteFeedbackMonthId | '',
): SiteFeedbackStatusBlock[] {
  return blocks.map((b) => ({ ...b, groups: b.groups.filter((v) => !month || monthOfDay(v.since) === month) }))
}

/** Rewrites of one month, as a concern's fold shows them. */
export interface SiteFeedbackEntriesMonth {
  month: SiteFeedbackMonthId
  entries: SiteFeedbackEntry[]
}

/**
 * Rewrites grouped by the month they were written in, newest month first;
 * within a month in the order given (01.12.2026). The page names the month
 * once over its rewrites instead of at each.
 */
export function siteFeedbackEntriesByMonth(entries: readonly SiteFeedbackEntry[]): SiteFeedbackEntriesMonth[] {
  const byMonth = new Map<SiteFeedbackMonthId, SiteFeedbackEntry[]>()
  for (const entry of entries) {
    const list = byMonth.get(entry.month)
    if (list) list.push(entry)
    else byMonth.set(entry.month, [entry])
  }
  return [...byMonth.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, list]) => ({ month, entries: list }))
}

/* ------------------------------------------------------------------ */
/* Changes                                                              */
/* ------------------------------------------------------------------ */

/** A change with the concerns it answered looked up. */
export interface SiteChangeView {
  change: SiteChange
  /** Empty for a change the monitor made on its own. */
  concerns: SiteFeedbackGroup[]
}

/**
 * The changes newest first, the id breaking a tie so the order never
 * flickers (22.12.2026). A concern id no concern carries is left out here
 * and named by the check.
 */
export function siteChangesList(changes: SiteChangesFile, groups: SiteFeedbackGroupsFile): SiteChangeView[] {
  const byId = new Map(groups.groups.map((g) => [g.id, g]))
  return [...changes.changes]
    .sort((a, b) => b.day.localeCompare(a.day) || a.id.localeCompare(b.id))
    .map((change) => ({
      change,
      concerns: (change.concerns ?? []).map((id) => byId.get(id)).filter((g): g is SiteFeedbackGroup => g !== undefined),
    }))
}

/* ------------------------------------------------------------------ */
/* The whole page                                                       */
/* ------------------------------------------------------------------ */

export interface SiteFeedbackView {
  state: SiteFeedbackState
  rounds: SiteFeedbackRoundFigures[]
  byStatus: SiteFeedbackStatusBlock[]
  changes: SiteChangeView[]
  /**
   * No concern and no round: the section says so in a sentence. Rewrites no
   * concern gathers yet do not count, for the page does not show them
   * (01.12.2026).
   */
  empty: boolean
}

export function siteFeedbackView(
  entries: SiteFeedbackEntriesFile,
  groups: SiteFeedbackGroupsFile,
  changes: SiteChangesFile,
  today: string,
): SiteFeedbackView {
  const rounds = siteFeedbackRoundFigures(entries, groups)
  const byStatus = siteFeedbackByStatus(entries, groups, changes)
  return {
    state: siteFeedbackState(groups, today),
    rounds,
    byStatus,
    changes: siteChangesList(changes, groups),
    empty: !rounds.length && !byStatus.some((b) => b.groups.length),
  }
}

/* ------------------------------------------------------------------ */
/* The check                                                            */
/* ------------------------------------------------------------------ */

const isCount = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0
const isText = (s: unknown): s is string => typeof s === 'string' && s.trim().length > 0
/**
 * A plain path of this site: one leading slash, not `//host`, and no
 * backslash, whitespace or control character anywhere (01.12.2026). A
 * browser reads `/\` as `//`, so `/\evil.example` led to another site
 * while it passed the check for one slash.
 */
const isPath = (s: unknown): s is string => typeof s === 'string' && s.startsWith('/') && !s.startsWith('//') && !/[\\\s\p{Cc}]/u.test(s)

/**
 * How long before the end of its month a round may appear. The round is
 * promised for the end of each month: one published on the 2nd would leave
 * the month's later entries without a round while the page calls the month
 * done. Seven days leave room for a round done before a holiday.
 */
export const SITE_FEEDBACK_ROUND_EARLY_DAYS = 7

/**
 * Everything wrong with the three files, in plain English, one problem per
 * line; empty when they are sound. `today` is the Vienna calendar day
 * (`todayIso`): no date in any file may lie after it.
 */
export function siteFeedbackProblems(
  entriesFile: SiteFeedbackEntriesFile,
  groupsFile: SiteFeedbackGroupsFile,
  changesFile: SiteChangesFile,
  today: string,
): string[] {
  const problems: string[] = []
  const say = (p: string) => problems.push(p)
  const thisMonth = monthOfDay(today)

  /* Entries */
  const entryIds = new Set<string>()
  const entryMonth = new Map<string, string>()
  const keptByMonth = new Map<string, number>()
  for (const [i, e] of entriesFile.entries.entries()) {
    const at = `entry ${typeof e.id === 'string' && e.id ? e.id : `#${i}`}`
    const idMatch = typeof e.id === 'string' ? ENTRY_ID_RE.exec(e.id) : null
    if (!idMatch) say(`${at}: id is not of the form f-YYYY-MM-NNN`)
    else if (idMatch[1] !== e.month) say(`${at}: id names month ${idMatch[1]}, but the entry says ${e.month}`)
    if (entryIds.has(e.id)) say(`${at}: id occurs more than once`)
    entryIds.add(e.id)
    entryMonth.set(e.id, e.month)
    if (!isMonthId(e.month)) say(`${at}: month "${e.month}" is not a valid YYYY-MM`)
    else if (e.month > thisMonth) say(`${at}: month ${e.month} is later than today (${today})`)
    // An entry may come without a page (02.12.2026, `SiteFeedbackEntry.page`).
    if (e.page !== undefined && !isPath(e.page)) say(`${at}: page "${e.page}" is not a plain path on this site (one leading /, no backslash, whitespace or control character)`)
    if (!isText(e.text)) say(`${at}: text is empty`)
    if (e.claim !== undefined && !isText(e.claim)) say(`${at}: claim is present but empty`)
    keptByMonth.set(e.month, (keptByMonth.get(e.month) ?? 0) + 1)
  }

  /* Months */
  const monthIds = new Set<string>()
  for (const m of entriesFile.months) {
    const at = `months ${m.month}`
    if (!isMonthId(m.month)) say(`months: "${m.month}" is not a valid YYYY-MM`)
    else if (m.month > thisMonth) say(`${at}: later than today (${today})`)
    if (monthIds.has(m.month)) say(`${at}: listed more than once`)
    monthIds.add(m.month)
    for (const key of ['kept', 'dropped', 'expired'] as const) {
      if (!isCount(m[key])) say(`${at}: ${key} is not a whole number of zero or more`)
    }
    const kept = keptByMonth.get(m.month) ?? 0
    if (m.kept !== kept) say(`${at}: kept is ${m.kept}, but ${kept} entries carry that month`)
  }
  for (const month of keptByMonth.keys()) {
    if (!monthIds.has(month)) say(`entries of ${month} have no record in months`)
  }

  /* collectingSince and rounds */
  const since = groupsFile.collectingSince
  if (since !== null) {
    if (!isDay(since)) say(`collectingSince "${since}" is not a real date YYYY-MM-DD`)
    else if (since > today) say(`collectingSince ${since} is later than today (${today})`)
  }
  const sinceMonth = since && isDay(since) ? monthOfDay(since) : null
  if (since === null && (groupsFile.rounds.length || entriesFile.entries.length || entriesFile.months.length)) {
    say('collectingSince is null, but there are entries or rounds: set the day the form went live')
  }
  if (sinceMonth) {
    for (const month of monthIds) {
      if (isMonthId(month) && month < sinceMonth) say(`months ${month}: before collectingSince (${since})`)
    }
  }

  const roundMonths = new Set<string>()
  for (const r of groupsFile.rounds) {
    const at = `round ${r.month}`
    if (!isMonthId(r.month)) say(`round: month "${r.month}" is not a valid YYYY-MM`)
    if (roundMonths.has(r.month)) say(`${at}: more than one round closes this month`)
    roundMonths.add(r.month)
    if (sinceMonth && isMonthId(r.month) && r.month < sinceMonth) {
      say(`${at}: closes a month before collectingSince (${since})`)
    }
    if (!isDay(r.published)) say(`${at}: published "${r.published}" is not a real date YYYY-MM-DD`)
    else {
      if (r.published > today) say(`${at}: published ${r.published} is later than today (${today})`)
      if (isMonthId(r.month) && r.published < `${r.month}-01`) {
        say(`${at}: published ${r.published} before the month it closes began`)
      } else if (isMonthId(r.month) && r.published < daysBefore(lastDayOfMonth(r.month), SITE_FEEDBACK_ROUND_EARLY_DAYS)) {
        say(`${at}: published ${r.published}, more than ${SITE_FEEDBACK_ROUND_EARLY_DAYS} days before the month ends (${lastDayOfMonth(r.month)}): the month's later entries would have no round`)
      }
    }
  }
  // A month read but closed by no round is not a fault of the files: the
  // page names the month of the last round, so a reader sees how old it is.
  const lastRound = siteFeedbackLastRound(groupsFile)

  /* Changes (22.12.2026) */
  const knownGroups = new Set(groupsFile.groups.map((g) => g.id))
  // The month a concern's first entry was written in: a change before it
  // did not come from the concern, however well it serves it.
  const firstMonthOf = new Map<string, string>()
  for (const g of groupsFile.groups) {
    const months = (Array.isArray(g.entries) ? g.entries : []).map((id) => entryMonth.get(id)).filter((m): m is string => isMonthId(m))
    if (months.length) firstMonthOf.set(g.id, months.sort()[0]!)
  }
  const changeIds = new Set<string>()
  const changeOfGroup = new Map<string, string>()
  for (const [i, c] of changesFile.changes.entries()) {
    const at = `change ${typeof c.id === 'string' && c.id ? c.id : `#${i}`}`
    if (typeof c.id !== 'string' || !GROUP_ID_RE.test(c.id)) say(`${at}: id is not a lowercase slug`)
    if (changeIds.has(c.id)) say(`${at}: id occurs more than once`)
    changeIds.add(c.id)
    if (!isDay(c.day)) say(`${at}: day "${c.day}" is not a real date YYYY-MM-DD`)
    else if (c.day > today) say(`${at}: day ${c.day} is later than today (${today})`)
    if (!isText(c.title)) say(`${at}: title is empty`)
    else if (c.title.length > SITE_CHANGE_TITLE_MAX) say(`${at}: title is longer than ${SITE_CHANGE_TITLE_MAX} characters`)
    else if (/\.$/.test(c.title)) say(`${at}: title ends in a full stop`)
    if (!isText(c.text)) say(`${at}: text is empty`)
    if (!isPath(c.where)) say(`${at}: where is not a plain path on this site (one leading /, no backslash, whitespace or control character)`)
    if (c.concerns !== undefined && !Array.isArray(c.concerns)) say(`${at}: concerns is not a list`)
    const seen = new Set<string>()
    for (const id of Array.isArray(c.concerns) ? c.concerns : []) {
      if (seen.has(id)) say(`${at}: names concern ${id} twice`)
      seen.add(id)
      if (!knownGroups.has(id)) say(`${at}: names concern ${id}, which no concern carries`)
      const first = firstMonthOf.get(id)
      if (first && isDay(c.day) && monthOfDay(c.day) < first) {
        say(`${at}: names concern ${id}, whose first entry came in ${first}, after the change (${c.day}): it did not come from the concern; answer it offen with a sentence on what the site offers`)
      }
      const other = changeOfGroup.get(id)
      if (other && other !== c.id) say(`${at}: concern ${id} is answered by change ${other} too: a concern stands in one change, the one that did what it asked`)
      else changeOfGroup.set(id, c.id)
    }
  }

  /* Groups */
  const groupIds = new Set<string>()
  const groupOfEntry = new Map<string, string>()
  if (groupsFile.groups.length && !lastRound) say('there are concerns, but no round publishes them')
  for (const [i, g] of groupsFile.groups.entries()) {
    const at = `group ${typeof g.id === 'string' && g.id ? g.id : `#${i}`}`
    if (typeof g.id !== 'string' || !GROUP_ID_RE.test(g.id)) say(`${at}: id is not a lowercase slug`)
    if (groupIds.has(g.id)) say(`${at}: id occurs more than once`)
    groupIds.add(g.id)
    if (!isText(g.title)) say(`${at}: title is empty`)
    if (!isText(g.summary)) say(`${at}: summary is empty`)
    // `where` went to the change on 22.12.2026; a file written before
    // would still carry it.
    if ((g as { where?: unknown }).where !== undefined) say(`${at}: where is set, but a concern carries none: the change that answered it says where`)
    const answeredBy = changeOfGroup.get(g.id)
    if (answeredBy) {
      // Answered by a change: the change says what, where and when, and
      // the concern carries no answer of its own that could contradict it.
      for (const key of ['status', 'reason', 'since'] as const) {
        if (g[key] !== undefined) say(`${at}: change ${answeredBy} answers it, so it carries no ${key}: take it out`)
      }
    } else {
      if ((g.status as string | undefined) === 'umgesetzt') {
        say(`${at}: umgesetzt is not written on a concern: name the concern in the change that did what it asked (site-changes.json)`)
      } else if (!(SITE_FEEDBACK_SET_STATUSES as readonly (string | undefined)[]).includes(g.status)) {
        say(`${at}: status "${g.status}" is not one of ${SITE_FEEDBACK_SET_STATUSES.join(', ')}, and no change answers it`)
      }
      // An `offen` answer may come without a sentence (02.12.2026); a
      // `nicht-geplant` one needs its why.
      if (g.status === 'nicht-geplant') {
        if (!isText(g.reason)) say(`${at}: reason is empty`)
      } else if (g.reason !== undefined && !isText(g.reason)) say(`${at}: reason is present but empty`)
      if (!isDay(g.since)) say(`${at}: since "${g.since}" is not a real date YYYY-MM-DD`)
      else if (g.since > today) say(`${at}: since ${g.since} is later than today (${today})`)
      // An `offen` or `nicht-geplant` answer is set in a round, so it is
      // not later than the last one. `umgesetzt` travels with the change,
      // on any day up to today (01.12.2026).
      if (lastRound && isDay(lastRound.published) && isDay(g.since) && g.since > lastRound.published) {
        say(`${at}: its ${g.status} answer (${g.since}) is later than the last round (${lastRound.published}): only a change may answer a concern without a round`)
      }
    }
    if (!Array.isArray(g.entries) || !g.entries.length) say(`${at}: gathers no entry`)
    const seen = new Set<string>()
    for (const id of Array.isArray(g.entries) ? g.entries : []) {
      if (seen.has(id)) say(`${at}: names ${id} twice`)
      seen.add(id)
      if (!entryIds.has(id)) say(`${at}: names ${id}, which no entry carries`)
      const month = entryMonth.get(id)
      if (lastRound && month && isMonthId(month) && month > lastRound.month) {
        say(`${at}: gathers ${id} of ${month}, later than the last round (${lastRound.month}): it was grouped before its round`)
      }
      const other = groupOfEntry.get(id)
      if (other && other !== g.id) say(`${at}: ${id} stands in group ${other} too`)
      else groupOfEntry.set(id, g.id)
    }
  }

  // An entry that stands in no concern is not on the page, so a forgotten
  // one would be gone without a trace: an entry of a month before the last
  // round's was passed by and is named here. An entry of the last round's
  // own month, or later, may wait: written on the 30th and read after that
  // round, it keeps its month and waits for the next one. That is the one
  // thing deliberately not flagged here.
  if (lastRound && isMonthId(lastRound.month)) {
    for (const e of entriesFile.entries) {
      if (!groupOfEntry.has(e.id) && isMonthId(e.month) && e.month < lastRound.month) {
        say(`entry ${e.id}: stands in no concern, but its month ${e.month} is before the last round (${lastRound.month}), so no round will show it`)
      }
    }
  }

  return problems
}
