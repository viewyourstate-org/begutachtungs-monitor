/**
 * Steiermark through its Landtag (17.12.2026): the Word reader for the law
 * texts (`docxText.ts`), the match of a Begutachtung to its
 * Regierungsvorlage and Beschluss (`stmkLandtag.ts`), and what the page is
 * offered from it — against PALLAST's answers as given on 16. and
 * 17.12.2026: the Seveso-Betriebe Gesetz (Begutachtung 569af1a4, Vorlage EZ
 * 363/1, Beschluss Nr. 39 as 363/3) and the StKBBG/StKBFG-Novelle 2026
 * (Begutachtung 41497f29, Vorlage EZ 1409/1, Beschluss Nr. 477 as 1409/6).
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { strToU8, zipSync } from 'fflate'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LandConsultation, LandTextStation } from '../shared/types'
import { splitGap } from '../shared/utils/gaps'
import { DOCX_MAX_XML_BYTES, DocxUnreadableError, docxBodyLines, docxPages, isZip } from '../server/utils/text/docxText'
import { pagesOfBytes } from '../server/utils/laender/texts/read'
import { landDraftUnits } from '../server/utils/laender/landLawDiff'
import { LandSourceError } from '../server/utils/laender/gate'
import { STMK_PERIODS, StmkNotJsonError, parseStmkDraft, stmkReadableBeilage } from '../server/utils/laender/steiermark'
import { UpstreamHttpError, UpstreamUnreachableError } from '../server/utils/upstream/fetch'
import { LandSiteBlockedError } from '../server/utils/laender/session'
import {
  STMK_CHAIN_GAP_DE,
  lgblOfBeschluss,
  parseStmkBeschluss,
  parseStmkEntwurf,
  parseStmkVorlage,
  stmkBeschlussRowsOf,
  stmkChainOf,
  stmkGz,
  stmkLandtagIndexOf,
  stmkLandtagRowsOf,
  stmkAkten,
  stmkEntwurfKey,
  stmkListStages,
  stmkSkipsRead,
  stmkStageOn,
  stmkTitleCheck,
  stmkTitleKey,
  stmkVorlageFinds,
  stmkVorlageOf,
  stmkVoteOf,
  type StmkEntwurf,
  type StmkLandtagReads,
  type StmkVorlage,
} from '../server/utils/laender/stmkLandtag'
import { stmkCurrentMaxAgeMs, stmkLandtagFact, stmkLandtagStore } from '../server/utils/laender/stmkPastStore'
import { lawDecidedAt, type LgblEntry } from '../server/utils/laender/lgblSearch'

// The Landesgesetzblatt's index is a cached Nitro function; no Kundmachung is read here.
vi.mock('../server/utils/laender/lgblIndex', () => ({ lgblXmlUrl: vi.fn() }))
const { comparisonsOf, textSources } = await import('../server/utils/laender/texts/stations')

const FX = 'tests/fixtures/laender/'
const json = (name: string): unknown => JSON.parse(readFileSync(FX + name, 'utf8'))
const bytes = (name: string) => new Uint8Array(readFileSync(FX + name))
const XIX = STMK_PERIODS[0]!

const RV_363 = 'steiermark-gesetzestext-rv-363-1-2026-12-17.docx'
const RV_1409 = 'steiermark-gesetzestext-rv-1409-1-2026-12-17.docx'
const BESCHLUSS_1409 = 'steiermark-gesetzestext-beschluss-1409-6-2026-12-17.docx'

/** A .docx of one body, for the reader's rules on forms the fixtures do not hold. */
function docx(body: string, styles?: string): Uint8Array {
  const files: Record<string, Uint8Array> = {
    'word/document.xml': strToU8(`<?xml version="1.0"?><w:document xmlns:w="w"><w:body>${body}<w:sectPr><w:headerReference r:id="rId1"/></w:sectPr></w:body></w:document>`),
    'word/header1.xml': strToU8('<w:hdr><w:p><w:r><w:t>Seite 1 von 4</w:t></w:r></w:p></w:hdr>'),
  }
  if (styles) files['word/styles.xml'] = strToU8(styles)
  return zipSync(files)
}
const p = (inner: string, props = '') => `<w:p>${props ? `<w:pPr>${props}</w:pPr>` : ''}${inner}</w:p>`
const r = (text: string, props = '') => `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}<w:t xml:space="preserve">${text}</w:t></w:r>`

