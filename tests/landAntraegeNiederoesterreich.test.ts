/**
 * Niederösterreich's Landtag motions (`server/utils/laender/antraege/niederoesterreich.ts`)
 * on pages of the register saved 19.12.2026, each fetched once through
 * `scripts/lib/http.ts` (`harness/landtag-antraege-noe`): the eleven list
 * pages of `typ:IA AND gp:20`, the empty answer for a period that does not
 * exist, the search help as a page that is no list, and nine motions.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LandEntryError, LandSourceError } from '../server/utils/laender/gate'
import type { AntragFetch } from '../server/utils/laender/antraege/common'
import {
  noeAntragOf,
  noeAntragReader,
  noeIaSearchUrl,
  noeStateOf,
  parseNoeMotionPage,
  parseNoePeriods,
  parseNoeSearchPage,
  type NoeSearchRow,
} from '../server/utils/laender/antraege/niederoesterreich'

const fixture = (name: string) => readFileSync(new URL(`./fixtures/landtag-antraege/noe/${name}`, import.meta.url), 'utf8')
const listPages = Array.from({ length: 11 }, (_, i) => fixture(`ia-gp20-p${i + 1}.html`))
const allRows = listPages.flatMap((p) => parseNoeSearchPage(p).rows)
const rowOf = (key: string): NoeSearchRow => allRows.find((r) => r.key === key)!
const motion = (n: number) => noeAntragOf(rowOf(`XX-${n}`), parseNoeMotionPage(fixture(`item-xx-${n}.html`)))

describe('Niederösterreich: the register\'s search line', () => {
  it('asks the GET line the register links itself, never the form', () => {
    expect(noeIaSearchUrl(20)).toBe('https://noe-landtag.gv.at/gegenstaende?q=typ%3AIA%20AND%20gp%3A20')
    expect(noeIaSearchUrl(20, 2)).toBe('https://noe-landtag.gv.at/gegenstaende?q=typ%3AIA%20AND%20gp%3A20&seite=2')
    expect(noeIaSearchUrl(20, 2)).not.toMatch(/tx_parliament|cHash|[?&]id=/)
  })

  it('reads the periods from the form', () => {
    const periods = parseNoePeriods(listPages[0]!)
    expect(periods[0]).toEqual({ gp: 20, label: 'XX. GP', from: '2023-03-23', to: null })
    expect(periods.find((p) => p.gp === 19)).toEqual({ gp: 19, label: 'XIX. GP', from: '2018-03-22', to: '2023-03-23' })
    expect(periods).toHaveLength(20)
  })
})

describe('Niederösterreich: the gate', () => {
  it('reads a list page whole: count, rows, the law flag', () => {
    const p1 = parseNoeSearchPage(listPages[0]!)
    expect([p1.total, p1.page, p1.pages, p1.rows.length]).toEqual([258, 1, 11, 25])
    expect(p1.rows[0]).toEqual({
      path: '/gegenstaende/XX/XX-1182',
      key: 'XX-1182',
      title: 'NÖ Landes- und Gemeindebezügegesetz 1997, Änderung',
      number: 'Ltg.-1182/XX-2026',
      period: 'XX. GP',
      lawDraft: true,
      closed: false,
    })
    expect(parseNoeSearchPage(listPages[10]!).rows).toHaveLength(8)
  })

  it('takes the register\'s sentence for no result as an empty list, and only that', () => {
    expect(parseNoeSearchPage(fixture('ia-gp21-empty.html')).rows).toEqual([])
  })

  it('refuses a page that is not the list', () => {
    expect(() => parseNoeSearchPage(fixture('erweiterte-suche.html'))).toThrow(LandSourceError)
    expect(() => parseNoeSearchPage('<html><body>Wartungsarbeiten</body></html>')).toThrow(LandSourceError)
    expect(() => parseNoeSearchPage('<html><body>Wartungsarbeiten</body></html>')).not.toThrow(LandEntryError)
    const noHead = listPages[0]!.replace(/Gegenstände 1–25 von 258/, 'Treffer 1 bis 25')
    expect(() => parseNoeSearchPage(noHead)).toThrow(LandSourceError)
  })

  it('calls a recognised list with an unreadable row „Nicht lesbar"', () => {
    const lostNumber = listPages[0]!.replace('Ltg.-1182/XX-2026', '1182')
    expect(() => parseNoeSearchPage(lostNumber)).toThrow(LandEntryError)
    const lostRow = listPages[0]!.replace(/<div class="result col[^"]*"/, '<div class="gone"')
    expect(() => parseNoeSearchPage(lostRow)).toThrow(LandEntryError)
  })

  it('refuses a page that is no Gegenstand, and a Gegenstand it cannot read', () => {
    expect(() => parseNoeMotionPage(listPages[0]!)).toThrow(LandSourceError)
    const noSteps = fixture('item-xx-1108.html').replace(/<li class="processstep[^"]*">/g, '<li>')
    expect(() => parseNoeMotionPage(noSteps)).toThrow(LandEntryError)
    expect(() => noeAntragOf(rowOf('XX-1145'), parseNoeMotionPage(fixture('item-xx-1108.html')))).toThrow(LandEntryError)
  })
})

describe('Niederösterreich: which motions carry a draft law', () => {
  it('keeps the 70 of the 258 IA of the XX. GP the register marks „Gesetzesentwurf"', () => {
    expect(allRows).toHaveLength(258)
    expect(new Set(allRows.map((r) => r.key)).size).toBe(258)
    const law = allRows.filter((r) => r.lawDraft)
    expect(law).toHaveLength(70)
    expect(law.filter((r) => !r.closed).map((r) => r.key)).toEqual(['XX-1182', 'XX-1145', 'XX-1144'])
    // A motion that asks the Landesregierung to act is no draft law.
    expect(rowOf('XX-1164').lawDraft).toBe(false)
  })
})

describe('Niederösterreich: a motion from its history', () => {
  it('a promulgated law: LGBl, decided text, committee, PURL, the draft as filed', () => {
    expect(motion(798)).toEqual({
      land: 'noe',
      id: 'xx-798',
      number: 'Ltg.-798/XX-2025',
      period: 'XX. GP',
      title: 'NÖ Deregulierungsgesetz 2025',
      date: '2025-09-25',
      clubs: null,
      state: 'promulgated',
      stateLabel: 'Kundmachung in LGBl. Nr. 104/2025',
      stateDate: '2025-12-29',
      committee: 'Rechts- und Verfassungs-Ausschuss',
      url: expect.stringMatching(/^https:\/\/noe-landtag\.gv\.at\/gegenstaende\/uuid\/[0-9a-f-]{36}$/),
      lgbl: { number: 104, year: 2025 },
      textUrl: 'https://noe-landtag.gv.at/fileadmin/gegenstaende/20/07/798/0798_Gesetzesentwurf.pdf',
      decidedTextUrl: 'https://noe-landtag.gv.at/fileadmin/gegenstaende/20/07/798/0798_Gesetzesbeschluss.pdf',
    })
    expect(motion(194)).toMatchObject({ state: 'promulgated', lgbl: { number: 76, year: 2023 }, stateDate: '2023-12-28' })
    expect(motion(447)).toMatchObject({ state: 'promulgated', lgbl: { number: 39, year: 2024 }, committee: 'Rechts- und Verfassungs-Ausschuss' })
  })

  it('a law passed and not yet promulgated is „decided", though the register still says „Offen"', () => {
    expect(motion(1145)).toMatchObject({ state: 'decided', stateLabel: 'Behandlung und Beschluss', stateDate: '2026-11-19', lgbl: null, committee: 'Kommunal-Ausschuss' })
    expect(motion(1145).decidedTextUrl).toMatch(/Gesetzesbeschluss\.pdf$/)
  })

  it('a plenary decision without a Gesetzesbeschluss is not called a rejection', () => {
    for (const n of [1108, 820, 382, 31]) {
      expect(motion(n)).toMatchObject({ state: 'unknown', stateLabel: 'Behandlung und Beschluss', lgbl: null, decidedTextUrl: null })
    }
    expect(motion(1108).stateDate).toBe('2026-11-19')
  })

  it('a motion settled by a committee\'s own motion has ended, in the register\'s words', () => {
    expect(motion(589)).toMatchObject({ state: 'ended', stateLabel: 'erledigt durch Ltg.-589-1/XX-2024', stateDate: '2024-12-12', committee: 'Bau-Ausschuss' })
  })

  it('calls a motion the committee sat on open: a sitting is no report', () => {
    // 1108 as it stood before the plenary: Einbringung, Zuweisung, Behandlung im Ausschuss.
    const page = parseNoeMotionPage(fixture('item-xx-1108.html'))
    expect(noeStateOf({ status: 'Offen', steps: page.steps.slice(0, 3) })).toEqual({ state: 'open', stateLabel: 'Behandlung im Ausschuss Bau-Ausschuss', stateDate: '2026-11-12' })
  })

  it('names no Klub and no deputy: the register names deputies only', () => {
    for (const n of [798, 1108, 589]) expect(motion(n).clubs).toBeNull()
    // The movers' surnames, from the page's person links (`/personen/vorname_nachname`).
    const movers = [...fixture('item-xx-1108.html').matchAll(/href="\/personen\/[a-z-]+_([a-z-]+)"/g)].map((m) => m[1]!)
    expect(movers.length).toBeGreaterThan(0)
    const out = JSON.stringify(motion(1108)).toLowerCase()
    for (const name of movers) expect(out).not.toContain(name)
  })
})

describe('Niederösterreich: the reader', () => {
  const XX = { id: 20, from: '2023-03-23', to: null }
  /**
   * The list pages are the real ones; a motion without a saved page is
   * answered by 1108's page with its number swapped, so this walks the
   * reader, while the pages themselves are tested above.
   */
  function fixtureFetch(): AntragFetch & { urls: string[] } {
    const urls: string[] = []
    const saved = new Set([1108, 1145, 194, 31, 382, 447, 589, 798, 820])
    return {
      urls,
      async text(url) {
        urls.push(url)
        const list = /gegenstaende\?q=typ%3AIA%20AND%20gp%3A(\d+)(?:&seite=(\d+))?$/.exec(url)
        if (list) {
          if (list[1] !== '20') return fixture('ia-gp21-empty.html')
          return listPages[Number(list[2] ?? 1) - 1]!
        }
        const item = /\/gegenstaende\/XX\/XX-(\d+)$/.exec(url)
        if (!item) throw new Error(`unexpected ${url}`)
        const n = Number(item[1])
        if (saved.has(n)) return fixture(`item-xx-${n}.html`)
        return fixture('item-xx-1108.html').replaceAll('Ltg.-1108/XX-2026', rowOf(`XX-${n}`).number)
      },
    }
  }

  it('reads one period: its eleven pages and one page per law motion', async () => {
    const fetch = fixtureFetch()
    const { items, completeFrom } = await noeAntragReader.read(fetch, XX)
    expect(completeFrom).toBeNull()
    expect(items).toHaveLength(70)
    expect(fetch.urls).toHaveLength(11 + 70)
    expect(new Set(items.map((i) => i.id)).size).toBe(70)
    expect(items.every((i) => i.land === 'noe' && i.clubs === null && /^[a-z0-9-]+$/.test(i.id))).toBe(true)
    expect(items.find((i) => i.id === 'xx-798')?.state).toBe('promulgated')
  })

  it('asks the period it is asked for, by the register\'s own number, and places an id by its numeral', async () => {
    const fetch = fixtureFetch()
    // The empty page of another period: the form names no XXI., so it is not the register's search for it.
    await expect(noeAntragReader.read(fetch, { id: 21, from: '2028-03-23', to: null })).rejects.toBeInstanceOf(LandSourceError)
    expect(fetch.urls).toEqual([noeIaSearchUrl(21)])
    expect(noeAntragReader.floor).toBe(20)
    expect(noeAntragReader.periodsOfId!('xx-1108')).toEqual([20])
    expect(noeAntragReader.periodsOfId!('1108')).toEqual([])
  })

  it('throws, never returns an empty list, where the first page is not the list', async () => {
    const fetch: AntragFetch = { text: async () => fixture('erweiterte-suche.html') }
    await expect(noeAntragReader.read(fetch, XX)).rejects.toBeInstanceOf(LandSourceError)
  })

  it('ties no RIS route to a motion: RIS names none for Niederösterreich', () => {
    expect(noeAntragReader.idOfRoute({ kind: 'antrag', number: '1145', url: null }, { decidedAt: '2026-11-19', date: '' })).toBeNull()
  })
})
