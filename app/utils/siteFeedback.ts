/**
 * „Feedback zum Monitor", the reader's side (30.11.2026): every German word
 * of the button, the dialog and the form, and the pure helpers they share.
 * One place per language, as `contact.ts` is for the mail links; the
 * contract with the endpoint is `shared/utils/siteFeedback.ts`.
 *
 * WHY THE NOTICE COMES FIRST. A form with a text field reads as a contact
 * form, and a reader who expects an answer would wait for one that never
 * comes. So the form says before the field that nobody answers, where the
 * entries are shown, and where to write for an answer.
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
  /** The button's name, and the dialog's heading. */
  name: 'Feedback zum Monitor',
  /** What the button shows below `sm`; contained in its name (WCAG 2.5.3). */
  short: 'Feedback',
  close: 'Schließen',

  noticeBefore: 'Das ist kein Kontaktformular: Niemand antwortet Ihnen darauf. Wir lesen jedes Feedback, sammeln es und zeigen auf der Seite „',
  /** The page's name, the link to it. */
  pageName: 'Feedback zum Monitor',
  noticeAfter: '“, was eingegangen ist und was daraus wird, in eigenen Worten neu gefasst und ohne Namen.',

  /** Then the address, then a full stop. */
  answerLead: 'Sie möchten eine Antwort? Schreiben Sie an',

  label: 'Was ist unklar, falsch, schlecht benannt oder fehlt?',

  /**
   * What is sent along. Two wordings, because „nur die Adresse" is untrue
   * when the form was opened from „Fehler melden": then what the section's
   * credit line called ours („Markierung") goes along too, and the
   * sentence names both. Order: `sentBefore`, the path, `sentAfter`; or
   * `sentBeforeWithClaim`, the path, `sentClaimLead`, the claim,
   * `sentAfter`.
   */
  sentBefore: 'Mitgeschickt wird nur die Adresse dieser Seite:',
  sentBeforeWithClaim: 'Mitgeschickt werden nur die Adresse dieser Seite,',
  sentClaimLead: ', und worauf sich Ihr Hinweis bezieht:',
  sentAfter: '. Kein Name, keine E-Mail-Adresse. Bitte schreiben Sie nichts hinein, woran man Sie erkennt.',

  notAStatement: 'Das ist auch keine Stellungnahme zu einem Entwurf.',

  send: 'Senden',
  sending: 'Wird gesendet …',

  thanksBefore: 'Angekommen, danke. Was aus dem Feedback wird, steht auf der Seite „',
  thanksAfter: '“.',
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
