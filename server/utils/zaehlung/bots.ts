/**
 * Whether a request came from a program rather than a reader, and how many
 * subscribers a feed service says it fetches for (`abonnentenLautDienst`).
 * The user-agent string is read here and nowhere else, and it is neither stored nor logged: the answers are one
 * boolean that decides which of two numbers grows, and a service's name from
 * a fixed list with the number it states.
 *
 * Conservative in the direction that matters: a crawler mistaken for a
 * reader inflates the reader count, a reader mistaken for a crawler only
 * moves one count into the bot column, which is published beside it. So
 * the pattern takes every generic program word, link-preview fetchers and
 * the HTTP libraries scripts use, and a request without any user agent is
 * a program too — browsers always send one.
 */
const BOT_UA = new RegExp(
  [
    // Self-declared programs and crawlers.
    'bot', 'crawl', 'spider', 'slurp', 'fetch', 'preview', 'headless', 'scrap', 'archiver',
    // HTTP libraries and command-line tools.
    'python', 'curl/', 'wget', 'go-http-client', 'http-?client', 'okhttp', 'axios', 'undici', 'java/',
    'libwww', 'perl', 'ruby', 'php/', 'aiohttp', 'httpx',
    // Measuring and monitoring services.
    'lighthouse', 'pagespeed', 'gtmetrix', 'pingdom', 'uptime', 'statuscake', 'monitoring', 'validator',
    // Link previews that do not call themselves bots.
    'facebookexternalhit', 'whatsapp', 'mastodon', 'embedly',
  ].join('|'),
  'i',
)

export function istBot(userAgent: string | null | undefined): boolean {
  const ua = userAgent?.trim() ?? ''
  if (!ua) return true
  // A feed service fetches once for all its users: a program, whether or not
  // its user agent carries one of the words above (Inoreader's, Feedbin's
  // and The Old Reader's do not).
  return BOT_UA.test(ua) || aboDienst(ua) !== null
}

/**
 * Feed services that fetch once for all their users and state in the user
 * agent how many follow the feed (13.12.2026), e.g. „Feedly/1.0 (+http://
 * www.feedly.com/fetcher.html; 12 subscribers; like FeedFetcher-Google)".
 * The number is the service's own figure about its accounts, not data about
 * a person; it is the one count of subscribers the site can have, since a
 * fetch stands for one reader's app or for a whole service's. Only the
 * services named here are read, so no other text of a user agent can reach
 * the day file; a service not listed is simply not counted this way.
 */
const ABO_DIENSTE: readonly (readonly [dienst: string, muster: RegExp])[] = [
  ['feedly', /feedly/i],
  ['inoreader', /inoreader/i],
  ['newsblur', /newsblur/i],
  ['feedbin', /feedbin/i],
  ['theoldreader', /theoldreader/i],
  ['bazqux', /bazqux/i],
]

const ABONNENTEN_RE = /(?:^|[^\d])(\d{1,7}) (?:subscribers?|readers?)\b/i

export interface AbonnentenLautDienst {
  dienst: string
  anzahl: number
}

function aboDienst(ua: string): string | null {
  return ABO_DIENSTE.find(([, muster]) => muster.test(ua))?.[0] ?? null
}

/** The service and the subscribers it states, or null for any other user agent. */
export function abonnentenLautDienst(userAgent: string | null | undefined): AbonnentenLautDienst | null {
  const ua = userAgent ?? ''
  const dienst = aboDienst(ua)
  if (!dienst) return null
  const m = ABONNENTEN_RE.exec(ua)
  return m ? { dienst, anzahl: Number(m[1]) } : null
}
