import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { isTirolDocumentUrl, parseTirolList, parseTirolRecord, parseTirolVoSearch, tirolCommitteeVote, tirolDecisionText, tirolDocumentUrl, tirolFilingEmail, tirolRecordUrl, tirolVoOf } from '../server/utils/laender/tirol'
import { LandEntryError, LandSourceError } from '../server/utils/laender/gate'
import { draftCandidates } from '../server/utils/laender/texts/read'
import { LAND_COMMITTEE_TEXT } from '../shared/utils/laender'

/** A document's address in the register: a UUID, here ending in `id`. */
const fileUrl = (id: string) => `https://dokumente.tirol.gv.at/get/1a57645b-6c76-4550-a4a3-89947f36db5${id}`

// The Landesgesetzblatt's index is a cached Nitro function; no Kundmachung is read here.
vi.mock('../server/utils/laender/lgblIndex', () => ({ lgblXmlUrl: vi.fn() }))

const fixture = (name: string) => readFileSync(new URL(`./fixtures/laender/${name}`, import.meta.url), 'utf8')
const LIST = fixture('tirol-liste-2026-10-23.html')
const LIST_ONE_LINK = fixture('tirol-liste-2026-11-29.html')
const LIST_WITHOUT_NUMBER = fixture('tirol-liste-2026-12-23.html')
const BEGUTACHTUNG = fixture('tirol-landtag-2026-722-2026-10-23.html')
const VORLAGE = fixture('tirol-landtag-2026-573-2026-10-23.html')
const KUNDGEMACHT = fixture('tirol-landtag-2026-135-2026-10-23.html')
// A Vorlage with the committee's „Bericht und Antrag“ and the text the Landtag passed (12.12.2026).
const MIT_BERICHT = fixture('tirol-landtag-2026-396-2026-10-23.html')

describe('Tirol — the list, as served on 23.10.2026', () => {
  it('reads every entry with its Landtag number, Fassung and Frist', () => {
    const { drafts, withoutNumber } = parseTirolList(LIST)
    expect(withoutNumber).toEqual([])
    expect(drafts).toHaveLength(10)
    expect(drafts[0]).toMatchObject({
      id: 't-2026-734',
      title: 'Gesetz, mit dem das Tiroler Pflanzenschutzmittelgesetz 2012 geändert wird',
      startedAt: '2026-10-08',
      deadline: '2026-11-05',
      url: 'https://lte.tirol.gv.at/public/ggs/risLink.xhtml?gn=734&gj=2026',
    })
    expect(tirolFilingEmail(LIST)).toBe('verfassungsdienst@tirol.gv.at')
  })

  /* 29.11.2026: title and dates in ONE link of an <h3> that stands in no
   * list item. The page read as „Liste ohne Eintrag", and Tirol as „gerade
   * nicht abrufbar" while a Begutachtung ran. */
  it('reads an entry whose title and dates share one link, outside any list item', () => {
    expect(parseTirolList(LIST_ONE_LINK).drafts).toEqual([expect.objectContaining({
      id: 't-2026-841',
      kind: 'gesetz',
      title: 'Gesetz, mit dem das Tiroler Sportförderungsgesetz 2006 geändert wird',
      startedAt: '2026-11-25',
      deadline: '2027-01-10',
      url: 'https://lte.tirol.gv.at/public/ggs/risLink.xhtml?gn=841&gj=2026',
    })])
    expect(tirolFilingEmail(LIST_ONE_LINK)).toBe('verfassungsdienst@tirol.gv.at')
  })

  it('reads both shapes on one page, and refuses a page that states a Frist it could not read', () => {
    const entry = /<h3>[\s\S]*?<\/h3>/.exec(LIST_ONE_LINK)![0]
    const mixed = LIST.replace('<ul class="item-listing square">', `${entry}<ul class="item-listing square">`)
    expect(parseTirolList(mixed).drafts.map((d) => d.id)).toEqual(expect.arrayContaining(['t-2026-841', 't-2026-734']))
    expect(parseTirolList(mixed).drafts).toHaveLength(11)
    // The same entry in a shape nobody has seen: never dropped from a list that reads.
    const unknown = LIST.replace('<ul class="item-listing square">', `${entry.replace(/h3>/g, 'h4>')}<ul class="item-listing square">`)
    expect(() => parseTirolList(unknown)).toThrow(LandSourceError)
  })

  it('refuses a page that is not the list', () => {
    expect(() => parseTirolList('<html><h1>Wartung</h1></html>')).toThrow(LandSourceError)
  })

  const HEAD = '<h1>Gesetzentwürfe in Begutachtung</h1><header><h2 class="">\n Laufende Begutachtungsverfahren\n </h2></header>'

  it('reads the heading with nothing under it as no running draft (23.11.2026)', () => {
    expect(parseTirolList(`<html>${HEAD}</div></html>`)).toEqual({ drafts: [], withoutNumber: [] })
  })

  it('refuses an empty read while the page still shows traces of entries', () => {
    expect(() => parseTirolList(`<html>${HEAD}<div><a href="/public/ggs/risLink.xhtml?gn=1&gj=2026">x</a></div></html>`)).toThrow(LandSourceError)
  })

  it('refuses a page without entries and without that heading', () => {
    expect(() => parseTirolList('<html><h1>Gesetzentwürfe in Begutachtung</h1></html>')).toThrow(LandSourceError)
  })
})

