/**
 * Urgency thresholds for Begutachtung deadlines — one definition for the
 * tones of a detail page's deadline card and for the state line of a list row
 * (`EntryState`).
 */
import { daysUntil, formatDateDe, formatDateWeekdayDe, fristLabel, spanInDays } from '#shared/utils/format'
import { GP_STARTS, gpNameDe } from '#shared/utils/gp'
import { RV_LATENCY_CONTEXT_DAYS } from '#shared/utils/rvLatency'

/** Deadline ends in ≤ N days → critical (red badge tone). */
const DEADLINE_CRITICAL_DAYS = 3

/** Deadline ends in ≤ N days → serious (orange badge tone). */
const DEADLINE_SERIOUS_DAYS = 7

// --- Measured surface: exported for tests and harness scripts, not for the app. ---
/**
 * Started ≤ N days ago → the „Neu" mark on the row („Neu: Begutachtung").
 *
 * Seven days, for the reader who looks once a week — the same week the
 * deadline warning means. Measured 17.09.2026 over 2025-01-01 → today: a
 * median of 3 open rows carry the mark (p90 8, max 24). In a list that is
 * typically 13 rows long that is a findable minority and not a column of
 * flags.
 *
 * Since 03.10.2026 the same window marks a row whose current station was
 * reached in it (`isWithinNewWindow`); the measurement above counts
 * Begutachtungen only.
 */
export const NEW_ARRIVAL_DAYS = 7

/**
 * Whether a date lies inside that window: today, or up to
 * `NEW_ARRIVAL_DAYS` back, on the Vienna day `daysUntil` counts by. A future
 * date is not new, and neither is a missing one.
 *
 * No `active` guard, unlike `isNewArrival` below, and on purpose: the later
 * stations have no such condition. A Kundmachung is news whether or not
 * anything can still be done about it — nobody files a Stellungnahme on a
 * law in the Bundesgesetzblatt, and that it got there this week is exactly
 * what the weekly reader came to find out.
 */
export function isWithinNewWindow(date: string | null | undefined): boolean {
  const days = daysUntil(date)
  return days !== null && days <= 0 && days >= -NEW_ARRIVAL_DAYS
}

/**
 * Whether a still-running Begutachtung began inside that window.
 *
 * `active` is part of the question, not a caller's concern: "neu" on a
 * closed Verfahren would mark the one thing nobody can act on any more.
 * The guard is specific to this event, the Begutachtung; the later
 * stations are marked by `isWithinNewWindow` alone.
 */
export function isNewArrival(
  startedAt: string | null | undefined,
  active: boolean,
): boolean {
  return active && isWithinNewWindow(startedAt)
}

export type DeadlineTone = 'critical' | 'serious' | 'neutral' | 'inactive'

/**
 * One tone decision for every deadline surface — a detail page's
 * deadline card and the state line of a row (`EntryState`). Defense in depth alongside
 * server-side `reconcileActive`: even with stale client data an expired
 * deadline renders muted, never as a red element.
 */
export function deadlineTone(
  deadline: string | null | undefined,
  active: boolean,
): DeadlineTone {
  if (!active) return 'inactive'
  const days = daysUntil(deadline)
  if (days === null) return 'neutral'
  if (days < 0) return 'inactive'
  if (days <= DEADLINE_CRITICAL_DAYS) return 'critical'
  if (days <= DEADLINE_SERIOUS_DAYS) return 'serious'
  return 'neutral'
}

