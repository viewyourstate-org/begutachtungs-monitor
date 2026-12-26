import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { LandConsultation } from '../shared/types'
import type { LgblLawMeta } from '../server/utils/laender/landLaws'
import { type LgblEntry, lgblWords, matchLgbl } from '../server/utils/laender/lgblSearch'

const TODAY = '2026-10-22'

const draft = (o: Partial<LandConsultation>): LandConsultation => ({
  id: 'sbg-1',
  land: 'sbg',
  kind: 'gesetz',
  title: '',
  startedAt: '2025-01-10',
  deadline: null,
  url: 'https://service.salzburg.gv.at/pub/get/1',
  documents: [],
  active: false,
  ...o,
})
const lgbl = (o: Partial<LgblEntry>): LgblEntry => ({ nr: 'LGBl. Nr. 1/2025', typ: 'Landesgesetz', titel: '', datum: '2025-03-01', url: null, ...o })
/* The index as RIS holds it: it begins in 2015, so a miss after that is a
   miss and not „vor RIS". */
const FIRST_IN_RIS = lgbl({ nr: 'LGBl. Nr. 1/2015', typ: 'Sonstiges', titel: 'Kundmachung', datum: '2015-01-09' })
const match = (drafts: LandConsultation[], entries: LgblEntry[]) => matchLgbl(drafts, [FIRST_IN_RIS, ...entries], TODAY)
/** A law's RIS fields, of which the date rule reads the Beschluss only. */
const passed = (beschluss: string): LgblLawMeta => ({
  kurztitel: null, beschluss, periode: null, vorlage: null, vorlageUrl: null, antrag: null, antragUrl: null,
  ausschuss: null, ausschussUrl: null, materialien: null, materialienUrl: null,
})

describe('matchLgbl — the oracle', () => {
  /* The 83 Oberösterreich Gesetze whose Landtag record names the LGBl,
     matched blind. Measured on 22.10.2026: 77 right, 2 wrong, 4 not found
     — and the same through this module.
     The two wrong are one class — the same law amended twice inside the
     window — and the test holds the line there, not at zero. Each law
     carries RIS's BeschlussDatum (294 of 300), so the date rule runs. */
  const oracle = JSON.parse(readFileSync(new URL('./fixtures/laender/lgbl-oracle-ooe-2026-10-22.json', import.meta.url), 'utf8')) as {
    drafts: { id: string; kind: 'gesetz'; title: string; startedAt: string | null; deadline: string | null; lgbl: string }[]
    lgbl: (Omit<LgblEntry, 'url' | 'meta'> & { beschluss?: string })[]
  }
  const entries: LgblEntry[] = oracle.lgbl.map(({ beschluss, ...e }) => ({ ...e, url: null, ...(beschluss ? { meta: passed(beschluss) } : {}) }))

  it('finds 77 of 83 and is wrong at most twice', () => {
    const drafts = oracle.drafts.map((d) => draft({ id: d.id, land: 'ooe', kind: d.kind, title: d.title, startedAt: d.startedAt, deadline: d.deadline }))
    const results = matchLgbl(drafts, entries, TODAY)
    let right = 0
    let wrong = 0
    for (const d of oracle.drafts) {
      const r = results.get(d.id)
      if (r?.state !== 'gefunden') continue
      if (r.stage.detail === d.lgbl) right++
      else wrong++
    }
    expect(right).toBeGreaterThanOrEqual(77)
    expect(wrong).toBeLessThanOrEqual(2)
  })

  it('knows no right law passed on or before its draft’s Frist: the date rule stands on it', () => {
    // 83 of 83, the nearest 13 days after (ooe-2022-16023, LGBl. Nr. 88/2022).
    const decided = new Map(oracle.lgbl.map((e) => [e.nr, e.beschluss]))
    const margins = oracle.drafts.map((d) => (Date.parse(decided.get(d.lgbl)!) - Date.parse(d.deadline!)) / 86_400_000)
    expect(margins).toHaveLength(83)
    expect(Math.min(...margins)).toBe(13)
  })
})

