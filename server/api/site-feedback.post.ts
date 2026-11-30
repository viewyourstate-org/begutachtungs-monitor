/**
 * POST /api/site-feedback: „Feedback zum Monitor" (30.11.2026). Takes one
 * entry from the form, keeps it in the inbox (`utils/siteFeedback/store.ts`)
 * and answers 204, or refuses it with a status and `data.reason`
 * (`SITE_FEEDBACK_REFUSALS`), which the form turns into its sentence.
 *
 * The checks run cheapest first, and none reads the body before the
 * request has shown it may be read: off, content type, origin, size, JSON,
 * the rules (`utils/siteFeedback/rules.ts`), then the day's cap and the
 * write as one step. The door (`middleware/guard.ts`) has already counted
 * the request against the sender's `siteFeedback` bucket.
 *
 * NOTHING ABOUT THE SENDER IS KEPT OR LOGGED: no address, no browser, no
 * header. And the entry itself never reaches a log, not even when its
 * write fails: the journal is kept longer than the inbox and read by
 * whoever runs the box, while the entry is promised to be read once and
 * deleted. A failure logs that it happened and the error's code.
 */
import type { H3Event } from 'h3'
import { SITE_FEEDBACK_DAILY_CAP, isSiteFeedbackOn, type SiteFeedbackRefusal } from '#shared/utils/siteFeedback'
import { checkSiteFeedback, isSameSite } from '../utils/siteFeedback/rules'
import { storeSiteFeedbackUnderCap } from '../utils/siteFeedback/store'

/**
 * The largest body read. A full entry is 4,000 characters of text, which
 * as JSON is at most 24 kB even if every one were escaped as `\uXXXX`;
 * the claim, the page and the keys add under 3 kB.
 */
const BODY_MAX_BYTES = 32 * 1024

/**
 * Status and status line per refusal. The status lines are ASCII only
 * (01.12.2026): h3 drops every other character from a status message, so
 * „Ungültige Anfrage" went out as `Ungltige Anfrage`. The form reads
 * `data.reason`, never the line; it is for whoever looks at the response.
 */
export const SITE_FEEDBACK_REFUSAL_STATUS: Record<SiteFeedbackRefusal, { statusCode: number; statusMessage: string }> = {
  // The guard's own words for a 404: from outside, the endpoint does not exist.
  off: { statusCode: 404, statusMessage: 'Seite nicht gefunden' },
  'bad-request': { statusCode: 400, statusMessage: 'Anfrage nicht lesbar' },
  empty: { statusCode: 422, statusMessage: 'Kein Text' },
  'too-long': { statusCode: 413, statusMessage: 'Eintrag zu lang' },
  bot: { statusCode: 422, statusMessage: 'Nicht angenommen' },
  'too-fast': { statusCode: 422, statusMessage: 'Zu schnell gesendet' },
  'cross-site': { statusCode: 403, statusMessage: 'Nur von dieser Website aus' },
  'day-full': { statusCode: 503, statusMessage: 'Heute voll' },
  'store-failed': { statusCode: 500, statusMessage: 'Gerade nicht gespeichert' },
}

function refuse(reason: SiteFeedbackRefusal) {
  return createError({ ...SITE_FEEDBACK_REFUSAL_STATUS[reason], data: { reason } })
}

/**
 * The body as text, with a ceiling: a declared Content-Length over it is
 * refused before a byte is read, and without one the stream is counted and
 * dropped at the ceiling (as in `api/stellungnahmen/dokumente.post.ts`,
 * whose comment says why the request is paused and not destroyed).
 *
 * A reader who goes away mid-send (a closed tab, a lost connection) makes
 * the stream fail with `ECONNRESET aborted`, or only close. Either is
 * refused as `bad-request` and not logged (01.12.2026): uncaught, the error
 * reached Nitro's log as an unhandled one, and there is nothing in it
 * anyone needs.
 */
async function readCappedBody(event: H3Event): Promise<string> {
  const declared = getRequestHeader(event, 'content-length')
  if (declared !== undefined && !(Number(declared) <= BODY_MAX_BYTES)) {
    setResponseHeader(event, 'Connection', 'close')
    throw refuse('too-long')
  }
  const req = event.node.req
  const raw = await new Promise<Buffer | null>((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    const onData = (chunk: Buffer) => {
      size += chunk.length
      if (size <= BODY_MAX_BYTES) {
        chunks.push(chunk)
        return
      }
      req.off('data', onData)
      req.pause()
      resolve(null)
    }
    req.on('data', onData)
    req.once('end', () => resolve(Buffer.concat(chunks)))
    req.once('error', reject)
    // Closed before its end: settles a read that would otherwise wait for
    // ever. After `end` or the ceiling, the promise is settled and this is a no-op.
    req.once('close', () => reject(new Error('closed before the end of the body')))
  }).catch(() => {
    throw refuse('bad-request')
  })
  if (raw === null) {
    setResponseHeader(event, 'Connection', 'close')
    throw refuse('too-long')
  }
  return raw.toString('utf8')
}

/** Seconds until the next UTC midnight, when the day's cap starts again. */
function secondsToUtcMidnight(now: Date): number {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  return Math.max(1, Math.ceil((next - now.getTime()) / 1000))
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event).public as { siteFeedback?: unknown; siteUrl?: string }
  // A copy that has not switched it on has no inbox, and promises none.
  if (!isSiteFeedbackOn(config.siteFeedback)) throw refuse('off')
  setResponseHeader(event, 'Cache-Control', 'no-store')

  const mediaType = getRequestHeader(event, 'content-type')?.split(';', 1)[0]?.trim().toLowerCase()
  if (mediaType !== 'application/json') throw refuse('bad-request')

  const sameSite = isSameSite({
    origin: getRequestHeader(event, 'origin'),
    host: getRequestHeader(event, 'host'),
    secFetchSite: getRequestHeader(event, 'sec-fetch-site'),
    siteUrl: config.siteUrl,
  })
  if (!sameSite) throw refuse('cross-site')

  const text = await readCappedBody(event)
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    throw refuse('bad-request')
  }

  const now = new Date()
  const checked = checkSiteFeedback(body, now)
  if (!checked.ok) throw refuse(checked.reason)

  // Counted and written as one step, one request at a time
  // (`storeSiteFeedbackUnderCap`): the cap holds exactly, however many
  // requests arrive in the same instant.
  let stored: string | null
  try {
    stored = await storeSiteFeedbackUnderCap(checked.entry, SITE_FEEDBACK_DAILY_CAP, undefined, now)
  } catch (err) {
    console.warn('[site-feedback] storing an entry failed:', (err as NodeJS.ErrnoException)?.code ?? 'no code')
    throw refuse('store-failed')
  }
  if (stored === null) {
    setResponseHeader(event, 'Retry-After', secondsToUtcMidnight(now))
    throw refuse('day-full')
  }

  // h3 answers a null with 204 and no body.
  return null
})
