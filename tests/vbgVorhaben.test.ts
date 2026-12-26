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
import { VBG_PROJECTS, parseVbgProject, parseVbgProjects, vbgBegutachtungen, vbgCoversFrom, vbgDraftOf, vbgLawUntold, vbgProcedure, vbgStage, type VbgListed, type VbgProject, type VbgRead } from '../server/utils/laender/vbgVorhaben'
import { landFurtherLaws } from '../app/utils/landDraftFacts'
import { landStationView } from '../app/utils/landStationView'
import { landStations } from '../app/utils/spine'
import { splitGap } from '../shared/utils/gaps'
import { furtherLawsDe } from '../shared/utils/laender'

const fixture = (name: string) => readFileSync(new URL(`./fixtures/laender/${name}`, import.meta.url), 'utf8')
const LIST = fixture('vorarlberg-gesetzesvorhaben-2026-12-26.html')
/** The six projects of the cut list, in its order. */
const FILES = ['34986492', '34682067', 'antrag-60-2026', '33080071', '30112569', '30112569-zweites-gesetz'] as const
type File = typeof FILES[number]
const PAGE = Object.fromEntries(FILES.map((name) => [name, fixture(`vorarlberg-vorhaben-${name}.html`)])) as Record<File, string>
const LISTED = parseVbgProjects(LIST)
const entryOf = (name: File): VbgListed => LISTED[FILES.indexOf(name)]!
const urlOf = (name: File) => entryOf(name).url
const read = (name: File, html = PAGE[name]): VbgRead => ({ ...entryOf(name), project: parseVbgProject(html, entryOf(name)) })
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

  it('holds a page once that stands under both headings, as a closed one', () => {
    const block = `<div class="avlr-standard-ap-mit-bild">${LIST.split('<div class="avlr-standard-ap-mit-bild">').at(-1)!}`
    const twice = parseVbgProjects(LIST.replace('<div class="avlr-standard-ap-mit-bild">', `${block}<div class="avlr-standard-ap-mit-bild">`))
    expect(twice).toHaveLength(LISTED.length)
    expect(twice.find((e) => e.url === LISTED.at(-1)!.url)?.closed).toBe(true)
  })
})