describe('the Word reader', () => {
  it('reads the Landtag\'s law texts a line per paragraph, the tab a space, headers not at all', () => {
    const [page] = docxPages(bytes(RV_363))
    const lines = page!.split('\n')
    expect(lines).toHaveLength(14)
    expect(lines.slice(0, 5)).toEqual([
      'Gesetz vom […], mit dem das Steiermärkische Seveso-Betriebe Gesetz 2017 geändert wird',
      'Der Landtag Steiermark hat beschlossen:',
      'Das Steiermärkische Seveso-Betriebe Gesetz 2017, LGBl. Nr. 61/2017, wird wie folgt geändert:',
      '1. Im Inhaltsverzeichnis wird nach dem Eintrag „§ 18 Inkrafttreten“ die Zeile „§ 19 Inkrafttreten von Novellen“ eingefügt.',
      '2. § 2 Z 20 lautet:',
    ])
    // „20.⇥Öffentlichkeit" in the file: the number stays legible.
    expect(lines[5]).toMatch(/^„20\. Öffentlichkeit: eine oder mehrere/)
    expect(lines).toContain('„§ 19')
    // The fixture keeps the header part (page numbers); its text is not the law's.
    expect(page).not.toMatch(/von \d|PAGE/)
  })

  it('gives the draft reader the units a PDF would', () => {
    expect(landDraftUnits(docxPages(bytes(RV_363)))?.map((u) => u.heading)).toEqual([
      expect.stringMatching(/^Im Inhaltsverzeichnis wird nach dem Eintrag/),
      '§ 2 Z 20 lautet',
      expect.stringMatching(/^In § 6 Abs\. 3 wird im Einleitungssatz/),
      'In § 6 Abs. 3 Z 4 wird der Punkt am Ende des Satzes durch einen Strichpunkt ersetzt.',
      'Nach § 6 Abs. 3 Z 4 wird folgende Z 5 eingefügt',
      'Nach § 18 wird folgender § 19 angefügt',
    ])
    const units = landDraftUnits(docxPages(bytes(RV_1409)))!
    expect(units).toHaveLength(66)
    // Two Artikel, as the Vorlage prints them: 44 instructions and 22.
    const byArticle = (a: string) => units.filter((u) => u.article?.startsWith(`${a} Änderung`)).length
    expect([byArticle('Artikel 1'), byArticle('Artikel 2')]).toEqual([44, 22])
  })

  it('is told apart from a PDF by its bytes, and read where a PDF is', async () => {
    expect(isZip(bytes(RV_363))).toBe(true)
    expect(isZip(new TextEncoder().encode('%PDF-1.7'))).toBe(false)
    expect(await pagesOfBytes(bytes(RV_363))).toEqual(docxPages(bytes(RV_363)))
  })

  it('reads what Word prints, and nothing it does not', () => {
    const lines = docxBodyLines([
      p(r('Text&amp;mehr') + '<w:r><w:tab/></w:r>' + r('nach&#x2009;Tab')),
      p(r('weg', '<w:vanish/>') + r('sichtbar')),
      p('<w:del w:author="X"><w:r><w:delText>gestrichen</w:delText></w:r></w:del>' + '<w:ins w:author="X">' + r('eingefügt') + '</w:ins>'),
      p(r('Zeile') + '<w:r><w:br/></w:r>' + r('neue')),
      p(r('Kinderbildungs- und ') + '<w:r><w:noBreakHyphen/></w:r>' + r('betreuung') + '<w:r><w:softHyphen/></w:r>' + r('sgesetz')),
      p('<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>' + r('3')),
      p('<mc:AlternateContent><mc:Choice>' + r('Kasten') + '</mc:Choice><mc:Fallback>' + r('Kasten') + '</mc:Fallback></mc:AlternateContent>'),
      '<w:p/>',
    ].join(''))
    expect(lines).toEqual(['Text&mehr nach Tab', 'sichtbar', 'eingefügt', 'Zeile', 'neue', 'Kinderbildungs- und -betreuungsgesetz', '3', 'Kasten', ''])
  })

  it('keeps a text box\'s paragraphs as lines of their own', () => {
    expect(docxBodyLines(p(r('vor') + '<w:r><w:pict><w:txbxContent>' + p(r('im Kasten')) + '</w:txbxContent></w:pict></w:r>' + r(' nach')))).toEqual(['im Kasten', 'vor nach'])
  })

  it('refuses a paragraph Word numbers itself, rather than lose its number', () => {
    const numbered = p(r('Im § 2 wird …'), '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="3"/></w:numPr>')
    expect(() => docxBodyLines(numbered)).toThrow(DocxUnreadableError)
    // numId 0 is „no list".
    expect(docxBodyLines(p(r('frei'), '<w:numPr><w:numId w:val="0"/></w:numPr>'))).toEqual(['frei'])
    // By its style too.
    const styles = '<w:styles><w:style w:type="paragraph" w:styleId="Liste"><w:pPr><w:numPr><w:numId w:val="7"/></w:numPr></w:pPr></w:style></w:styles>'
    expect(() => docxBodyLines(p(r('x'), '<w:pStyle w:val="Liste"/>'), styles)).toThrow(DocxUnreadableError)
    // A tracked change of the properties keeps the old ones beside them: not what is printed.
    expect(docxBodyLines(p(r('y'), '<w:pPrChange><w:pPr><w:numPr><w:numId w:val="2"/></w:numPr></w:pPr></w:pPrChange>'))).toEqual(['y'])
  })

  it('refuses numbering a style inherits, and the default style\'s numbering of a paragraph that names none', () => {
    const style = (attrs: string, inner: string) => `<w:style w:type="paragraph" ${attrs}>${inner}</w:style>`
    const numbered = '<w:pPr><w:numPr><w:numId w:val="4"/></w:numPr></w:pPr>'
    const styles = `<w:styles>${[
      style('w:styleId="Liste"', numbered),
      style('w:styleId="Ziffer"', '<w:basedOn w:val="Liste"/>'),
      style('w:styleId="Frei"', '<w:basedOn w:val="Liste"/><w:pPr><w:numPr><w:numId w:val="0"/></w:numPr></w:pPr>'),
      style('w:styleId="Kreis1"', '<w:basedOn w:val="Kreis2"/>'),
      style('w:styleId="Kreis2"', '<w:basedOn w:val="Kreis1"/>'),
    ].join('')}</w:styles>`
    // A built package, as PALLAST serves it.
    expect(() => docxPages(docx(p(r('1. Im § 2 …'), '<w:pStyle w:val="Ziffer"/>'), styles))).toThrow(DocxUnreadableError)
    // A style based on a numbered one that switches numbering off; a chain that loops.
    expect(docxPages(docx(p(r('§ 2'), '<w:pStyle w:val="Frei"/>') + p(r('§ 3'), '<w:pStyle w:val="Kreis1"/>'), styles))).toEqual(['§ 2\n§ 3'])
    // No style named: the default paragraph style's, with properties or without.
    const byDefault = styles.replace('<w:style w:type="paragraph" w:styleId="Ziffer">', '<w:style w:type="paragraph" w:default="1" w:styleId="Ziffer">')
    expect(() => docxPages(docx(p(r('1. Im § 2 …')), byDefault))).toThrow(DocxUnreadableError)
    expect(() => docxPages(docx(p(r('1. Im § 2 …'), '<w:jc w:val="both"/>'), byDefault))).toThrow(DocxUnreadableError)
    expect(docxPages(docx(p(r('§ 2'), '<w:pStyle w:val="Frei"/>'), byDefault))).toEqual(['§ 2'])
    expect(docxPages(docx(p(r('§ 2')), styles))).toEqual(['§ 2'])
  })

  it('leaves a character reference that names no character as it stands', () => {
    expect(docxBodyLines(p(r('a&#0;b&#x110000;c&#xD800;d&#99999999999;e&#x41;')))).toEqual(['a&#0;b&#x110000;c&#xD800;d&#99999999999;eA'])
  })

  it('refuses a part larger than any law text before inflating it', () => {
    expect(DOCX_MAX_XML_BYTES).toBe(4 * 1024 * 1024)
    // 5 MB of body packs to a few kilobytes: the size it would inflate to is what counts.
    const large = docx(p(r('x'.repeat(5 * 1024 * 1024))))
    expect(large.length).toBeLessThan(100_000)
    expect(() => docxPages(large)).toThrow(/word\/document\.xml zu groß/)
  })

  it('reads a refused document as one without text: the comparison says „Nicht lesbar"', async () => {
    const numbered = docx(p(r('1. Im § 2 …'), '<w:numPr><w:numId w:val="3"/></w:numPr>'))
    expect(() => docxPages(numbered)).toThrow(DocxUnreadableError)
    expect(await pagesOfBytes(numbered)).toEqual([''])
    expect(await pagesOfBytes(zipSync({ 'x.txt': strToU8('kein Word') }))).toEqual([''])
  })

  it('takes a Beilage PALLAST names a Word document, and no other zip (the bundled Stellungnahmen)', () => {
    const word = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    expect(stmkReadableBeilage(bytes(RV_363), word)).toBe(true)
    expect(stmkReadableBeilage(bytes(RV_363), 'application/x-zip-compressed')).toBe(false)
    expect(stmkReadableBeilage(new TextEncoder().encode('%PDF-1.7'), 'application/pdf')).toBe(true)
    expect(stmkReadableBeilage(new TextEncoder().encode('<html>'), word)).toBe(false)
  })

  it('leaves out the section\'s own properties and empty paragraphs', () => {
    expect(docxPages(docx(p(r('§ 1')) + '<w:p/>' + p(r('(1) Text.'))))).toEqual(['§ 1\n(1) Text.'])
  })
})

const vorlage363 = () => parseStmkVorlage(json('steiermark-api-vorlage-43f9cea1-2026-12-16.json'), '43f9cea1-07c7-43ab-9d92-4f1ce6ea05bf', XIX)
const vorlage1409 = () => parseStmkVorlage(json('steiermark-api-vorlage-e2df5292-2026-12-16.json'), 'e2df5292-7cf4-4f06-8c0c-a159fcd3126b', XIX)
const draftOf = (name: string, ref: string) => parseStmkEntwurf(json(name), ref, XIX)
const seveso = () => draftOf('steiermark-api-569af1a4-2026-12-07.json', '569af1a4-93f5-4285-bef6-4ef9de12a0db')
const stkbbg = () => draftOf('steiermark-api-41497f29-2026-12-16.json', '41497f29-6621-46c1-a75c-43ca65dfcc56')
/** The rows of one type out of a search by EZ (`ezOz`), as a period's search for that type would hold them. */
const rowsOfType = (name: string, type: 'REGIERUNGSVORLAGE' | 'BESCHLUSS') =>
  stmkLandtagRowsOf((json(name) as { type: { value: string } }[]).filter((row) => row.type.value === type), type, XIX)

