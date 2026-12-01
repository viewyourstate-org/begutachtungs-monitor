/**
 * The words `/feedback` chooses between (30.11.2026): the headings of the
 * four statuses, the state line, the table of figures and the pages' names. The logic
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
import { ANLIEGEN_SECTION_DE } from '#shared/utils/anliegen'
import { DATEN_TITLE_DE } from '#shared/utils/daten'
import { EU_PAGE_TITLE_DE, euWegePath } from '#shared/utils/eu'
import { SITE_FEEDBACK_KEEP_DAYS } from '#shared/utils/siteFeedback'
import type { SiteFeedbackMonthId, SiteFeedbackStatus } from '#shared/utils/siteFeedbackData'
import type { SiteFeedbackRoundFigures, SiteFeedbackState } from '#shared/utils/siteFeedbackRounds'
import { lastDayOfMonth } from '#shared/utils/siteFeedbackRounds'
import { formatDateDe, formatNumberDe } from '#shared/utils/format'
import { WEGE_COPY } from './wege'

/** The headings, in the order the page shows the statuses. */
export const SITE_FEEDBACK_STATUS_DE: Readonly<Record<SiteFeedbackStatus, string>> = {
  umgesetzt: 'Umgesetzt',
  geplant: 'Geplant',
  offen: 'Noch nicht entschieden',
  'nicht-geplant': 'Nicht geplant',
}

/**
 * The heading over rewrites no concern gathers yet. „Neu eingegangen", not
 * „seit der letzten Auswertung": before the first round there is none.
 */
export const SITE_FEEDBACK_UNGROUPED_DE = 'Neu eingegangen'

/** Before a concern's `reason`, the answer the reader came for. */
export const SITE_FEEDBACK_OUTCOME_DE = 'Was daraus wurde:'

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

/**
 * The table of the rounds: what each read (01.12.2026; until then a sentence
 * per round). Short heads, explained under the table, so it fits 320 px.
 */
export const SITE_FEEDBACK_FIGURES_DE = {
  heading: 'Gelesen je Monat',
  caption: 'Gelesene Einträge je Monat, neuester Monat zuerst',
  month: 'Monat',
  read: 'Gelesen',
  dropped: 'Ohne Anliegen',
  expired: 'Ungelesen',
  published: (day: string) => `ausgewertet am ${formatDateDe(day)}`,
  droppedNote: 'Ohne Anliegen: gelesen, aber Spam oder kein Anliegen an den Monitor, deshalb nicht übernommen.',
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
 * The site's pages by the name they carry (01.12.2026), for „auf der Seite
 * …" at a rewrite and „Zu sehen auf …" at a concern. A page of one draft,
 * law or Anliegen has no name of its own here and keeps its address.
 */
const PAGE_NAME_DE: Readonly<Record<string, string>> = {
  '/': 'Startseite',
  '/entwuerfe': 'Entwürfe',
  '/anliegen': ANLIEGEN_SECTION_DE,
  '/eu-recht': EU_PAGE_TITLE_DE,
  '/wege': WEGE_COPY.title,
  [euWegePath()]: `${WEGE_COPY.title} in der EU`,
  '/daten': 'Daten',
  '/zahlen': DATEN_TITLE_DE.zahlen,
  '/quellen': DATEN_TITLE_DE.quellen,
  '/datenlage': DATEN_TITLE_DE.datenlage,
  '/genauigkeit': DATEN_TITLE_DE.genauigkeit,
  '/rechtslage': DATEN_TITLE_DE.rechtslage,
  '/zugriffe': DATEN_TITLE_DE.zugriffe,
  '/suche': 'Suche',
  '/ueber': 'Über das Projekt',
  '/impressum': 'Impressum',
  '/datenschutz': 'Datenschutz',
  '/feedback': 'Feedback zum Monitor',
}

/** „Begutachtung in Zahlen" for `/zahlen`; the address itself where the page has no name. */
export function pageNameDe(path: string): string {
  const bare = path.split(/[?#]/)[0]!.replace(/(.)\/$/, '$1')
  const name = Object.hasOwn(PAGE_NAME_DE, bare) ? PAGE_NAME_DE[bare] : undefined
  return name ? `„${name}“` : path
}

/** „3 Mal genannt", „1 Mal genannt". */
export function namedTimesDe(n: number): string {
  return `${formatNumberDe(n)} Mal genannt`
}
