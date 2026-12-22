import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { H3Event } from 'h3'
import type { LawStationId } from '../shared/types'
import { clearNitroCache, nitroCacheKeys, nitroCachedFunction } from './helpers/nitroCache'
import type { FakeEvent } from './helpers/nitroGlobals'

/**
 * The § comparison when an upstream read fails
 * (`server/utils/diff/lawDiffService.ts`).
 *
 * Every case below was, until 22.10.2026, a catch whose leftover was cached
 * for a day as a statement about the draft:
 *
 *  - the Kundmachung's lookup timing out → „Dieser Entwurf ist bisher nicht
 *    als Gesetz kundgemacht worden." on the comparison against it;
 *  - the RIS map not loading for a draft Parliament has only as a PDF →
 *    „… und ist im RIS nicht veröffentlicht.";
 *  - the Vorlage's record not arriving → `bundled` unknown, so a Sammelgesetz
 *    was counted whole under no note;
 *  - the draft's own text not arriving where a later pair is cut to it →
 *    „lässt sich im Text nicht trennen".
 *
 * Each now either throws — nothing stored, the next call answers — or, where
 * the failed read was only garnish for the pair asked (the Kundmachung beside
 * draft and Vorlage), goes out without it and is not stored.
 *
 * The parsers, the station resolution and the diff run for real; the fakes
 * are the upstream reads (Parliament's detail JSON, the RIS map, the
 * Kundmachung's record, the documents) and Nitro's cache, as one that keeps
 * (`helpers/nitroCache.ts`). The documents are empty pages: what a failure
 * test reads is which answer comes back and whether it was stored, not what
 * the diff found.
 */

vi.stubGlobal('defineCachedFunction', nitroCachedFunction)

vi.mock('../server/utils/parliament/drafts', () => ({ getGegenstand: vi.fn(), requireDraft: vi.fn() }))
// The motion routes (22.12.2026, `draftMotion.ts`): none, unless a test names one.
vi.mock('../server/utils/parliament/routePathsService', () => ({ routePathsWithin: vi.fn(), ROUTES_BUDGET_MS: 0 }))
vi.mock('../server/utils/ris/begutCorpus', () => ({ getRisMapForGp: vi.fn() }))
vi.mock('../server/utils/ris/bgblService', () => ({ getBgblDocument: vi.fn(), findBgblIForItem: vi.fn(async () => null) }))
vi.mock('../server/utils/upstream/fetchDocument', () => ({ fetchDocument: vi.fn() }))
// No objection of the Bundesrat (15.11.2026): the real lookup fetched
// Parliament's EBR list over the network, 0.6 s online and a timeout on a
// slow network. The objection has its own tests (`bundesratObjection.test.ts`).
vi.mock('../server/utils/parliament/bundesratObjection', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  bgblViaObjection: vi.fn(async () => null),
}))

const { getGegenstand, requireDraft } = vi.mocked(await import('../server/utils/parliament/drafts'))
const { routePathsWithin } = vi.mocked(await import('../server/utils/parliament/routePathsService'))
const { draftMotionOf, motionBgblNumberOf, readDraftLawStationPair } = await import('../server/utils/diff/draftMotion')
const { getRisMapForGp } = vi.mocked(await import('../server/utils/ris/begutCorpus'))
const { getBgblDocument, findBgblIForItem } = vi.mocked(await import('../server/utils/ris/bgblService'))
const { fetchDocument } = vi.mocked(await import('../server/utils/upstream/fetchDocument'))
const { getLawDiff: getLawDiffOf, getRootLawDiff } = await import('../server/utils/diff/lawDiffService')
const { COMMITTEE_MOTION_NOT_COMPARED_DE } = await import('../shared/utils/motionPath')
/** A draft's comparison as its endpoint asks for it: the motion resolved first (`readDraftLawStationPair`). */
const getLawDiff = async (gp: string, inr: number, from: LawStationId, to: LawStationId) => getLawDiffOf(gp, inr, from, to, await draftMotionOf(gp, inr))

// ---------------------------------------------------------------------------
// 1/ME XXVIII → 10 d.B. → BGBl. I Nr. 5/2026
// ---------------------------------------------------------------------------

