/**
 * Which rows of the corpus lists a filter state admits, and which of the
 * list's controls stand under it: the row predicates (`viewAdmits…`,
 * `…StandsIn`, `…RowsOf`), the joins and stations of the rows, and what
 * becomes of a choice a source cannot answer.
 *
 * Pure and shared, so the server's feed reads a list as the page does
 * (`app/composables/useDraftList.ts`).
 */
import type { AntragRow, AntragState, BegutSearchEntry, DraftChain, DraftsResponse, DraftStation, DraftStatus, DraftSummary, FederalLaw, FederalLawsGap, FederalLawsOfPeriod, LandLawSource, OpenVorlage, RisConsultation, RisConsultationKind, RisConsultationsResponse, TreatyState } from '../../types'
import type { AfterMovingFilter } from '../antragAfterMoving'
import { antragKindOfLaw, antragRowKey, type DraftListRow } from '../draftOrder'
import { draftMinistryCodes, type StationLevel } from '../draftStations'
import { antragPathsCover, antragRouteCitation, committeeRouteCitation, motionRouteCitation } from '../motionPath'
import { searchDrafts, searchRis } from '../searchHaystack'
import { antragAfterMovingAdmits } from './afterMoving'
import { FACETS_DE, type SortKey } from './filters'
import type { MoverFilter } from './movers'
import { ANTRAG_ROUTE_UNAVAILABLE, type AntragDraftsKnown, begutachtungGapReason, begutachtungGapShort, COMMITTEE_ROUTE_UNAVAILABLE, routeOptionsDe, type RowKinds } from './notes'
import { afterMovingApplyTo, ALL_ARTS, antragOhneRowsOf, antragRowsOf, type ArtView, type BegutachtungFilter, coherentAfterMoving, coherentMovers, coherentView, draftsStand, isLawNorm, kindsAdmit, type NormFilter, type RouteFilter, ROUTES, sameView, viewAdmitsBundLaw, viewAdmitsOpenVorlage } from './view'

export function rowTotal(k: RowKinds): number {
  return k.drafts + k.motions + k.vorlagen + k.treaties + k.laws
}

/**
 * The Bund halves under the search term — filtered here, not upstream, since
 * 12.11.2026.
 *
 * Until then `q` went to both endpoints: every settled term re-fetched both
 * halves and faded the list while it waited, while the Länder rows, the open
 * Vorlagen and the laws were filtered on the page at once — one search, two
 * code paths, two latencies. The halves now come unsearched and every row
 * kind is searched here, with the predicates the endpoints use
 * (`shared/utils/searchHaystack.ts`), so the same term finds the same rows.
 *
 * What the endpoints computed AFTER their filter has to be computed after
 * this one: the rows and their count (the count line, the placeholder) and
 * `carriedOverFrom` — a sentence about rows of the period before must not
 * stand when the term removed them all. What they compute before any filter
 * stays theirs: the Ressort and period menus, `stationsAvailable`,
 * `euAvailable`, `chainCoverage`. The order is untouched — a filter keeps
 * it, and the page sorts the merged rows anyway.
 *
 * `null` for a half that is not there.
 */
export function searchBundHalves(
  me: Pick<DraftsResponse, 'items' | 'gp'> | null | undefined,
  ris: Pick<RisConsultationsResponse, 'items' | 'ministries' | 'carriedOverFrom' | 'carriedOverIds'> | null | undefined,
  q: string,
): { me: DraftSummary[] | null; ris: RisConsultation[] | null; carriedOverFrom: string | null } {
  const meItems = me ? searchDrafts(me.items, q) : null
  const risItems = ris ? searchRis(ris.items, q, ris.ministries) : null
  const carried = new Set(ris?.carriedOverIds ?? [])
  const meCarried = me ? (meItems!.find((item) => item.gp !== me.gp)?.gp ?? null) : null
  const risCarried = ris?.carriedOverFrom && risItems!.some((item) => carried.has(item.id)) ? ris.carriedOverFrom : null
  return { me: meItems, ris: risItems, carriedOverFrom: meCarried ?? risCarried }
}

/* ------------------------------------------------------------------ *
 * The row predicates that need more than the view: the view's own ones
 * and its coherence rules are in `view.ts`, which `filters.ts` and
 * `notes.ts` import without importing this module
 * ------------------------------------------------------------------ */

/**
 * A RIS record or a Land's draft, by its kind: a ministry's or a
 * Landesregierung's draft, so of the kind „Ministerien"; `andere` is the RIS
 * kind `unbestimmt`. A Ministerium narrows the RIS half upstream.
 */
export function viewAdmitsDraft(v: ArtView, kind: RisConsultationKind): boolean {
  if ((v.weg.length && !v.weg.includes('ministerien')) || !draftsStand(v)) return false
  if (v.norm === '') return true
  if (v.norm === 'andere') return kind === 'unbestimmt'
  return v.norm === kind
}

type MeRoutes = Pick<DraftSummary, 'active'> & Partial<Pick<DraftSummary, 'ministryCode' | 'coMinistries'>> & { chain?: Pick<DraftChain, 'motionCitation' | 'motionRoute' | 'rvCitation' | 'motionClubs'> | null }

