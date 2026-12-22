/**
 * What the corpus lists' controls and count line make of the filters: the
 * count line and its breakdown, the facet controls, the sort keys, the
 * station tabs, the span options, the chips of the active filters and the
 * Länder coverage note.
 *
 * The URL contract (`shared/utils/draftList/filters.ts`), the view and its
 * own predicates (`view.ts`), which rows a
 * filter state admits (`facets.ts`) and the gap sentences under it
 * (`notes.ts`) are in `shared/utils/draftList/`, so the server reads a
 * list as the page does.
 */
import type { AntragKind, FederalLaw, LandCode, LandLaw, OpenVorlage, RisConsultationKind } from '#shared/types'
import type { AfterMovingFilter } from '#shared/utils/antragAfterMoving'
import { DATENLAGE_SOURCES } from '#shared/utils/datenlage'
import { datenlageSourceHref } from '#shared/utils/datenlageAddress'
import { datenlageCellDerived, datenlageCellMark, type DatenlageMark } from '#shared/utils/datenlageCell'
import { AFTER_MOVING_DE } from '#shared/utils/draftList/afterMoving'
import { type FacetReasons, type FacetsStanding, rowTotal } from '#shared/utils/draftList/facets'
import { type DraftFilterValues, FACETS_DE, type SortKey } from '#shared/utils/draftList/filters'
import { moverChipDe, type MoverFilter } from '#shared/utils/draftList/movers'
import { countLabelHasGap, emptyTermOf, laenderFailedTerm, laenderPendingTerm, RIS_PENDING, routeButtonLabelDe, routeOptionsDe, type RowKinds, rowNounDe } from '#shared/utils/draftList/notes'
import { ALL_ARTS, type ArtView, type BegutachtungFilter, type NormFilter, type RouteFilter } from '#shared/utils/draftList/view'
import { DRAFT_STATION_ORDER, draftStationLabel, type StationLevel } from '#shared/utils/draftStations'
import { countLabelDe, formatNumberDe } from '#shared/utils/format'
import { gpSpanLabelDe, gpWindow, romanToInt } from '#shared/utils/gp'
import { LAND_NAME } from '#shared/utils/laender'
import { type CoverageRow, LAND_COVERAGE } from '#shared/utils/laenderCoverage'
import { gpOfferedIn, gpSpanDatesDe, LAND_PERIODS, type LandPeriodCalendars, landPeriodChipDe, landPeriodSpanLabelDe, landtagParts, landtagValue, type PeriodView, windowDatesDe } from '#shared/utils/periodCalendar'

// Moved to `shared/utils/draftList/` so the server reads a list as the page
// does; re-exported here so the importers stay as they are.
export { VON_KIND_PARAM, FACETS_DE, withImpliedKinds, kindsWithoutBundValues, kindsOnlyImplied, viewOfOldAddress, AFTER_MOVING_PARAM, parseAfterMoving, viewOfQuery, draftFiltersFromQuery, draftApiQuery, draftUrlQuery, SPAN_CLEARED, sameDraftFilters } from '#shared/utils/draftList/filters'
export type { SortKey, EuFilter, DraftQueryFilters, DraftFilterValues } from '#shared/utils/draftList/filters'
export { ROUTES, ALL_ARTS, UNZUGEORDNET_VIEW, isLawNorm, coherentView, sameView, kindsAdmit, viewAdmitsOpenVorlage, antragRowsOf, ANTRAG_KINDS, antragOhneRowsOf, moversApplyTo, afterMovingApplyTo, coherentAfterMoving, viewAdmitsBundLaw, viewAdmitsLandLaw, coherentMovers } from '#shared/utils/draftList/view'
export type { NormFilter, BegutachtungFilter, RouteFilter, ArtView } from '#shared/utils/draftList/view'
export { routeOptionsDe, emptyTermOf, oneLandGenitiveDe, laenderFailedTerm, rowNounDe, countLabelHasGap, pendingHalvesLine, antragOhneGapDe, treatyGapNotes, antragGapNotes, COMMITTEE_MOTIONS_UNREAD, withoutDraftGapDe, routeButtonLabelDe, antragPathSpanDe, ANTRAG_ROUTE_UNAVAILABLE, COMMITTEE_ROUTE_UNAVAILABLE, begutachtungGapReason, begutachtungGapShort, lawsReachNoteDe, ohneSilentNoteDe, registerReachNote, ohneUnreadCounts, ohneUnreadNoteDe, routeUnknownCounts, routeUnknownNoteDe } from '#shared/utils/draftList/notes'
export { rowTotal, searchBundHalves, viewAdmitsDraft, routesOfMinisterialentwurf, viewAdmitsMinisterialentwurf, afterMovingAdmitsRow, rowKindsStanding, joinAntragLaws, antragDraftsKnownOf, antragStandsIn, bundLawStandsIn, federalLawsOf, treatyRowsOf, draftRowsOf, fullTextAdmitsView, fullTextAppliesTo, viewAdmitsSearchHit, treatyStationOf, openVorlageStationOf, antragStationOf, openVorlagenAtStations, antraegeAtStations, withoutDraftRowsOf, facetReasonsFor, facetOptionReasonsFor, facetUnavailableNote, appliedViewOf, facetsStanding, coherentStanding, withoutDraftRequests, isWithoutDraft, coherentFilters, draftKindArt, listLevelOf } from '#shared/utils/draftList/facets'
export type { ListRowKind, FacetSources, FacetAnswers, FacetReasons, FacetsStanding } from '#shared/utils/draftList/facets'
export type { RowKinds, AntragDraftsKnown } from '#shared/utils/draftList/notes'

/* The count line's terms, one per kind and in the Art filter's words. A
 * kind that counts none stays out; „andere" is the RIS kind `unbestimmt`,
 * none in GP XXVIII. */
