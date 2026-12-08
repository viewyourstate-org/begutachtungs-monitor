import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearNitroCache, nitroCachedFunction } from './helpers/nitroCache'

/**
 * A Volksbegehren's Beilage reaches its page (`getAnliegenDetail`,
 * `server/utils/parliament/anliegenService.ts`): a demand taken is
 * `wortlaut`, a demand refused is `wortlautUnreadable` with its reason and
 * the Beilage's address — the field the page's „Nicht lesbar" and the
 * Uptime workflow's issue both read (08.12.2026). Parliament's client and
 * the byte fetch are mocked; the reader and the cache are the real ones.
 */

vi.stubGlobal('defineCachedFunction', nitroCachedFunction)
vi.stubGlobal('DERIVED_CACHE', '/derived')

vi.mock('../server/utils/upstream/parliament', () => ({
  fetchFilterList: vi.fn(),
  fetchGegenstand: vi.fn(),
  assertRowsMatchGp: vi.fn(),
  assertListHeader: vi.fn(),
}))
vi.mock('../server/utils/upstream/fetch', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../server/utils/upstream/fetch')>()),
  upstreamBytes: vi.fn(),
}))

const { fetchFilterList, fetchGegenstand } = vi.mocked(await import('../server/utils/upstream/parliament'))
const { upstreamBytes } = vi.mocked(await import('../server/utils/upstream/fetch'))
const { getAnliegenDetail } = await import('../server/utils/parliament/anliegenService')

const RECORD = (JSON.parse(readFileSync(new URL('./fixtures/anliegen/XXVIII-I-2.json', import.meta.url), 'utf8')) as { content: unknown }).content
const BEILAGE_URL = 'https://www.parlament.gv.at/dokument/XXVIII/I/2/fnameorig_1658103.html'
const root = { gp: 'XXVIII', kind: 'volksbegehren' as const, inr: 2 }

function beilageServes(html: string): void {
  const bytes = new TextEncoder().encode(html)
  upstreamBytes.mockResolvedValue({ bytes: bytes.buffer as ArrayBuffer, contentType: 'text/html; charset=utf-8' })
}

beforeEach(() => {
  clearNitroCache()
  fetchFilterList.mockReset().mockResolvedValue({ count: 0, rows: [] } as never)
  fetchGegenstand.mockReset().mockResolvedValue({ content: RECORD } as never)
  upstreamBytes.mockReset()
})

describe('getAnliegenDetail — what the Beilage gives the page', () => {
  it('a demand taken is `wortlaut`, and nothing is unreadable', async () => {
    beilageServes(readFileSync(new URL('./fixtures/volksbegehren/XXVIII-I-2.html', import.meta.url), 'utf8'))
    const d = await getAnliegenDetail(root, 'XXVIII')
    expect(d.wortlaut?.url).toBe(BEILAGE_URL)
    expect(d.wortlautUnreadable).toBeUndefined()
  })

  it('a demand refused is `wortlautUnreadable`, with its reason and the Beilage, and no `wortlaut`', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    beilageServes('<p>Ein Dokument in einer anderen Form.</p>')
    const d = await getAnliegenDetail(root, 'XXVIII')
    expect(d.wortlautUnreadable).toEqual({ reason: 'no-opening', url: BEILAGE_URL })
    expect(d.wortlaut).toBeUndefined()
    expect(warn).toHaveBeenCalledWith(`[anliegen] Wortlaut refused (no-opening): ${BEILAGE_URL}`)
    warn.mockRestore()
  })
})