describe('the Landtag\'s documents', () => {
  it('reads a Vorlage\'s Geschäftszahl, EZ, day and law text', () => {
    expect(vorlage363()).toEqual({
      ref: '43f9cea1-07c7-43ab-9d92-4f1ce6ea05bf', period: '', ez: 363, oz: 1, gz: 'ABT03VD-413465/2024-11', submittedAt: '2025-03-20',
      title: 'Gesetz, mit dem das Steiermärkische Seveso-Betriebe Gesetz 2017 geändert wird', lawText: 'Gesetzestext', explanations: 'Vorblatt und Erläuterungen',
    })
    expect(vorlage1409()).toMatchObject({ ez: 1409, oz: 1, gz: 'ABT03VD-1957/2012-113', submittedAt: '2026-05-21', lawText: 'Gesetzestext', explanations: 'Erläuterungen' })
  })

  it('reads a Beschluss\'s number, sitting and day off its head', () => {
    expect(parseStmkBeschluss(json('steiermark-api-beschluss-71c566ef-2026-12-16.json'), '71c566ef-fe79-4317-aa39-96c6d5d291c4', XIX))
      .toMatchObject({ ez: 1409, oz: 6, number: '477', sitting: '20. Landtagssitzung', date: '2026-07-07', lawText: 'Gesetzestext' })
    expect(parseStmkBeschluss(json('steiermark-api-beschluss-1d4c077f-2026-12-17.json'), '1d4c077f-c76b-4f17-93b6-f65cf438a07b', XIX))
      .toMatchObject({ ez: 363, oz: 3, number: '39', sitting: '6. Landtagssitzung', date: '2025-04-29', lawText: 'Gesetzestext' })
  })

  describe('the vote in a Beschluss\'s head (17.12.2026)', () => {
    const HEAD = 'EZ/OZ 1/3 Landtagsbeschluss Nr. 1 1. Landtagssitzung, XIX. Gesetzgebungsperiode , Dienstag, 01.01.2026 Gesetz vom […], mit dem das Steiermärkische Testgesetz geändert wird Das beiliegende Gesetz wurde zum Beschluss erhoben.'
    const END = 'Die Übereinstimmung der Beschlussausfertigung mit der amtlichen Verhandlungsschrift wird bestätigt.'
    const of = (vote: string) => stmkVoteOf(`${HEAD} ${vote} ${END}`)

    it('reads „einstimmig" and a split vote by Klub, in the Beschluss\'s words', () => {
      expect(parseStmkBeschluss(json('steiermark-api-beschluss-1d4c077f-2026-12-17.json'), '1d4c077f-c76b-4f17-93b6-f65cf438a07b', XIX).vote).toBe('Einstimmig')
      // Two parts of the law voted apart (EZ 1409/6): each part with its Klubs, as Oberösterreich's record keeps a split vote.
      expect(parseStmkBeschluss(json('steiermark-api-beschluss-71c566ef-2026-12-16.json'), '71c566ef-fe79-4317-aa39-96c6d5d291c4', XIX).vote).toBe(
        'Hinsichtlich Artikel 1 Novellierungsanordnung 11, 26 und 27 sowie Artikel 2 Novellierungsanordnung 16, 17 und 18 mehrheitlich (mit den Stimmen von FPÖ und ÖVP); hinsichtlich der restlichen Novellierungsanordnungen mehrheitlich (mit den Stimmen von FPÖ, ÖVP und Grüne)')
      expect(of('Der Beschluss wurde mehrheitlich (mit den Stimmen von FPÖ und ÖVP) angenommen.')).toBe('Mehrheitlich (mit den Stimmen von FPÖ und ÖVP)')
      expect(of('Der Beschluss wurde mehrheitlich (mit den Stimmen von FPÖ , ÖVP und KPÖ) angenommen .')).toBe('Mehrheitlich (mit den Stimmen von FPÖ, ÖVP und KPÖ)')
    })

    it('reads nothing it does not recognise, and never a person: the page keeps its gap', () => {
      for (const vote of [
        // No vote sentence at all.
        '',
        // A form not read: „mehrstimmig", a vote without its Klubs, a Klub not among the Landtag's.
        'Der Beschluss wurde mehrstimmig angenommen.',
        'Der Beschluss wurde mehrheitlich angenommen.',
        'Der Beschluss wurde mehrheitlich (mit den Stimmen von FPÖ und MFG) angenommen.',
        // A person in the Klubs' place, or in the part of the law.
        'Der Beschluss wurde mehrheitlich (mit den Stimmen von FPÖ, ÖVP und Abg. Muster) angenommen.',
        'Der Beschluss wurde - hinsichtlich des Antrags von Abg. Muster - einstimmig angenommen.',
        // Against, or with the votes against named: not of the forms read.
        'Der Beschluss wurde mehrheitlich (mit den Stimmen von FPÖ und ÖVP gegen die Stimmen von SPÖ) angenommen.',
        // One part read, another not: nothing, never half a vote.
        'Der Beschluss wurde einstimmig angenommen. Der Beschluss wurde - hinsichtlich § 3 - mit Mehrheit angenommen.',
        // A vote word outside the sentences read.
        'Der Beschluss wurde einstimmig angenommen. Ein Entschließungsantrag wurde abgelehnt.',
      ]) expect(of(vote), vote).toBeNull()
    })
  })

  it('holds each answer to its type and UUID', () => {
    expect(() => parseStmkVorlage(json('steiermark-api-beschluss-71c566ef-2026-12-16.json'), '71c566ef-fe79-4317-aa39-96c6d5d291c4', XIX)).toThrow(LandSourceError)
    expect(() => parseStmkVorlage(json('steiermark-api-vorlage-43f9cea1-2026-12-16.json'), 'e2df5292-7cf4-4f06-8c0c-a159fcd3126b', XIX)).toThrow(LandSourceError)
    expect(() => parseStmkBeschluss(json('steiermark-api-vorlage-43f9cea1-2026-12-16.json'), '43f9cea1-07c7-43ab-9d92-4f1ce6ea05bf', XIX)).toThrow(LandSourceError)
  })

  it('gates a period\'s search as the Begutachtungen\'', () => {
    expect(rowsOfType('steiermark-api-ez-1409-2026-12-16.json', 'BESCHLUSS')).toEqual([{ ref: '71c566ef-fe79-4317-aa39-96c6d5d291c4', ez: 1409, oz: 6, title: expect.stringMatching(/^Gesetz, mit dem das Steiermärkische Kinderbildungs/) }])
    // A row of another type, none at all, one twice: no answer.
    expect(() => stmkLandtagRowsOf(json('steiermark-api-ez-1409-2026-12-16.json'), 'BESCHLUSS', XIX)).toThrow(LandSourceError)
    expect(() => stmkLandtagRowsOf([], 'BESCHLUSS', XIX)).toThrow(LandSourceError)
    const one = (json('steiermark-api-ez-363-2026-12-17.json') as { type: { value: string } }[]).filter((row) => row.type.value === 'BESCHLUSS')
    expect(() => stmkLandtagRowsOf([...one, ...one], 'BESCHLUSS', XIX)).toThrow(LandSourceError)
    expect(() => stmkLandtagRowsOf({ rows: one }, 'BESCHLUSS', XIX)).toThrow(LandSourceError)
  })
})

