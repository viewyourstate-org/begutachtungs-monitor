/**
 * Counts page views per UTC day, without anything personal:
 * no address, no user agent, no cookie, no
 * log line — one number per kind of page grows, and the referring host's
 * or, for a program, its kind's; for the feed and the calendar also the
 * subscription's, and for a filtered list's feed each filter value's.
 * The rules are in `server/utils/zaehlung/`; this file only wires them to
 * the response and to the clock.
 *
 * A request counts when it came from outside — through Caddy, which sets
 * X-Forwarded-For, and not as a page's own in-process call (the same test
 * as the door, `utils/http/rateLimit.ts`) —, asked GET or HEAD, was
 * answered 2xx or 304, and names a page (`klassifiziere`). The prewarm, the
 * watchdog and the smoke test call 127.0.0.1 without the header and are
 * not counted.
 *
 * `NUXT_ZAEHLUNG_FLUSH_S` shortens the write interval for a test run.
 */
import { clientKeyFromForwardedFor, isInProcessRequest, normalisedPath } from '../utils/http/rateLimit'
import { abonnentenGelten, gemerktesAbo } from '../utils/zaehlung/abos'
import { abonnentenLautDienst, programmArt } from '../utils/zaehlung/bots'
import { gemerkteFilter } from '../utils/zaehlung/filter'
import { herkunftHost, siteHosts } from '../utils/zaehlung/herkunft'
import { klassifiziere } from '../utils/zaehlung/klassen'
import { createZaehlung, zaehlVerzeichnis } from '../utils/zaehlung/speicher'

const DEFAULT_FLUSH_S = 5 * 60

export default defineNitroPlugin((nitroApp) => {
  const config = useRuntimeConfig()
  const ownHosts = siteHosts(config.public.siteUrl, config.formerHosts)
  let warned = false
  const zaehlung = createZaehlung(zaehlVerzeichnis(), {
    // Once per process: a read-only directory must show in the journal, but
    // not at request rate.
    warn: (err) => {
      if (warned) return
      warned = true
      console.warn('[zaehlung] writing the day file failed — counts stay in memory until it works:', err)
    },
  })

  nitroApp.hooks.hook('afterResponse', (event) => {
    const method = event.method
    if (method !== 'GET' && method !== 'HEAD') return
    const status = event.node.res.statusCode
    if (!((status >= 200 && status < 300) || status === 304)) return
    if (isInProcessRequest(event.node.req.socket?.remoteAddress)) return
    if (clientKeyFromForwardedFor(getRequestHeader(event, 'x-forwarded-for')) === null) return

    const contentType = event.node.res.getHeader('content-type')
    const treffer = klassifiziere(normalisedPath(event.path), typeof contentType === 'string' ? contentType : null)
    if (!treffer) return

    const userAgent = getRequestHeader(event, 'user-agent')
    const programm = programmArt(userAgent)
    // A feed's or calendar's fetch counts once more under the subscription
    // its route named, with the subscribers a feed service states
    // (`abos.ts`, `bots.ts`).
    const abo = gemerktesAbo(event)
    zaehlung.erfasse({
      ...treffer,
      programm,
      herkunft: programm ? null : herkunftHost(getRequestHeader(event, 'referer'), ownHosts),
      abo,
      abonnenten: abo && abonnentenGelten(abo) ? abonnentenLautDienst(userAgent) : null,
      // A filtered list's feed once more per filter value (`filter.ts`).
      filter: gemerkteFilter(event),
    })
  })

  const flushS = Number(process.env.NUXT_ZAEHLUNG_FLUSH_S) || DEFAULT_FLUSH_S
  const timer = setInterval(() => void zaehlung.schreibe(), flushS * 1000)
  timer.unref()

  nitroApp.hooks.hook('close', async () => {
    clearInterval(timer)
    await zaehlung.schreibe()
  })
})
