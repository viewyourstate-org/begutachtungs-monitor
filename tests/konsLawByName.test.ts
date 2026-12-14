import { afterEach, describe, expect, it, vi } from 'vitest'
import { konsRecordsOfNummer, konsRefOf, resolveLawByBgbl, resolveLawByName } from '../server/utils/ris/konsLaw'

/**
 * The law a Promulgationsklausel names without a Stammnorm we can read
 * (20.11.2026): 146/ME XXVIII cites the Mediengesetz only by its last
 * amendment, 145/ME the Biozidproduktegesetz as „BGBl I 2013/105", 61/ME
 * the Werbeabgabegesetz 2000 as „29/200". RIS answers are fakes; the
 * decision is the shipped one.
 */

const record = (gesetzesnummer: string, label: string, kurztitel: string, abkuerzung: string | null) => ({
  Data: {
    Metadaten: {
      Technisch: { ID: `NOR-${gesetzesnummer}-${label}` },
      Bundesrecht: {
        Kurztitel: kurztitel,
        BrKons: { ArtikelParagraphAnlage: label, Gesetzesnummer: gesetzesnummer, ...(abkuerzung ? { Abkuerzung: abkuerzung } : {}), StammnormPublikationsorgan: 'BGBl. Nr.', StammnormBgblnummer: '1/1981' },
      },
    },
    Dokumentliste: { ContentReference: { ContentType: 'MainDocument', Urls: { ContentUrl: { DataType: 'Xml', Url: `https://www.ris.bka.gv.at/${gesetzesnummer}-${label}.xml` } } } },
  },
})
const answer = (records: unknown[]) =>
  new Response(JSON.stringify({ OgdSearchResult: { OgdDocumentResults: { Hits: { '#text': String(records.length) }, OgdDocumentReference: records } } }), { status: 200 })

