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
import type { LandCode } from '#shared/types'
import { DATENLAGE_SOURCES } from '#shared/utils/datenlage'
import { datenlageCellDerived, datenlageCellMark, type DatenlageMark } from '#shared/utils/datenlageCell'
import { type FacetReasons, type FacetsStanding, listSortKeys, rowTotal } from '#shared/utils/draftList/facets'
import { FACETS_DE } from '#shared/utils/draftList/filters'
import { coverageParts, type CoverageNotePart, listCoverageParts } from '#shared/utils/draftList/coverage'
import { countLabelHasGap, routeOptionsDe, type RowKinds, rowNounDe } from '#shared/utils/draftList/notes'
import type { ArtView, BegutachtungFilter, NormFilter, RouteFilter } from '#shared/utils/draftList/view'
import { DRAFT_STATION_ORDER, draftStationLabel, type StationLevel } from '#shared/utils/draftStations'
import { countLabelDe } from '#shared/utils/format'
import { gpSpanLabelDe, gpWindow } from '#shared/utils/gp'
import { LAND_DRAFTS_CLOSED } from '#shared/utils/laender'
import type { CoverageRow } from '#shared/utils/laenderCoverage'
import { gpOfferedIn, gpSpanDatesDe, LAND_PERIODS, type LandPeriodCalendars, landPeriodSpanLabelDe, landtagValue, type PeriodView } from '#shared/utils/periodCalendar'

// Moved to `shared/utils/draftList/` so the server reads a list as the page
// does; re-exported here so the importers stay as they are.
export { VON_KIND_PARAM, FACETS_DE, withImpliedKinds, kindsWithoutBundValues, kindsOnlyImplied, viewOfOldAddress, AFTER_MOVING_PARAM, parseAfterMoving, viewOfQuery, draftFiltersFromQuery, draftApiQuery, draftUrlQuery, SPAN_CLEARED, sameDraftFilters } from '#shared/utils/draftList/filters'
export type { SortKey, EuFilter, DraftQueryFilters, DraftFilterValues } from '#shared/utils/draftList/filters'
export { ROUTES, ALL_ARTS, UNZUGEORDNET_VIEW, isLawNorm, coherentView, sameView, kindsAdmit, viewAdmitsOpenVorlage, antragRowsOf, ANTRAG_KINDS, antragOhneRowsOf, moversApplyTo, afterMovingApplyTo, coherentAfterMoving, viewAdmitsBundLaw, viewAdmitsLandLaw, coherentMovers } from '#shared/utils/draftList/view'
export type { NormFilter, BegutachtungFilter, RouteFilter, ArtView } from '#shared/utils/draftList/view'
export { routeOptionsDe, emptyTermOf, oneLandGenitiveDe, laenderFailedTerm, rowNounDe, countLabelHasGap, pendingHalvesLine, antragOhneGapDe, treatyGapNotes, antragGapNotes, COMMITTEE_MOTIONS_UNREAD, withoutDraftGapDe, routeButtonLabelDe, antragPathSpanDe, ANTRAG_ROUTE_UNAVAILABLE, COMMITTEE_ROUTE_UNAVAILABLE, begutachtungGapReason, begutachtungGapShort, lawsReachNoteDe, ohneSilentNoteDe, registerReachNote, ohneUnreadCounts, ohneUnreadNoteDe, routeUnknownCounts, routeUnknownNoteDe } from '#shared/utils/draftList/notes'
export { rowTotal, searchBundHalves, viewAdmitsDraft, routesOfMinisterialentwurf, viewAdmitsMinisterialentwurf, afterMovingAdmitsRow, rowKindsStanding, joinAntragLaws, antragDraftsKnownOf, antragStandsIn, bundLawStandsIn, federalLawsOf, treatyRowsOf, draftRowsOf, fullTextAdmitsView, fullTextAppliesTo, viewAdmitsSearchHit, treatyStationOf, openVorlageStationOf, antragStationOf, openVorlagenAtStations, antraegeAtStations, withoutDraftRowsOf, facetReasonsFor, facetOptionReasonsFor, facetUnavailableNote, appliedViewOf, facetsStanding, coherentStanding, withoutDraftRequests, isWithoutDraft, coherentFilters, draftKindArt, listLevelOf, listSortKeys } from '#shared/utils/draftList/facets'
export type { ListRowKind, FacetSources, FacetAnswers, FacetReasons, FacetsStanding } from '#shared/utils/draftList/facets'
export type { RowKinds, AntragDraftsKnown, DraftCountInput } from '#shared/utils/draftList/notes'
export { halfState, lateHalves, unionGps } from '#shared/utils/draftList/halves'
export type { HalfState } from '#shared/utils/draftList/halves'
export type { CoverageNotePart } from '#shared/utils/draftList/coverage'
export { activeFilterChips } from '#shared/utils/draftList/filterChips'
export { draftCountLineDe } from '#shared/utils/draftList/countLine'
export type { FilterChipKey } from '#shared/utils/draftList/filterChips'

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

/** The given Länder that do not give this homepage list every row it could hold, in their order; one whose drafts are not read has its own sentence (`landDraftsClosedDe`). */
export function landsIncompleteFor(lands: readonly LandCode[], list: HomeListScope): LandCode[] {
  const { steps, whole } = HOME_LIST_STEPS[list]
  return lands.filter((land) => !LAND_DRAFTS_CLOSED.includes(land)).filter((land) => {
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
  if (where === 'list') return listCoverageParts(lands, undatedKtn)
  const incomplete = landsIncompleteFor(lands, where)
  if (!incomplete.length) return null
  return coverageParts(incomplete, 'Nicht vollständig in dieser Liste: ')
}
