/**
 * The oracle of the list's filters (18.12.2026): what every option of the
 * old select „Art" answered for every row kind, frozen as literals before
 * the select was split into three controls. Each old option is an old
 * address (`art`, `begutachtung`); the answers are bit strings, one
 * character per fixture row, so a change in any row of any option shows
 * as one changed character.
 *
 * Written against the old predicates (`choiceAdmitsDraft`, …) first; the
 * new facets must give the same answers on the view the old address is
 * translated to, apart from the differences listed at `ALLOWED`.
 */
import { describe, expect, it } from 'vitest'
import type { BegutSearchEntry, DraftStation, FederalLaw, LandLaw, OpenVorlage, RisConsultationKind } from '../shared/types'
import {
  type ArtChoice,
  antragRowsOf,
  artChoiceOf,
  choiceAdmitsDraft,
  choiceAdmitsLandLaw,
  choiceAdmitsMinisterialentwurf,
  choiceAdmitsOpenVorlage,
  choiceAdmitsSearchHit,
  draftFiltersFromQuery,
  draftRowsOf,
  federalLawsOf,
  fullTextAdmitsChoice,
  ohneUnreadCounts,
  stationTabsFor,
  treatyRowsOf,
  withoutDraftGapDe,
  withoutDraftRequests,
  withoutDraftRowsOf,
} from '../app/utils/draftFilters'

/** Every option of the old select, as the address that chose it. */
const OLD_OPTIONS: Record<string, Record<string, string>> = {
  'Alle Arten': {},
  'Alle mit Entwurf': { begutachtung: 'mit' },
  Gesetzesentwürfe: { art: 'gesetz' },
  'Gesetzesentwürfe (ministerialentwurf)': { art: 'ministerialentwurf' },
  'als Initiativantrag': { art: 'als-antrag' },
  'als Ausschussantrag': { art: 'als-ausschussantrag' },
  Verordnungsentwürfe: { art: 'verordnung' },
  'Andere Entwürfe': { art: 'andere' },
  'Alle ohne Entwurf': { begutachtung: 'ohne' },
  'Regierungsvorlagen ohne Entwurf': { begutachtung: 'ohne', art: 'vorlage' },
  'Initiativanträge ohne Entwurf': { begutachtung: 'ohne', art: 'antrag' },
  'Ausschussanträge ohne Entwurf': { begutachtung: 'ohne', art: 'ausschussantrag' },
  'Landesgesetze ohne zugeordneten Entwurf': { begutachtung: 'ohne', art: 'landesgesetz' },
  'Alle Initiativanträge': { art: 'initiativantraege' },
  Staatsverträge: { art: 'staatsvertraege' },
}

/* ---- the fixture rows, every row kind and attribute combination ---- */

const DRAFT_KINDS: RisConsultationKind[] = ['gesetz', 'verordnung', 'unbestimmt']

type MeFixture = { active: boolean; chain: { rvCitation: string | null; motionCitation?: string; motionRoute?: 'ausschussantrag' } | null }
const ME: MeFixture[] = [
  { active: false, chain: null },
  { active: true, chain: { rvCitation: null } },
  { active: false, chain: { rvCitation: '5 d.B.' } },
  { active: true, chain: { rvCitation: '824 d.B.' } },
  { active: false, chain: { rvCitation: null, motionCitation: '416/A' } },
  { active: false, chain: { rvCitation: null, motionCitation: '684 d.B.', motionRoute: 'ausschussantrag' } },
  { active: false, chain: { rvCitation: '80 d.B.', motionCitation: '416/A' } },
  { active: true, chain: { rvCitation: null, motionCitation: '1/A' } },
]

const VORLAGE_KINDS: OpenVorlage['kind'][] = ['regierungsvorlage', 'ausschussantrag', 'bundesratsantrag']
const CONSULTATIONS: OpenVorlage['consultation']['kind'][] = ['draft', 'none', 'committee', 'unknown']

const LAW_KINDS: FederalLaw['item']['kind'][] = ['rv', 'antrag', 'ausschussantrag', 'bundesratsantrag']
const law = (kind: FederalLaw['item']['kind'], consultation: FederalLaw['consultation'], n: number) =>
  ({ bgblNumber: `BGBl. I Nr. ${n}/2026`, consultation, item: { kind } }) as unknown as FederalLaw