describe('a page of a Gesetzesvorhaben', () => {
  it('gives a closed one from the draft to the Landesgesetzblatt', () => {
    const p = read('33080071').project
    expect(p).toMatchObject({ number: '33080071', deadline: '2026-03-16', antrag: null, unknownDocuments: 0 })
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
    expect(read('33080071', without)).toEqual(read('33080071'))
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
    const { statements } = read('33080071', html).project
    expect(statements).toHaveLength(1)
    expect(statements[0]).toMatchObject({ url: `${urlOf('33080071')}#stellungnahme-1`, onPage: true })
    expect(JSON.stringify(statements)).not.toMatch(/Ada|Muster|\bAu\b|%E0/)
  })

  it('counts a document under an unknown label, and says neither its label nor its address', () => {
    const strange = PAGE['34682067'].replace('<h3>Regierungsvorlage</h3>', '<h3>Regierungsvorlage</h3> <p><a href="/documents/302033/1/Brief+Ada+Muster.pdf/00000000-0000-0000-0000-000000000009?t=0">Brief von Ada Muster</a></p>')
    const p = read('34682067', strange).project
    expect(p).toEqual({ ...read('34682067').project, unknownDocuments: 1 })
    expect(JSON.stringify(p)).not.toMatch(NAME_RE)
  })

  /* The recorded pages set their documents under the headings; one of them could stand in one. */
  it('reads a document linked inside a heading as any other, and counts one it does not know', () => {
    const link = (label: string) => `<h3><a href="/documents/302033/1/a.pdf/00000000-0000-0000-0000-000000000009?t=0">${label}</a></h3>`
    const page = (html: string) => read('34986492', PAGE['34986492'].replace('<div class="clearfix">', `${html}<div class="clearfix">`)).project
    const known = read('34986492').project
    expect(page(link('Regierungsvorlage 9/2026 Teil A'))).toMatchObject({ vorlage: { nr: '9/2026' }, unknownDocuments: 0 })
    expect(page(link('Ada Muster'))).toEqual({ ...known, unknownDocuments: 1 })
    // The heading itself opens the section its link stands in.
    expect(page(link('Externe Stellungnahme: Ada Muster'))).toMatchObject({ statements: [{ name: null, onPage: true }], unknownDocuments: 0 })
  })

  it('counts what it cannot place: another host, no label', () => {
    const link = (href: string, label: string) => PAGE['34986492'].replace('<div class="clearfix">', `<p><a href="${href}">${label}</a></p><div class="clearfix">`)
    const FILE = '/documents/302033/1/a.pdf/00000000-0000-0000-0000-000000000009?t=0'
    const known = read('34986492').project
    expect(known.unknownDocuments).toBe(0)
    // The Land's own address in full is the same document.
    expect(read('34986492', link(`https://vorarlberg.at${FILE}`, 'Regierungsvorlage 9/2026 Teil A')).project).toEqual(read('34986492', link(FILE, 'Regierungsvorlage 9/2026 Teil A')).project)
    expect(read('34986492', link(FILE, 'Regierungsvorlage 9/2026 Teil A')).project).toMatchObject({ vorlage: { nr: '9/2026' }, unknownDocuments: 0 })
    for (const html of [
      link(`https://vorarlberg.example${FILE}`, 'Regierungsvorlage 9/2026 Teil A'),
      link(FILE, '&nbsp;'),
    ]) expect(read('34986492', html).project).toEqual({ ...known, unknownDocuments: 1 })
  })

  it.each([
    ['a second Vorlage', 'Regierungsvorlage 52/2026 Teil A'],
    ['the Bericht of another Vorlage', 'Regierungsvorlage 52/2026 Teil B'],
    ['a second Beschluss', 'Gesetzesbeschluss 52/2026'],
    ['a second Landesgesetzblatt', 'Landesgesetzblatt Nr. 35/2026 vom 10. Juli 2026'],
  ])('contradicts itself with %s under another number: no document we do not know, and no stage', (_, label) => {
    const beside = (html: string) => html.replace('<h3>Regierungsvorlage</h3>', `<h3>Regierungsvorlage</h3><p><a href="/documents/302033/1/a.pdf/00000000-0000-0000-0000-000000000009?t=0">${label}</a></p>`)
    // The Bericht the page has is taken off, or the other one would only be the second.
    const html = label.endsWith('Teil B') ? PAGE['33080071'].replace(/<a [^>]*>(?:(?!<\/a>)[\s\S])*Teil B(?:(?!<\/a>)[\s\S])*<\/a>/, '') : PAGE['33080071']
    const contradicting = read('33080071', beside(html))
    expect(contradicting.project).toMatchObject({ contradicts: true, unknownDocuments: 0 })
    expect(vbgStage(contradicting, INDEX)).toEqual({ stage: 'unknown', stageGap: 'unreadable' })
  })

  it('contradicts itself with a Bericht whose Vorlage it does not have, while the Frist runs as well', () => {
    const html = PAGE['34986492'].replace('<div class="clearfix">', '<p><a href="/documents/302033/1/a.pdf/00000000-0000-0000-0000-000000000009?t=0">Regierungsvorlage 9/2026 Teil B</a></p><div class="clearfix">')
    const r = read('34986492', html)
    expect(r.project).toMatchObject({ vorlage: null, contradicts: true, unknownDocuments: 0 })
    expect(vbgStage(r, INDEX, r.project.deadline!)).toEqual({ stage: 'unknown', stageGap: 'unreadable' })
  })

  it('is refused without its Begutachtung, in words that quote nothing of the page', () => {
    const noFrist = thrown(() => read('33080071', PAGE['33080071'].replace('Ende der Begutachtungsfrist', 'Frist')))
    expect(noFrist).toBeInstanceOf(LandEntryError)
    expect(String(noFrist)).not.toMatch(NAME_RE)
    expect(String(noFrist)).not.toContain('documents')
  })

  it('without its article is another page than the known one where it still carries the title, else no answer', () => {
    expect(thrown(() => read('33080071', `<h1>${entryOf('33080071').title}</h1>`))).toBeInstanceOf(LandEntryError)
    expect(thrown(() => read('33080071', '<h1>Wartungsarbeiten</h1>'))).toBeInstanceOf(LandSourceError)
  })
})

