import { describe, expect, it } from 'vitest'
import type { LawStationId } from '../shared/types'
import { MISSING_STATION_REASON, missingStationReason } from '../server/utils/diff/stationDocuments'
import { textVersionsListed } from '../server/utils/parliament/detailJson'
import {
  DEFAULT_LAW_STATION_PAIR,
  LAW_STATION_LABEL,
  LAW_STATION_ORDER,
  defaultFromFor,
  isLawStationId,
  isLawStationPair,
  lawDiffAnchorOf,
  lawDiffScopeOf,
  lawDiffSteps,
  parliamentComparisonAnchor,
  lawStationOf,
  lawStationPairQuestion,
  meTextTitleRank,
  unlistedSubjectDe,
  unlistedVersionsDe,
  draftVersionsUnlisted,
  itemVersionsUnlisted,
} from '../shared/utils/lawStations'

/**
 * The station vocabulary of the § comparison.
 *
 * Measured over GP XXVI–XXVIII (651 Ministerialentwürfe,
 * scripts/corpus/stationen.ts). What earns tests here is the whitelist: the
 * titles are upstream free text, and two of the documents that share the
 * station list are not versions of the law text at all.
 */

const ALL = LAW_STATION_ORDER

describe('vocabulary', () => {
  it('names every station and orders them by the procedure', () => {
    for (const id of ALL) expect(LAW_STATION_LABEL[id]).toBeTruthy()
    expect([...ALL]).toEqual(['me', 'antrag', 'rv', 'ausschuss', 'plenum', 'bgbl'])
  })

  it('labels the version, not the event upstream names', () => {
    // "Geändert im Ausschuss" is a happening; a selector picks a thing.
    expect(LAW_STATION_LABEL.ausschuss).toBe('Ausschussfassung')
    expect(LAW_STATION_LABEL.plenum).toBe('Plenarfassung')
  })

  it('defaults to the comparison this product is about', () => {
    expect(DEFAULT_LAW_STATION_PAIR).toEqual({ from: 'me', to: 'rv' })
  })

  it('accepts only its own ids', () => {
    // TWO VOCABULARIES, two shared names — and that has been deliberate
    // since 19.09.2026. `app/utils/spine.ts` carries the PROCEDURAL stations
    // (begutachtung|rv|parlament|bgbl, the `?station=` filter), this module
    // the TEXT versions (`?von=`/`?bis=`). `rv` always stood in both; `bgbl`
    // now stands in both as well, because both exist: the station reached
    // and the promulgated text. What does NOT overlap stays the boundary
    // here — „begutachtung" and „parlament" are not text versions.
    for (const id of ALL) expect(isLawStationId(id)).toBe(true)
    for (const other of ['begutachtung', 'parlament', 'ME', '', null, 3]) {
      expect(isLawStationId(other)).toBe(false)
    }
  })

  it('refuses the one pair that no actor stands behind', () => {
    // Between the Plenum version and the Kundmachung nobody changes anything
    // any more; the pair would be systematically empty.
    expect(isLawStationPair('plenum', 'bgbl')).toBe(false)
    expect(isLawStationPair('me', 'bgbl')).toBe(true)
    expect(isLawStationPair('rv', 'bgbl')).toBe(true)
    expect(isLawStationPair('ausschuss', 'bgbl')).toBe(true)
    expect(isLawStationPair('bgbl', 'me')).toBe(false)
  })
})

describe('lawStationOf', () => {
  it('maps the three titles that follow the draft', () => {
    expect(lawStationOf('Regierungsvorlage')).toBe('rv')
    expect(lawStationOf('Geändert im Ausschuss')).toBe('ausschuss')
    expect(lawStationOf('Geändert im Plenum')).toBe('plenum')
    expect(lawStationOf('  Geändert im Plenum  ')).toBe('plenum')
  })

  it('claims no station for a document that is not a version of the text', () => {
    // Both sit in the same upstream list. "Verhältnismäßigkeitsprüfung" is
    // the EU assessment for regulated professions (171/ME and 309/ME XXVII,
    // 160/ME XXVI), "Vertragstext" a Staatsvertrag (79/ME, 97/ME XXVI).
    // Offered as a station, the § parser would make paragraphs out of an
    // annex and the comparison would report an assessment as law.
    expect(lawStationOf('Verhältnismäßigkeitsprüfung')).toBeNull()
    expect(lawStationOf('Vertragstext')).toBeNull()
  })

  it('does not map the raw document title — the station name is upstream of it', () => {
    // `mapTextEvolution` renames "Gesetzestext" to "Regierungsvorlage"
    // first, because on one page that same word points at the draft's own
    // text and at the Vorlage's. Matching it here would make the draft its
    // own Regierungsvorlage.
    expect(lawStationOf('Gesetzestext')).toBeNull()
  })
})

