/**
 * The archive's title rules held in step with the server's (05.12.2026).
 * `deploy/bin/laender-archive.mjs` is plain JavaScript and cannot import
 * TypeScript, so it carries copies: the mail marks (`MAIL_MARK_RE`, the
 * server's `isMailTitle` in server/utils/laender/texts/read.ts), the word
 * Stellungnahme (`STATEMENT_WORD_RE`, the server's in statements.ts) and the
 * letter words (`LETTER_WORD_RE`, the server's in read.ts's `COMPANION_RE`).
 * Both say „keep the two in step"; this holds them so, over one table of
 * titles — the hand cases of both sides, near-misses included — and over
 * every document title the recorded pages yield.
 *
 * What a title says decides before any file is opened
 * (`docs/decisions/legal.md`): a file the archive withholds as a letter or a
 * Stellungnahme is one the server never opens to find the draft.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { LandDocument } from '#shared/types'
import { withheldReason } from '../deploy/bin/laender-archive.mjs'
import { parseBgldPage } from '../server/utils/laender/burgenland'
import { parseKtnList, parseKtnVoDetail, parseKtnVorlagen } from '../server/utils/laender/kaernten'
import { noeDraftUrl, parseNoeDraftPage } from '../server/utils/laender/niederoesterreich'
import { parseOoeDetail } from '../server/utils/laender/oberoesterreich'
import { ooeVerordnungDrafts, parseOoeVerordnungen } from '../server/utils/laender/ooeVerordnungen'
import { parseSalzburgList, parseSalzburgRegister, salzburgDrafts } from '../server/utils/laender/salzburg'
import { parseStmkDraft } from '../server/utils/laender/steiermark'
import { draftCandidates, isMailTitle } from '../server/utils/laender/texts/read'
import { parseTirolRecord, tirolVoOf } from '../server/utils/laender/tirol'
import { parseVbgList } from '../server/utils/laender/vorarlberg'
import { parseWienList } from '../server/utils/laender/wien'

const OOE_PAGE = 'https://www2.land-oberoesterreich.gv.at/internetltgbeilagen/Beilage.jsp'

const fixture = (name: string) => readFileSync(new URL(`./fixtures/laender/${name}`, import.meta.url), 'utf8')

/** Every document title the recorded pages of the nine Länder yield. */
function fixtureTitles(): string[] {
  const sbgList = 'https://service.salzburg.gv.at/pub/list/gesetz_entw/landesrecht-list'
  const sbgRegister = 'https://service.salzburg.gv.at/pub/list/gesetz_entw/landesrecht-archiv'
  const ktnVo = readdirSync(new URL('./fixtures/laender/', import.meta.url))
    .filter((f) => /^kaernten-verordnung-\d+-/.test(f))
    .flatMap((f) => parseKtnVoDetail(fixture(f))?.documents ?? [])
  const documents: LandDocument[] = [
    ...parseBgldPage(fixture('burgenland-aktuell-2026-10-30.html'), 'https://www.burgenland.at/').flatMap((e) => e.draft.documents),
    ...parseBgldPage(fixture('burgenland-abgeschlossen-gesetz-2026-2026-10-30.html'), 'https://www.burgenland.at/', 'gesetz').flatMap((e) => e.draft.documents),
    ...parseKtnList(fixture('kaernten-aktuell-2026-10-23.html'), { requireFrist: true }).flatMap((e) => e.draft.documents),
    ...['2021-2026-10-23', '2023-2026-10-30', '2025-2026-10-30', '2026-2026-10-23']
      .flatMap((y) => parseKtnList(fixture(`kaernten-abgeschlossen-${y}.html`), { requireFrist: false }).flatMap((e) => e.draft.documents)),
    ...parseKtnVorlagen(fixture('kaernten-vorlagen-2026-2026-10-23.html')).flatMap((s) => s.documents),
    ...ktnVo,
    ...parseNoeDraftPage(fixture('niederoesterreich-NOe_KJHG_Aenderung1-2026-10-30.html'), noeDraftUrl('NOe_KJHG_Aenderung1'))!.documents,
    ...ooeVerordnungDrafts(parseOoeVerordnungen(fixture('ooe-verordnungen-2026-10-22.html'))).flatMap((v) => v.draft.documents),
    ...['16121', '16124'].flatMap((n) => parseOoeDetail(fixture(`ooe-detail-${n}-2026-10-22.html`), OOE_PAGE)!.documents),
    ...salzburgDrafts(parseSalzburgList(fixture('salzburg-gesetze-2026-10-22.html'), sbgList), 'gesetz').flatMap((d) => d.documents),
    ...salzburgDrafts(parseSalzburgList(fixture('salzburg-verordnungen-2026-10-22.html'), sbgList), 'verordnung').flatMap((d) => d.documents),
    ...salzburgDrafts(parseSalzburgRegister(fixture('salzburg-register-gesetze-2026-10-22.html'), sbgRegister), 'gesetz').flatMap((d) => d.documents),
    ...parseStmkDraft(JSON.parse(fixture('steiermark-api-569af1a4-2026-12-07.json')), '569af1a4-93f5-4285-bef6-4ef9de12a0db')!.draft.documents,
    ...['135', '573', '722'].flatMap((n) => parseTirolRecord(fixture(`tirol-landtag-2026-${n}-2026-10-23.html`), 'https://portal.tirol.gv.at/').documents),
    ...parseVbgList(fixture('vorarlberg-2026-10-30.html')).flatMap((d) => d.documents),
    ...parseWienList(fixture('wien-2026-10-30.html')).flatMap((e) => e.draft.documents),
  ]
  return [...new Set(documents.map((d) => d.title))]
}

