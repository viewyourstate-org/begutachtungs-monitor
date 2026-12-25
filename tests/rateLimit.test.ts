import { describe, expect, it } from 'vitest'
import {
  RATE_RULES,
  clientKeyFromForwardedFor,
  isInProcessRequest,
  createRateLimiter,
  ipv6Prefix64,
  isPrewarmOnlyPath,
  isUncountedPath,
  strictClassFor,
} from '../server/utils/http/rateLimit'
import { RATE_SWEEP_INTERVAL_MS, rateLimiters, sweepRateLimiters } from '../server/utils/http/limiters'

/**
 * The door policy (`server/middleware/guard.ts`). What costs the most if it
 * breaks: a prewarm route reachable from outside (hundreds of upstream
 * requests per call), or a budget a reader can feel.
 */
describe('a page’s own API calls', () => {
  it('are in-process only on the mock socket’s empty address', () => {
    expect(isInProcessRequest('')).toBe(true)
    // Caddy, and the box's own prewarm curl: real connections.
    expect(isInProcessRequest('127.0.0.1')).toBe(false)
    expect(isInProcessRequest('::ffff:127.0.0.1')).toBe(false)
    // A socket that lost its address still counts — the safe side.
    expect(isInProcessRequest(undefined)).toBe(false)
    expect(isInProcessRequest(null)).toBe(false)
  })
})

describe('who is outside', () => {
  it('treats a request without X-Forwarded-For as local', () => {
    expect(clientKeyFromForwardedFor(undefined)).toBeNull()
    expect(clientKeyFromForwardedFor(null)).toBeNull()
  })

  /* The entry Caddy appended is the last one; anything before it is what
   * the client claimed. */
  it('keys by the entry the proxy appended, not the one the client sent', () => {
    expect(clientKeyFromForwardedFor('203.0.113.7')).toBe('203.0.113.7')
    expect(clientKeyFromForwardedFor('1.2.3.4, 203.0.113.7')).toBe('203.0.113.7')
    expect(clientKeyFromForwardedFor('')).toBe('unknown')
  })

  it('keys IPv6 by its /64', () => {
    expect(clientKeyFromForwardedFor('2001:db8:1:2:aaaa::1')).toBe('2001:db8:1:2::/64')
    expect(clientKeyFromForwardedFor('2001:db8:1:2:bbbb::9')).toBe('2001:db8:1:2::/64')
    expect(ipv6Prefix64('2001:db8::1')).toBe('2001:db8:0:0::/64')
    expect(ipv6Prefix64('::1')).toBe('0:0:0:0::/64')
    expect(ipv6Prefix64('[2001:0db8:0001:0002:0:0:0:1]')).toBe('2001:db8:1:2::/64')
    expect(ipv6Prefix64('::ffff:203.0.113.7')).toBe('203.0.113.7')
  })
})

describe('which routes', () => {
  it('knows the prewarm-only routes, and only those', () => {
    for (const p of ['/api/stations/aktuell', '/api/stations/XXVII', '/api/ris-map/aktuell', '/api/bgbl/teil2', '/api/stations', '/api/eu-recht/karte', '/api/eu-recht/karte/', '/api/genannt/aktuell', '/api/genannt/XXVII']) {
      expect(isPrewarmOnlyPath(p), p).toBe(true)
    }
    for (const p of ['/api/drafts', '/api/ris-drafts', '/bund/entwuerfe/XXVIII/8', '/api/stationsx', '/api/bgbl/teil2x', '/api/eu-recht', '/api/eu-recht/akte/32024L1069', '/api/eu-recht/kartex', '/api/genanntx']) {
      expect(isPrewarmOnlyPath(p), p).toBe(false)
    }
  })

  it('puts the two upstream-per-call routes into their strict buckets', () => {
    expect(strictClassFor('/api/suche')).toBe('search')
    expect(strictClassFor('/api/stellungnahmen/dokumente')).toBe('statementDocs')
    expect(strictClassFor('/api/drafts')).toBeNull()
    expect(strictClassFor('/api/laender/ooe/2026-16124')).toBe('landDraft')
    expect(strictClassFor('/api/laender/t/2026-135/vergleich')).toBe('landDraft')
    expect(strictClassFor('/laender/steiermark/entwuerfe/0a1b2c3d-0000-0000-0000-000000000000')).toBe('landDraft')
    expect(strictClassFor('/laender/wien/entwuerfe/123/frist.ics')).toBe('landDraft')
    expect(strictClassFor('/laender/steiermark/antraege/xix-1784-1')).toBe('landDraft')
    expect(strictClassFor('/laender/salzburg/gesetze/2026/57')).toBe('landDraft')
    // The lists are cached whole, and the Bund's drafts are not a Land's.
    expect(strictClassFor('/api/laender')).toBeNull()
    expect(strictClassFor('/laender/salzburg')).toBeNull()
    expect(strictClassFor('/laender/salzburg/')).toBeNull()
    expect(strictClassFor('/bund/entwuerfe/XXVIII/123'.toLowerCase())).toBeNull()
  })

  it('puts „Feedback zum Monitor" into its own bucket', () => {
    expect(strictClassFor('/api/site-feedback')).toBe('siteFeedback')
    expect(strictClassFor('/api/site-feedback/')).toBe('siteFeedback')
    expect(strictClassFor('/api/site-feedbackx')).toBeNull()
  })

  it('does not count assets', () => {
    expect(isUncountedPath('/_nuxt/entry.js')).toBe(true)
    expect(isUncountedPath('/fonts/SourceSerif4-Semibold.woff2')).toBe(true)
    expect(isUncountedPath('/api/drafts')).toBe(false)
  })
})

