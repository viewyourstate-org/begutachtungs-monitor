/**
 * Oberösterreich's Verordnungsentwürfe, the running list and the archive
 * (`ooeVerordnungen.ts`), on the pages served on 26.12.2026, cut down to the
 * entries the cases need. The whole archive: docs/decisions/laender.md.
 */
import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LandEntryError, LandSourceError } from '../server/utils/laender/gate'
import { OOE_VERORDNUNGEN, ooeVerordnungDrafts, parseOoeArchivYear, parseOoeArchivYears, parseOoeVerordnungen } from '../server/utils/laender/ooeVerordnungen'

const TODAY = '2026-12-26'
const fixture = (name: string) => readFileSync(new URL(`./fixtures/laender/${name}-2026-12-26.html`, import.meta.url), 'utf8')
const years = parseOoeArchivYears(fixture('ooe-verordnungen-archiv'), TODAY)
const urlOf = (year: number) => years.find((y) => y.year === year)!.url
const pageOf = (year: number) => fixture(`ooe-verordnungen-archiv-${year}`)
const entriesOf = (year: number, html = pageOf(year)) => parseOoeArchivYear(html, year, urlOf(year))
const draftsOf = (year: number) => ooeVerordnungDrafts(entriesOf(year))
const titles = (v: { draft: { documents: { title: string }[] } }) => v.draft.documents.map((d) => d.title)

describe('the archive’s years', () => {
  it('reads one page per year back to 2017, newest first', () => {
    expect(years.map((y) => y.year)).toEqual([2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017])
    expect(urlOf(2017)).toBe('https://www.land-oberoesterreich.gv.at/294871.htm')
  })

  it('refuses a run with a gap, one that ends early, and another page', () => {
    const page = fixture('ooe-verordnungen-archiv')
    const without = (year: number) => page.replace(new RegExp(`<h2><a[^>]*>${year}</a>`), '<h2>')
    for (const year of [2020, 2017]) expect(() => parseOoeArchivYears(without(year), TODAY), String(year)).toThrow(LandSourceError)
    expect(() => parseOoeArchivYears('<h1>Wartung</h1>', TODAY)).toThrow(LandSourceError)
    // The running year's page comes with the first draft the Land moves there; the one before must stand.
    expect(parseOoeArchivYears(without(2026), TODAY)[0]!.year).toBe(2025)
    expect(parseOoeArchivYears(page, '2027-01-02')).toHaveLength(10)
    expect(() => parseOoeArchivYears(page, '2028-01-02')).toThrow(LandSourceError)
  })
})

afterEach(() => vi.restoreAllMocks())

