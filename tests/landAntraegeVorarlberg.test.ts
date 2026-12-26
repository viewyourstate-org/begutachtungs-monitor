/**
 * Vorarlberg's Landtag motions (`server/utils/laender/antraege/vorarlberg.ts`)
 * on the LIS's pages as fetched once on 19.12.2026
 * (`tests/fixtures/landtag-antraege/vbg/`): the search form, every list page
 * of the 31st and 32nd periods, a search without hits, and the pages of 18
 * law motions — every one of the 32nd period. On those pages the names
 * after „Person(en)" are blanked for the fixture; the reader never reads
 * that line.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { LandLawRoute } from '../shared/types'
import { safeExternalUrl } from '../shared/utils/safeExternalUrl'
import {
  VBG_LIS_FORM,
  isVbgLawRow,
  parseVbgEntry,
  parseVbgAntragList,
  parseVbgPeriods,
  vbgAntragReader,
  vbgDay,
  vbgIdOfRoute,
  vbgKnownPeriods,
  vbgLawRows,
  vbgSearchUrl,
  type VbgListRow,
} from '../server/utils/laender/antraege/vorarlberg'
import { LandEntryError, LandSourceError } from '../server/utils/laender/gate'

const DIR = 'tests/fixtures/landtag-antraege/vbg/'
const read = (name: string) => readFileSync(`${DIR}${name}`, 'utf8')
const entryUrl = (unid: string) => `https://suche.vorarlberg.at/VLR/vlr_gov.nsf/0/${unid}?OpenDocument`
const entry = (unid: string) => parseVbgEntry(read(`${unid}.html`), entryUrl(unid))

const PAGES = { 31: [1, 101, 201, 301, 401], 32: [1, 101, 201] } as const
function rowsOf(period: 31 | 32): VbgListRow[] {
  return PAGES[period].flatMap((start) => parseVbgAntragList(read(`list-${period}-${start}.html`), start).rows)
}

/** The Bezügegesetz motion of 2025: passed, LGBl 70/2025. */
const BEZUEGE_2025 = 'E6A520E93A18E280C1258D10002B6118'

describe('Vorarlberg: the form and its periods', () => {
  const periods = parseVbgPeriods(read('form.html'))

  it('reads the periods with their dates, newest first', () => {
    expect(periods.slice(0, 2)).toEqual([
      { number: 32, label: '32. Landtagsperiode (6. November 2024 - 5. November 2029)', from: '2024-11-06', to: '2029-11-05' },
      { number: 31, label: '31. Landtagsperiode (6. November 2019 - 5. November 2024)', from: '2019-11-06', to: '2024-11-05' },
    ])
    expect(periods.find((p) => p.number === 29)).toMatchObject({ from: '2009-10-01', to: '2014-09-30' })
  })

  it('takes the periods idOfRoute knows from the calendar, which agrees with the form back to the 30th', () => {
    const known = vbgKnownPeriods()
    expect(known.map((p) => p.number).slice(0, 3)).toEqual([32, 31, 30])
    for (const k of known.filter((p) => p.number >= 30)) {
      const form = periods.find((p) => p.number === k.number)!
      expect(form.from).toBe(k.from)
      // The running period is open-ended in the calendar; the form names the end of the term.
      if (k.to !== null) expect(form.to).toBe(k.to)
    }
    expect(known[0]!.to).toBeNull()
  })

  it('follows from the 31st period and places an id by its period', () => {
    expect(vbgAntragReader.floor).toBe(31)
    expect(vbgAntragReader.periodsOfId!('32-134-2025')).toEqual([32])
    expect(vbgAntragReader.periodsOfId!('134-2025')).toEqual([])
  })

  it('builds the search the form builds', () => {
    expect(vbgSearchUrl(periods[0]!, 101)).toBe(
      'https://suche.vorarlberg.at/VLR/vlr_gov.nsf/alldocs_byDateDSC?SearchView&SearchMax=0&Count=100&Start=101&SearchWV=FALSE&SearchFuzzy=FALSE&SearchOrder=4&Query=FIELD%20fd_TypeOfDocumentTX%20Contains%20%22Selbstst%C3%A4ndiger%20Antrag%22%20AND%20FIELD%20fd_PeriodeOfParliamentTX%20Contains%20%2232.%20Landtagsperiode%20(6.%20November%202024%20-%205.%20November%202029)%22',
    )
  })
})

