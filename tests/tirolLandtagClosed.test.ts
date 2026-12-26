/**
 * The Tiroler Landtag does not let programs read its Landtagsevidenz
 * (15.12.2026, `docs/decisions/foundations.md`): nothing the monitor runs
 * may ask `lte.tirol.gv.at`. Held here at the one seam every upstream request
 * goes through, `globalThis.fetch`: the real reader runs over a stubbed
 * network, and the test reads off which hosts it asked.
 *
 * Mocked away are only the reads that are not Tirol's own and would reach
 * RIS: the Landesgesetzblatt's index (the title search then finds nothing)
 * and the Kundmachung's decision by text, which no Tirol draft takes.
 */
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as ClosedSources from '../shared/utils/closedSources'
import { withoutClosed } from './helpers/closedSources'

/* The list is not read since 26.12.2026 (`gesetzentwuerfe-t`); its reader is held here as if it were. */
vi.mock('../shared/utils/closedSources', async (actual) => withoutClosed(await actual<typeof ClosedSources>(), 'gesetzentwuerfe-t'))
vi.mock('../server/utils/laender/lgblIndex', () => ({ fetchLgblIndex: vi.fn(async () => []), lgblXmlUrl: vi.fn() }))
vi.mock('../server/utils/laender/texts/kundmachung', () => ({
  RESOLVED: {},
  resolveKundmachung: vi.fn(async () => ({ value: null, complete: true })),
}))

vi.stubGlobal('defineCachedFunction', <A extends unknown[], R>(fn: (...args: A) => R) => fn)

const { TIROL_LIST } = await import('../server/utils/laender/tirol')
const { readLaenderInWindow, readLandDraft } = await import('../server/utils/laender/sources')
const { landPdfBytes } = await import('../server/utils/laender/texts/read')
const { UpstreamRefusedError, upstreamText } = await import('../server/utils/upstream/fetch')

const LIST = readFileSync(new URL('./fixtures/laender/tirol-liste-2026-10-23.html', import.meta.url), 'utf8')
/** The Informationsregister's search, answered with no Verordnung. */
const NO_VERORDNUNG = JSON.stringify({ result: { count: 0, results: [] } })

/** Every URL the code asked for, in order. */
const asked: string[] = []
const hostsAsked = () => [...new Set(asked.map((u) => new URL(u).hostname))].sort()

beforeEach(() => {
  asked.length = 0
  vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    asked.push(url)
    if (url === TIROL_LIST) return new Response(LIST, { status: 200, headers: { 'content-type': 'text/html' } })
    if (url.startsWith('https://www.data.gv.at/')) return new Response(NO_VERORDNUNG, { status: 200, headers: { 'content-type': 'application/json' } })
    return new Response('not here', { status: 404 })
  }))
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.stubGlobal('defineCachedFunction', <A extends unknown[], R>(fn: (...args: A) => R) => fn)
  vi.restoreAllMocks()
})

describe('Tirol without the Landtagsevidenz (15.12.2026)', () => {
  it('reads the period\'s list from the Land\'s list and the register alone, each draft without a stage for the title search', async () => {
    const read = await readLaenderInWindow({ from: '2026-01-01', to: null }, 'all', ['t'])
    expect(read.sources).toEqual([expect.objectContaining({ land: 't', state: 'ok' })])
    const drafts = read.items.filter((d) => d.land === 't')
    expect(drafts).toHaveLength(10)
    // The title search ran (the index is empty here): no stage from a Landtag record.
    for (const d of drafts) expect(d.stage, d.id).toBeUndefined()
    expect(hostsAsked()).toEqual(['www.data.gv.at', 'www.tirol.gv.at'])
  })

  it('builds a draft\'s page from its list entry, says why the rest is missing, and asks no Landtag page', async () => {
    const detail = await readLandDraft('t', '2026-722')
    expect(detail).not.toBeNull()
    expect(detail!.draft).toMatchObject({ id: 't-2026-722', url: 'https://lte.tirol.gv.at/public/ggs/risLink.xhtml?gn=722&gj=2026', documents: [] })
    expect(detail!.draft.stage).toBeUndefined()
    expect(detail!.documentsElsewhere).toEqual(detail!.statementsElsewhere)
    expect(detail!.documentsElsewhere!.href).toBe(detail!.draft.url)
    expect(detail!.statements).toBeNull()
    expect(detail!.statementsGap).toBeNull()
    expect(detail!.statementsElsewhere).toEqual({
      before: 'auf der ',
      label: 'Seite des Entwurfs in der Landtagsevidenz',
      href: 'https://lte.tirol.gv.at/public/ggs/risLink.xhtml?gn=722&gj=2026',
      after: '. Der Tiroler Landtag lässt Programme die Landtagsevidenz nicht lesen.',
    })
    expect({ procedure: detail!.procedure, landtag: detail!.landtag, comparisons: detail!.comparisons }).toEqual({ procedure: null, landtag: null, comparisons: [] })
    expect(asked.some((u) => new URL(u).hostname === 'lte.tirol.gv.at')).toBe(false)
    expect(hostsAsked()).not.toContain('lte.tirol.gv.at')
  })

  it('answers a number the Land does not list as gone (410), without asking the Landtag for it', async () => {
    await expect(readLandDraft('t', '2026-135')).rejects.toMatchObject({ statusCode: 410 })
    expect(hostsAsked()).toEqual(['www.tirol.gv.at'])
  })

  it('refuses a Landtag document without a request: read as not readable, never fetched', async () => {
    const doc = 'https://lte.tirol.gv.at/public/ggs/risLink.xhtml?gn=722&gj=2026#dok=Begutachtungsentwurf'
    await expect(landPdfBytes(doc)).rejects.toBeInstanceOf(UpstreamRefusedError)
    await expect(landPdfBytes('https://lte.tirol.gv.at/public/index.xhtml')).rejects.toBeInstanceOf(UpstreamRefusedError)
    expect(asked).toEqual([])
  })

  it('refuses the host in the upstream fetch itself, whatever the policy, and a redirect onto it', async () => {
    await expect(upstreamText('https://lte.tirol.gv.at/public/ggs/risLink.xhtml?gn=1&gj=2026', { timeoutMs: 1_000, retries: 0 })).rejects.toBeInstanceOf(UpstreamRefusedError)
    expect(asked).toEqual([])
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      asked.push(url)
      return new Response(null, { status: 302, headers: { location: 'https://lte.tirol.gv.at/public/index.xhtml' } })
    }))
    await expect(upstreamText(TIROL_LIST, { timeoutMs: 1_000, retries: 0, upstreamHostsOnly: true })).rejects.toBeInstanceOf(UpstreamRefusedError)
    expect(hostsAsked()).toEqual(['www.tirol.gv.at'])
  })
})