const ME_HTML = 'https://www.parlament.gv.at/dokument/XXVIII/ME/1/me.html'
const ME_PDF = 'https://www.parlament.gv.at/dokument/XXVIII/ME/1/me.pdf'
const ME_RIS_XML = 'https://www.ris.bka.gv.at/Dokumente/Begut/BEGUT_X/ENTW.xml'
const RV_HTML = 'https://www.parlament.gv.at/dokument/XXVIII/I/10/rv.html'
const AUSSCHUSS_HTML = 'https://www.parlament.gv.at/dokument/XXVIII/I/10/ausschuss.html'
const BGBL_PAGE = 'https://www.ris.bka.gv.at/Dokument.wxe?Abfrage=BgblAuth&Dokumentnummer=BGBLA_2026_I_5'

const NOT_PROMULGATED = 'Dieser Entwurf ist bisher nicht als Gesetz kundgemacht worden.'
const NOT_IN_RIS = 'Der Gesetzestext des Entwurfs liegt beim Parlament nur als PDF vor und ist im RIS nicht veröffentlicht.'

/** The draft's detail JSON: its own text, the later stations, the link to its Vorlage. */
function meDetail({ pdfOnly = false } = {}) {
  return {
    content: {
      documents: [
        { title: 'Gesetzestext', documents: pdfOnly ? [{ link: ME_PDF, type: 'PDF' }] : [{ link: ME_HTML, type: 'HTML' }, { link: ME_PDF, type: 'PDF' }] },
      ],
      statements: {
        documents: [
          { title: 'Gesetzestext', documents: [{ link: RV_HTML, type: 'HTML' }] },
          { title: 'Geändert im Ausschuss', documents: [{ link: AUSSCHUSS_HTML, type: 'HTML' }] },
        ],
      },
      stages: [{ date: '01.02.2026', text: '<a href="https://www.parlament.gv.at/gegenstand/XXVIII/I/10">10 d.B.</a>' }],
    },
  }
}

/** The Vorlage's detail JSON: its Kundmachung, and the drafts it was built from. */
function rvDetail({ bundled = false } = {}) {
  return {
    content: {
      status: { bgbllinks: [{ title: 'BGBl. I Nr. 5/2026', link: BGBL_PAGE }] },
      preconst: [{ gp_code: 'XXVIII', ityp: 'ME', inr: 1 }, ...(bundled ? [{ gp_code: 'XXVIII', ityp: 'ME', inr: 2 }] : [])],
    },
  }
}

const BGBL_DOCUMENT = {
  id: 'BGBLA_2026_I_5',
  xml: 'https://www.ris.bka.gv.at/Dokumente/BgblAuth/BGBLA_2026_I_5/BGBLA_2026_I_5.xml',
  html: null,
  page: BGBL_PAGE,
  kurztitel: 'Testgesetz',
  datum: '2026-03-01',
}

/** The draft's row in the RIS join: RIS carries its text as XML. */
const RIS_MAP = { rows: [{ inr: 1, risId: 'BEGUT_X', risUrl: 'https://www.ris.bka.gv.at/r', risDocument: { html: null, xml: ME_RIS_XML, pdf: null } }] }

const timeout = () => Promise.reject(new Error('The operation was aborted due to timeout'))

/** A Gesetzestext in the legistic template's classes: one §. */
const LAW = '<html><body><p class=11Titel>Bundesgesetz über X</p><p class=45UeberschrPara>Geltungsbereich</p><p class=51Abs><span class=991GldSymbol>§ 1.</span> (1) Dieses Gesetz gilt.</p></body></html>'

// ---------------------------------------------------------------------------
// 1/ME XXVIII without a Vorlage → Initiativantrag 50/A → BGBl. I Nr. 5/2026
// ---------------------------------------------------------------------------

const ANTRAG_HTML = 'https://www.parlament.gv.at/dokument/XXVIII/A/50/antrag.html'
const ANTRAG_AUSSCHUSS_HTML = 'https://www.parlament.gv.at/dokument/XXVIII/I/60/ausschuss.html'

/** The draft without a Vorlage: its own text, no later station, no link in its stages. */
function meWithoutRv() {
  return { content: { documents: [{ title: 'Gesetzestext', documents: [{ link: ME_HTML, type: 'HTML' }] }], stages: [{ date: '01.02.2026', text: 'Ende der Begutachtungsfrist' }] } }
}

