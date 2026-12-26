/**
 * What a Land's draft page says where the Land publishes a thing the
 * monitor does not read: a row of the frame (`app/utils/landDraftFacts.ts`),
 * and which draft gets it.
 */
import { describe, expect, it } from 'vitest'
import { LAND_NAMES_LGBL } from '../shared/utils/laender'
import { landFristElsewhere, landFristElsewhereRows, landFristGapRows, landLgblFoundDe, landNoteRows, landReplacedRows, landTguDocument, landVorlageGap } from '../app/utils/landDraftFacts'

describe('landFristElsewhere — Steiermark’s Frist on the Landtag’s page', () => {
  const draft = (over: Record<string, unknown>) => ({ deadline: null, startedAt: '2026-11-20', ...over }) as Parameters<typeof landFristElsewhere>[0]

  it('is a row for an open draft and for a closed period’s draft with its start', () => {
    expect(landFristElsewhere(draft({ fristUnknown: 'outOfScope' }))).toBe(true)
    expect(landFristElsewhere(draft({ fristGap: 'outOfScope' }))).toBe(true)
  })

  it('is no row where a Frist stands, where the Land publishes none, or without a start', () => {
    expect(landFristElsewhere(draft({ deadline: '2026-12-20', fristUnknown: 'outOfScope' }))).toBe(false)
    // Tirol's register has no field for it: the Land's gap, a sentence.
    expect(landFristElsewhere(draft({ fristUnknown: 'notPublished' }))).toBe(false)
    expect(landFristElsewhere(draft({ fristUnknown: 'notPublished', fristGap: 'outOfScope' }))).toBe(false)
    expect(landFristElsewhere(draft({ startedAt: null, fristGap: 'outOfScope' }))).toBe(false)
    // A closed draft whose Land names no Frist any more („Nicht veröffentlicht").
    expect(landFristElsewhere(draft({}))).toBe(false)
  })

  it('names the start where known, and the Frist for the page to link', () => {
    expect(landFristElsewhereRows({ startedAt: '2026-11-20' })).toEqual([
      { key: 'beginn', title: 'Beginn der Begutachtung', text: 'am 20.11.2026' },
      { key: 'frist', title: 'Begutachtungsfrist' },
    ])
    expect(landFristElsewhereRows({ startedAt: null })).toEqual([{ key: 'frist', title: 'Begutachtungsfrist' }])
  })
})

describe('landTguDocument — the Land’s own Textgegenüberstellung', () => {
  it('finds it by its title, never a Regierungsvorlage’s', () => {
    const tgu = { title: 'Textgegenüberstellung', url: 'https://example.invalid/tgu.pdf' }
    expect(landTguDocument([{ title: 'Entwurf', url: 'https://example.invalid/e.pdf' }, tgu])).toBe(tgu)
    expect(landTguDocument([{ title: 'TGÜ zum Entwurf', url: 'https://example.invalid/t.pdf' }])?.title).toBe('TGÜ zum Entwurf')
    expect(landTguDocument([{ title: 'Regierungsvorlage samt Textgegenüberstellung', url: 'https://example.invalid/rv.pdf' }])).toBeNull()
    expect(landTguDocument([])).toBeNull()
  })
})

describe('noeStatementsPlace — Niederösterreich’s Stellungnahmen by the draft’s kind', () => {
  it('names the Landtag’s register for a Gesetzesentwurf, and claims no place for a Verordnungsentwurf', async () => {
    const { noeStatementsPlace } = await import('../server/utils/laender/niederoesterreich')
    const gesetz = noeStatementsPlace('gesetz')
    expect(gesetz.statementsGap).toBeNull()
    expect(gesetz.statementsElsewhere?.href).toBe('https://noe-landtag.gv.at/gegenstaende')
    expect(noeStatementsPlace('verordnung')).toEqual({ statementsGap: 'Nicht im Monitor: die Stellungnahmen zu diesem Entwurf.', statementsElsewhere: null })
  })
})

