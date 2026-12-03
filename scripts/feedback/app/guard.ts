/**
 * What the reading app's server lets through (03.12.2026). It listens on
 * 127.0.0.1 only, so no other machine reaches it. Between a request and an
 * original stand four more checks, each against something a page in the
 * reader's everyday browser could try:
 *
 * - The Host header names 127.0.0.1 and the port. A site that points a name
 *   of its own at 127.0.0.1 (DNS rebinding) sends that name and is refused.
 * - Every `/api/` request carries the session's token. Only the window the
 *   command opened knows it: it stands in the fragment of the address the
 *   window was opened with, which the browser never sends anywhere.
 * - A request that changes something comes from the app's own origin and
 *   sends JSON. A page elsewhere can send neither the token nor that type
 *   without the browser asking the server first, and the server never says
 *   yes: it answers no cross-origin request at all.
 * - A body is small: a rewrite is one line, an entry at most 4000
 *   characters.
 *
 * A program that runs as the reader can read the token from the process
 * list; it could read the ssh key and the inbox itself, too. That is
 * outside what a page on the reader's machine can do, and outside this.
 *
 * Every answer carries `SECURITY_HEADERS`: nothing is stored (`no-store`
 * keeps the original out of the disk cache, measured with
 * `pnpm feedback:browser-check`), nothing is loaded from elsewhere, and
 * no page may frame this one.
 */
import { timingSafeEqual } from 'node:crypto'

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'cache-control': 'no-store',
  'content-security-policy': [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "font-src 'self'",
    "img-src 'self' data:",
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; '),
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin',
}

/** A request body may be at most this many bytes. */
export const MAX_BODY_BYTES = 64 * 1024

export function hostAllowed(host: string | undefined, port: number): boolean {
  return host === `127.0.0.1:${port}`
}

/** `Bearer <token>`, compared in constant time. */
export function tokenMatches(header: string | undefined, token: string): boolean {
  if (!header?.startsWith('Bearer ')) return false
  const given = Buffer.from(header.slice(7))
  const wanted = Buffer.from(token)
  return given.length === wanted.length && timingSafeEqual(given, wanted)
}

/** A request that changes something: from the app's own origin, as JSON. */
export function writeAllowed(origin: string | undefined, contentType: string | undefined, port: number): boolean {
  return origin === `http://127.0.0.1:${port}` && /^application\/json(?:;|$)/.test(contentType ?? '')
}
