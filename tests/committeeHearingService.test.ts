import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearNitroCache, nitroCacheKeys, nitroCachedFunction } from './helpers/nitroCache'

/**
 * The cached reading of a report for a hearing
 * (`server/utils/parliament/committeeHearingService.ts`, 08.12.2026): the
 * three states the page tells apart, and what is kept — the answer only,
 * never a failure, and never the report.
 */

vi.stubGlobal('defineCachedFunction', nitroCachedFunction)

vi.mock('../server/utils/upstream/parliament', () => ({ fetchGegenstand: vi.fn() }))
vi.mock('../server/utils/upstream/fetch', () => ({ upstreamBytes: vi.fn() }))

const { fetchGegenstand } = vi.mocked(await import('../server/utils/upstream/parliament'))
const { upstreamBytes } = vi.mocked(await import('../server/utils/upstream/fetch'))
const { committeeHearingOf } = await import('../server/utils/parliament/committeeHearingService')

const REPORT = 'https://www.parlament.gv.at/gegenstand/XXVIII/I/70'

/** A report's record whose „Berichterstattung" comes in the given formats. */
function record(formats: ('PDF' | 'HTML')[]) {
  return {
    content: {
      documents: [
        { title: 'Berichterstattung', documents: formats.map((type) => ({ type, link: `/dokument/XXVIII/I/70/fname_1.${type.toLowerCase()}` })) },
      ],
    },
  }
}

function serves(html: string) {
  upstreamBytes.mockResolvedValue({ bytes: new TextEncoder().encode(html).buffer as ArrayBuffer, contentType: 'text/html; charset=utf-8' })
}

const HEARD = '<p class=MsoNormal>Der Ausschuss hat einstimmig beschlossen, gemäß § 40 Abs. 1 GOG-NR folgende Expertinnen und Experten als Auskunftspersonen beizuziehen:</p><p class=MsoNormal>Erika Musterfrau</p>'

beforeEach(() => {
  clearNitroCache()
  fetchGegenstand.mockReset()
  upstreamBytes.mockReset()
})

describe('committeeHearingOf', () => {
  it('true where the report records a hearing, and keeps the answer, not the text', async () => {
    fetchGegenstand.mockResolvedValue(record(['PDF', 'HTML']) as never)
    serves(HEARD)
    const h = await committeeHearingOf(REPORT)
    expect(h).toEqual({ reportUrl: REPORT, heard: true })
    expect(upstreamBytes).toHaveBeenCalledWith('https://www.parlament.gv.at/dokument/XXVIII/I/70/fname_1.html', expect.anything())
    // A second page asks nothing upstream.
    await committeeHearingOf(REPORT)
    expect(fetchGegenstand).toHaveBeenCalledTimes(1)
    expect(nitroCacheKeys()).toEqual([expect.stringContaining('committee-hearing')])
    expect(JSON.stringify(h)).not.toContain('Musterfrau')
  })

  it('false where it does not say so', async () => {
    fetchGegenstand.mockResolvedValue(record(['HTML']) as never)
    serves('<p class=MsoNormal>Der Ausschuss hat die Vorlage in seiner Sitzung am 3. März 2025 in Verhandlung genommen.</p>')
    expect(await committeeHearingOf(REPORT)).toEqual({ reportUrl: REPORT, heard: false })
  })

  it('a PDF only is not read, and that answer is kept', async () => {
    fetchGegenstand.mockResolvedValue(record(['PDF']) as never)
    expect(await committeeHearingOf(REPORT)).toEqual({ reportUrl: REPORT, heard: null, unread: 'pdfOnly' })
    expect(upstreamBytes).not.toHaveBeenCalled()
    await committeeHearingOf(REPORT)
    expect(fetchGegenstand).toHaveBeenCalledTimes(1)
  })

  it('an HTML without a paragraph of text is unreadable', async () => {
    fetchGegenstand.mockResolvedValue(record(['HTML']) as never)
    serves('<html><body><div>&nbsp;</div></body></html>')
    expect(await committeeHearingOf(REPORT)).toEqual({ reportUrl: REPORT, heard: null, unread: 'unreadable' })
  })

  it('a failed request is unavailable and is not kept', async () => {
    fetchGegenstand.mockRejectedValueOnce(new Error('503'))
    expect(await committeeHearingOf(REPORT)).toEqual({ reportUrl: REPORT, heard: null, unread: 'unavailable' })
    fetchGegenstand.mockResolvedValue(record(['HTML']) as never)
    serves(HEARD)
    expect(await committeeHearingOf(REPORT)).toEqual({ reportUrl: REPORT, heard: true })
  })

  it('a record that lists no document yet is asked again', async () => {
    fetchGegenstand.mockResolvedValueOnce({ content: { documents: [] } } as never)
    expect((await committeeHearingOf(REPORT))?.unread).toBe('unavailable')
    expect(nitroCacheKeys()).toEqual([])
  })

  it('past its budget it is unavailable', async () => {
    fetchGegenstand.mockReturnValue(new Promise(() => {}) as never)
    expect(await committeeHearingOf(REPORT, undefined, 5)).toEqual({ reportUrl: REPORT, heard: null, unread: 'unavailable' })
  })

  it('reads a Sammelbericht for one item, each item its own answer', async () => {
    fetchGegenstand.mockResolvedValue(record(['HTML']) as never)
    serves('<p class=MsoNormal>Zu den Petitionen Nr. 28 und 77 wurde in der Sitzung am 30. Juni 2022 eine Anhörung gem. § 100b Abs. 1 Z 2 in Verbindung mit § 40 Abs. 1 der Geschäftsordnung des Nationalrates unter Beteiligung folgender Auskunftspersonen abgehalten:</p>')
    expect((await committeeHearingOf(REPORT, { ityp: 'PET', inr: 28 }))?.heard).toBe(true)
    expect((await committeeHearingOf(REPORT, { ityp: 'PET', inr: 27 }))?.heard).toBe(false)
  })

  it('nothing for an address that is no report of the Nationalrat', async () => {
    expect(await committeeHearingOf('https://www.parlament.gv.at/gegenstand/BR/BRA/7765')).toBeNull()
    expect(await committeeHearingOf(null)).toBeNull()
    expect(fetchGegenstand).not.toHaveBeenCalled()
  })
})
