import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  gesetzesentwurfStates,
  isWienLawMotion,
  outcomeOfGesetzesentwurf,
  parseInfodatOptions,
  parseInfodatResults,
  parseWienVorgang,
  periodsOverlapping,
  erledigungLabel,
  stateOfErledigung,
  wAntragReader,
  wienAntragOf,
} from '../server/utils/laender/antraege/wien'
import type { AntragFetch } from '../server/utils/laender/antraege/common'
import { LandEntryError, LandSourceError } from '../server/utils/laender/gate'

/* Infodat as read on 19.12.2026, each page fetched once (`scripts/lib/http.ts`, harness/landtag-antraege-w). */
const DIR = join(__dirname, 'fixtures/landtag-antraege/w')
const page = (name: string) => readFileSync(join(DIR, name), 'utf8')

/** The file a URL of the reader's was saved as. */
function fixtureOf(url: string): string {
  const u = new URL(url)
  if (u.pathname === '/infodat/suche') return 'suche.html'
  if (u.pathname === '/infodat/suchergebnisse') {
    const type = u.searchParams.get('procedureTypeId') === '1516' ? 'initiativantrag' : 'gesetzesentwurf'
    return `${type}-${u.searchParams.get('legislativePeriodNumber')}-${u.searchParams.get('page') ?? '1'}.html`
  }
  return `ergdt-${u.searchParams.get('detvid')}.html`
}

function fixtureFetch(override: (url: string) => string | null = () => null): AntragFetch & { asked: string[] } {
  const asked: string[] = []
  return {
    asked,
    async text(url) {
      asked.push(url)
      return override(url) ?? page(fixtureOf(url))
    },
  }
}

/** Period 22 only: period 21 closed on 2025-06-10. */
const SPAN_22 = { from: '2025-06-11', to: null }