/** The Antrag's record: its ParlDion text, the committee's version, its Kundmachung. */
function antragDetail() {
  return {
    content: {
      documents: [{ title: 'Gesetzestext (Arbeitsdokument ParlDion)', documents: [{ link: ANTRAG_HTML, type: 'HTML' }] }],
      statements: { documents: [{ title: 'Geändert im Ausschuss', documents: [{ link: ANTRAG_AUSSCHUSS_HTML, type: 'HTML' }] }] },
      status: { bgbllinks: [{ title: 'BGBl. I Nr. 5/2026', link: BGBL_PAGE }] },
    },
  }
}

const motionPath = (draftShare: number, route?: 'ausschussantrag') => ({
  motion: { citation: route ? '60 d.B.' : '50/A', inr: route ? 60 : 50, title: 'Testgesetz', einlangen: '2026-02-10', bgblNumber: 'Bundesgesetzblatt I Nr. 5/2026' },
  draftShare,
  motionShare: 0.9,
  duringFrist: false,
  ...(route ? { route } : {}),
})
const routes = (paths: Record<number, ReturnType<typeof motionPath>>) => ({
  paths,
  checkedThrough: null,
  unreadable: { drafts: new Set<number>(), motions: { initiativantrag: new Set<number>(), ausschussantrag: new Set<number>() } },
})

/** What Parliament answers per item, swapped per test. */
/** The Antrag of a motion test; null elsewhere, where item `A` answers as `rv` does. */
let antrag: ReturnType<typeof antragDetail> | null = null
let me: ReturnType<typeof meDetail> | ReturnType<typeof meWithoutRv> = meDetail()
let rv = rvDetail()
let rvFails = false
/** Documents that do not arrive. */
const unreachable = new Set<string>()

beforeEach(() => {
  clearNitroCache()
  me = meDetail()
  rv = rvDetail()
  rvFails = false
  unreachable.clear()
  getGegenstand.mockImplementation((async (_gp: string, ityp: string) => {
    if (ityp === 'ME') return me
    if (ityp === 'A' && antrag) return antrag
    if (rvFails) throw new Error('Parlament: fetch failed')
    return rv
  }) as never)
  antrag = null
  requireDraft.mockResolvedValue({ active: false } as never)
  routePathsWithin.mockResolvedValue(routes({}) as never)
  getRisMapForGp.mockResolvedValue(RIS_MAP as never)
  getBgblDocument.mockResolvedValue(BGBL_DOCUMENT)
  fetchDocument.mockImplementation(async (url: string) => {
    if (unreachable.has(url)) throw new Error(`timeout: ${url}`)
    return '<html><body></body></html>'
  })
})

afterEach(() => {
  vi.clearAllMocks()
})

const stored = () => nitroCacheKeys().filter((k) => k.startsWith('law-diff:'))
const stationIds = (diff: Awaited<ReturnType<typeof getLawDiff>>) => diff.stations.map((s) => s.id)

describe('the Kundmachung does not arrive', () => {
  it('rv→bgbl: the comparison against it throws — never „bisher nicht kundgemacht"', async () => {
    getBgblDocument.mockImplementation(timeout)
    await expect(getLawDiff('XXVIII', 1, 'rv', 'bgbl')).rejects.toThrow('timeout')
    expect(stored()).toEqual([])

    getBgblDocument.mockResolvedValue(BGBL_DOCUMENT)
    const after = await getLawDiff('XXVIII', 1, 'rv', 'bgbl')
    expect(after.unavailableReason).not.toBe(NOT_PROMULGATED)
    expect(after.toDocument?.url).toBe(BGBL_PAGE)
    expect(stationIds(after)).toContain('bgbl')
  })

  it('me→rv: the comparison goes out without the station, and is not stored', async () => {
    getBgblDocument.mockImplementation(timeout)
    const during = await getLawDiff('XXVIII', 1, 'me', 'rv')
    expect(during.fromDocument?.url).toBe(ME_HTML)
    expect(during.toDocument?.url).toBe(RV_HTML)
    expect(stationIds(during)).not.toContain('bgbl')
    expect(stored()).toEqual([])

    getBgblDocument.mockResolvedValue(BGBL_DOCUMENT)
    const after = await getLawDiff('XXVIII', 1, 'me', 'rv')
    expect(stationIds(after)).toEqual(['me', 'rv', 'ausschuss', 'bgbl'])
    expect(stored()).toEqual(['law-diff:XXVIII-1-me-rv'])
  })

  it('a Fundstelle RIS has no text for yet is named, not denied — and kept', async () => {
    getBgblDocument.mockResolvedValue(null)
    const diff = await getLawDiff('XXVIII', 1, 'rv', 'bgbl')
    expect(diff.unavailableReason).not.toBe(NOT_PROMULGATED)
    expect(diff.unavailableReason).toMatch(/^Nicht veröffentlicht: Kundgemacht als BGBl\. I Nr\. 5\/2026/)
    expect(stored()).toEqual(['law-diff:XXVIII-1-rv-bgbl'])
  })

  it('a Vorlage without a Kundmachung is an answer, and it is kept', async () => {
    rv = { content: { ...rvDetail().content, status: { bgbllinks: [] } } }
    const first = await getLawDiff('XXVIII', 1, 'rv', 'bgbl')
    expect(first.unavailableReason).toBe(NOT_PROMULGATED)
    expect(stored()).toEqual(['law-diff:XXVIII-1-rv-bgbl'])
    await getLawDiff('XXVIII', 1, 'rv', 'bgbl')
    // The Vorlage once, not twice: the second answer is the stored one. The
    // draft's record is read before the cache on every call since 22.12.2026
    // (`draftMotionOf`, through Parliament's leaf cache).
    expect(getGegenstand.mock.calls.filter(([, ityp]) => ityp === 'I')).toHaveLength(1)
  })
})