describe('the match of a Begutachtung to its Vorlage', () => {
  it('reads the Geschäftszahl as Akt and Stück, and every Akt a Vorlage lists', () => {
    expect(stmkGz('ABT03VD-1957/2012-113')).toEqual({ akt: 'ABT03VD-1957/2012', stueck: 113 })
    expect(stmkGz('ABT13-12.00-32/2004-598')).toEqual({ akt: 'ABT13-12.00-32/2004', stueck: 598 })
    expect(stmkGz(null)).toBeNull()
    expect(stmkGz('ohne Stück')).toBeNull()
    // Read off EZ 590/1 and EZ 4032/1 (XVII., XVIII. period, the measurement of 17.12.2026); an entry without a Stück matches nothing.
    expect(stmkAkten('ABT13-1382/2016-19; ABT13-12.00-32/2004-598')).toEqual([{ akt: 'ABT13-1382/2016', stueck: 19 }, { akt: 'ABT13-12.00-32/2004', stueck: 598 }])
    expect(stmkAkten('ABT03VD-304114/2021-12; ABT04-1654/2014-1297; ABT06-3169/2024-126; ABT07-632756/2022; ABT11-3141/2024-120').map((a) => a.akt))
      .toEqual(['ABT03VD-304114/2021', 'ABT04-1654/2014', 'ABT06-3169/2024', 'ABT11-3141/2024'])
  })

  it('checks a title against the draft\'s through typos, a comma and a renamed law', () => {
    expect(stmkTitleCheck(seveso().title, vorlage363().title)).toBe('gleich')
    expect(stmkTitleCheck(stkbbg().title, vorlage1409().title)).toBe('gleich')
    expect(stmkTitleCheck(seveso().title, vorlage1409().title)).toBe('fremd')
    // The drafts' own spellings (measurement of 17.12.2026).
    expect(stmkTitleCheck('Entwurf eines Gesetzes, mit dem das Steiermärkische Jagdgesetz1986 geändert wird (22. Jagdgesetz-Novelle)', 'Gesetz, mit dem das Steiermärkische Jagdgesetz 1986 geändert wird (22. Jagdgesetz-Novelle)')).toBe('gleich')
    expect(stmkTitleCheck('Enwurf eines Landesgesetzes, mit dem das Steiermärkisches Jagdgesetz 1986 geändert wird', 'Landesgesetz, mit dem das Steiermärkische Jagdgesetz 1986 geändert wird')).toBe('gleich')
    expect(stmkTitleCheck('Entwurf eines Gesetzes, über UNESCO Biosphärenparks in der Steiermark', 'Gesetz über UNESCO Biosphärenparks in der Steiermark')).toBe('gleich')
    // Renamed on the way: still the law's.
    expect(stmkTitleCheck('Entwurf eines Gesetzes über die Ausübung des Bergsports (StBSpG)', 'Gesetz über die Regelung des Bergsportführerwesens (StBSpG)')).toBe('aehnlich')
    // A Sammelnovelle that lists the draft's Akt among many is another law.
    expect(stmkTitleCheck('Entwurf eines Gesetzes, mit dem das Steiermärkische Jagdgesetz 1986 geändert wird', 'Gesetz, mit dem das Zweite Steiermärkische Deregulierungsgesetz erlassen wird')).toBe('fremd')
  })

  it('compares titles normalised: lead, genitive, a glued number, case and signs', () => {
    expect(stmkTitleKey('Entwurf eines Gesetzes, mit dem das Steiermärkische Jagdgesetz1986 geändert wird')).toBe(stmkTitleKey('Gesetz, mit dem das Steiermärkische Jagdgesetz 1986 geändert wird'))
    expect(stmkTitleKey('Enwurf eines Landesgesetzes über X – (StXG)')).toBe('landesgesetz über x stxg')
    expect(stmkTitleKey('Entwurf eines Gesetzes, über UNESCO Biosphärenparks')).toBe(stmkTitleKey('Gesetz über UNESCO Biosphärenparks'))
    expect(stmkTitleKey(seveso().title)).toBe(stmkTitleKey(vorlage363().title))
  })

  const index = (vorlagen: StmkVorlage[], entwuerfe: StmkEntwurf[] = [seveso(), stkbbg()]) => ({ entwuerfe, vorlagen })
  const entwurf = (ref: string, gz: string | null, startedAt: string, title: string): StmkEntwurf => ({ ref, period: '17', gz, startedAt, title })
  const vorlage = (ref: string, ez: number, gz: string, submittedAt: string, title: string): StmkVorlage => ({ ...vorlage363(), ref, ez, oz: 1, gz, submittedAt, title })

  it('finds both Vorlagen of the fixtures, each its own, by both routes', () => {
    const both = index([vorlage363(), vorlage1409()])
    expect(stmkVorlageOf(seveso(), both)).toEqual({ state: 'gefunden', vorlage: vorlage363(), check: 'gleich', route: 'beide' })
    expect(stmkVorlageOf(stkbbg(), both)).toEqual({ state: 'gefunden', vorlage: vorlage1409(), check: 'gleich', route: 'beide' })
  })

  it('takes none filed before the draft, of another Akt and another title, or of a foreign title', () => {
    const v = vorlage1409()
    const d = stkbbg()
    const one = (x: StmkVorlage) => stmkVorlageOf(d, index([x])).state
    expect(one({ ...v, submittedAt: '2026-03-31' })).toBe('keine')
    expect(one({ ...v, gz: 'ABT03VD-1958/2012-113', title: `${v.title} und das Steiermärkische Baugesetz` })).toBe('keine')
    // The Akt alone, under a foreign title: a Sammelnovelle that lists it.
    expect(one({ ...v, title: vorlage363().title })).toBe('keine')
    // Without the day it began, neither route searches.
    expect(stmkVorlageOf({ ...d, startedAt: null }, index([v])).state).toBe('ohne-beginn')
  })

  it('finds by the Akt where the title changed, and by the title where the Akt changed', () => {
    const d = stkbbg()
    const v = vorlage1409()
    expect(stmkVorlageOf(d, index([{ ...v, title: `${v.title} und das Steiermärkische Baugesetz` }]))).toMatchObject({ state: 'gefunden', route: 'akt' })
    // StBOG-Novelle 2021: draft ABT06BS-161833/2017-54, Vorlage EZ 1349/1 ABT06BS-2764/2021-7, a year glued in the draft's title.
    const stbog = entwurf('d', 'ABT06BS-161833/2017-54', '2021-03-02', 'Entwurf eines Gesetzes, mit dem das Steiermärkische Berufsschulorganisationsgesetz 1979 geändert wird (StBOG-Novelle2021)')
    const rv = vorlage('v', 1349, 'ABT06BS-2764/2021-7', '2021-04-29', 'Gesetz, mit dem das Steiermärkische Berufsschulorganisationsgesetz 1979 geändert wird (StBOG-Novelle 2021)')
    expect(stmkVorlageOf(stbog, index([rv], [stbog]))).toMatchObject({ state: 'gefunden', route: 'titel', vorlage: { ez: 1349 } })
    // Both changed: nothing, and the page says so.
    const find = stmkVorlageOf(stbog, index([{ ...rv, title: 'Gesetz über die Berufsschulen (Steiermärkisches Berufsschulgesetz 2021)' }], [stbog]))
    expect(find.state).toBe('keine')
    expect(stmkChainOf(find, undefined, undefined, null, STMK_PERIODS, lawDecidedAt).gap).toEqual({ station: 'rv', kind: 'notFound', text: STMK_CHAIN_GAP_DE.rvNotFound })
  })

  it('finds a draft with a misspelt Geschäftszahl by its title, within a year', () => {
    // XIX: the Pflanzenschutzmittelgesetz draft „ABT10-44177/201-87" → EZ 1256/1 ABT10-44177/2014-95.
    const title = 'Gesetz, mit dem das Steiermärkische Pflanzenschutzmittelgesetz 2012 geändert wird'
    const d = entwurf('d', 'ABT10-44177/201-87', '2026-02-19', `Entwurf eines Gesetzes${title.slice('Gesetz'.length)}`)
    expect(stmkAkten(d.gz)).toEqual([])
    expect(stmkVorlageOf(d, index([vorlage('v', 1256, 'ABT10-44177/2014-95', '2026-03-27', title)], [d]))).toMatchObject({ state: 'gefunden', route: 'titel' })
    // Past 365 days the title route looks no further, and without an Akt nothing is found.
    expect(stmkVorlageOf(d, index([vorlage('v', 1256, 'ABT10-44177/2014-95', '2027-02-20', title)], [d])).state).toBe('ohne-gz')
  })

  it('reads a Vorlage that lists several Akten under each of them', () => {
    // XVII: the Kleinfeuerungen draft ABT13-12.00-32/2004-521 and EZ 590/1, titled otherwise.
    const d = entwurf('d', 'ABT13-12.00-32/2004-521', '2015-09-15', 'Entwurf eines Gesetzes, über das Inverkehrbringen von Kleinfeuerungen, die Errichtung, den Betrieb und die Überprüfung von Feuerungsanlagen')
    const v = vorlage('v', 590, 'ABT13-1382/2016-19; ABT13-12.00-32/2004-598', '2016-02-05', 'Gesetz über das Inverkehrbringen von Kleinfeuerungen, die Errichtung, den Betrieb und die Überprüfung von Feuerungsanlagen und Blockheizkraftwerken')
    expect(stmkVorlageOf(d, index([v], [d]))).toMatchObject({ state: 'gefunden', route: 'akt', vorlage: { ez: 590 } })
  })

  it('orders by day, not by Stück, and blocks past the Akt\'s next Begutachtung', () => {
    // ABT04-6767/2014 (XVII): drafts -108 (12.07.2016) and -134 (09.10.2017); Vorlagen -120 (02.09.2016) and -126 (25.10.2017).
    const title = 'Gesetz, mit dem das Steiermärkische Landeshaushaltsgesetz 2014 geändert wird'
    const draft = `Entwurf eines Gesetzes${title.slice('Gesetz'.length)}`
    const d108 = entwurf('a', 'ABT04-6767/2014-108', '2016-07-12', draft)
    const d134 = entwurf('b', 'ABT04-6767/2014-134', '2017-10-09', draft)
    const v120 = vorlage('x', 1083, 'ABT04-6767/2014-120', '2016-09-02', title)
    const v126 = vorlage('y', 1976, 'ABT04-6767/2014-126', '2017-10-25', title)
    const all = index([v120, v126], [d108, d134])
    expect(stmkVorlageOf(d108, all)).toMatchObject({ state: 'gefunden', route: 'beide', vorlage: { ez: 1083 } })
    // A higher Stück for the draft than for its Vorlage.
    expect(stmkVorlageOf(d134, all)).toMatchObject({ state: 'gefunden', route: 'beide', vorlage: { ez: 1976 } })
    // Without -120, -108 gets nothing: -134 began before -126 was filed.
    expect(stmkVorlageOf(d108, index([v126], [d108, d134])).state).toBe('keine')
  })

  it('gives a Vorlage of two sibling Begutachtungen to the one whose title grades better, and to neither where alike', () => {
    // ABT06-530/2020-23 (KBBG) and -31 (KBFG), both 28.02.2023; Vorlagen EZ 3034/1 (-59) and 3035/1 (-60), titled here with a bracket the drafts lack.
    const kbbg = entwurf('a', 'ABT06-530/2020-23', '2023-02-28', 'Entwurf eines Gesetzes, mit dem das Steiermärkische Kinderbildungs- und -betreuungsgesetz 2019 geändert wird')
    const kbfg = entwurf('b', 'ABT06-530/2020-31', '2023-02-28', 'Entwurf eines Gesetzes, mit dem das Steiermärkische Kinderbetreuungsförderungsgesetz 2019 geändert wird')
    const v59 = vorlage('x', 3034, 'ABT06-530/2020-59', '2023-04-28', 'Gesetz, mit dem das Steiermärkische Kinderbildungs- und -betreuungsgesetz 2019 geändert wird (StKBBG-Novelle 2023)')
    const v60 = vorlage('y', 3035, 'ABT06-530/2020-60', '2023-04-28', 'Gesetz, mit dem das Steiermärkische Kinderbetreuungsförderungsgesetz 2019 geändert wird (StKBFG-Novelle 2023)')
    const all = index([v59, v60], [kbbg, kbfg])
    expect(stmkVorlageOf(kbbg, all)).toMatchObject({ state: 'gefunden', route: 'akt', vorlage: { ez: 3034 } })
    expect(stmkVorlageOf(kbfg, all)).toMatchObject({ state: 'gefunden', route: 'akt', vorlage: { ez: 3035 } })
    // Two siblings of one title: the Vorlage is neither's by the Akt.
    const twin = { ...kbbg, ref: 'c' }
    expect(stmkVorlageOf(kbbg, index([v59], [kbbg, twin])).state).toBe('keine')
  })

  it('gives a Begutachtung held twice its Vorlage to the later, and leaves another\'s Vorlage by title alone', () => {
    // ABT10-110898/2017-22 (10.08.2021) and -32 (18.11.2021), one title; Vorlage EZ 1923/1 (13.01.2022).
    const title = 'Gesetz, mit dem das Steiermärkische Landwirtschaftliche Schulerhaltungsgesetz geändert wird'
    const first = entwurf('a', 'ABT10-110898/2017-22', '2021-08-10', `Entwurf eines Gesetzes${title.slice('Gesetz'.length)}`)
    const again = entwurf('b', 'ABT10-110898/2017-32', '2021-11-18', first.title)
    const v = vorlage('x', 1923, 'ABT10-110898/2017-40', '2022-01-13', title)
    expect(stmkVorlageOf(first, index([v], [first, again])).state).toBe('keine')
    expect(stmkVorlageOf(again, index([v], [first, again]))).toMatchObject({ state: 'gefunden', route: 'beide' })
    // Ehrenzeichen ABT03VD-1006/2013: -72 (25.11.2022) has its Vorlage EZ 2918/1 by title; -89 (16.02.2023), another law, not by its Akt.
    const e72 = entwurf('c', 'ABT03VD-1006/2013-72', '2022-11-25', 'Entwurf eines Gesetzes, mit dem das Gesetz über die Schaffung von Ehrenzeichen für Verdienste auf dem Gebiete des Feuerwehr- und Rettungswesens geändert wird')
    const e89 = entwurf('d', 'ABT03VD-1006/2013-89', '2023-02-16', 'Entwurf eines Gesetzes, mit dem das Gesetz über die Schaffung eines Ehrenzeichens des Landes Steiermark geändert wird')
    const v96 = vorlage('y', 2918, 'ABT03VD-1006/2013-96', '2023-03-09', 'Gesetz, mit dem das Gesetz über die Schaffung von Ehrenzeichen für Verdienste auf dem Gebiete des Feuerwehr- und Rettungswesens geändert wird')
    const all = index([v96], [e72, e89])
    expect(stmkVorlageOf(e72, all)).toMatchObject({ state: 'gefunden', route: 'titel', vorlage: { ez: 2918 } })
    expect(stmkVorlageOf(e89, all).state).toBe('keine')
  })

  it('decides nothing where the routes disagree, and names both', () => {
    // Fleischuntersuchungsgebührengesetz: draft ABT03VD-113394/2017-19 (02.08.2018); its Vorlage EZ 2685/1
    // (20.09.2018) under ABT08-43943/2017-90, a later one of its Akt EZ 2253/1 (19.05.2022).
    const title = 'Gesetz, mit dem das Steiermärkische Fleischuntersuchungsgebührengesetz 2007 geändert wird'
    const d = entwurf('d', 'ABT03VD-113394/2017-19', '2018-08-02', `Entwurf eines Gesetzes${title.slice('Gesetz'.length)}`)
    const own = vorlage('x', 2685, 'ABT08-43943/2017-90', '2018-09-20', title)
    const later = vorlage('y', 2253, 'ABT03VD-113394/2017-50', '2022-05-19', title)
    expect(stmkVorlageOf(d, index([own, later], [d]))).toEqual({ state: 'mehrdeutig', names: ['EZ 2685/1', 'EZ 2253/1'] })
  })

  it('decides nothing where two are filed the same day under one title', () => {
    const v = vorlage1409()
    expect(stmkVorlageOf(stkbbg(), index([v, { ...v, ref: 'x', ez: 1500 }])))
      .toEqual({ state: 'mehrdeutig', names: ['EZ 1409/1', 'EZ 1500/1'] })
  })

  it('finds the Beschluss under the Vorlage\'s EZ, by its law', () => {
    expect(stmkBeschlussRowsOf(vorlage1409(), rowsOfType('steiermark-api-ez-1409-2026-12-16.json', 'BESCHLUSS')).map((b) => b.oz)).toEqual([6])
    expect(stmkBeschlussRowsOf(vorlage363(), rowsOfType('steiermark-api-ez-363-2026-12-17.json', 'BESCHLUSS')).map((b) => b.oz)).toEqual([3])
    // Another EZ's, or another law's under the same EZ, is none.
    expect(stmkBeschlussRowsOf(vorlage363(), rowsOfType('steiermark-api-ez-1409-2026-12-16.json', 'BESCHLUSS'))).toEqual([])
    expect(stmkBeschlussRowsOf(vorlage1409(), [{ ref: 'x', ez: 1409, oz: 7, title: 'Landes-Kinderbetreuungsbeihilfe erhalten' }])).toEqual([])
  })
})