/**
 * The ground of every deadline surface, keyed by tone — the list row's state
 * box (`EntryState`) and a detail page's deadline card share it, so
 * one state reads as one colour wherever it stands.
 *
 * Blue for the calm open state because blue means "you can do something
 * here" (main.css, 03.10.2026): `neutral` is only ever an open window — an
 * active Frist without haste, or a Vorlage that still takes Stellungnahmen.
 *
 * `accent-50` for it, not `accent-wash`: the open list is
 * typically 13 rows long, one of them critical. With `accent-wash` (#cde2fb)
 * twelve strong blue boxes would stand beside one pale red — the rarest
 * colour has to be the most conspicuous, or the column is decoration.
 *
 * Both urgent tones at /30 since 03.10.2026, in that order of strength:
 * open < serious < critical. At /15 the serious wash was a second pink
 * beside critical's and fainter than `accent-50`; orange is a light hue
 * that needs twice the wash to read as orange, and critical followed to /30
 * so that it stays the loudest. The numbers stand beside
 * `--color-status-serious` in main.css.
 */
export const deadlineGroundClass: Record<DeadlineTone, string> = {
  critical: 'bg-status-critical/30',
  serious: 'bg-status-serious/30',
  neutral: 'bg-accent-50',
  inactive: 'bg-ink-muted/15',
}

/**
 * The edge of a detail page's deadline card, beside its ground. The list's
 * boxes stand on white rows; the card stands on the page, and `accent-50`
 * (#e6f0fd) against `page` (#f5f4ef) is ~1,08:1 — only hue parted them, and
 * the page's one action read weaker than the white spine card above it. A
 * border in the card's own tone gives it back an edge. Not a WCAG need (a
 * grouping outline is exempt from 1.4.11), a legibility one.
 */
const deadlineEdgeClass: Record<DeadlineTone, string> = {
  critical: 'border-status-critical/40',
  serious: 'border-status-serious/40',
  neutral: 'border-accent-200',
  inactive: 'border-hairline',
}

/** Ground and edge of a detail page's deadline card, for one tone. */
export function deadlineCardClass(tone: DeadlineTone): string {
  return `${deadlineGroundClass[tone]} ${deadlineEdgeClass[tone]}`
}

/** The card of a place to act that has no Frist: a door without one (`DoorCard`), and the two of the vision's pages (`VisionAssistent`, `VisionMitmachen`). */
export const ACT_CARD_CLASS = deadlineCardClass('neutral')

interface FristDivergence {
  /** RIS's end of the Frist (ISO date) */
  date: string
  /** RIS entry of the draft, so the claim is checkable; null when unmatched */
  url: string | null
  /** Absolute difference in days — the direction is in `later` */
  days: number
  /** true = RIS names a LATER date, the direction that can cost a deadline */
  later: boolean
}

/**
 * The two official sources disagree about when the Begutachtungsfrist ends.
 *
 * Only while the Frist runs: this is the one RIS fact a submitter can act on,
 * and it used to render inside the RIS block, which appears only once the
 * Verfahren is closed — shown exactly when it had become trivia. Afterwards
 * the divergence is a data-quality curiosity and stays in `/api/ris-map`.
 *
 * Sign convention is the join's (`RisMapRow.endeOffsetDays` = RIS Ende −
 * Parliament Frist): positive means RIS is later. Getting this backwards
 * would tell a submitter the wrong thing, which is why it is tested.
 *
 * Rare by measurement: one draft per Gesetzgebungsperiode (56/ME in XXVIII,
 * one in XXVII, both exactly 31 days).
 */
export function fristDivergence(
  ris: { endeOffsetDays: number | null; risEnde: string | null; risUrl: string | null } | null,
  active: boolean,
): FristDivergence | null {
  if (!active || !ris?.endeOffsetDays || !ris.risEnde) return null
  return {
    date: ris.risEnde,
    url: ris.risUrl,
    days: Math.abs(ris.endeOffsetDays),
    later: ris.endeOffsetDays > 0,
  }
}

const AVG_DAYS_PER_MONTH = 30.44

/**
 * The quotable verdict sentence for a long-quiet draft
 * (TheyWorkForYou pattern): a fixed, controlled vocabulary with elapsed
 * time as the honesty bracket — the journalist's lede, pre-written so it
 * cannot be editorialized into "shelved". Null while the deadline is
 * missing/unparseable or still within RV_LATENCY_CONTEXT_DAYS, where the
 * latency context speaks instead of a verdict.
 */
