import { readFileSync } from 'node:fs'
import type { H3Event } from 'h3'
import type { FakeError, FakeEvent } from './helpers/nitroGlobals'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { EuFensterResponse, EuInitiative, EuOpenInitiative } from '../shared/types'
import { OPEN_WINDOWS_MAX_PAGES, OPEN_WINDOW_FIELDS, OPEN_WINDOW_STATUS_FIELDS, openWindowsUrl, parseInitiative, parseOpenWindows, readOpenWindows, windowsOpenOn } from '../server/utils/eu/haveYourSay'
import { buildIcsCalendar, buildRssFeed, buildSitemap } from '../server/utils/feeds'
import { feedSourceOf } from '../server/utils/laender/feedSource'
import { euInitiativeId, euInitiativePath } from '../shared/utils/eu'
import { actTypeDe, windowStageDe } from '../shared/utils/euPortal'
import { EU_FENSTER_DE, euFensterView, sortFensterRows } from '../app/utils/euFenster'
import { euInitiativeView, feedbackQuoteOf } from '../app/utils/euInitiative'
import { doorsIn, doorStationsShown } from '../app/utils/pageDoors'
import { feedbackBlocksOf } from '../app/utils/euFeedback'
import { sectionPartsOf } from '../app/utils/euRail'

/* The open windows of the Commission's portal „Ihre Meinung zählt" (step 3
 * of the EU cycle): six rows cut from the answer of 15.11.2026 (49 rows) —
 * one per stage, one with two windows at once, only the German and English
 * titles kept. The rows carry no person: no name, no address, no number. */

const fixture = (name: string): unknown => JSON.parse(readFileSync(new URL(`./fixtures/eu-portal/${name}.json`, import.meta.url), 'utf8'))

const TODAY = '2026-11-15'

describe('the reader of the open windows', () => {
  it('reads every row as its id, reference, act type, German title, topics and open windows', () => {
    const page = parseOpenWindows(fixture('open-windows'))
    expect(page).toMatchObject({ page: 0, totalPages: 1, total: 6, rows: 6 })
    expect(page.initiatives.map((i) => i.id)).toEqual([18953, 17873, 19498, 19517, 16414, 19295])
    expect(page.initiatives[0]).toEqual({
      id: 18953,
      reference: 'Ares(2026)7463403',
      actType: 'PROP_REG',
      title: 'Passagierrechte – gezielte Überarbeitung der Rechtsvorschriften zur besseren Berücksichtigung der Bedürfnisse von Menschen mit Behinderungen und eingeschränkter Mobilität',
      titleIsGerman: true,
      topics: ['Transport'],
      windows: [{ stage: 'PLANNING_WORKFLOW', start: '2026-11-13', end: '2027-01-08' }],
    })
    // Two windows at once: each its own.
    expect(page.initiatives[1]!.windows.map((w) => w.stage)).toEqual(['PLANNING_WORKFLOW', 'OPC_LAUNCHED'])
    expect(page.initiatives[3]).toMatchObject({ reference: 'COM(2026)1020', windows: [{ stage: 'ADOPTION_WORKFLOW', end: '2027-01-10' }] })
  })

  it('takes the English title where the German one is missing, and says so', () => {
    const raw = fixture('open-windows') as { initiativeResultDtoPage: { content: { initiativeTranslations: { language: string }[] }[] } }
    const row = raw.initiativeResultDtoPage.content[0]!
    row.initiativeTranslations = row.initiativeTranslations.filter((t) => t.language !== 'DE')
    const first = parseOpenWindows(raw).initiatives[0]!
    expect(first.title).toBe('Targeted revision of EU passenger rights for persons with disabilities and reduced mobility')
    expect(first.titleIsGerman).toBe(false)
  })

  it('lets nothing through that is not on its list of fields', () => {
    const raw = fixture('open-windows') as { initiativeResultDtoPage: { content: Record<string, unknown>[] } }
    // Planted: the fields an initiative's record carries for its officials, and a description.
    const planted = { authorName: 'VORNAME9', authorSurname: 'NACHNAME9', authorMail: 'person9@example.org', authorPhoneNumber: '00009', surveyContactMail: 'kontakt9@example.org', dossierSummary: 'ZUSAMMENFASSUNG9' }
    for (const row of raw.initiativeResultDtoPage.content) {
      Object.assign(row, planted)
      for (const s of row.currentStatuses as Record<string, unknown>[]) Object.assign(s, planted)
    }
    const out = JSON.stringify(parseOpenWindows(raw))
    for (const value of Object.values(planted)) expect(out).not.toContain(value)
    expect(out).not.toMatch(/@|author|Mail|Phone|summary/i)
    expect([...OPEN_WINDOW_FIELDS, ...OPEN_WINDOW_STATUS_FIELDS].some((f) => /author|mail|phone|contact|name/i.test(f))).toBe(false)
  })

  it('throws on any shape it does not know — never a shorter list', () => {
    expect(() => parseOpenWindows({})).toThrow()
    expect(() => parseOpenWindows('<!doctype html>')).toThrow()
    expect(() => parseOpenWindows({ code: 'not_acceptable' })).toThrow()
    expect(() => parseOpenWindows({ initiativeResultDtoPage: { content: [{ id: 'x', currentStatuses: [] }] } })).toThrow()
    expect(() => parseOpenWindows({ initiativeResultDtoPage: { content: [{ id: 7 }] } })).toThrow()
    expect(() => parseOpenWindows({ initiativeResultDtoPage: { content: [{ id: 7, currentStatuses: [{ receivingFeedbackStatus: 'OPEN' }] }] } })).toThrow()
    expect(() => parseOpenWindows({ initiativeResultDtoPage: { content: [{ id: 1_000_000_000, currentStatuses: [] }] } })).toThrow()
  })

  it('leaves out a row without an open window, and reads an empty page as empty', () => {
    // A status that is not open is no window; a row without one is left out.
    expect(parseOpenWindows({ initiativeResultDtoPage: { content: [{ id: 7, currentStatuses: [{ frontEndStage: 'ROADMAP', receivingFeedbackStatus: 'CLOSED' }] }] } }).initiatives).toEqual([])
    // An empty list is a list: the portal's statement that nothing is open.
    expect(parseOpenWindows({ initiativeResultDtoPage: { content: [], totalPages: 0, totalElements: 0 } }).initiatives).toEqual([])
  })

  it('builds its address from a page number and from nothing else', () => {
    expect(openWindowsUrl(0)).toBe('https://ec.europa.eu/info/law/better-regulation/brpapi/searchInitiatives?feedbackStatus=OPEN&size=100&language=DE')
    expect(openWindowsUrl(2)).toBe('https://ec.europa.eu/info/law/better-regulation/brpapi/searchInitiatives?feedbackStatus=OPEN&size=100&language=DE&page=2')
    expect(() => openWindowsUrl(-1)).toThrow()
    expect(() => openWindowsUrl(1.5)).toThrow()
  })

  it('drops the windows that closed since the list was read', () => {
    const list: EuOpenInitiative[] = parseOpenWindows(fixture('open-windows')).initiatives
    expect(windowsOpenOn(list, '2026-12-10').map((i) => i.id)).toEqual([18953, 17873, 19498, 19517, 16414])
    expect(windowsOpenOn(list, '2027-02-10')).toEqual([])
  })
})