describe('Vorarlberg: the gate', () => {
  it('takes a page that is not the form for the source unreachable', () => {
    expect(() => parseVbgPeriods('<html>Wartungsarbeiten</html>')).toThrow(LandSourceError)
    expect(() => parseVbgPeriods('<html>Wartungsarbeiten</html>')).not.toThrow(LandEntryError)
    const broken = read('form.html').replace('<OPTION VALUE="32. Landtagsperiode (6. November 2024 - 5. November 2029)"', '<OPTION VALUE="32. Landtagsperiode (ab Herbst)"')
    expect(broken).not.toBe(read('form.html'))
    expect(() => parseVbgPeriods(broken)).toThrow(LandSourceError)
  })

  it('takes a page that is not the list for the source unreachable', () => {
    const fn = () => parseVbgAntragList('<html><body>Service Unavailable</body></html>')
    expect(fn).toThrow(LandSourceError)
    expect(fn).not.toThrow(LandEntryError)
  })

  it('counts each list page against the count the LIS names', () => {
    expect(parseVbgAntragList(read('list-32-1.html')).total).toBe(242)
    expect(rowsOf(32)).toHaveLength(242)
    expect(rowsOf(31)).toHaveLength(448)
    // A row the reader cannot read is one row short of the page.
    const html = read('list-32-201.html')
    const broken = html.replace(/<tr><td valign=top class=regfont><b>2026<\/b><\/td><td valign=top class=regfont><a href=/, '<tr><td valign=top class=regfont><b>2026</b></td><td valign=top class=regfont><a class=x href=')
    expect(() => parseVbgAntragList(broken, 201)).toThrow(LandEntryError)
    // A page cut short: fewer rows than the count promises.
    expect(() => parseVbgAntragList(html, 101)).toThrow(LandEntryError)
  })

  it('returns no rows only where the LIS says it found none', () => {
    expect(parseVbgAntragList(read('list-empty.html'))).toEqual({ total: 0, rows: [] })
    expect(() => parseVbgAntragList(read('list-empty.html').replace('Keine Dokumente gefunden', ''))).toThrow(LandEntryError)
  })

  it('takes a motion\'s page it cannot read for unreadable, and one that is no motion\'s page for unreachable', () => {
    const html = read(`${BEZUEGE_2025}.html`)
    expect(() => parseVbgEntry('<html>Fehler</html>', entryUrl(BEZUEGE_2025))).toThrow(LandSourceError)
    expect(() => parseVbgEntry('<html>Fehler</html>', entryUrl(BEZUEGE_2025))).not.toThrow(LandEntryError)
    expect(() => parseVbgEntry(html.replace(/Beilagennummer 134\/2025,/, 'Beilagennummer 134-2025,'), entryUrl(BEZUEGE_2025))).toThrow(LandEntryError)
    expect(() => parseVbgEntry(html.replace('/ Selbstständiger Antrag<br>', '/ Regierungsvorlage<br>'), entryUrl(BEZUEGE_2025))).toThrow(LandEntryError)
    expect(() => parseVbgEntry(html.replace('Eingelangt in der Landtagsdirektion 09/25/2025', 'Eingelangt in der Landtagsdirektion 13/25/2025'), entryUrl(BEZUEGE_2025))).toThrow(LandEntryError)
  })

  it('does not read a day whose two forms on the page disagree', () => {
    const html = read(`${BEZUEGE_2025}.html`)
    // A server that turned to DD/MM/YYYY: 09/25 cannot be read, 10/01 would be read as 1 October.
    const swapped = html.replace('Eingelangt in der Landtagsdirektion 09/25/2025', 'Eingelangt in der Landtagsdirektion 09/11/2025')
    expect(() => parseVbgEntry(swapped, entryUrl(BEZUEGE_2025))).toThrow(LandEntryError)
    expect(vbgDay('09/25/2025')).toBe('2025-09-25')
    expect(vbgDay('25.09.2025')).toBe('2025-09-25')
    expect(vbgDay('25/09/2025')).toBeNull()
  })
})

