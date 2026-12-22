/**
 * „Feedback zum Monitor", the reader's side (30.11.2026): every German word
 * of the button, the dialog and the form, and the pure helpers they share.
 * One place per language, as `contact.ts` is for the mail links; the
 * contract with the endpoint is `shared/utils/siteFeedback.ts`.
 *
 * THE QUESTION FIRST, WHAT SENDING DOES UNDER „SENDEN" (01.12.2026). The
 * form opens with its question; the hint on what to type stands at the
 * field. What happens to the text and that nobody answers stands under the
 * form (`SiteFeedbackNote`), by the site's rule that what a control changes
 * sits at it or below it, never above. Until then a notice stood above the
 * field, and the maintainer asked for this order. Where what becomes of an
 * entry is shown stands in the thanks after a send; what is transmitted
 * stands on `/datenschutz`, which the note links.
 *
 * Pure module: no Nuxt auto-imports, so vitest reads it as it is.
 */
import {
  SITE_FEEDBACK_MAX_CHARS,
  SITE_FEEDBACK_MAX_CLAIM_CHARS,
  SITE_FEEDBACK_MAX_PAGE_CHARS,
  SITE_FEEDBACK_MIN_ELAPSED_MS,
  SITE_FEEDBACK_REFUSALS,
  type SiteFeedbackRefusal,
  type SiteFeedbackRequest,
} from '#shared/utils/siteFeedback'
import { formatNumberDe } from '#shared/utils/format'

/** The page the button leads to without JavaScript, and that lists what came in. */
export const SITE_FEEDBACK_PATH = '/feedback'

/**
 * The words. A sentence that carries a link is split around it: `…Before`,
 * the link's words, `…After`; the address is configuration (`useContact`).
 */
export const SITE_FEEDBACK_DE = {
  /**
   * The button's name, and the dialog's heading: the form's name, which
   * the page carried too until it began to list the changes (22.12.2026).
   */
  name: 'Feedback zum Monitor',
  /** What the button shows below `sm`; contained in its name (WCAG 2.5.3). */
  short: 'Feedback',
  close: 'Schließen',

  /**
   * Under the form, all a reader needs before sending (01.12.2026,
   * maintainer: only what is necessary). First that no answer comes, in
   * words and set off, then the address and a full stop. „Antworten gibt es
   * nur per E-Mail:" stood here for an hour and could be read as the promise
   * of one.
   */
  noAnswer: 'Sie bekommen hier keine Antwort.',
  answerLead: 'Wenn Sie eine möchten, schreiben Sie an',

  /**
   * „Was Sie hier senden" and „davon": it follows the mail address, and
   * „Ihren Text" could be read as the mail, for which it is not true
   * (maintainer, 01.12.2026). „nur": an entry the reading drops is not
   * published at all.
   */
  handling: 'Was Sie hier senden, lesen wir und löschen es danach. Öffentlich wird davon nur eine Neufassung ohne Namen.',
  privacy: 'Datenschutz',

  /** „schlecht benannt" stood here until 01.12.2026: what is badly named is unclear. */
  label: 'Was ist unklar, falsch oder fehlt?',

  /**
   * „Betrifft: {claim} auf dieser Seite.", above the label and only from
   * „Fehler melden": it shows the reader that the section goes along, which
   * `/ueber` says. `/feedback` does not print it (01.12.2026).
   */
  claimLead: 'Betrifft:',
  claimAfter: 'auf dieser Seite.',

  /**
   * The hint at the field: what helps, then what not to type. What helps
   * came on 01.12.2026 (maintainer), here and not as a placeholder, which
   * goes at the first key: an entry carries the page's path only, so
   * without the place a note on a long comparison cannot be acted on.
   * Another hint stood under it until 01.12.2026, „Was Sie hier schreiben,
   * erreicht nur den Monitor. Eine Stellungnahme zu einem Entwurf ist es
   * nicht." It went on the
   * maintainer's decision: the form now says under „Senden" what
   * becomes of the text, a short hint is read, and every entry is read by a person, so a
   * Stellungnahme filed here by mistake would be seen. It comes back, in
   * that wording, the first time one is (the monthly round asks:
   * `.claude/skills/feedback-round`). As plain text then, without a link: a
   * link to where a draft's Stellungnahme is filed would have to know
   * whether that draft's door is open.
   */
  hint: 'Am besten mit der Stelle, um die es geht. Bitte keine Namen und keine persönlichen Angaben.',

  send: 'Senden',
  sending: 'Wird gesendet …',

  /**
   * After a send (01.12.2026, maintainer): that it arrived, as a heading;
   * when its outcome shows, and once more that no answer comes, because the
   * note under the form goes with the form; then the way to the outcomes.
   * „das Feedback", not „Ihr": an entry the reading drops is not published.
   * „einmal im Monat" and no day: `/feedback` says when a round is late.
   */
  thanks: 'Danke, Ihr Feedback ist angekommen.',
  thanksNext: 'Einmal im Monat werten wir das Feedback aus und veröffentlichen, was daraus wird. Eine persönliche Antwort bekommen Sie nicht.',
  thanksLink: 'Bisheriges Feedback',
  another: 'Noch etwas schreiben',

  /** Opens every failure message, so the state is said in words, not by a colour. */
  failedLead: 'Nicht gesendet:',
} as const

/** The characters-left line shows from this many characters before the limit. */
export const CHARS_LEFT_FROM = 500

/** Characters still free in the field; never below 0. */
export function charsLeftOf(text: string): number {
  return Math.max(0, SITE_FEEDBACK_MAX_CHARS - text.length)
}