describe('a year of the archive', () => {
  it('tells a draft by its nesting: one without a Frist is a draft, not a document of the one before', () => {
    const [mitFrist, ohneFrist] = draftsOf(2018)
    expect([mitFrist!.draft.id, mitFrist!.draft.deadline, titles(mitFrist!)]).toEqual(['ooe-v201747', '2018-07-03', ['Entwurf', 'Erläuterungen', 'Plan']])
    expect([ohneFrist!.draft.id, ohneFrist!.draft.deadline, ohneFrist!.draft.startedAt, titles(ohneFrist!)]).toEqual(['ooe-v199795', null, null, ['Entwurf', 'Erläuterungen']])
    expect(ohneFrist!.draft.fromArchive).toBe(true)
    expect(ohneFrist!.page).toBe(urlOf(2018))
  })

  it('keeps the Land’s own remark, without its opening word', () => {
    expect(draftsOf(2018).map((v) => v.note)).toEqual(['Das Naturschutzgebiet Bürstlingsrasen Kammerschlag wurde nicht realisiert.', null])
  })

  it('takes only what the Land opens as its remark, and logs the entry alone where it is something else', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const other = pageOf(2018).replace('Hinweis: Das Naturschutzgebiet', 'Ansprechperson: Franz Muster, Das Naturschutzgebiet')
    expect(draftsOf(2018).map((v) => v.note)[0]).toMatch(/^Das Naturschutzgebiet/)
    expect(warn).not.toHaveBeenCalled()
    expect(ooeVerordnungDrafts(entriesOf(2018, other)).map((v) => v.note)).toEqual([null, null])
    expect(warn).toHaveBeenCalledOnce()
    expect(String(warn.mock.calls[0])).toContain('201747')
    expect(String(warn.mock.calls[0])).not.toMatch(/Muster|Naturschutz/)
  })

  it('files a revised version under the draft that follows it, marked, and only where the titles agree', () => {
    const drafts = draftsOf(2021)
    expect(drafts.map((v) => v.draft.id)).toEqual(['ooe-v253688', 'ooe-v253682', 'ooe-v253686'])
    expect(titles(drafts[0]!)).toEqual(['Entwurf', 'Erläuterungen', 'Plan - Anlage 1', 'Entwurf (überarbeitete Version)', 'Erläuterungen (überarbeitete Version)'])
    expect(drafts.map((v) => v.revision)).toEqual(['beside', 'beside', null])
    // Without its original behind it, the revision is a draft of its own rather than another's document.
    const alone = pageOf(2021).replace(/<li id="link_253688">[\s\S]*?(?=<li id="link_264814">)/, '')
    const [revised] = ooeVerordnungDrafts(entriesOf(2021, alone))
    expect([revised!.draft.id, revised!.draft.deadline]).toEqual(['ooe-v264818', null])
  })

  it('takes a revised version of a draft the page does not list for a draft with the Frist its remark names', () => {
    const [v] = draftsOf(2022)
    expect([v!.draft.id, v!.draft.deadline, titles(v!)[0], v!.revision]).toEqual(['ooe-v276206', '2022-05-10', 'Entwurf (überarbeitete Version)', 'alone'])
  })

  it('puts a short title the Land sets beside the Frist back into the title', () => {
    const [v] = draftsOf(2023)
    expect(v!.draft.title).toMatch(/übertragen wird \(Oö\. Bau-Übertragungsverordnung 2023 – Oö\. BauÜV 2023\)$/)
    expect(v!.note).toBeNull()
  })

  it('counts a Stellungnahme filed among the documents, and never lists it under its title', () => {
    const named = (title: string) => ooeVerordnungDrafts(entriesOf(2018, pageOf(2018).replace('>Plan<', `>${title}<`)))[0]!
    for (const title of ['Fachliche Stellungnahme der Abteilung', 'Stellungnahme Franz Muster']) {
      expect(titles(named(title)), title).toEqual(['Entwurf', 'Erläuterungen'])
      expect(named(title).statements, title).toEqual([{ name: null, url: `${urlOf(2018)}#stellungnahme-1`, onPage: true }])
    }
    expect(named('Stellungnahme der Gemeinde Eidenberg').statements).toMatchObject([{ name: 'Gemeinde Eidenberg' }])
    expect(draftsOf(2018).flatMap((v) => v.statements)).toEqual([])
    // Filed with the draft of 2017 it stands under (its link id lies in the draft's own run), and it names nobody.
    expect([titles(named('Fachliche Stellungnahme')), named('Fachliche Stellungnahme').statements]).toEqual([['Entwurf', 'Erläuterungen', 'Fachliche Stellungnahme'], []])
  })

  it('refuses a page of another year, a Frist it cannot place and an entry without its file', () => {
    expect(() => parseOoeArchivYear(pageOf(2021), 2022, urlOf(2022))).toThrow(LandSourceError)
    expect(() => entriesOf(2018, pageOf(2018).replace('3. Juli 2018', 'Anfang Juli 2018'))).toThrow(LandEntryError)
    expect(() => entriesOf(2018, pageOf(2018).replace(/<a href="[^"]*Kormoran_Artenschutz[^"]*"/, '<a'))).toThrow(LandEntryError)
    // An entry in a form not read, with a file: no empty year.
    expect(() => entriesOf(2018, pageOf(2018).replaceAll('id="link_', 'id="eintrag_').replaceAll('Begutachtungsfrist', 'Frist'))).toThrow(LandSourceError)
  })
})