const KIND_TERM: Record<RisConsultationKind, [one: string, many: string]> = {
  gesetz: ['Gesetzesentwurf', 'Gesetzesentwürfe'],
  verordnung: ['Verordnungsentwurf', 'Verordnungsentwürfe'],
  unbestimmt: ['anderer Entwurf', 'andere Entwürfe'],
}
const KIND_ORDER: readonly RisConsultationKind[] = ['gesetz', 'verordnung', 'unbestimmt']

/* The RIS half's failure, named by what it would have brought: the Bund's
 * Verordnungsentwürfe and the few law drafts that never reached
 * Parliament. By the norm: the only facet the RIS half's rows answer. */
const RIS_FAILED: Record<NormFilter, string> = {
  '': 'die Verordnungs- und einzelne Gesetzesentwürfe des Bundes sind gerade nicht abrufbar',
  gesetz: 'einzelne Gesetzesentwürfe des Bundes sind gerade nicht abrufbar',
  verordnung: 'die Verordnungsentwürfe des Bundes sind gerade nicht abrufbar',
  andere: 'die anderen Entwürfe des Bundes sind gerade nicht abrufbar',
  // Under „Staatsverträge" the RIS half counts nothing; the sentence of
  // „Alle Arten" stands in should it ever be asked.
  staatsvertrag: 'die Verordnungs- und einzelne Gesetzesentwürfe des Bundes sind gerade nicht abrufbar',
}

/* The laws without a draft on their way (14.11.2026): the same register,
 * named by what the chip „Ohne Entwurf" calls them. */
const LAWS_PENDING = 'die Gesetze des Bundes ohne Entwurf werden noch geladen'

/* The motions of `/api/antraege`, on their way or failed, in the same register, by the kinds the view holds (22.12.2026). */
function antraegeNounDe(kinds: readonly AntragKind[] | undefined): string {
  const committee = kinds?.includes('ausschussantrag') ?? false
  const members = !kinds || kinds.includes('initiativantrag')
  return committee && members ? 'die Initiativ- und Ausschussanträge' : committee ? 'die Ausschussanträge' : 'die Initiativanträge'
}
/* The treaties of „Staatsverträge" (`/api/staatsvertraege`), likewise. */
const TREATIES_PENDING = 'die Staatsverträge werden noch geladen'
const TREATIES_FAILED = 'die Staatsverträge sind gerade nicht abrufbar'
/* The Landtag motions of a list of the Länder (`/api/laender/antraege`), their request failed as a whole. */
const LAND_ANTRAEGE_FAILED = 'die Initiativanträge der Landtage sind gerade nicht abrufbar'

/* The open Regierungsvorlagen without a draft (14.11.2026): on their way in
 * the laws' register, failed in the RIS half's — the count line's place for a
 * source that could not be read. */
const VORLAGEN_PENDING = 'die Regierungsvorlagen ohne Entwurf werden noch geladen'
const VORLAGEN_FAILED = 'die Regierungsvorlagen ohne Entwurf sind gerade nicht abrufbar'
/* Vorlagen whose own record did not answer (05.12.2026): the fetch came,
 * but whether their form is open is unknown for these. */
const vorlagenUnreadTerm = (n: number) => `${countLabelDe(n, 'Vorlage', 'Vorlagen')} ${n === 1 ? 'ist' : 'sind'} gerade nicht abrufbar`

/**
 * The count line folded to its total and word („463 Einträge", „400
 * Entwürfe"), or null where the line stands as it is (18.12.2026,
 * maintainer's decision, at every width; on a phone only, past two terms,
 * since 25.11.2026). Two or more terms fold, and the breakdown opens under
 * the total; one term stands. A line that says a part is on its way or
 * failed (`countLabelHasGap`), or a list still pending, never folds: a bare
 * total must not pass for the whole list. Nor does a line whose terms do not
 * add up to the rows' total: the summary never states a number the
 * breakdown under it does not sum to.
 */
export function countLineSummary(label: string, kinds: RowKinds, pending: boolean): string | null {
  const terms = label.split(' · ')
  if (pending || terms.length < 2 || countLabelHasGap(label)) return null
  const total = rowTotal(kinds)
  const sum = terms.reduce((s, term) => s + Number(/^(\d{1,3}(?:\.\d{3})*)\s/.exec(term)?.[1]?.replaceAll('.', '') ?? NaN), 0)
  return sum === total ? countLabelDe(total, ...rowNounDe(kinds, 'nom')) : null
}

function sameLands(a: readonly LandCode[], b: readonly LandCode[]): boolean {
  return a.length === b.length && a.every((land) => b.includes(land))
}

/**
 * Where one half of `/entwuerfe` stands (12.11.2026): not asked for, on its
 * way, there, or failed.
 *
 * `loading` covers two cases the page treats alike: the first answer is
 * still out, and the server's render passed its deadline without it — the
 * payload then carries `null`, so the browser starts in the same state the
 * server rendered (`useDraftHalves`). An error wins over stale data: a half
 * that failed is said to have failed, never counted from an older answer.
 */
export type HalfState = 'off' | 'loading' | 'ready' | 'failed'

export function halfState(wanted: boolean, data: unknown, error: unknown): HalfState {
  if (!wanted) return 'off'
  if (error) return 'failed'
  return data ? 'ready' : 'loading'
}

/**
 * The halves the list is still waiting for while it already shows rows:
 * every half on its way except the one that carries the page, whose wait
 * is the list's own loading state.
 */
/* `NoInfer`: the halves are the keys of `states`, never only the lead's
 * literal — inferred from `lead`, a literal `{ me, ris }` failed the check. */
