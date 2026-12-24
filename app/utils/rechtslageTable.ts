/**
 * The addresses of `/rechtslage`'s tables (`RechtslageTable` and the page's
 * links between them): the page's one open row stands in the query
 * (`RECHTSLAGE_ROW_PARAM`), as the open line of `/vision/aenderungen` does
 * (`visionZeilen.ts`). Pure module.
 */
import type { LocationQuery, RouteLocationRaw } from 'vue-router'
import { RECHTSLAGE_ROW_PARAM } from '#shared/utils/rechtslage'

/** The row the address opens, if one. */
export function rechtslageOpenRow(query: LocationQuery): string | null {
  const value = query[RECHTSLAGE_ROW_PARAM]
  return typeof value === 'string' && value ? value : null
}

/** The query without the open row. */
function restOfQuery(query: LocationQuery): LocationQuery {
  const { [RECHTSLAGE_ROW_PARAM]: _row, ...rest } = query
  return rest
}

/**
 * A row's own control: it opens the row, or closes it when it is the open
 * one. The hash goes, so nothing scrolls (a change of the query alone never
 * does, `app/router.options.ts`).
 */
export function rechtslageToggleTo(query: LocationQuery, id: string): RouteLocationRaw {
  const rest = restOfQuery(query)
  return { query: rechtslageOpenRow(query) === id ? rest : { ...rest, [RECHTSLAGE_ROW_PARAM]: id } }
}

/** A link from elsewhere on the page to a row: it opens the row and brings it into view. */
export function rechtslageRowLink(query: LocationQuery, id: string): RouteLocationRaw {
  return { query: { ...restOfQuery(query), [RECHTSLAGE_ROW_PARAM]: id }, hash: `#${id}` }
}
