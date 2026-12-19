import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { LandAntrag } from '#shared/types'
import { LandEntryError, LandSourceError } from '../server/utils/laender/gate'
import type { AntragFetch } from '../server/utils/laender/antraege/common'
import {
  SBG_LAW_CLAUSE,
  SBG_LPI_FORM,
  SBG_TITLE_FILTER,
  committeeOf,
  isSbgLawMotion,
  parseLpiForm,
  parseLpiList,
  sbgAntragReader,
  subjectOf,
} from '../server/utils/laender/antraege/salzburg'

const DIR = new URL('./fixtures/landtag-antraege/sbg/', import.meta.url)
const page = (name: string) => readFileSync(new URL(name, DIR), 'utf8')

/* The pages the LPI answered on 19.12.2026, by the query that asked for them (README.md). */
function fixtureOf(url: string): string {
  if (url === SBG_LPI_FORM) return 'form.html'
  const q = new URL(url).searchParams
  const f = q.get('fraktionId')
  const kind = q.get('titel') === SBG_TITLE_FILTER ? 'titel' : q.get('text') === SBG_LAW_CLAUSE ? 'text' : null
  if (!kind || q.get('session') || q.get('artId') !== '10') throw new Error(`no fixture for ${url}`)
  return `p${q.get('periode')}${f ? `-f${f}` : ''}-${kind}.html`
}

function recorded(): AntragFetch & { asked: string[] } {
  const asked: string[] = []
  return {
    asked,
    async text(url) {
      asked.push(url)
      return page(fixtureOf(url))
    },
  }
}

const P17 = { id: 17, from: '2023-06-14', to: null }
const P16 = { id: 16, from: '2018-06-13', to: '2023-06-13' }

/** The periods read one after the other, as the service asks them, each with its own requests. */
async function readPeriods(...periods: (typeof P17 | typeof P16)[]) {
  const fetch = recorded()
  const items: LandAntrag[] = []
  for (const p of periods) {
    const read = await sbgAntragReader.read(fetch, p)
    expect(read.completeFrom).toBeNull()
    items.push(...read.items)
  }
  return { items, asked: fetch.asked, byId: new Map<string, LandAntrag>(items.map((i) => [i.id, i])) }
}

describe('Salzburg Landtag motions: the gate', () => {
  it('reads the form for its periods, sessions and Fraktionen, newest period first', () => {
    const form = parseLpiForm(page('form.html'))
    expect(form.periods).toEqual([17, 16, 15, 14, 13, 12, 11])
    expect(form.sessions).toEqual([1, 2, 3, 4, 5, 6])
    expect(form.fraktionen.map((f) => f.label)).toContain('Mehrere Abgeordnete')
  })

  it('refuses a page that is not the LPI, and a page without results, as unavailable', () => {
    expect(() => parseLpiForm('<html><body>Wartungsarbeiten</body></html>')).toThrow(LandSourceError)
    let err: unknown
    try {
      parseLpiList(page('form.html'))
    } catch (e) {
      err = e
    }
    expect(err).toBeInstanceOf(LandSourceError)
    expect(err).not.toBeInstanceOf(LandEntryError)
  })

  it('takes an empty results table as proof that a Fraktion holds none', () => {
    expect(parseLpiList(page('p17-f7-titel.html'))).toEqual({ rows: [], capped: false })
  })

  it('reads a row that lost its Beilagennummer as unreadable, not as missing', () => {
    const broken = page('p17-titel.html').replace('Beilagennummer: 176', 'Beilagennummer: ')
    expect(() => parseLpiList(broken)).toThrow(LandEntryError)
  })

  it('asks a list the LPI cut at 500 again per session, and fails where a session is cut too', async () => {
    expect(parseLpiList(page('p17-capped.html')).capped).toBe(true)
    const asked: string[] = []
    const capped: AntragFetch = {
      async text(url) {
        asked.push(url)
        return url === SBG_LPI_FORM ? page('form.html') : page('p17-capped.html')
      },
    }
    await expect(sbgAntragReader.read(capped, P17)).rejects.toThrow(LandEntryError)
    expect(new URL(asked[2]!).searchParams.get('session')).toBe('1')
  })
})

