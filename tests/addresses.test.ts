import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { addressRedirect, withRequestQuery, type AddressRequest, type SiteAddress } from '../server/utils/http/addresses'

/**
 * When a request is sent on (`server/utils/http/addresses.ts`,
 * 25.12.2026). What costs if it breaks: a former host that sends a reader
 * round in a circle or to somebody else's, or cuts off a tab that was open
 * before the move.
 */

const SITE: SiteAddress = { siteUrl: 'https://neu.example', formerHosts: 'alt.example, noch-aelter.example', base: '/' }
const redirectOf = (request: Partial<AddressRequest>, site: Partial<SiteAddress> = {}) =>
  addressRedirect({ method: 'GET', url: '/', host: 'neu.example', ...request }, { ...SITE, ...site })
/** Where it leads, null where it is served. */
const ask = (...of: Parameters<typeof redirectOf>) => redirectOf(...of)?.location ?? null

describe('withRequestQuery', () => {
  it('carries the request\'s query over, before a parameter of the same name the successor brings', () => {
    expect(withRequestQuery('/a', '')).toBe('/a')
    expect(withRequestQuery('/a', 'x=1&y=%C3%A4')).toBe('/a?x=1&y=%C3%A4')
    expect(withRequestQuery('/a?norm=verordnung', '')).toBe('/a?norm=verordnung')
    expect(withRequestQuery('/a?norm=verordnung', 'gp=XXVII')).toBe('/a?norm=verordnung&gp=XXVII')
    expect(withRequestQuery('/a?norm=verordnung', 'norm=gesetz')).toBe('/a?norm=gesetz')
  })
})

describe('on the site\'s own host', () => {
  it('sends an address that has gone away to its successor, within the site', () => {
    expect(ask({ url: '/entwuerfe/XXVIII/88' })).toBe('/bund/entwuerfe/XXVIII/88')
    expect(ask({ url: '/entwuerfe/XXVIII/88?vergleich=1', method: 'HEAD' })).toBe('/bund/entwuerfe/XXVIII/88?vergleich=1')
    expect(ask({ url: '/weitere-entwuerfe?gp=XXVII' })).toBe('/bund/entwuerfe?norm=verordnung&gp=XXVII')
    expect(ask({ url: '/entwuerfe/XXVIII/88', host: undefined })).toBe('/bund/entwuerfe/XXVIII/88')
  })

  it('puts the path the site sits below back in front', () => {
    expect(ask({ url: '/entwuerfe/XXVIII/88' }, { base: '/at/', siteUrl: 'https://neu.example/at' })).toBe('/at/bund/entwuerfe/XXVIII/88')
  })

  it('is for good where the address has gone away, and only for this once where its end is cut off', () => {
    expect(redirectOf({ url: '/entwuerfe/XXVIII/88' })?.status).toBe(301)
    expect(redirectOf({ url: '/zahlen', host: 'alt.example' })?.status).toBe(301)
    expect(redirectOf({ url: '/bund/petitionen?q=wald' })).toEqual({ location: '/bund/anliegen?art=petition&q=wald', status: 302 })
    expect(redirectOf({ url: '/bund/petitionen', host: 'alt.example' })).toEqual({ location: 'https://neu.example/bund/anliegen?art=petition', status: 302 })
  })

  it('serves everything else', () => {
    for (const url of ['/', '/bund/entwuerfe/XXVIII/88', '/entwuerfe/quatsch/1', '/api/drafts', '/kalender.ics', '/suche?q=/entwuerfe/XXVIII/88']) expect(ask({ url }), url).toBeNull()
    expect(ask({ url: '/entwuerfe/XXVIII/88', method: 'POST' })).toBeNull()
  })

  it('never leads off the site', () => {
    // A doubled slash is folded, and what is left names a page or nothing.
    for (const url of ['//evil.example', '//evil.example/entwuerfe/XXVIII/88', '/\\evil.example', 'http://evil.example/entwuerfe/XXVIII/88', '']) expect(ask({ url }), url).toBeNull()
    expect(ask({ url: '//entwuerfe/XXVIII/88' })).toBe('/bund/entwuerfe/XXVIII/88')
  })
})