export function lateHalves<H extends string>(lead: NoInfer<H>, states: Record<H, HalfState>): H[] {
  return (Object.keys(states) as H[]).filter((half) => half !== lead && states[half] === 'loading')
}

export interface FacetOption<V extends string> {
  value: V
  label: string
  disabled: boolean
}

/** An option that cannot apply names its reason after its label, in short words. */
function facetOption<V extends string>(value: V, label: string, reason: string | null | undefined): FacetOption<V> {
  return reason
    ? { value, label: `${label} – ${reason.charAt(0).toLowerCase()}${reason.slice(1)}`, disabled: true }
    : { value, label, disabled: false }
}

/**
 * The options of „Art" and „Entwurf" and the route's chips in the state
 * the list is in. Two values appear only where they can hold a row —
 * „Andere" while the view holds one (`others`), „Ohne zugeordneten
 * Entwurf" while a Land is selected — and always while chosen, so a link
 * never lands on a blank select. An option with a reason stands disabled
 * and names the reason after its label (15.11.2026): a disabled option
 * gives no tooltip a screen reader announces, and a greyed option without a
 * word read as a broken menu. A chip with a reason stands dashed and says
 * it to a screen reader (`ToggleChip`). Only the chips that stand
 * (`facetsStanding`).
 */
export function facetControlsFor(o: {
  chosen: ArtView
  others: boolean
  landSelected: boolean
  standing: FacetsStanding
  /** The short reasons (`facetOptionReasonsFor`). */
  reasons: FacetReasons
}): {
  norm: FacetOption<NormFilter>[]
  begutachtung: FacetOption<BegutachtungFilter>[]
  weg: (FacetOption<RouteFilter> & { pressed: boolean; reason: string | null; hint: string })[]
} {
  const N = FACETS_DE.norm.options
  const B = FACETS_DE.begutachtung.select
  const norms = (['', 'gesetz', 'verordnung', 'staatsvertrag', 'andere'] as const)
    .filter((n) => n !== 'andere' || o.others || o.chosen.norm === 'andere')
  const begutachtungen = (['', 'mit', 'ohne', 'unzugeordnet'] as const)
    .filter((b) => b !== 'unzugeordnet' || o.landSelected || o.chosen.begutachtung === 'unzugeordnet')
  return {
    norm: norms.map((n) => facetOption(n, N[n], o.reasons.norm[n])),
    begutachtung: o.standing.begutachtung ? begutachtungen.map((b) => facetOption(b, B[b], o.reasons.begutachtung[b])) : [],
    weg: o.standing.weg.map((r) => {
      const reason = o.reasons.weg[r] ?? null
      const hint = FACETS_DE.weg.hints[o.standing.level][r]
      return { ...facetOption(r, routeOptionsDe(o.standing.level)[r], null), disabled: !!reason, pressed: o.chosen.weg.includes(r), reason, hint }
    }),
  }
}

/* ------------------------------------------------------------------ *
 * What the list page builds from the filters — pure, so it is tested
 * ------------------------------------------------------------------ */

