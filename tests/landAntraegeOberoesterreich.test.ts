/**
 * Oberösterreich's Initiativanträge (19.12.2026), on the Landtag's pages
 * saved that day (`tests/fixtures/landtag-antraege/ooe/`). The record pages
 * have the „Einbringer" line emptied: it names deputies, which no file of
 * the monitor lists per motion (`docs/decisions/legal.md`).
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { LandLawRoute } from '../shared/types'
import { LandEntryError, LandSourceError } from '../server/utils/laender/gate'
import {
  OOE_LIS_START,
  ooeAntragListUrl,
  ooeAntragPageUrl,
  ooeAntragReader,
  ooeLawTitle,
  ooeOutcomeState,
  ooeRecordState,
  parseOoeAntragList,
  parseOoeAntragPage,
  parseOoeLisStart,
} from '../server/utils/laender/antraege/oberoesterreich'
import { parseOoeDetail } from '../server/utils/laender/oberoesterreich'

const OOE_PAGE = 'https://www2.land-oberoesterreich.gv.at/internetltgbeilagen/Beilage.jsp'

const fixture = (name: string) => readFileSync(new URL(`./fixtures/landtag-antraege/ooe/${name}-2026-12-19.html`, import.meta.url), 'utf8')
const LIS = 'https://www2.land-oberoesterreich.gv.at/internetltgbeilagen/'
const NO_LAW = { decidedAt: '', date: '' }

describe('Oberösterreich: the search\'s periods and years', () => {
  it('reads every period with its dates and its Beilagenjahre', () => {
    const periods = parseOoeLisStart(fixture('start'))
    expect(periods.map((p) => p.gp)).toEqual(['XXIX', 'XXVIII', 'XXVII', 'XXVI', 'XXV'])
    expect(periods[0]).toEqual({ gp: 'XXIX', label: 'XXIX. GP', from: '2021-10-23', to: null, years: [2021, 2022, 2023, 2024, 2025, 2026] })
    expect(periods[1]).toMatchObject({ from: '2015-10-23', to: '2021-10-22', years: [2015, 2016, 2017, 2018, 2019, 2020, 2021] })
  })
  it('refuses the site\'s error page', () => {
    expect(() => parseOoeLisStart(fixture('fehlerseite'))).toThrow(LandSourceError)
  })
})

describe('Oberösterreich: a year\'s list of Initiativanträge', () => {
  it('reads every row of each year of XXIX: 641, the period\'s total', () => {
    const counts = [2021, 2022, 2023, 2024, 2025, 2026].map((y) => parseOoeAntragList(fixture(`ia-xxix-${y}`), { gp: 'XXIX', year: y }).length)
    expect(counts).toEqual([40, 134, 135, 123, 100, 109])
    expect(counts.reduce((a, b) => a + b)).toBe(641)
  })
  it('keeps the motions that carry a draft law: 46 of 641', () => {
    const rows = [2021, 2022, 2023, 2024, 2025, 2026].flatMap((y) => parseOoeAntragList(fixture(`ia-xxix-${y}`), { gp: 'XXIX', year: y }))
    const laws = rows.filter((r) => ooeLawTitle(r.subject))
    expect(laws).toHaveLength(46)
    expect(rows.find((r) => r.nummer === '986')).toEqual({
      nummer: '986',
      jahr: '2024',
      subject: 'Initiativantrag betreffend ein Landesgesetz, mit dem das Oö. Raumordnungsgesetz 1994 und die Oö. Bauordnung 1994 geändert werden',
    })
  })
  it('refuses a list cut short by the pager, the error page, and the answer to another query', () => {
    // A whole period in one search: 500 rows of 672.
    expect(() => parseOoeAntragList(fixture('ia-xxviii-ganze-periode'), { gp: 'XXVIII', year: 2018 })).toThrow(LandSourceError)
    expect(() => parseOoeAntragList(fixture('fehlerseite'), { gp: 'XXIX', year: 2024 })).toThrow(/Fehlerseite/)
    expect(() => parseOoeAntragList(fixture('ia-xxix-2024'), { gp: 'XXIX', year: 2025 })).toThrow(/andere Abfrage/)
    // The „Fraktionen" filter, which finds no Initiativantrag for any Klub: no year asked, so not a year's list.
    expect(() => parseOoeAntragList(fixture('ia-xxix-fraktion-neos'), { gp: 'XXIX', year: 2024 })).toThrow(/andere Abfrage/)
  })
  it('refuses a row it cannot read as an entry, not as the list', () => {
    const broken = fixture('ia-xxix-2021').replace('<td data-label="Art">IA</td>', '<td data-label="Art"></td>')
    const err = (() => {
      try {
        parseOoeAntragList(broken, { gp: 'XXIX', year: 2021 })
      } catch (e) {
        return e
      }
    })()
    expect(err).toBeInstanceOf(LandEntryError)
  })
})

describe('Oberösterreich: which motion carries a draft law', () => {
  it('takes the law\'s title out of the Gegenstand', () => {
    expect(ooeLawTitle('Initiativantrag betreffend das Landesgesetz, mit dem das Oö. Landes-Verfassungsgesetz geändert wird')).toBe('Landesgesetz, mit dem das Oö. Landes-Verfassungsgesetz geändert wird')
    expect(ooeLawTitle('Initiativantrag betreffend ein Landesgesetz über die Sicherstellung von Unterbringungsmöglichkeiten')).toBe('Landesgesetz über die Sicherstellung von Unterbringungsmöglichkeiten')
    expect(ooeLawTitle('Initiativantrag betreffend Landesgesetz, mit dem das Oö. Landesumlagegesetz 2008 geändert wird')).toBe('Landesgesetz, mit dem das Oö. Landesumlagegesetz 2008 geändert wird')
  })
  it('keeps no motion that asks for a law without carrying one', () => {
    expect(ooeLawTitle('Initiativantrag betreffend gesetzliche Verankerung des Heizkostenzuschusses')).toBeNull()
    expect(ooeLawTitle('Initiativantrag betreffend ein Berufsgesetz für Soziale Arbeit, das Sozialarbeit und Sozialpädagogik umfasst')).toBeNull()
    expect(ooeLawTitle('Initiativantrag betreffend Änderung des Oö. Landwirtschaftskammergesetzes')).toBeNull()
    expect(ooeLawTitle('Initiativantrag betreffend die sofortige Aufhebung des Bundesgesetzes über die Impfpflicht gegen COVID-19')).toBeNull()
  })
})

describe('Oberösterreich: a motion\'s page and its state', () => {
  it('reads the page that links the law\'s record', () => {
    const url = ooeAntragPageUrl('XXIX', '2024', '986')
    expect(parseOoeAntragPage(fixture('antrag-986-2024'), url, { nummer: '986', jahr: '2024' })).toEqual({
      period: 'XXIX. GP',
      date: '2024-11-14',
      textUrl: `${LIS}Beilage%20986/2024%20-%20Initiativantrag.pdf?id=21227&n=986&j=2024`,
      recordUrl: `${LIS}InternetLtgBeilagenAnzeige2020.jsp?jahr=2024&nummer=986&gp=XXIX`,
      outcome: null,
    })
  })
  it('reads the committee\'s outcome where the page says it', () => {
    const page = parseOoeAntragPage(fixture('antrag-1502-2026'), ooeAntragPageUrl('XXIX', '2026', '1502'), { nummer: '1502', jahr: '2026' })
    expect(page.recordUrl).toBeNull()
    expect(ooeOutcomeState(page.outcome!)).toEqual({
      state: 'rejected',
      stateLabel: 'In der Sitzung des Ausschusses am 19. November 2026 mit Stimmenmehrheit (mit den Stimmen der ÖVP-, der FPÖ-, der SPÖ-Fraktion, der Fraktion der Grünen und der NEOS-Fraktion) abgelehnt.',
      stateDate: '2026-11-19',
    })
    const reported = parseOoeAntragPage(fixture('antrag-1500-2026'), ooeAntragPageUrl('XXIX', '2026', '1500'), { nummer: '1500', jahr: '2026' })
    expect(ooeOutcomeState(reported.outcome!)).toEqual({
      state: 'committee',
      stateLabel: 'In der Sitzung des Ausschusses am 19. November 2026 mit Ausschussbericht Nr. 1515/2026 erledigt.',
      stateDate: '2026-11-19',
    })
    expect(ooeOutcomeState('In der Sitzung des Ausschusses am 3. März 2026 vertagt.').state).toBe('unknown')
  })
  it('refuses a page for another number, and one the Landtag cannot load', () => {
    expect(() => parseOoeAntragPage(fixture('antrag-986-2024'), '', { nummer: '985', jahr: '2024' })).toThrow(LandEntryError)
    expect(() => parseOoeAntragPage(fixture('verfahren-1502-2026'), '', { nummer: '1502', jahr: '2026' })).toThrow(LandEntryError)
    expect(() => parseOoeAntragPage(fixture('fehlerseite'), '', { nummer: '1502', jahr: '2026' })).toThrow(LandSourceError)
  })
  it('reads the state from the law\'s record', () => {
    const state = (name: string) => ooeRecordState(parseOoeDetail(fixture(name), OOE_PAGE)!.procedure)
    expect(state('verfahren-986-2024')).toEqual({ state: 'promulgated', stateLabel: 'Kundmachung im Landesgesetzblatt LGBl. Nr. 14/2025', stateDate: '2025-02-13', lgbl: { number: 14, year: 2025 } })
    expect(state('verfahren-1225-2025')).toMatchObject({ state: 'promulgated', stateDate: '2025-12-18', lgbl: { number: 99, year: 2025 } })
    expect(state('verfahren-271-2022')).toMatchObject({ state: 'promulgated', lgbl: { number: 69, year: 2022 } })
    expect(state('verfahren-601-2023')).toEqual({ state: 'rejected', stateLabel: 'Gesetzesantrag im Ausschuss abgelehnt', stateDate: '2023-09-21', lgbl: null })
    expect(state('verfahren-690-2023')).toMatchObject({ state: 'rejected', stateDate: '2023-11-22' })
  })
  it('takes a Zusatzantrag\'s outcome for its own, never the motion\'s', () => {
    // 1225/2025's record up to „Antrag angenommen", and a Zusatzantrag turned down after it.
    const steps = parseOoeDetail(fixture('verfahren-1225-2025'), OOE_PAGE)!.procedure
    const passed = steps.findIndex((s) => /^Antrag angenommen\b/.test(s.label))
    expect(passed).toBeGreaterThan(0)
    const record = [...steps.slice(0, passed + 1), { label: 'Zusatzantrag abgelehnt', date: steps[passed]!.date, url: null }]
    expect(ooeRecordState(record)).toMatchObject({ state: 'decided', stateLabel: steps[passed]!.label })
    const amended = [...steps.slice(0, passed), { label: 'Abänderungsantrag zurückgezogen', date: steps[passed]!.date, url: null }, steps[passed]!]
    expect(ooeRecordState(amended).state).toBe('decided')
  })
  it('says what it does not know instead of guessing', () => {
    const step = (label: string, date = '2026-01-01') => ({ label, date, url: null })
    expect(ooeRecordState([step('Einlangen Initiativantrag Beilage 1/2026'), step('Zuweisung an Verfassungsausschuss')]).state).toBe('open')
    expect(ooeRecordState([step('Einlangen Initiativantrag Beilage 1/2026'), step('Ausschussbericht Beilage 9/2026'), step('Auf Tagesordnung der 3. Sitzung')]).state).toBe('committee')
    expect(ooeRecordState([step('Einlangen Initiativantrag Beilage 1/2026'), step('Rückverweisung an den Ausschuss')])).toMatchObject({ state: 'unknown', stateLabel: 'Rückverweisung an den Ausschuss' })
  })
})

describe('Oberösterreich: the reader', () => {
  /** The lists cut down to the motions whose pages were saved, and to rows that carry no law (one per year at least). */
  const KEEP = new Set(['986/2024', '985/2024', '1502/2026', '1500/2026', '1437/2026', '1404/2026', '1387/2026', '1532/2026', '92/2021', '410/2022', '724/2023', '1262/2025'])
  const trimmed = (html: string) => html.replace(/<tr id="suchergebnisrow\d+"[\s\S]*?<\/tr>\n?/g, (row) => {
    const n = /data-label="Blg\.-\/Dokumentnr\.">([^<]*)/.exec(row)?.[1]?.replace('&#x2f;', '/')
    return n && KEEP.has(n) ? row : ''
  })
  const pages = new Map<string, string>([
    [OOE_LIS_START, fixture('start')],
    ...[2021, 2022, 2023, 2024, 2025, 2026].map((y) => [ooeAntragListUrl('XXIX', y), trimmed(fixture(`ia-xxix-${y}`))] as [string, string]),
    ...['986-2024', '1502-2026', '1500-2026', '1437-2026', '1404-2026', '1387-2026'].map((k) => {
      const [n, j] = k.split('-')
      return [ooeAntragPageUrl('XXIX', j!, n!), fixture(`antrag-${k}`)] as [string, string]
    }),
    [`${LIS}InternetLtgBeilagenAnzeige2020.jsp?jahr=2024&nummer=986&gp=XXIX`, fixture('verfahren-986-2024')],
  ])
  const fetchOf = (asked: string[]) => ({
    async text(url: string) {
      asked.push(url)
      const html = pages.get(url)
      if (html === undefined) throw new Error(`not saved: ${url}`)
      return html
    },
  })

  const XXIX = { id: 29, from: '2021-10-23', to: null }
  it('reads the law motions of the period it is asked for, lists before pages', async () => {
    const asked: string[] = []
    const { items, completeFrom } = await ooeAntragReader.read(fetchOf(asked), XXIX)
    expect(completeFrom).toBeNull()
    expect(asked[0]).toBe(OOE_LIS_START)
    const firstPage = asked.findIndex((u) => u.includes('Anzeige'))
    expect(asked.slice(1, firstPage).every((u) => u.includes('Suche.jsp'))).toBe(true)
    expect(asked.slice(firstPage).some((u) => u.includes('Suche.jsp'))).toBe(false)

    expect(items.map((i) => i.id)).toEqual(['986-2024', '1502-2026', '1500-2026', '1437-2026', '1404-2026', '1387-2026'])
    expect(items[0]).toEqual({
      land: 'ooe',
      id: '986-2024',
      number: '986/2024',
      period: 'XXIX. GP',
      title: 'Landesgesetz, mit dem das Oö. Raumordnungsgesetz 1994 und die Oö. Bauordnung 1994 geändert werden',
      date: '2024-11-14',
      clubs: null,
      state: 'promulgated',
      stateLabel: 'Kundmachung im Landesgesetzblatt LGBl. Nr. 14/2025',
      stateDate: '2025-02-13',
      committee: 'Ausschuss für Standortentwicklung',
      url: `${LIS}InternetLtgBeilagenAnzeige.jsp?jahr=2024&nummer=986&gp=XXIX`,
      lgbl: { number: 14, year: 2025 },
      textUrl: `${LIS}Beilage%20986/2024%20-%20Initiativantrag.pdf?id=21227&n=986&j=2024`,
      decidedTextUrl: null,
    })
    expect(Object.fromEntries(items.map((i) => [i.number, i.state]))).toEqual({
      '986/2024': 'promulgated',
      '1502/2026': 'rejected',
      '1500/2026': 'committee',
      '1437/2026': 'rejected',
      '1404/2026': 'committee',
      '1387/2026': 'rejected',
    })
    // No deputy: the record's „Einbringer" is never read, and the page names none.
    expect(JSON.stringify(items)).not.toMatch(/LAbg|Klubob|Einbringer/)
  })
  it('asks no list for a period the form does not offer, and places an id by its year', async () => {
    const asked: string[] = []
    await expect(ooeAntragReader.read(fetchOf(asked), { id: 31, from: '2033-10-23', to: null })).rejects.toThrow(LandSourceError)
    expect(asked).toEqual([OOE_LIS_START])
    expect(ooeAntragReader.floor).toBe(29)
    expect(ooeAntragReader.periodsOfId!('986-2024')).toEqual([29])
    // A year of elections stands in two periods.
    expect(ooeAntragReader.periodsOfId!('92-2021')).toEqual([29, 28])
    expect(ooeAntragReader.periodsOfId!('xix-1-1')).toEqual([])
  })
  it('fails as „nicht abrufbar" when a list is not the list', async () => {
    pages.set(ooeAntragListUrl('XXIX', 2023), fixture('fehlerseite'))
    try {
      await expect(ooeAntragReader.read(fetchOf([]), XXIX)).rejects.toThrow(LandSourceError)
    } finally {
      pages.set(ooeAntragListUrl('XXIX', 2023), trimmed(fixture('ia-xxix-2023')))
    }
  })
})