describe('Salzburg Landtag motions: which carry a draft law', () => {
  const p17 = parseLpiList(page('p17-titel.html')).rows
  const p17hits = new Set(parseLpiList(page('p17-text.html')).rows.map((r) => r.id))
  const row = (beilage: string, session: number) => p17.find((r) => r.beilage === beilage && r.pdf?.includes(`/${session}Session/`))!

  it('reads the subject after „betreffend", without the movers and the article', () => {
    expect(subjectOf(row('335', 4).title)).toBe('Gesetz, mit dem das Jagdgesetz 1993 geändert wird')
    expect(subjectOf('Antrag der Abg. Max Muster betreffend eine Änderung des Raumordnungsgesetzes 2009')).toBe('Änderung des Raumordnungsgesetzes 2009')
    expect(subjectOf('Bericht des Finanzausschusses zum selbständigen Ausschussantrag')).toBeNull()
  })

  it('keeps a motion the full-text search finds, even where its title names no draft law', () => {
    // Nr. 109, 4th session: „eine Änderung des Raumordnungsgesetzes 2009", LGBl. Nr. 105/2025.
    expect(isSbgLawMotion(row('109', 4), p17hits.has(row('109', 4).id))).toBe(true)
    expect(isSbgLawMotion(row('109', 4), false)).toBe(false)
  })

  it('drops a motion that asks the government for a change of law', () => {
    for (const [nr, session] of [['363', 4], ['364', 4], ['198', 4], ['102', 4]] as const) {
      const r = row(nr, session)
      expect(p17hits.has(r.id)).toBe(false)
      expect(isSbgLawMotion(r, false)).toBe(false)
    }
  })

  it('names the committee in the nominative, from both forms of a report head', () => {
    expect(committeeOf('Bericht des Verfassungs- und Verwaltungsausschusses zum Antrag der Abg. Max Muster (Nr. 486 der Beilagen) betreffend …')).toBe('Verfassungs- und Verwaltungsausschuss')
    expect(committeeOf('Bericht des Ausschusses für Wirtschaft, Energie und Lebensgrundlagen zum Antrag …')).toBe('Ausschuss für Wirtschaft, Energie und Lebensgrundlagen')
    expect(committeeOf('Bericht des Verfassungs- und Verwaltungsausschusses Abg. Max Muster (Nr. 348 der Beilagen) betreffend …')).toBe('Verfassungs- und Verwaltungsausschuss')
    expect(committeeOf('Berichtdes Sozial-, Gesellschafts- und Gesundheitsausschusses zum Antrag …')).toBe('Sozial-, Gesellschafts- und Gesundheitsausschuss')
    expect(committeeOf('Bericht des Petitionsausschusses')).toBeNull()
  })
})

describe('Salzburg Landtag motions: the running period', async () => {
  const { items, asked, byId } = await readPeriods(P17)

  it('reads the 17th period from list pages alone: form, two lists, three Fraktionen', () => {
    expect(asked).toHaveLength(6)
    expect(asked.every((u) => u === SBG_LPI_FORM || new URL(u).searchParams.get('periode') === '17')).toBe(true)
    expect(items).toHaveLength(42)
  })

  it('keeps the committee reports out: every row is a motion, none is a report', () => {
    expect(items.every((i) => i.url.startsWith('https://service.salzburg.gv.at/lpi/viewExtern?id='))).toBe(true)
    expect(items.some((i) => /^Bericht/.test(i.title))).toBe(false)
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length)
  })

  it('writes number, period, id and the motion\'s own PDF as the Landtag does', () => {
    expect(byId.get('17-5-93')).toMatchObject({
      land: 'sbg',
      number: 'Nr. 93 der Beilagen (5. Session)',
      period: '17. GP',
      title: 'Gesetz, mit dem das Salzburger Tourismusgesetz 2003 geändert wird',
      date: '2026-11-04',
      url: 'https://service.salzburg.gv.at/lpi/viewExtern?id=41779',
      textUrl: 'https://www.salzburg.gv.at/00201lpi/17Gesetzgebungsperiode/5Session/093.pdf',
      lgbl: null,
      decidedTextUrl: null,
    })
    // The number restarts each session: Nr. 22 of the 1st and of the 2nd session are two motions.
    expect(byId.get('17-1-22')?.title).toMatch(/Parteienförderungsgesetz/)
    expect(byId.get('17-2-22')?.title).toMatch(/Wohnbauförderungsgesetz 2015/)
  })

  it('reads the state from the report under the motion, and „open" only where none stands in the running period', () => {
    expect(byId.get('17-5-176')).toMatchObject({
      state: 'committee',
      stateLabel: 'Bericht des Verfassungs- und Verwaltungsausschusses',
      stateDate: '2026-12-16',
      committee: 'Verfassungs- und Verwaltungsausschuss',
    })
    expect(byId.get('17-1-21')?.committee).toBe('Ausschuss für Wirtschaft, Energie und Lebensgrundlagen')
    expect(byId.get('17-5-104')).toMatchObject({ state: 'open', stateLabel: '', stateDate: '', committee: null })
    expect(items.filter((i) => i.state === 'committee')).toHaveLength(41)
  })

  it('names the Klub the Fraktion filter gives, and none for motions of several Klubs', () => {
    expect(byId.get('17-5-176')?.clubs).toEqual(['ÖVP'])
    expect(byId.get('17-5-104')?.clubs).toEqual(['FPÖ'])
    expect(byId.get('17-4-335')?.clubs).toBeNull() // „Mehrere Abgeordnete"
    expect(items.filter((i) => i.clubs === null)).toHaveLength(23)
  })

  it('never carries a deputy\'s name', () => {
    expect(items.some((i) => /Abg\.|Muster|Klubob/.test(JSON.stringify(i)))).toBe(false)
  })
})

