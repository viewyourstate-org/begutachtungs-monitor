/**
 * What became of a closed draft of Burgenland: the archive's own line
 * (`parseBgldPage`), what the reader makes of it with RIS's index
 * (`bgldStands`), and what the draft's page says of it.
 *
 * `burgenland-kundmachung-2026-12-26.json` holds every draft whose line and
 * title search disagreed over the whole archive on 26.12.2026, with the
 * Landesgesetzblätter in question. The texts were the judge: how much of
 * the draft each one holds (`pnpm harness:bgld-archive -- --texts`).
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import type { LandEnacted, LandStage } from '../shared/types'
import { isEnactedLandLaw } from '../shared/utils/landRecent'
import { parseBgldPage, type BgldEntry, type BgldOutcome } from '../server/utils/laender/burgenland'
import { bgldDecidedAt, bgldStands, type BgldStand } from '../server/utils/laender/bgldKundmachung'
import { risLawRecord, type LgblLawMeta } from '../server/utils/laender/landLaws'
import type { LandDraftRecord } from '../server/utils/laender/texts/stations'
import type { LgblEntry } from '../server/utils/laender/lgblSearch'
import { landEnactedRow } from '../app/utils/landDraftFacts'
import { landStationAnchors, landStationView } from '../app/utils/landStationView'
import { landStations } from '../app/utils/spine'

/* Nitro globals the module graph wraps its cached readers in; nothing here fetches. */
vi.stubGlobal('defineCachedFunction', <A extends unknown[], T>(fn: (...args: A) => T) => fn)
const { comparisonsOf, textSources } = await import('../server/utils/laender/texts/stations')

const fx = (name: string) => readFileSync(new URL(`./fixtures/laender/${name}`, import.meta.url), 'utf8')
const ARCHIVE = 'https://apps.bgld.gv.at/web/landesrecht.nsf/begutachtungen_abgeschlossen.xsp'
const TODAY = '2026-12-26'

const laws = parseBgldPage(fx('burgenland-abgeschlossen-gesetz-2014-2026-12-26.html'), `${ARCHIVE}?year=2014&typ=Gesetz`, 'gesetz')
const verordnungen = parseBgldPage(fx('burgenland-abgeschlossen-verordnung-2010-2026-12-26.html'), `${ARCHIVE}?year=2010&typ=Verordnung`, 'verordnung')

function outcome(e: BgldEntry): BgldOutcome {
  if (!e.outcome || e.outcome === 'unread') throw new Error(`no line read: ${e.draft.id}`)
  return e.outcome
}

function stageOf(s: BgldStand | undefined): LandStage {
  if (!s || s.stage === 'unknown') throw new Error('no stage')
  return s.stage
}

describe('the archive\'s line on what became of a draft', () => {
  it('reads the Landtag\'s Beschluss, the number and the Land\'s own file', () => {
    expect(outcome(laws[1]!)).toEqual({
      organ: 'landtag',
      decidedAt: '2014-12-11',
      nr: 'LGBl. Nr. 64/2014',
      url: expect.stringMatching(/^https:\/\/apps\.bgld\.gv\.at\/.+\.pdf$/),
    })
  })

  it('tells a Verordnung of the Landesregierung from one of the Landeshauptmann', () => {
    expect(new Set(verordnungen.map((e) => outcome(e).organ))).toEqual(new Set(['landesregierung', 'landeshauptmann']))
  })

  it('says a draft has no line where the archive prints none', () => {
    expect(laws[0]!.outcome).toBeNull()
    expect(laws.slice(1).every((e) => outcome(e).organ === 'landtag')).toBe(true)
  })

  it('says a line in a form it does not know is unread, never that there is none', () => {
    const changed = fx('burgenland-abgeschlossen-gesetz-2014-2026-12-26.html').replace(/Beschluss des Landtag(e?)s, vom/g, 'Beschluss des Landtag$1s vom')
    const read = parseBgldPage(changed, ARCHIVE, 'gesetz')
    expect(read[0]!.outcome).toBeNull()
    expect(read.slice(1).every((e) => e.outcome === 'unread')).toBe(true)
  })
})

const recorded = JSON.parse(fx('burgenland-kundmachung-2026-12-26.json')) as {
  drafts: { draft: Omit<BgldEntry['draft'], 'url' | 'documents'>; outcome: BgldOutcome }[]
  index: LgblEntry[]
}
const recordedEntries = recorded.drafts.map((d) => ({ draft: { url: ARCHIVE, documents: [], ...d.draft }, statements: [], outcome: d.outcome }) as BgldEntry)

