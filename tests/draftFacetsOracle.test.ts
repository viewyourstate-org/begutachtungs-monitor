/**
 * The oracle of the list's filters (18.12.2026): what every option of the
 * old select „Art" answered for every row kind, frozen as literals before
 * the select was split into three controls. Each old option is an old
 * address (`art`, `begutachtung`); the answers are bit strings, one
 * character per fixture row, so a change in any row of any option shows
 * as one changed character.
 *
 * Written against the old predicates (`choiceAdmitsDraft`, …) and frozen
 * (commit „Freeze what every option of the select „Art“ answers"); since
 * then the new facets give the same answers on the view the old address is
 * translated to (`viewOfOldAddress`), apart from the differences listed at
 * `ALLOWED`, each with its reason.
 */
import { describe, expect, it } from 'vitest'
import type { BegutSearchEntry, DraftStation, FederalLaw, LandLaw, OpenVorlage, RisConsultationKind } from '../shared/types'
import {
  type ArtView,
  antragOhneRowsOf,
  antragRowsOf,
  draftFiltersFromQuery,
  draftRowsOf,
  federalLawsOf,
  fullTextAdmitsView,
  ohneUnreadCounts,
  stationTabsFor,
  treatyRowsOf,
  viewAdmitsDraft,
  viewAdmitsLandLaw,
  viewAdmitsMinisterialentwurf,
  viewAdmitsOpenVorlage,
  viewAdmitsSearchHit,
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
  const choice: ArtView = { norm: f.norm, begutachtung: f.begutachtung, weg: f.weg }
  const halves = draftRowsOf(choice)
  const without = withoutDraftRowsOf(choice)
  const lawsShown = new Set(federalLawsOf({ withoutDraft: WITHOUT_DRAFT as never, others: OTHERS as never }, choice).map((l) => l.bgblNumber))
  const reqBund = withoutDraftRequests(choice, { bund: true, landsApply: false, ohneLandsApply: false })
  const reqLaender = withoutDraftRequests(choice, { bund: false, landsApply: true, ohneLandsApply: true })
  return {
    draft: bits(DRAFT_KINDS.map((k) => viewAdmitsDraft(choice, k))),
    me: bits(ME.map((d) => viewAdmitsMinisterialentwurf(choice, d))),
    vorlage: bits(VORLAGE_KINDS.flatMap((k) => CONSULTATIONS.map((c) => viewAdmitsOpenVorlage(choice, c, k)))),
    bundLaw: bits([...WITHOUT_DRAFT, ...OTHERS].map((l) => lawsShown.has(l.bgblNumber))),
    landLaw: bits(LAND_LAWS.map((l) => viewAdmitsLandLaw(choice, l))),
    // The status no longer decides it (18.12.2026): one answer per status, kept so the frozen cells compare.
    antraege: bits(STATUSES.map(() => antragRowsOf(choice, 'initiativantrag'))),
    // The committee's motions as rows (22.12.2026): with „Entwurf" all, and under „Ohne Entwurf".
    ausschussantraege: bits([antragRowsOf(choice, 'ausschussantrag'), antragOhneRowsOf(choice, 'ausschussantrag')]),
    treaties: bits([treatyRowsOf(choice)]),
    halves: bits([halves.me, halves.ris, halves.laender]),
    withoutDraft: bits([without.vorlagen, without.bundLaws, without.landLaws]),
    requests: bits([reqBund.vorlagen, reqBund.bundLaws, reqBund.landLaws, reqLaender.vorlagen, reqLaender.bundLaws, reqLaender.landLaws]),
    fullText: bits([fullTextAdmitsView(choice)]),
    searchHit: bits(SEARCH_ENTRIES.map((e) => viewAdmitsSearchHit(choice, e))),
    stationTabs: bits(stationTabsFor(f.norm, 'bund').map((t) => !!t.disabled)),
    ohneUnread: bits(LAND_LAWS.map((l) => (ohneUnreadCounts(choice, [l]).sbg ?? 0) > 0)),
    gap: STATION_SETS.map((stations) => gapCode(withoutDraftGapDe({ bund: true, status: 'all', stations, view: choice, ministry: '', eu: false }))).join('|'),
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

/**
 * Where the new view answers otherwise than the old option did, and why.
 * Every other answer of every old option is the frozen one.
 */
const ALLOWED: Record<string, Record<string, string>> = {
  /* The default view holds the full set (18.12.2026, maintainer's decision):
   * every Initiativantrag in every state and every treaty, no longer only
   * under their own option or „Stellungnahme möglich". */
  /* An Ausschussantrag is a row in every state since 22.12.2026
   * (`/api/antraege`), so the sentence on the items between their window
   * and their law no longer names it (`withoutDraftGapDe`): the „A" left
   * every gap cell. */
  'Alle Arten': { antraege: '111', treaties: '1', gap: '-|-|V|VB|-' },
  'Alle ohne Entwurf': { gap: '-|-|V|VB|-' },
  /* „Alle Initiativanträge" was the Bund's alone (`artUnavailableBySources`:
   * disabled without the Bund), so no list ever asked it of a Land's law.
   * The route „Initiativantrag" is asked of a Land's law by the route RIS
   * states (a Länder list offers it only under „Ohne Entwurf"): `landLaw`.
   * And an Antrag-borne law is now the Antrag's row (18.12.2026,
   * `joinAntragLaws`): the predicate admits the law (`bundLaw`, the laws'
   * answer asked for: `withoutDraft`), and its row, or a full-text hit on it
   * (`searchHit`, the law hits of kind `antrag`), is the Antrag's. */
  'Alle Initiativanträge': { landLaw: '001001001001001001', withoutDraft: '011', bundLaw: '01000100', searchHit: '00001010000010001000100010000' },
  /* „Ohne Entwurf" that cannot apply now steps back alone (18.12.2026, one
   * value per control): the route stays applied, so the view it falls back
   * to holds the Initiativanträge' laws and no open Vorlage, and those are
   * not asked for. Under the old option the whole choice fell back to
   * „Alle Arten", which holds the Vorlagen. */
  'Initiativanträge ohne Entwurf': { requests: '010001' },
  /* A ticked route claims every Regierungsvorlage, or every committee's
   * motion, so the sentence on those between their window and their law
   * stands under the tab „Alle" too (18.12.2026): otherwise a part would
   * read as the whole. */
  'Regierungsvorlagen ohne Entwurf': { gap: 'V|-|V|V|-' },
  'Ausschussanträge ohne Entwurf': { gap: '-|-|-|-|-' },
}

/*
 * The committee's motions as rows of `/api/antraege` (22.12.2026), a cell
 * the old options never had: as rows with „Entwurf" all (`antragRowsOf`),
 * and under „Ohne Entwurf" by the drafts' proof (`antragOhneRowsOf`).
 * Every other option holds none ('00').
 */
const COMMITTEE_ROWS: Record<string, string> = {
  'Alle Arten': '10',
  'Alle ohne Entwurf': '01',
  'Ausschussanträge ohne Entwurf': '01',
}

describe('the oracle of the old select „Art"', () => {
  it('holds a fixture of every row kind', () => {
    expect(Object.keys(OLD_OPTIONS)).toHaveLength(15)
    expect(Object.values(ORACLE['Alle Arten']!).join('').length).toBeGreaterThan(120)
  })
  for (const [option, query] of Object.entries(OLD_OPTIONS)) {
    it(`answers for „${option}“ exactly as frozen`, () => {
      expect(answersOf(query)).toEqual({ ...ORACLE[option], ...ALLOWED[option], ausschussantraege: COMMITTEE_ROWS[option] ?? '00' })
    })
  }
})
