import { describe, expect, it } from 'vitest'
import type { BgblRecord } from '../server/utils/ris/bgblJoin'
import { readFileSync } from 'node:fs'
import { candidatesFor, joinByLaw, normalizeTitle, pickByDescription, placeVorlagen, regvRecordOf, type RegvRecord } from '../server/utils/search/regvJoin'

/**
 * The join of RIS's Regierungsvorlagen onto Parliament's items
 * (`server/utils/search/regvJoin.ts`, 10.12.2026): exact long titles only,
 * never a guess between two.
 */

const TITLE_405 = 'Bundesgesetz, mit dem das Beamten-Dienstrechtsgesetz 1979, das Gehaltsgesetz 1956, das Vertragsbedienstetengesetz 1948, das Landeslehrer-Dienstrechtsgesetz, das Landesvertragslehrpersonengesetz 1966 und das Bundeslehrer-Lehrverpflichtungsgesetz geändert werden'

const regv = (over: Partial<RegvRecord> = {}): RegvRecord => ({ id: 'REGV_405', title: TITLE_405, decidedOn: '2026-02-24', documents: [], ...over })
const law = (over: Partial<BgblRecord> = {}): BgblRecord => ({
  id: 'BGBLA_2026_I_22', teil: 'Teil1', nummer: 'BGBl. I Nr. 22/2026', datum: '2026-04-15', kurztitel: 'Dienstrechts-Novelle',
  titel: `${TITLE_405} `, stelle: null, gp: 'XXVIII', regierungsvorlagen: [405], initiativantraege: [], ausschussberichte: [],
  typ: 'Bundesgesetz', datumNationalrat: '2026-03-25', ...over,
} as BgblRecord)

