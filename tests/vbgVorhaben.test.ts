/**
 * Vorarlberg's pages per Gesetzesvorhaben (26.12.2026): the parser against
 * six recorded pages, and the reader over a stubbed network.
 *
 * The pages are cut to their article. A Stellungnahme whose submitter is not
 * certainly an organisation stands there as „Ada Muster", in its label and
 * in its address, and so does the file whose name said more than the name
 * the row prints: what a test finds of that name in an answer is a leak.
 */
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LgblLawMeta } from '../server/utils/laender/landLaws'
import type { LgblEntry } from '../server/utils/laender/lgblSearch'
import { LandEntryError, LandSourceError } from '../server/utils/laender/gate'
import { VBG_PROJECTS, parseVbgProject, parseVbgProjects, vbgBegutachtungen, vbgCoversFrom, vbgDraftOf, vbgProcedure, vbgStage, type VbgProject, type VbgRead } from '../server/utils/laender/vbgVorhaben'
import { splitGap } from '../shared/utils/gaps'

const fixture = (name: string) => readFileSync(new URL(`./fixtures/laender/${name}`, import.meta.url), 'utf8')
const LIST = fixture('vorarlberg-gesetzesvorhaben-2026-12-26.html')
/** The six projects of the cut list, in its order. */
const FILES = ['34986492', '34682067', 'antrag-60-2026', '33080071', '30112569', '30112569-zweites-gesetz'] as const
type File = typeof FILES[number]
const PAGE = Object.fromEntries(FILES.map((name) => [name, fixture(`vorarlberg-vorhaben-${name}.html`)])) as Record<File, string>
const LISTED = parseVbgProjects(LIST)
const urlOf = (name: File) => LISTED[FILES.indexOf(name)]!.url
const read = (name: File, html = PAGE[name]): VbgRead => ({ ...LISTED[FILES.indexOf(name)]!, project: parseVbgProject(html, urlOf(name)) })
const NAME_RE = /Ada|Muster/

/** The three laws as RIS gives them. */
const meta = (vorlage: string, beschluss: string): LgblLawMeta => ({ kurztitel: null, beschluss, periode: 'XXXII.', vorlage, vorlageUrl: null, antrag: null, antragUrl: null, ausschuss: null, ausschussUrl: null, materialien: null, materialienUrl: null })
const law = (nr: string, titel: string, datum: string, m: LgblLawMeta): LgblEntry => ({ nr: `LGBl. Nr. ${nr}`, typ: 'Landesgesetz', titel, datum, url: `https://www.ris.bka.gv.at/eli/lgbl/VO/${nr.split('/')[1]}/${nr.split('/')[0]}/${datum.replaceAll('-', '')}`, meta: m })
const CAMPING = law('34/2026', 'Gesetz über eine Änderung des Campingplatzgesetzes', '2026-07-10', meta('51/2026', '2026-05-13'))
const FIRST = law('44/2025', 'Gesetz über begleitende Regelungen zur Informationsfreiheit und landesspezifische Regelungen zum Datenschutz – Sammelnovelle', '2025-09-04', meta('93/2025', '2025-07-03'))
const SECOND = law('73/2025', 'Gesetz über eine Änderung des Gesetzes über landesspezifische Regelungen zum Datenschutz', '2025-12-04', meta('108/2025', '2025-10-01'))
const INDEX = [CAMPING, FIRST, SECOND]

const thrown = (fn: () => unknown): unknown => {
  try {
    fn()
  } catch (err) {
    return err
  }
  throw new Error('nothing thrown')
}