describe('on a former host', () => {
  const former = (request: Partial<AddressRequest> = {}, site: Partial<SiteAddress> = {}) => ask({ host: 'alt.example', ...request }, site)

  it('changes host and path in one step', () => {
    expect(former({ url: '/entwuerfe/XXVIII/88' })).toBe('https://neu.example/bund/entwuerfe/XXVIII/88')
    expect(former({ url: '/weitere-entwuerfe?gp=XXVII' })).toBe('https://neu.example/bund/entwuerfe?norm=verordnung&gp=XXVII')
  })

  it('takes an address that is still one along as it is, a wrong one included', () => {
    expect(former()).toBe('https://neu.example/')
    expect(former({ url: '/suche?q=Wald%20und%20Wiese' })).toBe('https://neu.example/suche?q=Wald%20und%20Wiese')
    expect(former({ url: '/feed.xml?quelle=t', method: 'HEAD' })).toBe('https://neu.example/feed.xml?quelle=t')
    expect(former({ url: '/gibt/es/nicht' })).toBe('https://neu.example/gibt/es/nicht')
  })

  it('writes a path h3 has decoded so that a header can carry it', () => {
    expect(former({ url: '/größe' })).toBe('https://neu.example/gr%C3%B6%C3%9Fe')
    expect(former({ url: '/€ 5?q=%E2%82%AC' })).toBe('https://neu.example/%E2%82%AC%205?q=%E2%82%AC')
    expect(former({ url: '/a\r\nSet-Cookie: x=1' })).toBe('https://neu.example/a%0D%0ASet-Cookie:%20x=1')
    expect(former({ url: '/a#b' })).toBe('https://neu.example/a%23b')
    expect(former({ url: '/\\evil.example' })).toBe('https://neu.example/%5Cevil.example')
    // What h3 leaves encoded stays as it is.
    expect(former({ url: '/a%2Fb%25c' })).toBe('https://neu.example/a%2Fb%25c')
  })

  it('is one with or without `www.` and a port, in any case, each host of the list', () => {
    for (const host of ['www.alt.example', 'ALT.example', 'alt.example:443', 'alt.example.', 'noch-aelter.example', 'www.noch-aelter.example:3000']) {
      expect(ask({ host, url: '/zahlen' }), host).toBe('https://neu.example/zahlen')
    }
    for (const host of ['alt.example.evil.example', 'nicht-alt.example', 'localhost:3000', '127.0.0.1:3000', 'www.neu.example']) {
      expect(ask({ host, url: '/zahlen' }), host).toBeNull()
    }
  })

  it('goes on serving a tab that was open before the move', () => {
    for (const url of ['/api/drafts?gp=XXVIII', '/api/drafts/XXVIII/88/vergleich', '/_nuxt/entry.abc123.js']) expect(former({ url }), url).toBeNull()
    for (const method of ['POST', 'OPTIONS', 'PUT']) expect(former({ url: '/api/site-feedback', method }), method).toBeNull()
    expect(former({ url: '/entwuerfe/XXVIII/88', method: 'POST' })).toBeNull()
  })

  it('never writes what the request sent as a host', () => {
    expect(former({ url: '//evil.example/x' })).toBe('https://neu.example/evil.example/x')
    expect(former({ url: '///evil.example' })).toBe('https://neu.example/evil.example')
    expect(former({ url: '@evil.example/' })).toBeNull()
  })

  it('leads below the path the site sits at', () => {
    for (const siteUrl of ['https://neu.example/at', 'https://neu.example/at/']) {
      expect(former({ url: '/entwuerfe/XXVIII/88' }, { siteUrl, base: '/at/' })).toBe('https://neu.example/at/bund/entwuerfe/XXVIII/88')
    }
  })

  it('is none when the list is empty, or names the present host by mistake', () => {
    expect(former({ url: '/zahlen' }, { formerHosts: '' })).toBeNull()
    expect(ask({ url: '/zahlen', host: '' }, { formerHosts: ' , ' })).toBeNull()
    expect(ask({ url: '/zahlen' }, { formerHosts: 'neu.example' })).toBeNull()
    expect(ask({ url: '/zahlen', host: 'www.neu.example' }, { formerHosts: 'www.neu.example' })).toBeNull()
  })
})

describe('the middleware', () => {
  const DIR = join(import.meta.dirname, '..', 'server', 'middleware')

  it('runs before the guard: a redirect needs no budget', () => {
    const order = readdirSync(DIR).sort()
    expect(order.indexOf('addresses.ts')).toBeGreaterThanOrEqual(0)
    expect(order.indexOf('addresses.ts')).toBeLessThan(order.indexOf('guard.ts'))
  })

  it('leaves a page\'s own calls alone, which carry the visitor\'s Host header', () => {
    expect(readFileSync(join(DIR, 'addresses.ts'), 'utf8')).toContain('if (isInProcessRequest(event.node.req.socket?.remoteAddress)) return')
  })
})
