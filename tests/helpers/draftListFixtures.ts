/**
 * The answers the draft list's nine requests get in its oracle
 * (`tests/draftListOracle.test.ts`): a small data set with every row kind,
 * and a fake server that narrows it the way each endpoint does for the
 * query the list sends. Where the endpoint's filter is a pure module it is
 * the production one (`filterDraftList`, `filterRisConsultations`); the
 * rest (period window, status, Land) is the few lines the handlers apply.
 *
 * The data is invented but shaped on real cases: 123/ME whose text came as
 * an Initiativantrag (1162/A), 2/ME with its stated successor 416/A, a
 * committee's motion, a treaty, Salzburg's „ohne Begutachtung", a Landtag
 * motion that became a law.
 */
import type {
  AntraegeResponse,
  AntragRow,
  DashboardSecondRound,
  DraftChain,
  DraftsResponse,
  DraftSummary,
  FederalLawsOfPeriod,
  LaenderResponse,
  LandAntraegeListResponse,
  LandAntrag,
  LandCode,
  LandConsultationRow,
  LandLaw,
  LandLawsResponse,
  OpenVorlage,
  RisConsultation,
  RisConsultationsResponse,
  StaatsvertraegeResponse,
  TreatyRow,
} from '../../shared/types'
import type { AfterMoving } from '../../shared/utils/antragAfterMoving'
import { LAND_CODES } from '../../shared/utils/laender'
import { gpWindow } from '../../shared/utils/gp'
import { inDateWindow, landPeriodWindow, landtagParts } from '../../shared/utils/periodCalendar'
import { topicCounts } from '../../shared/utils/topics'
import { filterDraftList } from '../../server/utils/parliament/draftList'
import { filterRisConsultations, risStationWants } from '../../server/utils/ris/risList'
import type { ListRequestSet } from '../../shared/utils/draftList/requests'
import type { ListAnswerFunctions } from '../../server/utils/lists/listData'
import { draftSummary, risConsultation } from './builders'

/** What the sources answer in one case of the oracle. */
export const DATA_STATES = ['ok', 'risFailed', 'lawsFailed', 'laenderFailed', 'landUnreadable', 'late', 'degraded'] as const
export type DataState = typeof DATA_STATES[number]

export type Answer = { kind: 'data'; data: unknown } | { kind: 'error' } | { kind: 'pending' }

const CURRENT_GP = 'XXVIII'
const AVAILABLE_GPS = ['XXVIII', 'XXVII', 'XXVI']

/* ---------------- the Ministerialentwürfe ---------------- */

const chain = (over: Partial<DraftChain>): DraftChain => ({ station: 'begutachtung', rvCitation: null, rvDate: null, bgblNumber: null, filingOpen: false, ...over })
const me = (inr: number, over: Partial<DraftSummary>): DraftSummary =>
  draftSummary({ inr, citation: `${inr}/ME`, parliamentUrl: `https://www.parlament.gv.at/gegenstand/XXVIII/ME/${inr}`, ...over })