describe('one Begutachtung with two laws', () => {
  it('is one draft that carries both, whichever page the list names first', () => {
    for (const order of [['30112569', '30112569-zweites-gesetz'], ['30112569-zweites-gesetz', '30112569']] as const) {
      const groups = vbgBegutachtungen(order.map((name) => read(name)), [])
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

  it('stands at the law\'s day where only the second law\'s page is left, and is left out while the first\'s is unread, no other page', () => {
    const second = [read('30112569-zweites-gesetz')]
    expect(second[0]!.project.pointsTo).toBe(urlOf('30112569'))
    expect(vbgDraftOf(vbgBegutachtungen(second, [])[0]!, INDEX)).toMatchObject({ deadline: null, placedAt: '2025-12-04' })
    expect(vbgBegutachtungen(second, [entryOf('34986492')])).toHaveLength(1)
    expect(vbgBegutachtungen(second, [entryOf('34986492'), entryOf('30112569')])).toEqual([])
  })

  it('has nothing to tell of the second law while the Frist on the first one\'s page runs', () => {
    const bare = (name: File, deadline: string | null): VbgRead => ({ ...read(name), closed: false, project: { ...read(name).project, deadline, vorlage: null, beschluss: null, lgbl: null, unknownDocuments: 1 } })
    const draft = (deadline: string) => vbgDraftOf(vbgBegutachtungen([bare('30112569', deadline), bare('30112569-zweites-gesetz', null)], [])[0]!, INDEX)
    expect(draft('2999-12-31')).toMatchObject({ stage: null, furtherLaws: [{ stage: null }] })
    expect(draft('2025-04-10')).toMatchObject({ stage: 'unknown', furtherLaws: [{ stage: 'unknown', stageGap: 'unreadable' }] })
  })

  it('claims nothing of the second law, nor of the first, that RIS alone could say', () => {
    const [first, second] = [read('30112569'), read('30112569-zweites-gesetz')]
    const atVorlage = (r: VbgRead): VbgRead => ({ ...r, closed: false, project: { ...r.project, beschluss: null, lgbl: null } })
    const draft = vbgDraftOf(vbgBegutachtungen([first, atVorlage(second)], [])[0]!, null)
    expect(draft.furtherLaws).toMatchObject([{ stage: { station: 'rv' }, lgblSearch: 'nicht-abrufbar' }])
    expect(furtherLawsDe(draft)).toBe('ein weiteres Gesetz aus dem Entwurf')
    expect(landFurtherLaws('vbg', draft.furtherLaws)[0]).toMatchObject({ stand: 'Im Landtag', gap: { kind: 'unavailable' } })
    // With RIS read, the claim has its proof.
    expect(furtherLawsDe(vbgDraftOf(vbgBegutachtungen([first, atVorlage(second)], [])[0]!, [FIRST]))).toBe('ein weiteres Gesetz aus dem Entwurf ist noch nicht kundgemacht')
    // The first law's own row says where it stands, RIS or not.
    const alone = vbgDraftOf(vbgBegutachtungen([atVorlage(first)], [])[0]!, null)
    expect(alone).toMatchObject({ stage: { station: 'rv' }, lgblSearch: 'nicht-abrufbar' })
    expect(landStations(alone).map((s) => [s.id, s.state, s.facts])).toEqual(landStations({ ...alone, lgblSearch: undefined }).map((s) => [s.id, s.state, s.facts]))
  })

  it('leaves a project without a draft out', () => {
    expect(vbgBegutachtungen(FILES.map((name) => read(name)), []).map((b) => b.number)).toEqual(['34986492', '34682067', '33080071', '30112569'])
  })
})

describe('how far a project came', () => {
  const project = (over: Partial<VbgProject>): VbgProject => ({ number: '1', deadline: '2026-01-31', documents: [], statements: [], vorlage: null, antrag: null, beschluss: null, lgbl: null, pointsTo: null, contradicts: false, unknownDocuments: 0, ...over })
  const running = (over: Partial<VbgProject>): VbgRead => ({ title: 'Gesetz über eine Änderung des Baugesetzes', url: 'https://vorarlberg.at/-/x', closed: false, project: project(over) })
  const vorlage = { nr: '7/2026', text: 'https://vorarlberg.at/documents/1/1/a.pdf', bericht: null }
  const beschluss = { nr: '7/2026', url: 'https://vorarlberg.at/documents/1/1/b.pdf' }

  it('says the station the Land\'s page reached, without a day the page does not give', () => {
    expect(vbgStage(running({}), INDEX)).toEqual({ stage: null })
    expect(vbgStage(running({ vorlage }), INDEX)).toEqual({ stage: { station: 'rv', label: 'Im Landtag', detail: 'Nr. 7/2026', date: null } })
    expect(vbgStage(running({ vorlage, beschluss }), INDEX)).toEqual({ stage: { station: 'parlament', label: 'Im Landtag beschlossen', detail: null, date: null } })
  })

  it('says why it knows nothing: a page that contradicts itself or is not read in full, a closed one without a law', () => {
    const unreadable = { stage: 'unknown', stageGap: 'unreadable' }
    expect(vbgStage(running({ vorlage, beschluss: { ...beschluss, nr: '8/2026' } }), INDEX)).toEqual(unreadable)
    expect(vbgStage(running({ unknownDocuments: 1 }), INDEX, '2026-02-01')).toEqual(unreadable)
    // Nothing came of a draft whose Frist runs, whatever that document is; of one that shows more, the page says it.
    expect(vbgStage(running({ unknownDocuments: 1 }), INDEX, '2026-01-31')).toEqual({ stage: null })
    expect(vbgStage(running({ unknownDocuments: 1, vorlage }), INDEX, '2026-01-31')).toMatchObject({ stage: { station: 'rv' } })
    const closed = { ...running({ vorlage, beschluss }), closed: true }
    expect(vbgStage(closed, INDEX)).toEqual({ stage: 'unknown', stageGap: 'noLaw' })
    // Without RIS nobody can say that no law came of it: a source that failed, not a gap of the Land's.
    expect(vbgStage(closed, null)).toEqual({ stage: 'unknown' })
    expect(vbgDraftOf({ number: '1', main: closed, further: [] }, null)).toMatchObject({ stage: 'unknown', lgblSearch: 'nicht-abrufbar' })
  })

  it('finds the Landesgesetzblatt in RIS by the Vorlage or the Antrag where the Land\'s page does not have it yet', () => {
    const found = law('9/2026', 'Gesetz über eine Änderung des Baugesetzes', '2026-03-02', meta('7/2026', '2026-02-04'))
    const stage = { station: 'bgbl', label: 'Kundgemacht', detail: found.nr, date: found.datum, url: found.url, from: 'ris' }
    expect(vbgStage(running({ vorlage, beschluss }), [...INDEX, found])).toEqual({ stage })
    expect(vbgStage(running({ antrag: '7/2026' }), [{ ...found, meta: { ...found.meta!, vorlage: null, antrag: '7/2026' } }])).toEqual({ stage })
  })

  it('holds the Landesgesetzblatt against RIS, and keeps the Land\'s line where RIS does not have it', () => {
    const camping = read('33080071')
    expect(vbgStage(camping, INDEX)).toEqual({ stage: { station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 34/2026', date: '2026-07-10', url: CAMPING.url, from: 'ris' } })
    // The number belongs to a law of another matter and another Vorlage.
    expect(vbgStage(camping, [{ ...FIRST, nr: CAMPING.nr }])).toEqual({ stage: 'unknown', stageGap: 'unreadable' })
    // Or to a Verordnung, even one of the same matter: no „RIS does not have it".
    expect(vbgStage(camping, [{ ...CAMPING, typ: 'Verordnung' }])).toEqual({ stage: 'unknown', stageGap: 'unreadable' })
    for (const index of [null, []]) expect(vbgStage(camping, index)).toMatchObject({ stage: { detail: 'LGBl. Nr. 34/2026', date: '2026-07-10', url: camping.project.lgbl!.url, from: 'land' } })
  })

  it('gives the steps with the Beschluss\'s day from RIS, and the page\'s documents alone where the stage is unknown', () => {
    const camping = read('33080071')
    const steps = (index: LgblEntry[] | null, stage = vbgStage(camping, index).stage) => vbgProcedure(camping, stage, index)
    expect(steps(INDEX).procedureFrom).toBe('project')
    expect(steps(INDEX).procedure?.map((s) => [s.station, s.date, s.label])).toEqual([
      ['rv', null, 'Regierungsvorlage, Nr. 51/2026'],
      ['parlament', '2026-05-13', 'Gesetzesbeschluss, Nr. 51/2026'],
      ['bgbl', '2026-07-10', 'Kundmachung, LGBl. Nr. 34/2026'],
    ])
    expect(steps(INDEX).landtag?.decision).toEqual({ date: '2026-05-13', vote: null })
    expect(steps(INDEX, 'unknown').procedure?.map((s) => [s.station, s.date])).toEqual([['rv', null], ['parlament', null]])
  })

  it('leaves a law untold on a page that contradicts itself or holds an unknown document, not while the Frist runs, nor where the Land closed it without one', () => {
    const untold = (r: VbgRead, today = '2026-02-01') => vbgLawUntold(r, INDEX, today)
    expect(untold(running({}))).toBe(false)
    expect(untold(running({ vorlage, beschluss: { ...beschluss, nr: '8/2026' } }))).toBe(true)
    expect(untold(running({ unknownDocuments: 1, vorlage }))).toBe(true)
    expect(untold(running({ unknownDocuments: 1 }))).toBe(true)
    expect(untold(running({ unknownDocuments: 1 }), '2026-01-31')).toBe(false)
    expect(untold({ ...running({ vorlage, beschluss }), closed: true })).toBe(false)
    const camping = read('33080071')
    expect(untold({ ...camping, project: { ...camping.project, unknownDocuments: 1 } })).toBe(false)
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
// The pace and the silence after a refusal are `vbgPace.test.ts`; here they would cost 1.5 s a page.
vi.mock('../server/utils/laender/session', async (original) => {
  const real = await original<typeof import('../server/utils/laender/session')>()
  return { ...real, SitePacer: class extends real.SitePacer { override async turn() {} override block() {} } }
})
vi.stubGlobal('defineCachedFunction', <A extends unknown[], R>(fn: (...args: A) => R) => fn)

/* Loaded anew for each test: the reader keeps each page's last good reading (`vbgLastRead`). */
let sources: typeof import('../server/utils/laender/sources')
let laws: typeof import('../server/utils/laender/landLawsService')
const { VBG_LIST, VBG_STATEMENTS_GAP, VBG_STATEMENTS_GONE, VBG_STATEMENTS_UNREAD, VBG_STATEMENTS_UNREADABLE } = await import('../server/utils/laender/vorarlberg')

/** The page of the running Begutachtungen of 30.10.2026: 34682067, which the projects hold as well, and 34773103, which they do not. */
const RUNNING = fixture('vorarlberg-2026-10-30.html')
const GP = { from: '2024-10-24', to: null }
const served = new Map<string, string>()
const warned: string[] = []

beforeEach(async () => {
  vi.resetModules()
  sources = await import('../server/utils/laender/sources')
  laws = await import('../server/utils/laender/landLawsService')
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

/** Two days on: past the day a page's last good reading stands in for one that does not answer. */
const twoDaysOn = () => vi.setSystemTime(Date.now() + 2 * 24 * 60 * 60 * 1000)

const readAll = () => sources.readLaenderInWindow(GP, 'all', ['vbg'])

describe('Vorarlberg\'s drafts', () => {
  it('are the running ones and the projects\', each once, with the projects\' list as the address', async () => {
    const { items, sources: states } = await readAll()
    expect(items.map((d) => d.id).sort()).toEqual(['vbg-30112569', 'vbg-33080071', 'vbg-34682067', 'vbg-34773103', 'vbg-34986492'])
    expect(states).toEqual([{ land: 'vbg', state: 'ok', listUrl: VBG_PROJECTS }])
    // The running one is the same draft on both pages; the project's says how far it came.
    expect(items.find((d) => d.id === 'vbg-34682067')).toMatchObject({ deadline: '2026-11-10', active: true, stage: { station: 'rv' } })
  })

  it('that run are read off the page of the running Begutachtungen alone', async () => {
    const running = await sources.readLaender()
    expect(running.items.filter((d) => d.land === 'vbg').map((d) => [d.id, d.stage])).toEqual([['vbg-34682067', null], ['vbg-34773103', null]])
    expect(running.sources.find((s) => s.land === 'vbg')).toEqual({ land: 'vbg', state: 'ok', listUrl: VBG_LIST })
  })

  it('stand without the one whose page does not read or answer, and the state names it', async () => {
    served.set(urlOf('33080071'), PAGE['33080071'].replace('Ende der Begutachtungsfrist', 'Frist'))
    served.delete(urlOf('34682067'))
    const { items, sources: states } = await readAll()
    expect(items.map((d) => d.id)).not.toContain('vbg-33080071')
    expect(items).toHaveLength(4)
    const entry = (name: File, state: 'unavailable' | 'unreadable') => ({ title: LISTED[FILES.indexOf(name)]!.title, url: urlOf(name), state })
    expect(states[0]).toMatchObject({ state: 'ok', unreadEntries: [entry('34682067', 'unavailable'), entry('33080071', 'unreadable')] })
    expect(warned.length).toBeGreaterThan(0)
    expect(warned.join('\n')).not.toMatch(NAME_RE)
    expect(warned.join('\n')).not.toContain('/documents/')
  })

  /* One 403 ends every read of the site for six hours: a renewal in between
   * must not empty a list that stood a minute before. */
  it('keep the rows of the last good reading for a day where a page does not answer, not where it answers and does not read, nor off the list', async () => {
    const before = (await readAll()).items
    for (const name of FILES) if (name !== '34986492') served.delete(urlOf(name))
    served.set(urlOf('34986492'), PAGE['34986492'].replace('Ende der Begutachtungsfrist', 'Frist'))
    const { items, sources: states } = await readAll()
    expect(items).toEqual(before.filter((d) => d.id !== 'vbg-34986492'))
    expect(states[0]!.unreadEntries).toEqual([{ title: entryOf('34986492').title, url: urlOf('34986492'), state: 'unreadable' }])
    // The Land takes one off its list: its last reading goes with it.
    const cut = LIST.replace(urlOf('33080071'), `${urlOf('33080071')}-neu`)
    served.set(VBG_PROJECTS, cut)
    expect((await readAll()).items.map((d) => d.id)).not.toContain('vbg-33080071')
    served.set(VBG_PROJECTS, LIST)
    expect((await readAll()).items.map((d) => d.id)).not.toContain('vbg-33080071')
    twoDaysOn()
    expect((await readAll()).sources[0]!.state).toBe('unavailable')
  })

  it('are „gerade nicht abrufbar" or „nicht lesbar" where the projects\' list itself does not read, never fewer without a word', async () => {
    served.set(VBG_PROJECTS, '<html></html>')
    expect(await readAll()).toMatchObject({ items: [], sources: [{ land: 'vbg', state: 'unavailable' }] })
    expect((await sources.readLaender()).items.some((d) => d.land === 'vbg')).toBe(true)
    // One of its entries in a form the reader does not know is no outage.
    served.set(VBG_PROJECTS, LIST.replace('href="https://vorarlberg.at/-/', 'href="https://vorarlberg.example/-/'))
    expect((await readAll()).sources[0]!.state).toBe('unreadable')
  })

  it('are not „being read" where the list was refused, nor while it is asked again', async () => {
    served.delete(VBG_PROJECTS)
    for (const _ of [1, 2]) expect((await readAll()).sources[0]).toEqual({ land: 'vbg', state: 'unavailable', listUrl: VBG_PROJECTS })
    vi.useRealTimers()
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    expect((await readAll()).sources[0]).toEqual({ land: 'vbg', state: 'unavailable', listUrl: VBG_PROJECTS })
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
    // „reading": the uptime probe passes a restart over (`coldReads`).
    expect((await readAll()).sources[0]).toMatchObject({ state: 'unavailable', reading: true })
    expect(Date.now() - from).toBeLessThan(4_000)
    // The site is asked one request at a time (`SitePacer`): the open one would hold the next test's.
    answer()
  })
})

describe('a draft of Vorarlberg on its page', () => {
  it('has the way, the Stellungnahmen and the comparisons\' texts from its project\'s page', async () => {
    const d = (await sources.readLandDraft('vbg', '33080071'))!
    expect(d).toMatchObject({ listUrl: VBG_PROJECTS, procedureFrom: 'project', statementsGap: null, statementsUrl: urlOf('33080071') })
    expect(d.statements).toHaveLength(3)
    expect(d.procedure?.map((s) => s.station)).toEqual(['rv', 'parlament', 'bgbl'])
    expect(JSON.stringify(d)).not.toMatch(NAME_RE)
  })

  it('says of a draft without a project yet where its Stellungnahmen will stand, and whose gap it is', async () => {
    const d = (await sources.readLandDraft('vbg', '34773103'))!
    expect(d).toMatchObject({ statements: null, statementsGap: VBG_STATEMENTS_GAP, listUrl: VBG_LIST })
    expect(splitGap(d.statementsGap)?.kind).toBe('notPublished')
    // With a page unread, „no project yet" is not proven.
    served.set(urlOf('34986492'), PAGE['34986492'].replace('Ende der Begutachtungsfrist', 'Frist'))
    expect((await sources.readLandDraft('vbg', '34773103'))!.statementsGap).toBe(VBG_STATEMENTS_UNREADABLE)
    served.delete(urlOf('34986492'))
    twoDaysOn()
    expect((await sources.readLandDraft('vbg', '34773103'))!.statementsGap).toBe(VBG_STATEMENTS_UNREAD)
  })

  it('says that the Land has no project page yet once the Frist is over; while a page is unread, whose gap that is', async () => {
    vi.setSystemTime(new Date('2027-03-01T10:00:00+01:00'))
    expect((await sources.readLandDraft('vbg', '34773103'))!.draft).toMatchObject({ active: false, stage: 'unknown', stageGap: 'noPage' })
    // A page we could not read: the rail, the list and the Stellungnahmen name one gap, and the chapter has no sentence of its own.
    served.set(urlOf('34986492'), PAGE['34986492'].replace('Ende der Begutachtungsfrist', 'Frist'))
    const unread = (await sources.readLandDraft('vbg', '34773103'))!
    expect(unread).toMatchObject({ draft: { stage: 'unknown', stageGap: 'pageUnread' }, statementsGap: VBG_STATEMENTS_UNREADABLE })
    expect(landStations(unread.draft).at(-1)!.facts).toEqual(['Stand: nicht lesbar'])
    expect(landStationView({ procedure: null, stage: unread.draft.stage, stageGap: unread.draft.stageGap }).lgbl).toBeNull()
    expect((await readAll()).items.find((d) => d.id === 'vbg-34773103')).toMatchObject({ stageGap: 'pageUnread' })
    served.delete(urlOf('34986492'))
    twoDaysOn()
    const { draft } = (await sources.readLandDraft('vbg', '34773103'))!
    expect(draft.stage).toBe('unknown')
    expect(draft).not.toHaveProperty('stageGap')
    expect(landStations(draft).at(-1)!.facts).toEqual(['Stand: gerade nicht abrufbar'])
  })

  it('stands without the running list where its project has it, and without the projects while it runs', async () => {
    served.delete(VBG_LIST)
    expect((await sources.readLandDraft('vbg', '33080071'))!.draft.id).toBe('vbg-33080071')
    served.set(VBG_LIST, RUNNING)
    served.delete(VBG_PROJECTS)
    expect(await sources.readLandDraft('vbg', '34682067')).toMatchObject({ draft: { id: 'vbg-34682067', active: true, stage: null }, statements: null, statementsGap: VBG_STATEMENTS_UNREAD, listUrl: VBG_LIST })
    // Not on the running list, and nobody can say that it is gone.
    await expect(sources.readLandDraft('vbg', '33080071')).rejects.toMatchObject({ statusCode: 503 })
  })

  it('falls back to the running list where its own page is refused although the list was read, and is 503 where only that page has it', async () => {
    await readAll()
    served.delete(urlOf('34682067'))
    served.delete(urlOf('33080071'))
    expect(await sources.readLandDraft('vbg', '34682067')).toMatchObject({ draft: { active: true, stage: null }, statements: null, statementsGap: VBG_STATEMENTS_UNREAD })
    await expect(sources.readLandDraft('vbg', '33080071')).rejects.toMatchObject({ statusCode: 503 })
  })

  it('leaves the second law\'s page to say what it can once the first\'s is off the list, and nothing while that one is unread', async () => {
    served.delete(urlOf('30112569'))
    await expect(sources.readLandDraft('vbg', '30112569')).rejects.toMatchObject({ statusCode: 503 })
    served.set(VBG_PROJECTS, LIST.replace(new RegExp(`<div class="avlr-standard-ap-mit-bild">(?:(?!<div class="avlr)[\\s\\S])*?href="${urlOf('30112569')}"(?:(?!<div class="avlr)[\\s\\S])*`), ''))
    expect(await sources.readLandDraft('vbg', '30112569')).toMatchObject({ draft: { title: SECOND.titel, deadline: null, placedAt: '2025-12-04' }, statements: null, statementsGap: VBG_STATEMENTS_GONE })
    // Another draft's page unread changes nothing of it, in the list neither.
    served.set(urlOf('34986492'), PAGE['34986492'].replace('Ende der Begutachtungsfrist', 'Frist'))
    expect((await sources.readLandDraft('vbg', '30112569'))!.statementsGap).toBe(VBG_STATEMENTS_GONE)
    expect((await readAll()).items.map((d) => d.id)).toContain('vbg-30112569')
    expect(VBG_STATEMENTS_GONE).toBe('Nicht veröffentlicht: Stellungnahmen zu diesem Entwurf. Das Land veröffentlicht sie auf der Seite des ersten Gesetzes aus diesem Entwurf, und die führt es nicht mehr.')
  })

  it('counts a document it does not know, and claims no Stellungnahmen where that could be one', async () => {
    served.set(urlOf('34986492'), PAGE['34986492'].replace('<div class="clearfix">', '<p><a href="/documents/302033/1/Ada+Muster.pdf/00000000-0000-0000-0000-000000000009?t=0">Ada Muster</a></p><div class="clearfix">'))
    const d = (await sources.readLandDraft('vbg', '34986492'))!
    // Its Frist runs: nothing came of it yet, whatever that document is.
    expect(d).toMatchObject({ documentsUnread: 1, statements: null, draft: { active: true, stage: null } })
    expect(d.draft).not.toHaveProperty('stageGap')
    expect(splitGap(d.statementsGap)?.kind).toBe('unreadable')
    expect(JSON.stringify(d)).not.toMatch(NAME_RE)
    vi.setSystemTime(new Date('2026-12-23T10:00:00+01:00'))
    expect((await sources.readLandDraft('vbg', '34986492'))!).toMatchObject({ documentsUnread: 1, draft: { active: false, stage: 'unknown', stageGap: 'unreadable' } })
  })

  it('is gone only where every page was read', async () => {
    await expect(sources.readLandDraft('vbg', '99999999')).rejects.toMatchObject({ statusCode: 410 })
    served.delete(urlOf('34986492'))
    twoDaysOn()
    await expect(sources.readLandDraft('vbg', '99999999')).rejects.toMatchObject({ statusCode: 503 })
  })
})

describe('Vorarlberg\'s laws', () => {
  it('are joined to the draft each came of, the second law of a draft as well', async () => {
    const joined = (await sources.landJoins('vbg'))!
    expect([...joined.joins]).toEqual(expect.arrayContaining([['34/2026', 'vbg-33080071'], ['44/2025', 'vbg-30112569'], ['73/2025', 'vbg-30112569']]))
    expect(joined.coversFrom).toBe('2025-09-04')
    // A page unread, one that contradicts itself, or an unknown document on one: a law without a draft could be the one whose draft is there.
    served.set(urlOf('33080071'), PAGE['33080071'].replace('Gesetzesbeschluss 51/2026', 'Gesetzesbeschluss 52/2026'))
    expect(await sources.landJoins('vbg')).toMatchObject({ coversFrom: null, coversUnread: 'unreadable' })
    served.set(urlOf('33080071'), PAGE['33080071'])
    served.set(urlOf('34986492'), PAGE['34986492'].replace('<div class="clearfix">', '<p><a href="/documents/302033/1/a.pdf/00000000-0000-0000-0000-000000000009?t=0">Entwurf</a></p><div class="clearfix">'))
    // Not while its Frist runs: no law came of it.
    expect(await sources.landJoins('vbg')).toMatchObject({ coversFrom: '2025-09-04' })
    vi.setSystemTime(new Date('2026-12-23T10:00:00+01:00'))
    expect(await sources.landJoins('vbg')).toMatchObject({ coversFrom: null, coversUnread: 'unreadable' })
    served.delete(urlOf('33080071'))
    twoDaysOn()
    expect(await sources.landJoins('vbg')).toMatchObject({ coversFrom: null, coversUnread: 'unavailable' })
  })

  it('leads the second law of a draft to the draft by its title, and keeps its page', async () => {
    const path = '/laender/vorarlberg/entwuerfe/30112569'
    expect(await laws.readLandLawPage('vbg', 2025, 73)).toMatchObject({ draftPath: null, secondOf: { title: FIRST.titel, path } })
    const first = (await laws.readLandLawPage('vbg', 2025, 44))!
    expect(first.draftPath).toBe(path)
    expect(first.secondOf).toBeUndefined()
  })
})