/** A page of the list as the portal would answer it. */
const pageOf = (number: number, ids: number[], totalPages: number, totalElements: number) => ({
  initiativeResultDtoPage: {
    number,
    totalPages,
    totalElements,
    content: ids.map((id) => ({ id, currentStatuses: [{ frontEndStage: 'PLANNING_WORKFLOW', receivingFeedbackStatus: 'OPEN', feedbackEndDate: '2027/01/08 23:59:59' }] })),
  },
})

describe('reading the whole list', () => {
  it('reads one page where one holds all', async () => {
    const asked: string[] = []
    const read = await readOpenWindows(async (url) => (asked.push(url), fixture('open-windows')))
    expect(asked).toHaveLength(1)
    expect(read.initiatives).toHaveLength(6)
    expect(read.cut).toBeNull()
  })

  it('pages up to the cap, keeps an initiative on two pages once, and says what the cap cut', async () => {
    const pages = [pageOf(0, [1, 2], 5, 10), pageOf(1, [2, 3], 5, 10), pageOf(2, [4, 5], 5, 10)]
    const asked: string[] = []
    const read = await readOpenWindows(async (url) => {
      asked.push(url)
      return pages[asked.length - 1]
    })
    expect(asked).toHaveLength(OPEN_WINDOWS_MAX_PAGES)
    expect(read.initiatives.map((i) => i.id)).toEqual([1, 2, 3, 4, 5])
    expect(read.cut).toEqual({ read: 6, total: 10 })
  })

  it('stops and says the list is cut where the portal ignores the page asked for', async () => {
    const read = await readOpenWindows(async () => pageOf(0, [1, 2], 2, 4))
    expect(read.initiatives.map((i) => i.id)).toEqual([1, 2])
    expect(read.cut).toEqual({ read: 2, total: 4 })
  })

  // Asked for open windows only, rows with none mean a renamed status word (09.12.2026).
  it('throws where no row of the whole list carries an open window, and only then', async () => {
    const raw = fixture('open-windows') as { initiativeResultDtoPage: { content: { currentStatuses: Record<string, unknown>[] }[] } }
    for (const row of raw.initiativeResultDtoPage.content) for (const s of row.currentStatuses) s.receivingFeedbackStatus = 'OPENED'
    await expect(readOpenWindows(async () => raw)).rejects.toThrow()
    // A later page of closed rows only takes nothing from the first.
    const closedPage = pageOf(1, [3, 4], 2, 4)
    for (const row of closedPage.initiativeResultDtoPage.content) row.currentStatuses[0]!.receivingFeedbackStatus = 'CLOSED'
    const pages = [pageOf(0, [1, 2], 2, 4), closedPage]
    let n = 0
    expect((await readOpenWindows(async () => pages[n++])).initiatives.map((i) => i.id)).toEqual([1, 2])
    // Nothing on the portal is an answer.
    expect((await readOpenWindows(async () => pageOf(0, [], 1, 0))).initiatives).toEqual([])
  })

  it('throws where a page fails, so nothing partial is cached as the list', async () => {
    let n = 0
    await expect(readOpenWindows(async () => {
      n++
      if (n === 2) throw new Error('HTTP 500')
      return pageOf(0, [1], 2, 2)
    })).rejects.toThrow()
  })
})

const response = (initiatives: EuOpenInitiative[] | null, cut: EuFensterResponse['cut'] = null): EuFensterResponse => ({ initiatives, cut, portalUrl: 'https://ec.europa.eu/info/law/better-regulation/have-your-say_de' })