/* 23.12.2026: an entry stood on the list without its link into the
 * Landtagsevidenz, which gives the number a Tirol draft is carried under,
 * and all of Tirol read as „Nicht lesbar", its Verordnungen too. Expected
 * values read off the page by eye. */
describe('Tirol — an entry without its Landtag number, as served on 23.12.2026', () => {
  it('reads the numbered entries as drafts and names the other apart, with its title, Fassung and Frist', () => {
    const { drafts, withoutNumber } = parseTirolList(LIST_WITHOUT_NUMBER)
    expect(drafts.map((d) => [d.id, d.title, d.startedAt, d.deadline])).toEqual([
      ['t-2026-981', 'Gesetz, mit dem das Tiroler Archivgesetz geändert wird', '2026-12-17', '2027-01-25'],
      ['t-2026-841', 'Gesetz, mit dem das Tiroler Sportförderungsgesetz 2006 geändert wird', '2026-11-25', '2027-01-10'],
    ])
    expect(withoutNumber).toEqual([{
      kind: 'gesetz',
      title: 'Gesetz, mit dem das Tiroler Sozialbetreuungsberufegesetz geändert wird',
      startedAt: '2026-12-22',
      deadline: '2027-01-25',
      active: false,
    }])
    expect(tirolFilingEmail(LIST_WITHOUT_NUMBER)).toBe('verfassungsdienst@tirol.gv.at')
  })

  /* The maintainer, 23.12.2026: Tirol's list often holds one entry, so a
   * list whose entries all lack their link still reads. */
  it('reads a list on which no entry has its Landtag link yet, naming each', () => {
    const noLinks = LIST_WITHOUT_NUMBER.replace(/<a href="https:\/\/lte\.tirol\.gv\.at[^"]*"[^>]*>/g, '').replace(/<\/a><\/h3>/g, '</h3>')
    expect(noLinks).not.toContain('risLink')
    const { drafts, withoutNumber } = parseTirolList(noLinks)
    expect(drafts).toEqual([])
    expect(withoutNumber.map((e) => e.title)).toEqual([
      'Gesetz, mit dem das Tiroler Sozialbetreuungsberufegesetz geändert wird',
      'Gesetz, mit dem das Tiroler Archivgesetz geändert wird',
      'Gesetz, mit dem das Tiroler Sportförderungsgesetz 2006 geändert wird',
    ])
  })

  it('refuses an entry whose link leads elsewhere than the Landtagsevidenz: a new markup, not a late number', () => {
    const elsewhere = LIST_WITHOUT_NUMBER.replace(/https:\/\/lte\.tirol\.gv\.at[^"]*risLink\.xhtml[^"]*/g, 'https://www.example.invalid/gesetz')
    expect(elsewhere).not.toContain('risLink')
    expect(() => parseTirolList(elsewhere)).toThrow(LandEntryError)
  })

  /* 23.12.2026: the reader saw a link only where `href` was its first
   * attribute, so any other markup made a numbered draft an unnumbered one. */
  it('reads a Landtag link in any markup of a link, and refuses one whose address it cannot read', () => {
    const withLink = (link: string) => LIST_WITHOUT_NUMBER.replace(/<a href="(https:\/\/lte[^"]*gn=981[^"]*)"[^>]*>/, (_, href: string) => link.replace('@', href))
    for (const link of ['<a target="_blank" href="@">', '<a class="x"\n  href="@">', "<a href='@'>", '<A HREF = "@">']) {
      expect(parseTirolList(withLink(link)).drafts.map((d) => d.id)).toEqual(['t-2026-981', 't-2026-841'])
    }
    // A quoted attribute right before it, the word „href" in another one.
    for (const link of ['<a class="x"href="@">', '<a title="siehe href unten" href="@">']) {
      expect(parseTirolList(withLink(link)).drafts.map((d) => d.id)).toEqual(['t-2026-981', 't-2026-841'])
    }
    for (const link of ['<a href=@>', '<a data-href="@">', '<a title="a > b" href="@">', '<button data-to="@">']) {
      expect(() => parseTirolList(withLink(link)), link).toThrow(LandEntryError)
    }
  })

  it('refuses an entry that stands inside a link: the number is there, in a new markup', () => {
    const wrapped = LIST_WITHOUT_NUMBER.replace(/<h3[^>]*>(<a href="https:\/\/lte[^"]*gn=981[^"]*"[^>]*>)([\s\S]*?)<\/a><\/h3>/, '$1<h3>$2</h3></a>')
    expect(wrapped).toMatch(/gn=981[^>]*><h3>/)
    expect(() => parseTirolList(wrapped)).toThrow(LandEntryError)
  })

  it('refuses a Landtag link without its number, and an entry without its title or Frist', () => {
    expect(() => parseTirolList(LIST_WITHOUT_NUMBER.replace('gn=981&amp;', ''))).toThrow(LandEntryError)
    expect(() => parseTirolList(LIST_WITHOUT_NUMBER.replace('Begutachtungsfrist: 25. Jänner 2027</h3>', 'Begutachtungsfrist: Ende Jänner</h3>'))).toThrow(LandEntryError)
    expect(() => parseTirolList(LIST_WITHOUT_NUMBER.replace('<h3>Gesetz, mit dem das Tiroler Sozialbetreuungsberufegesetz geändert wird<br>', '<h3>'))).toThrow(LandEntryError)
  })

  it('holds the entry without a number to the Fristen the page states', () => {
    const extra = LIST_WITHOUT_NUMBER.replace('</div>\n</body>', '<p>Begutachtungsfrist: 1. Februar 2027</p></div>\n</body>')
    expect(() => parseTirolList(extra)).toThrow(LandEntryError)
  })
})

