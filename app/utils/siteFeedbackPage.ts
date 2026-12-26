/**
 * The words `/feedback` chooses between (30.11.2026): the tabs of the
 * three answers and the words of a concern's card, the state line, the
 * table of figures and the pages' names. The logic
 * that picks one is `shared/utils/siteFeedbackRounds.ts`; the running prose
 * stands in the page's template, as on the other prose pages. One place per
 * language.
 *
 * WHY NO LEAD WORD ON „STEHT NOCH AUS". The four gap lead words of
 * `shared/utils/gaps.ts` say whose gap it is when the monitor cannot show a
 * step of a law. A round not yet published is no gap in following a law:
 * it is the monitor's own promise, due and not yet kept, and the sentence
 * says that in plain words. „Nicht im Monitor" would read as „by design",
 * which it is not. It is a state, like „noch keine Regierungsvorlage", and
 * takes none.
 *
 * WHY THE STATUS STANDS AS A TAB IN WORDS (maintainer). All three in view, on
 * a phone too, so standstill is as visible as change. No colour, no icon, no
 * badge: a green „Umgesetzt" would read as praise and a grey „Derzeit
 * nicht geplant" as a verdict on the reader who asked. The tab states
 * the fact, and the concern's `reason`, where it carries one, says the
 * rest.
 *
 * WHY THESE THREE WORDS (01.12.2026, the maintainer). „Vorgemerkt" for
 * `offen`, where „Noch nicht entschieden" stood: that read like a waiting
 * room. „Fließt in die Weiterentwicklung ein" was rejected: it is the
 * standard non-answer an office gives to a Stellungnahme, nobody can check
 * it, and it would stand over concerns that later end up under „Derzeit
 * nicht geplant". „Vorgemerkt" is true by construction: the concern is on
 * the list and stays there until it has another answer. „Derzeit nicht
 * geplant", where „Nicht geplant" stood: a decision can change, and the
 * bare form takes the tone of a verdict on the reader who asked. „Geplant"
 * went as a status altogether: it was a promise without proof.
 *
 * WHY „UMGESETZT AUF DER SEITE …" (01.12.2026). An `umgesetzt` answer is
 * a record written once, so it says in the past what was done and where,
 * not a present-tense „Zu sehen auf …" that nothing re-checks.
 *
 * WHY MONTHS AND NO DAYS (01.12.2026, the maintainer). The rounds are
 * monthly, and the month is all a reader needs: a card names the month its
 * answer was given in, the state line the month a round is for. A changed
 * answer replaces the old one and the page shows only the current one; the
 * repository's history keeps what stood. Nor does the page say that a round
 * is owed: the month of the last one shows how current the list is, without a
 * promise.
 */
import { SITE_FEEDBACK_KEEP_DAYS } from '#shared/utils/siteFeedback'
import type { SiteFeedbackMonthId, SiteFeedbackStatus } from '#shared/utils/siteFeedbackData'
import type { SiteFeedbackRoundFigures, SiteFeedbackState } from '#shared/utils/siteFeedbackRounds'
import { monthOfDay } from '#shared/utils/siteFeedbackRounds'
import { formatNumberDe } from '#shared/utils/format'
import { LAND_CODES } from '#shared/utils/laender'
import { landListNameDe, landListPath } from '#shared/utils/levelPaths'
import { PAGE_NAME_DE } from '#shared/utils/pageNames'

/** The tabs, in the order the page shows the statuses. */
export const SITE_FEEDBACK_STATUS_DE: Readonly<Record<SiteFeedbackStatus, string>> = {
  umgesetzt: 'Umgesetzt',
  offen: 'Vorgemerkt',
  'nicht-geplant': 'Derzeit nicht geplant',
}

/**
 * Under the sentence of an `umgesetzt` answer, on a line of its own
 * (26.12.2026, as at a change; until then in the same paragraph), before
 * the page's name, which is the link (01.12.2026).
 */
export const SITE_FEEDBACK_DONE_ON_DE = 'Umgesetzt auf der Seite'

/**
 * „Was sich geändert hat" (22.12.2026, the maintainer): the changes to the
 * monitor, newest first, above the concerns. „Änderung", never
 * „Verbesserung": something removed is a change too, and the better word
 * would be the monitor praising itself. „Geändert auf der Seite …" says in
 * the past where, as „Umgesetzt auf der Seite …" does at a concern: a
 * record, never re-checked. Two tabs, „Alle" and „Aus dem Feedback": both
 * hold changes, and a row says itself where it came from, so unlike the
 * concerns' tabs an „Alle" mixes nothing.
 */
export const SITE_CHANGES_DE = {
  heading: 'Was sich geändert hat',
  doneOn: 'Geändert auf der Seite',
  fromFeedback: 'Aus dem Feedback',
  tabs: 'Welche Änderungen',
  all: 'Alle',
  none: 'Noch ist keine Änderung eingetragen.',
  emptyFromFeedback: 'Noch keine Änderung aus dem Feedback',
  shown: (n: number) => `${formatNumberDe(n)} ${n === 1 ? 'Änderung' : 'Änderungen'}`,
} as const

/**
 * The list's controls (01.12.2026): the tabs' axis, the month select and
 * the notice of a tab with nothing to show. The month is the card's, the
 * one its answer was given in.
 */