describe('the RIS map does not load, for a draft Parliament has only as a PDF', () => {
  it('throws — never „im RIS nicht veröffentlicht" — and the next call reads the RIS text', async () => {
    me = meDetail({ pdfOnly: true })
    getRisMapForGp.mockImplementation(timeout)
    await expect(getLawDiff('XXVIII', 1, 'me', 'rv')).rejects.toThrow('timeout')
    expect(stored()).toEqual([])

    getRisMapForGp.mockResolvedValue(RIS_MAP as never)
    const after = await getLawDiff('XXVIII', 1, 'me', 'rv')
    expect(after.unavailableReason).not.toBe(NOT_IN_RIS)
    expect(after.fromDocument).toEqual({ label: 'Ministerialentwurf, Gesetzestext (RIS)', url: 'https://www.ris.bka.gv.at/r' })
    expect(after.fromSource).toBe('ris')
  })
})

describe('the Vorlage\'s record does not arrive', () => {
  it('throws instead of comparing with `bundled` unknown, and the next call reads the bundling', async () => {
    rv = rvDetail({ bundled: true })
    rvFails = true
    await expect(getLawDiff('XXVIII', 1, 'rv', 'ausschuss')).rejects.toThrow('Parlament')
    expect(stored()).toEqual([])

    rvFails = false
    const after = await getLawDiff('XXVIII', 1, 'rv', 'ausschuss')
    expect(after.bundledWithOtherDrafts).toBe(true)
    expect(after.otherDrafts).toEqual([{ gp: 'XXVIII', inr: 2 }])
  })
})

describe('the draft\'s own text does not arrive, where a later pair is cut to it', () => {
  it('throws instead of comparing the whole Sammelgesetz as „nicht trennbar"', async () => {
    rv = rvDetail({ bundled: true })
    // Two later texts that parse: a pair with an unreadable side is refused
    // before the draft is read at all.
    fetchDocument.mockImplementation(async (url: string) => {
      if (unreachable.has(url)) throw new Error(`timeout: ${url}`)
      return url === RV_HTML || url === AUSSCHUSS_HTML ? LAW : '<html><body></body></html>'
    })
    unreachable.add(ME_HTML)
    await expect(getLawDiff('XXVIII', 1, 'rv', 'ausschuss')).rejects.toThrow('timeout')
    expect(stored()).toEqual([])

    unreachable.clear()
    await getLawDiff('XXVIII', 1, 'rv', 'ausschuss')
    expect(fetchDocument).toHaveBeenCalledWith(ME_HTML)
    expect(stored()).toEqual(['law-diff:XXVIII-1-rv-ausschuss'])
  })
})

