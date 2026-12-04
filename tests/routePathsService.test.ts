import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ANTRAG_PATHS, ANTRAG_PATHS_MEASURED } from '../shared/utils/antragPathTable'
import { GP_STARTS } from '../shared/utils/gp'

/**
 * The motion routes of a period (`server/utils/parliament/routePathsService.ts`,
 * 04.12.2026): the measured table as the floor, the live match on top for
 * the running period, and how far the search reaches — never „all matched"
 * for a match that did not finish.
 *
 * Parliament's records and documents and RIS's Bundesgesetzblatt are
 * mocked; the cache is a pass-through, so every call builds again.
 */

vi.stubGlobal('defineCachedFunction', (fn: unknown) => fn)
vi.stubGlobal('DERIVED_CACHE', '/derived')

/* A text of `n` distinct words, so two texts share exactly the runs they share by construction. */
const words = (from: number, n: number): string => Array.from({ length: n }, (_, i) => `w${from + i}`).join(' ')

const state = {
  currentGp: 'XXVIII',
  drafts: [{ gp: 'XXVIII', inr: 129, arrivedAt: '2026-06-24', deadline: '2026-08-05' }] as unknown[],
  antraege: [] as unknown[],
  items: [{ doktyp: 'BUA', inr: 684, citation: '684 d.B.', title: 'Bericht des Ausschusses', date: '2026-11-10' }] as unknown[],
  records: [] as unknown[],
  texts: { ME129: words(0, 400), I684: words(0, 300) } as Record<string, string>,
  failDrafts: false,
  /** Document keys that answer like a 404 behind `fetchDocument`, and those that time out. */
  gone: new Set<string>(),
  slow: new Set<string>(),
  /** Records by `<ityp><inr>` that answer as given, that time out, and that answer 404. */
  recordOf: {} as Record<string, Record<string, unknown>>,
  slowRecords: new Set<string>(),
  goneRecords: new Set<string>(),
}

/** The record of 610 d.B. XXVIII as Parliament answered on 05.12.2026, without its Verlauf and names. */
const report610 = JSON.parse(readFileSync(new URL('./fixtures/vorlage/XXVIII-I-610.json', import.meta.url), 'utf8')).content

vi.mock('../server/utils/parliament/drafts', () => ({
  getCurrentGp: vi.fn(async () => state.currentGp),
  getDraftsForGp: vi.fn(async () => {
    if (state.failDrafts) throw new Error('502')
    return { items: state.drafts }
  }),
  getAntraegeForGp: vi.fn(async () => state.antraege),
  getItemsForGp: vi.fn(async () => state.items),
  getGegenstand: vi.fn(async (gp: string, ityp: string, inr: number) => {
    const key = `${ityp}${inr}`
    if (state.slowRecords.has(key)) throw Object.assign(new Error('502'), { statusCode: 502, statusMessage: 'Parlament-API nicht erreichbar' })
    if (state.goneRecords.has(key)) throw Object.assign(new Error('404'), { statusCode: 404, statusMessage: 'Gegenstand nicht gefunden' })
    return {
      content: {
        gp_code: gp, ityp, inr, stages: [], documents: [{ title: 'Gesetzestext', documents: [{ type: 'HTML', link: `/${key}.html` }] }],
        ...state.recordOf[key],
      },
    }
  }),
}))
vi.mock('../server/utils/ris/bgblService', () => ({
  getBgblTeil1Year: vi.fn(async (year: number) => (year === 2026 ? state.records : [])),
}))
vi.mock('../server/utils/upstream/fetchDocument', () => ({
  fetchDocument: vi.fn(async (url: string) => {
    const key = url.replace(/^.*\/(\w+)\.html$/, '$1')
    if (state.gone.has(key)) throw Object.assign(new Error('502'), { statusMessage: 'Dokument nicht abrufbar (Status 404)' })
    if (state.slow.has(key)) throw Object.assign(new Error('502'), { statusMessage: 'Dokument nicht abrufbar' })
    return state.texts[key] ?? ''
  }),
}))

