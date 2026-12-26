import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearNitroCache, nitroCacheKeys, nitroCachedFunction } from './helpers/nitroCache'

/**
 * The cached reading of a committee's report
 * (`server/utils/parliament/committeeReportService.ts`), for a hearing
 * (08.12.2026) and the committee's vote (26.12.2026): the states the page
 * tells apart, and what is kept — the answers only, never a failure, and
 * never the report.
 */

vi.stubGlobal('defineCachedFunction', nitroCachedFunction)

vi.mock('../server/utils/upstream/parliament', () => ({ fetchGegenstand: vi.fn() }))
vi.mock('../server/utils/upstream/fetch', () => ({ upstreamBytes: vi.fn() }))

const { fetchGegenstand } = vi.mocked(await import('../server/utils/upstream/parliament'))
const { upstreamBytes } = vi.mocked(await import('../server/utils/upstream/fetch'))
const { committeeHearingOf, committeeReportOf } = await import('../server/utils/parliament/committeeReportService')

const REPORT = 'https://www.parlament.gv.at/gegenstand/XXVIII/I/70'

/** A report's record whose „Berichterstattung" comes in the given formats, with what else its record holds. */
function record(formats: ('PDF' | 'HTML')[], more: object = {}) {
  return {
    content: {
      ...more,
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
    expect(nitroCacheKeys()).toEqual(['committee-report:XXVIII-70'])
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

  // The record links no document yet: „gerade nicht abrufbar", held for half an hour, not asked on every view.
  it('a record that lists no document yet is kept briefly, then asked again', async () => {
    const now = Date.now()
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now)
    try {
      fetchGegenstand.mockResolvedValueOnce({ content: { documents: [] } } as never)
      expect(await committeeHearingOf(REPORT)).toEqual({ reportUrl: REPORT, heard: null, unread: 'unavailable' })
      expect(await committeeHearingOf(REPORT)).toEqual({ reportUrl: REPORT, heard: null, unread: 'unavailable' })
      expect(fetchGegenstand).toHaveBeenCalledTimes(1)
      // Half an hour on, the record is asked again and now lists the report.
      clock.mockReturnValue(now + 31 * 60 * 1000)
      fetchGegenstand.mockResolvedValue(record(['HTML']) as never)
      serves(HEARD)
      expect(await committeeHearingOf(REPORT)).toEqual({ reportUrl: REPORT, heard: true })
      expect(fetchGegenstand).toHaveBeenCalledTimes(2)
    } finally {
      clock.mockRestore()
    }
  })

  it('past its budget it is unavailable', async () => {
    fetchGegenstand.mockReturnValue(new Promise(() => {}) as never)
    expect(await committeeHearingOf(REPORT, undefined, 5)).toEqual({ reportUrl: REPORT, heard: null, unread: 'unavailable' })
  })

  // One reading per report: each item's answer is picked from it, and no name is kept.
  it('reads a Sammelbericht once, each item its own answer', async () => {
    fetchGegenstand.mockResolvedValue(record(['HTML']) as never)
    serves('<p class=MsoNormal>Zu den Petitionen Nr. 28 und 77 wurde in der Sitzung am 30. Juni 2022 eine Anhörung gem. § 100b Abs. 1 Z 2 in Verbindung mit § 40 Abs. 1 der Geschäftsordnung des Nationalrates unter Beteiligung folgender Auskunftspersonen abgehalten:</p><p class=MsoNormal>Erika Musterfrau</p>')
    expect((await committeeHearingOf(REPORT, { ityp: 'PET', inr: 28 }))?.heard).toBe(true)
    expect((await committeeHearingOf(REPORT, { ityp: 'PET', inr: 27 }))?.heard).toBe(false)
    expect((await committeeHearingOf(REPORT, { ityp: 'PET', inr: 77 }))?.heard).toBe(true)
    expect(fetchGegenstand).toHaveBeenCalledTimes(1)
    expect(upstreamBytes).toHaveBeenCalledTimes(1)
    expect(nitroCacheKeys()).toEqual(['committee-report:XXVIII-70'])
    expect(JSON.stringify(await committeeHearingOf(REPORT))).not.toContain('Musterfrau')
  })

  it('nothing for an address that is no report of the Nationalrat', async () => {
    expect(await committeeHearingOf('https://www.parlament.gv.at/gegenstand/BR/BRA/7765')).toBeNull()
    expect(await committeeHearingOf(null)).toBeNull()
    expect(fetchGegenstand).not.toHaveBeenCalled()
  })
})