describe('matchLgbl — the rule', () => {
  it('compares the distinctive words, not the template', () => {
    expect([...lgblWords('Gesetz vom 3. Juli 2019, mit dem das Salzburger Landwirtschaftskammergesetz 2000 geändert wird')])
      .toEqual(['landwirtschaftskammergesetz'])
    const r = match(
      [draft({ title: 'Gesetz, mit dem das Salzburger Wettunternehmergesetz – S.WuG geändert wird' })],
      [lgbl({ titel: 'Gesetz vom 3. Juli 2019, mit dem das Salzburger Landwirtschaftskammergesetz 2000 geändert wird' })],
    )
    expect(r.get('sbg-1')).toEqual({ state: 'nicht-gefunden' })
  })

  it('finds the Kundmachung and links it, marked as our finding', () => {
    const r = match(
      [draft({ title: 'Gesetz, mit dem das Fiakergesetz geändert wird' })],
      [lgbl({ nr: 'LGBl. Nr. 42/2026', titel: 'Gesetz vom 29. April 2026, mit dem das Fiakergesetz geändert wird', datum: '2026-05-13', url: 'https://www.ris.bka.gv.at/eli/lgbl/SA/2026/42' })],
    )
    expect(r.get('sbg-1')).toEqual({
      state: 'gefunden',
      stage: { station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 42/2026', date: '2026-05-13', url: 'https://www.ris.bka.gv.at/eli/lgbl/SA/2026/42', via: 'suche', unique: true },
    })
  })

  it('takes the earliest of equal titles: the next year’s novella is not this one', () => {
    const title = 'Gesetz, mit dem das Salzburger Tourismusgesetz geändert wird'
    const r = match([draft({ title })], [
      lgbl({ nr: 'LGBl. Nr. 9/2026', titel: title, datum: '2026-02-01' }),
      lgbl({ nr: 'LGBl. Nr. 30/2025', titel: title, datum: '2025-05-01' }),
    ])
    expect(r.get('sbg-1')).toMatchObject({ stage: { detail: 'LGBl. Nr. 30/2025' } })
    // Two candidates: a find, but not certain enough to compare against.
    expect(r.get('sbg-1')).toMatchObject({ stage: { unique: false } })
  })

  it('looks only after the start and within two years, and only at the right type', () => {
    const title = 'Verordnung, mit der die Seenschutzverordnung geändert wird'
    const r = match([draft({ kind: 'verordnung', title })], [
      lgbl({ typ: 'Verordnung', titel: title, datum: '2024-12-01' }),
      lgbl({ typ: 'Verordnung', titel: title, datum: '2027-03-01' }),
      lgbl({ typ: 'Landesgesetz', titel: title, datum: '2025-03-01' }),
    ])
    expect(r.get('sbg-1')).toEqual({ state: 'nicht-gefunden' })
  })

  it('finds a short-named law under the title that lists every law it amends', () => {
    const r = match(
      [draft({ land: 'ooe', title: 'Oö. Deregulierungsgesetz 2025' })],
      [lgbl({ titel: 'Landesgesetz, mit dem das Oö. Abgabengesetz, die Oö. Bauordnung 1994, das Oö. EAP-Gesetz und das Oö. Tourismusgesetz 2018 geändert werden (Oö. Deregulierungsgesetz 2025)' })],
    )
    expect(r.get('sbg-1')?.state).toBe('gefunden')
  })

  it('lets a second Begutachtung of the same law share the first one’s Kundmachung', () => {
    const title = 'Landesgesetz, mit dem das Oö. Feuerwehrgesetz 2015 geändert wird'
    const r = match([
      draft({ id: 'ooe-1', land: 'ooe', title, startedAt: null, deadline: '2023-04-25' }),
      draft({ id: 'ooe-2', land: 'ooe', title, startedAt: null, deadline: '2024-03-25' }),
    ], [lgbl({ nr: 'LGBl. Nr. 95/2024', titel: title, datum: '2024-11-14' })])
    expect(r.get('ooe-1')).toMatchObject({ stage: { detail: 'LGBl. Nr. 95/2024' } })
    expect(r.get('ooe-2')).toMatchObject({ stage: { detail: 'LGBl. Nr. 95/2024' } })
  })

  describe('one Landesgesetzblatt, one Verordnungsentwurf (Oberösterreich)', () => {
    const vo = (id: string, title: string, deadline: string, o: Partial<LandConsultation> = {}) => draft({ id, land: 'ooe', kind: 'verordnung', title, startedAt: null, deadline, ...o })
    const voLgbl = (nr: string, titel: string, datum: string) => lgbl({ nr: `LGBl. Nr. ${nr}`, typ: 'Verordnung', titel, datum })
    const found = (r: ReturnType<typeof matchLgbl>, id: string) => {
      const x = r.get(id)
      return x?.state === 'gefunden' ? [x.stage.detail, x.stage.unique] : x?.state
    }

    it('leaves it to the draft whose title fits better, and the other finds its own', () => {
      // 214025 and 230892, measured on 26.12.2026.
      const leitenbach = 'Verordnung der Oö. Landesregierung mit der das Gebiet „Leitenbach“ als Europaschutzgebiet bezeichnet und mit der ein Landschaftspflegeplan für dieses Gebiet erlassen wird'
      const r = match([
        vo('ooe-v214025', 'Verordnung der Oö. Landesregierung, mit der der "Teichlboden" als Europaschutzgebiet bezeichnet und mit der ein Landschaftspflegeplan für dieses Gebiet erlassen wird', '2019-03-16'),
        vo('ooe-v230892', leitenbach, '2020-03-20'),
      ], [
        voLgbl('58/2020', leitenbach, '2020-07-10'),
        voLgbl('59/2019', 'Verordnung der Oö. Landesregierung, mit der der „Teichlboden“ in der Gemeinde Spital am Pyhrn als Europaschutzgebiet bezeichnet und mit der ein Landschaftspflegeplan für dieses Gebiet erlassen wird', '2019-07-31'),
      ])
      expect([found(r, 'ooe-v214025')?.[0], found(r, 'ooe-v230892')?.[0]]).toEqual(['LGBl. Nr. 59/2019', 'LGBl. Nr. 58/2020'])
    })

    const title = 'Verordnung der Oö. Landesregierung, mit der die Oö. Artenschutzverordnung geändert wird'
    const both = [vo('ooe-v216825', title, '2019-05-29'), vo('ooe-v229765', title, '2020-02-27')]

    it('at a tie leaves it to the nearer Frist; the other finds the next, and never as the only candidate', () => {
      const r = match(both, [
        voLgbl('31/2020', title, '2020-03-31'),
        voLgbl('68/2019', `${title} und weitere Verordnungen angepasst werden`, '2019-08-29'),
      ])
      expect(found(r, 'ooe-v229765')).toEqual(['LGBl. Nr. 31/2020', true])
      expect(found(r, 'ooe-v216825')).toEqual(['LGBl. Nr. 68/2019', false])
    })

    it('never keeps the doubtful one: without another the search says it found none, and a tie on the same day leaves it to neither', () => {
      expect(found(match(both, [voLgbl('31/2020', title, '2020-03-31')]), 'ooe-v216825')).toBe('nicht-gefunden')
      const sameDay = match([both[0]!, { ...both[1]!, deadline: both[0]!.deadline }], [voLgbl('31/2020', title, '2020-03-31')])
      expect([found(sameDay, 'ooe-v216825'), found(sameDay, 'ooe-v229765')]).toEqual(['nicht-gefunden', 'nicht-gefunden'])
    })

    it('holds for no other Land and for no Gesetz', () => {
      const shared = (o: Partial<LandConsultation>, typ: string) => {
        const r = match(both.map((d) => ({ ...d, ...o })), [{ ...voLgbl('31/2020', title, '2020-03-31'), typ }])
        return both.map((d) => found(r, d.id)?.[0])
      }
      expect(shared({ land: 'sbg' }, 'Verordnung')).toEqual(['LGBl. Nr. 31/2020', 'LGBl. Nr. 31/2020'])
      expect(shared({ kind: 'gesetz' }, 'Landesgesetz')).toEqual(['LGBl. Nr. 31/2020', 'LGBl. Nr. 31/2020'])
    })
  })

  it('takes no law the Landtag passed before the draft’s Begutachtung ended', () => {
    // Steiermark, measured 04.12.2026: LGBl. Nr. 53/2026 was passed four days
    // after its draft's Begutachtung opened; 116/2025 16 days before it closed.
    const r = match([
      draft({
        id: 'stmk-1', land: 'stmk', title: 'Entwurf eines Gesetzes, mit dem das Steiermärkische Landesverwaltungsgerichtsgesetz geändert wird',
        startedAt: '2026-05-15', deadline: '2026-06-12',
      }),
      draft({ id: 'stmk-2', land: 'stmk', title: 'Entwurf eines Gesetzes, mit dem das Steiermärkische Wohnunterstützungsgesetz geändert wird', startedAt: '2025-10-09', deadline: '2025-11-06' }),
    ], [
      lgbl({
        nr: 'LGBl. Nr. 53/2026', datum: '2026-06-12',
        titel: 'Gesetz vom 19. Mai 2026, mit dem das Gesetz über das Dienst- und Besoldungsrecht der Bediensteten des Landes Steiermark, das Steiermärkische Zuweisungsgesetz, das Steiermärkische Landesverwaltungsgerichtsgesetz, das Steiermärkische Bedienstetenschutzgesetz 2000 und das Stmk. Landespersonalvertretungsgesetz 1999 geändert werden',
      }),
      lgbl({ nr: 'LGBl. Nr. 116/2025', datum: '2025-12-22', titel: 'Gesetz vom 21. Oktober 2025, mit dem das Steiermärkische Wohnunterstützungsgesetz geändert wird' }),
      lgbl({ nr: 'LGBl. Nr. 26/2026', datum: '2026-03-20', titel: 'Gesetz vom 20. Jänner 2026, mit dem das Steiermärkische Wohnunterstützungsgesetz geändert wird' }),
    ])
    expect(r.get('stmk-1')).toEqual({ state: 'nicht-gefunden' })
    // The next one stands, now as the only candidate.
    expect(r.get('stmk-2')).toMatchObject({ stage: { detail: 'LGBl. Nr. 26/2026', unique: true } })
  })

  it('reads the Beschluss from RIS where the title carries no date', () => {
    const title = 'Gesetz, mit dem das Wiener Pflanzenschutzmittelgesetz geändert wird'
    const wien = draft({ id: 'w-1', land: 'w', title, startedAt: '2026-03-20', deadline: '2026-04-27' })
    expect(match([wien], [lgbl({ titel: title, datum: '2026-05-06', meta: passed('2026-04-22') })]).get('w-1')).toEqual({ state: 'nicht-gefunden' })
    expect(match([wien], [lgbl({ titel: title, datum: '2026-10-21', meta: passed('2026-10-20') })]).get('w-1')?.state).toBe('gefunden')
  })

  it('searches no looser once the date rule took the whole title’s match', () => {
    // Without its brackets the title keeps one word, a law's name, and that
    // looser search would take a later, other amendment of the same law.
    const r = match([
      draft({ id: 'stmk-1', land: 'stmk', title: 'Entwurf eines Gesetzes, mit dem das Steiermärkische Wohnunterstützungsgesetz geändert wird (Heizkostenzuschuss)', startedAt: '2026-05-15', deadline: '2026-06-12' }),
    ], [
      lgbl({ nr: 'LGBl. Nr. 50/2026', datum: '2026-06-20', titel: 'Gesetz vom 19. Mai 2026, mit dem das Steiermärkische Wohnunterstützungsgesetz geändert wird (Heizkostenzuschuss)' }),
      lgbl({ nr: 'LGBl. Nr. 90/2026', datum: '2026-10-01', titel: 'Gesetz vom 16. September 2026, mit dem das Steiermärkische Wohnunterstützungsgesetz geändert wird' }),
    ])
    expect(r.get('stmk-1')).toEqual({ state: 'nicht-gefunden' })
  })

  it('keeps the finds the date rule would lose: no Frist, a Verordnung', () => {
    const r = match([
      // Salzburg's register dates this draft two weeks after its law's
      // Beschluss; its Regierungsvorlage holds the draft (production, 04.12.2026).
      draft({ id: 'sbg-18223', title: 'Gesetz, mit dem das Salzburger Landarbeiterkammergesetz 2000 geändert wird', startedAt: '2015-07-22', deadline: null }),
      // Burgenland issued it a week before its own Frist ended.
      draft({ id: 'bgld-1', land: 'bgld', kind: 'verordnung', title: 'Entwurf einer Verordnung über die Einteilung der Gemeinden in Ortsklassen', startedAt: null, deadline: '2015-03-31' }),
    ], [
      lgbl({ nr: 'LGBl. Nr. 64/2015', datum: '2015-07-31', titel: 'Gesetz vom 8. Juli 2015, mit dem das Salzburger Landarbeiterkammergesetz 2000 geändert wird' }),
      lgbl({ nr: 'LGBl. Nr. 20/2015', typ: 'Verordnung', datum: '2015-03-31', titel: 'Verordnung der Burgenländischen Landesregierung vom 24. März 2015 über die Einteilung der Gemeinden in Ortsklassen' }),
    ])
    expect(r.get('sbg-18223')).toMatchObject({ stage: { detail: 'LGBl. Nr. 64/2015' } })
    expect(r.get('bgld-1')).toMatchObject({ stage: { detail: 'LGBl. Nr. 20/2015' } })
  })

  it('says „vor RIS" for a draft older than the Land’s gazette in RIS', () => {
    const r = matchLgbl([draft({ title: 'Gesetz X', startedAt: '2012-05-01' })], [lgbl({ titel: 'Gesetz Y', datum: '2015-01-09' })], TODAY)
    expect(r.get('sbg-1')).toEqual({ state: 'vor-ris' })
  })

  it('leaves out running drafts and those the Land records itself', () => {
    const title = 'Gesetz, mit dem das Fiakergesetz geändert wird'
    const r = match([
      draft({ id: 'sbg-1', title, deadline: '2026-11-01' }),
      draft({ id: 'ooe-2', land: 'ooe', title, stage: null }),
    ], [lgbl({ titel: title, datum: '2026-05-13' })])
    expect(r.size).toBe(0)
  })
})
