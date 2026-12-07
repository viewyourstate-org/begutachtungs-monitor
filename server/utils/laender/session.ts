/**
 * A session with a Land's JSF or XPages site (30.10.2026): the cookies each
 * hop sets, kept across redirects and postbacks — what Tirol's Landtag
 * (`tirol.ts`) and Burgenland's archive pager (`burgenland.ts`) need, and
 * no plain GET gives. Steiermark's PALLAST was read this way until its
 * REST interface (07.12.2026); its pace (`SitePacer`) and document links
 * (`documentLink`) are still these.
 *
 * Every request goes through the one HTTP client (`upstreamExchange`), so a
 * session's requests take their host's slots, their byte cap and their
 * retries like every other — Tirol's documents were read past all three
 * until the session moved here. Each hop is held to the session's origin:
 * a redirect elsewhere ends the session, never follows it.
 *
 * Deliberately free of Nitro globals: the parsers' tests and the scripts run
 * it as it is.
 */
import { decodeEntities } from '../parliament/htmlText'
import type { PauseStore } from './pauseFile'
import { UpstreamHttpError, sleep, upstreamExchange, type UpstreamPolicy } from '../upstream/fetch'

export interface SessionPage {
  /** Where the last hop landed — postbacks go to the form's action resolved against it. */
  url: string
  contentType: string | null
  bytes: Uint8Array<ArrayBuffer>
}

const MAX_HOPS = 6

/**
 * One site's pace, shared by every session with it in this process
 * (30.10.2026): at most one request per `gapMs`, however many reads run at
 * once — and after a 403, none at all for `pauseMs`. Steiermark's PALLAST
 * blocks a client by its firewall when it asks too much too fast; the
 * production server's first cold read after a deploy, some 210 pages from
 * three sessions at once, was answered 403 within two minutes. Asking on
 * into a block only prolongs it, so a block ends every read at once and
 * says so (`LandSiteBlockedError`) until the pause is over.
 */
export class SitePacer {
  private next = 0
  private blockedUntil = 0
  /** Whether the stored pause has been read; done on the first turn, not at import. */
  private recalled = false

  constructor(
    private readonly gapMs: number,
    private readonly pauseMs: number,
    /**
     * The longest a request waits for its turn. A booked turn is never
     * given back, so without a ceiling a loop of requests from outside
     * queues every reader behind it; past it the request fails at once.
     */
    private readonly maxWaitMs = 60_000,
    /** Where the pause outlives the process, for a site that blocks (`pauseFile.ts`). */
    private readonly pauses?: PauseStore,
  ) {}

  /** Waits for this request's turn; throws while the site blocks us, or when the queue is full. */
  async turn(): Promise<void> {
    const now = Date.now()
    if (!this.recalled) {
      this.recalled = true
      // A stored pause is never longer than ours: a clock set back must not silence the reader for days.
      this.blockedUntil = Math.max(this.blockedUntil, Math.min(this.pauses?.load() ?? 0, now + this.pauseMs))
    }
    if (now < this.blockedUntil) throw new LandSiteBlockedError(this.blockedUntil)
    if (this.next - now > this.maxWaitMs) throw new LandSiteBusyError()
    const at = Math.max(now, this.next)
    this.next = at + this.gapMs
    if (at > now) await sleep(at - now)
    // A 403 may have arrived while this turn was waiting: the request behind it would be a second one into the block.
    if (Date.now() < this.blockedUntil) throw new LandSiteBlockedError(this.blockedUntil)
  }

  block(): void {
    this.blockedUntil = Date.now() + this.pauseMs
    this.pauses?.save(this.blockedUntil)
  }
}

/** The site's firewall turned us away; no request goes out before `until`. */
export class LandSiteBlockedError extends Error {
  constructor(readonly until: number) {
    super(`Seite sperrt Anfragen, Pause bis ${new Date(until).toISOString()}`)
    this.name = 'LandSiteBlockedError'
  }
}

/** More requests to the site are waiting than its pace clears within `maxWaitMs`. */
export class LandSiteBusyError extends Error {
  constructor() {
    super('Zu viele Anfragen warten auf die Seite')
    this.name = 'LandSiteBusyError'
  }
}

export class LandSession {
  private readonly jar = new Map<string, string>()

  constructor(
    /** `https://pallast2.stmk.gv.at` — every hop must stay on it. */
    private readonly origin: string,
    private readonly policy: UpstreamPolicy,
    /** The site's pace, where it needs one (`SitePacer`). */
    private readonly pacer?: SitePacer,
  ) {}

  private keep(cookies: string[]): void {
    for (const c of cookies) {
      const [pair] = c.split(';')
      const eq = pair!.indexOf('=')
      if (eq > 0) this.jar.set(pair!.slice(0, eq).trim(), pair!.slice(eq + 1).trim())
    }
  }