describe('the running list', () => {
  it('has a Frist on every draft, or is refused: one without is neither open nor closed', () => {
    const page = fixture('ooe-verordnungen')
    expect(parseOoeVerordnungen(page).map((e) => [e.linkId, e.deadline, e.page])).toEqual([[552070, '2026-02-03', OOE_VERORDNUNGEN], [560552, '2026-10-20', OOE_VERORDNUNGEN]])
    expect(() => parseOoeVerordnungen(page.replace('Begutachtungsfrist: 20. Oktober 2026', ''))).toThrow(LandEntryError)
    expect(() => parseOoeVerordnungen(pageOf(2021))).toThrow(LandSourceError)
  })
})

describe('an address that holds another draft’s file today', () => {
  const listed = parseOoeVerordnungen(fixture('ooe-verordnungen'))
  const all = ooeVerordnungDrafts([...listed, ...[2024, 2021, 2018, 2017].flatMap((y) => entriesOf(y))])
  const of = (id: string) => all.find((v) => v.draft.id === `ooe-${id}`)!

  it('is the latest upload’s: the older draft loses the document and names it', () => {
    // „Verordnungsentwurf.pdf": Fischlhamerau 2024, then Amesschlag 2026. „Erläuternde_Bemerkungen.pdf": 2017, 2021, then Fischlhamerau.
    expect([of('v526873').replaced, titles(of('v526873'))]).toEqual([['Entwurf'], ['Erläuterungen', expect.any(String)]])
    expect([of('v253686').replaced, of('v192052').replaced]).toEqual([['Erläuterungen'], ['Erläuterungen']])
    expect([of('v552070').replaced, titles(of('v552070'))[0]]).toEqual([[], 'Entwurf'])
  })

  it('leads „Beim Land ansehen" to the page that lists the draft, not to the other draft’s file', () => {
    expect(of('v526873').draft.url).toBe(urlOf(2024))
    expect(of('v552070').draft.url).toMatch(/Verordnungsentwurf\.pdf$/)
  })

  it('leaves a file two drafts of one Frist share with both, and a plan with whoever links it', () => {
    const [a, b] = entriesOf(2021)
    const shared = { ...b!, deadline: a!.deadline, files: [{ ...b!.files[0]!, url: a!.files[0]!.url }, ...b!.files.slice(1)] }
    expect(ooeVerordnungDrafts([a!, shared]).flatMap((v) => v.replaced)).toEqual([])
    const plan = (e: typeof a) => ({ ...e!, files: e!.files.map((f) => (/^Plan/.test(f.title) ? { ...f, url: 'https://www.land-oberoesterreich.gv.at/plan.pdf' } : f)) })
    expect(ooeVerordnungDrafts([plan(a), { ...plan(b), deadline: '2020-01-01' }]).flatMap((v) => v.replaced)).toEqual([])
  })

  it('takes two drafts without a Frist for no pair that shares a file on purpose, and one draft’s two links for one draft', () => {
    const [a, b] = entriesOf(2021).map((e) => ({ ...e, deadline: null }))
    const shared = { ...b!, files: [{ ...b!.files[0]!, url: a!.files[0]!.url }, ...b!.files.slice(1)] }
    expect(ooeVerordnungDrafts([a!, shared]).flatMap((v) => v.replaced)).toEqual(['Entwurf'])
    const twice = { ...a!, files: [a!.files[0]!, { ...a!.files[1]!, url: a!.files[0]!.url }] }
    expect(ooeVerordnungDrafts([twice]).flatMap((v) => v.replaced)).toEqual([])
  })

  it('never names a Stellungnahme among the replaced documents, whatever its title says', () => {
    const title = 'Stellungnahme Franz Muster zu den Erläuterungen'
    const [a, b] = entriesOf(2021)
    const old = { ...a!, files: [...a!.files, { title, url: b!.files[1]!.url, linkId: 1 }] }
    const [first] = ooeVerordnungDrafts([old, { ...b!, deadline: '2026-01-01' }])
    expect([first!.replaced, first!.statements.map((s) => s.name)]).toEqual([[], [null]])
    expect(JSON.stringify(first)).not.toContain('Muster')
  })

  it('lists a draft that stands in both places once, as the running list has it', () => {
    const [draft] = ooeVerordnungDrafts([...listed, { ...listed[0]!, archived: true }]).filter((v) => v.draft.id === 'ooe-v552070')
    expect(draft!.draft.fromArchive).toBeUndefined()
  })
})
