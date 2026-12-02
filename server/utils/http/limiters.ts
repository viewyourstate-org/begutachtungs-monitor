/**
 * The site's rate limiters, one per rule (`rateLimit.ts`), and the sweep
 * that makes all of them forget (02.12.2026).
 *
 * WHY THEY LIVE HERE AND NOT IN THE DOOR. Two parties need them: the door
 * (`middleware/guard.ts`) takes a token per request, and a timer
 * (`plugins/rateLimit.ts`) sweeps them once a minute. A limiter's key is a
 * visitor's IP address, and until this day a limiter was swept only by a
 * request that reached it. The `siteFeedback` limiter is reached only when
 * somebody sends feedback, so it kept the last sender's address, with the
 * time of the request, until the next person wrote or the server
 * restarted. `/datenschutz` says the address stays a few minutes, and the
 * rule's own comment said three.
 *
 * WITH THE TIMER the longest an address stays is its bucket's refill time
 * plus one interval: four minutes for `siteFeedback`, two to three for the
 * others. Whoever lengthens a rule or this interval reads `/datenschutz`,
 * „Beim Aufruf dieser Website", first.
 *
 * In memory, per process: one Node process serves the site, and a restart
 * forgetting the counts is harmless.
 */
import { RATE_RULES, createRateLimiter, type RateClass, type RateLimiter } from './rateLimit'

export const rateLimiters = Object.fromEntries(
  Object.entries(RATE_RULES).map(([name, rule]) => [name, createRateLimiter(rule)]),
) as Record<RateClass, RateLimiter>

/** How often the timer sweeps. */
export const RATE_SWEEP_INTERVAL_MS = 60_000

/** Every limiter forgets the keys whose buckets have refilled. */
export function sweepRateLimiters(now = Date.now()): void {
  for (const limiter of Object.values(rateLimiters)) limiter.sweep(now)
}