const ME_XXVIII: DraftSummary[] = [
  me(170, { title: 'Pflegefondsgesetz, Änderung', ministryCode: 'BMSGPK', ministryName: 'Bundesministerium für Soziales, Gesundheit, Pflege und Konsumentenschutz', arrivedAt: '2026-12-02', deadline: '2027-01-08', active: true, statementCount: 12, eu: 'umsetzung', topics: ['Gesundheit und Ernährung'], chain: chain({ station: 'rv', rvCitation: '824 d.B.', rvDate: '2026-12-09', filingOpen: true }) }),
  me(169, { title: 'Klimaschutzgesetz', ministryCode: 'BMLUK', ministryName: 'Bundesministerium für Land- und Forstwirtschaft, Klima- und Umweltschutz, Regionen und Wasserwirtschaft', arrivedAt: '2026-12-10', deadline: '2027-01-20', active: true, statementCount: 3, eu: null, topics: [], chain: chain({}) }),
  me(150, { title: 'Strafprozessordnung, Änderung', ministryCode: 'BMJ', ministryName: 'Bundesministerium für Justiz', arrivedAt: '2026-06-02', deadline: '2026-07-14', statementCount: 88, eu: 'flankierend-vo', topics: ['Recht und Justiz'], chain: chain({ station: 'parlament', rvCitation: '700 d.B.', rvDate: '2026-09-10', decidedAt: '2026-11-20' }) }),
  me(123, { title: 'Einkommensteuergesetz, Änderung', ministryCode: 'BMF', ministryName: 'Bundesministerium für Finanzen', arrivedAt: '2026-04-01', deadline: '2026-05-06', statementCount: 41, eu: null, topics: ['Budget und Finanzen'], chain: chain({ station: 'bgbl', bgblNumber: 'Bundesgesetzblatt I Nr. 80/2026', bgblDate: '2026-07-30', motionCitation: '1162/A', motionClubs: ['NEOS', 'ÖVP', 'SPÖ'] }) }),
  me(91, { title: 'Sicherheitspolizeigesetz, Änderung', ministryCode: 'BMI', ministryName: 'Bundesministerium für Inneres', arrivedAt: '2026-02-10', deadline: '2026-03-24', statementCount: 230 }),
  me(60, { title: 'Kraftfahrgesetz, Änderung', ministryCode: 'BMIMI', ministryName: 'Bundesministerium für Innovation, Mobilität und Infrastruktur', arrivedAt: '2025-11-03', deadline: '2025-12-15', statementCount: 19, eu: 'ueber-umsetzung', topics: ['Verkehr', 'Wirtschaft'], chain: chain({ station: 'bgbl', rvCitation: '400 d.B.', rvDate: '2026-01-20', bgblNumber: 'Bundesgesetzblatt I Nr. 50/2026', bgblDate: '2026-04-02' }) }),
  me(42, { title: 'Bundesfinanzrahmengesetz 2026 bis 2029', ministryCode: 'BMF', ministryName: 'Bundesministerium für Finanzen', arrivedAt: '2025-05-05', deadline: '2025-05-20', statementCount: 7, topics: ['Budget und Finanzen'], chain: chain({ station: 'bgbl', bgblNumber: 'Bundesgesetzblatt I Nr. 30/2025', bgblDate: '2025-06-30', motionCitation: '684 d.B.', motionRoute: 'ausschussantrag', motionCommittee: 'Budgetausschuss' }) }),
  me(2, { title: 'Sozialversicherungs-Anpassungsgesetz', ministryCode: 'BMJ', ministryName: 'Bundesministerium für Justiz', arrivedAt: '2024-11-20', deadline: '2025-01-08', statementCount: 55, eu: null, topics: ['Soziales'], chain: chain({ station: 'bgbl', rvCitation: '80 d.B.', rvDate: '2025-02-01', bgblNumber: 'Bundesgesetzblatt I Nr. 10/2025', bgblDate: '2025-03-15', motionCitation: '416/A', motionClubs: ['NEOS', 'ÖVP', 'SPÖ'] }) }),
]
/* Constructed for the carry-over sentence (`carriedOverFrom`): a draft of
 * the period before whose Frist still runs, read along where the call names
 * no period, as `/api/drafts` does. */
const CARRIED: DraftSummary = me(355, { gp: 'XXVII', citation: '355/ME', title: 'Wohnbauförderungs-Zweckzuschussgesetz', ministryCode: 'BMF', ministryName: 'Bundesministerium für Finanzen', arrivedAt: '2024-10-21', deadline: '2027-01-15', active: true, statementCount: 2, eu: null, topics: ['Wohnen'], chain: chain({}) })
const ME_XXVII: DraftSummary[] = [
  me(300, { gp: 'XXVII', citation: '300/ME', title: 'Erneuerbaren-Ausbau-Gesetz', ministryCode: 'BMK', ministryName: 'Bundesministerium für Klimaschutz', arrivedAt: '2023-03-01', deadline: '2023-04-12', statementCount: 140, eu: 'umsetzung', topics: ['Klima, Umwelt und Energie'], chain: chain({ station: 'bgbl', rvCitation: '2000 d.B.', bgblNumber: 'Bundesgesetzblatt I Nr. 20/2024', bgblDate: '2024-03-01' }) }),
]

function draftsAnswer(query: Record<string, unknown>, state: DataState): DraftsResponse {
  const gp = String(query.gp ?? CURRENT_GP)
  const degraded = state === 'degraded'
  /* Without the station map the rows carry no chain and no topics (`stationsAvailable`). */
  const all = (gp === 'XXVII' ? ME_XXVII : gp === CURRENT_GP ? [...ME_XXVIII, ...(query.gp === undefined ? [CARRIED] : [])] : []).map((d) => (degraded ? { ...d, chain: undefined, topics: undefined, eu: undefined } : d))
  const stations = String(query.station ?? '').split(',').filter(Boolean) as DraftChain['station'][]
  const items = filterDraftList(all, {
    status: (query.status as 'all' | 'open' | 'closed' | undefined) ?? 'all',
    stations,
    ministry: query.ministry as string | undefined,
    q: undefined,
    stationsUsable: !degraded,
    eu: query.eu as 'umsetzung' | undefined,
    euUsable: !degraded,
  })
  const topics = topicCounts(all)
  return {
    items,
    total: items.length,
    gp,
    carriedOverFrom: items.some((d) => d.gp !== gp) ? 'XXVII' : null,
    availableGps: AVAILABLE_GPS,
    ministries: [...new Map(all.map((d) => [d.ministryCode, { code: d.ministryCode, name: d.ministryName }])).values()],
    stationsAvailable: !degraded,
    routesCheckedThrough: degraded ? '2026-12-01' : null,
    euAvailable: !degraded,
    topicsAvailable: !degraded,
    topicOptions: degraded ? [] : topics.options,
    topicsUntagged: degraded ? 0 : topics.untagged,
    chainCoverage: degraded ? 'unknown' : 'linked',
  } as DraftsResponse
}

