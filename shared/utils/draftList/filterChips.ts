/**
 * The closed panel's chips of a list of drafts (moved from
 * `app/utils/draftFilters.ts`, 22.12.2026), so the filtered feed names a
 * list's filters in the page's words (`listFeedFilterLabelsDe`).
 */
import type { AfterMovingFilter } from '../antragAfterMoving'
import type { StationLevel } from '../draftStations'
import { gpSpanDatesDe, LAND_PERIODS, type LandPeriodCalendars, landPeriodChipDe, landtagParts, type PeriodView, windowDatesDe } from '../periodCalendar'
import { AFTER_MOVING_DE } from './afterMoving'
import { type DraftFilterValues, FACETS_DE } from './filters'
import { moverChipDe, type MoverFilter } from './movers'
import { routeButtonLabelDe } from './notes'
import type { BegutachtungFilter, NormFilter, RouteFilter } from './view'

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
