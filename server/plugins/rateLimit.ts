/**
 * Makes the rate limiters forget on a timer, once a minute (02.12.2026;
 * `utils/http/limiters.ts` says why a request alone did not do it).
 *
 * The timer is unref'd, so it never keeps a process alive, and cleared on
 * Nitro's `close`, as the feedback sweep's is (`plugins/siteFeedback.ts`).
 */
import { RATE_SWEEP_INTERVAL_MS, sweepRateLimiters } from '../utils/http/limiters'

export default defineNitroPlugin((nitroApp) => {
  const timer = setInterval(() => sweepRateLimiters(), RATE_SWEEP_INTERVAL_MS)
  timer.unref()

  nitroApp.hooks.hook('close', () => {
    clearInterval(timer)
  })
})
