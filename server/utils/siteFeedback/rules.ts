/**
 * „Feedback zum Monitor" (30.11.2026): what decides whether an entry is
 * taken, and what of it is kept. Pure, no I/O: the endpoint
 * (`server/api/site-feedback.post.ts`) reads the request and the disk, and
 * hands what it read to these two functions.
 *
 * WHY THE TEXT IS CLEANED. Someone from the Verein reads an entry once, in
 * the reading app's window (`scripts/feedback/`; in a terminal until
 * 03.12.2026), and a local model writes the rewrite that is published. A
 * terminal obeyed what a text carries: an escape sequence could move the
 * cursor, rewrite earlier lines or retitle the window. On any screen a
 * bidi override can make the reader see a different text than the one
 * stored. A model reads what a person cannot see: Unicode's tag characters
 * spell out an instruction that renders as nothing. So what goes is chosen
 * by Unicode category, not by a list of known tricks (`STRIP_RE`): every
 * control, format, private-use and unassigned character, and the few
 * letters and marks that render as nothing. Kept: the line break (a reader
 * writes paragraphs), the tab as a space, and the two joiners. What remains
 * is what a person can see on the screen.
 *
 * WHAT IS NOT KEPT. The page is cut at the first `?` or `#`: a query can
 * carry a search term the reader typed on `/suche`, and the contract keeps
 * the path only (`shared/utils/siteFeedback.ts`).
 */
import {
  SITE_FEEDBACK_MAX_CHARS,
  SITE_FEEDBACK_MAX_CLAIM_CHARS,
  SITE_FEEDBACK_MAX_PAGE_CHARS,
  SITE_FEEDBACK_MIN_ELAPSED_MS,
  type SiteFeedbackRefusal,
  type StoredSiteFeedback,
} from '../../../shared/utils/siteFeedback'

export type SiteFeedbackCheck =
  | { ok: true; entry: StoredSiteFeedback }
  | { ok: false; reason: SiteFeedbackRefusal }

/**
 * What goes from a text (01.12.2026: by category, after a list of
 * hand-picked code points let the soft hyphen, the tag characters and a
 * dozen more through):
 *
 * - every control (`Cc`): C0, DEL and C1, the escape sequences' material;
 * - every format character (`Cf`): the bidi embeddings, overrides, isolates
 *   and marks (the trick behind „Trojan Source"), the zero-width space, the
 *   word joiner, the BOM, the soft hyphen, the invisible operators
 *   (U+2061–2064), the deprecated shaping controls (U+206A–206F), the
 *   interlinear annotation marks (U+FFF9–FFFB) and the tag characters
 *   (U+E0001, U+E0020–E007F), which a terminal shows as nothing and a
 *   language model reads as ASCII: the known way to hide an instruction;
 * - every private-use and unassigned code point (`Co`, `Cn`): they have no
 *   agreed glyph, so a reader cannot know what was sent. The price: an
 *   emoji newer than the server's Unicode tables is dropped too;
 * - the combining grapheme joiner U+034F and the variation selectors
 *   (U+FE00–FE0F, U+E0100–E01EF): invisible, and a known channel to smuggle
 *   bytes past a reader. An emoji without its selector still reads;
 * - the fillers that are letters but render as nothing (U+115F, U+1160,
 *   U+3164, U+FFA0), so a text of fillers alone counts as empty.
 *
 * Kept on purpose: the line break, and the zero-width joiner and non-joiner
 * (U+200D, U+200C). Emoji sequences and several scripts need them, and they
 * cannot reorder or hide text. Letters and combining marks are untouched,
 * so Hebrew, Arabic and Devanagari keep their vowel signs and viramas.
 * The blank Braille pattern U+2800 is not stripped but made a space
 * (`BLANK_RE`): it stands for a space, and trimmed it counts as none.
 */
const STRIP_SOURCE = '(?![\\n\\u200C\\u200D])[\\p{Cc}\\p{Cf}\\p{Co}\\p{Cn}\\u034F\\uFE00-\\uFE0F\\u{E0100}-\\u{E01EF}\\u115F\\u1160\\u3164\\uFFA0]'
const STRIP_RE = new RegExp(STRIP_SOURCE, 'gu')
const HAS_STRIPPED_RE = new RegExp(STRIP_SOURCE, 'u')
/** The blank Braille pattern: renders as a space, so it becomes one. */
const BLANK_RE = /\u2800/g

/** A surrogate without its partner: it would reach the file as U+FFFD anyway, so it is made one here, before the length is measured. */
const LONE_SURROGATE_RE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g

/**
 * The text as it is kept: one kind of line break, no tabs, none of
 * `STRIP_RE`, blank Braille as a space, NFC (a precomposed „ä" and an „a"
 * with a combining mark are the same letter and count the same), trimmed.
 * NFC comes after the strip: taking out a joiner between a letter and its
 * mark can leave a pair that composes.
 */