describe('Wien: Infodat\'s form and lists', () => {
  it('reads the Landtag\'s periods and the Vorgangstypen from the form, not from code', () => {
    const o = parseInfodatOptions(page('suche.html'))
    expect(o.periods[0]).toEqual({ number: 22, start: '2025-06-10', end: null })
    expect(o.periods[1]).toEqual({ number: 21, start: '2020-11-24', end: '2025-06-10' })
    expect(o.types.get('Initiativantrag')).toBe(1516)
    expect(o.types.get('Gesetzesentwurf (Erläuterungen und LGBl)')).toBe(1506)
    expect(periodsOverlapping(o.periods, SPAN_22).map((p) => p.number)).toEqual([22])
    expect(periodsOverlapping(o.periods, { from: '2024-10-24', to: null }).map((p) => p.number)).toEqual([22, 21])
    expect(periodsOverlapping(o.periods, { from: '2019-10-23', to: '2024-10-23' }).map((p) => p.number)).toEqual([21, 20])
  })

  it('reads a result page\'s rows and its stated count from the page\'s payload', () => {
    const p = parseInfodatResults(page('initiativantrag-22-1.html'))
    expect(p).toMatchObject({ total: 23, page: 1, pages: 2 })
    expect(p.rows).toHaveLength(20)
    expect(p.rows[0]).toEqual({
      id: 202279,
      subject: 'Gesetz zur Novellierung des Wiener Antidiskriminierungsgesetzes',
      aktenzahl: 'LG-1458144-2026-LAT',
      type: 'Initiativantrag',
      sessionDays: ['2026-11-16'],
    })
  })

  it('resolves a long Betreff the payload sends as a text row („$2b")', () => {
    const rows = parseInfodatResults(page('gesetzesentwurf-22-2.html')).rows
    const long = rows.find((r) => r.id === 197613)!
    expect(long.subject).toMatch(/^Entwurf eines Gesetzes, mit dem die Dienstordnung 1994 \(69\. Novelle/)
    expect(long.subject).toMatch(/\(wurde als Initiativantrag eingebracht\)$/)
    expect(rows.every((r) => !r.subject.startsWith('$'))).toBe(true)
  })

  it('takes every Initiativantrag of the Landtag as a law motion by its file group „LG", the title as fallback', () => {
    const rows = [1, 2].flatMap((n) => parseInfodatResults(page(`initiativantrag-22-${n}.html`)).rows)
    expect(rows.filter(isWienLawMotion)).toHaveLength(23)
    // Titles the shared title rule does not take, yet each a draft law.
    expect(isWienLawMotion({ aktenzahl: 'LG-1361286-2026-LAT', subject: 'Änderung der Verfassung der Bundeshauptstadt Wien (Wiener Stadtverfassung - WStV)' })).toBe(true)
    expect(isWienLawMotion({ aktenzahl: 'PGL-1455971-2026-KGR/LAT', subject: 'Schaffung eines Berufsgesetzes für Soziale Arbeit' })).toBe(false)
    expect(isWienLawMotion({ aktenzahl: 'X-1', subject: 'Gesetz, mit dem das Parkometergesetz 2006 geändert wird' })).toBe(true)
  })
})

describe('Wien: what became of a motion', () => {
  it('reads the Gesetzesentwurf under the same Aktenzahl: promulgated with its LGBl, or decided', () => {
    expect(outcomeOfGesetzesentwurf({ subject: 'Entwurf eines Gesetzes, mit dem das Wiener Antidiskriminierungsgesetz geändert wird (LGBl 58/2026 kundgemacht am 15.12.2026), Beilage 20/2026 (Gesetzesentwurf) (Postnummer 2) (wurde als Initiativantrag eingebracht)', sessionDays: ['2026-11-19'] }))
      .toEqual({ state: 'promulgated', stateLabel: 'LGBl 58/2026 kundgemacht am 15.12.2026', stateDate: '2026-12-15', lgbl: { number: 58, year: 2026 } })
    expect(outcomeOfGesetzesentwurf({ subject: 'Entwurf … (Landesgesetzblatt folgt nach der Kundmachung), Beilage 23/2026', sessionDays: ['2026-12-09'] }))
      .toEqual({ state: 'decided', stateLabel: 'Landesgesetzblatt folgt nach der Kundmachung', stateDate: '2026-12-09', lgbl: null })
    // A day without its leading zero, as Infodat writes some.
    expect(outcomeOfGesetzesentwurf({ subject: '(LGBl 35/2025 kundgemacht am 17.7.2025)', sessionDays: [] }).stateDate).toBe('2025-07-17')
    expect(outcomeOfGesetzesentwurf({ subject: 'Entwurf eines Gesetzes, Beilage 1/2026', sessionDays: ['2026-01-01'] }).state).toBe('unknown')
  })

  it('joins by Aktenzahl, and a Regierungsvorlage\'s Gesetzesentwurf joins no motion', () => {
    const rows = [1, 2].flatMap((n) => parseInfodatResults(page(`gesetzesentwurf-22-${n}.html`)).rows)
    expect(rows).toHaveLength(37)
    const states = gesetzesentwurfStates(rows)
    expect(states.get('LG-1458144-2026-LAT')?.lgbl).toEqual({ number: 58, year: 2026 })
    expect(states.get('LG-1571062-2026-LAT')?.state).toBe('decided')
    // Pflanzenschutzmittelgesetz, a Regierungsvorlage: its Aktenzahl carries no „-LAT".
    expect(states.get('LG-1668854-2025')?.state).toBe('promulgated')
  })

  it('maps an Erledigung, verbatim otherwise', () => {
    expect(stateOfErledigung('angenommen')).toBe('decided')
    expect(stateOfErledigung('abgelehnt')).toBe('rejected')
    expect(stateOfErledigung('zurückgezogen')).toBe('withdrawn')
    expect(stateOfErledigung('miterledigt')).toBe('unknown')
    // The only Erledigung read: a Beschlussantrag's; no Initiativantrag's page carries one.
    expect(parseWienVorgang(page('ergdt-202247-beschlussantrag.html'), 202247)).toMatchObject({ type: 'Beschlussantrag', erledigung: 'abgelehnt', clubs: ['GRÜNE'] })
  })

  it('an Initiativantrag without a Gesetzesentwurf is open while its period runs, unknown with its last word once Infodat closed it', () => {
    const row = parseInfodatResults(page('initiativantrag-22-1.html')).rows.find((r) => r.id === 197984)!
    const vorgang = parseWienVorgang(page('ergdt-197984.html'), 197984)
    const open = wienAntragOf(row, vorgang, { number: 22, start: '2025-06-10', end: null }, new Map())
    expect(open).toMatchObject({ state: 'open', stateLabel: 'Zugewiesen zu: LTA Soziales, Gesundheit u. Sport', stateDate: '2026-01-13', clubs: ['ÖVP'] })
    const ended = wienAntragOf(row, vorgang, { number: 22, start: '2025-06-10', end: '2030-06-01' }, new Map())
    // That it ended with the period is read nowhere: never `ended`, never the period's last day.
    expect(ended).toMatchObject({ state: 'unknown', stateLabel: 'Zugewiesen zu: LTA Soziales, Gesundheit u. Sport', stateDate: '' })
  })

  it('passes an Erledigung to the page only as a vote word in the form read', () => {
    expect(erledigungLabel('abgelehnt')).toBe('abgelehnt')
    expect(erledigungLabel('einstimmig angenommen')).toBe('einstimmig angenommen')
    expect(erledigungLabel('abgelehnt; Zustimmung FPÖ und GRÜNE')).toBe('')
    expect(erledigungLabel('miterledigt mit Antrag des Abg. X')).toBe('')
  })
})

describe('Wien: the reader over period 22', () => {
  it('reads every Initiativantrag with its outcome, at one page per motion', async () => {
    const fetch = fixtureFetch()
    const rows = await wAntragReader.read(fetch, SPAN_22)
    // suche + 2 + 2 list pages + 23 motions.
    expect(fetch.asked).toHaveLength(28)
    expect(rows).toHaveLength(23)
    const by = (s: string) => rows.filter((r) => r.state === s).length
    expect({ promulgated: by('promulgated'), decided: by('decided'), open: by('open') }).toEqual({ promulgated: 21, decided: 1, open: 1 })
    expect(rows.find((r) => r.id === '202279')).toEqual({
      land: 'w',
      id: '202279',
      number: 'LG-1458144-2026-LAT',
      period: '22. Wahlperiode',
      title: 'Gesetz zur Novellierung des Wiener Antidiskriminierungsgesetzes',
      date: '2026-11-16',
      clubs: ['NEOS', 'SPÖ'],
      state: 'promulgated',
      stateLabel: 'LGBl 58/2026 kundgemacht am 15.12.2026',
      stateDate: '2026-12-15',
      committee: 'LTA Klima, Umwelt, Demokratie u. Personal',
      url: 'https://www.wien.gv.at/infodat/ergdt?detvid=202279',
      lgbl: { number: 58, year: 2026 },
      textUrl: 'https://www.wien.gv.at/ma08/infodat/2026/lg-1458144-2026-lat.pdf',
      decidedTextUrl: null,
    })
    for (const r of rows) {
      expect(r.id).toMatch(/^[a-z0-9-]+$/)
      expect(r.clubs?.length).toBeGreaterThan(0)
      expect(r.textUrl).toMatch(/^https:\/\/www\.wien\.gv\.at\/ma08\/infodat\/\d{4}\/lg-.*\.pdf$/)
    }
  })

  it('lets no deputy\'s name reach any field', async () => {
    const rows = await wAntragReader.read(fixtureFetch(), SPAN_22)
    const out = JSON.stringify(rows)
    const names = new Set<string>()
    for (const file of readdirSync(DIR).filter((f) => f.startsWith('ergdt-'))) {
      for (const [, cell] of page(file).matchAll(/<tr><td>([^<]*?)\s*\([^()]*\)\s*als /g)) {
        // Every word of a name, titles dropped: „Mag.a Nina Abrahamczik" → Nina, Abrahamczik.
        for (const word of cell!.split(/[\s,]+/)) if (/^\p{Lu}\p{Ll}{2,}/u.test(word) && !/\./.test(word)) names.add(word.replace(/-.*$/, ''))
      }
    }
    expect(names.size).toBeGreaterThan(30)
    for (const name of names) expect(out, name).not.toContain(name)
  })

  it('ties a law\'s RIS route to the motion by the Infodat link RIS gives', () => {
    const law = { decidedAt: '2026-11-19', date: '2026-12-15' }
    expect(wAntragReader.idOfRoute({ kind: 'antrag', number: null, url: 'https://www.wien.gv.at/infodat/ergdt?detvid=202279' }, law)).toBe('202279')
    expect(wAntragReader.idOfRoute({ kind: 'antrag', number: null, url: null }, law)).toBeNull()
    expect(wAntragReader.idOfRoute({ kind: 'vorlage', number: null, url: 'https://www.wien.gv.at/infodat/ergdt?detvid=202279' }, law)).toBeNull()
    expect(wAntragReader.idOfRoute({ kind: 'antrag', number: null, url: 'https://example.org/infodat/ergdt?detvid=202279' }, law)).toBeNull()
  })
})

describe('Wien: the gate', () => {
  const MAINTENANCE = '<html><body><h1>Wartungsarbeiten</h1></body></html>'

  it('a page that is not Infodat\'s form or list is not abrufbar, never an empty list', async () => {
    await expect(wAntragReader.read(fixtureFetch((u) => (u.endsWith('/suche') ? MAINTENANCE : null)), SPAN_22)).rejects.toThrow(LandSourceError)
    const list = wAntragReader.read(fixtureFetch((u) => (u.includes('suchergebnisse') ? MAINTENANCE : null)), SPAN_22)
    await expect(list).rejects.toThrow(LandSourceError)
    await expect(list).rejects.not.toThrow(LandEntryError)
  })

  it('a list that does not reach its stated count, or holds another type, is a filter Infodat did not apply', async () => {
    const twice = (u: string) => (u.includes('procedureTypeId=1516&page=2') ? page('initiativantrag-22-1.html') : null)
    await expect(wAntragReader.read(fixtureFetch(twice), SPAN_22)).rejects.toThrow(/23 genannt/)
    const otherType = (u: string) => (u.includes('procedureTypeId=1516') ? page(fixtureOf(u.replace('1516', '1506'))) : null)
    await expect(wAntragReader.read(fixtureFetch(otherType), SPAN_22)).rejects.toThrow(/vom Typ „Gesetzesentwurf/)
  })

  it('a motion\'s page without its Aktenzahl, or with another, is an entry that could not be read', async () => {
    const swapped = (u: string) => (u.endsWith('detvid=202279') ? page('ergdt-202280.html') : null)
    await expect(wAntragReader.read(fixtureFetch(swapped), SPAN_22)).rejects.toThrow(LandEntryError)
    const empty = (u: string) => (u.endsWith('detvid=202279') ? MAINTENANCE : null)
    await expect(wAntragReader.read(fixtureFetch(empty), SPAN_22)).rejects.toThrow(LandEntryError)
  })
})