describe('one text parses into no § (19.11.2026)', () => {
  it('names the text that could not be read, instead of showing the other whole as „neu"', async () => {
    fetchDocument.mockImplementation(async (url: string) => (url === RV_HTML ? LAW : '<html><body><p>§ 1. Ohne Klassen.</p></body></html>'))
    const diff = await getLawDiff('XXVIII', 1, 'me', 'rv')
    expect(diff.available).toBe(false)
    expect(diff.units).toEqual([])
    expect(diff.unavailableReason).toBe('Nicht lesbar: Der Gesetzestext des Entwurfs ließ sich nicht in Paragraphen gliedern.')
  })

  it('the same for the later text, and the old sentence where neither is readable', async () => {
    fetchDocument.mockImplementation(async (url: string) => (url === ME_HTML ? LAW : '<html><body></body></html>'))
    expect((await getLawDiff('XXVIII', 1, 'me', 'rv')).unavailableReason).toBe('Nicht lesbar: Der Gesetzestext der Regierungsvorlage ließ sich nicht in Paragraphen gliedern.')
    clearNitroCache()
    fetchDocument.mockImplementation(async () => '<html><body></body></html>')
    expect((await getLawDiff('XXVIII', 1, 'me', 'rv')).unavailableReason).toBe('Nicht lesbar: Der Gesetzestext ließ sich nicht in Paragraphen gliedern.')
  })
})

/*
 * An Antrag's record that lists no versions of its text (7/A XXVII and every
 * GP-XXVII Antrag up to 1614/A, measured 19.12.2026): the committee's and
 * the plenary's station say so, never that no changed text was published.
 */
describe('an Antrag whose record lists no versions of its text', () => {
  const ANTRAG_HTML = 'https://www.parlament.gv.at/dokument/XXVII/A/7/antrag.html'
  const antragRecord = (statements: unknown, promulgated = true) => ({
    content: {
      documents: [{ title: 'Gesetzestext (Arbeitsdokument ParlDion)', documents: [{ link: ANTRAG_HTML, type: 'HTML' }] }],
      doktyp: 'A',
      statements,
      ...(promulgated ? { status: { bgbllinks: [{ title: 'BGBl. I Nr. 5/2026', link: BGBL_PAGE }] } } : {}),
    },
  })
  const UNLISTED = 'Nicht veröffentlicht: Die Fassungen des Gesetzestexts nach Ausschuss und Nationalrat führt das Parlament zu diesem Antrag nicht. Ob der Ausschuss den Text geändert hat, steht in seinem Bericht.'

  it('says the list is missing, for the committee and the plenary', async () => {
    rv = antragRecord(null) as never
    const root = { gp: 'XXVII', ityp: 'A' as const, inr: 7 }
    expect((await getRootLawDiff(root, 'antrag', 'ausschuss')).unavailableReason).toBe(UNLISTED)
    expect((await getRootLawDiff(root, 'antrag', 'plenum')).unavailableReason).toBe(UNLISTED)
  })

  it('says nothing of the list before the law is promulgated', async () => {
    rv = antragRecord(null, false) as never
    const reason = (await getRootLawDiff({ gp: 'XXVII', ityp: 'A', inr: 9 }, 'antrag', 'ausschuss')).unavailableReason
    expect(reason).toBe('Der Ausschuss hat keine geänderte Fassung des Gesetzestexts veröffentlicht.')
  })

  it('keeps the plain sentence where the list is there and names no committee\'s text', async () => {
    rv = antragRecord({ documents: [{ title: 'Gesetzestext (Arbeitsdokument ParlDion)', documents: [{ link: ANTRAG_HTML, type: 'HTML' }] }] }) as never
    const reason = (await getRootLawDiff({ gp: 'XXVII', ityp: 'A', inr: 8 }, 'antrag', 'ausschuss')).unavailableReason
    expect(reason).toBe('Der Ausschuss hat keine geänderte Fassung des Gesetzestexts veröffentlicht.')
  })
})

/*
 * A law RIS names while the item's record at Parliament links none
 * (22.12.2026; 368 d.B. XXVII: BGBl. I Nr. 111/2020): the comparison asks
 * RIS by the item's exact key, as the item's page does, instead of saying
 * „bisher nicht kundgemacht" of a law.
 */