/* The hand cases of tests/laenderDraftPdf.test.ts and tests/laenderArchive.test.ts, near-misses included. */
const HAND_TITLES = [
  // Letters, by the words the Länder title them with.
  'Anschreiben', 'Anschreiben Begutachtung', 'Begleitschreiben', 'Begleitschreiben zur Verordnung', 'Versendeschreiben', 'Begutachtungsschreiben extern',
  // Mails, by the mark their title opens with.
  'AW: LW-LR-13/6/12-2026 - Verordnung der Landesregierung mit der die Verordnung über den Inhalt und die Form der nach dem Tiroler Grundverkehrsgesetz 1996 auszustellenden Bestätigungen und zu erbringenden Nachweisen geändert wird; Begutachtungsverfahren',
  'WG: Begutachtung', 'RE: Entwurf', 'FW: Verordnung', 'Fwd: Entwurf einer Verordnung', 'Antwort: Begutachtung', 'aw : Entwurf', ' Wg:Entwurf',
  'AW: Erläuterungen zur Verordnung', 'AW: Textgegenüberstellung', 'AW: Stellungnahme AK Tirol', 'WG: Begleitschreiben',
  // Stellungnahmen, by the word anywhere.
  'Stellungnahme AK Tirol', 'Stellungnahme Bundeskanzleramt zur Änderung der Verordnung', 'AK Tirol – Stellungnahme', 'AK Tirol Stellungnahme',
  'Gemeindeverband Tirol; Stellungnahme', 'Stellungnahmen', 'Stellungnahmen gesammelt', 'Stellungnahmen der Gemeinden', 'Verordnungsentwurf zur Stellungnahme',
  'Stellungahme AK Tirol', 'Stellungname der Gemeinden', 'Stellungnahme_AK Tirol', 'AK Tirol Stellnungnahme',
  // Near-misses: laws and drafts whose title merely holds such letters or words.
  'AWG-Novelle', 'AWG-Novelle 2026', 'WG-Sanierungsverordnung', 'Fwd-Test', 'Antwortschreiben-Verordnung', 'Reform der Tiroler Bauordnung',
  'Stellungnahmefrist', 'Verordnung über die Stellungnahmefrist', 'Ausschreibung', 'Rundschreiben', 'Rundschreiben-Verordnung, Textgegenüberstellung',
  'Durchführungsrundschreiben', 'Gesetz, mit dem das Kärntner Ausschreibungsgesetz geändert wird', 'Vorschreibung von Abgaben – Erläuterungen',
  'Begutachtung VOText', 'Begutachtungsentwurf', 'Entwurf', 'Entwurf und Erläuterungen', 'Verordnungsentwurf', 'Dokument', 'Dokument 3',
]

const TITLES = [...new Set([...HAND_TITLES, ...fixtureTitles()])]
/** A draft no Land's own rule applies to, and an address no rule knows. */
const NEUTRAL = { land: 'w', id: 'w-1' }
const reasonOf = (title: string) => withheldReason({ title, url: 'https://example.org/a' }, NEUTRAL)
/*
 * Whether a title carries one of the archive's letter words, by the archive's
 * own rule: in front of anything, a mail mark no longer opens the title, so
 * only a letter word makes it a letter for a neutral draft.
 */
const carriesLetterWord = (title: string) => reasonOf(`x ${title}`) === 'letter'