/** Two Landesgesetzblätter of the Beschluss's day, as RIS's index would list them: made up for the test, not recorded. */
const INDEX: LgblEntry[] = [
  { nr: 'LGBl. Nr. 70/2026', typ: 'Landesgesetz', titel: 'Gesetz vom 7. Juli 2026, mit dem das Steiermärkische Kinderbildungs- und -betreuungsgesetz 2019 und das Steiermärkische Kinderbetreuungsförderungsgesetz 2019 geändert werden (StKBBG/StKBFG-Novelle 2026)', datum: '2026-08-01', url: 'https://www.ris.bka.gv.at/eli/lgbl/ST/2026/70' },
  { nr: 'LGBl. Nr. 71/2026', typ: 'Landesgesetz', titel: 'Gesetz vom 7. Juli 2026, mit dem das Steiermärkische Baugesetz geändert wird', datum: '2026-08-01', url: null },
]
const beschluss1409 = () => parseStmkBeschluss(json('steiermark-api-beschluss-71c566ef-2026-12-16.json'), '71c566ef-fe79-4317-aa39-96c6d5d291c4', XIX)
const page = (ref: string) => `https://pallast2.stmk.gv.at/pallast-p/pub/document?ref=${ref}`
/** The StKBBG/StKBFG-Novelle's draft as a list row or the page reads it, closed. */
const stkbbgRow = (): LandConsultation => ({ ...parseStmkDraft(json('steiermark-api-41497f29-2026-12-16.json'), '41497f29-6621-46c1-a75c-43ca65dfcc56')!.draft, active: false })