describe('the list of the Gesetzesvorhaben', () => {
  it('gives every entry with its page and whether it is closed', () => {
    expect(LISTED.map((e) => [e.title.slice(0, 48), e.closed])).toEqual([
      ['Gesetz über eine Änderung des Dienstrechtes der ', false],
      ['Gesetz über eine Änderung des Vergabenachprüfung', false],
      ['Gesetz über eine Änderung des Kinderbildungs- un', true],
      ['Gesetz über eine Änderung des Campingplatzgesetz', true],
      ['Gesetz über begleitende Regelungen zur Informati', true],
      ['Gesetz über eine Änderung des Gesetzes über land', true],
    ])
    expect(LISTED.every((e) => e.url.startsWith('https://vorarlberg.at/-/gesetz-'))).toBe(true)
  })

  it('is refused without one of its headings, without an entry, and with an address elsewhere', () => {
    expect(thrown(() => parseVbgProjects(LIST.replace('Derzeit laufende', 'Laufende')))).toBeInstanceOf(LandSourceError)
    expect(thrown(() => parseVbgProjects('<h2>Derzeit laufende Gesetzesvorhaben:</h2><h2>Kürzlich abgeschlossene Gesetzesvorhaben:</h2>'))).toBeInstanceOf(LandSourceError)
    expect(thrown(() => parseVbgProjects(LIST.replace('href="https://vorarlberg.at/-/', 'href="https://vorarlberg.example/-/')))).toBeInstanceOf(LandEntryError)
  })
})

