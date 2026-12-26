/**
 * What the EU fact and the Bund's fact answer on a Land's draft whose own
 * text is gone: its address holds another draft's file
 * (`documentsReplaced`, Oberösterreich, ooe-v526873). Read and nothing found
 * is an answer; not read is a gap.
 */
import { describe, expect, it, vi } from 'vitest'
import type { LandDraftTexts } from '../server/utils/laender/landDraftTexts'

const texts = vi.fn<() => Promise<LandDraftTexts>>()
vi.mock('../server/utils/laender/landDraftTexts', () => ({ readLandDraftTexts: () => texts(), landDraftCacheKey: () => '' }))
vi.mock('../server/utils/bund-land/bgblActService', () => ({ bgblActFor: vi.fn() }))
vi.stubGlobal('defineCachedFunction', (fn: unknown) => fn)
vi.stubGlobal('DERIVED_CACHE', '/derived')

const { assembleLandEu } = await import('../server/utils/eu/landEuService')
const { assembleLandAusfuehrung, viewOfFact } = await import('../server/utils/bund-land/landBundesrechtService')

const url = 'https://www.land-oberoesterreich.gv.at/erlaeuterungen.pdf'
const detail = { draft: { startedAt: null, deadline: '2024-03-01' } } as Parameters<typeof assembleLandEu>[1]
/** Erläuterungen that say nothing of either law, and the draft's text gone or read. */
const read = (replaced: boolean, paragraph = 'Das Gebiet wird als Naturschutzgebiet festgestellt.'): LandDraftTexts => {
  const general = [{ heading: null, text: [paragraph] }]
  return {
    erl: { available: true, unavailableReason: null, document: { label: 'Erläuterungen', url }, publisher: 'Land Oberösterreich', labelled: true, general, particular: [] },
    complete: true,
    input: {
      land: 'ooe',
      documents: [{ title: 'Erläuterungen', url }],
      pages: new Map([[url, [paragraph]]]),
      explanations: { available: true, general, particular: [], url },
      draft: replaced ? { url: null, pages: null, replaced: true } : { url: null, pages: ['§ 1 Das Gebiet ist Naturschutzgebiet.'] },
    },
  }
}
const GAP = 'Nicht veröffentlicht: der Text des Entwurfs; unter der Adresse, die das Land dafür nennt, steht heute ein Dokument zu einem anderen Entwurf.'

describe('a draft whose text another draft\'s file has replaced', () => {
  it('has no answer on EU law where the Erläuterungen name none, and one where the draft was read', async () => {
    texts.mockResolvedValue(read(true))
    expect((await assembleLandEu('ooe', detail)).value).toMatchObject({ available: false, unavailableReason: GAP, marker: null })
    texts.mockResolvedValue(read(false))
    expect((await assembleLandEu('ooe', detail)).value).toMatchObject({ available: true, unavailableReason: null, marker: null })
  })

  it('has none on the Bund\'s law either, and hands the gap on', async () => {
    texts.mockResolvedValue(read(true))
    const { value } = await assembleLandAusfuehrung('ooe', detail)
    expect(value).toEqual({ findings: [], sources: [], gap: GAP })
    expect(await viewOfFact(value, () => false)).toEqual({ findings: [], sources: [], gap: GAP })
    texts.mockResolvedValue(read(false))
    expect((await assembleLandAusfuehrung('ooe', detail)).value).toEqual({ findings: [], sources: [] })
  })
})