export function noRvVerdictDe(deadline: string | null | undefined): string | null {
  const days = daysUntil(deadline)
  if (days === null || days >= -RV_LATENCY_CONTEXT_DAYS) return null
  const months = Math.floor(-days / AVG_DAYS_PER_MONTH)
  const elapsed =
    months >= 24
      ? `vor über ${Math.floor(months / 12)} Jahren`
      : months >= 12
        ? 'vor über einem Jahr'
        : `vor ${months} Monaten`
  return `Seit Ende der Begutachtungsfrist ${elapsed} liegt keine Regierungsvorlage vor.`
}

/**
 * Below this many days a Begutachtungsfrist is called short, the lowest of
 * the three levels (`fristClassOf`); a line of our own, not the
 * Verordnung's. Measured on
 * 30.09.2026 over list 81, Einlangen → Frist, GP XXV–XXVIII (983 drafts):
 * the median is 28 days in every period, with peaks at 28 and 42; under 21
 * days ran 26–33 % of drafts, under 14 days 11–17 %. Re-measured 28.11.2026
 * from the Frist's start (`fristStartOf`: the ministry's start in RIS where
 * the join has the record, else Einlangen; `pnpm corpus:frist-praxis`, 1,002
 * drafts): median still 28 everywhere, under 21 days 24,1 / 24,5 / 23,4 /
 * 37,0 % for XXV–XXVIII.
 *
 * Three weeks and not two, because two would miss the case the level is for:
 * 115/ME XXVIII, the Sterbeverfügungsgesetz, ran exactly 14 days.
 */
export const SHORT_FRIST_DAYS = 21

/**
 * From this many days on the Frist is the one § 9 Abs. 3
 * WFA-Grundsatz-Verordnung names for the Regelfall: six weeks, „Volle
 * Frist"; below it „unter dem Regelfall" (`fristClassOf`). Reached by
 * 22–25 % of drafts in the same measurement; by 18–27 % counted from the
 * Frist's start (28.11.2026, `FRIST_PRACTICE` below).
 */
export const FULL_FRIST_DAYS = 42

/**
 * Frist practice per Gesetzgebungsperiode — the median the single Frist bar
 * draws where a draft stands outside the count (`DraftFristChart`), measured for the period the draft's Frist
 * began in (21.10.2026). Until then one median „seit 2013" stood for every
 * draft; readers who write Stellungnahmen asked to be compared with the
 * practice of the government in office, not with an average over four.
 *
 * Ministerialentwürfe: measured 28.11.2026 by `pnpm corpus:frist-praxis`,
 * Frist's start → Parliament's Fristende (`spanInDays`, Frists of at least a
 * day). The start is the one the site counts from (`fristStartOf`, decided
 * 28.11.2026): the ministry's start in RIS where the shipped join pairs the
 * draft with a record — XXV 269 of 329 drafts, XXVI 151 of 163, XXVII 338 of
 * 350, XXVIII 164 of 165 — else Einlangen. Until then the rows were counted
 * from Einlangen through the endpoints (21.10.2026, no script); from
 * Einlangen the same lists give 17,3 / 22,1 / 24,0 / 21,8 % at six weeks.
 * The running period's row is a snapshot (Stand 28.11.2026) and is
 * re-measured when the period closes, with `outcomes.ts`.
 *
 * Verordnungsentwürfe: measured 21.10.2026 from the RIS Begut corpus
 * (`/api/ris-drafts?gp=&art=verordnung`, assigned to a period by
 * `gpWindow`), from RIS's own Beginn, as always. The median barely moves —
 * 28 days everywhere but the Verordnungen of XXV (29) — the share that
 * reaches the Regelfall does: 18–27 % for the Entwürfe, 15–21 % for the
 * Verordnungen.
 *
 * Under three weeks, for the record and not on the page: Entwürfe 24,1 /
 * 24,5 / 23,4 / 37,0 % (28.11.2026), Verordnungen 16,6 / 15,3 / 21,8 / 21,1 %.
 */