describe('landFristGapRows — no Frist the Land names: the gap in the Frist’s row', () => {
  const draft = (over: Record<string, unknown>) => ({ deadline: null, startedAt: null, ...over }) as Parameters<typeof landFristGapRows>[0]
  const keys = (rows: ReturnType<typeof landFristGapRows>) => rows?.map((r) => [r.key, r.gap?.kind ?? r.text])

  it('stands only where no Frist stands and none stands elsewhere', () => {
    expect(landFristGapRows(draft({ deadline: '2026-12-20' }))).toBeNull()
    expect(landFristGapRows(draft({ fristUnknown: 'outOfScope' }))).toBeNull()
    expect(landFristGapRows(draft({ startedAt: '2026-11-20', fristGap: 'outOfScope' }))).toBeNull()
  })

  it('keeps what the Land gives and ends in the Frist’s row', () => {
    // Tirol's register: the day it was published there.
    expect(keys(landFristGapRows(draft({ fristUnknown: 'notPublished', startedAt: '2026-11-20' })))).toEqual([
      ['veroeffentlicht', 'am 20.11.2026 im Informationsregister'],
      ['frist', 'notPublished'],
    ])
    // A closed draft from a register: its start.
    expect(keys(landFristGapRows(draft({ startedAt: '2026-03-02' })))).toEqual([
      ['beginn', 'am 02.03.2026'],
      ['frist', 'notPublished'],
    ])
    // Kärnten's Landtag runs it.
    // Kärnten's Landtag runs it: one fact per row.
    expect(keys(landFristGapRows(draft({ runBy: 'landtag', placedAt: '2026-05-06' })))).toEqual([
      ['gefuehrt', 'Landtag (Ausschuss), versandt vom Verfassungsdienst'],
      ['geschickt', 'am 06.05.2026'],
      ['frist', 'notPublished'],
    ])
    // Neither.
    expect(landFristGapRows(draft({}))).toEqual([
      { key: 'frist', title: 'Begutachtungsfrist', gap: { kind: 'notPublished', text: 'das Land nennt weder Beginn noch Frist dieser Begutachtung.' } },
    ])
    expect(landFristGapRows(draft({ placedAt: '2026-05-06' }))![0]!.gap!.text).toContain('beim Datum seiner Regierungsvorlage')
  })
})

describe('landNoteRows, landReplacedRows — what the Land adds, and what its address no longer holds (Oberösterreich)', () => {
  it('prints the Land’s remark in its words, and no row without one', () => {
    expect(landNoteRows({ landNote: 'Das Naturschutzgebiet wurde nicht realisiert.' })).toEqual([{ key: 'hinweis', title: 'Hinweis des Landes', text: 'Das Naturschutzgebiet wurde nicht realisiert.' }])
    expect(landNoteRows({})).toEqual([])
  })

  it('names each replaced document by its title but the Erläuterungen, which have a section of their own', () => {
    expect(landReplacedRows({ documentsReplaced: ['Entwurf', 'Erläuterungen'] })).toEqual([
      { key: 'ersetzt-0', title: 'Entwurf', gap: { kind: 'notPublished', text: 'unter der Adresse, die das Land dafür nennt, steht heute ein Dokument zu einem anderen Entwurf.' } },
    ])
    expect(landReplacedRows({})).toEqual([])
  })
})

describe('landLgblFoundDe — why the Land does not name the Landesgesetzblatt itself', () => {
  const found = (land: 'ooe' | 'sbg') => landLgblFoundDe({}, LAND_NAMES_LGBL.includes(land))

  it('never says of Oberösterreich, which names it under its laws, that it assigns none', () => {
    expect(found('ooe')).toContain('das Land nennt beim Entwurf keine Kundmachung.')
    expect(found('sbg')).toContain('das Land selbst ordnet seine Entwürfe keiner Kundmachung zu.')
  })
})

describe('landVorlageGap — why the row „Die Vorlage" has no link', () => {
  it('says nothing where it has one', () => {
    expect(landVorlageGap({ url: 'https://example.org/rv.pdf', withheld: 'der Link …', fromRis: true })).toBeNull()
  })

  it('names a withheld link first, then what RIS lacks without a lead word, then the text not found', () => {
    expect(landVorlageGap({ url: null, withheld: 'der Link, den das RIS angibt.', fromRis: true })).toEqual({ kind: 'outOfScope', text: 'der Link, den das RIS angibt.' })
    // A link RIS does not give proves no absence: no lead word.
    expect(landVorlageGap({ url: null, withheld: null, fromRis: true })).toEqual({ text: 'Die Regierungsvorlage ist im RIS nicht verlinkt.' })
    expect(landVorlageGap({ url: null, withheld: null, fromRis: false })?.kind).toBe('unreadable')
  })
})