describe('a committee\'s motion whose record links no Kundmachung', () => {
  const BUA_HTML = 'https://www.parlament.gv.at/dokument/XXVII/I/368/bua.html'
  const record = (status: Record<string, unknown>) => ({
    content: {
      doktyp: 'BUA',
      einlangen: '2020-09-21T00:00:00',
      documents: [{ title: 'Gesetzestext', documents: [{ link: BUA_HTML, type: 'HTML' }] }],
      statements: { documents: [{ title: 'Gesetzestext', documents: [{ link: BUA_HTML, type: 'HTML' }] }] },
      status,
    },
  })
  const root = { gp: 'XXVII', ityp: 'I' as const, inr: 368 }

  it('reads the law RIS files under its report', async () => {
    rv = record({ number: 5, bgbllinks: [] }) as never
    findBgblIForItem.mockResolvedValueOnce({ number: 'Bundesgesetzblatt I Nr. 111/2020', datum: '2020-10-02', url: BGBL_PAGE, named: ['Bundesgesetzblatt I Nr. 111/2020'] })
    const diff = await getRootLawDiff(root, 'rv', 'bgbl')
    expect(diff.stations.map((s) => s.id)).toContain('bgbl')
    expect(diff.unavailableReason ?? null).not.toBe('Dieser Ausschussantrag ist bisher nicht als Gesetz kundgemacht worden.')
    expect(findBgblIForItem).toHaveBeenCalledWith('XXVII', { ityp: 'I', inr: 368, committeeMotion: true }, '2020-09-21')
    expect(getBgblDocument).toHaveBeenCalledWith('Bundesgesetzblatt I Nr. 111/2020')
  })

  it('asks nothing before a Beschluss, and says „bisher nicht kundgemacht" where RIS names none', async () => {
    rv = record({ number: 2, bgbllinks: [] }) as never
    const open = await getRootLawDiff({ ...root, inr: 369 }, 'rv', 'bgbl')
    expect(findBgblIForItem).not.toHaveBeenCalled()
    expect(open.unavailableReason).toBe('Dieser Ausschussantrag ist bisher nicht als Gesetz kundgemacht worden.')
    rv = record({ number: 5, bgbllinks: [] }) as never
    const none = await getRootLawDiff({ ...root, inr: 370 }, 'rv', 'bgbl')
    expect(findBgblIForItem).toHaveBeenCalledTimes(1)
    expect(none.unavailableReason).toBe('Dieser Ausschussantrag ist bisher nicht als Gesetz kundgemacht worden.')
  })

  it('throws where RIS does not answer, for the pair against the law, never „bisher nicht kundgemacht"', async () => {
    rv = record({ number: 5, bgbllinks: [] }) as never
    findBgblIForItem.mockImplementationOnce(timeout)
    await expect(getRootLawDiff({ ...root, inr: 371 }, 'rv', 'bgbl')).rejects.toThrow()
  })

  /*
   * Parliament's link held against RIS (22.12.2026): 3654/A XXVII links
   * the AVRAG (BGBl. I Nr. 162/2022) while RIS names the Antrag on the
   * Nachtschwerarbeitsgesetz (162/2023), and the comparison counted the
   * AVRAG's §§ as „neu".
   */
  const linked = () => record({ number: 5, bgbllinks: [{ title: 'BGBl. I Nr. 5/2026', link: BGBL_PAGE }] }) as never
  const risNames = (...named: string[]) => findBgblIForItem.mockResolvedValueOnce({ number: named[0]!, datum: '2026-01-10', url: BGBL_PAGE, named })

  it('keeps Parliament\'s link where RIS names the item on that law too', async () => {
    rv = linked()
    risNames('Bundesgesetzblatt I Nr. 4/2026', 'Bundesgesetzblatt I Nr. 5/2026')
    await getRootLawDiff({ ...root, inr: 372 }, 'rv', 'bgbl')
    expect(getBgblDocument).toHaveBeenCalledWith('BGBl. I Nr. 5/2026')
  })

  it('reads RIS\'s law where RIS names the item on other laws only', async () => {
    rv = linked()
    risNames('Bundesgesetzblatt I Nr. 9/2026')
    await getRootLawDiff({ ...root, inr: 373 }, 'rv', 'bgbl')
    expect(getBgblDocument).toHaveBeenCalledWith('Bundesgesetzblatt I Nr. 9/2026')
    expect(getBgblDocument).not.toHaveBeenCalledWith('BGBl. I Nr. 5/2026')
  })

  it('keeps Parliament\'s link where RIS names nothing, and stores that', async () => {
    rv = linked()
    await getRootLawDiff({ ...root, inr: 374 }, 'rv', 'bgbl')
    expect(getBgblDocument).toHaveBeenLastCalledWith('BGBl. I Nr. 5/2026')
    expect(stored()).toHaveLength(1)
  })

  it('compares Parliament\'s link where RIS does not answer the check, and does not store it', async () => {
    rv = linked()
    findBgblIForItem.mockImplementationOnce(timeout)
    await getRootLawDiff({ ...root, inr: 375 }, 'rv', 'bgbl')
    expect(getBgblDocument).toHaveBeenLastCalledWith('BGBl. I Nr. 5/2026')
    expect(stored()).toEqual([])
  })
})