describe('Vorarlberg: which motions carry a draft law', () => {
  it('keeps the law motions of each period', () => {
    expect(vbgLawRows(rowsOf(31))).toHaveLength(50)
    expect(vbgLawRows(rowsOf(32)).map((r) => r.number)).toEqual([
      '104/2026', '110/2026', '170/2026', '134/2025', '153/2025', '22/2024/XXXII. GP', '13/2024/XXXII. GP',
      '29/2026', '48/2026', '60/2026', '151/2026', '94/2025', '23/2024/XXXII. GP',
    ])
  })

  it('keeps a Sammelnovelle and a Verfassungsgesetz, not a resolution or a request to the Landesregierung', () => {
    const law = (title: string, type = 'Selbstständiger Antrag') => isVbgLawRow({ title, type })
    expect(law('5. COVID-19-Sammelnovelle')).toBe(true)
    expect(law('COVID-19-Sammelnovelle')).toBe(true)
    expect(law('Verfassungsgesetz über eine Änderung der Landesverfassung')).toBe(true)
    expect(law('Gesetz mit dem das Vorarlberger Energieautonomiegesetz (VEAG) erlassen wird')).toBe(true)
    expect(law('Versammlungsgesetz konkretisieren', 'Entschließung Selbstständiger Antrag')).toBe(false)
    expect(law('Gesetz über eine Änderung des Baugesetzes', 'Entschließung Selbstständiger Antrag')).toBe(false)
    expect(law('Kinderbildungs- und Betreuungsgesetz: Zurück an den Start!')).toBe(false)
    expect(law("'Ruhe in Freiheit' - Reform des Vorarlberger Bestattungsgesetzes")).toBe(false)
  })
})