describe('a page of a Gesetzesvorhaben', () => {
  it('gives a closed one from the draft to the Landesgesetzblatt', () => {
    const p = read('33080071').project
    expect(p).toMatchObject({ number: '33080071', deadline: '2026-03-16', antrag: null, unread: 0 })
    expect(p.documents.map((d) => d.title)).toEqual(['Begutachtungsentwurf', 'Erläuternde Bemerkungen', 'Textgegenüberstellung (Kunsttext)'])
    expect(p.vorlage).toMatchObject({ nr: '51/2026', text: expect.stringContaining('Teil%20A.pdf'), bericht: expect.stringContaining('Teil%20B.pdf') })
    expect(p.beschluss?.nr).toBe('51/2026')
    expect(p.lgbl).toMatchObject({ nr: 'LGBl. Nr. 34/2026', date: '2026-07-10' })
  })

  it('reads a project from a Selbstständiger Antrag, which had no Begutachtung', () => {
    expect(read('antrag-60-2026').project).toMatchObject({ number: null, deadline: null, documents: [], statements: [], antrag: '60/2026', beschluss: { nr: '60/2026' }, lgbl: { nr: 'LGBl. Nr. 39/2026' } })
  })

  it('goes by the labels: a heading missing or misspelt loses nothing', () => {
    // The Land's own page of 30112569 has no heading above its draft.
    expect(PAGE['30112569']).not.toContain('<h3>Begutachtungsentwurf</h3>')
    expect(read('30112569').project.documents).toHaveLength(3)
    const without = PAGE['33080071'].replace('<h3>Regierungsvorlage</h3>', '').replace('<h3>Externe Stellungnahmen</h3>', '<h3>Externe Stellungnahme:</h3>')
    expect(parseVbgProject(without, urlOf('33080071'))).toEqual(read('33080071').project)
  })

  it('names an organisation and nobody else, in no address either', () => {
    const { statements } = read('33080071').project
    expect(PAGE['33080071']).toMatch(NAME_RE)
    expect(statements.map((s) => s.name)).toEqual(['Wirtschaftskammer Vorarlberg', 'Gemeinde Vandans', null])
    expect(statements[0]!.url).toMatch(/^https:\/\/vorarlberg\.at\/documents\/302033\/33080071\/Wirtschaftskammer%20Vorarlberg\.pdf\//)
    // A file whose name says more than its label, and one without a name: the Land's page, numbered in its order.
    expect(statements.slice(1).map((s) => [s.url, s.onPage])).toEqual([2, 3].map((n) => [`${urlOf('33080071')}#stellungnahme-${n}`, true]))
    for (const name of FILES) expect(JSON.stringify(read(name).project), name).not.toMatch(NAME_RE)
  })

  /* The person who wrote for an organisation stands behind its name, in the
   * label and in the file's. `namedSubmitter` cuts the label; the address
   * would say the name all the same. */
  it.each([
    ['Wirtschaftskammer Vorarlberg – Ada Muster', 'Wirtschaftskammer+Vorarlberg+Ada+Muster.pdf'],
    ['Gemeinde Vandans; Ada Muster', 'Gemeinde+Vandans%3B+Ada+Muster.pdf'],
    ['Gemeinde Vandans, Bgm. Ada Muster', 'Gemeinde+Vandans%2C+Bgm.+Ada+Muster.pdf'],
    ['Gemeinde Vandans (Ada Muster)', 'Gemeinde+Vandans+%28Ada+Muster%29.pdf'],
    // The label says the organisation alone, the file the person: a surname of two letters is one, too.
    ['Gemeinde Vandans', 'Gemeinde+Vandans+Au.pdf'],
    ['Gemeinde Vandans', 'Gemeinde+Vandans+Ada+Muster.pdf'],
    ['Gemeinde Vandans', '%E0%A4%A.pdf'],
  ])('keeps no file whose name says more than the printed name: %s', (label, file) => {
    const html = PAGE['33080071'].replace(/<h3>Externe Stellungnahmen<\/h3>[\s\S]*/, `<h3>Externe Stellungnahmen</h3><p><a href="/documents/302033/33080071/${file}/00000000-0000-0000-0000-000000000009?t=0">${label}</a></p>`)
    const { statements } = parseVbgProject(html, urlOf('33080071'))
    expect(statements).toHaveLength(1)
    expect(statements[0]).toMatchObject({ url: `${urlOf('33080071')}#stellungnahme-1`, onPage: true })
    expect(JSON.stringify(statements)).not.toMatch(/Ada|Muster|\bAu\b|%E0/)
  })

  it('counts a document under an unknown label, and says neither its label nor its address', () => {
    const strange = PAGE['34682067'].replace('<h3>Regierungsvorlage</h3>', '<h3>Regierungsvorlage</h3> <p><a href="/documents/302033/1/Brief+Ada+Muster.pdf/00000000-0000-0000-0000-000000000009?t=0">Brief von Ada Muster</a></p>')
    const p = parseVbgProject(strange, urlOf('34682067'))
    expect(p).toEqual({ ...read('34682067').project, unread: 1 })
    expect(JSON.stringify(p)).not.toMatch(NAME_RE)
  })

  it('is refused without its article or its Begutachtung, in words that quote nothing of the page', () => {
    expect(thrown(() => parseVbgProject('<html></html>', urlOf('33080071')))).toBeInstanceOf(LandSourceError)
    const noFrist = thrown(() => parseVbgProject(PAGE['33080071'].replace('Ende der Begutachtungsfrist', 'Frist'), urlOf('33080071')))
    expect(noFrist).toBeInstanceOf(LandEntryError)
    expect(String(noFrist)).not.toMatch(NAME_RE)
    expect(String(noFrist)).not.toContain('documents')
  })
})

describe('one Begutachtung with two laws', () => {
  it('is one draft that carries both, whichever page the list names first', () => {
    for (const order of [['30112569', '30112569-zweites-gesetz'], ['30112569-zweites-gesetz', '30112569']] as const) {
      const groups = vbgBegutachtungen(order.map((name) => read(name)))
      expect(groups).toHaveLength(1)
      expect(vbgDraftOf(groups[0]!, INDEX)).toMatchObject({
        id: 'vbg-30112569',
        title: FIRST.titel,
        deadline: '2025-04-10',
        stage: { station: 'bgbl', detail: 'LGBl. Nr. 44/2025', date: '2025-09-04' },
        furtherLaws: [{ title: SECOND.titel, url: urlOf('30112569-zweites-gesetz'), vorlage: '108/2025', stage: { station: 'bgbl', detail: 'LGBl. Nr. 73/2025', date: '2025-12-04' } }],
      })
    }
  })

  it('stands at the law\'s day where only the second law\'s page is left', () => {
    expect(vbgDraftOf(vbgBegutachtungen([read('30112569-zweites-gesetz')])[0]!, INDEX)).toMatchObject({ deadline: null, placedAt: '2025-12-04' })
  })

  it('leaves a project without a draft out', () => {
    expect(vbgBegutachtungen(FILES.map((name) => read(name))).map((b) => b.number)).toEqual(['34986492', '34682067', '33080071', '30112569'])
  })
})

describe('how far a project came', () => {
  const project = (over: Partial<VbgProject>): VbgProject => ({ number: '1', deadline: '2026-01-31', documents: [], statements: [], vorlage: null, antrag: null, beschluss: null, lgbl: null, unread: 0, ...over })
  const running = (over: Partial<VbgProject>): VbgRead => ({ title: 'Gesetz über eine Änderung des Baugesetzes', url: 'https://vorarlberg.at/-/x', closed: false, project: project(over) })
  const vorlage = { nr: '7/2026', text: 'https://vorarlberg.at/documents/1/1/a.pdf', bericht: null }
  const beschluss = { nr: '7/2026', url: 'https://vorarlberg.at/documents/1/1/b.pdf' }

  it('says the station the Land\'s page reached, without a day the page does not give', () => {
    expect(vbgStage(running({}), INDEX)).toBeNull()
    expect(vbgStage(running({ vorlage }), INDEX)).toEqual({ station: 'rv', label: 'Im Landtag', detail: 'Nr. 7/2026', date: null })
    expect(vbgStage(running({ vorlage, beschluss }), INDEX)).toEqual({ station: 'parlament', label: 'Im Landtag beschlossen', detail: null, date: null })
  })

  it('says nothing where the page contradicts itself, is not read in full or is closed without a law', () => {
    expect(vbgStage(running({ vorlage, beschluss: { ...beschluss, nr: '8/2026' } }), INDEX)).toBe('unknown')
    expect(vbgStage(running({ unread: 1 }), INDEX)).toBe('unknown')
    expect(vbgStage({ ...running({ vorlage, beschluss }), closed: true }, INDEX)).toBe('unknown')
  })

  it('holds the Landesgesetzblatt against RIS, and keeps the Land\'s line where RIS does not have it', () => {
    const camping = read('33080071')
    expect(vbgStage(camping, INDEX)).toEqual({ station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 34/2026', date: '2026-07-10', url: CAMPING.url })
    // The number belongs to a law of another matter and another Vorlage.
    expect(vbgStage(camping, [{ ...FIRST, nr: CAMPING.nr }])).toBe('unknown')
    for (const index of [null, []]) expect(vbgStage(camping, index)).toMatchObject({ detail: 'LGBl. Nr. 34/2026', date: '2026-07-10', url: camping.project.lgbl!.url })
  })

  it('gives the steps with the Beschluss\'s day from RIS, and none for a page that contradicts itself', () => {
    const camping = read('33080071')
    const { procedure, landtag, procedureFrom } = vbgProcedure(camping, vbgStage(camping, INDEX), INDEX)
    expect(procedureFrom).toBe('project')
    expect(procedure?.map((s) => [s.station, s.date, s.label])).toEqual([
      ['rv', null, 'Regierungsvorlage, Nr. 51/2026'],
      ['parlament', '2026-05-13', 'Gesetzesbeschluss, Nr. 51/2026'],
      ['bgbl', '2026-07-10', 'Kundmachung, LGBl. Nr. 34/2026'],
    ])
    expect(landtag?.decision).toEqual({ date: '2026-05-13', vote: null })
    expect(vbgProcedure(camping, 'unknown', INDEX)).toMatchObject({ procedure: null, landtag: null })
  })

  it('covers the laws from the oldest Landesgesetzblatt of the closed projects on', () => {
    expect(vbgCoversFrom(FILES.map((name) => read(name)))).toBe('2025-09-04')
    expect(vbgCoversFrom([read('34682067')])).toBeNull()
  })
})

/* ------------------------------------------------------------------ *
 * The reader
 * ------------------------------------------------------------------ */

const { fetchLgblIndex } = vi.hoisted(() => ({ fetchLgblIndex: vi.fn<() => Promise<unknown>>() }))
vi.mock('../server/utils/laender/lgblIndex', () => ({ fetchLgblIndex, lgblXmlUrl: vi.fn(), lgblRecord: vi.fn(async () => null) }))
vi.mock('../server/utils/laender/texts/kundmachung', () => ({ RESOLVED: {}, resolveKundmachung: vi.fn(async () => ({ value: null, complete: true })) }))
// The pace is `SitePacer`'s own test; here it would cost 1.5 s a page.
vi.mock('../server/utils/laender/session', async (original) => {
  const real = await original<typeof import('../server/utils/laender/session')>()
  return { ...real, SitePacer: class extends real.SitePacer { override async turn() {} override block() {} } }
})
vi.stubGlobal('defineCachedFunction', <A extends unknown[], R>(fn: (...args: A) => R) => fn)

const { landJoins, readLaender, readLaenderInWindow, readLandDraft, vbgProjectsState } = await import('../server/utils/laender/sources')
const { readLandLawPage } = await import('../server/utils/laender/landLawsService')
const { VBG_LIST, VBG_STATEMENTS_GAP, VBG_STATEMENTS_UNREAD } = await import('../server/utils/laender/vorarlberg')

/** The page of the running Begutachtungen of 30.10.2026: 34682067, which the projects hold as well, and 34773103, which they do not. */
const RUNNING = fixture('vorarlberg-2026-10-30.html')
const GP = { from: '2024-10-24', to: null }
const served = new Map<string, string>()
const warned: string[] = []

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-05T10:00:00+01:00'))
  served.clear()
  served.set(VBG_LIST, RUNNING)
  served.set(VBG_PROJECTS, LIST)
  for (const name of FILES) served.set(urlOf(name), PAGE[name])
  vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
    const html = served.get(input instanceof Request ? input.url : String(input))
    return html === undefined ? new Response('not here', { status: 404 }) : new Response(html, { status: 200, headers: { 'content-type': 'text/html' } })
  }))
  fetchLgblIndex.mockReset().mockResolvedValue(INDEX)
  warned.length = 0
  vi.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => void warned.push(args.map(String).join(' ')))
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const readAll = () => readLaenderInWindow(GP, 'all', ['vbg'])