describe('regvJoin', () => {
  it('normalises spacing, quotation marks, markup and case, and nothing else', () => {
    expect(normalizeTitle(' Bundesgesetz,  mit dem „das“ <i>ASVG</i> geändert wird ')).toBe('bundesgesetz, mit dem das asvg geändert wird')
    expect(normalizeTitle('Bundesgesetz 2026')).not.toBe(normalizeTitle('Bundesgesetz 2027'))
  })

  it('joins by the law it became, where that law names exactly one Vorlage (405 d.B., BGBl. I Nr. 22/2026)', () => {
    expect(joinByLaw([regv()], [law()]).get('REGV_405')).toBe(405)
    expect(joinByLaw([regv()], [law({ regierungsvorlagen: [405, 406] })]).has('REGV_405')).toBe(false)
    expect(joinByLaw([regv()], [law({ regierungsvorlagen: [] })]).has('REGV_405')).toBe(false)
    expect(joinByLaw([regv({ title: `${TITLE_405} (Dienstrechts-Novelle 2026)` })], [law()]).has('REGV_405')).toBe(false)
  })

  it('looks for the rest among the Vorlagen that arrived after the Ministerrat and within the window', () => {
    const rows = [
      { inr: 404, doktyp: 'RV', date: '2026-02-23' },
      { inr: 405, doktyp: 'RV', date: '2026-02-24T00:00:00' },
      { inr: 406, doktyp: 'BUA', date: '2026-02-25' },
      { inr: 407, doktyp: 'RVS', date: '2026-06-01' },
      { inr: 408, doktyp: 'RV', date: '2026-12-01' },
    ]
    expect(candidatesFor(regv(), rows, new Set()).map((c) => c.inr)).toEqual([405, 407])
    expect(candidatesFor(regv(), rows, new Set([405])).map((c) => c.inr)).toEqual([407])
    expect(candidatesFor(regv({ decidedOn: null }), rows, new Set())).toEqual([])
  })

  it('picks the one candidate whose record carries the title, and none of two', () => {
    expect(pickByDescription(regv(), [{ inr: 405, description: `<p>${TITLE_405}</p>` }, { inr: 407, description: 'Abkommen' }])).toBe(405)
    expect(pickByDescription(regv(), [{ inr: 405, description: TITLE_405 }, { inr: 409, description: TITLE_405 }])).toBeNull()
    expect(pickByDescription(regv(), [{ inr: 407, description: null }])).toBeNull()
  })

  it('reads a record from RIS\'s JSON: id, long title, the Ministerrat\'s day, the Gesetzestext and the material', () => {
    const record = regvRecordOf({ Data: {
      Metadaten: { Technisch: { ID: 'REGV_X' }, Bundesrecht: { Kurztitel: 'Dienstrechts-Novelle', Titel: ` ${TITLE_405} `, RegV: { Beschlussdatum: '2026-02-24' } } },
      Dokumentliste: { ContentReference: [
        { ContentType: 'MainDocument', Name: 'Hauptdokument', Urls: { ContentUrl: [{ DataType: 'Xml', Url: 'x.xml' }, { DataType: 'Pdf', Url: 'x.pdf' }] } },
        { ContentType: 'EmbeddedAttachment', Name: 'a.gif', Urls: { ContentUrl: { DataType: 'Gif', Url: 'a.gif' } } },
        { ContentType: 'Material', Name: 'Erläuterungen', Urls: { ContentUrl: [{ DataType: 'Xml', Url: 'e.xml' }] } },
      ] },
    } })
    expect(record).toEqual({
      id: 'REGV_X', title: TITLE_405, decidedOn: '2026-02-24',
      documents: [
        { label: 'Gesetzestext', formats: { xml: 'x.xml', html: null, pdf: 'x.pdf' } },
        { label: 'Erläuterungen', formats: { xml: 'e.xml', html: null, pdf: null } },
      ],
    })
    expect(regvRecordOf({ Data: { Metadaten: { Technisch: {} } } })).toBeNull()
  })

  it('reads RIS\'s recorded answer: the long title, the day, a law\'s Gesetzestext and a treaty\'s Hauptdokument', () => {
    // RIS's search for „mittleres Management", 10.12.2026, two of its seven
    // records, the embedded images and all but one attachment cut.
    const page = JSON.parse(readFileSync('tests/fixtures/ris-regv-mittleres-management.json', 'utf8'))
    const records = [].concat(page.OgdSearchResult.OgdDocumentResults.OgdDocumentReference).map(regvRecordOf)
    const dienstrecht = records.find((r) => r?.id === 'REGV_D9F80695_F82D_4B95_870D_2258EB7E9901')!
    expect(normalizeTitle(dienstrecht.title)).toBe(normalizeTitle(TITLE_405))
    expect(dienstrecht.decidedOn).toBe('2026-02-24')
    expect(dienstrecht.documents.map((d) => d.label)).toEqual(['Gesetzestext', 'Vorblatt und WFA', 'Erläuterungen', 'Textgegenüberstellung'])
    expect(dienstrecht.documents[0]!.formats.xml).toMatch(/\.xml$/)
    const treaty = records.find((r) => r?.id === 'REGV_84CEDAB2_2D03_443D_A325_D9D309E34F5C')!
    // A treaty's main document is no Gesetzestext, and its texts in each language are not read.
    expect(treaty.documents.map((d) => d.label)).toEqual(['Hauptdokument', 'Erläuterungen', 'Vorblatt und WFA'])
  })
})

describe('placeVorlagen — where a found Vorlage leads', () => {
  const records = [{ id: 'A' }, { id: 'B' }, { id: 'C' }]
  const index = { inrOf: { A: 1, B: 2 }, unsettled: [] as string[] }

  it('a row for a joined one, „no page" only where the complete join left it without one', () => {
    const out = placeVorlagen(records, index, (inr) => (inr === 1 ? 'row-1' : null))
    expect(out).toEqual({ placed: [{ record: { id: 'A' }, entry: 'row-1' }], unjoined: 2, unplaced: 0 })
  })

  it('an index that did not answer leaves every one unknown just now, never „no page"', () => {
    expect(placeVorlagen(records, null, () => 'row')).toEqual({ placed: [], unjoined: 0, unplaced: 3 })
  })

  it('one the index could not decide, or whose row could not be read, is unknown just now', () => {
    const out = placeVorlagen(records, { ...index, unsettled: ['C'] }, (inr) => (inr === 2 ? 'unplaced' : 'row'))
    expect(out).toEqual({ placed: [{ record: { id: 'A' }, entry: 'row' }], unjoined: 0, unplaced: 2 })
  })
})