export interface FristPractice {
  /** Frists measured. */
  drafts: number
  /** Median length in days. */
  median: number
  /** Share that reached the Regelfall (`FULL_FRIST_DAYS`). */
  fullShare: number
}

// --- Measured surface: exported for tests and harness scripts, not for the app. ---
export const FRIST_PRACTICE: Readonly<Record<FristKind, Readonly<Record<string, FristPractice>>>> = {
  entwurf: {
    XXVIII: { drafts: 165, median: 28, fullShare: 0.261 },
    XXVII: { drafts: 350, median: 28, fullShare: 0.271 },
    XXVI: { drafts: 163, median: 28, fullShare: 0.215 },
    XXV: { drafts: 324, median: 28, fullShare: 0.182 },
  },
  verordnung: {
    XXVIII: { drafts: 204, median: 28, fullShare: 0.206 },
    XXVII: { drafts: 624, median: 28, fullShare: 0.146 },
    XXVI: { drafts: 287, median: 28, fullShare: 0.164 },
    XXV: { drafts: 500, median: 29, fullShare: 0.162 },
  },
}

export type FristKind = 'entwurf' | 'verordnung'

export interface FristPeriod {
  gp: string
  practice: FristPractice
  /** „XXVIII. GP" — under the bar's tick (`gpNameDe`). */
  basisShort: string
}

/**
 * The period a Frist began in, with its practice row — by date, so the
 * Ministerialentwurf and the RIS record are placed the same way (the RIS
 * records carry no GP, `gpWindow`). Null before GP XXV or without a start:
 * there is no measured row, and the bar then shows the Regelfall alone
 * rather than borrow another period's median.
 */
export function fristPeriodFor(start: string | null | undefined, kind: FristKind = 'entwurf'): FristPeriod | null {
  if (!start) return null
  const day = start.slice(0, 10)
  const gp = Object.keys(GP_STARTS)
    .filter((g) => GP_STARTS[g]! <= day)
    .sort((a, b) => GP_STARTS[b]!.localeCompare(GP_STARTS[a]!))[0]
  const practice = gp ? FRIST_PRACTICE[kind][gp] : undefined
  if (!gp || !practice) return null
  return { gp, practice, basisShort: gpNameDe(gp) }
}

/**
 * Where a federal draft's Frist sits against the Regelfall of § 9 Abs. 3
 * WFA-Grundsatz-Verordnung (`BEDINGUNGEN_MASSSTAB.frist`), in three levels
 * (29.11.2026, maintainer's decision; `docs/decisions/framing.md`, „The
 * length of a Frist"):
 *
 *  - `full`, six weeks or more: „Volle Frist", the Frist reaches the
 *    Regelfall;
 *  - `under`, three weeks up to six: below the Regelfall, worded as the
 *    fact alone, „Frist 38 Tage", no verdict word;
 *  - `short`, under three weeks: „Kurze Frist: 19 Tage", as before. Under
 *    the Regelfall as well; the three weeks are our own line
 *    (`SHORT_FRIST_DAYS`), kept because ten days and five weeks are
 *    different things for someone who wants to file.
 *
 * Every Frist with a length gets a level. Until 29.11.2026 only the edges
 * did, on the reasoning that a mark against six weeks alone would stand on
 * three quarters of all pages; the rule of 27.11.2026 on yardsticks took
 * that back: that it stands on most is the finding. Never „zu kurz": the
 * Verordnung allows less where a matter is urgent, so one short Frist is no
 * breach, and no level takes a colour or a symbol of alarm.
 *
 * The Bund's only. A Land's Frist is not held against it (`landStations`,
 * `viewOfLand`): the Verordnung binds „die Organe des Bundes".
 */
