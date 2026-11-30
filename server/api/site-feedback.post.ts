/**
 * POST /api/site-feedback: „Feedback zum Monitor" (30.11.2026). Takes one
 * entry from the form, keeps it in the inbox (`utils/siteFeedback/store.ts`)
 * and answers 204, or refuses it with a status and `data.reason`
 * (`SITE_FEEDBACK_REFUSALS`), which the form turns into its sentence.
 *
 * The checks run cheapest first, and none reads the body before the
 * request has shown it may be read: off, content type, origin, size, JSON,
 * the rules (`utils/siteFeedback/rules.ts`), the day's cap, the write. The
 * door (`middleware/guard.ts`) has already counted the request against the
 * sender's `siteFeedback` bucket.
 *
 * NOTHING ABOUT THE SENDER IS KEPT OR LOGGED: no address, no browser, no
 * header. And the entry itself never reaches a log, not even when its
 * write fails: the journal is kept longer than the inbox and read by
 * whoever runs the box, while the entry is promised to be read once and
 * deleted. A failure logs that it happened and the error's code.
 */
import type { H3Event } from 'h3'
import { SITE_FEEDBACK_DAILY_CAP, type SiteFeedbackRefusal } from '#shared/utils/siteFeedback'
import { checkSiteFeedback, isSameSite } from '../utils/siteFeedback/rules'
import { countTodaysSiteFeedback, storeSiteFeedback } from '../utils/siteFeedback/store'

/**
 * The largest body read. A full entry is 4,000 characters of text, which
 * as JSON is at most 24 kB even if every one were escaped as `\uXXXX`;
 * the claim, the page and the keys add under 3 kB.
 */
const BODY_MAX_BYTES = 32 * 1024

const REFUSAL: Record<SiteFeedbackRefusal, { statusCode: number; statusMessage: string }> = {
  // The guard's own words for a 404: from outside, the endpoint does not exist.
  off: { statusCode: 404, statusMessage: 'Seite nicht gefunden' },
  'bad-request': { statusCode: 400, statusMessage: 'Ungültige Anfrage' },
  empty: { statusCode: 422, statusMessage: 'Kein Text' },
  'too-long': { statusCode: 413, statusMessage: 'Eintrag zu lang' },
  bot: { statusCode: 422, statusMessage: 'Nicht angenommen' },
  'too-fast': { statusCode: 422, statusMessage: 'Zu schnell gesendet' },
  'cross-site': { statusCode: 403, statusMessage: 'Nur von dieser Website aus' },
  'day-full': { statusCode: 503, statusMessage: 'Für heute voll' },
  'store-failed': { statusCode: 500, statusMessage: 'Gerade nicht gespeichert' },
}

function refuse(reason: SiteFeedbackRefusal) {
  return createError({ ...REFUSAL[reason], data: { reason } })
}

/**
 * The body as text, with a ceiling: a declared Content-Length over it is
 * refused before a byte is read, and without one the stream is counted and
 * dropped at the ceiling (as in `api/stellungnahmen/dokumente.post.ts`,
 * whose comment says why the request is paused and not destroyed).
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
  if (config.siteFeedback !== true && config.siteFeedback !== 'true') throw refuse('off')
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

  // Counted before the write, not under a lock: two entries arriving in the
  // same instant at the cap can both pass. One process serves the site and
  // the rate limit allows three at once, so the cap can be overrun by a
  // handful, never without bound.
  if ((await countTodaysSiteFeedback(undefined, now)) >= SITE_FEEDBACK_DAILY_CAP) {
    setResponseHeader(event, 'Retry-After', secondsToUtcMidnight(now))
    throw refuse('day-full')
  }

  try {
    await storeSiteFeedback(checked.entry, undefined, now)
  } catch (err) {
    console.warn('[site-feedback] storing an entry failed:', (err as NodeJS.ErrnoException)?.code ?? 'no code')
    throw refuse('store-failed')
  }

  // h3 answers a null with 204 and no body.
  return null
})