describe('the list on /eu-recht', () => {
  // The state box counts the days to the closing day against the clock.
  beforeAll(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(`${TODAY}T10:00:00Z`)) })
  afterAll(() => { vi.useRealTimers() })

  const list = parseOpenWindows(fixture('open-windows')).initiatives

  it('is one row per window, by closing day, the soonest first', () => {
    const v = euFensterView(response(list))
    expect(v.tabs!.alle.map((r) => r.key)).toEqual([
      '19295|ISC_WORKFLOW', '16414|ISC_WORKFLOW', '18953|PLANNING_WORKFLOW', '19517|ADOPTION_WORKFLOW',
      '19498|OPC_LAUNCHED', '17873|OPC_LAUNCHED', '17873|PLANNING_WORKFLOW',
    ])
    expect(v.tabs!.alle[0]).toMatchObject({
      path: '/eu-recht/initiative/19295',
      stage: 'Entwurf eines Rechtsakts',
      act: 'Durchführungsverordnung',
      // The draft list's box: the days left, the day with its weekday, the tone of the Frist (the clock is set to TODAY).
      state: { label: 'Noch 24 Tage', detail: 'bis Mi., 09.12.2026', tone: 'neutral' },
      titleNote: null,
    })
  })

  it('divides by where in the process, with a count per tab', () => {
    const v = euFensterView(response(list))
    expect(v.counts).toEqual({ alle: 7, konsultation: 4, vorschlag: 1, rechtsakt: 2 })
    expect(v.tabs!.vorschlag.map((r) => r.key)).toEqual(['19517|ADOPTION_WORKFLOW'])
    expect(v.cut).toBeNull()
  })

  it('prints an unknown act type and an unknown stage as the portal\'s code, never as nothing', () => {
    const odd: EuOpenInitiative = { id: 5, reference: null, actType: 'RECOMMENDATION', title: 'English only', titleIsGerman: false, topics: [], windows: [{ stage: 'NEW_STAGE', start: null, end: null }] }
    const v = euFensterView(response([odd]))
    const row = v.tabs!.alle[0]!
    expect(row).toMatchObject({ act: 'RECOMMENDATION', stage: 'NEW_STAGE', titleNote: 'Das Portal führt den Titel bisher nur auf Englisch', tab: null })
    expect(row.state).toMatchObject({ label: 'Rückmeldung möglich', detail: 'Enddatum im Portal nicht angegeben' })
    expect(v.counts).toEqual({ alle: 1, konsultation: 0, vorschlag: 0, rechtsakt: 0 })
    expect(actTypeDe(null)).toBeNull()
    expect(windowStageDe('OPC_LAUNCHED')).toBe('Öffentliche Konsultation')
  })

  it('tells „not read" from „nothing open", and says what the cap cut', () => {
    expect(euFensterView(response(null)).tabs).toBeNull()
    expect(euFensterView(response([])).tabs!.alle).toEqual([])
    expect(euFensterView(response(list, { read: 300, total: 320 })).cut).toBe('Das Portal zählt 320 Vorhaben mit offener Frist; der Monitor liest davon die ersten 300.')
  })

  it('orders by closing day or by title, each reversible; a window without a day stays last both ways', () => {
    const w = (id: number, title: string, end: string | null): EuOpenInitiative => ({ id, reference: null, actType: null, title, titleIsGerman: true, topics: [], windows: [{ stage: 'OPC_LAUNCHED', start: null, end }] })
    const rows = euFensterView(response([w(1, 'Zölle', '2027-02-01'), w(2, 'Änderung der Abfallrichtlinie', null), w(3, 'Bahn', '2026-12-01'), w(4, 'Ozean', '2027-01-01')])).tabs!.alle
    const ids = (sort: 'ende' | 'titel', reversed: boolean) => sortFensterRows(rows, sort, reversed).map((r) => r.key.split('|')[0])
    // The view's own order is the closing day's, nearest first.
    expect(rows.map((r) => r.key.split('|')[0])).toEqual(['3', '4', '1', '2'])
    expect(ids('ende', false)).toEqual(['3', '4', '1', '2'])
    expect(ids('ende', true)).toEqual(['1', '4', '3', '2'])
    // German collation: „Ä" with „A", before „B".
    expect(ids('titel', false)).toEqual(['2', '3', '4', '1'])
    expect(ids('titel', true)).toEqual(['1', '4', '3', '2'])
    // The view's rows are untouched.
    expect(rows.map((r) => r.key.split('|')[0])).toEqual(['3', '4', '1', '2'])
  })

  it('says no verdict and ranks nothing: the days left are the reader\'s own deadline, as in the draft list', () => {
    // The monitor's words only — the portal's titles are not ours to hold to it.
    const rows = euFensterView(response(list)).tabs!.alle.map(({ title: _t, haystack: _h, ...rest }) => rest)
    const words = JSON.stringify([rows, EU_FENSTER_DE])
    expect(words).not.toMatch(/überfällig|abgelaufen|meistdiskutiert|\d+ Rückmeldungen/i)
  })
})

