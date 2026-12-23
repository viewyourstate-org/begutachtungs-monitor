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
  /** A station only some laws pass (the EU's directive): a grey dot in the head, and the line from it dashed. */
  manchmal?: boolean
}
export interface VisionZelle {
  mark: VisionMarkKind | null
  /** What the mark says, for a screen reader. */
  worte: string
}
export interface VisionZeile<K extends string = string> {
  /** The row's anchor. */
  id: string
  /** The row in the address: `?quelle=tirol`. */
  adresse: string
  key: K
  name: string
  zellen: readonly VisionZelle[]
}

/** What an address opens in a table: one cell of a row (`spalte`, a column's key), or the row with all of them. */
export interface VisionOffen { zeile: string; spalte: string | null }

/** `tirol` for the row, `tirol.vorlage` for one cell of it. */
const wert = ({ zeile, spalte }: VisionOffen) => (spalte ? `${zeile}.${spalte}` : zeile)

/** The address that opens a cell or a row of one table, or closes it again; what the other table shows stays, and the hash goes, so nothing scrolls. */
export function visionToggleTo(query: LocationQuery, param: string, ziel: VisionOffen, offen: VisionOffen | null): RouteLocationRaw {
  const { [param]: _own, ...rest } = query
  const isOpen = offen !== null && wert(offen) === wert(ziel)
  return { query: isOpen ? rest : { ...rest, [param]: wert(ziel) } }
}

/** The address that opens a cell and brings its row into view, from elsewhere on the page: `?quelle=tirol.vorlage#tirol`. What the other table shows stays. */
export const visionOpenTo = (query: LocationQuery, param: string, ziel: VisionOffen): RouteLocationRaw =>
  ({ query: { ...query, [param]: wert(ziel) }, hash: `#${ziel.zeile}` })

/**
 * What an address opens: the first of several values, null for a row that is
 * not there. A row with a column nobody knows opens whole, so an address
 * survives a column that is renamed.
 */
export function visionOpenAt(value: unknown, zeilen: readonly string[], spalten: readonly string[]): VisionOffen | null {
  const first = Array.isArray(value) ? value[0] : value
  if (typeof first !== 'string') return null
  const [zeile, spalte] = first.split('.')
  if (!zeile || !zeilen.includes(zeile)) return null
  return { zeile, spalte: spalte && spalten.includes(spalte) ? spalte : null }
}