describe('meTextTitleRank', () => {
  it('takes the draft text under each title the ressorts use', () => {
    expect(meTextTitleRank('Gesetzestext')).toBe(0)
    expect(meTextTitleRank('Gesetzestext (korrigierte Version)')).toBeGreaterThan(0)
    expect(meTextTitleRank('Gesetzestext (ursprüngliche Version)')).toBeGreaterThan(
      meTextTitleRank('Gesetzestext (korrigierte Version)'),
    )
  })

  it('refuses a document that is more than the law text', () => {
    // Three GP-XXVI drafts publish one file for text, Vorblatt and
    // Erläuterungen. A prefix match would compare explanatory prose against
    // law text; the honest answer is that there is nothing to compare.
    expect(meTextTitleRank('Gesetzestext, Vorblatt und Erläuterungen')).toBe(-1)
    expect(meTextTitleRank('Gesetzestext samt Vorblatt und Erläuterungen')).toBe(-1)
    expect(meTextTitleRank('Textgegenüberstellung')).toBe(-1)
  })
})

describe('the default left side', () => {
  it('is the station immediately before the chosen one', () => {
    // So every difference belongs to one actor: the ministry after the
    // Begutachtung, then the committee, then the plenary.
    expect(defaultFromFor('rv')).toBe('me')
    expect(defaultFromFor('ausschuss')).toBe('rv')
    expect(defaultFromFor('plenum')).toBe('rv')
  })

  it('is nothing for the draft, which has no station before it', () => {
    expect(defaultFromFor('me')).toBeNull()
  })
})

describe('isLawStationPair', () => {
  it('accepts only an earlier → later pair', () => {
    expect(isLawStationPair('me', 'plenum')).toBe(true)
    expect(isLawStationPair('rv', 'ausschuss')).toBe(true)
    // A flipped pair would report every amendment backwards rather than
    // fail: the word diff calls one side removed and the other inserted.
    expect(isLawStationPair('plenum', 'me')).toBe(false)
    expect(isLawStationPair('rv', 'rv')).toBe(false)
  })
})

describe('lawStationPairQuestion', () => {
  const pairs: [LawStationId, LawStationId][] = [
    ['me', 'rv'],
    ['me', 'ausschuss'],
    ['me', 'plenum'],
    ['rv', 'ausschuss'],
    ['rv', 'plenum'],
    ['ausschuss', 'plenum'],
  ]

  it('keeps the wording the Regierungsvorlage section links to', () => {
    expect(lawStationPairQuestion('me', 'rv')).toBe('Was sich nach der Begutachtung geändert hat')
  })

  it('asks a distinct question for every pair', () => {
    const asked = pairs.map(([from, to]) => lawStationPairQuestion(from, to))
    expect(new Set(asked).size).toBe(pairs.length)
    for (const q of asked) expect(q.length).toBeGreaterThan(10)
  })

  it('stays temporal, never causal or accusatory', () => {
    // Framing rule: a text changed after the
    // Begutachtung is not a text changed BY it, and no pair may read as a
    // verdict.
    for (const [from, to] of pairs) {
      const q = lawStationPairQuestion(from, to)
      expect(q, q).not.toMatch(/wegen|aufgrund|ignor|versäum|verwässer|abgeschwächt|durchgesetzt/i)
    }
  })
})