export function normaliseSiteFeedbackText(raw: string): string {
  return raw
    .replace(LONE_SURROGATE_RE, '\uFFFD')
    .replace(/\r\n?|[\u2028\u2029]/g, '\n')
    .replace(/\t/g, ' ')
    .replace(STRIP_RE, '')
    .replace(BLANK_RE, ' ')
    .normalize('NFC')
    .trim()
}

/**
 * The page as it is kept, or null when it is not a path of this site: it
 * starts with one `/` (two would be another host), and after the cut at
 * `?` or `#` holds no whitespace, no backslash (browsers read `/\` as
 * `//`), nothing `STRIP_RE` would take from a text and no blank Braille.
 */
export function siteFeedbackPage(raw: string): string | null {
  const page = raw.split(/[?#]/, 1)[0] ?? ''
  if (!page.startsWith('/') || page.startsWith('//')) return null
  if (/[\s\\\u2800]/u.test(page)) return null
  if (HAS_STRIPPED_RE.test(page)) return null
  return page
}

/** `now` in UTC, to the minute: `2026-12-01T08:15Z`. */
export function siteFeedbackMinute(now: Date): string {
  return `${now.toISOString().slice(0, 16)}Z`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Whether the body is an entry to keep, and the entry if so. The checks run
 * in a fixed order, so a body that fails several gets the first reason:
 * shape, hidden field, time on the form, empty text, length.
 *
 * Lengths are UTF-16 code units, what `String.length` and a textarea's
 * `maxlength` count, so the form and the server agree on where the limit
 * is.
 */
export function checkSiteFeedback(body: unknown, now: Date): SiteFeedbackCheck {
  if (!isRecord(body)) return { ok: false, reason: 'bad-request' }
  const { text, page: rawPage, claim, elapsedMs, website } = body
  if (typeof text !== 'string' || typeof rawPage !== 'string') return { ok: false, reason: 'bad-request' }
  // `null` is read as „not sent": a form may serialise an unset field so.
  if (claim !== undefined && claim !== null && typeof claim !== 'string') return { ok: false, reason: 'bad-request' }
  if (website !== undefined && website !== null && typeof website !== 'string') return { ok: false, reason: 'bad-request' }
  const page = siteFeedbackPage(rawPage)
  if (page === null) return { ok: false, reason: 'bad-request' }

  if (typeof website === 'string' && website.length > 0) return { ok: false, reason: 'bot' }

  if (typeof elapsedMs !== 'number' || !Number.isFinite(elapsedMs)) return { ok: false, reason: 'bad-request' }
  if (elapsedMs < SITE_FEEDBACK_MIN_ELAPSED_MS) return { ok: false, reason: 'too-fast' }

  const cleanText = normaliseSiteFeedbackText(text)
  if (!cleanText) return { ok: false, reason: 'empty' }

  // The claim is the section's credit line as the page reads it, and a
  // credit line's text can carry the line breaks of its markup: they
  // collapse to one space rather than refuse an entry the reader wrote.
  const cleanClaim = typeof claim === 'string' ? normaliseSiteFeedbackText(claim).replace(/\s+/g, ' ') : ''

  if (
    cleanText.length > SITE_FEEDBACK_MAX_CHARS ||
    cleanClaim.length > SITE_FEEDBACK_MAX_CLAIM_CHARS ||
    page.length > SITE_FEEDBACK_MAX_PAGE_CHARS
  ) {
    return { ok: false, reason: 'too-long' }
  }

  // Built in the order the file shows it: where, what about, then the text.
  const entry: StoredSiteFeedback = {
    v: 1,
    at: siteFeedbackMinute(now),
    page,
    ...(cleanClaim ? { claim: cleanClaim } : {}),
    text: cleanText,
  }
  return { ok: true, entry }
}

/**
 * Whether a POST came from a page of this site. A browser sends `Origin`
 * on every POST made with fetch, so its absence means no browser of ours;
 * `Sec-Fetch-Site`, where the browser sends it, says the same in its own
 * words and is believed when it says anything but `same-origin`.
 *
 * The Origin is compared by host and port with the request's `Host` (the
 * dev server, a copy under another name, a preview) and with the host of
 * `siteUrl` (the site as configured, should a proxy ever rewrite `Host`).
 * Not a defence against a program, which sets any header it likes; the
 * door against those is the rate limit and the day's cap. It keeps another
 * site from posting through its readers' browsers.
 */
export function isSameSite(input: {
  origin: string | null | undefined
  host: string | null | undefined
  secFetchSite: string | null | undefined
  siteUrl: string | null | undefined
}): boolean {
  const fetchSite = input.secFetchSite?.trim().toLowerCase()
  if (fetchSite && fetchSite !== 'same-origin') return false
  const originHost = hostOf(input.origin)
  if (!originHost) return false
  const host = input.host?.trim().toLowerCase()
  if (host && originHost === host) return true
  const siteHost = hostOf(input.siteUrl)
  return siteHost !== null && originHost === siteHost
}

/** `host[:port]` of an absolute http(s) URL, lower case, or null (an `Origin: null` included). */
function hostOf(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
    return parsed.host.toLowerCase() || null
  } catch {
    return null
  }
}