describe('committeeReportOf', () => {
  const ITEM = { gp: 'XXVIII', ityp: 'I', inr: 69 } as const
  const VOTED = {
    reference: [{ art: 'HG', url: '/gegenstand/XXVIII/I/69' }],
    stages: [{ text: 'Budgetausschuss: Antrag auf Annahme des unveränderten Gesetzesvorschlags<br>Dafür: ÖVP, SPÖ, NEOS, dagegen: FPÖ, GRÜNE' }],
  }
  const VOTE = { votes: [{ infavor: ['ÖVP', 'SPÖ', 'NEOS'], against: ['FPÖ', 'GRÜNE'] }], refused: false }
  const sentence = (letters: string) => `<p class=MsoNormal>Bei der Abstimmung wurde der in der Regierungsvorlage enthaltene Gesetzentwurf mit Stimmenmehrheit (${letters}) beschlossen.</p>`

  it('gives the hearing and the vote from one reading', async () => {
    fetchGegenstand.mockResolvedValue(record(['HTML'], VOTED) as never)
    serves(HEARD + sentence('dafür: V, S, N, dagegen: F, G'))
    expect(await committeeReportOf(REPORT, ITEM)).toEqual({ hearing: { reportUrl: REPORT, heard: true }, vote: VOTE })
    expect(await committeeHearingOf(REPORT)).toEqual({ reportUrl: REPORT, heard: true })
    expect(fetchGegenstand).toHaveBeenCalledTimes(1)
    expect(upstreamBytes).toHaveBeenCalledTimes(1)
  })

  it('holds the vote against the report\'s sentence', async () => {
    fetchGegenstand.mockResolvedValue(record(['HTML'], VOTED) as never)
    serves(sentence('dafür: V, S, N, F, dagegen: G'))
    expect((await committeeReportOf(REPORT, ITEM)).vote).toEqual({ votes: null, unread: 'contradiction' })
  })

  // The vote stands in the record, so a PDF-only report still has one.
  it('reads the vote of a report published as a PDF only', async () => {
    fetchGegenstand.mockResolvedValue(record(['PDF'], VOTED) as never)
    expect(await committeeReportOf(REPORT, ITEM)).toEqual({ hearing: { reportUrl: REPORT, heard: null, unread: 'pdfOnly' }, vote: VOTE })
  })

  it('has no vote on an item the report is not about', async () => {
    fetchGegenstand.mockResolvedValue(record(['PDF'], VOTED) as never)
    expect((await committeeReportOf(REPORT, { gp: 'XXVIII', ityp: 'A', inr: 69 })).vote).toBeNull()
  })

  // Parliament fills a new report's record over some days.
  it('a record without documents: its vote where it is there, else „gerade nicht abrufbar"', async () => {
    fetchGegenstand.mockResolvedValueOnce({ content: { documents: [], ...VOTED } } as never)
    expect((await committeeReportOf(REPORT, ITEM)).vote).toEqual(VOTE)
    clearNitroCache()
    fetchGegenstand.mockResolvedValueOnce({ content: { documents: [], ...VOTED, stages: [] } } as never)
    expect((await committeeReportOf(REPORT, ITEM)).vote).toEqual({ votes: null, unread: 'unavailable' })
  })

  // Only a whole reading is final: the stage may be entered a day after the document.
  it('keeps a reading without a vote for a day, one with it for longer', async () => {
    const now = Date.now()
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now)
    const DAY = 24 * 60 * 60 * 1000
    try {
      serves(sentence('dafür: V, S, N, dagegen: F, G'))
      fetchGegenstand.mockResolvedValueOnce(record(['HTML'], { ...VOTED, stages: [] }) as never)
      expect((await committeeReportOf(REPORT, ITEM)).vote).toEqual({ votes: null, unread: 'form' })
      clock.mockReturnValue(now + DAY / 2)
      expect((await committeeReportOf(REPORT, ITEM)).vote).toEqual({ votes: null, unread: 'form' })
      expect(fetchGegenstand).toHaveBeenCalledTimes(1)
      clock.mockReturnValue(now + DAY + 1)
      fetchGegenstand.mockResolvedValue(record(['HTML'], VOTED) as never)
      expect((await committeeReportOf(REPORT, ITEM)).vote).toEqual(VOTE)
      clock.mockReturnValue(now + 4 * DAY)
      expect((await committeeReportOf(REPORT, ITEM)).vote).toEqual(VOTE)
      expect(fetchGegenstand).toHaveBeenCalledTimes(2)
    } finally {
      clock.mockRestore()
    }
  })

  // A record that does not name its item yet says so: never a row that is silently missing.
  it('is unread where the report names no item', async () => {
    fetchGegenstand.mockResolvedValue(record(['PDF'], { ...VOTED, reference: [] }) as never)
    expect((await committeeReportOf(REPORT, ITEM)).vote).toEqual({ votes: null, unread: 'form' })
  })

  it('a failed request is unavailable for both, and none without a report', async () => {
    fetchGegenstand.mockRejectedValueOnce(new Error('503'))
    expect(await committeeReportOf(REPORT, ITEM)).toEqual({ hearing: { reportUrl: REPORT, heard: null, unread: 'unavailable' }, vote: { votes: null, unread: 'unavailable' } })
    expect(await committeeReportOf(null, ITEM)).toEqual({ hearing: null, vote: null })
  })
})
