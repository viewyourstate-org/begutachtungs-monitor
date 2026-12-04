/**
 * The referring site of a visit, reduced to its host name:
 * no scheme, port, path or query, so a link
 * from a search result or a private document says „google.com“ or
 * „docs.example.org“ and nothing about what was searched or which document
 * it was. Browsers mostly send no more than the origin across sites anyway
 * (`strict-origin-when-cross-origin`); this holds for the ones that send
 * more.
 */
const LOCAL = new Set(['localhost', '127.0.0.1'])

/** Lower case, without the trailing dot of a fully qualified name. */
const normaliseHost = (host: string) => host.toLowerCase().replace(/\.$/, '')

/**
 * The site's own hosts, from `runtimeConfig.public.siteUrl`: its host and
 * the twin with or without `www.`, so the site keeps knowing itself when it
 * moves. A former address counts as an outside site, on purpose: after a
 * move it only redirects, so a visit that came through it really did
 * (maintainer, 04.12.2026). Worked out once per process. An unreadable
 * address gives none: the count then still runs and only local hosts are
 * left out, rather than the server refusing to start over an optional
 * count.
 */
export function siteHosts(siteUrl: string): ReadonlySet<string> {
  let host: string
  try {
    host = new URL(siteUrl).hostname
  } catch {
    return new Set()
  }
  const bare = normaliseHost(host).replace(/^www\./, '')
  return bare ? new Set([bare, `www.${bare}`]) : new Set()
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