describe('Vorarlberg: a motion\'s page', () => {
  it('reads a motion that became law', () => {
    expect(entry(BEZUEGE_2025)).toEqual({
      land: 'vbg',
      id: '32-134-2025',
      number: 'Beilage 134/2025',
      period: '32. Landtagsperiode',
      title: 'Gesetz über eine Änderung des Bezügegesetzes 1998',
      date: '2025-09-25',
      clubs: ['FPÖ', 'ÖVP'],
      state: 'promulgated',
      stateLabel: 'Angenommen',
      stateDate: '2025-11-12',
      committee: null,
      url: entryUrl(BEZUEGE_2025),
      lgbl: { number: 70, year: 2025 },
      textUrl: safeExternalUrl('https://agi-imc.de/VLR/vlr_gov.nsf/0/E6A520E93A18E280C1258D10002B6118/$FILE/1342025%20Gesetz%20über%20eine%20Änderung%20des%20Bezügegesetzes%201998.pdf'),
      decidedTextUrl: null,
    })
  })

  it('reads every state the pages show, with the LIS\'s word and day', () => {
    const states = Object.fromEntries(
      [
        '071ED4A75B264430C1258DD40032AE2A', // 48/2026, rejected after the Energiepolitischer Ausschuss
        '893EBAAF9D1D0A2BC1258D3900472B7C', // 153/2025, „Angenommen - geändert"
        'D6AB6608A3E36601C1258DEF004C8AE5', // 60/2026, passed, no LGBl on the LIS yet
        'DD4533C14D6D396DC1258EAC005573DD', // 151/2026, in committee
        'ECD2B3237D0662F8C1258EC8004A4FC1', // 170/2026, just in
        'F9A2090681690A17C125853C0053B774', // 27/2020, withdrawn for 29/2020
      ].map((unid) => {
        const a = entry(unid)
        return [a.number, [a.state, a.stateLabel, a.stateDate, a.committee, a.lgbl && `${a.lgbl.number}/${a.lgbl.year}`]]
      }),
    )
    expect(states).toEqual({
      'Beilage 48/2026': ['rejected', 'Abgelehnt', '2026-05-13', 'Energiepolitischer Ausschuss', null],
      'Beilage 153/2025': ['promulgated', 'Angenommen - geändert', '2025-12-11', 'Rechtsausschuss', '11/2026'],
      'Beilage 60/2026': ['decided', 'Angenommen', '2026-06-10', 'Rechtsausschuss', null],
      'Beilage 151/2026': ['committee', 'Behandelt im Rechtsausschuss', '2026-12-09', 'Rechtsausschuss', null],
      'Beilage 170/2026': ['open', 'Eingelangt in der Landtagsdirektion', '2026-12-09', null, null],
      'Beilage 27/2020': ['withdrawn', '(teilweise) zurückgezogen', '2020-04-01', null, null],
    })
  })

  it('reads an assigned motion as open, and a status it does not know as unknown', () => {
    const inCommittee = read('DD4533C14D6D396DC1258EAC005573DD.html').replace(/<br>Behandelt im Rechtsausschuss 12\/09\/2026/, '')
    expect(parseVbgEntry(inCommittee, 'u')).toMatchObject({ state: 'open', stateLabel: 'Zugewiesen im Landtag', stateDate: '2026-11-18', committee: null })
    const adjourned = read('071ED4A75B264430C1258DD40032AE2A.html').replace('Status: Abgelehnt', 'Status: Vertagt')
    expect(parseVbgEntry(adjourned, 'u')).toMatchObject({ state: 'unknown', stateLabel: 'Vertagt' })
  })

  it('reads the Landesgesetzblatt in either spelling', () => {
    const html = read(`${BEZUEGE_2025}.html`).replace('LGBI-Nr. 70/2025', 'LGBl-Nr. 70/2025')
    expect(parseVbgEntry(html, 'u').lgbl).toEqual({ number: 70, year: 2025 })
  })

  it('carries the period in the id, for the numbers that restart with it', () => {
    expect(entry('F35448A08570A27CC1258BF00045F0C2')).toMatchObject({ id: '32-22-2024', number: 'Beilage 22/2024/XXXII. GP', date: '2024-12-11', lgbl: { number: 92, year: 2024 } })
    expect(entry('4ECF64D961A158CDC1258A380031D7F9')).toMatchObject({ id: '31-139-2023', period: '31. Landtagsperiode', lgbl: { number: 7, year: 2024 } })
  })

  it('names each Klub once, where the register prints two spellings of one', () => {
    // The four motions of the 32nd period whose line reads „VP; FPÖ; ÖVP" (134/2025, 94/2025, 22/2024, 23/2024).
    for (const unid of [BEZUEGE_2025, 'C8D917BFDD111B1BC1258C980043CB41', 'F35448A08570A27CC1258BF00045F0C2', 'B9FC7A658A2FC0C3C1258BF000460960']) {
      expect(read(`${unid}.html`)).toContain('Fraktion(en): VP; FPÖ; ÖVP')
      expect(entry(unid).clubs).toEqual(['FPÖ', 'ÖVP'])
    }
    // The 31st period's line: the Greens under the site's one name for them.
    expect(read('4ECF64D961A158CDC1258A380031D7F9.html')).toContain('Fraktion(en): VP; Die Grünen; ÖVP')
    expect(entry('4ECF64D961A158CDC1258A380031D7F9').clubs).toEqual(['GRÜNE', 'ÖVP'])
  })

  it('names the Fraktionen, never a person', () => {
    expect(entry('59CCD809DCD6B751C125875F004C5063').clubs).toEqual(['FPÖ', 'NEOS', 'SPÖ'])
    expect(entry('071ED4A75B264430C1258DD40032AE2A').clubs).toBeNull()
    for (const unid of ['59CCD809DCD6B751C125875F004C5063', BEZUEGE_2025, 'F4CF9D191C28B7FAC1258BD5005B316B']) {
      expect(read(`${unid}.html`)).toContain('Person(en):')
      expect(JSON.stringify(entry(unid))).not.toMatch(/Person|Namen für die Fixture/)
    }
  })

  it('links the PDF only where the server may follow it', () => {
    const raw = /OpenPDF\("([^"]+)"\)/.exec(read(`${BEZUEGE_2025}.html`))![1]!
    expect(new URL(raw).hostname).toBe('agi-imc.de')
    expect(entry(BEZUEGE_2025).textUrl).toBe(safeExternalUrl(raw))
  })
})

