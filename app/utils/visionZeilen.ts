/**
 * How the lines of the vision's checklist open (`VisionListenzeilen`): the
 * address that opens or closes one, and the columns they share with their
 * head. Pure module.
 */
import type { LocationQuery, RouteLocationRaw } from 'vue-router'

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