export type FristClass = 'short' | 'under' | 'full' | null

export function fristClassOf(start: string | null | undefined, deadline: string | null | undefined): FristClass {
  const days = spanInDays(start, deadline)
  if (days === null || days < 1) return null
  if (days < SHORT_FRIST_DAYS) return 'short'
  if (days < FULL_FRIST_DAYS) return 'under'
  return 'full'
}

/** The length alone — „2 Wochen", „10 Tage": weeks wherever the span is a
 *  clean multiple of seven, days otherwise. Shared by the rail, the list
 *  entry and the page's sentence, so none of them can disagree. */
export function fristSpanDe(start: string | null | undefined, deadline: string | null | undefined): string | null {
  const days = spanInDays(start, deadline)
  if (days === null || days < 1) return null
  if (days >= 14 && days % 7 === 0) return `${days / 7} Wochen`
  return days === 1 ? '1 Tag' : `${days} Tage`
}

/**
 * Each level's words, in one record: the one place a second language
 * replaces them (29.11.2026, maintainer's decisions): the fact first and no
 * verdict word for the middle level. The Regelfall stood beside every
 * Frist below it for an afternoon („· Regelfall 6 Wochen"); it went from
 * rail and list the same day: the draft's page sets the Frist against it
 * (`DraftFristChart`), and „Kurze" and „Volle" already say where a Frist
 * stands.
 */
const FRIST_CLASS_DE = {
  short: (span: string) => `Kurze Frist: ${span}`,
  under: (span: string) => `Frist ${span}`,
  full: (span: string) => `Volle Frist: ${span}`,
  /** The length where no yardstick applies (a Land's Frist): the middle level's words. */
  plain: (span: string) => `Frist ${span}`,
} as const

/**
 * The Frist as a check `/zahlen` counts for the period (`CountedCheck`,
 * 29.11.2026): its question and the way to the section that counts it, the
 * link's words naming what it shows. The question is `/zahlen`'s, in the
 * present tense while the Frist runs (01.12.2026); `/zahlen` and the link to
 * it are about a whole period and keep „war".
 */
export const FRIST_CHECK_DE = {
  question: { running: 'Wie lang ist die Begutachtungsfrist?', closed: 'Wie lang war die Begutachtungsfrist?' },
  to: '/zahlen#frist',
  linkText: 'Alle Entwürfe: Wie lang war die Begutachtungsfrist?',
} as const

/** The level with the length — „Kurze Frist: 19 Tage", „Frist 38 Tage",
 *  „Volle Frist: 6 Wochen": the one wording for rail and list alike. Null
 *  without a length. */
export function fristLevelDe(start: string | null | undefined, deadline: string | null | undefined): string | null {
  const cls = fristClassOf(start, deadline)
  const span = fristSpanDe(start, deadline)
  if (!cls || !span) return null
  return FRIST_CLASS_DE[cls](span)
}

/** The length alone where no yardstick applies — „Frist 6 Wochen" for a
 *  Land's draft (`landStations`). */
export function fristPlainDe(start: string | null | undefined, deadline: string | null | undefined): string | null {
  const span = fristSpanDe(start, deadline)
  return span ? FRIST_CLASS_DE.plain(span) : null
}

/** „03.06.–17.06.2026", the year once where both ends share it; the
 *  deadline alone („bis 17.06.2026") without a start. */
export function fristRangeDe(start: string | null | undefined, deadline: string): string {
  const end = formatDateDe(deadline)
  if (!start || spanInDays(start, deadline) === null) return `bis ${end}`
  const from = formatDateDe(start)
  return from.slice(-4) === end.slice(-4) ? `${from.slice(0, -4)}–${end}` : `${from} – ${end}`
}

/**
 * The Frist, running or closed, as the fact under „Die Begutachtung": its
 * range, where no bar can be drawn. Where one can, `fristCheckFact` takes
 * its place and the bar's row carries the range beside the length
 * (04.12.2026). One row for both detail pages. Structurally a `Fact`
 * (`FactList`), kept free of the component here.
 */