describe('the chain on the draft\'s page', () => {
  const found = () => ({ state: 'gefunden' as const, vorlage: vorlage1409(), check: 'gleich' as const, route: 'beide' as const })
  const rows = () => rowsOfType('steiermark-api-ez-1409-2026-12-16.json', 'BESCHLUSS')

  it('links Vorlage and Beschluss by their law text, and dates the Landesgesetzblatt by the Beschluss', () => {
    const chain = stmkChainOf(found(), rows(), beschluss1409(), INDEX, STMK_PERIODS, lawDecidedAt)
    expect(chain.procedure).toEqual([
      { date: '2026-05-21', label: 'Regierungsvorlage, EZ 1409/1', url: `${page('e2df5292-7cf4-4f06-8c0c-a159fcd3126b')}#dok=Gesetzestext`, station: 'rv', explanations: { label: 'Erläuterungen', url: `${page('e2df5292-7cf4-4f06-8c0c-a159fcd3126b')}#dok=Erl%C3%A4uterungen` } },
      { date: '2026-07-07', label: 'Landtagsbeschluss Nr. 477, 20. Landtagssitzung', url: `${page('71c566ef-fe79-4317-aa39-96c6d5d291c4')}#dok=Gesetzestext`, station: 'parlament' },
    ])
    expect(chain.stage).toEqual({ station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 70/2026', date: '2026-08-01', url: INDEX[0]!.url, via: 'suche', unique: true, certainBy: 'beschluss' })
    // The vote as the Beschluss's head gives it, by Klub (17.12.2026; until then null and „Nicht im Monitor").
    expect(chain.landtag).toEqual({ committee: null, subcommittee: false, report: null, motions: [], decision: { date: '2026-07-07', vote: 'Hinsichtlich Artikel 1 Novellierungsanordnung 11, 26 und 27 sowie Artikel 2 Novellierungsanordnung 16, 17 und 18 mehrheitlich (mit den Stimmen von FPÖ und ÖVP); hinsichtlich der restlichen Novellierungsanordnungen mehrheitlich (mit den Stimmen von FPÖ, ÖVP und Grüne)' } })
    // The Vorlage's Erläuterungen on its own step (above): the Landtag's document, not one of the draft's.
    expect(chain).not.toHaveProperty('documents')
    expect(chain.gap).toBeNull()
  })

  it('takes no Landesgesetzblatt of another day or another law, and says the index unread', () => {
    expect(lgblOfBeschluss('2026-07-08', vorlage1409().title, INDEX, lawDecidedAt)).toBeNull()
    expect(lgblOfBeschluss('2026-07-07', vorlage363().title, INDEX, lawDecidedAt)).toBeNull()
    // Two of the day for the law: none.
    expect(lgblOfBeschluss('2026-07-07', vorlage1409().title, [INDEX[0]!, { ...INDEX[0]!, nr: 'LGBl. Nr. 72/2026' }], lawDecidedAt)).toBeNull()
    const decided = { station: 'parlament', label: 'Im Landtag beschlossen', detail: null, date: '2026-07-07', joined: true }
    expect(stmkChainOf(found(), rows(), beschluss1409(), [], STMK_PERIODS, lawDecidedAt)).toMatchObject({ stage: decided, lgblUnread: false })
    // The index unread: the Beschluss still stands (until 17.12.2026 the stage fell to „unknown"), and the
    // Landesgesetzblatt's row says it could not look.
    const unread = stmkChainOf(found(), rows(), beschluss1409(), null, STMK_PERIODS, lawDecidedAt)
    expect(unread).toMatchObject({ stage: decided, lgblUnread: true, gap: null })
    expect(unread.procedure.map((s) => s.station)).toEqual(['rv', 'parlament'])
    expect(stmkStageOn({ ...stkbbgRow(), lgblSearch: 'nicht-gefunden' }, unread)).toMatchObject({ stage: decided, lgblSearch: 'nicht-abrufbar' })
  })

  it('says where it stopped and why, with the lead word of whose gap it is; a pure miss is the search\'s state, without one', () => {
    const at = (chain: ReturnType<typeof stmkChainOf>) => [chain.gap?.station, chain.gap?.kind, splitGap(chain.gap?.text)?.kind ?? null]
    expect(at(stmkChainOf(undefined, undefined, undefined, null, STMK_PERIODS, lawDecidedAt))).toEqual(['rv', 'unavailable', 'unavailable'])
    // A pure miss (maintainer, 17.12.2026): no lead word, as the rail's „kein Beschluss gefunden"; until then „Nicht lesbar".
    expect(at(stmkChainOf({ state: 'keine' }, undefined, undefined, null, STMK_PERIODS, lawDecidedAt))).toEqual(['rv', 'notFound', null])
    expect(STMK_CHAIN_GAP_DE.rvNotFound).toBe('Keine gefunden. Der Monitor sucht die Regierungsvorlage über Geschäftszahl und Titel des Entwurfs; eine unter anderer Geschäftszahl und anderem Titel findet er nicht.')
    expect(STMK_CHAIN_GAP_DE.beschlussNotFound).toBe('Keiner gefunden. Der Monitor sucht den Beschluss des Landtags unter der Einlagezahl der Vorlage; ob der Landtag sie noch berät, sagt er deshalb nicht.')
    const ambiguous = stmkChainOf({ state: 'mehrdeutig', names: ['EZ 1409/1', 'EZ 1500/1'] }, undefined, undefined, null, STMK_PERIODS, lawDecidedAt)
    expect(ambiguous.gap?.text).toBe('Nicht lesbar: Zu diesem Entwurf passen 2 Regierungsvorlagen des Landtags (EZ 1409/1, EZ 1500/1); welche ihn umsetzt, entscheidet der Monitor nicht.')
    expect(at(ambiguous)).toEqual(['rv', 'ambiguous', 'unreadable'])
    // The Geschäftszahl unread: the Akt route did not start, so no pure miss; still „Nicht lesbar".
    expect(at(stmkChainOf({ state: 'ohne-gz' }, undefined, undefined, null, STMK_PERIODS, lawDecidedAt))).toEqual(['rv', 'notSearched', 'unreadable'])
    // Past the Vorlage: its step stands, and the Landtag's row says what is missing.
    for (const [rowsRead, beschluss, kind, lead] of [[undefined, undefined, 'unavailable', 'unavailable'], [[], undefined, 'notFound', null], [[...rows(), ...rows()], undefined, 'ambiguous', 'unreadable'], [rows(), undefined, 'unavailable', 'unavailable']] as const) {
      const chain = stmkChainOf(found(), rowsRead, beschluss, INDEX, STMK_PERIODS, lawDecidedAt)
      expect(chain.procedure.map((s) => s.station)).toEqual(['rv'])
      expect(chain.stage).toMatchObject({ station: 'rv', detail: 'EZ 1409/1', joined: true })
      expect(at(chain)).toEqual(['parlament', kind, lead])
    }
    // Every gap sentence opens with one of the four lead words; the two misses with none.
    for (const text of [STMK_CHAIN_GAP_DE.rvUnavailable, STMK_CHAIN_GAP_DE.rvNoGz, STMK_CHAIN_GAP_DE.rvNoStart, STMK_CHAIN_GAP_DE.beschlussUnavailable, STMK_CHAIN_GAP_DE.beschlussAmbiguous(2)]) {
      expect(splitGap(text), text).not.toBeNull()
    }
    for (const text of [STMK_CHAIN_GAP_DE.rvNotFound, STMK_CHAIN_GAP_DE.beschlussNotFound]) expect(splitGap(text), text).toBeNull()
  })

  it('says it did not search where the day the Begutachtung began is not read, never that it found none', () => {
    const find = stmkVorlageOf({ ...stkbbg(), startedAt: null }, { entwuerfe: [stkbbg()], vorlagen: [vorlage1409()] })
    // Until 17.12.2026: „keine", and the page said it had searched over Geschäftszahl and title.
    expect(stmkChainOf(find, undefined, undefined, null, STMK_PERIODS, lawDecidedAt).gap).toEqual({
      station: 'rv',
      kind: 'notSearched',
      text: 'Nicht lesbar: Wann die Begutachtung dieses Entwurfs begann, kann der Monitor nicht lesen; ohne diesen Tag sucht er die Regierungsvorlage nicht.',
    })
  })

  it('links no law text a Vorlage does not carry: the page reads none from PALLAST\'s web pages', () => {
    const chain = stmkChainOf({ state: 'gefunden', vorlage: { ...vorlage1409(), lawText: null }, check: 'gleich', route: 'beide' }, [], undefined, INDEX, STMK_PERIODS, lawDecidedAt)
    expect(chain.procedure[0]!.url).toBeNull()
  })

  it('offers the page the Vorlage against the Beschluss\'s text, in place of the Kundmachung, and the whole way', () => {
    const chain = stmkChainOf(found(), rows(), beschluss1409(), INDEX, STMK_PERIODS, lawDecidedAt)
    const draft: LandConsultation = { ...parseStmkDraft(json('steiermark-api-41497f29-2026-12-16.json'), '41497f29-6621-46c1-a75c-43ca65dfcc56')!.draft, stage: chain.stage as LandConsultation['stage'] }
    const record = { draft, statements: [], statementsUrl: null, statementsGap: null, filing: { kind: 'document' as const }, summary: null, procedure: chain.procedure, landtag: chain.landtag, retentionNote: null, listUrl: '' }
    const t = textSources('stmk', record)
    expect(t.rv?.document).toEqual({ label: 'Regierungsvorlage, EZ 1409/1', url: chain.procedure[0]!.url, publisher: 'Landtag Steiermark' })
    expect(t.plenum?.document).toEqual({ label: 'Landtagsbeschluss Nr. 477, 20. Landtagssitzung', url: chain.procedure[1]!.url, publisher: 'Landtag Steiermark' })
    expect(comparisonsOf('stmk', record, false)).toEqual([['entwurf', 'rv'], ['rv', 'plenum'], ['entwurf', 'lgbl']])
  })
})

describe('the Landtag\'s texts against each other', async () => {
  // Nitro's cache wrapper, for the service module's imports; nothing here is cached.
  vi.stubGlobal('defineCachedFunction', (fn: unknown) => fn)
  const { compareReadTexts } = await import('../server/utils/laender/landLawDiffService')
  const read = async (name: string) => {
    const pages = await pagesOfBytes(bytes(name))
    return { units: landDraftUnits(pages), text: pages.join('\n'), pages }
  }
  const doc = { label: 'x', url: 'u', publisher: 'p' }

  it('EZ 363: the Beschluss is the Vorlage\'s file, every unit unchanged', async () => {
    const r363 = await read(RV_363)
    const c = compareReadTexts('rv', 'plenum', [r363, r363], [doc, doc])
    expect(c.stats).toEqual({ total: 6, unchanged: 6, changed: 0, editorial: 0, inserted: 0, removed: 0 })
  })

  it('EZ 1409: the Landtag set a „§" the Vorlage had left out, and nothing else', async () => {
    const c = compareReadTexts('rv', 'plenum', [await read(RV_1409), await read(BESCHLUSS_1409)], [doc, doc])
    expect(c.stats).toEqual({ total: 66, unchanged: 65, changed: 1, editorial: 1, inserted: 0, removed: 0 })
    const changed = c.units.find((u) => u.change === 'changed')!
    expect(changed.heading).toBe('§ 33 lautet')
    expect(changed.fromText).toContain('gemäß 2 Abs. 3 Steiermärkisches Schulzeit-Ausführungsgesetz')
    expect(changed.toText).toContain('gemäß § 2 Abs. 3 Steiermärkisches Schulzeit-Ausführungsgesetz')
  })
})

describe('the Landtag\'s documents on disk', () => {
  let dir: string
  let before: string | undefined
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'stmk-landtag-'))
    before = process.env.BM_STATE_DIR
    process.env.BM_STATE_DIR = dir
  })
  afterEach(() => {
    if (before === undefined) delete process.env.BM_STATE_DIR
    else process.env.BM_STATE_DIR = before
    rmSync(dir, { recursive: true, force: true })
  })
  const xviii = STMK_PERIODS.find((p) => p.key === '18')!

  it('reads each once, keeps it, and keeps nothing of a failed read', async () => {
    let asked = 0
    const read = async () => { asked++; return vorlage363() }
    expect(await stmkLandtagFact(xviii, 'a', read)).toEqual(vorlage363())
    expect(await stmkLandtagFact(xviii, 'a', read)).toEqual(vorlage363())
    expect(asked).toBe(1)
    await expect(stmkLandtagFact(xviii, 'b', async () => { throw new Error('403') })).rejects.toThrow('403')
    expect(Object.keys((await stmkLandtagStore.load('18'))!.entries)).toEqual(['a'])
  })

  it('trusts a closed period\'s fact for good, the current period\'s for one to two weeks, spread by its UUID', async () => {
    const DAY = 24 * 60 * 60 * 1000
    const seveso = '43f9cea1-07c7-43ab-9d92-4f1ce6ea05bf'
    const ages = [seveso, `entwurf-${seveso}`, 'e2df5292-7cf4-4f06-8c0c-a159fcd3126b', '00000000-0000-0000-0000-000000000000', '00000006-0000-0000-0000-000000000000'].map((k) => stmkCurrentMaxAgeMs(k) / DAY)
    // A key's prefix is read past; seven days and up to six more.
    expect(ages).toEqual([7 + (0x43f9cea1 % 7), 7 + (0x43f9cea1 % 7), 7 + (0xe2df5292 % 7), 7, 13])
    let asked = 0
    const read = async () => { asked++; return vorlage363() }
    let t = Date.parse('2026-12-17T00:00:00Z')
    const now = () => t
    await stmkLandtagFact(xviii, seveso, read, stmkLandtagStore, now)
    await stmkLandtagFact(XIX, seveso, read, stmkLandtagStore, now)
    t += stmkCurrentMaxAgeMs(seveso) - 1
    await stmkLandtagFact(XIX, seveso, read, stmkLandtagStore, now)
    expect(asked).toBe(2)
    t += 2
    await stmkLandtagFact(xviii, seveso, read, stmkLandtagStore, now)
    await stmkLandtagFact(XIX, seveso, read, stmkLandtagStore, now)
    expect(asked).toBe(3)
    // The current period's file is its own.
    expect(await stmkLandtagStore.load('aktuell')).not.toBeNull()
  })

  it('keeps nothing of the current period on disk past its age, nor what a period since closed left', async () => {
    const DAY = 24 * 60 * 60 * 1000
    let t = Date.parse('2026-12-17T00:00:00Z')
    const now = () => t
    const keys = () => stmkLandtagStore.load('aktuell').then((f) => Object.keys(f!.entries).sort())
    const short = '00000000-0000-0000-0000-000000000000'
    const long = '00000006-0000-0000-0000-000000000000'
    await stmkLandtagFact(XIX, short, async () => vorlage363(), stmkLandtagStore, now)
    await stmkLandtagFact(XIX, long, async () => vorlage363(), stmkLandtagStore, now)
    // Eight days on, any read of the file drops the seven-day one: it is asked for no more.
    t += 8 * DAY
    await stmkLandtagFact(XIX, long, async () => { throw new Error('not asked') }, stmkLandtagStore, now)
    expect(await keys()).toEqual([long])
    // The period closes: the next one's reads leave nothing of it in the file.
    const xx = { ...XIX, gp: 'XX' }
    await stmkLandtagFact(xx, 'b', async () => vorlage1409(), stmkLandtagStore, now)
    expect(await keys()).toEqual(['b'])
  })

  it('loses no entry to two reads at once', async () => {
    await Promise.all(['a', 'b', 'c'].map((key) => stmkLandtagFact(xviii, key, async () => [] as never[])))
    expect(Object.keys((await stmkLandtagStore.load('18'))!.entries).sort()).toEqual(['a', 'b', 'c'])
  })
})

