/**
 * The four Länder read since 30.10.2026 — Burgenland, Niederösterreich,
 * Steiermark, Vorarlberg — against their pages as served that day
 * (`tests/fixtures/laender/*-2026-10-30.html`, trimmed to what the parsers
 * read; Burgenland's archive only with panels whose Stellungnahmen come from
 * organisations, so no private person's name enters the repository).
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BGLD_CURRENT, bgldNextPage, bgldSubmitter, bgldUnidYear, parseBgldPage } from '../server/utils/laender/burgenland'
import { draftKindOfTitle, landDate } from '../server/utils/laender/draftKind'
import { LandEntryError, LandSourceError, landSourceStateOf } from '../server/utils/laender/gate'
import { noeDraftUrl, parseNoeDraftPage, parseNoeList } from '../server/utils/laender/niederoesterreich'
import { LandSiteBlockedError, LandSiteBusyError, SitePacer, documentLink, documentLinkParts } from '../server/utils/laender/session'
import { STMK_PERIODS, isStmkDocumentUrl, parseStmkDraft, parseStmkRows, stmkAttachmentBytes, stmkDocumentBytes, stmkPartsOf, stmkSearchBody, droppedConnection, stmkRowsOf } from '../server/utils/laender/steiermark'
import { draftCandidates } from '../server/utils/laender/texts/read'
import { UpstreamHttpError, UpstreamUnreachableError } from '../server/utils/upstream/fetch'
import { parseVbgFormUrl, parseVbgList } from '../server/utils/laender/vorarlberg'

const fx = (name: string) => readFileSync(`tests/fixtures/laender/${name}`, 'utf8')

describe('landDate', () => {
  it('reads every form the four Länder write a date in', () => {
    expect(landDate('Nov 5, 2026')).toBe('2026-11-05')
    expect(landDate('Oct 28, 2026')).toBe('2026-10-28')
    expect(landDate('10. November 2026')).toBe('2026-11-10')
    expect(landDate('3. Jänner 2027')).toBe('2027-01-03')
    expect(landDate('05.11.2026')).toBe('2026-11-05')
    expect(landDate('2026-11-05')).toBe('2026-11-05')
  })
  it('refuses what is no date, rather than guess', () => {
    expect(landDate('Feb 30, 2026')).toBeNull()
    expect(landDate('demnächst')).toBeNull()
  })
})

describe('draftKindOfTitle', () => {
  it('takes the first of the two words the title names', () => {
    expect(draftKindOfTitle('Entwurf eines Gesetzes, mit dem das Burgenländische Straßengesetz 2005 geändert wird')).toBe('gesetz')
    expect(draftKindOfTitle('Verordnung, mit der die Übertragung von Zuständigkeiten des Burgenländischen Kinder- und Jugendhilfegesetzes festgesetzt wird')).toBe('verordnung')
    expect(draftKindOfTitle('NÖ Sozialbetreuungsberufe-Ausbildungsverordnung 2007 (NÖ SBB-AV 2007), Änderung')).toBe('verordnung')
    expect(draftKindOfTitle('Dienstrechts-Novelle 2026 – NÖ Landes-Bedienstetengesetz (NÖ LBG), Änderung')).toBe('gesetz')
  })
})

describe('Burgenland', () => {
  const current = parseBgldPage(fx('burgenland-aktuell-2026-10-30.html'), 'https://apps.bgld.gv.at/web/landesrecht.nsf/begutachtungen_aktuell.xsp')
  const archiveHtml = fx('burgenland-abgeschlossen-gesetz-2026-2026-10-30.html')
  const archive = parseBgldPage(archiveHtml, 'https://apps.bgld.gv.at/web/landesrecht.nsf/begutachtungen_abgeschlossen.xsp?year=2026&typ=Gesetz', 'gesetz')

  it('reads the running list: title, the English-formatted Frist, documents, the first attachment as number', () => {
    expect(current).toHaveLength(4)
    const first = current[0]!.draft
    expect(first.id).toBe('bgld-d2a48001b3dfeeb0c1258e8a0025530a')
    expect(first.kind).toBe('verordnung')
    expect(first.deadline).toBe('2026-11-05')
    expect(first.startedAt).toBeNull()
    expect(first.documents.map((d) => d.title)).toEqual(['Entwurf und Erläuterungen', 'Anlage 1', 'Umweltbericht'])
    expect(first.documents[0]!.url).toMatch(/^https:\/\/apps\.bgld\.gv\.at\/web\/landesrecht\.nsf\/xsp\/.+\.pdf$/)
    expect(current.every((e) => e.statements.length === 0)).toBe(true)
  })

  it('reads the archive with its kind, its Frist and the Stellungnahmen, named only where certainly an organisation', () => {
    expect(archive.map((e) => e.draft.deadline)).toEqual(['2026-10-28', '2026-10-27', '2026-10-19'])
    expect(archive.every((e) => e.draft.kind === 'gesetz')).toBe(true)
    // „AK" is certain (`bgldSubmitter`); „Seniorenrat" the Bund's rule does not name: listed, without a name.
    expect(archive[2]!.statements.map((s) => s.name)).toEqual(['Arbeiterkammer', null])
  })

  it('expands only the labels whose meaning is certain, and names no surname and no bare place', () => {
    expect(bgldSubmitter('Stellungnahme BMJ')).toBe('Bundesministerium für Justiz')
    expect(bgldSubmitter('Stellungnahme IV Burgenland')).toBe('Industriellenvereinigung Burgenland')
    // Typed so in the archive, and still the chamber's.
    expect(bgldSubmitter('Stellungahme AK')).toBe('Arbeiterkammer')
    expect(bgldSubmitter('Stlellungnahme LVwG')).toBe('Landesverwaltungsgericht Burgenland')
    expect(bgldSubmitter('Stellungnahme Mustermann')).toBeNull()
    expect(bgldSubmitter('Stellungnahme Horitschon')).toBeNull()
    expect(bgldSubmitter('Stellungnahme SV')).toBeNull()
    expect(bgldSubmitter('Stellungnahme BGM Oberwart')).toBeNull()
  })

  it('says no private person\'s name, in the row or in its link', () => {
    // The Land names the file as it labels it, so the address says the name too.
    const changed = archiveHtml.replace(/Stellungnahme( |%20|\+)Seniorenrat/g, 'Stellungnahme$1Mustermann')
    expect(changed).toMatch(/href="[^"]*Mustermann[^"]*\.pdf/)
    const page = 'https://apps.bgld.gv.at/x'
    const [organisation, person] = parseBgldPage(changed, page, 'gesetz')[2]!.statements
    expect(organisation!.url).toMatch(/Stellungnahme(?:%20|\+)AK\.pdf$/)
    expect(person).toEqual({ name: null, url: `${page}#stellungnahme-2`, onPage: true })
  })

  it('finds the pager postback for the next page of a view', () => {
    const next = bgldNextPage(archiveHtml)
    expect(next?.action).toBe('/web/landesrecht.nsf/begutachtungen_abgeschlossen.xsp')
    expect(next?.form.get('$$xspsubmitid')).toBe('page:_id1:_id2:cb_content:pagerTop__Group__lnk__1')
    expect(next?.form.get('$$viewid')).toMatch(/^!.+!$/)
    expect(bgldNextPage(fx('burgenland-aktuell-2026-10-30.html'))).toBeNull()
  })

  it('dates a document id to its year, for the reader of one draft', () => {
    expect(bgldUnidYear('d2a48001b3dfeeb0c1258e8a0025530a')).toBe(2026)
    expect(bgldUnidYear('nothex')).toBeNull()
  })

  it('refuses a page that is not the list', () => {
    expect(() => parseBgldPage('<html><h1>Wartung</h1></html>', 'https://apps.bgld.gv.at/x')).toThrow(LandSourceError)
  })

  // An empty list is „none" only without a trace of an entry (09.12.2026).
  it('fails where the panels changed form, rather than read „no draft"', () => {
    const changed = fx('burgenland-aktuell-2026-10-30.html').replace(/<div class="panel panel-default">/g, '<div class="card">')
    expect(() => parseBgldPage(changed, BGLD_CURRENT)).toThrow(LandEntryError)
  })

  it('reads the running list with no panel under its heading as empty', () => {
    const html = fx('burgenland-aktuell-2026-10-30.html')
    const parts = html.split('<div class="panel panel-default">')
    // Each panel runs to the next; the last ends where the page's closing markup begins, after its list of documents.
    const last = parts.at(-1)!
    const tail = last.slice(last.lastIndexOf('</ul>') + '</ul>'.length)
    const empty = parts[0] + tail
    expect(empty).not.toMatch(/computedField1|Begutachtungsfrist/)
    expect(parseBgldPage(empty, BGLD_CURRENT)).toEqual([])
  })

  it('holds only the running list to the rule: an archive view in a changed form stays empty, as before', () => {
    const changed = fx('burgenland-abgeschlossen-gesetz-2026-2026-10-30.html').replace(/fldFile/g, 'datei')
    expect(parseBgldPage(changed, 'https://apps.bgld.gv.at/x', 'gesetz')).toEqual([])
  })
})

describe('Niederösterreich', () => {
  it('reads the running list, without the information page that stands in it', () => {
    const list = parseNoeList(fx('niederoesterreich-liste-2026-10-30.html'))
    expect(list.map((d) => d.id)).toEqual([
      'noe-NOe_KJHG_Aenderung1',
      'noe-VO_NatSchG_Aenderung',
      'noe-NOe_Sozialbetreuungsberufe-AusbildungsVO_2007_Aenderung',
      'noe-NOe_LBG_DPL1972_LVBG_Aenderung',
      'noe-VO_Festsetzung_Hoechsttarife_Rauchfangkehrer',
      'noe-NOe_Lebensmittelkontrollgebuehrengesetz_(NOe_LMKGG)-_Aender',
    ])
    expect(list[1]).toMatchObject({ kind: 'verordnung', deadline: '2026-11-05', title: 'Verordnung über die Naturschutzgebiete, Änderung' })
  })

  it('reads a draft page: documents named without the draft\'s title and size, and the address', () => {
    const page = parseNoeDraftPage(fx('niederoesterreich-NOe_KJHG_Aenderung1-2026-10-30.html'), noeDraftUrl('NOe_KJHG_Aenderung1'))
    expect(page?.deadline).toBe('2026-10-30')
    expect(page?.documents.map((d) => d.title)).toEqual(['Entwurf', 'Erläuterungen', 'Textgegenüberstellung'])
    expect(page?.email).toBe('post.begutachtung@noel.gv.at')
  })

  it('reads a Frist whose space the Land wrote as &nbsp; (23.11.2026)', () => {
    const html = '<h1 id="after-sidenav">NÖ SekROP PV, Änderung</h1><div class="subtitle"><p>Bürgerbegutachtung&nbsp;bis 31.12.2026</p></div>'
    expect(parseNoeDraftPage(html, noeDraftUrl('Sek_ROP_PV_Gruenland'))?.deadline).toBe('2026-12-31')
  })

  it('takes a page without a Frist for no draft', () => {
    expect(parseNoeDraftPage('<h1 id="after-sidenav">Allgemeine Informationen</h1>', noeDraftUrl('Buergerbegutachtung_Allgemeininfo1'))).toBeNull()
  })

  it('refuses a page that is not the list', () => {
    expect(() => parseNoeList('<p>Diese Seite ist aus sicherheitstechnischen Gründen nicht erreichbar.</p>')).toThrow(LandSourceError)
  })

  // An empty list is „none" only without a trace of an entry (09.12.2026).
  it('fails where every entry changed form, rather than read „no draft"', () => {
    const changed = fx('niederoesterreich-liste-2026-10-30.html').replace(/bis (\d{4})-(\d{2})-(\d{2}):/g, 'bis $3.$2.$1:')
    expect(() => parseNoeList(changed)).toThrow(LandEntryError)
  })

  it('reads a list with only the information page as empty', () => {
    const html = fx('niederoesterreich-liste-2026-10-30.html')
    const onlyInfo = html.replace(/<a href="\/noe\/Kontakt-Landesverwaltung\/(?!Buergerbegutachtung_Allgemeininfo)[^"]+" class="article-link">[\s\S]*?<\/a>/g, '')
    expect(onlyInfo).not.toBe(html)
    expect(parseNoeList(onlyInfo)).toEqual([])
    // Renamed at one end only, the information page is still told apart.
    expect(parseNoeList(onlyInfo.replace(/Buergerbegutachtung_Allgemeininfo1/g, 'Buergerbegutachtung_Information'))).toEqual([])
    expect(parseNoeList(onlyInfo.replace(/Allgemeine Informationen - Bürgerbegutachtung/g, 'Bürgerbegutachtung: So geht es'))).toEqual([])
  })
})

describe('Vorarlberg', () => {
  const list = parseVbgList(fx('vorarlberg-2026-10-30.html'))

  it('reads each block: title, Frist, the folder as number', () => {
    expect(list.map((d) => [d.id, d.deadline])).toEqual([['vbg-34682067', '2026-11-10'], ['vbg-34773103', '2026-11-20']])
    expect(list[0]!.title).toBe('Gesetz über eine Änderung des Vergabenachprüfungsgesetzes')
  })

  it('lists the Kunsttext as the Textgegenüberstellung it is, and the documents once', () => {
    expect(list[0]!.documents.map((d) => d.title)).toEqual(['Begutachtungsentwurf', 'Erläuternde Bemerkungen', 'Textgegenüberstellung (Kunsttext)'])
  })

  it('reads past an empty heading under the title, as served on 06.11.2026', () => {
    const page = '<h2>Begutachtungsverfahren zu einem Gesetzesentwurf</h2> <hr /> <h4>Gesetz über eine Änderung des Baugesetzes</h4> <h4> </h4>' +
      ' <p><a href="/documents/302033/34853902/Begutachtungsentwurf.pdf/a5640b3d">Begutachtungsentwurf</a></p>' +
      ' <p>Ende der Begutachtungsfrist: <strong>9. Dezember 2026</strong></p> <div class="contacts"></div>'
    expect(parseVbgList(page).map((d) => [d.id, d.title, d.deadline])).toEqual([['vbg-34853902', 'Gesetz über eine Änderung des Baugesetzes', '2026-12-09']])
  })

  it('refuses a page without its heading', () => {
    expect(() => parseVbgList('<h1>Seite nicht gefunden</h1>')).toThrow(LandSourceError)
  })

  // An empty list is „none" only without a trace of an entry (09.12.2026).
  it('fails where the entries lost their headings, rather than read „no draft"', () => {
    const changed = fx('vorarlberg-2026-10-30.html').replace(/<h4>([\s\S]*?)<\/h4>/g, '<h3>$1</h3>')
    expect(() => parseVbgList(changed)).toThrow(LandEntryError)
  })

  it('reads the heading with nothing under it as empty, an image under it included', () => {
    const html = fx('vorarlberg-2026-10-30.html')
    const start = html.indexOf('Begutachtungsverfahren zu einem Gesetzesentwurf')
    const end = html.indexOf('class="contacts', start)
    const empty = html.slice(0, start) + 'Begutachtungsverfahren zu einem Gesetzesentwurf im Gange:&nbsp;</h3> <p> </p> <div ' + html.slice(end)
    expect(parseVbgList(empty)).toEqual([])
    const withImage = empty.replace('<p> </p>', '<p><img src="/documents/302033/0/Begutachtung.jpg/4f2a" alt="" /></p>')
    expect(parseVbgList(withImage)).toEqual([])
  })

  // The door lands in the form, not on the page that links it (15.11.2026).
  it('reads the form behind the Land\'s form page', () => {
    expect(parseVbgFormUrl(fx('vorarlberg-formular-2026-11-15.html'))).toBe(
      'https://formulare.vorarlberg.gv.at/formularserver/user/formular.aspx?path=(vlr)&pid=10d9a64b114a42438bc9332eaf9034f4&pn=Bfbedeba3fe654ef0aa295724c213f866&data=%3cpar%3e%3coe%3e%3c/oe%3e%3c/par%3e',
    )
  })

  it('takes no other host for the form, and none where the page links none', () => {
    expect(parseVbgFormUrl('<a href="https://formulare.vorarlberg.gv.at.evil.example/formularserver/x">x</a>')).toBeNull()
    expect(parseVbgFormUrl('<a href="http://formulare.vorarlberg.gv.at/formularserver/x">x</a>')).toBeNull()
    expect(parseVbgFormUrl('<a href="https://vorarlberg.at/-/gesetzgebung-prsg">x</a>')).toBeNull()
  })
})

describe('Steiermark', () => {
  const ref = '569af1a4-93f5-4285-bef6-4ef9de12a0db'
  const json = (name: string) => JSON.parse(fx(name)) as unknown
  const parsed = parseStmkDraft(json('steiermark-api-569af1a4-2026-12-07.json'), ref)

  it('reads a draft from the interface: start and title, and no Frist, which the interface does not name', () => {
    expect(parsed?.draft).toMatchObject({
      id: `stmk-${ref}`,
      kind: 'gesetz',
      title: 'Entwurf eines Gesetzes, mit dem das Steiermärkische Seveso-Betriebe Gesetz 2017 geändert wird',
      startedAt: '2025-02-26',
      deadline: null,
      fristUnknown: 'outOfScope',
    })
  })

  it('keeps the address, the documents\' names and links the web page gave (read 30.10.2026)', () => {
    // As `parseStmkDraftPage` read them from the web page: a stored draft and every link stay as they were.
    const page = `https://pallast2.stmk.gv.at/pallast-p/pub/document?ref=${ref}`
    expect(parsed?.draft.url).toBe(page)
    expect(parsed?.draft.documents).toEqual(['Versendeschreiben', 'Stmk. Seveso-Betriebe Gesetz 2017 Entwurf', 'Vorblatt und Erläuterungen', 'Textgegenüberstellung']
      .map((title) => ({ title, url: `${page}#dok=${encodeURIComponent(title)}` })))
    expect(parsed?.draft.documents.every((d) => isStmkDocumentUrl(d.url))).toBe(true)
    expect(parsed?.statements).toEqual([{ name: 'Industriellenvereinigung Steiermark', url: `${page}#stellungnahme-1`, onPage: true }])
  })

  it('names a private person\'s Stellungnahme not at all, and links it by its place', () => {
    const other = '94033248-0d80-41f9-a9e5-708aa66e43c7'
    const draft = parseStmkDraft(json('steiermark-api-94033248-2026-12-07.json'), other)!
    expect(draft.statements).toEqual([{ name: null, url: `https://pallast2.stmk.gv.at/pallast-p/pub/document?ref=${other}#stellungnahme-1`, onPage: true }])
    expect(JSON.stringify(draft)).not.toContain('Muster')
    expect(draft.draft.documents.map((d) => d.title)).toContain('Anlage 2 zu § 34 Stmk. Tourismusgesetz 1992')
  })

  it('numbers a closed period\'s drafts with the period\'s key, reads them at its address, and takes them for closed', () => {
    const xviii = STMK_PERIODS.find((p) => p.gp === 'XVIII')!
    const old = parseStmkDraft(json('steiermark-api-569af1a4-2026-12-07.json'), ref, xviii)!
    expect(old.draft.id).toBe(`stmk-18-${ref}`)
    // A closed period's draft without a Frist is closed, and the gap is ours (07.12.2026).
    expect(old.draft).toMatchObject({ deadline: null, fristGap: 'outOfScope' })
    expect(old.draft).not.toHaveProperty('fristUnknown')
    expect(old.draft.url).toBe(`https://pallast2.stmk.gv.at/pallast-18-p/pub/document?ref=${ref}`)
    expect(old.draft.fristUnknown).toBeUndefined()
    expect(old.draft.documents.every((d) => isStmkDocumentUrl(d.url))).toBe(true)
    expect(stmkPartsOf(`18-${ref}`)).toEqual({ period: xviii, ref })
    expect(stmkPartsOf(ref)?.period.gp).toBe('XIX')
    expect(stmkPartsOf(`16-${ref}`)).toBeNull()
  })

  it('takes another kind of Landtag document for no draft, and refuses an answer about another draft', () => {
    expect(parseStmkDraft({ uuid: ref, type: { value: 'DRINGLICHE_ANFRAGE' }, subject: 'x' }, ref)).toBeNull()
    const doc = json('steiermark-api-569af1a4-2026-12-07.json') as Record<string, unknown>
    expect(() => parseStmkDraft({ ...doc, uuid: '94033248-0d80-41f9-a9e5-708aa66e43c7' }, ref)).toThrow(LandSourceError)
    expect(() => parseStmkDraft({ ...doc, subject: ' ' }, ref)).toThrow(LandSourceError)
    expect(() => parseStmkDraft('<html>Wartung</html>', ref)).toThrow(LandSourceError)
  })

  it('reads the search\'s rows, and holds them to the gate: Begutachtungen only, each with a UUID, none twice, at least one', () => {
    const rows = stmkRowsOf(json('steiermark-api-suche-2026-12-07.json'))
    expect(rows).toHaveLength(13)
    expect(rows[0]).toEqual({ ref: '94033248-0d80-41f9-a9e5-708aa66e43c7', title: 'Entwurf eines Gesetzes, mit dem das Zweite Steiermärkische Deregulierungsgesetz erlassen wird' })
    expect(rows.at(-1)?.ref).toBe(ref)
    const list = json('steiermark-api-suche-2026-12-07.json') as Record<string, unknown>[]
    expect(() => parseStmkRows({ items: list })).toThrow(LandSourceError)
    expect(() => parseStmkRows([{ ...list[0], type: { value: 'MISSTRAUENSANTRAG' } }])).toThrow(LandSourceError)
    expect(() => parseStmkRows([{ ...list[0], uuid: 'x' }])).toThrow(LandSourceError)
    expect(() => stmkRowsOf([list[0], list[0]])).toThrow(LandSourceError)
    expect(() => stmkRowsOf([])).toThrow(LandSourceError)
  })

  it('retries a connection the network dropped, and nothing else: not a timeout, not an HTTP answer', () => {
    const url = 'https://pallast2.stmk.gv.at/pallast-p/api/pub/materials/documents/search'
    const reset = Object.assign(new TypeError('fetch failed'), { cause: Object.assign(new Error('socket hang up'), { code: 'ECONNRESET' }) })
    const timeout = Object.assign(new Error('timed out'), { name: 'TimeoutError' })
    expect(droppedConnection(new UpstreamUnreachableError(url, reset))).toBe(true)
    expect(droppedConnection(new UpstreamUnreachableError(url, timeout))).toBe(false)
    expect(droppedConnection(new UpstreamUnreachableError(url, new UpstreamHttpError(503, url)))).toBe(false)
    expect(droppedConnection(new UpstreamHttpError(403, url))).toBe(false)
  })

  it('asks the search for a period whole: no page, no offset (the operator\'s advice, 07.12.2026)', () => {
    expect(stmkSearchBody('BEGUTACHTUNGSVERFAHREN')).toEqual({ type: 'BEGUTACHTUNGSVERFAHREN', sortField: 'TS_SUBMIT', sortReverse: true })
  })

  it('takes the Frist from `datEvaluation` once the interface delivers it, and the gap goes', () => {
    const doc = json('steiermark-api-569af1a4-2026-12-07.json') as Record<string, unknown>
    // The Frist the web page named for this draft (read 30.10.2026).
    const withFrist = parseStmkDraft({ ...doc, datEvaluation: '14.03.2025 00:00:00' }, ref)!
    expect(withFrist.draft.deadline).toBe('2025-03-14')
    expect(withFrist.draft).not.toHaveProperty('fristUnknown')
  })

  it('reads the Frist the interface delivers, in an answer as recorded on 14.12.2026', () => {
    const other = '94033248-0d80-41f9-a9e5-708aa66e43c7'
    const draft = parseStmkDraft(json('steiermark-api-94033248-2026-12-14.json'), other)!
    // Read off the answer: `tsSubmit` „30.10.2026 11:17:48", `datEvaluation` „11.12.2026 23:59:59".
    expect(draft.draft).toMatchObject({ startedAt: '2026-10-30', deadline: '2026-12-11' })
    expect(draft.draft).not.toHaveProperty('fristUnknown')
    expect(JSON.stringify(draft)).not.toContain('Muster')
  })

  it('sets files that bundle Stellungnahmen apart: one private person, not nine (14.12.2026)', () => {
    const other = '94033248-0d80-41f9-a9e5-708aa66e43c7'
    const draft = parseStmkDraft(json('steiermark-api-94033248-2026-12-14.json'), other)!
    // Read off the answer: one „Stellungnahme DI …" and „Stellungnahmen Teil 1" to „Teil 8", zip files.
    expect(draft.statements).toEqual([{ name: null, url: `https://pallast2.stmk.gv.at/pallast-p/pub/document?ref=${other}#stellungnahme-1`, onPage: true }])
    expect(draft.bundles).toBe(8)
    // A bundle is no document of the draft either: never fetched through the document route.
    expect(draft.draft.documents.map((d) => d.title)).not.toContain('Stellungnahmen Teil 1')
  })

  it('takes only a bare label for a bundle: anything after the part goes to the classifier, a name never to the page', () => {
    const doc = json('steiermark-api-94033248-2026-12-14.json') as { attachments: { label: string }[] }
    const relabel = (label: string) => ({ ...doc, attachments: [{ ...doc.attachments[0]!, label }] })
    const other = '94033248-0d80-41f9-a9e5-708aa66e43c7'
    for (const label of ['Stellungnahmen Teil 3', 'Stellungnahme Teil 2', 'Stellungnahmen 1-20', 'Stellungnahmen']) {
      expect(parseStmkDraft(relabel(label), other)!.bundles, label).toBe(1)
    }
    const named = parseStmkDraft(relabel('Stellungnahmen Teil 2 Maria Muster'), other)!
    expect(named.bundles).toBe(0)
    expect(named.statements).toEqual([{ name: null, url: expect.any(String), onPage: true }])
    expect(JSON.stringify(named)).not.toContain('Muster')
  })

  it('lists as a document only what its label names as an official paper, and lets no submitter\'s name out (26.12.2026)', () => {
    const doc = json('steiermark-api-94033248-2026-12-14.json') as { attachments: { label: string }[] }
    const other = '94033248-0d80-41f9-a9e5-708aa66e43c7'
    const read = (label: string) => parseStmkDraft({ ...doc, attachments: [{ ...doc.attachments[0]!, label }] }, other)!
    // The ways the Land has typed the word, each with a made-up name.
    for (const label of ['Stellungahme von Maria Muster', 'Stellungnahmne von Maria Muster', 'Stelllungnahme Maria Muster', 'Stellnungnahme Maria Muster', 'Stellungname Maria Muster', 'Stellungnahme_Maria_Muster', 'Stellungnahme_Ergänzung Maria Muster', 'Ergänzende Stellungnahme Maria Muster']) {
      const { statements, draft } = read(label)
      expect(statements, label).toEqual([{ name: null, url: expect.stringMatching(/#stellungnahme-1$/), onPage: true }])
      expect(draft.documents, label).toEqual([])
    }
    // No Stellungnahme of its own, or in doubt: listed, its title left to the Land's page, and never opened.
    for (const label of ['Maria Muster - Unterschriftenliste', 'Beilage zur Stellungnahme Maria Muster', 'Maria Muster', 'Einwendungen Maria Muster zum Gesetzesentwurf', 'Äußerung Maria Muster zum Gesetzesentwurf', 'Äußerung Maria Muster zum Gesetzesentwurf'.normalize('NFD')]) {
      const { statements, draft } = read(label)
      expect(statements, label).toEqual([])
      expect(draft.documents, label).toEqual([{ title: 'Weitere Beilage (Titel auf der Seite des Landes)', url: expect.stringMatching(/#beilage-1$/) }])
      expect(draftCandidates(draft.documents), label).toEqual([])
    }
    expect(read('Stellungnahme_Gemeinde_Leoben').statements[0]!.name).toBe('Gemeinde Leoben')
    expect(read('Stellungahme der Arbeiterkammer').statements[0]!.name).toBe('Arbeiterkammer')
    for (const label of ['Stmk. Seveso-Betriebe Gesetz 2017 Entwurf', 'Rettungsdienstgestz 2015, Entwurf', 'Gesetzestext', 'Textgegenüberstellung StKJHG', 'Vorblatt_Erläuterungen', 'Anlagen 1-3', 'Anlage 2 zu § 34 Stmk. Tourismusgesetz 1992', 'Versendschreiben', 'Begleitschreiben Abteilung 3', 'Selbst. Ausschussantrag', 'Abänderungsantrag', 'Gesetzesentwurf Grundstücksveräußerung', 'Erläuterungen Veräusserungsgesetz']) {
      expect(read(label).draft.documents.map((d) => d.title), label).toEqual([label])
    }
  })

  it('reads a Beilage\'s bytes from the list of signed numbers PALLAST sends, and never fetches a Stellungnahme', async () => {
    // The Seveso draft's Versendeschreiben as the interface answered it (07.12.2026), cut to its first bytes.
    const answer = json('steiermark-api-beilage-569af1a4-2026-12-07.json') as { data: number[] }
    const { bytes, mimeType } = stmkAttachmentBytes(answer)
    expect(mimeType).toBe('application/pdf')
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-')
    // A byte above 127 comes as a negative number (Java's signed byte): -1 is 255.
    expect(answer.data.some((b) => b < 0)).toBe(true)
    expect(stmkAttachmentBytes({ data: [-1, -128, 127] }).bytes).toEqual(new Uint8Array([255, 128, 127]))
    expect(() => stmkAttachmentBytes({ data: Buffer.from('%PDF').toString('base64') })).toThrow()
    expect(() => stmkAttachmentBytes({ data: [] })).toThrow()
    await expect(stmkDocumentBytes(`https://pallast2.stmk.gv.at/pallast-p/pub/document?ref=${ref}#dok=${encodeURIComponent('Stellungnahme Industriellenvereinigung Steiermark')}`)).rejects.toThrow(/Stellungnahme/)
    expect(isStmkDocumentUrl(`https://pallast2.stmk.gv.at/pallast-p/pub/document?ref=x#dok=a`)).toBe(false)
  })
})

describe('documentLink', () => {
  it('round-trips a page and a document name', () => {
    const url = documentLink('https://pallast2.stmk.gv.at/pallast-p/pub/document?ref=x', 'Vorblatt und Erläuterungen')
    expect(documentLinkParts(url)).toEqual({ page: 'https://pallast2.stmk.gv.at/pallast-p/pub/document?ref=x', label: 'Vorblatt und Erläuterungen' })
    expect(documentLinkParts('https://pallast2.stmk.gv.at/pallast-p/pub/document?ref=x#stellungnahme-1')).toBeNull()
  })
})

describe('SitePacer', () => {
  it('spaces the requests of every session, and goes silent after a block', async () => {
    const pacer = new SitePacer(50, 60_000)
    const started = Date.now()
    await Promise.all([pacer.turn(), pacer.turn(), pacer.turn()])
    // Three turns: the first at once, the others 50 and 100 ms later.
    expect(Date.now() - started).toBeGreaterThanOrEqual(95)
    pacer.block()
    await expect(pacer.turn()).rejects.toBeInstanceOf(LandSiteBlockedError)
  })

  it('keeps its pause across a restart, and forgets it once it is over', async () => {
    let stored = 0
    const pauses = { load: () => stored, save: (until: number) => { stored = until } }
    const before = new SitePacer(1, 60_000, 60_000, pauses)
    await before.turn()
    before.block()
    expect(stored).toBeGreaterThan(Date.now() + 50_000)
    // A new process over the same store.
    await expect(new SitePacer(1, 60_000, 60_000, pauses).turn()).rejects.toBeInstanceOf(LandSiteBlockedError)
    stored = Date.now() - 1
    await expect(new SitePacer(1, 60_000, 60_000, pauses).turn()).resolves.toBeUndefined()
  })

  it('never trusts a stored pause for longer than its own', async () => {
    const pauses = { load: () => Date.now() + 1e9, save: () => {} }
    const err = await new SitePacer(1, 60_000, 60_000, pauses).turn().catch((e: unknown) => e)
    expect((err as LandSiteBlockedError).until).toBeLessThanOrEqual(Date.now() + 60_000)
  })

  it('stops a turn that was waiting when the block came', async () => {
    const pacer = new SitePacer(50, 60_000)
    await pacer.turn()
    const waiting = pacer.turn()
    pacer.block()
    await expect(waiting).rejects.toBeInstanceOf(LandSiteBlockedError)
  })

  it('refuses a turn at once when the queue is longer than it may wait', async () => {
    const pacer = new SitePacer(1_000, 60_000, 2_500)
    // Turns at 0, 1 and 2 s are booked; a fourth would wait 3 s.
    const booked = [pacer.turn(), pacer.turn(), pacer.turn()]
    await expect(pacer.turn()).rejects.toBeInstanceOf(LandSiteBusyError)
    await booked[0]
  })
})

// „Nicht lesbar" where the Land answered with its list and an entry failed;
// „Gerade nicht abrufbar" where the page may not be the list at all (09.12.2026).
describe('a Land that could not be read, by whose failure', () => {
  const thrown = (read: () => unknown) => {
    try {
      read()
    } catch (e) {
      return e
    }
    throw new Error('did not throw')
  }

  it('tells an unreadable entry from a page that is not the list', () => {
    const notTheList = thrown(() => parseNoeList('<p>Wartungsarbeiten</p>'))
    expect(notTheList).toBeInstanceOf(LandSourceError)
    expect(notTheList).not.toBeInstanceOf(LandEntryError)
    const vbgEntry = fx('vorarlberg-2026-10-30.html').replace('Ende der Begutachtungsfrist: <strong>10. November 2026</strong>', 'Ende der Begutachtungsfrist: <strong>bald</strong>')
    expect(thrown(() => parseVbgList(vbgEntry))).toBeInstanceOf(LandEntryError)
  })

  it('turns the failure into the source state the page reads its lead word from', () => {
    expect(landSourceStateOf({ status: 'fulfilled', value: [] })).toBe('ok')
    expect(landSourceStateOf({ status: 'rejected', reason: new LandEntryError('vbg', 'Eintrag nicht lesbar') })).toBe('unreadable')
    expect(landSourceStateOf({ status: 'rejected', reason: new LandSourceError('vbg', 'Überschrift fehlt') })).toBe('unavailable')
    expect(landSourceStateOf({ status: 'rejected', reason: new Error('HTTP 503') })).toBe('unavailable')
  })
})