describe('Tirol — the Landtag\'s record of one Gegenstand', () => {
  const url = (n: string) => tirolRecordUrl('2026', n)

  it('in Begutachtung: the draft\'s documents, no station yet', () => {
    const r = parseTirolRecord(BEGUTACHTUNG, url('722'))
    expect(r.gz).toBe('722/2026')
    expect(r.stage).toBeNull()
    expect(r.documents.map((d) => d.title)).toEqual(['Entwurf', 'Erläuterungen', 'Textgegenüberstellung', 'Leicht Lesen'])
    expect(r.documents[2]!.url).toBe(tirolDocumentUrl(url('722'), 'Begutachtungsentwurf/Textgegenüberstellung'))
    expect(isTirolDocumentUrl(r.documents[2]!.url)).toBe(true)
  })

  it('as a Vorlage: its committees, and the Stellungnahmen by their submitters', () => {
    const r = parseTirolRecord(VORLAGE, url('573'))
    expect(r.stage).toMatchObject({ station: 'rv', date: '2026-09-29' })
    expect(r.statements.map((s) => s.name)).toEqual(['AK Tirol', 'Bundesministerium für Bildung', 'Tiroler Gemeindeverband'])
    expect(r.landtag?.committee).toBe('Ausschuss für Wohnen, Raumordnung, Rechts- und Gemeindeangelegenheiten')
  })

  // Eight reports of 2025–2026 read on 12.12.2026: each a page of reasoning, no law text.
  // So the report is linked, by the Vorlage's GZ, and never a text station.
  it('links the committee\'s report, which carries no law text', async () => {
    const { textSources } = await import('../server/utils/laender/texts/stations')
    const r = parseTirolRecord(MIT_BERICHT, tirolRecordUrl('2026', '396'))
    expect(r.landtag?.report).toEqual({
      date: '2026-06-19',
      label: 'Bericht und Antrag, GZ 396/2026',
      linkText: 'und Antrag, GZ 396/2026',
      url: tirolDocumentUrl(tirolRecordUrl('2026', '396'), 'Bericht und Antrag'),
    })
    // The label ends with what the link covers (`LandProcedureStep.linkText`, `LandStepText`).
    expect(r.landtag?.report?.label.endsWith(r.landtag.report.linkText!)).toBe(true)
    expect(LAND_COMMITTEE_TEXT.t).toBe('reportWithoutText')
    expect(textSources('t', { draft: { documents: [], stage: r.stage }, procedure: r.procedure, landtag: r.landtag } as never).ausschuss).toBeUndefined()
    // A record without the report: none.
    expect(parseTirolRecord(VORLAGE, url('573')).landtag?.report).toBeNull()
  })

  // A Vorlage whose record lists no „Regierungsvorlage" document (yet): the
  // step pointed at the record page, which the comparison read as the
  // Vorlage's PDF — a read that could only fail, every time. 573's record
  // with that row taken out.
  it('as a Vorlage whose document is not listed: the step names no text', async () => {
    expect(parseTirolRecord(VORLAGE, url('573')).procedure.find((s) => s.station === 'rv')?.url).toBe(tirolDocumentUrl(url('573'), 'Regierungsvorlage'))
    const unlisted = VORLAGE.replace('<span>Regierungsvorlage</span>', '')
    expect(unlisted).not.toBe(VORLAGE)
    const r = parseTirolRecord(unlisted, url('573'))
    const rv = r.procedure.find((s) => s.station === 'rv')
    expect(rv).toMatchObject({ date: '2026-09-29', label: 'Regierungsvorlage, GZ 573/2026, eingebracht' })
    expect(rv!.url).toBeNull()
    const { textSources } = await import('../server/utils/laender/texts/stations')
    const t = textSources('t', { draft: { documents: [{ title: 'Entwurf', url: tirolDocumentUrl(url('573'), 'Begutachtungsentwurf') }], stage: r.stage }, procedure: r.procedure, landtag: r.landtag } as never)
    expect(t.entwurf).toBeDefined()
    expect(t.rv).toBeUndefined()
  })

  it('links each Stellungnahme by its number, never by the label that names its submitter', () => {
    for (const [html, n] of [[VORLAGE, '573'], [KUNDGEMACHT, '135']] as const) {
      const r = parseTirolRecord(html, url(n))
      expect(r.statements.length).toBeGreaterThan(0)
      expect(r.statements.map((s) => s.url)).toEqual(r.statements.map((_, i) => `${url(n)}#stellungnahme-${i + 1}`))
      expect(r.statements.some((s) => isTirolDocumentUrl(s.url) || s.url.includes('%20'))).toBe(false)
    }
  })

  it('kundgemacht: every station from the Land\'s own record, the plenary sitting once', () => {
    const r = parseTirolRecord(KUNDGEMACHT, url('135'))
    expect(r.stage).toEqual({ station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 39/2026', date: '2026-05-22', url: 'https://www.ris.bka.gv.at/eli/lgbl/TI/2026/39' })
    expect(r.procedure.filter((s) => s.station).map((s) => [s.station, s.date])).toEqual([
      ['rv', '2026-04-22'],
      ['parlament', '2026-05-20'],
      ['bgbl', '2026-05-22'],
    ])
    expect(r.procedure.filter((s) => /29\. Sitzung der 18\. Periode/.test(s.label))).toHaveLength(1)
    expect(r.landtag?.decision).toEqual({ date: '2026-05-20', vote: null })
    expect(r.statements).toHaveLength(16)
  })

  it('refuses a page without its Geschäftszahl', () => {
    expect(() => parseTirolRecord('<div id="contentwrapper"></div>', url('1'))).toThrow(LandSourceError)
  })
})

/*
 * The vote (05.12.2026): Tirol's Landtagsevidenz gives it in the committee's
 * row only — the plenary's rows and „Annahme Landtag" carry none. So the
 * committee's vote stands in a row of its own and the plenary's stays null.
 */
describe('Tirol — the committee\'s vote, in its decision\'s words', () => {
  const url = (n: string) => tirolRecordUrl('2026', n)

  it('reads the vote of the committee that passed it, and leaves the plenary\'s null', () => {
    const k = parseTirolRecord(KUNDGEMACHT, url('135'))
    expect(k.landtag?.committeeVote).toBe('Mehrheitlich (gegen FPÖ und Grüne)')
    expect(k.landtag?.decision).toEqual({ date: '2026-05-20', vote: null })
    expect(parseTirolRecord(VORLAGE, url('573')).landtag?.committeeVote).toBe('Einstimmig')
    // Before any committee: no row, nothing guessed.
    expect(parseTirolRecord(BEGUTACHTUNG, url('722')).landtag).toBeNull()
  })

  it('keeps the committee\'s decision whole, the Klubs and the rapporteur with it', () => {
    const step = parseTirolRecord(KUNDGEMACHT, url('135')).procedure.find((s) => /beigetretenen/.test(s.label))
    expect(step?.label).toMatch(/wird mehrheitlich \(gegen FPÖ und Grüne\) zum Beschluss erhoben und der Abg\. Lentsch MA zum Berichterstatter bestellt\.$/)
  })

  it('reads every form in the cache, and nothing it does not know', () => {
    const cases: [string, string | null][] = [
      ['Dem Haus wird einstimmig die Annahme der Regierungsvorlage empfohlen und die Abge. X zur Berichterstatterin bestellt.', 'Einstimmig'],
      ['Die Empfehlung des Finanzausschusses wird mehrheit-lich (gegen FPÖ, FRITZ, Grüne und NEOS) zum Beschluss erhoben und der Abg. Y zum Berichterstatter bestellt.', 'Mehrheitlich (gegen FPÖ, FRITZ, Grüne und NEOS)'],
      ['Der Empfehlung des Ausschusses für Soziales wird mehrheitlich (gegen FPÖ und Grüne) beigetreten.', 'Mehrheitlich (gegen FPÖ und Grüne)'],
      ['Dem führenden Ausschuss wird mehrheitlich (gegen FPÖ und FRITZ - NEOS nicht anwesend) die Annahme der Re-gierungsvorlage empfohlen.', 'Mehrheitlich (gegen FPÖ und FRITZ - NEOS nicht anwesend)'],
      ['Die Empfehlung der beigetretenen Ausschüsse wird einstimmig - mit Ausnahme der Ziffer 1 (§ 4 lit. b) mehrheitlich (gegen Grüne) - zum Beschluss erhoben und die Abge. Z zur Berichterstatterin bestellt.', 'Einstimmig, mit Ausnahme der Ziffer 1 (§ 4 lit. b) mehrheitlich (gegen Grüne)'],
      ['Die Empfehlung des Ausschusses wird mehrheitlich (gegen FPÖ) - mit Ausnahme der Ziffer 14 (§ 77) im Artikel VIII (Tiroler Raumordnungsgesetz) mehrheitlich (gegen FPÖ und FRITZ) - zum Beschluss erhoben.', 'Mehrheitlich (gegen FPÖ), mit Ausnahme der Ziffer 14 (§ 77) im Artikel VIII (Tiroler Raumordnungsgesetz) mehrheitlich (gegen FPÖ und FRITZ)'],
      ['Dem Haus wird einstimmig (mit Ausnahme der Ziffern 3 Abs. 6 - 9 und 10 gegen NEOS) die Annahme der Regierungsvorlage empfohlen.', 'Einstimmig (mit Ausnahme der Ziffern 3 Abs. 6 - 9 und 10 gegen NEOS)'],
      // Not a form read: no row rather than a guess.
      ['Dem Haus wird die Genehmigung des Rechnungsabschlusses einstimmig sowie die Zurkenntnisnahme des Berichtes einstimmig empfohlen.', null],
      ['', null],
      // A vote with a deputy in it: no decision in the cache has one, so the form is not read.
      ['Dem Haus wird mehrheitlich (gegen FPÖ und den Abg. X) die Annahme der Regierungsvorlage empfohlen.', null],
    ]
    for (const [decision, vote] of cases) expect(tirolCommitteeVote(decision), decision).toBe(vote)
  })
})

describe('Tirol — Verordnungen from the IFG-Informationsregister (24.10.2026)', () => {
  const dataset = (over: Record<string, unknown> = {}) => ({
    id: 'cecc1dab0a0a805aec901b31be976527',
    title: { de: 'GSDG-Durchführungsverordnung, Begutachtungsverfahren' },
    keywords: [{ id: 'ifg' }, { id: 'verordnungsbegutachtungen-tirol' }],
    contact_point: [{ name: 'Amt der Tiroler Landesregierung - Abteilung Gesundheitsrecht und Krankenanstalten', email: 'mailto:gesundheitsrecht.krankenanstalten@tirol.gv.at' }],
    catalog_record: { issued: '2026-10-21T08:57:06Z' },
    distributions: [
      { title: { de: 'Begutachtungsschreiben extern' }, access_url: ['https://dokumente.tirol.gv.at/get/aaa'] },
      { title: { de: 'Stellungnahme AK Tirol' }, access_url: ['https://dokumente.tirol.gv.at/get/bbb'] },
      { title: { de: 'Stellungnahme Bundeskanzleramt zur Änderung der Verordnung' }, access_url: ['https://dokumente.tirol.gv.at/get/ccc'] },
    ],
    ...over,
  })

  it('reads a draft of the Landesregierung: no Frist, the day it entered the register, its office', () => {
    const vo = tirolVoOf(dataset())!
    expect(vo.draft).toMatchObject({
      id: 't-vcecc1dab0a0a805aec901b31be976527',
      kind: 'verordnung',
      title: 'GSDG-Durchführungsverordnung',
      startedAt: '2026-10-21',
      deadline: null,
      fristUnknown: 'notPublished',
      url: 'https://www.data.gv.at/katalog/datasets/cecc1dab0a0a805aec901b31be976527',
    })
    expect(vo.draft.documents.map((d) => d.title)).toEqual(['Begutachtungsschreiben extern'])
    expect(vo.statements.map((s) => s.name)).toEqual(['AK Tirol', 'Bundeskanzleramt'])
    expect(vo.email).toBe('gesundheitsrecht.krankenanstalten@tirol.gv.at')
  })

  // 05.12.2026: „AK Tirol Stellungnahme" and „Gemeindeverband Tirol; Stellungnahme" stood among the documents (b2f33043…, read 23.11.2026).
  it('takes a Stellungnahme by its word anywhere in the title, and names only one that opens with it', () => {
    const file = (title: string, id: string) => ({ title: { de: title }, access_url: [fileUrl(id)] })
    const vo = tirolVoOf(dataset({ distributions: [
      file('Verordnungsentwurf', 'a'),
      file('Verordnung über die Stellungnahmefrist', 'b'),
      file('Stellungnahme AK Tirol', 'c'),
      file('Stellungnahmen der Gemeinden', 'd'),
      file('AK Tirol – Stellungnahme', 'e'),
    ] }))!
    expect(vo.draft.documents.map((d) => d.title)).toEqual(['Verordnungsentwurf', 'Verordnung über die Stellungnahmefrist'])
    expect(vo.statements).toEqual([
      { name: 'AK Tirol', url: fileUrl('c') },
      { name: null, url: fileUrl('d') },
      { name: null, url: fileUrl('e') },
    ])
  })

  // The wider rule must not take a draft off the list that was listed before
  // it (05.12.2026): where it would leave no document, the rule before it reads the dataset.
  describe('a dataset the word rule would empty', () => {
    const file = (title: string, id: string) => ({ title: { de: title }, access_url: [fileUrl(id)] })

    it('is kept by the rule before, with a file that merely carries the word as its document, never opened', () => {
      const vo = tirolVoOf(dataset({ distributions: [file('Verordnungsentwurf zur Stellungnahme', 'a')] }))!
      expect(vo).not.toBeNull()
      expect(vo.draft.documents).toEqual([{ title: 'Verordnungsentwurf zur Stellungnahme', url: fileUrl('a') }])
      expect(vo.statements).toEqual([])
      expect(draftCandidates(vo.draft.documents)).toEqual([])
    })

    it('is still none where every file opens with the word, or there is no file', () => {
      expect(tirolVoOf(dataset({ distributions: [file('Stellungnahme AK Tirol', 'a'), file('Stellungnahme des Gemeindeverbands', 'b')] }))).toBeNull()
      expect(tirolVoOf(dataset({ distributions: [] }))).toBeNull()
    })

    // The rule before took „Stellungnahme" as a word of its own at the start
    // (`^Stellungnahme\b`): a title opening with „Stellungnahmen" was a document
    // then, and stays one where the fallback reads the dataset — never opened.
    it('reads the dataset exactly as before, „Stellungnahmen …" included', () => {
      const vo = tirolVoOf(dataset({ distributions: [file('Stellungnahme AK Tirol', 'a'), file('Stellungnahmen der Gemeinden', 'b')] }))!
      expect(vo.draft.documents.map((d) => d.title)).toEqual(['Stellungnahmen der Gemeinden'])
      expect(vo.statements).toEqual([{ name: 'AK Tirol', url: fileUrl('a') }])
      expect(draftCandidates(vo.draft.documents)).toEqual([])
    })

    it('leaves a dataset with a document of its own to the word rule', () => {
      const vo = tirolVoOf(dataset({ distributions: [file('Verordnungsentwurf', 'a'), file('AK Tirol Stellungnahme', 'b')] }))!
      expect(vo.draft.documents.map((d) => d.title)).toEqual(['Verordnungsentwurf'])
      expect(vo.statements).toEqual([{ name: null, url: fileUrl('b') }])
    })
  })

  it('leaves out a Bezirkshauptmannschaft\'s traffic ordinance and an untagged dataset', () => {
    expect(tirolVoOf(dataset({ contact_point: [{ name: 'Bezirkshauptmannschaft Landeck' }] }))).toBeNull()
    expect(tirolVoOf(dataset({ keywords: [{ id: 'ifg' }] }))).toBeNull()
  })

  it('refuses an answer that is no result list', () => {
    expect(() => parseTirolVoSearch({ error: 'down' })).toThrow(LandSourceError)
  })

  // 25. and 26.12.2026: read in pages, one draft stood in the list twice and another was missing, and the number of rows was right.
  it('refuses an answer that holds fewer different datasets than it counts, a repeated one included', () => {
    const [a, b] = [dataset(), dataset({ id: 'b2f33043b2f33043b2f33043b2f33043' })]
    expect(parseTirolVoSearch({ result: { count: 2, results: [a, b] } })).toEqual([a, b])
    expect(() => parseTirolVoSearch({ result: { count: 2, results: [a, a] } })).toThrow('Informationsregister: 1 von 2 gelesen')
    expect(() => parseTirolVoSearch({ result: { count: 3, results: [a, b] } })).toThrow('Informationsregister: 2 von 3 gelesen')
  })
})

describe('Tirol — the rapporteur in the Landtag\'s steps (08.12.2026)', () => {
  const url = (n: string) => tirolRecordUrl('2026', n)

  // A report is the member's own act (docs/decisions/legal.md, „A holder of public office is named …");
  // from 05.12.2026 until then the rapporteur was cut from the step.
  it('names the rapporteur in a committee\'s decision, the Klubs stay', () => {
    const labels = (html: string, n: string) => parseTirolRecord(html, url(n)).procedure.map((s) => s.label).join(' | ')
    expect(labels(VORLAGE, '573')).toContain('wird einstimmig zum Beschluss erhoben und die Abge. Zangerl-Walser zur Berichterstatterin bestellt.')
    expect(labels(KUNDGEMACHT, '135')).toContain('mehrheitlich (gegen FPÖ und Grüne) zum Beschluss erhoben und der Abg. Lentsch MA zum Berichterstatter bestellt.')
  })

  it('names a long sitting once, in full', () => {
    const labels = parseTirolRecord(VORLAGE, url('573')).procedure.map((s) => s.label)
    expect(labels.join(' | ')).not.toMatch(/Forsch\.\.\.|\.\.\. Sitzung/)
    expect(labels.some((l) => l.startsWith('Sitzung des Ausschusses für Bildung, Kinderbetreuung, Kunst und Kultur sowie Wissenschaft und Forschung am 21.10.2026: '))).toBe(true)
  })

  it('keeps the decision whole where only the rapporteur is named', () => {
    for (const decision of [
      'Dem führenden Ausschuss für Wohnen, Raumordnung, Rechts- und Gemeindeangelegenheiten wird einstimmig die Annahme empfohlen und VPin DIin X zur Berichterstatterin bestellt.',
      'Dem Haus wird einstimmig die Annahme der Regierungsvorlage mit nachstehender Änderung empfohlen und der Abg. Y zum Berichterstatter bestellt: „1. Im Art. II …“',
      'Dem Haus wird einstimmig die Annahme empfohlen und der Abg. X zum Minderheitsberichterstatter bestellt.',
      'Der Empfehlung wird einstimmig beigetreten.',
    ]) expect(tirolDecisionText(decision)).toBe(decision)
  })

  // Fail-safe (review, 05.12.2026; the rapporteur named since 08.12.2026): a person named outside
  // the rapporteur's clause, in a form not read, leaves the decision cut after its vote, or the sitting alone.
  it('names nobody in a form it has not read', () => {
    expect(tirolDecisionText('Dem Haus wird mehrheitlich (gegen FPÖ) die Annahme empfohlen und die Abg. X und Y zu Berichterstattern bestellt.')).toBe('Dem Haus wird mehrheitlich (gegen FPÖ) die Annahme empfohlen.')
    expect(tirolDecisionText('Der Empfehlung wird einstimmig beigetreten. VPin DIin Z wird zur Berichterstatterin bestellt.')).toBe('Der Empfehlung wird einstimmig beigetreten.')
    expect(tirolDecisionText('Der Abänderungsantrag des Abg. X wird abgelehnt; dem Haus wird einstimmig die Annahme empfohlen und der Abg. Y zum Berichterstatter bestellt.')).toBeNull()
    expect(tirolDecisionText('Zum Berichterstatter wird Abg. X bestellt.')).toBeNull()
  })
})
