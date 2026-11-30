/**
 * „Feedback zum Monitor" (30.11.2026): what the form sends, what the server
 * answers, and what lies on the server until someone has read it. One
 * module for the three parties that must agree: the form (`app/`), the
 * endpoint (`server/`) and the reading tool (`scripts/feedback/`).
 *
 * WHY THE WORD. On this site „Rückmeldung" is what a reader gives the
 * European Commission („Jetzt offen: Rückmeldung an die Kommission"). A
 * button with that word beside that list would read as a door into
 * lawmaking. „Feedback zum Monitor" names the addressee and cannot be
 * mistaken for it. In code the word is `siteFeedback`, as `siteSearch` is
 * the site's own search: `feedback` alone already means the Commission's
 * list (`euFeedback.ts`).
 *
 * WHAT IS KEPT, AND WHAT IS NOT. An entry is the text, the path of the page
 * it was written on, what the section called ours („Markierung", only when
 * the form was opened from „Fehler melden") and the minute it arrived.
 * Never an address of the device, a browser name, a query string or a
 * sender: the form has no field for one, and whoever wants an answer writes
 * a mail. The minute, not the second: nothing needs more.
 *
 * WHERE IT GOES. An entry lies in the inbox until someone from the Verein
 * has read it, at most `SITE_FEEDBACK_KEEP_DAYS`. The reading tool shows it
 * once, keeps a rewrite in the reader's own words in
 * `shared/data/site-feedback-entries.json` and deletes the original
 * (`siteFeedbackData.ts`). The original is never written anywhere else.
 */

/** The endpoint the form posts to. */
export const SITE_FEEDBACK_API = '/api/site-feedback'

/**
 * Whether a copy has switched the feature on: `runtimeConfig.public.siteFeedback`
 * as every part reads it. One reading for all of them (30.11.2026): the
 * button, the page, the endpoint, the sitemap and the sentences on
 * `/datenschutz` and `/ueber` each read the value their own way at first,
 * so `NUXT_PUBLIC_SITE_FEEDBACK=1` showed the page and the legal sentences
 * while the button stayed away and the endpoint answered 404. `true` is
 * what Nuxt makes of the environment's `true`; the string is accepted for
 * a value that reached the config unparsed. Anything else is off.
 */
export function isSiteFeedbackOn(value: unknown): boolean {
  return value === true || value === 'true'
}

/** Longest text an entry may carry, in characters, after trimming. */
export const SITE_FEEDBACK_MAX_CHARS = 4000

/** Longest „Betrifft" an entry may carry. */
export const SITE_FEEDBACK_MAX_CLAIM_CHARS = 120

/** Longest page path an entry may carry. */
export const SITE_FEEDBACK_MAX_PAGE_CHARS = 300

/**
 * A form sent sooner than this after it was shown was not filled in by a
 * person. The form reports the time itself, so this stops only a program
 * that does not try; the other caps do not depend on it.
 */
export const SITE_FEEDBACK_MIN_ELAPSED_MS = 2000

/**
 * Entries the whole site takes per UTC day. It bounds the disk, not a
 * sender: 200 entries of 4,000 characters over `SITE_FEEDBACK_KEEP_DAYS`
 * stay under 150 MB in the worst case, and a real day is far below it.
 */
export const SITE_FEEDBACK_DAILY_CAP = 200

/**
 * Days an unread entry lies on the server before the app deletes it; the
 * figure `/datenschutz#feedback` states. Longer than a month on purpose:
 * the round is at the end of each month, and an entry of the 1st must not
 * expire before the round of the 31st.
 */
export const SITE_FEEDBACK_KEEP_DAYS = 45

/** What the form posts, as JSON. */
export interface SiteFeedbackRequest {
  text: string
  /** The path of the page the reader is on, without query and fragment. */
  page: string
  /** What the section's credit line calls ours; only from „Fehler melden". */
  claim?: string
  /** Milliseconds since the form was shown. */
  elapsedMs: number
  /** The field no person sees; anything in it refuses the entry. */
  website?: string
}

/**
 * Why the endpoint refused an entry. It answers 204 when it stored one, and
 * otherwise an error whose `data.reason` is one of these. The door's own
 * 429 (`server/middleware/guard.ts`) carries none: the form reads the
 * status.
 */
export const SITE_FEEDBACK_REFUSALS = [
  /** Not configured on this copy (404). */
  'off',
  /** Not JSON, or not this shape (400). */
  'bad-request',
  /** No text after trimming (422). */
  'empty',
  /** Text, claim or page longer than allowed (413). */
  'too-long',
  /** The hidden field was filled (422). */
  'bot',
  /** Sent sooner than `SITE_FEEDBACK_MIN_ELAPSED_MS` (422). */
  'too-fast',
  /** Posted from another site (403). */
  'cross-site',
  /** The day's cap is reached (503). */
  'day-full',
  /** The write failed (500). */
  'store-failed',
] as const

export type SiteFeedbackRefusal = typeof SITE_FEEDBACK_REFUSALS[number]

/** One entry as it lies in the inbox: one JSON file each. */
export interface StoredSiteFeedback {
  v: 1
  /** UTC, to the minute: `2026-12-01T08:15Z`. */
  at: string
  page: string
  claim?: string
  text: string
}

/** Below the state directory (`server/utils/cache/stateDir.ts`). */
export const SITE_FEEDBACK_DIR = 'site-feedback'

/** The unread entries, below `SITE_FEEDBACK_DIR`. */
export const SITE_FEEDBACK_INBOX = 'inbox'

/**
 * `{ "count": n }`, below `SITE_FEEDBACK_DIR`: how many entries the app
 * deleted unread since the reading tool last asked. The next round states
 * the number, so „every entry is read" is never claimed where it was not.
 */
export const SITE_FEEDBACK_EXPIRED_FILE = 'expired.json'

/**
 * An inbox file's name: the minute it arrived (UTC) and twelve random hex
 * digits, `20261201T0815Z-3fa9c07b12de.json`. The reading tool builds
 * remote commands from names, so it takes none that does not match.
 */
export const SITE_FEEDBACK_FILE_RE = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})Z-[0-9a-f]{12}\.json$/