/* ---------------- the RIS records ---------------- */

const RIS: RisConsultation[] = [
  risConsultation({ id: 'BEGUT_G1', kind: 'gesetz', title: 'Bundesgesetz über die Digitalisierung der Verwaltung', ministryCode: 'BKA', ministryName: 'Bundeskanzleramt', startedAt: '2026-12-01', deadline: '2027-01-05', active: true, eu: 'umsetzung', risUrl: 'https://www.ris.bka.gv.at/Dokument.wxe?Abfrage=Begut&Dokumentnummer=BEGUT_G1' }),
  risConsultation({ id: 'BEGUT_V1', kind: 'verordnung', title: 'Änderung der Gerichtsgebührenverordnung', ministryCode: 'BMJ', ministryName: 'Bundesministerium für Justiz', startedAt: '2026-11-25', deadline: '2026-12-30', active: true, eu: null, risUrl: 'https://www.ris.bka.gv.at/Dokument.wxe?Abfrage=Begut&Dokumentnummer=BEGUT_V1' }),
  risConsultation({ id: 'BEGUT_V2', kind: 'verordnung', title: 'Änderung der Druckgeräteaufstellungsverordnung – DGAV', startedAt: '2026-09-08', deadline: '2026-10-19', active: false, eu: null, outcome: { state: 'kundgemacht', nummer: 'BGBl. II Nr. 250/2026', datum: '2026-11-30', url: 'https://www.ris.bka.gv.at/eli/bgbl/II/2026/250', days: 42 }, risUrl: 'https://www.ris.bka.gv.at/Dokument.wxe?Abfrage=Begut&Dokumentnummer=BEGUT_V2' }),
  risConsultation({ id: 'BEGUT_U1', kind: 'unbestimmt', title: 'Richtlinien für die Förderung der Nahversorgung', ministryCode: 'BMLUK', ministryName: 'Bundesministerium für Land- und Forstwirtschaft, Klima- und Umweltschutz, Regionen und Wasserwirtschaft', startedAt: '2026-05-04', deadline: '2026-06-01', active: false, eu: null, risUrl: 'https://www.ris.bka.gv.at/Dokument.wxe?Abfrage=Begut&Dokumentnummer=BEGUT_U1' }),
  risConsultation({ id: 'BEGUT_V3', kind: 'verordnung', title: 'Waffengesetz-Durchführungsverordnung, Änderung', ministryCode: 'BMI', ministryName: 'Bundesministerium für Inneres', startedAt: '2025-03-03', deadline: '2025-04-01', active: false, eu: 'flankierend-rl', outcome: { state: 'keine', nummer: null, datum: null, url: null, days: null }, risUrl: 'https://www.ris.bka.gv.at/Dokument.wxe?Abfrage=Begut&Dokumentnummer=BEGUT_V3' }),
]

function risAnswer(query: Record<string, unknown>, state: DataState): RisConsultationsResponse {
  const gp = String(query.gp ?? CURRENT_GP)
  const degraded = state === 'degraded'
  const all = (gp === CURRENT_GP ? RIS : []).map((r) => (degraded ? { ...r, eu: undefined } : r))
  const stations = String(query.station ?? '').split(',').filter(Boolean) as DraftChain['station'][]
  const items = filterRisConsultations(all, {
    wants: risStationWants(stations),
    status: (query.status as 'all' | 'open' | 'closed') ?? 'all',
    art: query.art as RisConsultation['kind'] | undefined,
    ministry: query.ministry as string | undefined,
    q: undefined,
    outcomes: Object.fromEntries(all.map((r) => [r.id, r.outcome])),
    eu: query.eu as 'umsetzung' | undefined,
    euUsable: !degraded,
    ministryTokens: [],
  } as Parameters<typeof filterRisConsultations>[1])
  return {
    items,
    total: items.length,
    gpTotal: all.length,
    gp,
    euAvailable: !degraded,
    carriedOverFrom: null,
    carriedOverIds: [],
    availableGps: AVAILABLE_GPS,
    ministries: [...new Map(all.map((r) => [r.ministryCode, { code: r.ministryCode, name: r.ministryName }])).values()],
    withGegenstand: 0,
    undecided: 0,
  }
}

/* ---------------- the Länder ---------------- */

/** The window an answer for the Länder covers: a GP's, or a Land's own period's. */
function windowOf(query: Record<string, unknown>) {
  const landtag = landtagParts(query.landtag as string | undefined)
  if (landtag) return landPeriodWindow(landtag.land, landtag.id)
  return gpWindow(String(query.gp ?? CURRENT_GP))
}
const spanFields = (query: Record<string, unknown>) =>
  query.landtag ? { gp: '', landtag: String(query.landtag) } : { gp: String(query.gp ?? CURRENT_GP) }