const WITHOUT_DRAFT = LAW_KINDS.map((k, i) => law(k, i % 2 ? 'committee' : 'none', i))
const OTHERS = LAW_KINDS.map((k, i) => law(k, i % 2 ? 'unknown' : 'exempt', 10 + i))

type LandLawFixture = Pick<LandLaw, 'land' | 'begutachtung' | 'registerCovers'> & { route: { kind: 'vorlage' | 'antrag' } | null }
const LAND_BEGUTACHTUNG: LandLaw['begutachtung'][] = [{ kind: 'none' }, { kind: 'consulted', by: 'draft' }, { kind: 'silent', reason: 'unread' }]
const LAND_LAWS: LandLawFixture[] = LAND_BEGUTACHTUNG.flatMap((begutachtung) =>
  [true, false].flatMap((registerCovers) =>
    [null, { kind: 'vorlage' as const }, { kind: 'antrag' as const }].map((route) => ({ land: 'sbg' as const, begutachtung, registerCovers, route }))))

const STATUSES = ['all', 'open', 'closed'] as const
const STATION_SETS: DraftStation[][] = [[], ['begutachtung'], ['rv'], ['parlament'], ['bgbl']]

const SEARCH_ENTRIES: BegutSearchEntry[] = [
  ...ME.map((d) => ({ kind: 'draft', draft: d }) as unknown as BegutSearchEntry),
  ...DRAFT_KINDS.map((kind) => ({ kind: 'ris', consultation: { kind } }) as unknown as BegutSearchEntry),
  ...(['none', 'committee', 'exempt', 'unknown'] as const).flatMap((consultation) =>
    LAW_KINDS.map((kind, i) => ({ kind: 'law', law: law(kind, consultation, 20 + i) }) as BegutSearchEntry)),
  ...(['regierungsvorlage', 'staatsvertrag'] as const).map((itemKind) => ({ kind: 'vorlage', vorlage: { itemKind } }) as unknown as BegutSearchEntry),
]

const bits = (xs: readonly boolean[]) => xs.map((x) => (x ? '1' : '0')).join('')

/* What the gap sentence names: V the Vorlagen, A the committees' motions, B the Bundesrat's, - none. */
function gapCode(s: string | null): string {
  if (!s) return '-'
  return `${s.includes('Regierungsvorlagen') ? 'V' : ''}${s.includes('Ausschussanträge') ? 'A' : ''}${s.includes('Bundesrat') ? 'B' : ''}`
}

/** Every answer of one old option. */
function answersOf(query: Record<string, string>): Record<string, string> {
  const f = draftFiltersFromQuery(query)
  const choice: ArtChoice = artChoiceOf(f.art, f.begutachtung)
  const halves = draftRowsOf(choice)
  const without = withoutDraftRowsOf(choice)
  const lawsShown = new Set(federalLawsOf({ withoutDraft: WITHOUT_DRAFT as never, others: OTHERS as never }, choice).map((l) => l.bgblNumber))
  const reqBund = withoutDraftRequests(choice, { bund: true, landsApply: false, ohneLandsApply: false })
  const reqLaender = withoutDraftRequests(choice, { bund: false, landsApply: true, ohneLandsApply: true })
  return {
    draft: bits(DRAFT_KINDS.map((k) => choiceAdmitsDraft(choice, k))),
    me: bits(ME.map((d) => choiceAdmitsMinisterialentwurf(choice, d))),
    vorlage: bits(VORLAGE_KINDS.flatMap((k) => CONSULTATIONS.map((c) => choiceAdmitsOpenVorlage(choice, c, k)))),
    bundLaw: bits([...WITHOUT_DRAFT, ...OTHERS].map((l) => lawsShown.has(l.bgblNumber))),
    landLaw: bits(LAND_LAWS.map((l) => choiceAdmitsLandLaw(choice, l))),
    antraege: bits(STATUSES.map((s) => antragRowsOf(choice, s))),
    treaties: bits([treatyRowsOf(choice)]),
    halves: bits([halves.me, halves.ris, halves.laender]),
    withoutDraft: bits([without.vorlagen, without.bundLaws, without.landLaws]),
    requests: bits([reqBund.vorlagen, reqBund.bundLaws, reqBund.landLaws, reqLaender.vorlagen, reqLaender.bundLaws, reqLaender.landLaws]),
    fullText: bits([fullTextAdmitsChoice(choice)]),
    searchHit: bits(SEARCH_ENTRIES.map((e) => choiceAdmitsSearchHit(choice, e))),
    stationTabs: bits(stationTabsFor(f.art, 'bund').map((t) => !!t.disabled)),
    ohneUnread: bits(LAND_LAWS.map((l) => (ohneUnreadCounts(choice, [l]).sbg ?? 0) > 0)),
    gap: STATION_SETS.map((stations) => gapCode(withoutDraftGapDe({ bund: true, status: 'all', stations, art: choice, ministry: '', eu: false }))).join('|'),
  }
}