describe('the archive\'s title rules and the server\'s say the same', () => {
  it('reads enough titles to mean something', () => {
    // Distinct titles: Salzburg's hundreds of drafts repeat a few dozen.
    expect(TITLES.length).toBeGreaterThan(80)
    expect(TITLES.filter((t) => reasonOf(t) === 'letter').length).toBeGreaterThan(10)
    expect(TITLES.filter((t) => reasonOf(t) === 'stellungnahme').length).toBeGreaterThan(5)
  })

  it('never opens to find the draft a file the archive withholds as a letter or a Stellungnahme', () => {
    const opened = TITLES.filter((title) => {
      const reason = reasonOf(title)
      return (reason === 'letter' || reason === 'stellungnahme') && draftCandidates([{ title, url: 'https://example.org/a' }]).length > 0
    })
    expect(opened).toEqual([])
  })

  /* Among the titles without a letter word: a mail with one („WG:
   * Begleitschreiben") is a letter by both of the archive's rules, and which
   * one decides cannot be told from outside; the first test holds it out of
   * the candidates all the same. */
  it('calls a title a mail exactly where the archive withholds it as a letter without a letter word', () => {
    const disagree = TITLES.filter((title) => !carriesLetterWord(title) && isMailTitle(title) !== (reasonOf(title) === 'letter'))
    expect(disagree).toEqual([])
    expect(TITLES.filter((title) => !carriesLetterWord(title) && isMailTitle(title)).length).toBeGreaterThan(5)
  })
})

/** The word in the singular at the start, in any of its spellings: one submitter's Stellungnahme. */
const OPENS_WITH_IT_RE = /^Stel+\p{L}*(?:nahm|ahm|nam)e(?!\p{L})/iu

describe('Tirol\'s Verordnungsentwürfe: what the reader files as a Stellungnahme, the archive withholds', () => {
  const datasetOf = (titles: readonly string[], draft: readonly string[] = ['Verordnungsentwurf']) => ({
    id: 'cecc1dab0a0a805aec901b31be976527',
    title: { de: 'GSDG-Durchführungsverordnung, Begutachtungsverfahren' },
    keywords: [{ id: 'ifg' }, { id: 'verordnungsbegutachtungen-tirol' }],
    contact_point: [{ name: 'Amt der Tiroler Landesregierung - Abteilung Gesundheitsrecht und Krankenanstalten' }],
    catalog_record: { issued: '2026-10-21T08:57:06Z' },
    // The draft's own text first, so the word rule reads the dataset whatever the other titles say.
    distributions: [...draft, ...titles].map((title, i) => ({ title: { de: title }, access_url: [`https://dokumente.tirol.gv.at/get/${i}`] })),
  })

  it('withholds every Stellungnahme of the reader, and finds none among its documents', () => {
    const vo = tirolVoOf(datasetOf(TITLES))!
    const titleAt = new Map(datasetOf(TITLES).distributions.map((d) => [d.access_url[0]!, d.title.de]))
    const statementReasons = vo.statements.map((s) => [titleAt.get(s.url)!, withheldReason({ title: titleAt.get(s.url)!, url: s.url }, vo.draft)])
    expect(statementReasons.filter(([, reason]) => reason !== 'stellungnahme' && reason !== 'letter')).toEqual([])
    expect(vo.draft.documents.filter((d) => withheldReason(d, vo.draft) === 'stellungnahme').map((d) => d.title)).toEqual([])
    // Not empty by accident: the table holds Stellungnahmen and documents both.
    expect(vo.statements.length).toBeGreaterThan(5)
    expect(vo.draft.documents.length).toBeGreaterThan(50)
  })

  /* The one exception (05.12.2026): where every file carries the word, the
   * word rule would empty the dataset and take the draft off the list, so the
   * rule before it reads the dataset — a Stellungnahme is a file whose title
   * opens with the word. The files that merely carry it stay documents: the
   * archive withholds them as Stellungnahmen all the same, and the server
   * never opens them to find the draft. */
  it('keeps as documents, never opened, the files that merely carry the word where every file carries it', () => {
    const wordy = TITLES.filter((title) => reasonOf(title) === 'stellungnahme')
    const vo = tirolVoOf(datasetOf(wordy, []))!
    expect(vo.draft.documents.length).toBeGreaterThan(0)
    expect(vo.draft.documents.every((d) => withheldReason(d, vo.draft) === 'stellungnahme')).toBe(true)
    expect(vo.draft.documents.some((d) => OPENS_WITH_IT_RE.test(d.title))).toBe(false)
    expect(draftCandidates(vo.draft.documents)).toEqual([])
    // Each such title alone: none where it opens with the word, else its one document and no candidate.
    for (const title of wordy) {
      const alone = tirolVoOf(datasetOf([title], []))
      if (OPENS_WITH_IT_RE.test(title)) expect(alone, title).toBeNull()
      else expect([alone?.draft.documents.map((d) => d.title), draftCandidates(alone?.draft.documents ?? [])], title).toEqual([[title], []])
    }
  })
})