describe('the initiative\'s address', () => {
  it('is built from the portal\'s number and from nothing else', () => {
    expect(euInitiativePath(13192)).toBe('/eu-recht/initiative/13192')
    expect(euInitiativePath(0)).toBeNull()
    expect(euInitiativePath(1.5)).toBeNull()
    expect(euInitiativePath(1_000_000_000)).toBeNull()
    expect(euInitiativeId('13192')).toBe(13192)
    for (const bad of ['013192', '-1', '1e3', '13192x', '', '1234567890']) expect(euInitiativeId(bad), bad).toBeNull()
  })
})

describe('the initiative\'s page', () => {
  const closed = parseInitiative(fixture('initiative-13192'))

  it('reads the German title and the foreseen act from the record', () => {
    expect(closed.titleDe).toBe('EU-Maßnahmen zum Schutz von Journalisten und Menschenrechtsverteidigern gegen missbräuchliche Gerichtsverfahren (SLAPP-Klagen)')
    expect(closed.actType).toBe('PROP_DIR')
  })

  it('is still a page when every window is closed: what was open, until when, how many', () => {
    const v = euInitiativeView(closed, TODAY)
    expect(v.title).toBe(closed.titleDe)
    expect(v.actType).toBe('Vorgesehen: Vorschlag für eine Richtlinie')
    expect(v.status).toBe('Vorschlag liegt vor')
    expect(v.doors).toEqual([])
    expect(v.stations.map((s) => [s.id, s.name, !!s.ahead, s.current])).toEqual([
      ['konsultation', 'Konsultation', false, false],
      ['vorschlag', 'Vorschlag', false, true],
      ['beschluss', 'Parlament und Rat', true, false],
      ['amtsblatt', 'Amtsblatt', true, false],
      ['wirkung', 'Umsetzung', true, false],
    ])
    const konsultation = v.sections[0]!
    expect(konsultation.facts.map((f) => [f.title, f.parts])).toEqual([
      ['Fahrplan', ['04.10.2021 – 01.11.2021', '10 Rückmeldungen']],
      ['Öffentliche Konsultation', ['04.10.2021 – 10.01.2022', '146 Rückmeldungen']],
      ['Vorhaben der Kommission', ['Nr. 13192', { href: 'https://ec.europa.eu/info/law/better-regulation/have-your-say/initiatives/13192_de', label: 'im Portal „Ihre Meinung zählt“' }]],
    ])
    expect(v.sections[1]!.facts.map((f) => [f.title, f.parts])).toEqual([
      ['Annahme durch die Kommission', ['veröffentlicht am 29.04.2022']],
      ['Nummer', ['COM(2022)177']],
      ['Rückmeldungen zum Vorschlag', ['29.04.2022 – 29.06.2022', '22 Rückmeldungen']],
      ['Verfahren', [{ href: '/eu-recht/vorschlag/2022/177', label: 'Verfahren zu COM(2022)177 im Monitor', internal: true }]],
    ])
    // The adoption is a day, the feedback on it a period: the rail names the period as what it is.
    expect(v.stations[1]!.facts).toEqual(['Rückmeldungen zum Vorschlag bis 29.06.2022'])
  })

  it('takes an adoption the portal only plans for no station reached (18953 on 15.11.2026)', () => {
    // The portal lists the adoption to come beside the call for evidence that is open: no day, feedback „UPCOMING".
    const planned = {
      ...closed,
      publications: [
        { stage: 'PLANNING_WORKFLOW', type: 'CALL_FOR_EVIDENCE', reference: 'Ares(2026)1', published: '2026-11-13', feedbackEnd: '2027-01-08', feedbackCount: 0, feedbackStatus: 'OPEN' },
        { stage: 'ADOPTION_WORKFLOW', type: 'PROP_REG', reference: null, published: null, feedbackEnd: null, feedbackCount: 0, feedbackStatus: 'UPCOMING' },
      ],
    }
    const v = euInitiativeView(planned, '2026-11-15')
    expect(v.stations.map((s) => [s.id, !!s.ahead, s.current])).toEqual([
      ['konsultation', false, true],
      ['vorschlag', true, false],
      ['beschluss', true, false],
      ['amtsblatt', true, false],
      ['wirkung', true, false],
    ])
    expect(v.stations[1]!.facts).toEqual([])
    expect(v.stations[1]!.gap).toBe('Das Portal verzeichnet zu diesem Vorhaben noch keinen Vorschlag.')
    // A station ahead stands in the rail only: sections are for stations reached, as on a draft's page.
    expect(v.sections.map((s) => s.id)).toEqual(['konsultation'])
    expect(JSON.stringify(v.sections)).not.toMatch(/[Vv]eröffentlicht/)
    expect(v.status).toBe('Sondierung läuft')
    expect(v.doors[0]?.deadline).toBe('2027-01-08')
    // The Sondierung's sentence over the door, and the door once more at the end of „Konsultation".
    expect(v.doors[0]?.quote?.text).toBe('Ihr Feedback wird bei der Entwicklung und Erarbeitung dieser Initiative berücksichtigt.')
    expect(v.doors.map((d) => d.section)).toEqual(['eu-konsultation'])
    expect(doorsIn(v.doors, 'eu-konsultation').map((d) => d.actions)).toEqual([[{ kind: 'link', href: planned.url, label: 'Rückmeldung im Portal der Kommission geben' }]])
  })

  it('says past the Commission, once and in the rail, what the monitor does not follow', () => {
    // Without a COM number on any publication: the monitor follows no proposal of it.
    const noCom: EuInitiative = { ...closed, publications: closed.publications.map((p) => ({ ...p, reference: p.reference?.startsWith('COM') ? null : p.reference })) }
    const v = euInitiativeView(noCom, TODAY)
    // No section for a station not reached; in the rail only the first one says it.
    expect(v.sections.map((s) => s.id)).toEqual(['konsultation', 'vorschlag'])
    expect(v.stations.filter((s) => s.gap?.startsWith('Nicht im Monitor')).map((s) => s.id)).toEqual(['beschluss'])
    expect(JSON.stringify(v)).not.toContain('/eu-recht/vorschlag/')
  })

  it('points past the Commission to the proposal\'s page where a publication carries the COM number (13192 → COM(2022)177)', () => {
    const v = euInitiativeView(closed, TODAY)
    const pointer = { href: '/eu-recht/vorschlag/2022/177', label: 'Verfahren zu COM(2022)177 im Monitor', internal: true }
    // The Commission's station links it ...
    expect(v.sections[1]!.facts.find((f) => f.key === 'verfahren-0')).toMatchObject({ title: 'Verfahren', parts: [pointer] })
    // ... and the first later station says so in the rail, instead of „Nicht im Monitor". None of them has a section.
    expect(v.sections.map((s) => s.id)).toEqual(['konsultation', 'vorschlag'])
    expect(JSON.stringify(v)).not.toContain('Nicht im Monitor')
    expect(v.stations.find((s) => s.id === 'beschluss')!.gap).toBe('Wie es weitergeht, zeigt die Seite des Vorschlags.')
    // The stations stay drawn as not reached: the initiative's page does not read the Cellar.
    expect(v.stations.slice(2).every((s) => s.ahead)).toBe(true)
  })

  it('carries the one action while a window is open: the portal\'s page, and the closing day', () => {
    const open: EuInitiative = {
      id: 17873,
      title: 'Ecodesign requirements on product repairability',
      titleDe: 'Ökodesign-Anforderungen an die Reparierbarkeit von Produkten',
      actType: 'REG_DEL',
      url: 'https://ec.europa.eu/info/law/better-regulation/have-your-say/initiatives/17873_de',
      publications: [
        { stage: 'PLANNING_WORKFLOW', type: 'CFE_IMPACT_ASSESS', reference: 'Ares(2026)1', published: '2026-11-03', feedbackEnd: '2027-02-09', feedbackCount: 12, feedbackStatus: 'OPEN' },
        { stage: 'OPC_LAUNCHED', type: 'OPC_LAUNCHED', reference: 'X', published: '2026-11-03', feedbackEnd: '2027-02-09', feedbackCount: 3, feedbackStatus: 'OPEN' },
      ],
    }
    const v = euInitiativeView(open, TODAY)
    expect(v.status).toBe('Sondierung läuft · Öffentliche Konsultation läuft')
    expect(v.doors).toHaveLength(1)
    expect(v.doors[0]).toEqual({
      id: 'fenster-2027-02-09',
      // Both windows are „Konsultation": the door once more at its end.
      section: 'eu-konsultation',
      frist: true,
      deadline: '2027-02-09',
      heading: null,
      // No sentence under the heading: the heading says the day, the button the portal.
      note: null,
      gap: null,
      // Two windows close on the door's day: the Sondierung's sentence is the first of the consultation's, so the door quotes what holds for both — not the consultation's report.
      quote: { text: 'Ihr Feedback wird bei der Entwicklung und Erarbeitung dieser Initiative berücksichtigt.', source: 'Europäische Kommission' },
      station: 'Sondierung und Öffentliche Konsultation',
      actions: [{ kind: 'link', href: open.url, label: 'Rückmeldung im Portal der Kommission geben' }],
    })
    // One door: its windows need no name, the state card says which run.
    expect(doorStationsShown(v.doors)).toBe(false)
    // Sentences that share no opening (a consultation and a draft act), or a window without one: no quote.
    expect(feedbackQuoteOf([{ stage: 'OPC_LAUNCHED', onProposal: false }, { stage: 'ISC_WORKFLOW', onProposal: false }])).toBeNull()
    expect(feedbackQuoteOf([{ stage: 'PLANNING_WORKFLOW', onProposal: false }, { stage: 'ROADMAP', onProposal: false }])).toBeNull()
    expect(feedbackQuoteOf([])).toBeNull()
    // Both windows are „Konsultation": the door once more at its end, nowhere else.
    expect(doorsIn(v.doors, 'eu-vorschlag')).toEqual([])
    // A delegated act: no „Parlament und Rat", the Commission's station not reached yet.
    expect(v.stations.map((s) => [s.id, s.name, !!s.ahead])).toEqual([
      ['konsultation', 'Konsultation', false],
      ['vorschlag', 'Rechtsakt der Kommission', true],
      ['amtsblatt', 'Amtsblatt', true],
      ['wirkung', 'Geltung', true],
    ])
    expect(v.stations.find((s) => s.current)!.id).toBe('konsultation')
    expect(v.stations[1]!.gap).toBe('Das Portal verzeichnet zu diesem Vorhaben noch keinen Entwurf eines Rechtsakts.')
    // The day after it closed, the window is a fact, no action and no second door.
    const after = euInitiativeView(open, '2027-02-10')
    expect(after.doors).toEqual([])
  })

  describe('the door\'s quote and its second place', () => {
    const url = 'https://ec.europa.eu/info/law/better-regulation/have-your-say/initiatives/20000_de'
    const pub = (stage: string, feedbackEnd: string, reference: string | null = null) =>
      ({ stage, type: null, reference, published: '2026-11-03', feedbackEnd, feedbackCount: 0, feedbackStatus: 'OPEN' })
    const one = (actType: string, ...publications: ReturnType<typeof pub>[]): EuInitiative =>
      ({ id: 20000, title: 'X', titleDe: 'X', actType, url, publications })
    const link = { kind: 'link', href: url, label: 'Rückmeldung im Portal der Kommission geben' }
    /** A door's second place, its day and its button. */
    const at = (section: string, deadline = '2027-01-08') => [section, deadline, [link]]
    const placed = (i: EuInitiative) => {
      const v = euInitiativeView(i, TODAY)
      return { quote: v.doors[0]?.quote ?? null, doors: v.doors.map((d) => [d.section, d.deadline, d.actions]) }
    }

    it('quotes the Commission\'s own sentence for the open stage, signed „Europäische Kommission"', () => {
      expect(placed(one('REG_DEL', pub('PLANNING_WORKFLOW', '2027-01-08')))).toEqual({
        quote: { text: 'Ihr Feedback wird bei der Entwicklung und Erarbeitung dieser Initiative berücksichtigt.', source: 'Europäische Kommission' },
        doors: [at('eu-konsultation')],
      })
      expect(placed(one('PROP_REG', pub('OPC_LAUNCHED', '2027-01-08')))).toEqual({
        quote: { text: 'Ihr Feedback wird bei der Entwicklung und Erarbeitung dieser Initiative berücksichtigt. Wir fassen alle eingehenden Rückmeldungen in einem Bericht zusammen und erläutern, wie wir ihnen Rechnung getragen haben.', source: 'Europäische Kommission' },
        doors: [at('eu-konsultation')],
      })
      // A draft act of the Commission: its own station holds the window.
      expect(placed(one('REG_DEL', pub('ISC_WORKFLOW', '2027-01-08')))).toEqual({
        quote: { text: 'Die Rückmeldungen werden bei der Fertigstellung dieser Initiative berücksichtigt.', source: 'Europäische Kommission' },
        doors: [at('eu-vorschlag')],
      })
      // Feedback on a legislative proposal: the adoption's sentence, in „Vorschlag".
      expect(placed(one('PROP_REG', pub('ADOPTION_WORKFLOW', '2027-01-08', 'COM(2026)900')))).toEqual({
        quote: { text: 'Alle eingegangenen Rückmeldungen werden von der Europäischen Kommission zusammengefasst und dem Europäischen Parlament und dem Rat vorgelegt, um in die Gesetzgebungsdebatte einfließen zu können.', source: 'Europäische Kommission' },
        doors: [at('eu-vorschlag')],
      })
    })

    it('quotes nothing where no sentence was read: an adoption that is no legislative proposal, a stage not in the table', () => {
      expect(placed(one('REG_DEL', pub('ADOPTION_WORKFLOW', '2027-01-08')))).toEqual({ quote: null, doors: [at('eu-vorschlag')] })
      expect(placed(one('COMMUNIC', pub('ADOPTION_WORKFLOW', '2027-01-08')))).toEqual({ quote: null, doors: [at('eu-vorschlag')] })
      expect(placed(one('PROP_REG', pub('ROADMAP', '2027-01-08')))).toEqual({ quote: null, doors: [at('eu-konsultation')] })
      expect(placed(one('PROP_REG', pub('INIT_PLANNED', '2027-01-08')))).toEqual({ quote: null, doors: [at('eu-konsultation')] })
    })

    it('gives each closing day its own door, named, with its own quote and its own second place (20.11.2026)', () => {
      // The Sondierung closes first, the draft act later: two cards, soonest first, each counting to its own day.
      const v = euInitiativeView(one('REG_DEL', pub('PLANNING_WORKFLOW', '2026-12-01'), pub('ISC_WORKFLOW', '2027-01-08')), TODAY)
      expect(v.doors.map((d) => [d.deadline, d.station, d.quote?.text])).toEqual([
        ['2026-12-01', 'Sondierung', 'Ihr Feedback wird bei der Entwicklung und Erarbeitung dieser Initiative berücksichtigt.'],
        ['2027-01-08', 'Entwurf eines Rechtsakts', 'Die Rückmeldungen werden bei der Fertigstellung dieser Initiative berücksichtigt.'],
      ])
      // Each door once more, at the end of its own window's section.
      expect(v.doors.map((d) => d.section)).toEqual(['eu-konsultation', 'eu-vorschlag'])
      expect(doorStationsShown(v.doors)).toBe(true)
      // Two days in one section: a short card for each there.
      const both = euInitiativeView(one('PROP_REG', pub('PLANNING_WORKFLOW', '2026-12-01'), pub('OPC_LAUNCHED', '2027-01-08')), TODAY)
      expect(both.doors.map((d) => d.station)).toEqual(['Sondierung', 'Öffentliche Konsultation'])
      // Two cards whose windows share a section: both short cards there, soonest first, each named, as at the top.
      expect(doorsIn(both.doors, 'eu-konsultation').map((d) => [d.door.deadline, d.door.station, d.actions])).toEqual([
        ['2026-12-01', 'Sondierung', [link]],
        ['2027-01-08', 'Öffentliche Konsultation', [link]],
      ])
    })

    it('names two proposals\' windows by their COM numbers, so two cards can be told apart (06.12.2026)', () => {
      const v = euInitiativeView(one('PROP_REG', pub('ADOPTION_WORKFLOW', '2027-01-15', 'COM(2026)1100'), pub('ADOPTION_WORKFLOW', '2027-01-18', 'COM(2026)1110')), TODAY)
      expect(v.doors.map((d) => d.station)).toEqual(['Rückmeldungen zu COM(2026)1100', 'Rückmeldungen zu COM(2026)1110'])
      // Without a COM number the stage's word stays.
      expect(euInitiativeView(one('PROP_REG', pub('ADOPTION_WORKFLOW', '2027-01-15')), TODAY).doors[0]!.station).toBe('Rückmeldungen zum Vorschlag')
    })

    describe('one block per proposal, where the Commission\'s station holds two or more (06.12.2026, maintainer)', () => {
      /** An adoption with its own window and someone who answered: a list to show. */
      const adopted = (id: number, feedbackEnd: string, reference: string | null) => ({ ...pub('ADOPTION_WORKFLOW', feedbackEnd, reference), id, feedbackCount: 5 })
      const vorschlag = (i: EuInitiative) => euInitiativeView(i, TODAY).sections.find((s) => s.id === 'vorschlag')!

      it('gives each proposal its block, named by its COM number, with its own frame, list and door', () => {
        const v = euInitiativeView(one('PROP_REG', adopted(26727, '2027-01-15', 'COM(2026)1100'), adopted(26810, '2027-01-18', 'COM(2026)1110')), TODAY)
        const s = v.sections.find((x) => x.id === 'vorschlag')!
        // Nothing belongs to no proposal: the section's own frame is empty and is not drawn.
        expect(s.facts).toEqual([])
        expect(s.groups!.map((g) => [g.heading, g.facts.map((f) => f.title), g.doorIds])).toEqual([
          // No „Nummer" row: the heading says it.
          ['COM(2026)1100', ['Annahme durch die Kommission', 'Rückmeldungen zum Vorschlag', 'Verfahren'], ['fenster-2027-01-15']],
          ['COM(2026)1110', ['Annahme durch die Kommission', 'Rückmeldungen zum Vorschlag', 'Verfahren'], ['fenster-2027-01-18']],
        ])
        expect(s.groups![1]!.facts.at(-1)!.parts).toEqual([{ href: '/eu-recht/vorschlag/2026/1110', label: 'Verfahren zu COM(2026)1110 im Monitor', internal: true }])
        // Each block its one list, under the plain heading: the sub-section names the proposal.
        expect(s.groups!.map((g) => feedbackBlocksOf(g.facts))).toEqual([
          [{ key: 'rueckmeldungen-20000-26727', heading: 'Wer Rückmeldung gegeben hat', initiative: 20000, publication: 26727 }],
          [{ key: 'rueckmeldungen-20000-26810', heading: 'Wer Rückmeldung gegeben hat', initiative: 20000, publication: 26810 }],
        ])
        // The parts the component draws: one per proposal, each with the section's credit line; every door of the section placed once.
        expect(sectionPartsOf(s).map((p) => [p.heading, p.credits.length > 0, p.doorIds])).toEqual([
          ['COM(2026)1100', true, ['fenster-2027-01-15']],
          ['COM(2026)1110', true, ['fenster-2027-01-18']],
        ])
        expect(doorsIn(v.doors, s.elementId).map((d) => d.door.id).sort()).toEqual(sectionPartsOf(s).flatMap((p) => p.doorIds).sort())
      })

      it('puts a door two proposals share under the later one\'s list, where the reading ends; the other list gets none', () => {
        const v = euInitiativeView(one('PROP_REG', adopted(1, '2027-01-15', 'COM(2026)1100'), adopted(2, '2027-01-15', 'COM(2026)1110')), TODAY)
        expect(v.doors.map((d) => d.id)).toEqual(['fenster-2027-01-15'])
        expect(v.sections.find((x) => x.id === 'vorschlag')!.groups!.map((g) => g.doorIds)).toEqual([[], ['fenster-2027-01-15']])
      })

      it('gives a proposal whose window closed no door, and one without a COM number a heading by its day', () => {
        const closedOne = { ...adopted(1, '2026-11-01', 'COM(2026)1100'), feedbackStatus: 'CLOSED' }
        const s = vorschlag(one('PROP_REG', closedOne, adopted(2, '2027-01-18', null)))
        expect(s.groups!.map((g) => [g.heading, g.doorIds])).toEqual([['COM(2026)1100', []], ['Vorschlag vom 03.11.2026', ['fenster-2027-01-18']]])
        // Without a COM number there is no proposal page to point to.
        expect(s.groups![1]!.facts.map((f) => f.title)).toEqual(['Annahme durch die Kommission', 'Rückmeldungen zum Vorschlag'])
      })

      it('counts two blocks that would read alike from the second on (06.12.2026, maintainer)', () => {
        const s = vorschlag(one('PROP_REG', adopted(1, '2027-01-15', null), adopted(2, '2027-01-18', null), adopted(3, '2027-01-19', 'COM(2026)1100')))
        expect(s.groups!.map((g) => g.heading)).toEqual(['Vorschlag vom 03.11.2026', 'Vorschlag vom 03.11.2026 (2)', 'COM(2026)1100'])
      })

      it('reads a COM number one way for the heading, the „Nummer" row and the door\'s name', () => {
        // A reference the proposal's page does not accept is no heading: the row keeps it, and the door names no block.
        const v = euInitiativeView(one('PROP_REG', adopted(1, '2027-01-15', 'COM(2026)1100 final'), adopted(2, '2027-01-18', ' COM(2026)1110 ')), TODAY)
        const s = v.sections.find((x) => x.id === 'vorschlag')!
        expect(s.groups!.map((g) => g.heading)).toEqual(['Vorschlag vom 03.11.2026', 'COM(2026)1110'])
        expect(s.groups![0]!.facts.find((f) => f.title === 'Nummer')!.parts).toEqual(['COM(2026)1100 final'])
        expect(s.groups![1]!.facts.some((f) => f.title === 'Nummer')).toBe(false)
        expect(v.doors.map((d) => d.station)).toEqual(['Rückmeldungen zum Vorschlag', 'Rückmeldungen zu COM(2026)1110'])
      })

      it('leaves a single proposal, and any other track, as one block without groups', () => {
        const single = vorschlag(one('PROP_REG', adopted(1, '2027-01-15', 'COM(2026)1100')))
        expect(single.groups).toBeUndefined()
        expect(single.facts.map((f) => f.title)).toEqual(['Annahme durch die Kommission', 'Nummer', 'Rückmeldungen zum Vorschlag', 'Verfahren'])
        expect(sectionPartsOf(single).map((p) => [p.heading, p.doorIds])).toEqual([[null, []]])
        // Two adoptions of a delegated act are no proposals.
        expect(vorschlag(one('REG_DEL', adopted(1, '2027-01-15', 'C(2026)1'), adopted(2, '2027-01-18', 'C(2026)2'))).groups).toBeUndefined()
      })
    })

    it('quotes for the windows a door counts down to', () => {
      // Two windows on the same day in two sections, with two sentences: no quote; the door once, in the later section, where the reading ends.
      expect(placed(one('REG_DEL', pub('PLANNING_WORKFLOW', '2027-01-08'), pub('ISC_WORKFLOW', '2027-01-08')))).toEqual({ quote: null, doors: [at('eu-vorschlag')] })
    })
  })

  it('gives every feedback period with contributions its fold, by the initiative\'s and the publication\'s numbers (step 4)', () => {
    const v = euInitiativeView(closed, TODAY)
    // „Konsultation": the Fahrplan (10) and the public consultation (146), each its own fold, each named by its fact.
    expect(feedbackBlocksOf(v.sections[0]!.facts)).toEqual([
      { key: 'rueckmeldungen-13192-15129', heading: 'Wer Rückmeldung gegeben hat (Fahrplan)', initiative: 13192, publication: 15129 },
      { key: 'rueckmeldungen-13192-15080', heading: 'Wer Rückmeldung gegeben hat (Öffentliche Konsultation)', initiative: 13192, publication: 15080 },
    ])
    // The Commission's station: the feedback on the proposal (22).
    expect(feedbackBlocksOf(v.sections[1]!.facts)).toEqual([{ key: 'rueckmeldungen-13192-15883', heading: 'Wer Rückmeldung gegeben hat', initiative: 13192, publication: 15883 }])
    // The two numbers and nothing else reach the client.
    for (const f of v.sections.flatMap((s) => s.facts)) if (f.feedback) expect(Object.keys(f.feedback).sort()).toEqual(['initiative', 'publication'])
    // No fold for a window nobody answered in, nor for one without the publication's number.
    const quiet: EuInitiative = { ...closed, publications: closed.publications.map((p) => (p.stage === 'ROADMAP' ? { ...p, feedbackCount: 0 } : p.stage === 'OPC_LAUNCHED' ? { ...p, id: null } : p)) }
    expect(feedbackBlocksOf(euInitiativeView(quiet, TODAY).sections[0]!.facts)).toEqual([])
  })

  it('says no duration and no countdown (rule D6)', () => {
    const words = JSON.stringify(euInitiativeView(closed, TODAY))
    expect(words).not.toMatch(/\bTage\b|noch \d|überfällig|verspätet/i)
  })
})

