import { describe, expect, it } from 'vitest'
import type { BgblRecord } from '../server/utils/ris/bgblJoin'
import { candidatesFor, joinByLaw, normalizeTitle, pickByDescription, regvRecordOf, type RegvRecord } from '../server/utils/search/regvJoin'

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
})