describe('Salzburg Landtag motions: an ended period', async () => {
  const { items, asked, byId } = await readPeriods(P17, P16)

  it('reads each period asked for and no other: the 16th once more from the form, two lists, 13 Fraktionen', () => {
    expect(asked).toHaveLength(6 + 16)
    expect(asked.some((u) => /periode=15/.test(u))).toBe(false)
    expect(items.filter((i) => i.period === '16. GP')).toHaveLength(58)
  })

  it('keeps motions found by their text alone and by their title alone, with their Klubs', () => {
    expect(byId.get('16-3-191')).toMatchObject({ title: 'Verlängerung der Nichteinrechnung der Wohnbeihilfe als Einkommen in der Bedarfsorientierten Mindestsicherung', clubs: ['Die Grünen'] })
    expect(byId.get('16-1-1')?.title).toBe('Gesetz, mit dem das Landtags-Geschäftsordnungsgesetz geändert wird')
    expect(byId.get('16-2-308')?.state).toBe('committee')
  })

  it('says „unknown", never „open", for a motion of an ended period without a report', () => {
    expect(byId.get('16-3-132')).toMatchObject({ state: 'unknown', stateLabel: '', committee: null })
    expect(items.some((i) => i.period === '16. GP' && i.state === 'open')).toBe(false)
  })

  it('asks only the period it is asked for, refuses one the form does not offer, and places an id by its period', async () => {
    const { asked: only16 } = await readPeriods(P16)
    expect(only16.some((u) => /periode=17/.test(u))).toBe(false)
    await expect(sbgAntragReader.read(recorded(), { id: 18, from: '2028-06-14', to: null })).rejects.toThrow(LandSourceError)
    expect(sbgAntragReader.floor).toBe(16)
    expect(sbgAntragReader.periodsOfId!('17-4-109')).toEqual([17])
    expect(sbgAntragReader.periodsOfId!('xix-1-1')).toEqual([])
  })
})

describe('Salzburg Landtag motions: the join from RIS\'s route', () => {
  const law = { decidedAt: '', date: '' }

  it('ties a route by the motion\'s PDF, which names period, session and number', () => {
    // As RIS gives them (GET /api/laender/gesetze?gp=XXVII and XXVIII, 19.12.2026).
    expect(sbgAntragReader.idOfRoute({ kind: 'antrag', number: '548', url: 'https://www.salzburg.gv.at/00201lpi/17Gesetzgebungsperiode/2Session/548.pdf' }, law)).toBe('17-2-548')
    expect(sbgAntragReader.idOfRoute({ kind: 'antrag', number: '22', url: 'https://www.salzburg.gv.at/00201lpi/17Gesetzgebungsperiode/1Session/022.pdf' }, law)).toBe('17-1-22')
    expect(sbgAntragReader.idOfRoute({ kind: 'antrag', number: '191', url: 'https://www.salzburg.gv.at/00201lpi/16Gesetzgebungsperiode/3Session/191.pdf' }, law)).toBe('16-3-191')
  })

  it('does not guess a session from a number alone, nor tie a Vorlage', () => {
    expect(sbgAntragReader.idOfRoute({ kind: 'antrag', number: '548', url: null }, { decidedAt: '2024-07-03', date: '2024-07-10' })).toBeNull()
    expect(sbgAntragReader.idOfRoute({ kind: 'vorlage', number: '543', url: 'https://www.salzburg.gv.at/00201lpi/17Gesetzgebungsperiode/3Session/543.pdf' }, law)).toBeNull()
    expect(sbgAntragReader.idOfRoute({ kind: 'antrag', number: '1', url: 'https://www.salzburg.gv.at/other.pdf' }, law)).toBeNull()
  })

  it('lands on a motion the reader holds', async () => {
    const { byId } = await readPeriods(P17, P16)
    for (const [url, title] of [
      ['https://www.salzburg.gv.at/00201lpi/17Gesetzgebungsperiode/4Session/109.pdf', 'Änderung des Raumordnungsgesetzes 2009'],
      ['https://www.salzburg.gv.at/00201lpi/17Gesetzgebungsperiode/5Session/093.pdf', 'Gesetz, mit dem das Salzburger Tourismusgesetz 2003 geändert wird'],
    ] as const) {
      expect(byId.get(sbgAntragReader.idOfRoute({ kind: 'antrag', number: null, url }, law)!)?.title).toBe(title)
    }
  })
})
