import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * A draft's Beilagen through PALLAST's interface: one call names them all,
 * and each is one more (23.12.2026). Until then each document asked for the
 * draft's answer again, at ten seconds a call.
 */
vi.mock('../server/utils/upstream/fetch', async (importOriginal) => ({ ...(await importOriginal<object>()), upstreamText: vi.fn() }))
const { upstreamText } = vi.mocked(await import('../server/utils/upstream/fetch'))
const { STMK_PACER, holdStmkAnswer, stmkDetailUrl, stmkDocumentBytes } = await import('../server/utils/laender/steiermark')

const REF = (n: number) => `00000000-0000-4000-8000-00000000000${n}`
const doc = (ref: string, label: string) => `https://pallast2.stmk.gv.at/pallast-p/pub/document?ref=${ref}#dok=${encodeURIComponent(label)}`
const PDF = JSON.stringify({ data: [...Buffer.from('%PDF-1.7')], mimeType: 'application/pdf' })
const draft = (ref: string) => JSON.stringify({ uuid: ref, attachments: [{ uuid: REF(8), label: 'Entwurf' }, { uuid: REF(9), label: 'Textgegenüberstellung' }] })

beforeEach(() => {
  vi.restoreAllMocks()
  vi.spyOn(STMK_PACER, 'turn').mockResolvedValue()
  upstreamText.mockReset()
})

describe('stmkDocumentBytes', () => {
  it('asks once for a draft whose two documents are read together', async () => {
    upstreamText.mockImplementation(async (url) => (String(url).includes('/attachments/') ? PDF : draft(REF(1))))
    await Promise.all([stmkDocumentBytes(doc(REF(1), 'Entwurf')), stmkDocumentBytes(doc(REF(1), 'Textgegenüberstellung'))])
    expect(upstreamText).toHaveBeenCalledTimes(3)
  })

  it('asks again after a call that failed', async () => {
    upstreamText.mockRejectedValueOnce(new Error('timeout'))
    await expect(stmkDocumentBytes(doc(REF(2), 'Entwurf'))).rejects.toThrow('timeout')
    upstreamText.mockImplementation(async (url) => (String(url).includes('/attachments/') ? PDF : draft(REF(2))))
    expect((await stmkDocumentBytes(doc(REF(2), 'Entwurf'))).length).toBe(8)
  })

  it("asks for the document alone once the draft's page has read the draft", async () => {
    upstreamText.mockImplementation(async () => PDF)
    holdStmkAnswer(stmkDetailUrl(REF(3)), JSON.parse(draft(REF(3))))
    expect((await stmkDocumentBytes(doc(REF(3), 'Entwurf'))).length).toBe(8)
    expect(upstreamText.mock.calls.map(([url]) => String(url))).toEqual([expect.stringContaining(`/attachments/${REF(8)}`)])
  })
})
