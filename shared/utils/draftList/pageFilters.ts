/**
 * What a list's page does to its filters before the list reads them
 * (moved from `DraftListView`, 22.12.2026): the wish „Stellungnahme
 * möglich" applied where it can be (`applyWish`), and a list without the
 * Bund reading a link without the Bund's controls (`dropBundOnly`). Pure,
 * so the filtered feed decides an address's filters as the page does; the
 * page keeps the reasons' copy and the reader's wish.
 */
import type { DraftStation, DraftStatus } from '../../types'
import { type LandPeriodCalendars, LAND_PERIODS, type PeriodView, coherentSpan, customSpanOf, periodViewFor } from '../periodCalendar'
import { listLevelOf, listSortKeys } from './facets'
import { type DraftFilterValues, draftFiltersFromQuery, kindsOnlyImplied, kindsWithoutBundValues } from './filters'
import type { ListSources } from './requests'
import type { RouteFilter } from './view'

/**
 * The stations where no row can take a Stellungnahme, so „Stellungnahme
 * möglich" is unavailable there: after the Kundmachung nothing can be
 * filed. Not „Parlament" (03.10.2026): the window runs to the end of the
 * parliamentary procedure, through the Bundesrat. The page names each
 * one's reason (`OPEN_UNAVAILABLE` in `DraftListView`).
 */
export const OPEN_UNAVAILABLE_STATIONS = ['bgbl'] as const satisfies readonly DraftStation[]
export type OpenUnavailableStation = (typeof OPEN_UNAVAILABLE_STATIONS)[number]

/** The station whose tab makes „Stellungnahme möglich" unavailable, or null where some row can take one (and under several stations or none). */
export function openUnavailableAt(stations: readonly DraftStation[]): OpenUnavailableStation | null {
  const only = stations.length === 1 ? stations[0]! : null
  return only && (OPEN_UNAVAILABLE_STATIONS as readonly DraftStation[]).includes(only) ? (only as OpenUnavailableStation) : null
}

/**
 * The status the list applies for the reader's wish (03.10.2026). Under a
 * tab where the chip is unavailable it KEEPS its state on the page, but the
 * filter steps back: applied there it would empty the list by definition,
 * so the address then carries no `status=open`. An old `?status=closed`
 * link is its own state (its chip clears it); the stations leave it alone.
 */
export function applyWish(status: DraftStatus, wantsOpen: boolean, stations: readonly DraftStation[]): DraftStatus {
  if (status === 'closed') return status
  return wantsOpen && !openUnavailableAt(stations) ? 'open' : 'all'
}

/** The filters `dropBundOnly` may drop. */
export type BundOnlyFilters = Pick<DraftFilterValues, 'weg' | 'ministry' | 'thema' | 'eingebracht' | 'sort' | 'reversed'>

/**
 * „Ministerium" and „Themen" are the Bund's (a Land's draft carries
 * neither), so a list without the Bund has no such controls (10.12.2026).
 * A link that names one anyway is read without it, and the write-back takes
 * it out of the address: a filter the page cannot show must not narrow it.
 * The kind only the Ministerium or the Klub set implied goes with it
 * (`kindsWithoutBundValues`); a kind the address names stays. „Eingebracht
 * von" too (17.12.2026): the Länder record no movers here. And the order by
 * Stellungnahmen (`listSortKeys`): an old link that names it opens the list
 * by Frist.
 *
 * What changes, as a patch: empty where nothing does, and always on the
 * Bund's list. `query` is the address the list arrived with.
 */
export function dropBundOnly(f: BundOnlyFilters, bund: boolean, query: Record<string, unknown>): Partial<BundOnlyFilters> {
  if (bund) return {}
  const patch: Partial<BundOnlyFilters> = {}
  const kept = kindsWithoutBundValues(f.weg, query)
  if (kept.length !== f.weg.length) patch.weg = kept
  if (f.ministry) patch.ministry = ''
  if (f.thema.length) patch.thema = []
  if (f.eingebracht) patch.eingebracht = ''
  if (!listSortKeys(listLevelOf(bund)).includes(f.sort)) {
    patch.sort = 'frist'
    patch.reversed = false
  }
  return patch
}

/**
 * An address's filters with the span the calendar in view offers: a `gp`
 * or `landtag` it does not offer falls to its running span
 * (`coherentSpan`), and a span of the reader's own it cannot place is
 * dropped (`customSpanOf`). What `useDraftFilters` reads an address as.
 */
export function spanFiltersOfQuery(query: Record<string, unknown>, view: PeriodView): DraftFilterValues {
  const f = draftFiltersFromQuery(query)
  const range = customSpanOf(f.von, f.bis) ? { von: f.von, bis: f.bis } : { von: '', bis: '' }
  return { ...f, ...coherentSpan(f, view), ...range }
}

/** The kinds only a value ticked (`kindsOnlyImplied`) that are still ticked. */
export function impliedKindsIn(implied: readonly RouteFilter[], weg: readonly RouteFilter[]): RouteFilter[] {
  return implied.filter((k) => weg.includes(k))
}

/**
 * The filters a list settles on for an address it arrives with, before it
 * asks a source (22.12.2026): the address read against the calendar of the
 * list's sources (`spanFiltersOfQuery`), the wish „Stellungnahme möglich"
 * applied (`applyWish`), the Bund's controls dropped on a list without the
 * Bund (`dropBundOnly`), and the kinds only a value ticked, as far as they
 * are still ticked. The page runs these steps on arrival
 * (`DraftListView`), and the filtered feed calls this to read an address as
 * the page does. What the list then writes back (`listRowsOf`'s
 * `coherent`) waits for the answers and is not part of it.
 */
export function listFiltersOfQuery(
  query: Record<string, unknown>,
  sources: ListSources,
  calendars: LandPeriodCalendars = LAND_PERIODS,
): DraftFilterValues & { impliedKinds: RouteFilter[] } {
  let f = spanFiltersOfQuery(query, periodViewFor(sources.bund, sources.laender, calendars))
  f = { ...f, status: applyWish(f.status, f.status === 'open', f.stations) }
  f = { ...f, ...dropBundOnly(f, sources.bund, query) }
  return { ...f, impliedKinds: impliedKindsIn(kindsOnlyImplied(query), f.weg) }
}
