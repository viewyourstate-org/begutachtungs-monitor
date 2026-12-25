/**
 * When a request is answered with a 301 instead of a page (25.12.2026): its
 * path has gone away (`successorPath`), or it came to a host the site had
 * before. Both in ONE step, however old the link: host and path change
 * together, so a link shared in September does not walk a chain of
 * addresses.
 *
 * Pure, so vitest reads the decision; `server/middleware/addresses.ts` asks
 * it before anything else.
 */
import { successorPath } from '#shared/utils/formerPaths'

export interface AddressRequest {
  method: string
  /** The path, decoded by h3, and the query as it came in, without the base path (Nitro takes it off before a middleware runs). */
  url: string
  /** The Host header: read to recognise a former host, never written into the target. */
  host: string | null | undefined
}

export interface SiteAddress {
  /** `runtimeConfig.public.siteUrl`: scheme, host and, where the site sits below one, its path. */
  siteUrl: string
  /** `runtimeConfig.formerHosts`, comma-separated. */
  formerHosts: string
  /** `runtimeConfig.app.baseURL`: `/`, or the path the site sits below. */
  base: string
}

/** A host to compare by: lower case, without port, trailing dot and `www.`. */
export function bareHost(host: string): string {
  return host.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '').replace(/^www\./, '')
}

/**
 * Whether the request came to a host the site had before. Never true for the
 * site's present host: a list that named it by mistake would send the site
 * round in a circle.
 */
function isFormerHost(host: string | null | undefined, site: SiteAddress): boolean {
  if (!host) return false
  const asked = bareHost(host)
  if (URL.canParse(site.siteUrl) && bareHost(new URL(site.siteUrl).host) === asked) return false
  return site.formerHosts.split(',').map(bareHost).some((former) => former !== '' && former === asked)
}

/**
 * A successor with the request's query behind it, as Nitro's redirect rules
 * carried it over: untouched, and before a parameter of the same name the
 * successor brings along (`/weitere-entwuerfe?norm=gesetz`).
 */
export function withRequestQuery(target: string, query: string): string {
  const [path, own = ''] = target.split('?')
  const asked = new URLSearchParams(query)
  const kept = own.split('&').filter((pair) => pair && !asked.has(pair.split('=')[0]!))
  const all = [...kept, query].filter(Boolean).join('&')
  return all ? `${path}?${all}` : path!
}

/**
 * A path as a header can carry it. h3 hands a middleware the path decoded,
 * and only `%25` and `%2F` stay as they came; written into a `Location` like
 * that, a line break or a character outside Latin-1 made the answer a 500
 * (found on the build, 25.12.2026), and a `#` cut the path off.
 */
function encodedPath(path: string): string {
  return path.replace(/[^\x21-\x7E]|[\\"#<>^`{|}]/gu, (character) => encodeURIComponent(character))
}

/**
 * Served as it is on a former host: a tab opened before the move goes on
 * asking its own origin for data and for the bundle's files, and a browser
 * does not follow such a request to another origin.
 */
const SERVED_ON_FORMER_HOST = /^\/(?:api|_nuxt)\//

/**
 * The `Location` a request is sent to, or null where it is served. Only GET
 * and HEAD: a browser may turn any other method's 301 into a GET.
 *
 * The host in the target comes from `siteUrl` alone, and a doubled slash at
 * the start is folded: `//evil.example` in a `Location` names another host.
 */
export function addressRedirect(request: AddressRequest, site: SiteAddress): string | null {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null
  // An absolute or empty request target names no path of ours.
  if (!request.url.startsWith('/')) return null
  const cut = request.url.indexOf('?')
  const path = (cut === -1 ? request.url : request.url.slice(0, cut)).replace(/^\/{2,}/, '/')
  const query = cut === -1 ? '' : request.url.slice(cut + 1)

  const former = isFormerHost(request.host, site)
  if (former && SERVED_ON_FORMER_HOST.test(path)) return null
  const successor = successorPath(path)
  if (!former && successor === null) return null
  const target = withRequestQuery(successor ?? encodedPath(path), query)
  return `${(former ? site.siteUrl : site.base).replace(/\/+$/, '')}${target}`
}