describe('the token bucket', () => {
  it('lets a burst through, then refuses with the seconds to wait', () => {
    const limiter = createRateLimiter({ burst: 3, perMinute: 6 })
    expect([0, 1, 2].map(() => limiter.take('a', 0))).toEqual([0, 0, 0])
    // One token per 10 s.
    expect(limiter.take('a', 0)).toBe(10)
    expect(limiter.take('a', 10_000)).toBe(0)
    // Another client is untouched.
    expect(limiter.take('b', 10_000)).toBe(0)
  })

  it('forgets idle clients and never holds more than its bound', () => {
    const limiter = createRateLimiter({ burst: 2, perMinute: 60 }, 100)
    for (let i = 0; i < 500; i++) limiter.take(`k${i}`, i)
    expect(limiter.size).toBeLessThanOrEqual(101)
    // Long after, a request sweeps every bucket that has refilled.
    limiter.take('late', 10 * 60_000)
    expect(limiter.size).toBe(1)
  })

  /* The reader-facing constraint: a draft page plus its SSR calls and a
   * dozen client navigations in a minute must not come near the limit. */
  it('is generous enough globally for fast reading', () => {
    const limiter = createRateLimiter(RATE_RULES.global)
    for (let i = 0; i < 200; i++) expect(limiter.take('reader', i * 100)).toBe(0)
  })

  /* Three entries at once, then one a minute, and the sender's address is
   * forgotten three minutes after the last one (30.11.2026). */
  it('takes three feedback entries at once, then one a minute, and forgets the sender after three minutes', () => {
    const limiter = createRateLimiter(RATE_RULES.siteFeedback)
    expect([0, 1, 2].map(() => limiter.take('sender', 0))).toEqual([0, 0, 0])
    expect(limiter.take('sender', 0)).toBe(60)
    expect(limiter.take('sender', 60_000)).toBe(0)
    expect(limiter.take('sender', 60_000)).toBeGreaterThan(0)
    // Three minutes after the last token taken, the bucket is full again and swept.
    limiter.take('other', 60_000 + 3 * 60_000)
    expect(limiter.size).toBe(1)
  })

  /* 02.12.2026: the test above proves the forgetting by sending another
   * request. Nobody may write for days, and until this day the sender's
   * address then stayed in memory for as long. */
  it('forgets a sender although no further request reaches the limiter', () => {
    const limiter = createRateLimiter(RATE_RULES.siteFeedback)
    limiter.take('sender', 0)
    limiter.sweep(3 * 60_000 - 1)
    expect(limiter.size).toBe(1)
    limiter.sweep(3 * 60_000)
    expect(limiter.size).toBe(0)
  })

  it('still owes a sender who used up the budget: a sweep before the refill keeps the debt', () => {
    const limiter = createRateLimiter(RATE_RULES.siteFeedback)
    for (let i = 0; i < 4; i++) limiter.take('sender', 0)
    limiter.sweep(30_000)
    expect(limiter.take('sender', 30_000)).toBeGreaterThan(0)
  })
})

/* The timer's sweep (`server/plugins/rateLimit.ts`): one call makes every
 * limiter of the site forget, whichever paths had requests since. */
describe('sweepRateLimiters', () => {
  it('empties every limiter once each bucket has refilled, with no request in between', () => {
    const start = 1_800_000_000_000
    for (const limiter of Object.values(rateLimiters)) limiter.take('203.0.113.7', start)
    expect(Object.values(rateLimiters).map((l) => l.size)).toEqual(Object.keys(RATE_RULES).map(() => 1))
    sweepRateLimiters(start + 3 * 60_000)
    expect(Object.values(rateLimiters).map((l) => l.size)).toEqual(Object.keys(RATE_RULES).map(() => 0))
  })

  it('keeps no address longer than a few minutes: the longest refill plus one interval', () => {
    const longestRefillMs = Math.max(...Object.values(RATE_RULES).map((r) => (r.burst / r.perMinute) * 60_000))
    // `/datenschutz` says „wenige Minuten"; a longer rule or interval makes that untrue.
    expect(longestRefillMs + RATE_SWEEP_INTERVAL_MS).toBeLessThanOrEqual(4 * 60_000)
  })
})
