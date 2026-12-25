/**
 * The referring site of a visit, reduced to its host name:
 * no scheme, port, path or query, so a link
 * from a search result or a private document says „google.com“ or
 * „docs.example.org“ and nothing about what was searched or which document
 * it was. Browsers mostly send no more than the origin across sites anyway
 * (`strict-origin-when-cross-origin`); this holds for the ones that send
 * more.
 */
import { bareHost } from '../http/addresses'

const LOCAL = new Set(['localhost', '127.0.0.1'])

/** Lower case, without the trailing dot of a fully qualified name. */
const normaliseHost = (host: string) => host.toLowerCase().replace(/\.$/, '')

/**
 * The site's own hosts, each with its twin with or without `www.`: the one
 * of `runtimeConfig.public.siteUrl`, so the site keeps knowing itself when
 * it moves, and the ones it had before (`runtimeConfig.formerHosts`). A tab
 * opened before a move goes on in the site and sends the former host as its
 * referrer; counted as an outside site, the monitor itself would stand among
 * the domains visits come from. A link on somebody else's page is counted by
 * that page either way: a redirect does not change the referrer. Until
 * 25.12.2026 a former host counted as outside, on the assumption that the
 * redirect named it (maintainer, both). Worked out once per process. An
 * unreadable address gives no host: the count then still runs, rather than
 * the server refusing to start over an optional count.
 */
export function siteHosts(siteUrl: string, formerHosts = ''): ReadonlySet<string> {
  const present = URL.canParse(siteUrl) ? new URL(siteUrl).hostname : ''
  const own = [present, ...formerHosts.split(',')].map(bareHost).filter(Boolean)
  return new Set(own.flatMap((bare) => [bare, `www.${bare}`]))
}

const MAX_HOST_LENGTH = 100

/** A host name made of DNS labels, with at least one letter in its last label — no IP literal. */
const HOST_NAME = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*$|^[a-z][a-z0-9-]*$/

/**
 * The host of a `Referer` header, or null when it names none worth
 * counting: absent, malformed, not http(s), this site itself, an IP address
 * (which may be someone's own machine), or longer than 100 characters.
 * `ownHosts` comes from `siteHosts`.
 */
export function herkunftHost(referer: string | null | undefined, ownHosts: ReadonlySet<string>): string | null {
  if (!referer) return null
  let url: URL
  try {
    url = new URL(referer.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  const host = normaliseHost(url.hostname)
  if (!host || host.length > MAX_HOST_LENGTH) return null
  if (ownHosts.has(host) || LOCAL.has(host) || host.endsWith('.localhost')) return null
  if (!HOST_NAME.test(host)) return null
  return host
}