describe('missingStationReason', () => {
  it('denies a Vorlage only where the stage record links none', () => {
    expect(missingStationReason('rv', false)).toBe(MISSING_STATION_REASON.rv)
    expect(missingStationReason('rv', false)).toMatch(/noch keine Regierungsvorlage/)
  })

  it('names the missing text, not a missing Vorlage, where one is linked', () => {
    const reason = missingStationReason('rv', true)
    expect(reason).not.toMatch(/keine Regierungsvorlage/)
    expect(reason).toMatch(/^Nicht veröffentlicht: Einen Gesetzestext als eigenes Dokument führt das Parlament zur Regierungsvorlage nicht/)
  })

  // 79/ME XXVI → 331 d.B., an Art.-15a-Vereinbarung (15.11.2026): its text is
  // a „Vertragstext", published as such. The gap is the comparison's.
  it('says a treaty\'s Vorlage is not compared by the monitor, instead of blaming Parliament', () => {
    const agreement = missingStationReason('rv', true, null, null, false, 'vereinbarung-15a')
    expect(agreement).toMatch(/^Nicht im Monitor: ein Textvergleich vom Entwurf bis zur Regierungsvorlage\. Die Vorlage ist eine Vereinbarung nach Art\. 15a B-VG/)
    expect(agreement).not.toMatch(/veröffentlicht/)
    expect(missingStationReason('rv', true, null, null, false, 'staatsvertrag')).toMatch(/Die Vorlage ist ein Staatsvertrag/)
    // Without a linked Vorlage the treaty flag cannot apply.
    expect(missingStationReason('rv', false, null, null, false, 'staatsvertrag')).toBe(MISSING_STATION_REASON.rv)
  })

  // 7/A XXVII (19.12.2026): the record lists no versions of the text at all,
  // and the law in the Bundesgesetzblatt differs from the Antrag. The
  // committee's sentence denied a changed text nobody had looked for.
  it('claims no committee\'s or plenary\'s text where the record lists no versions', () => {
    for (const id of ['ausschuss', 'plenum'] as const) {
      expect(missingStationReason(id, true, null, null, false, null, 'zu diesem Antrag')).toBe(
        'Nicht veröffentlicht: Die Fassungen des Gesetzestexts nach Ausschuss und Nationalrat führt das Parlament zu diesem Antrag nicht. Ob der Ausschuss den Text geändert hat, steht in seinem Bericht.',
      )
      expect(missingStationReason(id, true)).toBe(MISSING_STATION_REASON[id])
    }
    expect(missingStationReason('bgbl', true, null, null, false, null, 'zu diesem Antrag')).toBe(MISSING_STATION_REASON.bgbl)
    expect(textVersionsListed({ statements: { documents: null } })).toBe(false)
    expect(textVersionsListed({})).toBe(false)
    expect(textVersionsListed({ statements: { documents: [] } })).toBe(true)
    expect(textVersionsListed({ statements: { documents: [{ title: 'Gesetzestext (Arbeitsdokument ParlDion)', documents: [] }] } })).toBe(true)
    // Only the measured kinds; the others keep the plain sentence.
    expect(unlistedSubjectDe('initiativantrag')).toBe('zu diesem Antrag')
    expect(unlistedSubjectDe('regierungsvorlage')).toBe('zu dieser Regierungsvorlage')
    expect(unlistedVersionsDe('zur Regierungsvorlage')).toBe('Nicht veröffentlicht: Die Fassungen des Gesetzestexts nach Ausschuss und Nationalrat führt das Parlament zur Regierungsvorlage nicht. Ob der Ausschuss den Text geändert hat, steht in seinem Bericht.')
    for (const kind of ['ausschussantrag', 'bundesratsantrag', 'staatsvertrag'] as const) expect(unlistedSubjectDe(kind)).toBeNull()
  })

  it('names the gap on a page only with the evidence: no list, the record read, a committee report (19./20.12.2026)', () => {
    const report = { label: '450 d.B.', url: 'https://www.parlament.gv.at/gegenstand/XXVII/I/450' }
    const e = { amendedIn: null, rvRecordUnread: false, committeeReport: report, furtherRv: [] }
    expect(itemVersionsUnlisted(e, 'initiativantrag')).toBe('zu diesem Antrag')
    expect(itemVersionsUnlisted(e, 'ausschussantrag')).toBeNull()
    expect(itemVersionsUnlisted({ ...e, amendedIn: [] }, 'initiativantrag')).toBeNull()
    expect(itemVersionsUnlisted({ ...e, rvRecordUnread: true }, 'initiativantrag')).toBeNull()
    expect(itemVersionsUnlisted({ ...e, committeeReport: null }, 'initiativantrag')).toBeNull()
    expect(itemVersionsUnlisted(null, 'initiativantrag')).toBeNull()
    // A draft's page (10/ME XXVII → 409 d.B.): only where its own list names no later text either.
    expect(draftVersionsUnlisted(e, [])).toBe('zur Regierungsvorlage')
    expect(draftVersionsUnlisted(e, ['ausschuss'])).toBeNull()
    expect(draftVersionsUnlisted({ ...e, amendedIn: ['plenum'] }, [])).toBeNull()
    expect(draftVersionsUnlisted({ ...e, rvRecordUnread: true }, [])).toBeNull()
    expect(draftVersionsUnlisted({ ...e, committeeReport: null }, [])).toBeNull()
    // Two Vorlagen (21/ME XXVII): the draft's one list cannot speak for the last.
    expect(draftVersionsUnlisted({ ...e, furtherRv: [report] }, [])).toBeNull()
    // A treaty's Vorlage (79/ME XXVI, an Art.-15a-Vereinbarung): its text is not changed.
    expect(draftVersionsUnlisted({ ...e, treaty: 'vereinbarung-15a' }, [])).toBeNull()
  })

  it('leaves every other station as the table has it', () => {
    for (const id of ['me', 'ausschuss', 'plenum', 'bgbl'] as const) {
      expect(missingStationReason(id, true)).toBe(MISSING_STATION_REASON[id])
    }
  })

  it('names the Kundmachung the Vorlage names, where RIS has no text for it yet', () => {
    const reason = missingStationReason('bgbl', true, 'BGBl. I Nr. 5/2026')
    expect(reason).not.toMatch(/nicht als Gesetz kundgemacht/)
    expect(reason).toMatch(/^Nicht veröffentlicht: Kundgemacht als BGBl\. I Nr\. 5\/2026/)
  })

  /* 1203/A XXVIII (18.12.2026): „Dieser Entwurf" stood on an Antrag's page. */
  it('names the item a missing Kundmachung stands on, „Entwurf" on a draft\'s page only', () => {
    expect(missingStationReason('bgbl', true)).toBe('Dieser Entwurf ist bisher nicht als Gesetz kundgemacht worden.')
    expect(missingStationReason('bgbl', true, null, null, false, null, null, 'initiativantrag')).toBe('Dieser Antrag ist bisher nicht als Gesetz kundgemacht worden.')
    expect(missingStationReason('bgbl', true, null, null, false, null, null, 'regierungsvorlage')).toBe('Diese Regierungsvorlage ist bisher nicht als Gesetz kundgemacht worden.')
    expect(missingStationReason('bgbl', true, null, null, false, null, null, 'ausschussantrag')).toBe('Dieser Ausschussantrag ist bisher nicht als Gesetz kundgemacht worden.')
    expect(missingStationReason('bgbl', true, null, null, false, null, null, 'bundesratsantrag')).toBe('Dieser Gesetzesantrag ist bisher nicht als Gesetz kundgemacht worden.')
    // A Kundmachung the item names still wins over its kind.
    expect(missingStationReason('bgbl', true, 'BGBl. I Nr. 5/2026', null, false, null, null, 'initiativantrag')).toMatch(/^Nicht veröffentlicht: Kundgemacht als/)
  })
})