export function fristFact(
  start: string | null | undefined,
  deadline: string,
): { key: 'frist'; title: string; text: string } {
  return { key: 'frist', title: 'Begutachtungsfrist', text: fristRangeDe(start, deadline) }
}

/**
 * „Wie lang war die Begutachtungsfrist?" as the Frist's row, the check `/zahlen` counts
 * (`CountedCheck`): the question names the row, and the page fills the
 * slot `value-frist-dauer` with `DraftFristChart`, which states the length
 * and the range over the bar. It replaces the range's own row
 * (`fristFact`), which stands only where this one is null: without a
 * length of at least a day there is no bar to draw. In the frame since
 * 04.12.2026 (maintainer); a subsection under it from 29.11.2026, the only
 * check outside its frame.
 */
export function fristCheckFact(
  start: string | null | undefined,
  deadline: string | null | undefined,
  running: boolean,
): { key: 'frist-dauer'; title: string } | null {
  if (fristSpanDe(start, deadline) === null) return null
  return { key: 'frist-dauer', title: FRIST_CHECK_DE.question[running ? 'running' : 'closed'] }
}

/**
 * The Frist's row in the frame of „Die Begutachtung", on both detail
 * pages: the check with its bar where one can be drawn, else the range.
 */
export function fristRowFact(
  start: string | null | undefined,
  deadline: string,
  running: boolean,
): NonNullable<ReturnType<typeof fristCheckFact>> | ReturnType<typeof fristFact> {
  return fristCheckFact(start, deadline, running) ?? fristFact(start, deadline)
}

/**
 * The median the Frist bar draws as its dashed rule: that of the period the
 * Frist began in (`FRIST_PRACTICE`), null where that period was not counted.
 * The bar and the credit line that names the median as ours both ask here,
 * so the line never claims a rule the bar does not draw.
 */
export function fristMedianDays(start: string | null | undefined, kind: FristKind = 'entwurf'): number | null {
  return fristPeriodFor(start, kind)?.practice.median ?? null
}

/**
 * Where a Begutachtung stands, in a few words for a link preview or a search
 * snippet: open with or without a Frist, closed with or without a date.
 *
 * Two shapes, for where the phrase stands. `fact` stands alone between „·"
 * („Frist bis 16.10.2026 · 12 Stellungnahmen", the draft page's og facts);
 * `clause` continues a sentence after the type word („Verordnungsentwurf, in
 * Begutachtung bis 16.10.2026", the RIS page's description). Closed, both say
 * the same, so a closed one never reads „in Begutachtung".
 */
export function fristStateDe(
  active: boolean,
  deadline: string | null | undefined,
  shape: 'fact' | 'clause' = 'fact',
): string {
  if (active) {
    if (shape === 'clause') return deadline ? `in Begutachtung bis ${formatDateDe(deadline)}` : 'in Begutachtung'
    return deadline ? `Frist bis ${formatDateDe(deadline)}` : 'Begutachtung läuft'
  }
  return deadline ? `Begutachtung endete am ${formatDateDe(deadline)}` : 'Begutachtung abgeschlossen'
}

/**
 * A running Frist as a door says it, the countdown and then the day it
 * counts to: „Noch 6 Tage · bis Do., 10.12.2026". The days say how
 * urgent, the date with its weekday is what one plans by (15.11.2026). Not
 * on the last day, where „Endet heute" names it, nor without a date. One
 * wording for the door card's heading (`DoorCard`), at the top and in
 * the short card that repeats it at the end of its section (`compact`).
 */
export function doorFristDe(deadline: string | null | undefined): string {
  const label = fristLabel(deadline, true)
  const days = daysUntil(deadline)
  return deadline && days !== null && days > 0 ? `${label} · bis ${formatDateWeekdayDe(deadline)}` : label
}