describe('no feed and no calendar of the open windows (16.11.2026)', () => {
  const SITE = 'https://example.test'
  const sourceOf = (quelle?: string) => {
    try {
      return feedSourceOf({ __query: quelle === undefined ? {} : { quelle } } satisfies FakeEvent as unknown as H3Event)
    } catch (e) {
      return e
    }
  }

  it('answers ?quelle=eu as any unknown source: 404 „Unbekannte Quelle", as on main', () => {
    const unknown: FakeError = { statusCode: 404, statusMessage: 'Unbekannte Quelle' }
    expect(sourceOf('xx')).toEqual(unknown)
    expect(sourceOf('eu')).toEqual(unknown)
    expect(sourceOf()).toBe('bund')
    expect(sourceOf('t')).toBe('t')
  })

  it('puts no window into the feed or the calendar', () => {
    expect(buildRssFeed(SITE, [])).not.toMatch(/eu-\d|Kommission/)
    expect(buildIcsCalendar(SITE, [])).not.toMatch(/eu-\d|Kommission/)
  })

  it('lists the open initiatives\' pages in the sitemap', () => {
    const xml = buildSitemap(SITE, [], [], [], [], [], ['/eu-recht/initiative/18953'])
    expect(xml).toContain(`<loc>${SITE}/eu-recht/initiative/18953</loc>`)
  })
})
