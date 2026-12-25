/**
 * Former addresses and former hosts answer 301 (`utils/http/addresses.ts`
 * decides, `shared/utils/formerPaths.ts` knows the addresses). Before
 * `guard.ts`, by the file name Nitro orders middleware by: a redirect costs
 * nothing upstream, and an address no longer served needs no budget.
 *
 * An in-process call is a page asking its own API with the visitor's Host
 * header, and is left alone. Files under `public/` are served before any
 * middleware runs, on a former host too.
 */
import { addressRedirect } from '../utils/http/addresses'
import { isInProcessRequest } from '../utils/http/rateLimit'

export default defineEventHandler((event) => {
  if (isInProcessRequest(event.node.req.socket?.remoteAddress)) return
  const config = useRuntimeConfig(event)
  const target = addressRedirect(
    { method: event.method, url: event.path, host: getRequestHeader(event, 'host') },
    { siteUrl: config.public.siteUrl, formerHosts: config.formerHosts, base: config.app.baseURL },
  )
  if (target) return sendRedirect(event, target, 301)
})