describe('Vorarlberg: the reader', () => {
  function fakeFetch() {
    const periods = parseVbgPeriods(read('form.html'))
    const pages = new Map<string, string>([[VBG_LIS_FORM, 'form.html']])
    for (const [n, starts] of Object.entries(PAGES)) {
      for (const start of starts) pages.set(vbgSearchUrl(periods.find((p) => p.number === Number(n))!, start), `list-${n}-${start}.html`)
    }
    const asked: string[] = []
    return {
      asked,
      text: async (url: string) => {
        asked.push(url)
        const unid = /\/0\/([0-9A-F]{32})\?OpenDocument$/.exec(url)?.[1]
        const file = pages.get(url) ?? (unid ? `${unid}.html` : null)
        if (!file) throw new Error(`not saved: ${url}`)
        return read(file)
      },
    }
  }

  it('reads every law motion of the 32nd period: the form, three list pages, a page per motion', async () => {
    const fetch = fakeFetch()
    const { items, completeFrom } = await vbgAntragReader.read(fetch, { id: 32, from: '2024-11-06', to: null })
    expect(completeFrom).toBeNull()
    expect(fetch.asked).toHaveLength(1 + 3 + 13)
    expect(items).toHaveLength(13)
    expect(new Set(items.map((a) => a.id)).size).toBe(13)
    expect(items.every((a) => a.period === '32. Landtagsperiode' && /^32-\d+-\d{4}$/.test(a.id))).toBe(true)
    expect(items[0]).toMatchObject({ number: 'Beilage 170/2026', date: '2026-12-09' })
    const tally: Record<string, number> = {}
    for (const a of items) tally[a.state] = (tally[a.state] ?? 0) + 1
    expect(tally).toEqual({ open: 1, committee: 1, decided: 1, promulgated: 6, rejected: 4 })
  })
})

describe('Vorarlberg: idOfRoute', () => {
  const route = (number: string | null, kind: LandLawRoute['kind'] = 'antrag'): LandLawRoute => ({ kind, number, url: null })
  const ids = (period: 31 | 32) =>
    new Set(vbgLawRows(rowsOf(period)).map((r) => { const m = /^(\d+)\/(\d{4})/.exec(r.number)!; return `${period}-${m[1]}-${m[2]}` }))

  it('ties RIS\'s „Antrag" to the motion of the period the Landtag decided in', () => {
    // Values from RIS (`/api/laender/gesetze?gp=XXVII|XXVIII`, 19.12.2026).
    expect(vbgIdOfRoute(route('134/2025'), { decidedAt: '2025-11-12', date: '2025-11-20' })).toBe('32-134-2025')
    expect(vbgIdOfRoute(route('22/2024'), { decidedAt: '2024-12-19', date: '2024-12-24' })).toBe('32-22-2024')
    expect(vbgIdOfRoute(route('76/2024'), { decidedAt: '2024-07-04', date: '2024-09-12' })).toBe('31-76-2024')
    expect(vbgIdOfRoute(route('27/2019'), { decidedAt: '2020-02-05', date: '2020-04-03' })).toBe('31-27-2019')
    expect(vbgIdOfRoute(route('67/2022'), { decidedAt: '2022-07-07', date: '2022-07-18' })).toBe('31-67-2022')
    for (const [id, p] of [['32-134-2025', 32], ['32-22-2024', 32], ['31-76-2024', 31], ['31-27-2019', 31], ['31-67-2022', 31]] as const) expect(ids(p).has(id)).toBe(true)
  })

  it('does not guess', () => {
    // RIS writes „139/2024" for the Jagdgesetz the Landtag passed on 15.11.2023 as 139/2023.
    expect(vbgIdOfRoute(route('139/2024'), { decidedAt: '2023-11-15', date: '2024-01-16' })).toBeNull()
    expect(vbgIdOfRoute(route('520', 'vorlage'), { decidedAt: '2024-01-01', date: '' })).toBeNull()
    expect(vbgIdOfRoute(route(null), { decidedAt: '2024-01-01', date: '' })).toBeNull()
    expect(vbgIdOfRoute(route('EZ 1409/1'), { decidedAt: '2024-01-01', date: '' })).toBeNull()
    // A law decided after the running period: the calendar's next period, once entered, names it.
    const calendar = { vbg: [{ id: 32, label: 'XXXII. Landtag', start: '2024-11-06' }, { id: 33, label: 'XXXIII. Landtag', start: '2029-11-06' }] }
    expect(vbgIdOfRoute(route('5/2030'), { decidedAt: '2030-03-01', date: '' }, calendar)).toBe('33-5-2030')
    expect(vbgIdOfRoute(route('5/2024'), { decidedAt: '', date: '' })).toBeNull()
  })

  it('takes the Kundmachung only where it cannot have crossed into the next period', () => {
    expect(vbgIdOfRoute(route('134/2025'), { decidedAt: '', date: '2025-11-20' })).toBe('32-134-2025')
    // Passed in July 2024, kundgemacht after the period changed: which period is not to be told.
    expect(vbgIdOfRoute(route('76/2024'), { decidedAt: '', date: '2024-11-20' })).toBeNull()
  })
})
