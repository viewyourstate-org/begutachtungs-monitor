import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { EnactmentInfo } from '../shared/types'
import { nitroCachedFunction } from './helpers/nitroCache'

/**
 * The item's page names the Kundmachung its comparison reads (22.12.2026):
 * Parliament's link held against RIS's key (`risSetsAsideLink`). 3654/A
 * XXVII links BGBl. I Nr. 162/2022 (AVRAG); RIS names the Antrag on
 * 162/2023 (Nachtschwerarbeitsgesetz), and the comparison reads that.
 */

vi.stubGlobal('defineCachedFunction', nitroCachedFunction)
vi.stubGlobal('DERIVED_CACHE', '/derived')
const findBgblIForItem = vi.fn()
vi.stubGlobal('findBgblIForItem', findBgblIForItem)
vi.stubGlobal('getBgblIssueDate', vi.fn(async () => null))
vi.mock('../server/utils/parliament/drafts', async (original) => ({ ...(await original<object>()), getGegenstand: vi.fn() }))
const { getGegenstand } = vi.mocked(await import('../server/utils/parliament/drafts'))
// No Einspruch: its reader asks list 101.
vi.mock('../server/utils/parliament/bundesratObjection', async (original) => ({ ...(await original<object>()), readBundesratObjection: vi.fn(async () => null) }))

type EnactmentOfItem = (item: unknown, link: unknown, furtherRv: unknown[], currentGp: string) => Promise<EnactmentInfo>
const MODULE: string = join(import.meta.dirname, '..', 'server', 'utils', 'parliament', 'draftDetail.ts')
const { enactmentOfItem } = (await import(/* @vite-ignore */ MODULE)) as { enactmentOfItem: EnactmentOfItem }

const ITEM = { gp: 'XXVII', ityp: 'A', inr: 3654 }
const LINK = { label: '3654/A', url: 'https://www.parlament.gv.at/gegenstand/XXVII/A/3654', date: '2023-11-15' }
const AVRAG = 'https://www.ris.bka.gv.at/Dokument.wxe?Abfrage=BgblAuth&Dokumentnummer=BGBLA_2022_I_162'
const record = {
  content: {
    status: { number: 5, bgbllinks: [{ title: 'BGBl. I Nr. 162/2022', link: AVRAG }] },
    phase: [],
  },
}
const ris = (...named: string[]) => ({ number: named[0], datum: '2023-12-20', url: 'https://www.ris.bka.gv.at/ris-own', named })

beforeEach(() => {
  findBgblIForItem.mockReset()
  getGegenstand.mockResolvedValue(record as never)
})

describe('a law whose link Parliament sets to another law', () => {
  it('shows RIS\'s law and names the link it set aside', async () => {
    findBgblIForItem.mockResolvedValue(ris('Bundesgesetzblatt I Nr. 162/2023'))
    const e = await enactmentOfItem(ITEM, LINK, [], 'XXVIII')
    expect(e.bgblNumber).toBe('Bundesgesetzblatt I Nr. 162/2023')
    expect(e.bgblRisUrl).toBe('https://www.ris.bka.gv.at/ris-own')
    expect(e.bgblLinkSetAside).toBe('BGBl. I Nr. 162/2022')
  })

  it('keeps the link where RIS names it too, names nothing, or does not answer', async () => {
    findBgblIForItem.mockResolvedValueOnce(ris('Bundesgesetzblatt I Nr. 161/2022', 'Bundesgesetzblatt I Nr. 162/2022'))
    findBgblIForItem.mockResolvedValueOnce(null)
    findBgblIForItem.mockRejectedValueOnce(new Error('timeout'))
    for (let i = 0; i < 3; i++) {
      const e = await enactmentOfItem(ITEM, LINK, [], 'XXVIII')
      expect(e.bgblNumber).toBe('BGBl. I Nr. 162/2022')
      expect(e.bgblRisUrl).toBe(AVRAG)
      expect(e.bgblLinkSetAside).toBeUndefined()
    }
  })
})