/**
 * The kinds a Ministerialentwurf's row stands under: „Ministerien" always
 * (it is a ministry's draft, whatever became of it), and the motion its
 * text came as, by the row's own words — „Klubs" for an Initiativantrag
 * (`antragRouteCitation`), „Ausschüsse" for a committee's motion
 * (`committeeRouteCitation`).
 */
export function routesOfMinisterialentwurf(d: MeRoutes): RouteFilter[] {
  return [
    'ministerien',
    ...(antragRouteCitation(d) !== null ? ['klubs' as const] : []),
    ...(committeeRouteCitation(d) !== null ? ['ausschuesse' as const] : []),
  ]
}

/**
 * A Ministerialentwurf: a law draft, so under the law norms and „Entwurf"
 * all or `mit`; with kinds ticked where one of its own is and that kind's
 * value admits it (`kindsAdmit`): a Ministerium among its ministries, or
 * the Klub set of the Antrag its text came as (`DraftChain.motionClubs`,
 * never where they are not known).
 */
export function viewAdmitsMinisterialentwurf(v: ArtView, d: MeRoutes, movers = '', ministry = ''): boolean {
  if (!isLawNorm(v.norm) || !draftsStand(v)) return false
  const ministries = d.ministryCode !== undefined ? draftMinistryCodes({ ministryCode: d.ministryCode, coMinistries: d.coMinistries ?? [] }) : []
  return kindsAdmit(v, routesOfMinisterialentwurf(d), { ministries, clubs: d.chain?.motionClubs ?? null }, { ministry, movers })
}

/**
 * Whether a row stands under the chosen value: under „alle" every row, under
 * a value only an Initiativantrag's row whose fact answers it — one that
 * became a law included, being the Antrag's row. Every other row kind lacks
 * the property, and a row that lacks a property matches no chosen value of
 * it (`docs/decisions/lists.md`), so it goes; so does an Antrag the file
 * holds no comparison for, which `afterMovingGapNotes` counts instead.
 */
export function afterMovingAdmitsRow(value: AfterMovingFilter, row: DraftListRow): boolean {
  if (!rowKindsStanding(value).has(row.kind)) return false
  return !value || (row.kind === 'antrag' && antragAfterMovingAdmits(value, row.antrag))
}

/** A kind of the list's rows (`DraftListRow`). */
export type ListRowKind = DraftListRow['kind']
/* Every kind, as a record so that a kind added to `DraftListRow` must be named here. */
const ROW_KIND: Record<ListRowKind, true> = { me: true, ris: true, vorlage: true, land: true, law: true, antrag: true, treaty: true, landAntrag: true }
const EVERY_ROW_KIND: ReadonlySet<ListRowKind> = new Set(Object.keys(ROW_KIND) as ListRowKind[])
const ANTRAG_ROWS: ReadonlySet<ListRowKind> = new Set<ListRowKind>(['antrag'])

/**
 * The kinds of row the chosen values leave standing at all: under a value
 * of „Gesetzestext seit der Einbringung" the Initiativanträge alone,
 * otherwise every kind, each source's own view rules deciding the rest.
 * The one place the kind is decided: the row rule reads it
 * (`afterMovingAdmitsRow`), and so does every source of rows in
 * `useDraftList` before its own view rules, so a kind outside the set
 * brings no row, count or note. Its data may still be asked for where
 * another kind needs it: the drafts name the Anträge their rows stand for
 * (`meNamingAntraege`).
 */
export function rowKindsStanding(afterMoving: AfterMovingFilter): ReadonlySet<ListRowKind> {
  return afterMoving ? ANTRAG_ROWS : EVERY_ROW_KIND
}

/**
 * One row per Initiativantrag (18.12.2026): the Anträge and the laws they
 * became, joined on the Antrag's period and number. An Antrag whose law the
 * laws' answer holds carries that law (`lawOf`), and its row says the law's
 * class and counts under the law's term, so the count line keeps agreeing
 * with `/zahlen`; the law is then no row of its own (`represented`, by its
 * Kundmachung). Without the Anträge (`null`: on their way or failed) every
 * law stands as its own row, under the Antrag's key, so nothing jumps when
 * they arrive (`federalLawRowKey`). One law per Antrag, the first: a second
 * law of the same Antrag (none in GP XXVI to XXVIII, measured 18.12.2026)
 * would stay a row of its own rather than vanish from the count.
 */
export function joinAntragLaws(
  antraege: readonly Pick<AntragRow, 'gp' | 'inr' | 'kind'>[] | null,
  laws: readonly FederalLaw[] | null,
): { lawOf: Map<string, FederalLaw>; represented: Set<string> } {
  const lawOf = new Map<string, FederalLaw>()
  const represented = new Set<string>()
  if (!antraege || !laws) return { lawOf, represented }
  // Keyed as the rows are (`antragRowKey`), which tells the two kinds apart.
  const anträge = new Set(antraege.map(antragRowKey))
  for (const law of laws) {
    // A committee's motion and its law since 22.12.2026, as an Initiativantrag and its.
    const kind = antragKindOfLaw(law)
    if (!kind) continue
    const key = antragRowKey({ ...law.item, kind })
    if (!anträge.has(key) || lawOf.has(key)) continue
    lawOf.set(key, law)
    represented.add(law.bgblNumber)
  }
  return { lawOf, represented }
}

