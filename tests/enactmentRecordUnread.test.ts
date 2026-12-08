import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import type { EnactmentInfo } from '../shared/types'
import { nitroCachedFunction } from './helpers/nitroCache'

/**
 * Where the Vorlage's record cannot be read (`enactmentOfItem`'s catch,
 * 08.12.2026), the enactment says so, and „Im Parlament" shows one gap under
 * „Stand" instead of a section that looks like an item not yet debated.
 */

vi.stubGlobal('defineCachedFunction', nitroCachedFunction)
vi.stubGlobal('DERIVED_CACHE', '/derived')
vi.mock('../server/utils/parliament/drafts', async (original) => ({ ...(await original<object>()), getGegenstand: vi.fn() }))
const { getGegenstand } = vi.mocked(await import('../server/utils/parliament/drafts'))

/* By a computed path, as in `anliegenStatementsRoute.test.ts`: the module
 * names Nitro auto-imports the tools project does not declare. */
type EnactmentOfItem = (item: unknown, link: unknown, furtherRv: unknown[], currentGp: string) => Promise<EnactmentInfo>
const MODULE: string = join(import.meta.dirname, '..', 'server', 'utils', 'parliament', 'draftDetail.ts')
const { enactmentOfItem } = (await import(/* @vite-ignore */ MODULE)) as { enactmentOfItem: EnactmentOfItem }

const LINK = { label: '495 d.B.', url: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/495', date: '2026-06-01' }

describe('a Vorlage whose record could not be read', () => {
  it('is marked, and keeps no debate or article', async () => {
    getGegenstand.mockRejectedValueOnce(new Error('503'))
    const e = await enactmentOfItem({ gp: 'XXVIII', ityp: 'I', inr: 495 }, LINK, [], 'XXVIII')
    expect(e.rvRecordUnread).toBe(true)
    expect(e.debates ?? []).toEqual([])
    expect(e.articles ?? []).toEqual([])
  })
})