describe('lawDiffScopeOf and lawDiffSteps', () => {
  /* Every section shows the step that led into its station, one actor each;
     the Bundesgesetzblatt carries the whole way from the draft. */
  it('puts a pair under the station it ends at', () => {
    expect(lawDiffScopeOf('rv')).toBe('rv')
    expect(lawDiffScopeOf('ausschuss')).toBe('ausschuss')
    expect(lawDiffScopeOf('plenum')).toBe('nationalrat')
    expect(lawDiffScopeOf('bgbl')).toBe('bgbl')
    expect(lawDiffScopeOf('me')).toBeNull()
  })

  it('gives the Vorlage and the law one comparison each', () => {
    expect(lawDiffSteps('rv', ['ausschuss', 'plenum'])).toEqual([DEFAULT_LAW_STATION_PAIR])
    expect(lawDiffSteps('bgbl', [])).toEqual([{ from: 'me', to: 'bgbl' }])
  })

  /* One comparison per step since 08.12.2026, each in its sub-section of
     „Im Parlament": no switch between them. */
  it('gives the committee\'s and the plenary\'s step one comparison each', () => {
    expect(lawDiffSteps('ausschuss', ['ausschuss', 'plenum'])).toEqual([{ from: 'rv', to: 'ausschuss' }])
    expect(lawDiffSteps('nationalrat', ['ausschuss', 'plenum'])).toEqual([{ from: 'ausschuss', to: 'plenum' }])
  })

  /* With one parliamentary text, its step starts at the Vorlage — the
     plenary can change a Vorlage directly. */
  it('starts a lone parliamentary step at the Vorlage', () => {
    expect(lawDiffSteps('ausschuss', ['ausschuss'])).toEqual([{ from: 'rv', to: 'ausschuss' }])
    expect(lawDiffSteps('nationalrat', ['ausschuss'])).toEqual([])
    expect(lawDiffSteps('nationalrat', ['plenum'])).toEqual([{ from: 'rv', to: 'plenum' }])
    expect(lawDiffSteps('ausschuss', ['plenum'])).toEqual([])
    expect(lawDiffSteps('ausschuss', [])).toEqual([])
    expect(lawDiffSteps('nationalrat', [])).toEqual([])
  })

  it('offers only pairs the server accepts', () => {
    for (const scope of ['rv', 'ausschuss', 'nationalrat', 'bgbl'] as const) {
      for (const p of lawDiffSteps(scope, ['ausschuss', 'plenum'])) {
        expect(isLawStationPair(p.from, p.to)).toBe(true)
        expect(lawDiffScopeOf(p.to)).toBe(scope)
      }
    }
  })

  /* Each comparison has an anchor of its own; the Vorlage keeps the one in
     circulation, and the rail's parliament link opens the first step's. */
  it('names each comparison\'s anchor and the rail\'s parliament link', () => {
    expect(lawDiffAnchorOf('rv')).toBe('textvergleich')
    expect(lawDiffAnchorOf('ausschuss')).toBe('textvergleich-ausschuss')
    expect(lawDiffAnchorOf('nationalrat')).toBe('textvergleich-nationalrat')
    expect(lawDiffAnchorOf('bgbl')).toBe('textvergleich-bgbl')
    expect(parliamentComparisonAnchor(['ausschuss', 'plenum'])).toBe('#textvergleich-ausschuss')
    expect(parliamentComparisonAnchor(['plenum'])).toBe('#textvergleich-nationalrat')
    expect(parliamentComparisonAnchor([])).toBeNull()
  })
})

/* The question of a draft's comparison with the Initiativantrag that
 * carried it (22.12.2026), as the draft endpoint answers it. */
describe('the pair of draft and Initiativantrag', () => {
  it('asks what changed, never what was taken over', () => {
    expect(lawStationPairQuestion('me', 'antrag')).toBe('Was sich vom Entwurf bis zum Initiativantrag geändert hat')
  })

  it('leads the draft into the Antrag, the parliamentary steps from it, and the whole way from the draft', () => {
    expect(lawDiffSteps('rv', [], 'me', 'antrag')).toEqual([{ from: 'me', to: 'antrag' }])
    expect(lawDiffSteps('rv', [])).toEqual([{ from: 'me', to: 'rv' }])
    expect(lawDiffSteps('ausschuss', ['ausschuss', 'plenum'], 'antrag')).toEqual([{ from: 'antrag', to: 'ausschuss' }])
    expect(lawDiffSteps('bgbl', ['ausschuss'], 'me')).toEqual([{ from: 'me', to: 'bgbl' }])
  })
})