export function antragDraftsKnownOf(o: { gp: string; drafts: 'ready' | 'other'; chainsMissing: boolean; routesUnfinished: boolean }): AntragDraftsKnown {
  if (o.gp && !antragPathsCover(o.gp)) return 'uncovered'
  return o.drafts === 'ready' && !o.chainsMissing && !o.routesUnfinished ? 'known' : 'unknown'
}

/**
 * Whether an Initiativantrag is a row of the view, by the facets (the other
 * filters cut it as every Antrag row): every Antrag where `antragRowsOf`
 * holds, and under „Ohne Entwurf" every Antrag no draft's row names
 * (maintainer, 18.12.2026: „Entwurf" asks of every row whether its text
 * goes back to a draft in Begutachtung, not only of a law). One that
 * became a law (`law`, from `joinAntragLaws`) stands by its law's class,
 * the same row as in the default view: not where the class is „nicht
 * feststellbar" or the budget's. One that is no law stands in every other
 * state, open, decided, rejected, withdrawn, merged, where the drafts
 * prove it (`draftsKnown`); a promulgated one whose law the answer does
 * not hold stands nowhere under „Ohne Entwurf", its class unknown. Until
 * 18.12.2026 only the laws stood there, so an open Initiativantrag stood
 * under neither „Mit" nor „Ohne Entwurf", while an open Ausschussantrag and
 * Regierungsvorlage without a draft stood under „Ohne Entwurf".
 */
export function antragStandsIn(
  v: ArtView,
  a: Pick<AntragRow, 'state' | 'kind'>,
  law: Pick<FederalLaw, 'consultation'> | null | undefined,
  draftsKnown: AntragDraftsKnown,
): boolean {
  if (antragRowsOf(v, a.kind)) return true
  if (!antragOhneRowsOf(v, a.kind)) return false
  if (law) return law.consultation === 'none' || law.consultation === 'committee'
  return a.state !== 'promulgated' && draftsKnown === 'known'
}

/**
 * Whether a federal law is a row of its own in the view: admitted
 * (`viewAdmitsBundLaw`), and not one an Antrag's row stands for — which it is
 * where the Anträge are rows of the view (`anträgeStand`) and the join holds
 * it (`represented`). Under a set of „Eingebracht von" a law that came as an
 * Antrag stands only through its Antrag, which the set can judge.
 */
export function bundLawStandsIn(
  v: ArtView,
  law: Pick<FederalLaw, 'bgblNumber' | 'item'>,
  set: 'withoutDraft' | 'others',
  o: { represented: ReadonlySet<string>; anträgeStand: boolean; movers: string; ministry?: string },
): boolean {
  if (!viewAdmitsBundLaw(v, law.item.kind, set, o.ministry ?? '')) return false
  if (o.anträgeStand && o.represented.has(law.bgblNumber)) return false
  return !(o.movers && law.item.kind === 'antrag' && !o.represented.has(law.bgblNumber))
}

/**
 * The Bund's law rows a view shows (10.12.2026): both sets, each by
 * `viewAdmitsBundLaw`. Unordered.
 */
export function federalLawsOf(laws: Pick<FederalLawsOfPeriod, 'withoutDraft' | 'others'>, v: ArtView): FederalLaw[] {
  return [
    ...laws.withoutDraft.filter((l) => viewAdmitsBundLaw(v, l.item.kind)),
    ...laws.others.filter((l) => viewAdmitsBundLaw(v, l.item.kind, 'others')),
  ]
}

/**
 * Whether a view shows the treaties of `/api/staatsvertraege` (18.12.2026,
 * maintainer's decision; only under „Staatsverträge" from decision 3 of
 * 14.11.2026): with nothing chosen and under „Staatsverträge". Not under
 * „Mit Entwurf" or „Ohne Entwurf", since a treaty claims nothing about a
 * Begutachtung, nor under a route, which is the laws'.
 */
export function treatyRowsOf(v: ArtView): boolean {
  if (v.norm !== 'staatsvertrag' && !(v.norm === '' && v.begutachtung === '')) return false
  return !v.weg.length || v.weg.includes('ministerien')
}

/**
 * Which draft halves a view shows rows of: the Ministerialentwürfe under
 * the law norms and „Entwurf" all or `mit` (with a route ticked, those
 * whose row names it); the RIS and Länder halves only without a route,
 * which their rows do not carry.
 */
export function draftRowsOf(v: ArtView): { me: boolean; ris: boolean; laender: boolean } {
  const drafts = draftsStand(v) && v.norm !== 'staatsvertrag'
  const ministries = !v.weg.length || v.weg.includes('ministerien')
  return { me: drafts && isLawNorm(v.norm), ris: drafts && ministries, laender: drafts && ministries }
}