/**
 * A draft without a Vorlage whose text an Initiativantrag carried whole
 * (22.12.2026, `draftMotion.ts`): the Antrag's record stands where the
 * Vorlage's would, on the draft's own root.
 */
describe('a draft an Initiativantrag carries whole', () => {
  beforeEach(() => {
    me = meWithoutRv()
    antrag = antragDetail()
    routePathsWithin.mockResolvedValue(routes({ 1: motionPath(0.9) }) as never)
    fetchDocument.mockResolvedValue(LAW)
  })

  it('compares the draft with the Antrag, and reads Parliament\'s versions and the Kundmachung off the Antrag', async () => {
    const d = await getLawDiff('XXVIII', 1, 'me', 'antrag')
    expect(d.available).toBe(true)
    expect(d.stations.map((s) => s.id)).toEqual(['me', 'antrag', 'ausschuss', 'bgbl'])
    expect(d.toDocument?.url).toBe(ANTRAG_HTML)
    expect(d).toMatchObject({ bundledWithOtherDrafts: false, bundledByWording: false, otherDrafts: [] })
    expect((await getLawDiff('XXVIII', 1, 'me', 'bgbl')).toDocument?.url).toBe(BGBL_PAGE)
    expect((await getLawDiff('XXVIII', 1, 'antrag', 'ausschuss')).available).toBe(true)
  })

  /* Neither the Antrag's record, an Einspruch nor RIS's key names the
   * Kundmachung: the route proved it (RIS's record of the law names the
   * motion), and the page shows it — never „nicht kundgemacht" under it. */
  it('compares with the Kundmachung the route proved where nothing else names it', async () => {
    antrag = { content: { ...antragDetail().content, status: { bgbllinks: [] } } }
    const d = await getLawDiff('XXVIII', 1, 'me', 'bgbl')
    expect(d.unavailableReason ?? '').not.toMatch(/kundgemacht/)
    expect(stationIds(d)).toContain('bgbl')
    expect(d.toDocument?.url).toBe(BGBL_PAGE)
    expect(getBgblDocument).toHaveBeenCalledWith('Bundesgesetzblatt I Nr. 5/2026')
  })

  it('keys its pairs by the motion, so a pair read before the motion was known is never served', async () => {
    await getLawDiff('XXVIII', 1, 'me', 'bgbl')
    expect(stored()).toEqual([expect.stringMatching(/XXVIII-1-me-bgbl-A50$/)])
  })

  /* The bundle is ours, by wording: the page must not say Parliament links the drafts. */
  it('bundles by wording where the Antrag carries other drafts whole too', async () => {
    routePathsWithin.mockResolvedValue(routes({ 1: motionPath(0.9), 2: motionPath(0.8), 3: motionPath(0.2) }) as never)
    const d = await getLawDiff('XXVIII', 1, 'me', 'antrag')
    expect(d).toMatchObject({ bundledWithOtherDrafts: true, bundledByWording: true, otherDrafts: [{ gp: 'XXVIII', inr: 2 }] })
    expect(stored()).toEqual([expect.stringMatching(/-A50\+2$/)])
  })

  it('says why a committee\'s motion is not compared with the draft', async () => {
    routePathsWithin.mockResolvedValue(routes({ 1: motionPath(0.9, 'ausschussantrag') }) as never)
    expect((await getLawDiff('XXVIII', 1, 'me', 'antrag')).unavailableReason).toBe(COMMITTEE_MOTION_NOT_COMPARED_DE)
  })

  it('follows no motion for a partial match, a running Frist, or a draft with a Vorlage', async () => {
    routePathsWithin.mockResolvedValue(routes({ 1: motionPath(0.3) }) as never)
    expect((await getLawDiff('XXVIII', 1, 'me', 'bgbl')).stations.map((s) => s.id)).toEqual(['me'])
    clearNitroCache()
    routePathsWithin.mockResolvedValue(routes({ 1: motionPath(0.9) }) as never)
    requireDraft.mockResolvedValue({ active: true } as never)
    expect((await getLawDiff('XXVIII', 1, 'me', 'bgbl')).stations.map((s) => s.id)).toEqual(['me'])
    clearNitroCache()
    requireDraft.mockResolvedValue({ active: false } as never)
    me = meDetail()
    getGegenstand.mockClear()
    await getLawDiff('XXVIII', 1, 'me', 'rv')
    expect(getGegenstand.mock.calls.some(([, ityp]) => ityp === 'A')).toBe(false)
  })
})

