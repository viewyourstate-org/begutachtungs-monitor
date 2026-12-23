/**
 * What the two tables of `/vision` share (`VisionMatrix`): the five states a
 * mark draws, a row as the table takes it, and the address that opens or
 * closes one. Pure module.
 */
import type { LocationQuery, RouteLocationRaw } from 'vue-router'

/**
 * Full, a part, missing, closed to programs, and full with a dash: the
 * station has no answer of its own and says so (the example's goal). A cell
 * without a mark is a question that does not concern the station.
 */
export type VisionMarkKind = 'ja' | 'teils' | 'fehlt' | 'gesperrt' | 'entfaellt'

export interface VisionSpalte {
  key: string
  name: string
  /** The name on a phone, where the full one does not fit a sixth of the width. */
  kurz?: string
  /** A second line under the name, on a wide sheet only: never the only place a fact stands. */
  dazu?: string
}
export interface VisionZelle {
  mark: VisionMarkKind | null
  /** What the mark says, for a screen reader. */
  worte: string
}
export interface VisionZeile<K extends string = string> {
  /** The row's anchor and its value in the address. */
  id: string
  key: K
  name: string
  zellen: readonly VisionZelle[]
}

/** The address that opens a row of one table, or closes it; what the other table shows stays, and the hash goes, so nothing scrolls. */
export function visionToggleTo(query: LocationQuery, param: string, id: string, isOpen: boolean): RouteLocationRaw {
  const { [param]: _own, ...rest } = query
  return { query: isOpen ? rest : { ...rest, [param]: id } }
}

/** The row an address opens: its id, the first of several, or null for anything that names none. */
export function visionOpenRow(value: unknown, ids: readonly string[]): string | null {
  const id = Array.isArray(value) ? value[0] : value
  return typeof id === 'string' && ids.includes(id) ? id : null
}