/**
 * Whether the full text can hold a row of this view (15.11.2026; widened
 * 10.12.2026). It searches the Bund's Begutachtungen of the period and its
 * Regierungsvorlagen, so its hits are drafts, RIS records, laws that came as
 * a Regierungsvorlage, and Vorlagen and treaties. None where the view's
 * rows are out of its reach: the Länder's laws without an assigned draft,
 * and under „Ohne Entwurf" the laws that came as a motion alone (an Antrag
 * is not in RIS). There the line above the list says that only the titles
 * were searched.
 */
export function fullTextAdmitsView(v: ArtView): boolean {
  if (v.begutachtung === 'unzugeordnet') return false
  return !(v.begutachtung === 'ohne' && v.weg.length && !v.weg.includes('ministerien'))
}

/**
 * Whether RIS's full text can answer under these filters (`useFullTextSearch`):
 * not on a list without the Bund (its documents are the Bund's), not where
 * the view is no Bund period (`gp` empty: a span of the reader's own, one
 * Land's period), not under „Setzt EU-Recht um" (a hit carries no EU fact),
 * not under a value of „Eingebracht von" (17.12.2026: the Anträge it narrows
 * to are not in RIS, and a hit carries no mover), and not under a view none
 * of its hits can belong to. Where it cannot, the list says that only the
 * titles were searched.
 */
export function fullTextAppliesTo(o: { bund: boolean; gp: string; eu: string; movers: string; view: ArtView }): boolean {
  if (!o.bund || !o.gp || o.eu || o.movers) return false
  return fullTextAdmitsView(o.view)
}

/** A full-text hit by the applied view, by the rule of the row it is in the
 *  list: a Ministerialentwurf's, a RIS record's kind, a law's
 *  (`viewAdmitsBundLaw`), and a Vorlage's as a Regierungsvorlage without a
 *  draft (a treaty's under „Alle Arten" and „Staatsverträge"). */
export function viewAdmitsSearchHit(v: ArtView, entry: BegutSearchEntry): boolean {
  switch (entry.kind) {
    case 'draft': return viewAdmitsMinisterialentwurf(v, entry.draft)
    case 'ris': return viewAdmitsDraft(v, entry.consultation.kind)
    case 'law': return viewAdmitsBundLaw(v, entry.law.item.kind, entry.law.consultation === 'none' || entry.law.consultation === 'committee' ? 'withoutDraft' : 'others')
    case 'vorlage': return entry.vorlage.itemKind === 'staatsvertrag'
      ? sameView(v, ALL_ARTS) || v.norm === 'staatsvertrag'
      : isLawNorm(v.norm) && v.begutachtung === '' && (!v.weg.length || v.weg.includes('ministerien'))
  }
}

/** The station a treaty's row stands at, for the station tabs: the Vorlage
 *  while the house has it, the Bundesgesetzblatt once promulgated, and
 *  Parlament once approved without a Kundmachung found, or lapsed. */
export function treatyStationOf(state: TreatyState): DraftStation {
  if (state === 'pending') return 'rv'
  return state === 'promulgated' ? 'bgbl' : 'parlament'
}

/**
 * The station an open Vorlage's or motion's row stands at, for the station
 * tabs (16.11.2026). A MOTION — a committee's (`ausschussantrag`) or the
 * Bundesrat's (`bundesratsantrag`) — stands at „Parlament / Landtag" from its
 * Einlangen, whatever its status: a motion's path has no Regierungsvorlage,
 * and `/wege` draws it with „entfällt" there and its mark at Parlament. The
 * tab „Regierungsvorlage" holds the government's Vorlagen only. A
 * Regierungsvorlage stands where its endpoint read it from Parliament's
 * status (`OpenVorlage.station`, `stationFor`), `rv` where a row carries
 * none. The one rule for these rows: the endpoint's field stays the status
 * reading, and the kind is decided here.
 */
export function openVorlageStationOf(v: Pick<OpenVorlage, 'station' | 'kind'>): DraftStation {
  if (v.kind !== 'regierungsvorlage') return 'parlament'
  return v.station ?? 'rv'
}

/**
 * The station an Initiativantrag's row stands at, for the station tabs:
 * Parlament from its Einlangen while the house has it (16.11.2026, as
 * `/wege` draws the motion's path, and as `openVorlageStationOf` files the
 * other motions — until then the slot an open Vorlage takes, „Regierungsvorlage"),
 * the Bundesgesetzblatt once promulgated, and Parlament too for every end the
 * house reached without a Kundmachung.
 */
export function antragStationOf(state: AntragState): DraftStation {
  return state === 'promulgated' ? 'bgbl' : 'parlament'
}

/**
 * The open Vorlagen that are rows under a station set and a view
 * (11.12.2026, out of `useDraftList`): each under the tab of its own
 * station (`openVorlageStationOf`), and only those the view admits
 * (`viewAdmitsOpenVorlage`; with nothing chosen the Vorlagen without a
 * draft, a draft's Vorlage being that draft's row). The list then cuts by
 * its search and span; `/bund`'s previews take them as they are, so the
 * preview's rows are the list's first.
 */