function ris(byTitle: unknown[], byNummer: Record<string, unknown[]>) {
  vi.stubGlobal('fetch', vi.fn((input: string) => {
    const url = new URL(String(input))
    const nummer = url.searchParams.get('Gesetzesnummer')
    return Promise.resolve(answer(nummer ? (byNummer[nummer] ?? []) : byTitle))
  }))
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('resolveLawByName — a law named without a Stammnorm we can read (20.11.2026)', () => {
  it('takes the one law whose Kurztitel is the clause\'s name, and reads it by its Gesetzesnummer', async () => {
    // The title search is fuzzy: it returns the Pflichtablieferungsverordnung for „Mediengesetz".
    ris(
      [record('10000719', '§ 33', 'Mediengesetz', 'MedienG'), record('20006424', '§ 1', 'Pflichtablieferungsverordnung', 'PflAV')],
      { 10000719: [record('10000719', '§ 33', 'Mediengesetz', 'MedienG'), record('10000719', '§ 34', 'Mediengesetz', 'MedienG')] },
    )
    const law = await resolveLawByName({ name: 'Mediengesetz', abbreviation: 'MedienG' }, '2026-10-21')
    expect(law?.gesetzesnummer).toBe('10000719')
    expect(Object.keys(law!.paragraphs)).toEqual(['§ 33', '§ 34'])
  })

  it('takes a law the clause names by its Abkürzung alone', async () => {
    ris([record('10003456', '§ 3', 'Genossenschaftsrevisionsgesetz 1997', 'GenRevG 1997')], { 10003456: [record('10003456', '§ 3', 'Genossenschaftsrevisionsgesetz 1997', 'GenRevG 1997')] })
    expect((await resolveLawByName({ name: 'GenRevG 1997', abbreviation: null }, '2025-01-13'))?.gesetzesnummer).toBe('10003456')
  })

  it('never takes a near name: a score is no proof', async () => {
    ris([record('20012143', '§ 2', 'Wertpapierfirmengesetz 2022', 'WPFG 2022')], {})
    expect(await resolveLawByName({ name: 'Wertpapierfirmengesetz', abbreviation: null }, '2025-06-18')).toBeNull()
  })

  it('refuses where two laws carry the name — the StbG is the Staatsbürgerschaftsgesetz 1985 and its Übergangsrecht', async () => {
    ris([record('10005579', '§ 1', 'Staatsbürgerschaftsgesetz 1985', 'StbG'), record('10005577', '§ 1', 'Staatsbürgerschafts-Übergangsrecht 1985', 'StbG')], {})
    expect(await resolveLawByName({ name: 'StbG', abbreviation: null }, '2026-10-23')).toBeNull()
  })

  it('throws where RIS ignores the Gesetzesnummer filter', async () => {
    ris([record('10000719', '§ 33', 'Mediengesetz', 'MedienG')], { 10000719: [record('99999999', '§ 1', 'Anderes Gesetz', null)] })
    await expect(resolveLawByName({ name: 'Mediengesetz', abbreviation: null }, '2026-10-21')).rejects.toThrow(/ignorierte den Filter/)
  })
})

// Both reads of a law on a day stop after twenty pages of a hundred records
// (`NUMMER_PAGES`). Past them a § went unread and read as one RIS does not
// carry, said to the reader as RIS's gap (audit of 20.11.2026). The largest
// such read in the harness cache is the UGB's at 1,681 records; the fakes
// state 2,001.
describe('a law longer than the twenty pages read is a failure, not a shorter law', () => {
  const paged = (total: number, gesetzesnummer: string) =>
    vi.stubGlobal('fetch', vi.fn((input: string) => {
      const url = new URL(String(input))
      if (!url.searchParams.get('Gesetzesnummer') && !url.searchParams.get('Kundmachungsorgannummer')) return Promise.resolve(answer([record(gesetzesnummer, '§ 1', 'Großes Gesetz', 'GG')]))
      const page = Number(url.searchParams.get('Seitennummer') ?? 1)
      const records = Array.from({ length: Math.max(0, Math.min(100, total - (page - 1) * 100)) }, (_, i) => record(gesetzesnummer, `§ ${(page - 1) * 100 + i + 1}`, 'Großes Gesetz', 'GG'))
      return Promise.resolve(new Response(JSON.stringify({ OgdSearchResult: { OgdDocumentResults: { Hits: { '#text': String(total) }, OgdDocumentReference: records } } }), { status: 200 }))
    }))

  it('by the BGBl number of its Kundmachung', async () => {
    paged(2000, '10001702')
    expect(await konsRecordsOfNummer('10/2000', '2026-10-21')).toHaveLength(2000)
    paged(2001, '10001702')
    await expect(konsRecordsOfNummer('10/2000', '2026-10-21')).rejects.toThrow(/2001 Treffer/)
  })

  it('by its Gesetzesnummer', async () => {
    paged(2000, '10001702')
    expect(Object.keys((await resolveLawByName({ name: 'Großes Gesetz', abbreviation: null }, '2026-10-21'))!.paragraphs)).toHaveLength(2000)
    paged(2001, '10001702')
    await expect(resolveLawByName({ name: 'Großes Gesetz', abbreviation: null }, '2026-10-21')).rejects.toThrow(/2001 Treffer/)
  })
})

// RIS can return two documents under one label for one day: two versions
// of a § both in force (ASVG § 615 on 10.08.2004), or the transitional
// Artikel of several Novellen, each filed as „Art. 1" of the law
// (Bankwesengesetz, 23 of them). The read kept the first RIS returned, and
// the Lesefassung, the annex check and the § names took its text.
describe('a label two documents share names neither (14.12.2026)', () => {
  const version = (nor: string, label: string) => {
    const r = record('10008147', label, 'Allgemeines Sozialversicherungsgesetz', 'ASVG')
    r.Data.Metadaten.Technisch.ID = nor
    return r
  }

  it('by its Gesetzesnummer: the label is kept out of the §§ and named as shared', async () => {
    ris([record('10008147', '§ 1', 'Allgemeines Sozialversicherungsgesetz', 'ASVG')], { 10008147: [version('NOR1', '§ 614'), version('NOR2', '§ 615'), version('NOR3', '§ 615'), version('NOR2', '§ 615')] })
    const law = await resolveLawByName({ name: 'ASVG', abbreviation: null }, '2004-08-10')
    expect(Object.keys(law!.paragraphs)).toEqual(['§ 614'])
    expect(law!.shared).toEqual(['§ 615'])
  })

  it('by the BGBl number: the same', async () => {
    const records = [version('NOR1', '§ 614'), version('NOR2', '§ 615'), version('NOR3', '§ 615')].map((r) => ({ ref: konsRefOf(r)!, kurztitel: 'Allgemeines Sozialversicherungsgesetz', abkuerzung: 'ASVG' }))
    const law = await resolveLawByBgbl({ organ: 'BGBl. Nr.', nummer: '1/1981' }, '2004-08-10', 'ASVG', null, async () => records)
    expect(Object.keys(law!.paragraphs)).toEqual(['§ 614'])
    expect(law!.shared).toEqual(['§ 615'])
  })

  it('one document RIS returns twice is one document', async () => {
    ris([record('10008147', '§ 1', 'Allgemeines Sozialversicherungsgesetz', 'ASVG')], { 10008147: [version('NOR1', '§ 614'), version('NOR1', '§ 614')] })
    const law = await resolveLawByName({ name: 'ASVG', abbreviation: null }, '2004-08-10')
    expect(Object.keys(law!.paragraphs)).toEqual(['§ 614'])
    expect(law!.shared).toBeUndefined()
  })
})