describe('bgldStands — the Land\'s line held against RIS', () => {
  const stands = bgldStands(recordedEntries, recorded.index, TODAY)
  const byLine = new Map(recordedEntries.map((e) => [outcome(e).nr.slice('LGBl. Nr. '.length), stands[e.draft.id]!]))

  it('replaces the eight lines that name another draft\'s Landesgesetzblatt, and keeps the number the Land names', () => {
    const replaced = [...byLine].filter(([, s]) => stageOf(s).named).map(([line, s]) => [line, stageOf(s).detail])
    expect(Object.fromEntries(replaced)).toEqual({
      '53/2015': 'LGBl. Nr. 51/2015',
      '79/2024': 'LGBl. Nr. 36/2024',
      '102/2024': 'LGBl. Nr. 19/2026',
      '110/2024': 'LGBl. Nr. 100/2024',
      '4/2025': 'LGBl. Nr. 19/2024',
      '28/2025': 'LGBl. Nr. 27/2025',
      '29/2025': 'LGBl. Nr. 77/2025',
      '18/2026': 'LGBl. Nr. 17/2026',
    })
    for (const [line, s] of byLine) {
      if (!stageOf(s).named) continue
      // The monitor's finding, not the Land's record: nothing but the find is claimed.
      expect(s, line).toMatchObject({ stage: { via: 'suche', named: `LGBl. Nr. ${line}` }, procedure: null, landtag: null })
      expect(s.enacted, line).toBeUndefined()
    }
  })

  it('lets the seven others stand, where the title search found a neighbour', () => {
    const kept = [...byLine].filter(([, s]) => !stageOf(s).named)
    expect(kept.map(([line]) => line).sort()).toEqual(['108/2024', '26/2018', '48/2015', '67/2015', '7/2017', '82/2022', '92/2020'])
    for (const [line, s] of kept) {
      expect(s.stage, line).toMatchObject({ station: 'bgbl', detail: `LGBl. Nr. ${line}` })
      expect(stageOf(s).via, line).toBeUndefined()
      expect(s.enacted?.from, line).toBe('ris')
    }
  })

  it('takes a law\'s way through the Landtag from RIS', () => {
    const s = byLine.get('48/2015')!
    expect(s.enacted).toMatchObject({ from: 'ris', by: 'landtag', decidedAt: '2015-10-22', route: { kind: 'vorlage' } })
    expect(s.procedure!.map((p) => p.station ?? null)).toEqual(['rv', null, 'parlament', 'bgbl'])
    expect(s.landtag).toMatchObject({ decision: { date: '2015-10-22', vote: null } })
  })

  const entry = (o: { kind?: 'gesetz' | 'verordnung'; title: string; line: Partial<BgldOutcome> | null | 'unread' }): BgldEntry => ({
    draft: { id: 'bgld-x', land: 'bgld', kind: o.kind ?? 'gesetz', title: o.title, startedAt: null, deadline: '2025-02-01', active: false, url: ARCHIVE, documents: [] },
    statements: [],
    outcome: o.line && o.line !== 'unread' ? { organ: 'landtag', decidedAt: '2025-04-24', nr: 'LGBl. Nr. 19/2025', url: 'https://apps.bgld.gv.at/19.pdf', ...o.line } : o.line,
  }) as BgldEntry
  const stand = (e: BgldEntry, index: LgblEntry[] = []) => bgldStands([e], index, TODAY)['bgld-x']

  it('keeps what the Land says where RIS does not hold the Landesgesetzblatt (before 2015)', () => {
    const s = stand(entry({ title: 'Entwurf eines Gesetzes über Verlautbarungen im Burgenland', line: { nr: 'LGBl. Nr. 65/2014', decidedAt: '2014-12-11', url: 'https://apps.bgld.gv.at/65.pdf' } }))!
    // The line gives the Beschluss's day, never the Kundmachung's.
    expect(s.stage).toEqual({ station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 65/2014', date: null, url: 'https://apps.bgld.gv.at/65.pdf' })
    expect(s.enacted).toEqual({ from: 'land', by: 'landtag', decidedAt: '2014-12-11', route: null })
  })

  const noFields: LgblLawMeta = { kurztitel: null, beschluss: null, periode: null, vorlage: null, vorlageUrl: null, antrag: null, antragUrl: null, ausschuss: null, ausschussUrl: null, materialien: null, materialienUrl: null }
  const law = (nr: string, titel: string, datum: string): LgblEntry => ({ nr, typ: 'Landesgesetz', titel, datum, url: null, meta: noFields })
  const vo = (nr: string, titel: string, datum: string): LgblEntry => ({ nr, typ: 'Verordnung', titel, datum, url: null })

  it('leaves a draft without a line to the title search', () => {
    expect(stand(entry({ title: 'Entwurf eines Gesetzes', line: null }))).toBeUndefined()
  })

  it('knows nothing of a draft whose line it cannot read', () => {
    expect(stand(entry({ title: 'Entwurf eines Gesetzes', line: 'unread' }))).toEqual({ stage: 'unknown', procedure: null, landtag: null })
  })

  it('knows nothing of a number RIS should hold and does not, from 2015 on', () => {
    const title = 'Entwurf eines Gesetzes, mit dem das Burgenländische Landwirtschaftskammergesetz geändert wird'
    const numbered = (nr: string) => stand(entry({ title, line: { nr, decidedAt: '2014-12-11' } }), [law('LGBl. Nr. 4/2015', 'Gesetz vom 11. Dezember 2014, mit dem das Burgenländische EVTZ-Gesetz geändert wird', '2015-01-30')])!
    expect(numbered('LGBl. Nr. 5/2015')).toEqual({ stage: 'unknown', procedure: null, landtag: null })
    expect(numbered('LGBl. Nr. 68/2014').enacted?.from).toBe('land')
  })

  it('takes „Änderung des …" for an amendment, as „geändert wird" is one', () => {
    // A law's name the genitive leaves as it is: both titles are about the draft's matter, and only their kind tells them apart.
    const s = stand(entry({ title: 'Entwurf eines Gesetzes über die Änderung der Gemeindewahlordnung', line: {} }), [
      law('LGBl. Nr. 18/2025', 'Gesetz vom 24. April 2025, mit dem eine Gemeindewahlordnung erlassen wird', '2025-04-30'),
      law('LGBl. Nr. 19/2025', 'Gesetz vom 24. April 2025, mit dem die Gemeindewahlordnung geändert wird', '2025-05-02'),
    ])
    expect(stageOf(s)).toMatchObject({ detail: 'LGBl. Nr. 19/2025', date: '2025-05-02' })
    expect(stageOf(s).named).toBeUndefined()
  })

  it('counts a replaced line\'s draft as a law where the find was the search\'s only candidate', () => {
    const e = entry({ title: 'Entwurf eines Gesetzes, mit dem das Burgenländische Wohnbauförderungsgesetz 2018 geändert wird', line: {} })
    const named = law('LGBl. Nr. 19/2025', 'Gesetz vom 24. April 2025, mit dem das Burgenländische Landesbetreuungsgesetz geändert wird', '2025-05-02')
    const housing = (nr: string, day: string, datum: string) => law(nr, `Gesetz vom ${day}, mit dem das Burgenländische Wohnbauförderungsgesetz 2018 geändert wird`, datum)
    const only = stageOf(stand(e, [named, housing('LGBl. Nr. 18/2025', '24. April 2025', '2025-04-30')]))
    expect(only).toMatchObject({ detail: 'LGBl. Nr. 18/2025', via: 'suche', unique: true, named: 'LGBl. Nr. 19/2025' })
    expect(isEnactedLandLaw({ ...e.draft, stage: only })).toBe(true)

    const oneOfTwo = stageOf(stand(e, [named, housing('LGBl. Nr. 18/2025', '24. April 2025', '2025-04-30'), housing('LGBl. Nr. 60/2025', '18. September 2025', '2025-09-30')]))
    expect(oneOfTwo).toMatchObject({ detail: 'LGBl. Nr. 18/2025', unique: false })
    expect(isEnactedLandLaw({ ...e.draft, stage: oneOfTwo })).toBe(false)
  })

  it('has the Landtag enact what RIS files as a law, also where the line names the Landesregierung', () => {
    const s = stand(entry({ title: 'Entwurf eines Gesetzes, mit dem das Burgenländische Notifikationsgesetz geändert wird', line: { organ: 'landesregierung', decidedAt: '2024-11-14', nr: 'LGBl. Nr. 84/2024' } }), [{
      nr: 'LGBl. Nr. 84/2024',
      typ: 'Landesgesetz',
      titel: 'Gesetz vom 14. November 2024, mit dem das Burgenländische Notifikationsgesetz geändert wird',
      datum: '2024-11-25',
      url: 'https://www.ris.bka.gv.at/eli/lgbl/BU/2024/84/20241125',
      meta: { ...noFields, kurztitel: 'Burgenländisches Notifikationsgesetz, Änderung', beschluss: '2024-11-14', periode: 'XXII.', vorlage: '2688', ausschuss: '2713' },
    }])!
    expect(s.enacted).toMatchObject({ from: 'ris', by: 'landtag', decidedAt: '2024-11-14', route: { kind: 'vorlage', number: '2688' } })
    expect(s.procedure!.map((p) => p.station ?? null)).toEqual(['rv', null, 'parlament', 'bgbl'])
    expect(s.landtag?.decision?.date).toBe('2024-11-14')
  })

  const hunting = 'mit der die Burgenländische Jagdverordnung geändert wird'
  const decided = (line: string, title: string, datum: string) =>
    stand(entry({ kind: 'verordnung', title: `Entwurf einer Verordnung, ${hunting}`, line: { organ: 'landesregierung', decidedAt: line } }), [vo('LGBl. Nr. 19/2025', `Verordnung der Burgenländischen Landesregierung vom ${title}, ${hunting}`, datum)])!.enacted!.decidedAt

  it('dates a Verordnung by the later of line and title that is not after its Kundmachung, and by the line where both are', () => {
    expect(decided('2025-05-06', '6. Mai 2025', '2025-05-09')).toBe('2025-05-06')
    expect(decided('2025-05-06', '6. Mai 2024', '2025-05-09')).toBe('2025-05-06')
    expect(decided('2024-05-06', '6. Mai 2025', '2025-05-09')).toBe('2025-05-06')
    expect(decided('2025-06-06', '6. Mai 2025', '2025-05-09')).toBe('2025-05-06')
    expect(decided('2025-05-06', '6. Mai 2026', '2025-05-09')).toBe('2025-05-06')
    expect(decided('2025-06-06', '6. Mai 2026', '2025-05-09')).toBe('2025-06-06')
  })

  it('has no Landtag and no steps for a Verordnung', () => {
    const s = stand(entry({ kind: 'verordnung', title: `Entwurf einer Verordnung, ${hunting}`, line: { organ: 'landeshauptmann' } }), [vo('LGBl. Nr. 19/2025', `Verordnung des Landeshauptmannes vom 24. April 2025, ${hunting}`, '2025-05-02')])!
    expect(s).toMatchObject({ enacted: { by: 'landeshauptmann', route: null }, procedure: null, landtag: null })
  })

  it('reads a Verordnung\'s day from the opening of its title, not from a day the title goes on to name', () => {
    expect(bgldDecidedAt(vo('LGBl. Nr. 1/2025', 'Verordnung der Burgenländischen Landesregierung vom 6. Mai 2025, mit der die Verordnung vom 1. Jänner 2020 geändert wird', '2025-05-09'))).toBe('2025-05-06')
    expect(bgldDecidedAt(vo('LGBl. Nr. 1/2025', 'Verordnung, mit der die Verordnung vom 1. Jänner 2020 geändert wird', '2025-05-09'))).toBeNull()
  })
})

describe('risLawRecord — a law\'s way through the Landtag from RIS\'s fields', () => {
  const meta: LgblLawMeta = { kurztitel: null, beschluss: '2025-04-24', periode: 'XXIII', vorlage: null, vorlageUrl: null, antrag: '80', antragUrl: null, ausschuss: '95', ausschussUrl: null, materialien: null, materialienUrl: null }
  const law = { route: { kind: 'antrag', number: '80', url: null } as const, decidedAt: '2025-04-24', nr: 'LGBl. Nr. 19/2025', date: '2025-05-02', url: null }

  it('lists an Initiativantrag as a step of the Landtag, not as the Vorlage', () => {
    expect(risLawRecord(law, meta).procedure.map((s) => [s.label, s.station ?? s.kind ?? null])).toEqual([
      ['Initiativantrag, Nr. 80', 'antrag'],
      ['Ausschussbericht, Nr. 95', null],
      ['Beschluss des Landtags', 'parlament'],
      ['Kundmachung, LGBl. Nr. 19/2025', 'bgbl'],
    ])
  })

  it('claims only the Beschluss and the Kundmachung where RIS gives nothing more', () => {
    const r = risLawRecord({ ...law, route: null, date: null }, null)
    expect(r.procedure.map((s) => s.station)).toEqual(['parlament', 'bgbl'])
    expect(r.landtag).toMatchObject({ report: null, decision: { date: '2025-04-24', vote: null } })
  })
})

describe('the page of a draft whose Land names its Landesgesetzblatt', () => {
  const stage: LandStage = { station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 19/2025', date: '2025-05-02', url: null }
  const draft = { land: 'bgld', active: false, startedAt: null, deadline: '2025-02-01', stage } as const
  const enacted = (o: Partial<LandEnacted> = {}): LandEnacted => ({ from: 'ris', by: 'landtag', decidedAt: '2025-04-24', route: { kind: 'vorlage', number: '80', url: null }, ...o })
  const rail = (e: LandEnacted, s: LandStage = stage) => landStations({ ...draft, stage: s }, null, null, [], 0, null, e)
  const afterFrist = (e: LandEnacted, s?: LandStage) => rail(e, s).slice(2).map((r) => [r.name, r.state, r.facts])

  it('shows a law\'s way with the route RIS names', () => {
    expect(afterFrist(enacted())).toEqual([
      ['Regierungsvorlage', 'done', ['Nr. 80']],
      ['Landtag', 'done', ['beschlossen am 24.04.2025']],
      ['Landesgesetzblatt', 'done', ['LGBl. Nr. 19/2025', '02.05.2025']],
    ])
    expect(afterFrist(enacted({ route: { kind: 'antrag', number: '80', url: null } }))[0]![0]).toBe('Initiativantrag')
  })

  it('marks no Vorlage as reached that no source names', () => {
    expect(afterFrist(enacted({ from: 'land', route: null }), { ...stage, date: null })).toEqual([
      ['Landtag', 'done', ['beschlossen am 24.04.2025']],
      ['Landesgesetzblatt', 'done', ['LGBl. Nr. 19/2025']],
    ])
    const view = landStationView({ procedure: null, stage, enacted: { from: 'land', by: 'landtag' } })
    expect(view.rv).toBeNull()
    expect(view).toMatchObject({ landtag: true, landtagDecided: true, recordFrom: 'land' })
  })

  it('takes a Verordnung through no Landtag, and says who enacted it', () => {
    const by = enacted({ by: 'landesregierung', route: null })
    expect(afterFrist(by).map(([name]) => name)).toEqual(['Landesgesetzblatt'])
    const view = landStationView({ procedure: null, stage, enacted: by })
    expect(view).toMatchObject({ rv: null, landtag: false, landtagDecided: false })
    expect(landStationAnchors(view)).toEqual({ bgbl: '#landesgesetzblatt' })
    expect(landEnactedRow(by)?.text).toBe('von der Landesregierung am 24.04.2025')
    expect(landEnactedRow({ ...by, by: 'landeshauptmann' })?.text).toBe('vom Landeshauptmann am 24.04.2025')
    expect(landEnactedRow(enacted())).toBeNull()
  })

  it('reads the Landesgesetzblatt\'s text where RIS holds it, and offers no comparison against it yet', () => {
    const record = (e: LandEnacted) => ({ draft: { ...draft, id: 'bgld-x', kind: 'gesetz', title: 'Entwurf eines Gesetzes', url: ARCHIVE, documents: [{ title: 'Entwurf', url: 'https://apps.bgld.gv.at/entwurf.pdf' }] }, procedure: null, enacted: e }) as unknown as LandDraftRecord
    expect(Object.keys(textSources('bgld', record(enacted())))).toEqual(['entwurf', 'lgbl'])
    expect(comparisonsOf('bgld', record(enacted()), false)).toEqual([])
    // Before 2015 there is no text in RIS to read.
    expect(Object.keys(textSources('bgld', record(enacted({ from: 'land', route: null }))))).toEqual(['entwurf'])
  })

  it('folds no record under „Im Landtag" that is not the Landtag\'s', () => {
    const steps = risLawRecord({ route: enacted().route, decidedAt: '2025-04-24', nr: stage.detail!, date: stage.date, url: null }, null).procedure
    expect(landStationView({ procedure: steps, stage, enacted: enacted() }).record).toEqual([])
    expect(landStationView({ procedure: steps, stage }).record).toHaveLength(steps.length)
  })
})