export function openVorlagenAtStations(items: readonly OpenVorlage[], st: readonly DraftStation[], v: ArtView, ministry = ''): OpenVorlage[] {
  return items
    .filter((item) => !st.length || st.includes(openVorlageStationOf(item)))
    .filter((item) => viewAdmitsOpenVorlage(v, item.consultation.kind, item.kind, ministry))
}

/**
 * The Initiativanträge that are rows under a station set and a status
 * (11.12.2026, out of `useDraftList`): „Stellungnahme möglich" the open
 * ones, „Nicht möglich" the rest, each at its station (`antragStationOf`).
 * An Antrag a Ministerialentwurf's row names (`antragRouteCitation`, 2/ME →
 * 416/A) is that draft's row: `/api/antraege` leaves it out
 * (`carriedAntraege`), and `me` — the period's drafts, before any search,
 * topic or set of Klubs (18.12.2026) — keeps it out where that answer read
 * the station map later than the drafts' did.
 */
export function antraegeAtStations(
  items: readonly AntragRow[],
  st: readonly DraftStation[],
  status: DraftStatus,
  me: readonly DraftSummary[],
  open: readonly Pick<OpenVorlage, 'citation'>[] = [],
): AntragRow[] {
  // Both routes (22.12.2026): „als Ausschussantrag 684 d.B." names a committee's motion as surely.
  const named = new Set(me.map(motionRouteCitation).filter((c): c is string => c !== null))
  // A committee's motion the second round lists is that row (22.12.2026):
  // the answer leaves the open ones out, and one whose record it could not
  // read stands as „in Behandlung" until the second round says otherwise.
  const second = new Set(open.map((v) => v.citation))
  return items
    .filter((a) => !named.has(a.citation) && !second.has(a.citation))
    .filter((a) => status === 'all' || (status === 'open') === (a.state === 'open'))
    .filter((a) => !st.length || st.includes(antragStationOf(a.state)))
}

/* ------------------------------------------------------------------ *
 * The rows without a draft: shown, asked for, and what they decide
 * (14.11.2026)
 *
 * Three answers come late, on the client: the Bund's laws without a draft
 * (`/api/bundesgesetze`), the Länder's laws (`/api/laender/gesetze`)
 * and the open Regierungsvorlagen (`/api/dashboard/zweite-runde`). They are
 * rows — and two of them also say whether „Ohne Entwurf" can be offered.
 * One rule for every value: its availability is known before it is chosen.
 * So under every view the answers that decide availability are asked for —
 * never shown, counted or announced where the view holds no such rows
 * (`withoutDraftRowsOf`) — and the answers only rows need are not.
 * ------------------------------------------------------------------ */

/** Which rows without a draft a view shows. None under „Mit Entwurf" and the norms that are no law. */
export function withoutDraftRowsOf(v: ArtView): { vorlagen: boolean; bundLaws: boolean; landLaws: boolean } {
  return {
    vorlagen: viewAdmitsOpenVorlage(v, 'none') || viewAdmitsOpenVorlage(v, 'none', 'ausschussantrag') || viewAdmitsOpenVorlage(v, 'none', 'bundesratsantrag'),
    bundLaws: (['rv', 'antrag', 'ausschussantrag'] as const).some((kind) => viewAdmitsBundLaw(v, kind)),
    landLaws: isLawNorm(v.norm) && v.begutachtung !== 'mit',
  }
}

/** What the sources and the other controls say before any answer: the Bund
 *  among them, a Land that applies, Salzburg (`OHNE_LANDS`) among those. */
export interface FacetSources {
  bund: boolean
  landsApply: boolean
  ohneLandsApply: boolean
  /** A chosen Land applies whose RIS records name a law's route (`LAND_ROUTE_IN_RIS`, 18.12.2026) or whose Landtag's motions are read (`LAND_ANTRAEGE_READ`). */
  routeLandsApply?: boolean
}

/** The answers that decide what the sources leave open. `undefined`: not
 *  there yet — unknown is not unavailable, so the value stays enabled. */
export interface FacetAnswers {
  bundLaws?: Pick<FederalLawsOfPeriod, 'available' | 'gap'> & Partial<Pick<FederalLawsOfPeriod, 'coversFrom'>> | null
  bundLawsFailed?: boolean
  /** The Bund's laws answered `pending` or `unread` and the page will ask
   *  again (15.11.2026): still unknown, so „Ohne Entwurf" stays enabled — and
   *  the list counts them as on its way (stripe, hidden line). Only the last answer of the
   *  retries decides. */
  bundLawsRetrying?: boolean
  sbgLaws?: Pick<LandLawSource, 'state' | 'statements'> | null
  /** Salzburg's statements are `pending` and the page will ask again: the
   *  same as `bundLawsRetrying`, for where Salzburg alone decides. */
  sbgLawsRetrying?: boolean
  landLawsFailed?: boolean
  /** The Bund's period in view — the chosen one, else the running one the
   *  Ministerialentwürfe answered for; '' while neither is known. */
  gp?: string
  /** The Ministerialentwürfe came without their chains (`stationsAvailable:
   *  false`): no row can name its route. */
  chainsMissing?: boolean
  /** The running period ('' while unknown): the committee's route is matched for it alone. */
  currentGp?: string
  /** The rows' chains were built before the motion routes' live match finished (`routesCheckedThrough`). */
  routesUnfinished?: boolean
}