describe('the Vorlage\'s Erläuterungen in the Begründungsvergleich', async () => {
  vi.stubGlobal('defineCachedFunction', (fn: unknown) => fn)
  const { readLandReasoning } = await import('../server/utils/laender/landReasoningService')
  // The StKBBG/StKBFG-Novelle's chain: the Vorlage's law text and its Erläuterungen, each a Word Beilage of EZ 1409/1.
  const chain = stmkChainOf({ state: 'gefunden', vorlage: vorlage1409(), check: 'gleich', route: 'beide' }, [], undefined, null, STMK_PERIODS, lawDecidedAt)
  const file: Record<string, string> = {
    [chain.procedure[0]!.url!]: 'steiermark-gesetzestext-rv-1409-1-2026-12-17.docx',
    [chain.procedure[0]!.explanations!.url]: 'steiermark-erlaeuterungen-rv-1409-1-2026-12-17.docx',
  }
  const draftDoc = { title: 'StKBBG StKBFG, Entwurf', url: `${page('41497f29-6621-46c1-a75c-43ca65dfcc56')}#dok=x` }
  // The draft's documents as the Begutachtung lists them, and no Vorlage's among them.
  const draft = { ...parseStmkDraft(json('steiermark-api-41497f29-2026-12-16.json'), '41497f29-6621-46c1-a75c-43ca65dfcc56')!.draft, documents: [draftDoc] }
  const detail = { draft, statements: [], statementsUrl: null, statementsGap: null, filing: { kind: 'document' as const }, summary: null, procedure: chain.procedure, landtag: null, retentionNote: null, listUrl: '', comparisons: [['entwurf', 'rv']] as [LandTextStation, LandTextStation][] }

  it('reads them from the Word Beilage on the Vorlage\'s step, „Zu Z 4 (§ 9):" by „Zu Z 4 (§ 9):"', async () => {
    const pagesOf = async (url: string) => (file[url] ? pagesOfBytes(bytes(file[url])) : ['§ 9 Text des Entwurfs.'])
    const inputs = await readLandReasoning('stmk', detail, { pagesOf, comparison: async () => ({ unavailableReason: null }) as never })
    if ('unavailable' in inputs) throw new Error(inputs.unavailable)
    // 43 entries, 41 with their §§ (until 17.12.2026: none — the Vorlage's law text was read for its Erläuterungen).
    expect(inputs.after).toHaveLength(43)
    expect(inputs.after.filter((e) => e.paras.length)).toHaveLength(41)
    expect(inputs.after.find((e) => e.paras.includes('9'))?.text.join(' ')).toMatch(/\S/)
    // Credited to the document read, the Landtag's.
    expect(inputs.sources[1]).toEqual({ label: 'Erläuterungen', url: chain.procedure[0]!.explanations!.url, publisher: 'Landtag Steiermark' })
  })
})