/** The line under the field, or `null` while the limit is far away. */
export function charsLeftDe(text: string): string | null {
  const left = charsLeftOf(text)
  if (left > CHARS_LEFT_FROM) return null
  if (left === 0) return 'Kein Zeichen mehr frei.'
  // „Zeichen" is singular and plural alike.
  return `Noch ${formatNumberDe(left)} Zeichen frei.`
}

/**
 * Whether the text is longer than the endpoint takes, counted as the
 * endpoint counts it: after NFC and trimming (01.12.2026). The field's
 * `maxlength` counts the text as typed, and a few characters grow under
 * NFC (U+FB2C becomes three, U+0958 two), so 4,000 typed could be refused
 * on the server, and sending again would never help.
 */
export function isSiteFeedbackTooLong(text: string): boolean {
  return text.normalize('NFC').trim().length > SITE_FEEDBACK_MAX_CHARS
}

/**
 * The form never sends sooner than this after it was shown (01.12.2026):
 * the endpoint's minimum and a margin for the clocks of two processes. A
 * reader who presses „Senden" sooner waits out the rest under „Wird
 * gesendet …", so an honest reader never meets the refusal `too-fast`.
 */
export const SITE_FEEDBACK_SEND_AFTER_MS = SITE_FEEDBACK_MIN_ELAPSED_MS + 300

/** How long the form still waits before it sends, `elapsedMs` after it was shown. */
export function siteFeedbackWaitMs(elapsedMs: number): number {
  return Math.max(0, SITE_FEEDBACK_SEND_AFTER_MS - elapsedMs)
}

/**
 * How long the form waits for an answer (01.12.2026). Without a limit a
 * request that never returns left „Wird gesendet …" up for good; after it
 * the form says it failed and the text stays in the field.
 */
export const SITE_FEEDBACK_TIMEOUT_MS = 15_000

/**
 * Why a send failed, in the reader's terms. Only these things differ for
 * the reader: the day is full (try tomorrow), the site's rate limit
 * answered (wait a minute), the text is too long (shorten it), or anything
 * else (try again). `empty` and `too-long` are also the form's own checks
 * before it sends: whitespace passes `required`, and NFC passes `maxlength`.
 */
export type SiteFeedbackFailure = 'empty' | 'too-long' | 'day-full' | 'rate' | 'other'

/** What a failure says: a sentence, and optionally a lead to the address and the address. */
export interface SiteFeedbackFailureCopy {
  text: string
  /** Followed by the address as a link and a full stop. */
  mailLead?: string
}

export const SITE_FEEDBACK_FAILURES_DE: Record<SiteFeedbackFailure, SiteFeedbackFailureCopy> = {
  empty: {
    text: 'Das Feld ist noch leer.',
  },
  'too-long': {
    text: `Der Text ist zu lang. Möglich sind höchstens ${formatNumberDe(SITE_FEEDBACK_MAX_CHARS)} Zeichen. Ihr Text steht noch im Feld.`,
  },
  'day-full': {
    text: 'Für heute nimmt der Monitor kein Feedback mehr an. Ihr Text steht noch im Feld.',
    mailLead: 'Bitte versuchen Sie es morgen wieder oder schreiben Sie an',
  },
  rate: {
    text: 'Gerade kamen zu viele Anfragen. Bitte warten Sie eine Minute und senden Sie dann noch einmal. Ihr Text steht noch im Feld.',
  },
  other: {
    text: 'Das hat nicht geklappt. Ihr Text steht noch im Feld.',
    mailLead: 'Bitte versuchen Sie es noch einmal oder schreiben Sie an',
  },
}

function isRefusal(value: unknown): value is SiteFeedbackRefusal {
  return typeof value === 'string' && (SITE_FEEDBACK_REFUSALS as readonly string[]).includes(value)
}

/**
 * The failure a response stands for. `status` is the HTTP status (absent
 * when no answer came at all), `data` the error body. A refusal names its
 * reason; the site's own rate limit answers 429 without one.
 */
export function failureOf(status: number | undefined, data: unknown): SiteFeedbackFailure {
  const reason = data && typeof data === 'object' ? (data as { reason?: unknown }).reason : undefined
  if (isRefusal(reason)) {
    if (reason === 'day-full') return 'day-full'
    if (reason === 'empty') return 'empty'
    if (reason === 'too-long') return 'too-long'
    return 'other'
  }
  if (status === 429) return 'rate'
  return 'other'
}

/**
 * The request body. The page is the path alone, never the query or the
 * fragment (the contract keeps no query string), and both it and the claim
 * are cut to what the endpoint takes, so a long path cannot refuse an
 * entry. The text goes in NFC, the form the endpoint keeps and counts
 * (01.12.2026); the endpoint trims it. The hidden field is sent only when
 * something filled it.
 */
export function siteFeedbackRequestOf(input: {
  text: string
  path: string
  claim?: string
  elapsedMs: number
  website?: string
}): SiteFeedbackRequest {
  const page = (input.path.split(/[?#]/)[0] || '/').slice(0, SITE_FEEDBACK_MAX_PAGE_CHARS)
  const request: SiteFeedbackRequest = {
    text: input.text.normalize('NFC'),
    page,
    elapsedMs: Math.max(0, Math.round(input.elapsedMs)),
  }
  const claim = input.claim?.trim()
  if (claim) request.claim = claim.slice(0, SITE_FEEDBACK_MAX_CLAIM_CHARS)
  if (input.website) request.website = input.website
  return request
}