/* The two motion routes of a draft: rows that came without the chain that
 * names the route, or chains built before the live match finished — then a
 * row may lack its route for a while (04.12.2026), never an empty list.
 * Both said „gerade nicht abrufbar" (22.12.2026): the list does not ask the
 * drafts again while the match runs, so „wird gerade eingelesen – gleich
 * verfügbar" promised what only a reload brings (`settledGap`'s rule). */
function routeRowsReason(a: FacetAnswers, gapText: GapText): string | null {
  return a.chainsMissing || a.routesUnfinished ? gapText('unread') : null
}

/* The Initiativantrag under „Mit Entwurf": a period the route table does not cover, else as both. */
function antragRouteReason(a: FacetAnswers, gapText: GapText): string | null {
  if (a.gp && !antragPathsCover(a.gp)) return ANTRAG_ROUTE_UNAVAILABLE
  return routeRowsReason(a, gapText)
}

/* The Ausschussantrag under „Mit Entwurf": a period other than the running one, else as both. */
function committeeRouteReason(a: FacetAnswers, gapText: GapText): string | null {
  if (a.gp && a.currentGp && a.gp !== a.currentGp) return COMMITTEE_ROUTE_UNAVAILABLE
  return routeRowsReason(a, gapText)
}

type GapText = (gap: FederalLawsGap | null | undefined, coversFrom?: string) => string | null

/** Each value's reason, or null; a value without an entry has none. */
export interface FacetReasons {
  norm: Partial<Record<NormFilter, string | null>>
  begutachtung: Partial<Record<BegutachtungFilter, string | null>>
  weg: Partial<Record<RouteFilter, string | null>>
}

/**
 * Which values cannot apply, each with its reason (14.11.2026, by control
 * since 18.12.2026). The sources' reasons first, decided on the first
 * render, on the server too: „Andere" and „Staatsverträge" without the
 * Bund, „Ohne Entwurf" with neither the Bund nor Salzburg, „Ohne
 * zugeordneten Entwurf" without a Land, the Ausschussantrag without the
 * Bund. Then the answers': where the Bund is a source its laws' answer
 * decides „Ohne Entwurf" (a period that cannot carry the claim, an answer
 * not read), else Salzburg's; a failed fetch is no answer either. An answer
 * the page will ask again for is no answer yet: unknown is not unavailable.
 *
 * The route's reasons depend on „Entwurf" as it APPLIES (`begutachtung`):
 * under „Mit Entwurf" a chip filters Ministerialentwürfe by their route, so
 * the route table's period, the chains and the live match decide it (the
 * Regierungsvorlage needs the chains alone); on a list of the Länder a Land's
 * law carries its route only where „ohne Begutachtung" is evidenced
 * (Salzburg), so the two chips apply only under „Ohne Entwurf" — today's
 * reach, kept (18.12.2026).
 */
export function facetReasonsFor(s: FacetSources, a: FacetAnswers, begutachtung: BegutachtungFilter): FacetReasons {
  return facetReasonsWith(s, a, begutachtung, begutachtungGapReason)
}

/**
 * The same values with the same reasons, worded short for the option's own
 * label (15.11.2026): a disabled <option> carries no tooltip a screen
 * reader announces, but its text is read. The long reason stays the note's
 * (`facetUnavailableNote`).
 */
export function facetOptionReasonsFor(s: FacetSources, a: FacetAnswers, begutachtung: BegutachtungFilter): FacetReasons {
  return facetReasonsWith(s, a, begutachtung, begutachtungGapShort)
}

/* An answer still `pending` once the page stopped asking again (22.12.2026):
 * nothing comes without a reload, so the reason says what the count line
 * says, „gerade nicht abrufbar", and no longer „gleich verfügbar". While
 * the page will ask again the value has no reason at all. */
const settledGap = (gap: FederalLawsGap | null | undefined): FederalLawsGap | null | undefined => (gap === 'pending' ? 'unread' : gap)