/* The draft endpoints accept `antrag` only for such a draft, and resolve its motion once (`readDraftLawStationPair`). */
describe('readDraftLawStationPair', () => {
  const event = (von: string, bis: string) => ({ __params: {}, __query: { von, bis } }) satisfies FakeEvent as unknown as H3Event
  const stationsOf = async (von: string, bis: string) => readDraftLawStationPair(event(von, bis), 'XXVIII', 1)

  it('reads no list row and no record for a draft the complete routes name no motion for', async () => {
    expect(await stationsOf('me', 'rv')).toEqual({ from: 'me', to: 'rv', motion: null })
    expect(requireDraft).not.toHaveBeenCalled()
    expect(getGegenstand).not.toHaveBeenCalled()
  })

  it('accepts `antrag` for a draft an Initiativantrag carries whole, and for no other', async () => {
    me = meWithoutRv()
    await expect(stationsOf('me', 'antrag')).rejects.toMatchObject({ statusCode: 400 })
    routePathsWithin.mockResolvedValue(routes({ 1: motionPath(0.9) }) as never)
    expect(await stationsOf('me', 'antrag')).toMatchObject({ from: 'me', to: 'antrag', motion: { kind: 'initiativantrag', inr: 50 } })
    me = meDetail()
    await expect(stationsOf('me', 'antrag')).rejects.toMatchObject({ statusCode: 400 })
  })

  /* A committee's motion is not compared on the draft's root (`motionComparedOnDraftRoot`). */
  it('refuses `antrag` for a draft a committee\'s motion carries, and still hands the motion on', async () => {
    me = meWithoutRv()
    routePathsWithin.mockResolvedValue(routes({ 1: motionPath(0.9, 'ausschussantrag') }) as never)
    await expect(stationsOf('me', 'antrag')).rejects.toMatchObject({ statusCode: 400 })
    expect((await stationsOf('me', 'bgbl')).motion).toMatchObject({ kind: 'ausschussantrag', inr: 60 })
  })

  /* Past its budget the routes are the table with its reach: a closed draft
   * without a Vorlage they name nothing for may have a motion yet. „None"
   * would refuse `antrag` with a 400 and cache the pair without the motion. */
  it('says „not available right now" where incomplete routes cannot prove a draft has no motion', async () => {
    me = meWithoutRv()
    routePathsWithin.mockResolvedValue({ ...routes({}), checkedThrough: '2026-01-01' } as never)
    await expect(stationsOf('me', 'antrag')).rejects.toMatchObject({ statusCode: 503 })
    await expect(getLawDiff('XXVIII', 1, 'me', 'bgbl')).rejects.toMatchObject({ statusCode: 503 })
    expect(stored()).toEqual([])
    // A draft with a Vorlage, or one still in its Frist, needs no proof.
    me = meDetail()
    expect((await stationsOf('me', 'rv')).motion).toBeNull()
    me = meWithoutRv()
    requireDraft.mockResolvedValue({ active: true } as never)
    expect((await stationsOf('me', 'rv')).motion).toBeNull()
  })
})

/* The Kundmachung „Geltende Fassung" lists the laws of (`geltende-fassung.get.ts`). */
describe('motionBgblNumberOf', () => {
  it('takes the motion\'s own link, and the route\'s where its record names none or does not answer', async () => {
    me = meWithoutRv()
    antrag = antragDetail()
    routePathsWithin.mockResolvedValue(routes({ 1: motionPath(0.9) }) as never)
    const motion = (await draftMotionOf('XXVIII', 1))!
    expect(await motionBgblNumberOf('XXVIII', motion)).toMatch(/5\/2026/)
    antrag = { content: { ...antragDetail().content, status: { bgbllinks: [] } } }
    expect(await motionBgblNumberOf('XXVIII', motion)).toBe('Bundesgesetzblatt I Nr. 5/2026')
  })
})
