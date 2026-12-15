/**
 * Whether a request came from a program rather than a reader and which kind
 * of program it says it is (`programmArt`, 15.12.2026), and how many
 * subscribers a feed service says it fetches for (`abonnentenLautDienst`).
 * The user-agent string is read here and nowhere else, and it is neither
 * stored nor logged: the answers are a key from the closed lists below
 * (`shared/utils/programme.ts`), which decides which of two numbers grows
 * and which kind of program's, and a service's name from a fixed list with
 * the number it states.
 *
 * Conservative in the direction that matters: a crawler mistaken for a
 * reader inflates the reader count, a reader mistaken for a crawler only
 * moves one count into the program column, which is published beside it.
 * So the pattern takes every generic program word, link-preview fetchers and
 * the HTTP libraries scripts use, and a request without any user agent is
 * a program too — browsers always send one. An AI assistant's fetch on a
 * person's request (ChatGPT-User, Claude-User) is a program too: the person
 * reads the assistant's answer, not the page. Claude-User, Perplexity-User
 * and a few previews, SEO tools and monitors carried no generic word and
 * counted as readers until 15.12.2026.
 *
 * The kind is what the user agent claims. Anyone can send any user agent,
 * so `/zugriffe` says the split cannot be checked; a program posing as a
 * browser stays among the readers whatever this file knows.
 */
import { programmSchluessel, type ProgrammArt, type ProgrammSchluessel } from '#shared/utils/programme'

/** The generic words: whatever matches nothing more specific is „Andere Programme". */
const BOT_UA = /bot|crawl|spider|slurp|fetch|preview|scrap|archiver/i

/**
 * Google's fetchers that do not index for search: ads and shopping checks,
 * push notifications. Two of them carry no generic word, so they are named.
 */
const GOOGLE_ANDERE = /adsbot-google|mediapartners-google|storebot-google|apis-google/i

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

type Anbieter = readonly (readonly [anbieter: string, muster: RegExp])[]

/**
 * In this order, the first match wins: a feed service's user agent names
 * Google's fetcher („like FeedFetcher-Google"), an assistant's carries
 * „Mozilla", Mastodon's carries its HTTP library. Each provider's tokens
 * are the ones its own documentation names. Two providers go by their
 * bots' name (`chatgpt`, `claude`): the house rule `no-model-call-in-server`
 * keeps the companies' names out of `server/`; the page names the company.
 */
const KI_ABRUF: Anbieter = [
  ['chatgpt', /chatgpt-user/i],
  ['claude', /claude-user|claude-web/i],
  ['perplexity', /perplexity-user/i],
  ['mistral', /mistralai-user/i],
  ['meta', /meta-externalfetcher/i],
  ['duckduckgo', /duckassistbot/i],
  ['google', /google-notebooklm/i],
]

const KI_CRAWLER: Anbieter = [
  ['chatgpt', /gptbot|oai-searchbot/i],
  ['claude', /claudebot|claude-searchbot/i],
  ['perplexity', /perplexitybot/i],
  ['commoncrawl', /ccbot/i],
  ['bytedance', /bytespider/i],
  ['meta', /meta-externalagent|facebookbot/i],
  ['amazon', /amazonbot/i],
  ['cohere', /cohere-ai|cohere-training-data-crawler/i],
  ['diffbot', /diffbot/i],
  ['ai2', /ai2bot/i],
  ['you', /youbot/i],
  ['timpi', /timpibot/i],
]

const SUCHMASCHINEN: Anbieter = [
  ['google', /googlebot|google-inspectiontool|googleother/i],
  ['bing', /bingbot|bingpreview|msnbot|adidxbot/i],
  ['apple', /applebot/i],
  ['duckduckgo', /duckduckbot|duckduckgo-favicons-bot/i],
  ['yandex', /yandexbot|yandex\.com\/bots/i],
  ['baidu', /baiduspider/i],
  ['qwant', /qwantbot|qwantify/i],
  ['seznam', /seznambot/i],
  ['ecosia', /ecosiabot/i],
  ['mojeek', /mojeekbot/i],
  ['petal', /petalbot/i],
  ['yahoo', /slurp/i],
]

/** The kinds counted without a provider's name, in the order they are tried. */
const OHNE_ANBIETER: readonly (readonly [art: ProgrammArt, muster: RegExp])[] = [
  ['vorschau', /facebookexternalhit|facebookcatalog|whatsapp|mastodon|embedly|iframely|slackbot|slack-imgproxy|telegrambot|discordbot|linkedinbot|twitterbot|skypeuripreview|redditbot|pinterestbot|cardyb|preview/i],
  ['seo', /ahrefs|semrush|mj12bot|dotbot|dataforseo|blexbot|serpstat|seokicks|sistrix|barkrowler|screaming frog|rogerbot|seobility/i],
  ['messung', /lighthouse|pagespeed|gtmetrix|pingdom|uptime|statuscake|monitoring|validator|site24x7/i],
  ['skript', /python|curl\/|wget|go-http-client|http-?client|okhttp|axios|undici|java\/|libwww|perl|ruby|php\/|aiohttp|httpx|node-fetch|headless/i],
  ['sonstige', GOOGLE_ANDERE],
  ['sonstige', BOT_UA],
]

function anbieter(ua: string, liste: Anbieter): string | null {
  return liste.find(([, muster]) => muster.test(ua))?.[0] ?? null
}

/**
 * The program a user agent says it is, as a key of `shared/utils/programme.ts`
 * (`suchmaschine/google`, `vorschau`, …), or null for a reader's browser or
 * app. Null is the one answer that counts a reader.
 */
export function programmArt(userAgent: string | null | undefined): ProgrammSchluessel | null {
  const ua = userAgent?.trim() ?? ''
  if (!ua) return 'ohne-kennung'
  // A feed service fetches once for all its users: a program, whether or not
  // its user agent carries a generic word (Inoreader's, Feedbin's and The
  // Old Reader's do not).
  const dienst = aboDienst(ua)
  if (dienst) return programmSchluessel('feeddienst', dienst)
  // Google's feed fetcher states no subscribers, so it is not one of `ABO_DIENSTE`.
  if (/feedfetcher-google/i.test(ua)) return programmSchluessel('feeddienst', 'google')
  for (const [art, liste] of [['ki-abruf', KI_ABRUF], ['ki-crawler', KI_CRAWLER], ['suchmaschine', SUCHMASCHINEN]] as const) {
    const a = anbieter(ua, liste)
    if (a) return programmSchluessel(art, a)
  }
  return OHNE_ANBIETER.find(([, muster]) => muster.test(ua))?.[0] ?? null
}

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