function facetReasonsWith(s: FacetSources, a: FacetAnswers, begutachtung: BegutachtungFilter, gapText: GapText): FacetReasons {
  const R = FACETS_DE.reasons
  let ohne: string | null
  if (!s.bund && !s.ohneLandsApply) ohne = R.ohne
  else if (s.bund) {
    ohne = a.bundLawsFailed
      ? gapText('unread')
      : a.bundLaws?.available === false && !a.bundLawsRetrying ? gapText(settledGap(a.bundLaws.gap), a.bundLaws.coversFrom) : null
  } else if (a.landLawsFailed || a.sbgLaws?.state === 'unavailable') {
    ohne = gapText('unread')
  } else {
    ohne = a.sbgLaws?.statements === 'pending' && !a.sbgLawsRetrying ? gapText(settledGap('pending')) : null
  }
  const weg: FacetReasons['weg'] = s.bund
    ? begutachtung === 'mit'
      ? {
          klubs: antragRouteReason(a, gapText),
          ausschuesse: committeeRouteReason(a, gapText),
        }
      : {}
    : {
        klubs: begutachtung === 'mit' ? R.landDraftRoute : s.routeLandsApply === false ? R.landRouteNotInRis : null,
        ausschuesse: R.ausschuesse,
      }
  return {
    norm: { andere: s.bund ? null : R.andere, staatsvertrag: s.bund ? null : R.staatsvertrag },
    begutachtung: { ohne, unzugeordnet: s.landsApply ? null : R.unzugeordnet },
    weg,
  }
}

/** The one line a link to a value that cannot apply gets: which, why, and that the list is not cut by it. */
export function facetUnavailableNote(label: string, reason: string): string {
  return `„${label}“: ${reason.charAt(0).toLowerCase()}${reason.slice(1)}; die Liste ist deshalb nicht danach gefiltert.`
}

/**
 * The view that filters, and the notes on what it could not apply: each
 * chosen value whose reason stands steps back alone — the list is not cut
 * by it, and one note says why — never the others. „Entwurf" first, since
 * the route's reasons follow the value of it that applies.
 */
export function appliedViewOf(chosen: ArtView, reasonsUnder: (begutachtung: BegutachtungFilter) => FacetReasons, level: StationLevel = 'bund'): { view: ArtView; notes: string[] } {
  const v = coherentView(chosen)
  const notes: string[] = []
  const first = reasonsUnder(v.begutachtung)
  const normReason = first.norm[v.norm]
  if (normReason) notes.push(facetUnavailableNote(FACETS_DE.norm.options[v.norm], normReason))
  const begReason = first.begutachtung[v.begutachtung]
  if (begReason) notes.push(facetUnavailableNote(FACETS_DE.begutachtung.options[v.begutachtung], begReason))
  const begutachtung = begReason ? '' : v.begutachtung
  const reasons = begReason ? reasonsUnder(begutachtung) : first
  const weg = v.weg.filter((r) => {
    const reason = reasons.weg[r]
    if (reason) notes.push(facetUnavailableNote(routeOptionsDe(level)[r], reason))
    return !reason
  })
  return { view: { norm: normReason ? '' : v.norm, begutachtung, weg }, notes }
}

/**
 * Which controls stand (18.12.2026, maintainer's decision: „each view draws
 * the select that fits its rows; a select that does not stand drops its
 * value"). A control that cannot apply to the view's rows is not drawn —
 * no dashed control, no line explaining it — and its value drops
 * (`coherentStanding`):
 *
 *  - „Entwurf" and the route ask what only laws have: under a norm that is
 *    no law neither stands;
 *  - the route on a list of the Länder only where it can apply, today's
 *    reach: under „Ohne Entwurf" where a Land with evidenced laws applies
 *    (Salzburg), and then only the Regierungsvorlage and the
 *    Initiativantrag (`LandLaw.route` knows no committee's motion);
 *  - „Eingebracht von" only where rows carry Klubs: the Bund's list, a law
 *    norm, „Entwurf" all or „Ohne Entwurf" (18.12.2026: there the laws that
 *    came as an Antrag are their Anträge' rows).
 *
 * A value that stands and still cannot apply for a reason of the data (a
 * period the route table does not cover, chains missing, „Ohne Entwurf"
 * not available) keeps its control, dashed with its reason
 * (`facetControlsFor`).
 */
export interface FacetsStanding {
  /** The list's level: the kinds' words differ by it (18.12.2026). */
  level: StationLevel
  begutachtung: boolean
  /** The route chips that stand, in their order; none: the group is not drawn. */
  weg: readonly RouteFilter[]
  movers: boolean
  /** „Gesetzestext seit der Einbringung": the Bund's list, where Antrag rows can stand (`afterMovingApplyTo`). */
  afterMoving: boolean
}

/**
 * `eu`: „Setzt EU-Recht um" is pressed. An Antrag's row carries no EU fact
 * and steps back under it (lists.md, the Klub select), so „Text nach der
 * Einbringung" could only empty the list there and is not drawn.
 */
export function facetsStanding(o: { bund: boolean; chosen: ArtView; eu?: boolean }): FacetsStanding {
  const law = isLawNorm(o.chosen.norm)
  /* On a list of the Länder wherever a law norm is chosen (18.12.2026): a
   * Land's draft is the Landesregierung's, and its law carries the route
   * RIS names (`LAND_ROUTE_IN_RIS`); until then only under „Ohne Entwurf"
   * for Salzburg. No committee's motion: `LandLaw.route` knows none. */
  const weg: readonly RouteFilter[] = !law ? [] : o.bund ? ROUTES : ['ministerien', 'klubs']
  return {
    level: o.bund ? 'bund' : 'land',
    begutachtung: law,
    weg,
    movers: o.bund && law && o.chosen.begutachtung !== 'unzugeordnet',
    afterMoving: o.bund && !o.eu && afterMovingApplyTo(o.chosen),
  }
}

