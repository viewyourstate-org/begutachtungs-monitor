/**
 * The words `/feedback` chooses between (30.11.2026): the headings of the
 * four statuses, the state line and a round's line of figures. The logic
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
 * WHY THE STATUS STANDS AS A HEADING IN WORDS. No colour, no icon, no
 * badge: a green „Umgesetzt" would read as praise and a grey „Nicht
 * geplant" as a verdict on the reader who asked. The heading states the
 * fact and the concern's `reason` says why.
 */
import { SITE_FEEDBACK_KEEP_DAYS } from '#shared/utils/siteFeedback'
import type { SiteFeedbackMonthId, SiteFeedbackStatus } from '#shared/utils/siteFeedbackData'
import type { SiteFeedbackRoundFigures, SiteFeedbackState } from '#shared/utils/siteFeedbackRounds'
import { lastDayOfMonth } from '#shared/utils/siteFeedbackRounds'
import { formatDateDe, formatNumberDe } from '#shared/utils/format'

/** The headings, in the order the page shows the statuses. */
export const SITE_FEEDBACK_STATUS_DE: Readonly<Record<SiteFeedbackStatus, string>> = {
  umgesetzt: 'Umgesetzt',
  geplant: 'Geplant',
  offen: 'Gelesen, noch offen',
  'nicht-geplant': 'Nicht geplant',
}

/** The heading over rewrites no concern gathers yet. */
export const SITE_FEEDBACK_UNGROUPED_DE = 'Gelesen, noch nicht eingeordnet'

/** Austrian German, as the site writes it: „Jänner". */
const MONTH_NAMES_DE = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']

/** `2026-01` → „Jänner 2026". */
export function monthLabelDe(month: SiteFeedbackMonthId): string {
  return `${MONTH_NAMES_DE[Number(month.slice(5, 7)) - 1] ?? month} ${month.slice(0, 4)}`
}

/** „Oktober 2026", „September 2026 und Oktober 2026", „A, B und C". */
function monthListDe(months: SiteFeedbackMonthId[]): string {
  const labels = months.map(monthLabelDe)
  return labels.length > 1 ? `${labels.slice(0, -1).join(', ')} und ${labels.at(-1)}` : (labels[0] ?? '')
}

/** The section's first line, one or two sentences. */
export function siteFeedbackStateDe(state: SiteFeedbackState): string {
  switch (state.kind) {
    case 'owed': {
      const owed = state.months.length > 1
        ? `Die Auswertungen für ${monthListDe(state.months)} stehen noch aus.`
        : `Die Auswertung für ${monthListDe(state.months)} steht noch aus.`
      return state.lastRound
        ? `${owed} Die letzte erschien am ${formatDateDe(state.lastRound.published)} und gilt für ${monthLabelDe(state.lastRound.month)}.`
        : owed
    }
    case 'not-started':
      return 'Noch ist keine Auswertung erschienen. Sie erscheinen jeweils am Ende eines Monats.'
    case 'first-pending':
      return `Noch ist keine Auswertung erschienen. Die erste erscheint am Ende des Monats, am ${formatDateDe(lastDayOfMonth(state.firstMonth))}.`
    case 'current':
      return `Die letzte Auswertung erschien am ${formatDateDe(state.lastRound.published)} und gilt für ${monthLabelDe(state.lastRound.month)}. Die nächste erscheint Ende ${monthLabelDe(state.nextMonth)}.`
  }
}

const entriesDe = (n: number) => (n === 1 ? '1 Eintrag' : `${formatNumberDe(n)} Einträge`)

/**
 * What a round read, after its month's name: „12 Einträge gelesen, 3 davon
 * nicht übernommen (…)". The unread ones only when there were any, and then
 * always: a zero there would read as a boast, a number above zero is never
 * left out.
 */
export function siteFeedbackFiguresDe(f: SiteFeedbackRoundFigures): string {
  const dropped = '(Spam oder kein Anliegen an den Monitor)'
  let read: string
  if (f.read === 0) read = 'kein Eintrag gelesen.'
  else if (f.dropped === 0) read = f.read === 1 ? '1 Eintrag gelesen und übernommen.' : `${entriesDe(f.read)} gelesen und alle übernommen.`
  else if (f.dropped === f.read) read = f.read === 1 ? `1 Eintrag gelesen, nicht übernommen ${dropped}.` : `${entriesDe(f.read)} gelesen, keiner davon übernommen ${dropped}.`
  else read = `${entriesDe(f.read)} gelesen, ${formatNumberDe(f.dropped)} davon nicht übernommen ${dropped}.`
  if (f.expired === 0) return read
  const expired = f.expired === 1
    ? `1 Eintrag wurde ungelesen nach ${SITE_FEEDBACK_KEEP_DAYS} Tagen gelöscht.`
    : `${formatNumberDe(f.expired)} Einträge wurden ungelesen nach ${SITE_FEEDBACK_KEEP_DAYS} Tagen gelöscht.`
  return `${read} ${expired}`
}

/** „3 Mal genannt", „1 Mal genannt". */
export function namedTimesDe(n: number): string {
  return `${formatNumberDe(n)} Mal genannt`
}
