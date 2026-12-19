/**
 * What the parts of a `/datenlage` sheet share (`DatenlageMatrix`, its
 * legend and its two panels): the addresses that open and close a row or a
 * step, and the scroll margins that keep a target clear of the sticky head.
 * Pure module.
 */
import type { LocationQuery, RouteLocationRaw } from 'vue-router'
import { DATENLAGE_SOURCE_PARAM, DATENLAGE_STEP_PARAM } from '#shared/utils/datenlageAddress'

/** The query without what opens something: one thing at a time, and the hash goes, so nothing scrolls. */
export function datenlageRestOfQuery(query: LocationQuery): LocationQuery {
  const { [DATENLAGE_SOURCE_PARAM]: _source, [DATENLAGE_STEP_PARAM]: _step, ...rest } = query
  return rest
}

/** The address that opens a source or a step, or closes it when it is the open one. */
export function datenlageToggleTo(query: LocationQuery, param: string, id: string, isOpen: boolean): RouteLocationRaw {
  const rest = datenlageRestOfQuery(query)
  return { query: isOpen ? rest : { ...rest, [param]: id } }
}

/** The address that opens a step and brings its column into view (the fold „Was die Schritte heißen"). */
export function datenlageStepLink(query: LocationQuery, id: string): RouteLocationRaw {
  return { query: { ...datenlageRestOfQuery(query), [DATENLAGE_STEP_PARAM]: id }, hash: `#${id}` }
}

/** The scroll margin of a step's or phase's head and of a fold: the sticky head's height and air. */
export const DATENLAGE_HEAD_SCROLL = 'scroll-mt-16'

/**
 * A row's scroll margin is the sticky head's own height, measured by the
 * sheet (`--datenlage-head`), so a row followed by its address (`#tirol`)
 * lands with its top edge under the bar that sticks below the head
 * (`SUBGROUP_HEAD`, 3rem, 19.12.2026). The head's height
 * differs by sheet and width; without JavaScript the fixed fallback stays.
 */
export const DATENLAGE_ROW_SCROLL = 'scroll-mt-[calc(var(--datenlage-head,4rem)+3rem)]'

/**
 * The same margin for what takes keyboard focus under the head: the links
 * and folds of an opened row or step. The browser scrolls a focused element
 * into view by its own margin, not its row's.
 */
export const DATENLAGE_FOCUS_SCROLL = '[&_a]:scroll-mt-[calc(var(--datenlage-head,4rem)+3rem)] [&_summary]:scroll-mt-[calc(var(--datenlage-head,4rem)+3rem)]'
