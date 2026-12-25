/**
 * How the lines of the vision's checklist open (`VisionListenzeilen`): the
 * address that opens or closes one, the one that leads to it from elsewhere,
 * the one that leads to a section,
 * the columns they share with their head, and the ground of the entries to
 * begin with. Pure module.
 */
import type { LocationQuery, RouteLocationRaw } from 'vue-router'
import { VISION_DOC_PARAM, visionZeileId } from '#shared/utils/visionAddress'

/** A line of either list, opened and in view: unlike the click on a line, a step in the history. */
export function visionZeileTo(query: LocationQuery, key: string): RouteLocationRaw {
  return { query: { ...query, [VISION_DOC_PARAM]: key }, hash: `#${visionZeileId(key)}` }
}

/** A section of the page one is on. With the query: a bare hash would drop it, and with it whose list is chosen. */
export function visionAbschnittTo(query: LocationQuery, id: string): RouteLocationRaw {
  return { query, hash: `#${id}` }
}

/** The address that opens a line, or closes it again; what else the address holds stays, and the hash goes, so nothing scrolls. */
export function visionToggleTo(query: LocationQuery, param: string, ziel: string, offen: string | null): RouteLocationRaw {
  const { [param]: _own, ...rest } = query
  return { query: offen === ziel ? rest : { ...rest, [param]: ziel } }
}

/** What an address asks for: the first of several values, null for one that is not among them. */
export function visionOpenAt(value: unknown, keys: readonly string[]): string | null {
  const first = Array.isArray(value) ? value[0] : value
  return typeof first === 'string' && keys.includes(first) ? first : null
}

/** The checklist's columns on a wide sheet: document, structure, entries. For its head and lines. */
export const VISION_LISTE_COLUMNS = '@[44rem]:grid @[44rem]:grid-cols-[11.75rem_10.5rem_minmax(0,1fr)] @[44rem]:gap-x-6'

/** The ground of an entry to begin with, in the list and its legend. The padding and the edge are taken back outside, so that the boxes stay in one column. The ground is that of every place to act; the edge is darker than theirs, because here it is the sign (3.2:1 or more on every ground it stands on, WCAG 1.4.11). */
export const VISION_ANFANG_CLASS = '-mx-1.5 -my-1 rounded-md border border-accent-400 bg-accent-50 px-[0.3125rem] py-[0.1875rem]'
