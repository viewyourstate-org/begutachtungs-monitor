/**
 * Which Anliegen an address below `/bund` names (25.12.2026), for the four
 * page files, one per kind, that all draw `AnliegenPage`. A file per kind
 * and not a changing segment, as the Nationalrat's items have
 * (`bund/[kind]/[gp]/[inr].vue`): that segment is taken by those items, and
 * a Petition an den Bundesrat has no period.
 */
import type { RouteLocationNormalized } from 'vue-router'
import type { AnliegenKind, AnliegenRoot } from '#shared/types'
import { BUNDESRAT_SEGMENT, anliegenIsBundesrat, anliegenPath, anliegenRootOf } from '#shared/utils/anliegen'

/** The item of `kind` a route's number and period name, however the period is cased or the number padded; null where they name none. */
export function anliegenRootOfRoute(kind: AnliegenKind, route: Pick<RouteLocationNormalized, 'params'>): AnliegenRoot | null {
  const { gp, nr } = route.params as Record<string, unknown>
  return anliegenRootOf(anliegenIsBundesrat(kind) ? BUNDESRAT_SEGMENT : String(gp ?? '').toUpperCase(), kind, String(nr ?? ''))
}

/**
 * One address per item, as on the item page of a Vorlage: a lowercased
 * period or a zero-padded number 301s to the canonical address, query and
 * anchor along; an address that names no item is left to the page's
 * `validate`.
 */
export function canonicalAnliegen(kind: AnliegenKind, to: RouteLocationNormalized) {
  const root = anliegenRootOfRoute(kind, to)
  if (!root) return
  const { gp, nr } = to.params as Record<string, unknown>
  if (nr !== String(root.inr) || (!anliegenIsBundesrat(kind) && gp !== root.gp)) {
    return navigateTo({ path: anliegenPath(root), query: to.query, hash: to.hash }, { redirectCode: 301 })
  }
}