const landDraft = (land: LandCode, n: number, over: Partial<LandConsultationRow>): LandConsultationRow => ({
  id: `${land}-${n}`,
  land,
  kind: 'gesetz',
  title: `Entwurf ${n}`,
  startedAt: '2026-01-01',
  deadline: '2026-02-01',
  url: `https://www.example.invalid/${land}/${n}`,
  documents: [],
  active: false,
  stage: null,
  eu: null,
  path: `/laender/${land}/entwurf/${land}-${n}`,
  ...over,
})
const LAND_DRAFTS: LandConsultationRow[] = [
  landDraft('sbg', 1, { title: 'Salzburger Raumordnungsgesetz, Änderung', startedAt: '2026-12-01', deadline: '2027-01-10', active: true, eu: 'umsetzung' }),
  landDraft('sbg', 2, { kind: 'verordnung', title: 'Salzburger Bauordnungsverordnung', startedAt: '2026-06-01', deadline: '2026-07-01', stage: { station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 103/2026', date: '2026-11-12' } }),
  landDraft('sbg', 3, { title: 'Salzburger Jagdgesetz, Änderung', startedAt: '2025-09-01', deadline: '2025-10-15', stage: 'unknown' }),
  landDraft('sbg', 4, { title: 'Salzburger Tourismusgesetz, Änderung', startedAt: '2023-03-01', deadline: '2023-04-15', stage: { station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 12/2024', date: '2024-02-01' } }),
  landDraft('w', 1, { title: 'Wiener Klimagesetz', startedAt: '2026-11-20', deadline: '2026-12-31', active: true, eu: null }),
  landDraft('w', 2, { title: 'Wiener Mindestsicherungsgesetz, Änderung', startedAt: '2026-03-01', deadline: '2026-04-01', stage: { station: 'parlament', label: 'Im Landtag beschlossen', detail: null, date: '2026-06-25' } }),
  landDraft('stmk', 1, { kind: 'verordnung', title: 'Steiermärkische Jagdzeitenverordnung', startedAt: '2026-04-10', deadline: '2026-05-10', stage: { station: 'rv', label: 'Regierungsvorlage', detail: null, date: '2026-07-01' } }),
  landDraft('ooe', 1, { title: 'Oö. Kinderbildungs- und -betreuungsgesetz, Änderung', startedAt: '2026-12-05', deadline: '2027-01-16', active: true, eu: 'ueber-umsetzung' }),
  landDraft('t', 1, { title: 'Tiroler Grundverkehrsgesetz, Änderung', startedAt: '2025-01-15', deadline: '2025-02-28' }),
]

/** The Länder whose sources fail in `landUnreadable`: Salzburg (so its own list holds nothing readable) and Wien. */
const UNREADABLE: Partial<Record<LandCode, 'unavailable' | 'unreadable'>> = { sbg: 'unreadable', w: 'unavailable' }
/* And Niederösterreich's laws alone, its drafts answering (`unreadableLandLaws`). */
const UNREADABLE_LAWS: Partial<Record<LandCode, 'unavailable' | 'unreadable'>> = { ...UNREADABLE, noe: 'unavailable' }

function laenderAnswer(query: Record<string, unknown>, state: DataState): LaenderResponse {
  const w = windowOf(query)
  const status = (query.status as string | undefined) ?? 'all'
  const broken = state === 'landUnreadable' ? UNREADABLE : {}
  const items = LAND_DRAFTS
    .filter((d) => !broken[d.land])
    .filter((d) => !!w && inDateWindow(d.startedAt, w))
    .filter((d) => status === 'all' || (status === 'open') === d.active)
    .map((d) => (state === 'degraded' ? { ...d, eu: undefined } : d))
  return {
    items,
    sources: LAND_CODES.map((land) => ({ land, state: broken[land] ?? 'ok', listUrl: `https://www.example.invalid/${land}` })),
    ...spanFields(query),
    availableGps: AVAILABLE_GPS,
    undated: {},
    ...(state === 'degraded' ? {} : { euAvailable: true }),
  }
}

const landLaw = (land: LandCode, number: number, over: Partial<LandLaw>): LandLaw => ({
  land,
  nr: `LGBl. Nr. ${number}/2026`,
  year: 2026,
  number,
  typ: 'Landesgesetz',
  title: `Landesgesetz ${number}`,
  shortTitle: null,
  date: '2026-06-01',
  decidedAt: null,
  url: `https://www.ris.bka.gv.at/eli/lgbl/${land}/2026/${number}`,
  route: null,
  begutachtung: { kind: 'silent', reason: 'unsupported' },
  registerCovers: null,
  ...over,
})
const LAND_LAWS: LandLaw[] = [
  landLaw('sbg', 103, { title: 'Salzburger Bauordnung, Änderung', date: '2026-11-12', route: { kind: 'vorlage', number: '45', url: null }, begutachtung: { kind: 'consulted', by: 'draft' }, registerCovers: true }),
  landLaw('sbg', 90, { title: 'Salzburger Landesbeamtengesetz, Änderung', shortTitle: 'L-BG-Novelle', date: '2026-10-01', route: { kind: 'antrag', number: '120', url: null }, begutachtung: { kind: 'none' }, registerCovers: true }),
  landLaw('sbg', 50, { title: 'Salzburger Veranstaltungsgesetz, Änderung', date: '2026-05-01', begutachtung: { kind: 'silent', reason: 'unread' }, registerCovers: true }),
  landLaw('sbg', 77, { title: 'Salzburger Sozialhilfegesetz, Änderung', date: '2026-08-01', route: { kind: 'vorlage', number: '60', url: null }, begutachtung: { kind: 'none' }, registerCovers: true }),
  landLaw('sbg', 10, { year: 2024, nr: 'LGBl. Nr. 10/2024', title: 'Salzburger Landtagswahlordnung, Änderung', date: '2024-03-01', begutachtung: { kind: 'none' }, registerCovers: false }),
  landLaw('w', 40, { title: 'Wiener Gebrauchsabgabegesetz, Änderung', date: '2026-07-01', route: { kind: 'antrag', number: null, url: null } }),
  landLaw('stmk', 70, { title: 'Steiermärkisches Baugesetz, Änderung', date: '2026-09-15', route: { kind: 'vorlage', number: null, url: null }, registerCovers: true }),
  landLaw('noe', 20, { title: 'NÖ Jagdgesetz, Änderung', date: '2026-02-01', registerCovers: false }),
]

function landLawsAnswer(query: Record<string, unknown>, state: DataState): LandLawsResponse {
  const w = windowOf(query)
  const broken = state === 'landUnreadable' ? UNREADABLE_LAWS : {}
  return {
    ...spanFields(query),
    items: LAND_LAWS.filter((l) => !broken[l.land]).filter((l) => !!w && inDateWindow(l.date, w)),
    sources: LAND_CODES.map((land) => ({
      land,
      state: broken[land] ? 'unavailable' : 'ok',
      registerCoversFrom: land === 'sbg' ? '2025-01-01' : null,
      ...(land === 'sbg' ? { statements: state === 'degraded' ? 'pending' : 'complete' } : {}),
    })),
    tally: {},
  } as LandLawsResponse
}

const landAntrag = (land: LandCode, id: string, over: Partial<LandAntrag>): LandAntrag => ({
  land,
  id,
  number: id,
  period: '17',
  title: `Antrag ${id}`,
  date: '2026-03-01',
  clubs: ['ÖVP', 'FPÖ'],
  state: 'open',
  stateLabel: 'eingebracht',
  stateDate: '2026-03-01',
  committee: null,
  url: `https://www.example.invalid/${land}/antrag/${id}`,
  lgbl: null,
  ...over,
})
const LAND_ANTRAEGE: LandAntrag[] = [
  landAntrag('sbg', '510', { title: 'Antrag betreffend ein Gesetz über die Förderung des Ehrenamts', date: '2026-10-15', stateDate: '2026-10-15' }),
  landAntrag('sbg', '120', { title: 'Antrag betreffend ein Gesetz, mit dem das Landesbeamtengesetz geändert wird', date: '2026-04-01', state: 'promulgated', stateLabel: 'kundgemacht', stateDate: '2026-10-01', lgbl: { number: 90, year: 2026 } }),
  landAntrag('w', '1409', { title: 'Antrag betreffend Änderung der Wiener Stadtverfassung', clubs: ['GRÜNE'], date: '2026-05-01', state: 'committee', stateLabel: 'Ausschuss', stateDate: '2026-06-12', committee: 'Ausschuss für Verfassung' }),
  landAntrag('w', '1410', { title: 'Antrag betreffend ein Gesetz über den Lärmschutz', clubs: null, date: '2026-02-01', state: 'rejected', stateLabel: 'abgelehnt', stateDate: '2026-04-01' }),
  landAntrag('stmk', '2201', { title: 'Antrag betreffend Änderung des Steiermärkischen Tourismusgesetzes', clubs: ['KPÖ'], date: '2026-09-01', state: 'decided', stateLabel: 'beschlossen', stateDate: '2026-11-18' }),
]
const NOT_FOLLOWED: readonly LandCode[] = ['ktn', 't']

function landAntraegeAnswer(query: Record<string, unknown>, state: DataState): LandAntraegeListResponse {
  const w = windowOf(query)
  const lands = String(query.land ?? '').split(',').filter(Boolean) as LandCode[]
  const broken = state === 'landUnreadable' ? UNREADABLE : {}
  return {
    ...spanFields(query),
    sources: lands.map((land) => ({
      land,
      state: NOT_FOLLOWED.includes(land) ? 'notFollowed' : broken[land] ?? (state === 'degraded' && land === 'stmk' ? 'pending' : 'ok'),
      items: broken[land] || NOT_FOLLOWED.includes(land) ? [] : LAND_ANTRAEGE.filter((a) => a.land === land && !!w && inDateWindow(a.date, w)),
    })),
    joins: { sbg: { 120: { law: { year: 2026, number: 90 }, draftId: null, by: 'register' } } },
    ...(state === 'degraded' ? { reasons: { bgld: [{ kind: 'beforeFloor', from: '2025-02-06' }] } } : {}),
  } as LandAntraegeListResponse
}

/* ---------------- the Bund beyond the drafts ---------------- */

const vorlage = (citation: string, over: Partial<OpenVorlage>): OpenVorlage => ({
  kind: 'regierungsvorlage',
  citation,
  title: `Vorlage ${citation}`,
  date: '2026-11-01',
  parliamentUrl: `https://www.parlament.gv.at/gegenstand/XXVIII/I/${parseInt(citation, 10)}`,
  statementCount: 0,
  station: 'rv',
  consultation: { kind: 'none' },
  ...over,
})
const OPEN_VORLAGEN: OpenVorlage[] = [
  vorlage('830 d.B.', { title: 'Arbeitslosenversicherungsgesetz, Änderung', date: '2026-12-03', statementCount: 4, topics: ['Arbeit', 'Soziales'] }),
  vorlage('824 d.B.', { title: 'Pflegefondsgesetz, Änderung', date: '2026-12-09', consultation: { kind: 'draft', gp: 'XXVIII', inr: 170 }, topics: ['Gesundheit und Ernährung'] }),
  vorlage('850 d.B.', { kind: 'ausschussantrag', committee: 'Budgetausschuss', title: 'Bundeshaushaltsgesetz, Änderung', date: '2026-12-11', station: 'parlament', consultation: { kind: 'committee' }, topics: [] }),
  vorlage('815 d.B.', { title: 'Bundesministeriengesetz, Änderung', date: '2026-10-20', station: 'parlament', consultation: { kind: 'unknown' } }),
  vorlage('31/BR', { kind: 'bundesratsantrag', title: 'Bundes-Verfassungsgesetz, Änderung (Bundesrat)', date: '2026-11-15', station: 'parlament', statementCount: null, consultation: { kind: 'none' }, topics: ['Parlament und Demokratie'] }),
]

function secondRoundAnswer(state: DataState): DashboardSecondRound {
  return { gp: CURRENT_GP, items: OPEN_VORLAGEN, unread: state === 'degraded' ? 2 : 0 }
}

const lawItem = (kind: 'rv' | 'antrag' | 'ausschussantrag' | 'bundesratsantrag', gp: string, inr: number, citation: string, extra: { committee?: string } = {}) =>
  ({ kind, gp, inr, citation, parliamentUrl: `https://www.parlament.gv.at/gegenstand/${gp}/I/${inr}`, ...extra })
const FEDERAL_LAWS: Record<string, Pick<FederalLawsOfPeriod, 'withoutDraft' | 'others'>> = {
  XXVIII: {
    withoutDraft: [
      { bgblNumber: 'BGBl. I Nr. 100/2026', bgblDate: '2026-10-30', item: lawItem('rv', 'XXVIII', 600, '600 d.B.'), title: 'Abgabenänderungsgesetz 2026', decidedAt: '2026-10-15', consultation: 'none', committee: null },
      { bgblNumber: 'BGBl. I Nr. 101/2026', bgblDate: '2026-11-05', item: lawItem('antrag', 'XXVIII', 1200, '1200/A'), title: 'ORF-Gesetz, Änderung', decidedAt: '2026-10-22', consultation: 'none', committee: null },
      { bgblNumber: 'BGBl. I Nr. 102/2026', bgblDate: '2026-11-20', item: lawItem('ausschussantrag', 'XXVIII', 750, '750 d.B.', { committee: 'Verfassungsausschuss' }), title: 'Parteiengesetz, Änderung', decidedAt: '2026-11-12', consultation: 'committee', committee: { committee: 'Verfassungsausschuss', date: '2026-10-01', invited: 12 } },
      { bgblNumber: 'BGBl. I Nr. 103/2026', bgblDate: '2026-12-01', item: lawItem('bundesratsantrag', 'XXVIII', 31, '31/BR'), title: 'Bundesrat-Geschäftsordnungsgesetz', decidedAt: '2026-11-19', consultation: 'none', committee: null },
    ],
    others: [
      { bgblNumber: 'BGBl. I Nr. 104/2026', bgblDate: '2026-12-10', item: lawItem('rv', 'XXVIII', 650, '650 d.B.'), title: 'Bundesfinanzgesetz 2027', decidedAt: '2026-11-25', consultation: 'exempt', committee: null },
      { bgblNumber: 'BGBl. I Nr. 105/2026', bgblDate: '2026-09-01', item: lawItem('antrag', 'XXVIII', 1210, '1210/A'), title: 'Tierschutzgesetz, Änderung', decidedAt: '2026-07-09', consultation: 'unknown', committee: null },
    ],
  },
  XXVII: {
    withoutDraft: [
      { bgblNumber: 'BGBl. I Nr. 5/2024', bgblDate: '2024-01-15', item: lawItem('antrag', 'XXVII', 3734, '3734/A'), title: 'Dienstrechts-Novelle 2023', decidedAt: '2023-12-14', consultation: 'none', committee: null },
    ],
    others: [],
  },
}

/* Where the laws' source begins: within GP XXVII, so that period's list says which laws it lacks (`lawsReachNoteDe`). */
const LAWS_COVER_FROM = '2020-01-01'

function lawsAnswer(query: Record<string, unknown>, state: DataState): FederalLawsOfPeriod {
  const gp = String(query.gp ?? CURRENT_GP)
  if (state === 'degraded') return { gp, available: false, gap: 'unread', coversFrom: LAWS_COVER_FROM, withoutDraft: [], others: [] }
  const laws = FEDERAL_LAWS[gp] ?? { withoutDraft: [], others: [] }
  return { gp, available: true, gap: null, coversFrom: LAWS_COVER_FROM, ...laws }
}

const compared = (inserted: number, changed: number): AfterMoving => ({
  kind: 'compared', to: 'bgbl', unitsMoved: 4, unitsNow: 4 + inserted, inserted, changed, editorial: 0, removed: 0, lawsDropped: 0, lawsAdded: 0, insertedBy: { ausschuss: inserted, plenum: 0 }, unit: 'paragraph',
})
const antrag = (gp: string, inr: number, over: Partial<AntragRow>): AntragRow => ({
  kind: 'initiativantrag',
  gp,
  inr,
  citation: `${inr}/A`,
  title: `Antrag ${inr}/A`,
  moverClubs: ['NEOS', 'ÖVP', 'SPÖ'],
  date: '2026-06-01',
  parliamentUrl: `https://www.parlament.gv.at/gegenstand/${gp}/A/${inr}`,
  state: 'open',
  bgbl: null,
  mergedWith: null,
  statementCount: 0,
  statementCountState: 'ok',
  ...over,
})
const ANTRAEGE: Record<string, AntragRow[]> = {
  XXVIII: [
    antrag('XXVIII', 1162, { title: 'Einkommensteuergesetz, Änderung', date: '2026-05-20', state: 'promulgated', bgbl: { number: 'BGBl. I Nr. 80/2026', date: '2026-07-30' } }),
    antrag('XXVIII', 416, { title: 'Sozialversicherungs-Anpassungsgesetz', date: '2025-03-01', state: 'promulgated', bgbl: { number: 'BGBl. I Nr. 10/2025', date: '2025-03-15' } }),
    antrag('XXVIII', 1200, { title: 'ORF-Gesetz, Änderung (ÖVP, SPÖ, NEOS)', date: '2026-09-24', state: 'promulgated', bgbl: { number: 'BGBl. I Nr. 101/2026', date: '2026-11-05' }, topics: ['Medien'], afterMoving: compared(3, 1) }),
    antrag('XXVIII', 1210, { title: 'Tierschutzgesetz, Änderung (FPÖ)', moverClubs: ['FPÖ'], date: '2026-05-05', state: 'promulgated', bgbl: { number: 'BGBl. I Nr. 105/2026', date: '2026-09-01' }, afterMoving: compared(0, 2) }),
    antrag('XXVIII', 1300, { title: 'Klimaschutzgesetz (GRÜNE)', moverClubs: ['GRÜNE'], date: '2026-11-26', state: 'open', topics: ['Klima, Umwelt und Energie'], statementCount: 4 }),
    antrag('XXVIII', 1301, { title: 'Asylgesetz, Änderung (FPÖ)', moverClubs: ['FPÖ'], date: '2026-12-04', state: 'open', topics: [] }),
    antrag('XXVIII', 1302, { title: 'Mietrechtsgesetz, Änderung', moverClubs: null, date: '2026-04-15', state: 'rejected', topics: ['Wohnen'] }),
    antrag('XXVIII', 1303, { title: 'Gebührengesetz, Änderung (ÖVP, SPÖ, NEOS)', date: '2026-10-01', state: 'decided', afterMoving: compared(0, 0) }),
    antrag('XXVIII', 1304, { title: 'Schulunterrichtsgesetz, Änderung (GRÜNE)', moverClubs: ['GRÜNE'], date: '2026-03-10', state: 'withdrawn', topics: ['Bildung'] }),
    /* A committee's motion, a row in every state since 22.12.2026 (main), joined to its law above. */
    antrag('XXVIII', 750, { kind: 'ausschussantrag', citation: '750 d.B.', title: 'Parteiengesetz, Änderung', moverClubs: null, committee: 'Verfassungsausschuss', parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/750', date: '2026-09-15', state: 'promulgated', bgbl: { number: 'BGBl. I Nr. 102/2026', date: '2026-11-20' }, afterMoving: compared(2, 0) }),
    antrag('XXVIII', 1305, { title: 'Glücksspielgesetz, Änderung (ÖVP, SPÖ)', moverClubs: ['ÖVP', 'SPÖ'], date: '2026-11-05', state: 'decided', afterMoving: { kind: 'noLaterText' } }),
  ],
  XXVII: [
    antrag('XXVII', 3734, { title: 'Dienstrechts-Novelle 2023 (ÖVP, GRÜNE)', moverClubs: ['GRÜNE', 'ÖVP'], date: '2023-11-15', state: 'promulgated', bgbl: { number: 'BGBl. I Nr. 5/2024', date: '2024-01-15' }, afterMoving: compared(183, 0) }),
  ],
}

function antraegeAnswer(query: Record<string, unknown>, state: DataState): AntraegeResponse {
  const gp = String(query.gp ?? CURRENT_GP)
  return {
    gp,
    running: gp === CURRENT_GP,
    items: ANTRAEGE[gp] ?? [],
    bgblUnread: state === 'degraded',
    coversFrom: '2024-10-24',
    statementCounts: state === 'degraded' ? 'failed' : 'ok',
    afterMovingMeasured: '2026-12-18',
    committeeMotionsUnread: false,
  }
}

const treaty = (inr: number, over: Partial<TreatyRow>): TreatyRow => ({
  gp: CURRENT_GP,
  inr,
  citation: `${inr} d.B.`,
  title: `Staatsvertrag ${inr} d.B.`,
  date: '2026-03-01',
  parliamentUrl: `https://www.parlament.gv.at/gegenstand/XXVIII/I/${inr}`,
  treatyKind: 'staatsvertrag',
  state: 'pending',
  bgbl: null,
  ...over,
})
const TREATIES: TreatyRow[] = [
  treaty(810, { title: 'Abkommen zwischen der Republik Österreich und der Schweiz über Grenzgewässer', date: '2026-11-10' }),
  treaty(620, { title: 'Doppelbesteuerungsabkommen mit Brasilien', date: '2026-04-20', state: 'approved' }),
  treaty(550, { title: 'Vereinbarung gemäß Art. 15a B-VG über die Elementarpädagogik', treatyKind: 'vereinbarung-15a', date: '2025-12-01', state: 'promulgated', bgbl: { number: 'BGBl. I Nr. 60/2026', date: '2026-05-10' } }),
]

function treatiesAnswer(query: Record<string, unknown>, state: DataState): StaatsvertraegeResponse {
  const gp = String(query.gp ?? CURRENT_GP)
  return { gp, running: gp === CURRENT_GP, items: gp === CURRENT_GP ? TREATIES : [], bgblUnread: state === 'degraded', coversFrom: '2024-10-24' }
}

/* ---------------- the fake server ---------------- */

/**
 * What `url` with `query` answers in `state`. `lead`: the request that
 * carries the page (`useDraftHalves`' lead half), which answers in `late`
 * while everything else stays on its way.
 */
export function answerOf(url: string, query: Record<string, unknown>, state: DataState, lead: string | null): Answer {
  if (state === 'late' && url !== lead) return { kind: 'pending' }
  if (state === 'risFailed' && url === '/api/ris-drafts') return { kind: 'error' }
  if (state === 'lawsFailed' && (url === '/api/bundesgesetze' || url === '/api/laender/gesetze')) return { kind: 'error' }
  if (state === 'laenderFailed' && url === '/api/laender') return { kind: 'error' }
  const data = ({
    '/api/drafts': () => draftsAnswer(query, state),
    '/api/ris-drafts': () => risAnswer(query, state),
    '/api/laender': () => laenderAnswer(query, state),
    '/api/laender/gesetze': () => landLawsAnswer(query, state),
    '/api/laender/antraege': () => landAntraegeAnswer(query, state),
    '/api/dashboard/zweite-runde': () => secondRoundAnswer(state),
    '/api/bundesgesetze': () => lawsAnswer(query, state),
    '/api/antraege': () => antraegeAnswer(query, state),
    '/api/staatsvertraege': () => treatiesAnswer(query, state),
  } as Record<string, () => unknown>)[url]
  if (!data) throw new Error(`draftListFixtures: no answer for ${url}`)
  return { kind: 'data', data: data() }
}

/** The URL of each of the list's nine requests, by its name in `listRequestsOf`. */
export const LIST_REQUEST_URLS: Record<keyof ListRequestSet, string> = {
  drafts: '/api/drafts',
  ris: '/api/ris-drafts',
  laender: '/api/laender',
  vorlagen: '/api/dashboard/zweite-runde',
  bundLaws: '/api/bundesgesetze',
  landLaws: '/api/laender/gesetze',
  landAntraege: '/api/laender/antraege',
  antraege: '/api/antraege',
  treaties: '/api/staatsvertraege',
}

/**
 * The endpoints' functions as `listDataFor` takes them (`LIST_ANSWERS`),
 * answered by this fake server in `state`: an error rejects, a pending
 * answer never settles (the budget then fails it).
 */
export function oracleAnswers(state: DataState): ListAnswerFunctions {
  return Object.fromEntries((Object.keys(LIST_REQUEST_URLS) as (keyof ListRequestSet)[]).map((name) => [name, (query: Record<string, unknown>) => {
    const a = answerOf(LIST_REQUEST_URLS[name], JSON.parse(JSON.stringify(query)) as Record<string, unknown>, state, null)
    if (a.kind === 'data') return Promise.resolve(structuredClone(a.data))
    if (a.kind === 'error') return Promise.reject(new Error('upstream'))
    return new Promise(() => {})
  }])) as unknown as ListAnswerFunctions
}