describe('Oberösterreich: RIS\'s route to the motion', () => {
  const route = (number: string | null, url: string | null): LandLawRoute => ({ kind: 'antrag', number, url })
  it('takes number and year from the link RIS gives', () => {
    expect(ooeAntragReader.idOfRoute(route('703/2023', `${LIS}InternetLtgBeilagenAnzeige.jsp?jahr=2023&nummer=703&gp=XXIX`), NO_LAW)).toBe('703-2023')
    // RIS names „271" alone once; the link gives the year.
    expect(ooeAntragReader.idOfRoute(route('271', `${LIS}InternetLtgBeilagenAnzeige.jsp?jahr=2022&nummer=271&gp=XXIX`), NO_LAW)).toBe('271-2022')
    expect(ooeAntragReader.idOfRoute(route('395/2017', `${LIS}InternetLtgBeilagenAnzeige.jsp?jahr=2017&nummer=395&gp=XXVIII`), NO_LAW)).toBe('395-2017')
    expect(ooeAntragReader.idOfRoute(route('985/2024', null), NO_LAW)).toBe('985-2024')
  })
  it('ties nothing it would have to guess', () => {
    expect(ooeAntragReader.idOfRoute(route('271', null), NO_LAW)).toBeNull()
    expect(ooeAntragReader.idOfRoute(route('703/2023', `${LIS}InternetLtgBeilagenAnzeige.jsp?jahr=2023&nummer=704&gp=XXIX`), NO_LAW)).toBeNull()
    expect(ooeAntragReader.idOfRoute(route('703/2023', 'https://example.org/x?jahr=2023&nummer=703'), NO_LAW)).toBeNull()
    expect(ooeAntragReader.idOfRoute(route(null, null), NO_LAW)).toBeNull()
    expect(ooeAntragReader.idOfRoute({ kind: 'vorlage', number: '632/2023', url: null }, NO_LAW)).toBeNull()
  })
})