describe('Vorarlberg\'s drafts', () => {
  it('are the running ones and the projects\', each once, with the projects\' list as the address', async () => {
    const { items, sources } = await readAll()
    expect(items.map((d) => d.id).sort()).toEqual(['vbg-30112569', 'vbg-33080071', 'vbg-34682067', 'vbg-34773103', 'vbg-34986492'])
    expect(sources).toEqual([{ land: 'vbg', state: 'ok', listUrl: VBG_PROJECTS }])
    // The running one is the same draft on both pages; the project's says how far it came.
    expect(items.find((d) => d.id === 'vbg-34682067')).toMatchObject({ deadline: '2026-11-10', active: true, stage: { station: 'rv' } })
  })

  it('that run are read off the page of the running Begutachtungen alone', async () => {
    const running = await readLaender()
    expect(running.items.filter((d) => d.land === 'vbg').map((d) => [d.id, d.stage])).toEqual([['vbg-34682067', null], ['vbg-34773103', null]])
    expect(running.sources.find((s) => s.land === 'vbg')).toEqual({ land: 'vbg', state: 'ok', listUrl: VBG_LIST })
  })

  it('stand without the one whose page does not read or answer, and the state names it', async () => {
    served.set(urlOf('33080071'), PAGE['33080071'].replace('Ende der Begutachtungsfrist', 'Frist'))
    served.delete(urlOf('34682067'))
    const { items, sources } = await readAll()
    expect(items.map((d) => d.id)).not.toContain('vbg-33080071')
    expect(items).toHaveLength(4)
    const entry = (name: File, state: 'unavailable' | 'unreadable') => ({ title: LISTED[FILES.indexOf(name)]!.title, url: urlOf(name), state })
    expect(sources[0]).toMatchObject({ state: 'ok', unreadEntries: [entry('34682067', 'unavailable'), entry('33080071', 'unreadable')] })
    expect(await vbgProjectsState()).toEqual({ read: 4, unreadable: 1, unavailable: 1 })
    expect(warned.length).toBeGreaterThan(0)
    expect(warned.join('\n')).not.toMatch(NAME_RE)
    expect(warned.join('\n')).not.toContain('/documents/')
  })

  it('are „gerade nicht abrufbar" where the projects\' list itself does not read, never fewer without a word', async () => {
    served.set(VBG_PROJECTS, '<html></html>')
    expect(await readAll()).toMatchObject({ items: [], sources: [{ land: 'vbg', state: 'unavailable' }] })
    expect((await readLaender()).items.some((d) => d.land === 'vbg')).toBe(true)
  })

  it('wait two seconds for the pages after a start, no longer', async () => {
    vi.useRealTimers()
    let answer = () => {}
    const answered = new Promise<void>((resolve) => { answer = resolve })
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
      const url = input instanceof Request ? input.url : String(input)
      if (url === VBG_PROJECTS) await answered
      return new Response(served.get(url), { status: 200 })
    }))
    const from = Date.now()
    expect((await readAll()).sources[0]!.state).toBe('unavailable')
    expect(Date.now() - from).toBeLessThan(4_000)
    // The site's one place is given back (`HOST_CONCURRENCY`).
    answer()
  })
})