const { getRoutePaths, routePathsWithin, tableReachOf } = await import('../server/utils/parliament/routePathsService')
const { carriedAntraege } = await import('../server/utils/parliament/antraegeService')

/** A Teil-I law of XXVIII that came without a Vorlage. */
const law = (nummer: string, datum: string, over: { initiativantraege?: number[]; ausschussberichte?: number[] }) => ({
  id: nummer, teil: 'Teil1', typ: 'Bundesgesetz', gp: 'XXVIII', nummer, datum, kurztitel: null, titel: null, stelle: null,
  regierungsvorlagen: [], initiativantraege: [], ausschussberichte: [], ...over,
})

beforeEach(() => {
  state.currentGp = 'XXVIII'
  state.failDrafts = false
  state.gone = new Set()
  state.slow = new Set()
  state.recordOf = {}
  state.slowRecords = new Set()
  state.goneRecords = new Set()
  state.antraege = []
  state.records = [law('BGBl. I Nr. 108/2026', '2026-11-20', { ausschussberichte: [684] })]
})

describe('the motion routes of a period', () => {
  it('reads a closed period off the table alone, as matched whole', async () => {
    const r = await getRoutePaths('XXVII')
    expect(r.paths).toBe(ANTRAG_PATHS.XXVII)
    expect(r.checkedThrough).toBeNull()
  })

  it('adds the running period’s live match to the table, the committee’s motion with it', async () => {
    const r = await getRoutePaths('XXVIII')
    expect(r.checkedThrough).toBeNull()
    expect(r.paths[129]).toMatchObject({ route: 'ausschussantrag', motion: { citation: '684 d.B.', bgblNumber: 'Bundesgesetzblatt I Nr. 108/2026' } })
    // The table stays the floor.
    expect(r.paths[123]?.motion.citation).toBe('1162/A')
  })

  it('is not whole where RIS names a motion Parliament’s cached list does not hold yet', async () => {
    state.records.push(law('BGBl. I Nr. 110/2026', '2026-11-28', { initiativantraege: [1250] }))
    const r = await getRoutePaths('XXVIII')
    expect(r.checkedThrough).toBe(ANTRAG_PATHS_MEASURED.XXVIII)
    expect(r.paths[129]?.motion.citation).toBe('684 d.B.')
  })

  it('is whole where a report the list holds no motion for is no motion (the Bundesrechnungsabschluss)', async () => {
    state.records.push(law('BGBl. I Nr. 83/2026', '2026-09-30', { ausschussberichte: [610] }))
    state.recordOf = { I610: { ...report610, documents: [] } }
    const r = await getRoutePaths('XXVIII')
    expect(r.checkedThrough).toBeNull()
    expect(r.unreadable.motions.ausschussantrag.size).toBe(0)
    expect(r.paths[129]?.motion.citation).toBe('684 d.B.')
  })

  it('keeps the match open for a report that may be a motion: a BUA newer than the list, a kind not measured, none, another item, a timeout', async () => {
    state.records.push(law('BGBl. I Nr. 112/2026', '2026-12-01', { ausschussberichte: [720] }))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      for (const record of [{ doktyp: 'BUA' }, { doktyp: 'XYZ' }, { doktyp: null }, { doktyp: 'AUB', inr: 721 }, { doktyp: 'AUB', ityp: 'A' }, { doktyp: 'AUB', gp_code: 'XXVII' }]) {
        state.recordOf = { I720: record }
        expect((await getRoutePaths('XXVIII')).checkedThrough, JSON.stringify(record)).toBe(ANTRAG_PATHS_MEASURED.XXVIII)
      }
      state.recordOf = {}
      state.slowRecords = new Set(['I720'])
      expect((await getRoutePaths('XXVIII')).checkedThrough).toBe(ANTRAG_PATHS_MEASURED.XXVIII)
      // A kind not measured, none and another item are said in the log; a BUA newer than the list is not news.
      expect(warn.mock.calls.map(([m]) => String(m)).filter((m) => m.includes('720 d.B.'))).toHaveLength(5)
    } finally {
      warn.mockRestore()
    }
  })

  it('names a report whose record fails for good per item, and counts the match as whole', async () => {
    state.records.push(law('BGBl. I Nr. 112/2026', '2026-12-01', { ausschussberichte: [720] }))
    state.goneRecords = new Set(['I720'])
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const r = await getRoutePaths('XXVIII')
      expect(r.checkedThrough).toBeNull()
      expect([...r.unreadable.motions.ausschussantrag]).toEqual([720])
    } finally {
      warn.mockRestore()
    }
  })

  it('answers from the table with its day where the live match fails', async () => {
    state.failDrafts = true
    const r = await getRoutePaths('XXVIII')
    expect(r.paths).toBe(ANTRAG_PATHS.XXVIII)
    expect(r.checkedThrough).toBe(ANTRAG_PATHS_MEASURED.XXVIII)
  })

  it('answers from the table with its day where the budget runs out', async () => {
    vi.useFakeTimers()
    try {
      const { getDraftsForGp } = vi.mocked(await import('../server/utils/parliament/drafts'))
      getDraftsForGp.mockImplementationOnce(() => new Promise(() => {}))
      const pending = routePathsWithin('XXVIII', 2_000)
      await vi.advanceTimersByTimeAsync(2_000)
      expect((await pending).checkedThrough).toBe(ANTRAG_PATHS_MEASURED.XXVIII)
    } finally {
      vi.useRealTimers()
    }
  })

  it('names a document that fails for good per item, and counts the match as whole', async () => {
    state.drafts = [...state.drafts, { gp: 'XXVIII', inr: 140, arrivedAt: '2026-07-01', deadline: '2026-08-12' }]
    state.texts.ME140 = words(5000, 400)
    state.gone = new Set(['ME140', 'I684'])
    const r = await getRoutePaths('XXVIII')
    expect(r.checkedThrough).toBeNull()
    expect([...r.unreadable.drafts]).toEqual([140])
    expect([...r.unreadable.motions.ausschussantrag]).toEqual([684])
    expect(r.paths[129]).toBeUndefined()
    state.drafts = state.drafts.slice(0, 1)
  })

  it('keeps the match open where a document may answer next time', async () => {
    state.slow = new Set(['I684'])
    const r = await getRoutePaths('XXVIII')
    expect(r.checkedThrough).toBe(ANTRAG_PATHS_MEASURED.XXVIII)
    expect(r.unreadable.motions.ausschussantrag.size).toBe(0)
  })

  it('never reads an unfinished match as whole for a period the table has no day for', async () => {
    state.currentGp = 'XXIX'
    state.failDrafts = true
    const r = await getRoutePaths('XXIX')
    expect(r.checkedThrough).not.toBeNull()
    expect(tableReachOf('XXIX')).toBe(GP_STARTS.XXIX ?? '2004-01-01')
    expect(tableReachOf('XXVIII')).toBe(ANTRAG_PATHS_MEASURED.XXVIII)
  })
})

describe('the Anträge a draft row stands for (`carriedAntraege`)', () => {
  const routes = { paths: ANTRAG_PATHS.XXVIII!, partial: { initiativantrag: new Set<number>(), ausschussantrag: new Set<number>() }, checkedThrough: null, unreadable: { drafts: new Set<number>(), motions: { initiativantrag: new Set<number>(), ausschussantrag: new Set<number>() } } }
  it('takes an Antrag out of the list only where the station map names it on its draft’s row', () => {
    expect(carriedAntraege(routes, { 123: { motionCitation: '1162/A' } })).toEqual(new Set([1162]))
    // Matched by the routes, not yet on the (older) map: it stays a row of its own.
    expect(carriedAntraege(routes, {})).toEqual(new Set())
    expect(carriedAntraege(routes, null)).toEqual(new Set())
  })
  it('never takes out an Antrag that carries only a part of a draft (72/A)', () => {
    expect(carriedAntraege(routes, { 6: { motionCitation: '72/A' } }).has(72)).toBe(false)
  })
})