export const SITE_FEEDBACK_LIST_DE = {
  tabs: 'Was daraus wurde',
  month: 'Monat',
  allMonths: 'Alle Monate',
  shown: (n: number) => `${formatNumberDe(n)} Anliegen`,
  empty: (status: SiteFeedbackStatus, month: SiteFeedbackMonthId | '') =>
    `Kein Anliegen unter „${SITE_FEEDBACK_STATUS_DE[status]}“${month ? ` im ${monthLabelDe(month)}` : ''}`,
} as const

/**
 * The small headline over a concern's `reason`, per answer (01.12.2026: a
 * headline of its own, so no colon). Since 02.12.2026 (the maintainer) it
 * differs by status. „Warum nicht" over „Derzeit nicht geplant": a refusal
 * has nothing to report under „Was daraus wurde", and the page promises to
 * say why. None over „Vorgemerkt": nothing has become of the concern yet,
 * so the headline would have nothing true to say; an optional sentence
 * there stands plain under the description.
 */
export const SITE_FEEDBACK_ANSWER_HEADING_DE: Readonly<Record<SiteFeedbackStatus, string | null>> = {
  umgesetzt: 'Was daraus wurde',
  offen: null,
  'nicht-geplant': 'Warum nicht',
}

/** Austrian German, as the site writes it: „Jänner". */
const MONTH_NAMES_DE = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']

/** `2026-01` → „Jänner 2026". */
export function monthLabelDe(month: SiteFeedbackMonthId): string {
  return `${MONTH_NAMES_DE[Number(month.slice(5, 7)) - 1] ?? month} ${month.slice(0, 4)}`
}

/** `2026-10-31` → „Oktober 2026": a day shown by its month only, as a card's answer is. */
export function dayMonthLabelDe(day: string): string {
  return monthLabelDe(monthOfDay(day))
}

/**
 * The section's first line. With a round it is a label and a month, no
 * sentence (01.12.2026, the maintainer): until then it also named each
 * month whose round was owed and announced the next one.
 */
export function siteFeedbackStateDe(state: SiteFeedbackState): string {
  switch (state.kind) {
    case 'current':
      return `Letzte Auswertung: ${monthLabelDe(state.lastRound.month)}`
    case 'first-pending':
      return `Noch ist keine Auswertung erschienen. Die erste erscheint Ende ${monthLabelDe(state.firstMonth)}.`
    case 'none':
      return 'Noch ist keine Auswertung erschienen. Sie erscheint einmal im Monat.'
  }
}

/**
 * The table of the rounds: what each read (01.12.2026; until then a sentence
 * per round). Short heads, explained under the table, so it fits 320 px.
 * „Nicht übernommen", where „Ohne Anliegen" stood until 01.12.2026: on this
 * page an „Anliegen" is a card of the lists above, so the old head read as
 * „not yet ordered into one". The longer word carries a soft hyphen
 * (U+00AD), as the station names in the table on `/wege` do, so the head
 * may break at „über-" and four columns still fit 320 px.
 */
export const SITE_FEEDBACK_FIGURES_DE = {
  heading: 'Gelesen je Monat',
  caption: 'Gelesene Einträge je Monat, neuester Monat zuerst',
  month: 'Monat',
  read: 'Gelesen',
  dropped: 'Nicht über\u00ADnommen',
  expired: 'Ungelesen',
  droppedNote: 'Nicht übernommen: gelesen, aber Spam oder kein Anliegen an den Monitor.',
  expiredNote: `Ungelesen: nach ${SITE_FEEDBACK_KEEP_DAYS} Tagen gelöscht, ohne gelesen worden zu sein.`,
} as const

/**
 * Whether the table carries the column of entries deleted unread: only once
 * a month had any, and then for every month. A column of zeros would read
 * as a boast, a number above zero is never left out.
 */
export function siteFeedbackShowsExpired(rounds: readonly SiteFeedbackRoundFigures[]): boolean {
  return rounds.some((r) => r.expired > 0)
}

/**
 * „Begutachtung im Bund in Zahlen" for `/zahlen`, for „Umgesetzt auf der Seite …"
 * at a concern; the address itself where the page has no name
 * (`PAGE_NAME_DE` and, since 26.12.2026, the Länder's own lists,
 * `landListNameDe`: a page of one draft, law or Anliegen has none). The data
 * holds present addresses only (`tests/formerPaths.test.ts`).
 */
export function pageNameDe(path: string): string {
  const bare = path.split(/[?#]/)[0]!.replace(/(.)\/$/, '$1')
  const name = Object.hasOwn(PAGE_NAME_DE, bare) ? PAGE_NAME_DE[bare as keyof typeof PAGE_NAME_DE] : undefined
  const land = LAND_CODES.find((code) => landListPath(code) === bare)
  const label = name ?? (land && landListNameDe(land))
  return label ? `„${label}“` : path
}

/**
 * „3 Mal eingegangen", „1 Mal eingegangen" (02.12.2026, the maintainer):
 * the word of the list's heading, „Was eingegangen ist und was daraus
 * wurde", so a reader meets one word for one thing. Until then „genannt",
 * which read as a passing mention. Not „eingebracht": on this site that is
 * the formal step in Parliament (a Regierungsvorlage, an Antrag, a
 * petition's first station), and an entry in the form is none.
 */
export function receivedTimesDe(n: number): string {
  return `${formatNumberDe(n)} Mal eingegangen`
}