describe('a draft of Vorarlberg on its page', () => {
  it('has the way, the Stellungnahmen and the comparisons\' texts from its project\'s page', async () => {
    const d = (await readLandDraft('vbg', '33080071'))!
    expect(d).toMatchObject({ listUrl: VBG_PROJECTS, procedureFrom: 'project', statementsGap: null, statementsUrl: urlOf('33080071') })
    expect(d.statements).toHaveLength(3)
    expect(d.procedure?.map((s) => s.station)).toEqual(['rv', 'parlament', 'bgbl'])
    expect(JSON.stringify(d)).not.toMatch(NAME_RE)
  })

  it('says of a draft without a project yet where its Stellungnahmen will stand, and whose gap it is', async () => {
    const d = (await readLandDraft('vbg', '34773103'))!
    expect(d).toMatchObject({ statements: null, statementsGap: VBG_STATEMENTS_GAP, listUrl: VBG_LIST })
    expect(splitGap(d.statementsGap)?.kind).toBe('notPublished')
    // With a page unread, „no project yet" is not proven.
    served.delete(urlOf('34986492'))
    expect((await readLandDraft('vbg', '34773103'))!.statementsGap).toBe(VBG_STATEMENTS_UNREAD)
  })

  it('counts a document it does not know, and claims no Stellungnahmen where that could be one', async () => {
    served.set(urlOf('34986492'), PAGE['34986492'].replace('<div class="clearfix">', '<p><a href="/documents/302033/1/Ada+Muster.pdf/00000000-0000-0000-0000-000000000009?t=0">Ada Muster</a></p><div class="clearfix">'))
    const d = (await readLandDraft('vbg', '34986492'))!
    expect(d).toMatchObject({ documentsUnread: 1, statements: null, draft: { stage: 'unknown' } })
    expect(splitGap(d.statementsGap)?.kind).toBe('unreadable')
    expect(JSON.stringify(d)).not.toMatch(NAME_RE)
  })

  it('is gone only where every page was read', async () => {
    await expect(readLandDraft('vbg', '99999999')).rejects.toMatchObject({ statusCode: 410 })
    served.delete(urlOf('34986492'))
    await expect(readLandDraft('vbg', '99999999')).rejects.toMatchObject({ statusCode: 503 })
  })
})

describe('Vorarlberg\'s laws', () => {
  it('are joined to the draft each came of, the second law of a draft as well', async () => {
    const joined = (await landJoins('vbg'))!
    expect([...joined.joins]).toEqual(expect.arrayContaining([['34/2026', 'vbg-33080071'], ['44/2025', 'vbg-30112569'], ['73/2025', 'vbg-30112569']]))
    expect(joined.coversFrom).toBe('2025-09-04')
    // A page unread: a law without a draft could be the one whose draft is on it.
    served.delete(urlOf('33080071'))
    expect((await landJoins('vbg'))!.coversFrom).toBeNull()
  })

  it('leads the second law of a draft to the draft by its title, and keeps its page', async () => {
    const path = '/laender/vorarlberg/entwuerfe/30112569'
    expect(await readLandLawPage('vbg', 2025, 73)).toMatchObject({ draftPath: null, secondOf: { title: FIRST.titel, path } })
    const first = (await readLandLawPage('vbg', 2025, 44))!
    expect(first.draftPath).toBe(path)
    expect(first.secondOf).toBeUndefined()
  })
})
