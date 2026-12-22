/**
 * What a list's page does to its filters before the list reads them
 * (moved from `DraftListView`, 22.12.2026): the wish „Stellungnahme
 * möglich" applied where it can be (`applyWish`), and a list without the
 * Bund reading a link without the Bund's controls (`dropBundOnly`). Pure,
 * so the filtered feed decides an address's filters as the page does; the
 * page keeps the reasons' copy and the reader's wish.
 */
import type { DraftStation, DraftStatus } from '../../types'
import { listLevelOf, listSortKeys } from './facets'
import { type DraftFilterValues, kindsWithoutBundValues } from './filters'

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