  /** One request and its redirects, by hand; a POST answered by a 3xx goes on as a GET. */
  async open(url: string, request: { form?: URLSearchParams; headers?: Record<string, string> } = {}): Promise<SessionPage> {
    let current = url
    let form = request.form
    let headers = request.headers
    for (let hop = 0; hop <= MAX_HOPS; hop++) {
      if (new URL(current).origin !== this.origin) throw new Error(`Weiterleitung außerhalb von ${this.origin}: ${current}`)
      await this.pacer?.turn()
      const res = await upstreamExchange(current, {
        ...this.policy,
        upstreamHostsOnly: true,
        followRedirects: false,
        method: form ? 'POST' : 'GET',
        ...(form ? { form } : {}),
        headers: { ...headers, ...(this.jar.size ? { Cookie: [...this.jar].map(([k, v]) => `${k}=${v}`).join('; ') } : {}) },
      }).catch((err: unknown) => {
        if (err instanceof UpstreamHttpError && err.status === 403) this.pacer?.block()
        throw err
      })
      this.keep(res.cookies)
      if (res.location === null) return { url: current, contentType: res.contentType, bytes: res.bytes }
      current = new URL(res.location, current).href
      form = undefined
      headers = undefined
    }
    throw new Error(`Zu viele Weiterleitungen: ${url}`)
  }

  async text(url: string, request: { form?: URLSearchParams; headers?: Record<string, string> } = {}): Promise<{ url: string; html: string }> {
    const page = await this.open(url, request)
    return { url: page.url, html: new TextDecoder().decode(page.bytes) }
  }
}

/** One attribute's value in a tag, whatever the attributes' order. */
export function attr(tag: string, name: string): string | undefined {
  return new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1]
}

/** The hidden fields of a form's body, decoded — what every postback sends back. */
export function hiddenInputs(body: string): URLSearchParams {
  const form = new URLSearchParams()
  for (const [input] of body.matchAll(/<input\b[^>]*type="hidden"[^>]*>/g)) {
    const field = attr(input, 'name')
    if (field) form.set(decodeEntities(field), decodeEntities(attr(input, 'value') ?? ''))
  }
  return form
}

/** A form of the page: its name, its action and its body. */
export interface PageForm {
  name: string
  action: string
  body: string
}

export function pageForms(html: string): PageForm[] {
  const out: PageForm[] = []
  for (const [, open, body] of html.matchAll(/(<form\b[^>]*>)([\s\S]*?)<\/form>/g)) {
    const name = attr(open!, 'name') ?? attr(open!, 'id')
    const action = attr(open!, 'action')
    if (name && action) out.push({ name, action: decodeEntities(action), body: body! })
  }
  return out
}

/**
 * A document link of the monitor's own making for a document that has no
 * address: the page that offers it, and its name after `#dok=` (Tirol since
 * 23.10.2026, Steiermark since 30.10.2026). A reader's browser opens the
 * page; the server reads the document through it (`postbackDocument`), or,
 * for Steiermark since 07.12.2026, through the interface (`stmkDocumentBytes`).
 */
export function documentLink(pageUrl: string, label: string): string {
  return `${pageUrl}#dok=${encodeURIComponent(label)}`
}

/** The page and the label of a `documentLink`, or null for any other URL. */
export function documentLinkParts(url: string): { page: string; label: string } | null {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return null
  }
  if (!u.hash.startsWith('#dok=')) return null
  const label = decodeURIComponent(u.hash.slice('#dok='.length))
  u.hash = ''
  return { page: u.href, label }
}

/** A postback that answers with the document: the form it is sent with, and the field that names the link pressed. */
export interface Postback {
  form: PageForm
  param: string
}

/**
 * One document of a page, by its label: the page opened in a session of its
 * own, the link's postback sent, and the answer taken only if it is a PDF.
 * `find` knows the site's markup for a document link.
 */
export async function postbackDocument(
  session: LandSession,
  url: string,
  find: (html: string, label: string) => Postback | null,
): Promise<Uint8Array> {
  const parts = documentLinkParts(url)
  if (!parts) throw new Error(`Keine Dokumentadresse: ${url}`)
  const page = await session.text(parts.page)
  const html = page.html.replace(/<script\b[\s\S]*?<\/script>/g, '')
  const postback = find(html, parts.label)
  if (!postback) throw new Error(`Dokument „${parts.label}" nicht auf der Seite`)
  const form = hiddenInputs(postback.form.body)
  form.set(postback.form.name, postback.form.name)
  form.set(postback.param, postback.param)
  const res = await session.open(new URL(postback.form.action, page.url).href, { form })
  if (!/application\/pdf/.test(res.contentType ?? '')) throw new Error(`Dokument „${parts.label}" ist kein PDF (${res.contentType ?? '?'})`)
  return res.bytes
}