/** The state without the values of controls that do not stand (`facetsStanding`). */
export function coherentStanding(v: ArtView, movers: MoverFilter, standing: FacetsStanding, afterMoving: AfterMovingFilter = ''): { view: ArtView; movers: MoverFilter; afterMoving: AfterMovingFilter } {
  const view = coherentView({ ...v, begutachtung: standing.begutachtung ? v.begutachtung : '', weg: v.weg.filter((r) => standing.weg.includes(r)) })
  return {
    view,
    movers: standing.movers ? coherentMovers(movers, view) : '',
    afterMoving: standing.afterMoving ? coherentAfterMoving(afterMoving, view) : '',
  }
}

/**
 * Which of the three answers the page asks for, under the view the sources
 * leave applied. Rows: what that view shows — under „Ohne Entwurf" and
 * „Ohne zugeordneten Entwurf" what the view shows without them, since the
 * answer may still send the value back. Availability, under every view:
 * the Bund's laws while the Bund is a source, the Länder's laws where
 * Salzburg alone decides. The open Vorlagen decide nothing, so a view
 * without them never asks for them.
 */
export function withoutDraftRequests(v: ArtView, s: FacetSources): { vorlagen: boolean; bundLaws: boolean; landLaws: boolean } {
  const rows = withoutDraftRowsOf(v.begutachtung === 'ohne' || v.begutachtung === 'unzugeordnet' ? { ...v, begutachtung: '' } : v)
  return {
    vorlagen: s.bund && rows.vorlagen,
    bundLaws: s.bund,
    landLaws: s.landsApply && (rows.landLaws || (!s.bund && s.ohneLandsApply)),
  }
}

/** Whether a value of „Entwurf" holds only rows without a draft: every draft steps back. */
export function isWithoutDraft(begutachtung: BegutachtungFilter): boolean {
  return begutachtung === 'ohne' || begutachtung === 'unzugeordnet'
}

/**
 * The one rule for what „Ohne Entwurf" takes from the other filters
 * (10.11.2026): the Ministerium — its rows carry none, so a Ministerium
 * could only empty the list, and a per-ministry filter over them would be
 * the ranking by ministry this product does not make. Only while it applies
 * (`applies`: chosen, and not unavailable for the period or the sources);
 * choosing another value restores nothing. Not the topic (15.12.2026): the
 * open Vorlagen without a draft carry one, and the laws without a draft
 * that stand under none step back with their „Nicht im Monitor" sentence
 * (`TOPIC_SCOPE_DE`), as everywhere else.
 *
 * With the Ministerium goes the kind „Ministerien" where only it ticked the
 * kind (`impliedKinds`, 22.12.2026): `?begutachtung=ohne&ministry=BMF` is
 * „Ohne Entwurf", not „Ohne Entwurf" narrowed to „Ministerien" without a
 * word. A kind the address names (`wer=ministerien`) stays.
 */
export function coherentFilters<T extends { ministry: string; weg?: RouteFilter[]; impliedKinds?: readonly RouteFilter[] }>(f: T, applies: boolean): T {
  if (!applies || !f.ministry) return f
  const weg = f.weg && f.impliedKinds?.includes('ministerien') ? f.weg.filter((k) => k !== 'ministerien') : f.weg
  return { ...f, ministry: '', ...(weg ? { weg } : {}) }
}

/** The instrument kind the draft halves are asked for (`/api/ris-drafts?art=`),
 *  or none: „Staatsverträge" is no instrument kind of the RIS half. */
export function draftKindArt(norm: NormFilter): '' | RisConsultationKind {
  if (norm === 'andere') return 'unbestimmt'
  return norm === 'gesetz' || norm === 'verordnung' ? norm : ''
}

/**
 * The level whose words a list's controls speak (10.12.2026): the Bund's
 * list says „Parlament", a list of Länder „Landtag" (`draftStationLabel`).
 * Each list holds one level since its page fixes the sources; none holds
 * both any more.
 */
export function listLevelOf(bund: boolean): StationLevel {
  return bund ? 'bund' : 'land'
}

/**
 * The orders a list offers (10.12.2026): a list of Länder only has no
 * order by Stellungnahmen, and no column of them. No Land counts them in
 * public, so every row said „nicht gezählt" under a header that asked
 * „wie viele", 494 times on the list of all nine, and the column could be
 * sorted. While the one list held the Bund too the column was the
 * Ministerialentwürfe's; a Länder list says the fact once, as its page's
 * closing line (`LAENDER_COUNT_GAP_DE`). A list that holds the Bund keeps
 * both orders.
 */
export function listSortKeys(level: StationLevel): readonly SortKey[] {
  return level === 'land' ? ['frist'] : ['frist', 'stellungnahmen']
}