/* Why two tabs hold nothing under „Verordnungsentwürfe", in the list's level's words (`stationTabsFor`). */
const VERORDNUNG_NO_STATION: Record<StationLevel, string> = {
  bund: 'Verordnungsentwürfe kommen nicht ins Parlament',
  land: 'Verordnungsentwürfe kommen nicht in den Landtag',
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

/** Whether a list draws the column „Stellungnahmen": wherever it can be ordered by it (`listSortKeys`). */
export function listCountsStatements(level: StationLevel): boolean {
  return listSortKeys(level).includes('stellungnahmen')
}

export interface StationTab {
  value: string
  label: string
  disabled?: boolean
  reason?: string
  selectLabel?: string
}

/**
 * The station tabs, single-select: „Alle" and one tab per station, never
 * more (`parseStations`).
 *
 * Under „Verordnungsentwürfe" two tabs cannot hold anything — without a
 * Gegenstand there is no Regierungsvorlage — and stay in place, unavailable,
 * so the strip does not change shape with the Art filter.
 *
 * `level`: the last two tabs in the list's words, „Parlament" and
 * „Bundesgesetzblatt" or „Landtag" and „Landesgesetzblatt" (`listLevelOf`).
 */
export function stationTabsFor(norm: NormFilter, level: StationLevel): StationTab[] {
  return [
    { value: '', label: 'Alle', selectLabel: 'Alle Stationen' },
    ...DRAFT_STATION_ORDER.map((value) => {
      const noVorlage = norm === 'verordnung' && (value === 'rv' || value === 'parlament')
      return { value: value as string, label: draftStationLabel(value, level), disabled: noVorlage, reason: noVorlage ? VERORDNUNG_NO_STATION[level] : undefined }
    }),
  ]
}

/**
 * Both halves know the periods and the ressorts; the union is the menu — the
 * union of the halves that are ASKED FOR (the caller passes nothing for a
 * half it did not fetch). Under an Art filter the menu therefore names the
 * Ressorts of the half on the page: a Ressort that could only empty the list
 * is not a choice.
 *
 * Newest period first, by the NUMBER the Roman code stands for — comparing
 * the strings would put XXVIII before XXX, and the table reaches far enough
 * that this stops being hypothetical.
 */
export function unionGps(...halves: (readonly string[] | undefined)[]): string[] {
  const all = new Set(halves.flatMap((h) => h ?? []))
  return [...all].sort((a, b) => (romanToInt(b) ?? 0) - (romanToInt(a) ?? 0))
}

/**
 * The select „Zeitraum" in the state the sources put it in (14.11.2026,
 * `periodViewFor`): its options as value and label. A GP's value is its code
 * (`?gp=`), a Land period's its `landtag` value (`sbg-17`); the two cannot
 * collide (lower case and a hyphen against a Roman numeral).
 *
 *  - the Bund: its periods with dates and GP, „seit 24.10.2024 (GP XXVIII)";
 *  - several Länder, or a Land without a verified calendar: the same spans by
 *    their dates alone, „seit 24.10.2024" — only those with a window, since a
 *    span the Bund's calendar does not reach holds no Land's draft;
 *  - one Land with its calendar: its periods, „seit 03.07.2023 (17.
 *    Gesetzgebungsperiode)", then the Bund's spans its calendar does not
 *    reach back to, by their dates.
 *
 * `gps` is the menu the halves brought (newest first); before it is there,
 * the chosen GP stands alone, or '' — the page's „Zeitraum …".
 */
export function spanOptionsFor(
  view: PeriodView,
  gps: readonly string[],
  chosenGp: string,
  calendars: LandPeriodCalendars = LAND_PERIODS,
): { value: string; label: string }[] {
  const menu = gps.length ? gps : [chosenGp]
  const gpOption = (gp: string) => ({
    value: gp,
    label: !gp ? 'Zeitraum …' : view.mode === 'bund' ? gpSpanLabelDe(gp) : (gpSpanDatesDe(gp) ?? `GP ${gp}`),
  })
  if (view.mode === 'bund') return menu.map(gpOption)
  const bundSpans = menu.filter((gp) => gp && gpOfferedIn(gp, view)).map(gpOption)
  if (view.mode === 'dates') return bundSpans.length ? bundSpans : [gpOption(chosenGp && gpWindow(chosenGp) ? chosenGp : '')]
  return [
    ...view.periods.map((p) => ({ value: landtagValue(view.land, p.id), label: landPeriodSpanLabelDe(view.land, p, calendars) })),
    ...bundSpans,
  ]
}

/**
 * The select's first option, in every view (18.11.2026): a span of the
 * reader's own, by two dates. Not among `spanOptionsFor`'s periods — it names
 * no span until its dates are set, and the page shows the date fields under
 * the select while it is chosen. Its value collides with neither a GP (a
 * Roman numeral) nor a Land period (`sbg-17`).
 */
export const CUSTOM_SPAN_VALUE = 'eigen'
export const CUSTOM_SPAN_OPTION = { value: CUSTOM_SPAN_VALUE, label: 'Eigener Zeitraum …' } as const

/* By code; a name wins over an empty one, whichever half brings it. */
export function unionMinistries(
  ...halves: (readonly { code: string; name: string }[] | undefined)[]
): { code: string; name: string }[] {
  const byCode = new Map<string, string>()
  for (const m of halves.flatMap((h) => h ?? [])) {
    if (!byCode.has(m.code) || (!byCode.get(m.code) && m.name)) byCode.set(m.code, m.name)
  }
  return [...byCode].map(([code, name]) => ({ code, name })).sort((a, b) => a.code.localeCompare(b.code, 'de-AT'))
}

export type FilterChipKey = 'status' | 'norm' | 'begutachtung' | 'weg' | 'eu' | 'gp' | 'landtag' | 'zeitraum' | 'ministry' | 'eingebracht' | 'nachher'

/**
 * The closed panel's values, each as a chip that removes it. Data, not
 * closures: what a press resets is the page's (it owns the refs).
 *
 * `status` appears only for an old `?status=closed` link — „Nicht möglich"
 * left the controls on 02.10.2026 and survives as this chip.
 *
 * `eu` since 25.11.2026: on a phone „Setzt EU-Recht um" stands first in the
 * panel, so the closed panel states it like the rest, in the panel's order.
 *
 * The period chip stays „GP XXVIII" while its option reads „seit 24.10.2024
 * (GP XXVIII)" (14.11.2026): the chip only repeats a choice the reader made in
 * that select, and the GP is the part of the option that names it; the dates
 * would double the chip's width in a row the Ressort chip shares on a phone.
 *
 * The chip follows the calendar that names the span (14.11.2026,
 * `periodViewFor`): a Land's own period by its short designation („17. GP
 * Salzburg", `landPeriodChipDe`), a Bund span without a period name — several
 * Länder, or a Land whose periods are not verified — by its dates in the
 * compact form („seit 24.10.2024", „23.10.2019–23.10.2024").
 */
export function activeFilterChips(
  f: Pick<DraftFilterValues, 'status' | 'gp' | 'ministry'> & { norm?: NormFilter; begutachtung?: BegutachtungFilter; weg?: readonly RouteFilter[]; landtag?: string; von?: string; bis?: string; eu?: string; eingebracht?: MoverFilter; nachher?: AfterMovingFilter; level?: StationLevel },
  view: PeriodView = { mode: 'bund' },
  calendars: LandPeriodCalendars = LAND_PERIODS,
): { key: FilterChipKey; label: string }[] {
  const out: { key: FilterChipKey; label: string }[] = []
  if (f.status === 'closed') out.push({ key: 'status', label: 'Nicht möglich' })
  /* In the panel's order (25.11.2026): the EU chip, the span, Art, Ministerium.
   * Not the topics (03.12.2026): their own button stands open beside the
   * panel's and says what is chosen (`TopicChips`). */
  if (f.eu === 'umsetzung') out.push({ key: 'eu', label: 'Setzt EU-Recht um' })
  /* A span of the reader's own by its days, as asked — „09.11.2026–15.11.2026",
   * „seit 09.11.2026" — and no period chip beside it: the period it is
   * fetched by is not the reader's choice. */
  if (f.von) out.push({ key: 'zeitraum', label: windowDatesDe({ from: f.von, to: f.bis || null }, true) })
  else if (f.landtag) {
    const parts = landtagParts(f.landtag)
    const period = parts ? calendars[parts.land]?.find((p) => p.id === parts.id) : undefined
    out.push({ key: 'landtag', label: parts && period ? landPeriodChipDe(parts.land, period) : f.landtag })
  }
  if (f.gp && !f.von) out.push({ key: 'gp', label: view.mode === 'bund' ? `GP ${f.gp}` : (gpSpanDatesDe(f.gp, true) ?? `GP ${f.gp}`) })
  /* Each facet by its value's label (18.12.2026), in the panel's order;
   * the routes in one chip with their lead, which a bare „Regierungsvorlage"
   * would lack, and one press clears them and „Eingebracht von". */
  if (f.norm) out.push({ key: 'norm', label: FACETS_DE.norm.options[f.norm] })
  if (f.begutachtung) out.push({ key: 'begutachtung', label: FACETS_DE.begutachtung.options[f.begutachtung] })
  /* „Eingebracht von" (18.12.2026): a kind that carries a value shows the
   * value's chip (the Ministerium's, „Eingebracht von: NEOS, ÖVP und SPÖ"),
   * the kinds without one a chip with the lead („Eingebracht von: Klubs"). */
  const bare = (f.weg ?? []).filter((k) => !(k === 'ministerien' && f.ministry) && !(k === 'klubs' && f.eingebracht))
  if (bare.length) out.push({ key: 'weg', label: routeButtonLabelDe(bare, f.level) })
  if (f.ministry) out.push({ key: 'ministry', label: f.ministry })
  if (f.eingebracht) out.push({ key: 'eingebracht', label: moverChipDe(f.eingebracht) })
  // After „Eingebracht von", as its select stands in the panel (18.12.2026).
  if (f.nachher) out.push({ key: 'nachher', label: AFTER_MOVING_DE.chip[f.nachher] })
  return out
}

/** What the count line is given: each part of the list, counted, failed or on its way. */
export type DraftCountInput = {
  /** Ministerialentwürfe — law drafts all (148 of 148 in GP XXVIII); null
   *  where the half is not asked for. */
  me: number | null
  /** The Regierungsvorlagen without a draft that stand in the list;
   *  `pending` while they are on their way and the view would show them,
   *  `failed` where their fetch failed (14.11.2026) — said, never counted. */
  vorlagen: readonly (Pick<OpenVorlage, 'consultation'> & Partial<Pick<OpenVorlage, 'kind'>>)[] | 'pending' | 'failed'
  /** The Vorlagen whose record could not be read (`DashboardSecondRound.unread`)
   *  where the view shows Vorlagen — said, never counted. */
  vorlagenUnread?: number
  /** The enacted federal laws that stand in the list as laws — those
   *  without a Ministerialentwurf and, under „Alle Arten", the budget
   *  procedure's and the „nicht feststellbar" ones (10.12.2026) — each with
   *  its class (`consultation`); `pending` while they are on their way
   *  (14.11.2026) — they come lazily, and an empty list before the answer
   *  would count as „none found". */
  laws?: readonly Pick<FederalLaw, 'consultation'>[] | 'pending'
  /**
   * The Länder's laws without a draft in the register that stand in the list: those that say „ohne Begutachtung" (Salzburg) join the Bund's
   * term — the same claim, wherever the law was made —, the rest are counted
   * as what they are, laws without an assigned draft, claiming nothing.
   * `{ pending }`, with the Länder they will bring, while they are on their
   * way (14.11.2026), as the Länder's drafts are.
   */
  landLaws?: readonly Pick<LandLaw, 'begutachtung' | 'registerCovers'>[] | { pending: readonly LandCode[] }
  /** The RIS half, counted per kind; `failed`, `pending` while it is on its
   *  way beside rows already shown (12.11.2026), or null where it is not
   *  asked for. */
  ris: Partial<Record<RisConsultationKind, number>> | 'failed' | 'pending' | null
  /** The view that applies: what an empty list or a failed half says. */
  view?: ArtView
  /** Only stations selected that a record without a Gegenstand cannot reach. */
  laterStationsOnly: boolean
  /** The chosen Länder's rows in the list, per kind; null where none is
   *  chosen or the view cannot carry them (`LandChips`); `{ pending }`, with
   *  the Länder it will bring, while their half is on its way (12.11.2026). */
  laender?: Partial<Record<RisConsultationKind, number>> | { pending: readonly LandCode[] } | null
  /** The Initiativanträge in the list under „Alle Initiativanträge"; `pending`
   *  while on their way, `failed` where the fetch failed — said, never
   *  counted. Undefined under every other option. */
  antraege?: number | 'pending' | 'failed'
  /**
   * The committee's motions of the same answer that stand as rows
   * (22.12.2026): no longer open, and no law the count holds. Their own
   * term, joined to the open ones' plain term where that is plain too.
   */
  ausschussantraege?: number
  /** Which kinds of `/api/antraege` the view holds, for the words of `pending` and `failed`; Initiativanträge where unsaid. */
  antraegeKinds?: readonly AntragKind[]
  /**
   * The Landtag motions that stand as rows of their own on a list of the
   * Länder (19.12.2026, `landAntragStandsIn`): counted as „Initiativanträge",
   * the Bund's word, never added to the drafts or the laws (a motion that
   * became a law is counted as its law); `{ pending }` with the Länder
   * they will bring, `failed` where the request failed as a whole.
   */
  landAntraege?: number | { pending: readonly LandCode[] } | 'failed'
  /** The Länder whose register is asked again beside the motions counted: on their way, never a zero. */
  landAntraegeRetrying?: readonly LandCode[]
  /** The treaties under „Staatsverträge", in the same three shapes. */
  treaties?: number | 'pending' | 'failed'
}

/**
 * The count line: the rows of the list by KIND — law, Verordnung — summed
 * over every source, since 24.10.2026. It speaks the Art filter's words,
 * the axis right above it; where a row comes from is the source chips'
 * question and each row's own line.
 *
 * Until then it counted by source: „148 Ministerialentwürfe · 4 weitere
 * Gesetzesentwürfe · 206 Verordnungsentwürfe · 282 Entwürfe aus den
 * Ländern" — the Bund split by data half and kind, the Länder by neither,
 * and „weitere" asked the reader to know where Parliament's data ends. The
 * sum pools no figure only one half carries (the Stellungnahmen), and a count of law drafts is a
 * count of law drafts wherever they were published.
 *
 * As the list shows it (20.12.2026, maintainer): what is
 * counted and what failed, in words; what is still on its way is no term
 * of the line but the stripe over the rows (`LoadingStripe`) and, for a
 * screen reader, `pending` in a sentence of its own. Each is '' where
 * there is nothing to say.
 */
export function draftCountLineDe(c: DraftCountInput): { shown: string; pending: string } {
  const { counted, failed, pending } = draftCountTerms(c)
  // Each pending term a sentence of its own: the hidden line is heard, and „·" is no word.
  return { shown: countLineDe([...counted, ...failed], counted.length > 0), pending: pending.map((term) => `${term.charAt(0).toUpperCase()}${term.slice(1)}.`).join(' ') }
}

/** Terms joined; nothing counted before them, the first opens the line as a sentence. */
function countLineDe(parts: readonly string[], counted: boolean): string {
  const label = parts.join(' · ')
  return counted ? label : label.charAt(0).toUpperCase() + label.slice(1)
}

/** The count line's terms in three groups: counted, failed, on their way. */
function draftCountTerms(c: DraftCountInput): { counted: string[]; failed: string[]; pending: string[] } {
  const view = c.view ?? ALL_ARTS
  /* Under a station filter the RIS half does not count — neither as rows
   * nor as „gerade nicht abrufbar". Both would answer a question nobody
   * asked: it is neither empty nor broken, it does not belong to this axis.
   * The sentence above the list says why. The Länder do count there:
   * Oberösterreich's drafts reach the later stations (22.10.2026). */
  const ris = c.laterStationsOnly ? null : c.ris
  const kinds: Partial<Record<RisConsultationKind, number>> = {}
  const add = (kind: RisConsultationKind, n: number) => { kinds[kind] = (kinds[kind] ?? 0) + n }
  if (c.me !== null) add('gesetz', c.me)
  if (ris && ris !== 'failed' && ris !== 'pending') for (const kind of KIND_ORDER) add(kind, ris[kind] ?? 0)
  const laenderPending = c.laender && 'pending' in c.laender ? c.laender.pending : null
  if (c.laender && !laenderPending) {
    const laender = c.laender as Partial<Record<RisConsultationKind, number>>
    for (const kind of KIND_ORDER) add(kind, laender[kind] ?? 0)
  }

  const parts = KIND_ORDER
    .filter((kind) => (kinds[kind] ?? 0) > 0)
    .map((kind) => countLabelDe(kinds[kind]!, ...KIND_TERM[kind]))
  /* A third term, never added up: a Regierungsvorlage without a
   * Begutachtung is no draft in Begutachtung — folding it into the law
   * drafts would claim about it what holds for them. */
  /* The addition „ohne Begutachtung" only where it is evidenced for EVERY
   * counted row. It is the aggregate form of the statement that stands in the
   * row, so it must not reach further either: as soon as one Vorlage is in
   * whose history is merely unevidenced (`unknown`), the number counts rows
   * and claims nothing about them. */
  /* A Vorlage whose committee invited Stellungnahmen (10.11.2026) is
   * counted in a term of its own: „ohne Begutachtung" would be false about
   * it, and the two are never added up. */
  /* A committee's motion in the second round (14.11.2026) is counted as
   * what it is, by the same two rules, never added to the Vorlagen. */
  const open = typeof c.vorlagen === 'string' ? [] : c.vorlagen
  const openTerms: [OpenVorlage['kind'], string, string][] = [
    ['regierungsvorlage', 'Regierungsvorlage', 'Regierungsvorlagen'],
    ['ausschussantrag', 'Ausschussantrag', 'Ausschussanträge'],
  ]
  for (const [kind, one, many] of openTerms) {
    const vorlagen = open.filter((v) => (v.kind ?? 'regierungsvorlage') === kind)
    const committeeVorlagen = vorlagen.filter((v) => v.consultation.kind === 'committee').length
    const otherVorlagen = vorlagen.filter((v) => v.consultation.kind !== 'committee')
    /* The committee's motions that are no longer open (22.12.2026) carry
     * no Begutachtung class: one plain term with the open ones where theirs
     * is plain, a term of their own beside „ohne Begutachtung". */
    const closed = kind === 'ausschussantrag' ? c.ausschussantraege ?? 0 : 0
    const allChecked = otherVorlagen.length > 0 && otherVorlagen.every((v) => v.consultation.kind === 'none')
    if (allChecked) parts.push(`${countLabelDe(otherVorlagen.length, one, many)} ohne Begutachtung`)
    const plain = (allChecked ? 0 : otherVorlagen.length) + closed
    if (plain) parts.push(countLabelDe(plain, one, many))
    if (committeeVorlagen) parts.push(`${countLabelDe(committeeVorlagen, one, many)} mit Ausschussbegutachtung`)
  }
  /* The enacted laws, in the same two terms, never added up: an enacted law
   * is no draft, and only a law whose every check ran stands in the list —
   * so each addition holds for every row it counts by construction. */
  const lawsPending = c.laws === 'pending'
  const laws = lawsPending ? undefined : c.laws as Exclude<typeof c.laws, 'pending'>
  const landLawsPending = c.landLaws && 'pending' in c.landLaws ? c.landLaws.pending : null
  const landLaws = landLawsPending ? undefined : c.landLaws as Exclude<typeof c.landLaws, { pending: readonly LandCode[] }>
  const landNone = landLaws?.filter((l) => l.begutachtung.kind === 'none').length ?? 0
  /* Where the register does not reach back, „ohne zugeordneten Entwurf"
   * would say what nobody can see: a plain count of its own, never added
   * to the other (second round, 10.11.2026). */
  const landPlain = landLaws?.filter((l) => l.begutachtung.kind !== 'none' && l.registerCovers !== true).length ?? 0
  const landOther = (landLaws?.length ?? 0) - landNone - landPlain
  const lawsNone = (laws?.filter((l) => l.consultation === 'none').length ?? 0) + landNone
  const lawsCommittee = laws?.filter((l) => l.consultation === 'committee').length ?? 0
  if (lawsNone) parts.push(`${countLabelDe(lawsNone, 'Gesetz', 'Gesetze')} ohne Begutachtung`)
  if (lawsCommittee) parts.push(`${countLabelDe(lawsCommittee, 'Gesetz', 'Gesetze')} mit Ausschussbegutachtung`)
  /* Each class a term of its own, in the row's words (10.12.2026): never
   * added to „ohne Begutachtung", which would claim it of them. */
  const lawsBudget = laws?.filter((l) => l.consultation === 'exempt').length ?? 0
  const lawsUnknown = laws?.filter((l) => l.consultation === 'unknown').length ?? 0
  if (lawsBudget) parts.push(`${countLabelDe(lawsBudget, 'Gesetz', 'Gesetze')} im Budgetverfahren`)
  if (lawsUnknown) parts.push(`${countLabelDe(lawsUnknown, 'Gesetz', 'Gesetze')}, Begutachtung nicht feststellbar`)
  if (landOther) parts.push(`${countLabelDe(landOther, 'Landesgesetz', 'Landesgesetze')} ohne zugeordneten Entwurf`)
  if (landPlain) parts.push(countLabelDe(landPlain, 'Landesgesetz', 'Landesgesetze'))
  /* A term of their own, never added to the drafts: an Initiativantrag is
   * no draft in Begutachtung (14.11.2026). */
  if (typeof c.antraege === 'number' && c.antraege > 0) parts.push(countLabelDe(c.antraege, 'Initiativantrag', 'Initiativanträge'))
  if (typeof c.landAntraege === 'number' && c.landAntraege > 0) parts.push(countLabelDe(c.landAntraege, 'Initiativantrag', 'Initiativanträge'))
  if (typeof c.treaties === 'number' && c.treaties > 0) parts.push(countLabelDe(c.treaties, 'Staatsvertrag', 'Staatsverträge'))
  /* Something was asked for and nothing came: one zero, in the Art's noun. */
  const asked = c.me !== null || ris !== null || (c.laender !== null && c.laender !== undefined) || c.laws !== undefined || c.landLaws !== undefined || c.antraege !== undefined || c.landAntraege !== undefined || c.treaties !== undefined
  /* No zero while a half is on its way (12.11.2026): „0 Entwürfe" is a
   * claim about the whole list, and the late half may falsify it a second
   * later. The pending term then stands alone. */
  const landAntraegePending = typeof c.landAntraege === 'object' ? c.landAntraege.pending : c.landAntraegeRetrying?.length ? c.landAntraegeRetrying : null
  const pending = ris === 'pending' || !!laenderPending || lawsPending || !!landLawsPending || c.vorlagen === 'pending' || c.antraege === 'pending' || c.treaties === 'pending' || !!landAntraegePending
  /* Nor beside a part that failed (18.12.2026): „0 Anträge · die
   * Initiativanträge sind gerade nicht abrufbar" would claim a zero of what
   * nobody could read; the failure then stands alone. */
  const failedPart = ris === 'failed' || c.vorlagen === 'failed' || c.antraege === 'failed' || c.treaties === 'failed' || c.landAntraege === 'failed'
  if (!parts.length && asked && !pending && !failedPart) parts.push(emptyTermOf(view))
  const counted = parts
  const failed: string[] = []
  /* `failed` only reaches this line while another source is asked for too.
   * Where the RIS half carries the page alone, its failure is the page's
   * failure and the gate says so. The sum stands without it, and this term
   * says it is short. */
  if (ris === 'failed') failed.push(RIS_FAILED[view.norm])
  if (c.vorlagen === 'failed') failed.push(VORLAGEN_FAILED)
  else if (Array.isArray(c.vorlagen) && c.vorlagenUnread) failed.push(vorlagenUnreadTerm(c.vorlagenUnread))
  if (c.antraege === 'failed') failed.push(`${antraegeNounDe(c.antraegeKinds)} sind gerade nicht abrufbar`)
  if (c.treaties === 'failed') failed.push(TREATIES_FAILED)
  if (c.landAntraege === 'failed') failed.push(LAND_ANTRAEGE_FAILED)
  const pendingTerms: string[] = []
  /* `pending` in the failure's register (12.11.2026): the counts are
   * those of the rows already in the list, and these terms say the sum is
   * not complete yet. Not shown since 20.12.2026: the stripe does, and the
   * hidden line says them (`draftCountLineDe`). */
  if (ris === 'pending') pendingTerms.push(RIS_PENDING[view.norm])
  /* The laws likewise (14.11.2026). A Land whose drafts and laws are both
   * on their way is named once, with both nouns. */
  const together = laenderPending && landLawsPending && sameLands(laenderPending, landLawsPending)
  if (c.vorlagen === 'pending') pendingTerms.push(VORLAGEN_PENDING)
  if (lawsPending) pendingTerms.push(LAWS_PENDING)
  if (c.antraege === 'pending') pendingTerms.push(`${antraegeNounDe(c.antraegeKinds)} werden noch geladen`)
  if (c.treaties === 'pending') pendingTerms.push(TREATIES_PENDING)
  if (landAntraegePending) pendingTerms.push(`${laenderFailedTerm(landAntraegePending, 'Initiativanträge')} werden noch geladen`)
  if (laenderPending) pendingTerms.push(laenderPendingTerm(laenderPending, together ? 'Entwürfe und Gesetze' : 'Entwürfe'))
  if (landLawsPending && !together) pendingTerms.push(laenderPendingTerm(landLawsPending, 'Gesetze'))
  return { counted, failed, pending: pendingTerms }
}

/** One piece of the coverage line: plain text, or a Land linked to its opened row on /datenlage. */
export type CoverageNotePart = { text: string; href?: string }

/**
 * What each homepage list holds of the Länder (14.11.2026): the steps of
 * /datenlage (`DATENLAGE_SOURCES`) a Land's row needs to reach that list,
 * and the marks under which the Land gives it every such row (a cell's
 * mark, the combination of its two answers, since 04.12.2026; its state
 * until then, mapped one to one: `inferred` is `derived`). Only the
 * lists a Land can feed at all: the ranking takes no Länder rows, and its
 * chips say so for every Land (`RANKED_UNAVAILABLE` on the homepage).
 *
 *  - `laufend` (the open list, „Stellung nehmen zu einem Entwurf"): the drafts a Land lists while
 *    their Begutachtung runs — every Land lists its running
 *    Gesetzesentwürfe, so only the Verordnungsentwürfe decide. `partial`
 *    counts as whole HERE: both partial cells (Oberösterreich „kein
 *    Beginn", Tirol „ohne Fristfeld") lack a date, not a running draft,
 *    which stands as long as it is listed (`withLandActiveOn`).
 *  - `kundgemacht` („Zuletzt Gesetz geworden"): drafts of either kind that
 *    became law — Verordnungsentwürfe read, the draft still held, the
 *    Kundmachung found (`kundmachung`; `derived` is our finding, and counts).
 *
 * Every other mark — partial, not published, (partly) not read, not
 * surveyed — is a gap: the list never claims more than the data shows.
 *
 * A third scope, `beschlossen`, served the homepage's „Beschlossen, noch
 * nicht kundgemacht" until that list left it; removed with it on 16.11.2026.
 */
export type HomeListScope = 'laufend' | 'kundgemacht'
const HOME_LIST_STEPS: Record<HomeListScope, { steps: readonly CoverageRow[]; whole: readonly DatenlageMark[] }> = {
  laufend: { steps: ['verordnungen'], whole: ['published', 'derived', 'partial'] },
  kundgemacht: { steps: ['verordnungen', 'archive', 'kundmachung'], whole: ['published', 'derived'] },
}

/** The given Länder that do not give this homepage list every row it could hold, in their order. */
export function landsIncompleteFor(lands: readonly LandCode[], list: HomeListScope): LandCode[] {
  const { steps, whole } = HOME_LIST_STEPS[list]
  return lands.filter((land) => {
    const cells = DATENLAGE_SOURCES.find((s) => s.key === land)!.cells
    // What the monitor finds itself counts where `derived` does, also beside a source that
    // names it (Burgenland's Kundmachung): the list holds what the monitor has.
    return steps.some((step) => !(whole.includes(datenlageCellMark(cells[step])) || (whole.includes('derived') && datenlageCellDerived(cells[step]))))
  })
}

/**
 * The applying Länder that a list does not hold in full, as one line: each
 * named and linked to its row on /datenlage, opened and in view
 * (`/datenlage?quelle=tirol#tirol`, 03.12.2026: the blocks by source the
 * bare anchor led to are the matrix's opened rows now). Null with only
 * complete Länder. Shown by `LandCoverageNote` on both pages.
 *
 * `where`: `list`, the one list of `/entwuerfe`, judged by the Land's
 * general `complete` (`LAND_COVERAGE`) — that list holds every station and
 * every period, so a gap anywhere is a gap in it; or one homepage list,
 * judged per list (`landsIncompleteFor`). Kärnten's live count of undated
 * drafts only on `/entwuerfe`, where they would stand: they have no period,
 * and only that list is cut by one (the homepage has no count either — it
 * asks the Länder without a period).
 */
export type CoverageNoteScope = 'list' | HomeListScope
export function landCoverageNote(lands: readonly LandCode[], undatedKtn?: number, where: CoverageNoteScope = 'list'): CoverageNotePart[] | null {
  const incomplete = where === 'list' ? lands.filter((land) => !LAND_COVERAGE[land].complete) : landsIncompleteFor(lands, where)
  if (!incomplete.length) return null
  const parts: CoverageNotePart[] = [{ text: where === 'list' ? 'Nicht vollständig in der Liste: ' : 'Nicht vollständig in dieser Liste: ' }]
  incomplete.forEach((land, i) => {
    if (i > 0) parts.push({ text: i === incomplete.length - 1 ? ' und ' : ', ' })
    parts.push({ text: LAND_NAME[land], href: datenlageSourceHref(land) })
    if (where === 'list' && land === 'ktn' && undatedKtn) {
      parts.push({ text: ` (${formatNumberDe(undatedKtn)} ${undatedKtn === 1 ? 'Entwurf ohne Datum steht' : 'Entwürfe ohne Datum stehen'} in keinem Zeitraum)` })
    }
  })
  parts.push({ text: '.' })
  return parts
}