/* The old predicates' answers, frozen 18.12.2026. */
const ORACLE: Record<string, Record<string, string>> = {
  'Alle Arten': {
    draft: '111',
    me: '11111111',
    vorlage: '011101110111',
    bundLaw: '11111111',
    landLaw: '111111111111111111',
    antraege: '010',
    treaties: '0',
    halves: '111',
    withoutDraft: '111',
    requests: '110001',
    fullText: '1',
    searchHit: '11111111111111111111111111111',
    stationTabs: '00000',
    ohneUnread: '000000000000000000',
    gap: '-|-|V|VAB|-',
  },
  'Alle mit Entwurf': {
    draft: '111',
    me: '11111111',
    vorlage: '000000000000',
    bundLaw: '00000000',
    landLaw: '000000000000000000',
    antraege: '000',
    treaties: '0',
    halves: '111',
    withoutDraft: '000',
    requests: '010001',
    fullText: '1',
    searchHit: '11111111111000000000000000000',
    stationTabs: '00000',
    ohneUnread: '000000000000000000',
    gap: '-|-|-|-|-',
  },
  Gesetzesentwürfe: {
    draft: '100',
    me: '11111111',
    vorlage: '000000000000',
    bundLaw: '00000000',
    landLaw: '000000000000000000',
    antraege: '000',
    treaties: '0',
    halves: '111',
    withoutDraft: '000',
    requests: '010001',
    fullText: '1',
    searchHit: '11111111100000000000000000000',
    stationTabs: '00000',
    ohneUnread: '000000000000000000',
    gap: '-|-|-|-|-',
  },
  'Gesetzesentwürfe (ministerialentwurf)': {
    draft: '100',
    me: '11111111',
    vorlage: '000000000000',
    bundLaw: '00000000',
    landLaw: '000000000000000000',
    antraege: '000',
    treaties: '0',
    halves: '111',
    withoutDraft: '000',
    requests: '010001',
    fullText: '1',
    searchHit: '11111111100000000000000000000',
    stationTabs: '00000',
    ohneUnread: '000000000000000000',
    gap: '-|-|-|-|-',
  },
  'als Initiativantrag': {
    draft: '000',
    me: '00001010',
    vorlage: '000000000000',
    bundLaw: '00000000',
    landLaw: '000000000000000000',
    antraege: '000',
    treaties: '0',
    halves: '100',
    withoutDraft: '000',
    requests: '010001',
    fullText: '1',
    searchHit: '00001010000000000000000000000',
    stationTabs: '00000',
    ohneUnread: '000000000000000000',
    gap: '-|-|-|-|-',
  },
  'als Ausschussantrag': {
    draft: '000',
    me: '00000100',
    vorlage: '000000000000',
    bundLaw: '00000000',
    landLaw: '000000000000000000',
    antraege: '000',
    treaties: '0',
    halves: '100',
    withoutDraft: '000',
    requests: '010001',
    fullText: '1',
    searchHit: '00000100000000000000000000000',
    stationTabs: '00000',
    ohneUnread: '000000000000000000',
    gap: '-|-|-|-|-',
  },
  Verordnungsentwürfe: {
    draft: '010',
    me: '00000000',
    vorlage: '000000000000',
    bundLaw: '00000000',
    landLaw: '000000000000000000',
    antraege: '000',
    treaties: '0',
    halves: '011',
    withoutDraft: '000',
    requests: '010001',
    fullText: '1',
    searchHit: '00000000010000000000000000000',
    stationTabs: '00110',
    ohneUnread: '000000000000000000',
    gap: '-|-|-|-|-',
  },
  'Andere Entwürfe': {
    draft: '001',
    me: '00000000',
    vorlage: '000000000000',
    bundLaw: '00000000',
    landLaw: '000000000000000000',
    antraege: '000',
    treaties: '0',
    halves: '011',
    withoutDraft: '000',
    requests: '010001',
    fullText: '1',
    searchHit: '00000000001000000000000000000',
    stationTabs: '00000',
    ohneUnread: '000000000000000000',
    gap: '-|-|-|-|-',
  },
  'Alle ohne Entwurf': {
    draft: '000',
    me: '00000000',
    vorlage: '011001100110',
    bundLaw: '11110000',
    landLaw: '111111000000000000',
    antraege: '000',
    treaties: '0',
    halves: '000',
    withoutDraft: '111',
    requests: '110001',
    fullText: '1',
    searchHit: '00000000000111111110000000000',
    stationTabs: '00000',
    ohneUnread: '000000000000111111',
    gap: '-|-|V|VAB|-',
  },
  'Regierungsvorlagen ohne Entwurf': {
    draft: '000',
    me: '00000000',
    vorlage: '011000000000',
    bundLaw: '10000000',
    landLaw: '010010000000000000',
    antraege: '000',
    treaties: '0',
    halves: '000',
    withoutDraft: '111',
    requests: '110001',
    fullText: '1',
    searchHit: '00000000000100010000000000000',
    stationTabs: '00000',
    ohneUnread: '000000000000010010',
    gap: '-|-|V|V|-',
  },
  'Initiativanträge ohne Entwurf': {
    draft: '000',
    me: '00000000',
    vorlage: '000000000000',
    bundLaw: '01000000',
    landLaw: '001001000000000000',
    antraege: '000',
    treaties: '0',
    halves: '000',
    withoutDraft: '011',
    requests: '110001',
    fullText: '0',
    searchHit: '00000000000010001000000000000',
    stationTabs: '00000',
    ohneUnread: '000000000000001001',
    gap: '-|-|-|-|-',
  },
  'Ausschussanträge ohne Entwurf': {
    draft: '000',
    me: '00000000',
    vorlage: '000001100000',
    bundLaw: '00100000',
    landLaw: '000000000000000000',
    antraege: '000',
    treaties: '0',
    halves: '000',
    withoutDraft: '111',
    requests: '110001',
    fullText: '0',
    searchHit: '00000000000001000100000000000',
    stationTabs: '00000',
    ohneUnread: '000000000000000000',
    gap: '-|-|-|A|-',
  },
  'Landesgesetze ohne zugeordneten Entwurf': {
    draft: '000',
    me: '00000000',
    vorlage: '000000000000',
    bundLaw: '00000000',
    landLaw: '111111111000111000',
    antraege: '000',
    treaties: '0',
    halves: '000',
    withoutDraft: '001',
    requests: '110001',
    fullText: '0',
    searchHit: '00000000000000000000000000000',
    stationTabs: '00000',
    ohneUnread: '000000000000000000',
    gap: '-|-|-|-|-',
  },
  'Alle Initiativanträge': {
    draft: '000',
    me: '00001010',
    vorlage: '000000000000',
    bundLaw: '00000000',
    landLaw: '000000000000000000',
    antraege: '111',
    treaties: '0',
    halves: '100',
    withoutDraft: '000',
    requests: '010001',
    fullText: '1',
    searchHit: '00001010000000000000000000000',
    stationTabs: '00000',
    ohneUnread: '000000000000000000',
    gap: '-|-|-|-|-',
  },
  Staatsverträge: {
    draft: '000',
    me: '00000000',
    vorlage: '000000000000',
    bundLaw: '00000000',
    landLaw: '000000000000000000',
    antraege: '000',
    treaties: '1',
    halves: '000',
    withoutDraft: '000',
    requests: '010001',
    fullText: '1',
    searchHit: '00000000000000000000000000001',
    stationTabs: '00000',
    ohneUnread: '000000000000000000',
    gap: '-|-|-|-|-',
  },
}

describe('the oracle of the old select „Art"', () => {
  it('holds a fixture of every row kind', () => {
    expect(Object.keys(OLD_OPTIONS)).toHaveLength(15)
    expect(Object.values(ORACLE['Alle Arten']!).join('').length).toBeGreaterThan(120)
  })
  for (const [option, query] of Object.entries(OLD_OPTIONS)) {
    it(`answers for „${option}“ exactly as frozen`, () => {
      expect(answersOf(query)).toEqual(ORACLE[option])
    })
  }
})