describe('a list row\'s stage from the chain\'s index (17.12.2026)', () => {
  const index = { entwuerfe: [stkbbg(), seveso()], vorlagen: [vorlage363(), vorlage1409()] }
  const finds = () => stmkVorlageFinds(index)
  const row = stkbbgRow
  const parts = (id: string) => ({ period: '', ref: id.slice('stmk-'.length) })

  it('shows the Vorlage the index finds where the row has no later stage, never the Beschluss', () => {
    const [out] = stmkListStages([row()], finds(), parts)
    expect(out!.stage).toEqual({ station: 'rv', label: 'Regierungsvorlage', detail: 'EZ 1409/1', date: '2026-05-21', joined: true })
  })

  it('keeps the title search\'s Kundmachung: never an earlier stage over a later one', () => {
    const searched: LandConsultation = { ...row(), stage: { station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 83/2026', date: '2026-08-01', via: 'suche' } }
    expect(stmkListStages([searched], finds(), parts)).toEqual([searched])
    const unread: LandConsultation = { ...row(), stage: 'unknown' }
    expect(stmkListStages([unread], finds(), parts)).toEqual([unread])
  })

  it('leaves a row as it was where the index decides nothing, holds no such draft, or the draft still runs', () => {
    const before = row()
    expect(stmkListStages([before], {}, parts)).toEqual([before])
    expect(stmkListStages([before], stmkVorlageFinds({ entwuerfe: [stkbbg()], vorlagen: [] }), parts)).toEqual([before])
    expect(stmkListStages([{ ...before, active: true }], finds(), parts)[0]!.stage).toBeUndefined()
    expect(stmkListStages([before], finds(), () => null)).toEqual([before])
  })

  it('works every draft\'s find out once per index, the same as one by one', () => {
    const all = finds()
    expect(Object.keys(all)).toEqual([stmkEntwurfKey(stkbbg()), stmkEntwurfKey(seveso())])
    for (const d of index.entwuerfe) expect(all[stmkEntwurfKey(d)]).toEqual(stmkVorlageOf(d, index))
    expect(all['|41497f29-6621-46c1-a75c-43ca65dfcc56']).toMatchObject({ state: 'gefunden', vorlage: { ez: 1409 } })
  })
})

describe('the page\'s stage: the lists\' rule, the later of the two (17.12.2026)', () => {
  const lgbl83 = { station: 'bgbl' as const, label: 'Kundgemacht', detail: 'LGBl. Nr. 83/2026', date: '2026-08-01', via: 'suche' as const }
  const vorlage = () => stmkChainOf({ state: 'gefunden', vorlage: vorlage1409(), check: 'gleich', route: 'beide' }, [], undefined, INDEX, STMK_PERIODS, lawDecidedAt)
  const beschluss = (lgblIndex: LgblEntry[]) => stmkChainOf({ state: 'gefunden', vorlage: vorlage1409(), check: 'gleich', route: 'beide' }, rowsOfType('steiermark-api-ez-1409-2026-12-16.json', 'BESCHLUSS'), beschluss1409(), lgblIndex, STMK_PERIODS, lawDecidedAt)

  it('keeps the title search\'s Kundmachung over a Vorlage or a Beschluss the chain found', () => {
    // Until 17.12.2026 the page showed „Regierungsvorlage" where its list row said „Kundgemacht".
    expect(stmkStageOn({ ...stkbbgRow(), stage: lgbl83 }, vorlage()).stage).toEqual(lgbl83)
    expect(stmkStageOn({ ...stkbbgRow(), stage: lgbl83 }, beschluss([])).stage).toEqual(lgbl83)
  })

  it('takes the chain\'s Kundmachung, dated by the Beschluss, over the title search\'s', () => {
    const chain = beschluss(INDEX)
    expect(stmkStageOn({ ...stkbbgRow(), stage: lgbl83 }, chain).stage).toMatchObject({ detail: 'LGBl. Nr. 70/2026', certainBy: 'beschluss' })
  })

  it('takes the chain\'s stage where the title search found nothing, and leaves the row where the chain reached nothing', () => {
    const missed = { ...stkbbgRow(), lgblSearch: 'nicht-gefunden' as const }
    expect(stmkStageOn(missed, vorlage())).toMatchObject({ stage: { station: 'rv', detail: 'EZ 1409/1' }, lgblSearch: 'nicht-gefunden' })
    expect(stmkStageOn(missed, beschluss([])).stage).toMatchObject({ station: 'parlament', joined: true })
    expect(stmkStageOn(missed, stmkChainOf({ state: 'keine' }, undefined, undefined, null, STMK_PERIODS, lawDecidedAt))).toEqual(missed)
  })
})

describe('the index without a document PALLAST does not serve (17.12.2026)', () => {
  const xviii = STMK_PERIODS.find((p) => p.key === '18')!
  const url = 'https://pallast2.stmk.gv.at/pallast-18-p/api/pub/materials/documents/x'
  /** A period of two Begutachtungen and one law Vorlage; `fail` throws for the document or the search it names. */
  const reads = (fail: { ref?: string; search?: boolean; err: unknown }): StmkLandtagReads => ({
    rows: async (_period, type) => {
      if (fail.search && type === 'REGIERUNGSVORLAGE') throw fail.err
      return type === 'BEGUTACHTUNGSVERFAHREN'
        ? [{ ref: 'a', ez: null, oz: null, title: 'A' }, { ref: 'b', ez: null, oz: null, title: 'B' }]
        : [{ ref: 'v', ez: 1, oz: 1, title: 'Gesetz über V' }]
    },
    entwurf: async (period, ref) => {
      if (fail.ref === ref) throw fail.err
      return { ref, period: period.key, gz: null, startedAt: '2020-01-01', title: ref }
    },
    vorlage: async (period, ref) => ({ ...vorlage363(), ref, period: period.key }),
  })

  it('leaves out and counts a document answered 404 or refused by the gate', async () => {
    // Until 17.12.2026 one such document failed the whole index, and no draft found its Vorlage.
    for (const err of [new UpstreamHttpError(404, url), new LandSourceError('stmk', 'keine Begutachtung: b')]) {
      const index = await stmkLandtagIndexOf(reads({ ref: 'b', err }), [xviii])
      expect(index.entwuerfe.map((e) => e.ref)).toEqual(['a'])
      expect(index.vorlagen).toHaveLength(1)
      expect(index.missing).toBe(1)
    }
  })

  it('fails as a whole for a block, an outage, an error page or a failed search', async () => {
    for (const err of [new UpstreamHttpError(403, url), new LandSiteBlockedError(Date.now() + 1000), new UpstreamUnreachableError(url, new Error('ECONNRESET')), new UpstreamHttpError(503, url), new StmkNotJsonError(url)]) {
      await expect(stmkLandtagIndexOf(reads({ ref: 'b', err }), [xviii]), err.message).rejects.toBe(err)
    }
    const refused = new LandSourceError('stmk', 'XVIII: Suche ohne REGIERUNGSVORLAGE')
    await expect(stmkLandtagIndexOf(reads({ search: true, err: refused }), [xviii])).rejects.toBe(refused)
    expect(stmkSkipsRead(new UpstreamHttpError(404, url), 'search')).toBe(false)
  })
})
