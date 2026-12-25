/**
 * One address per page of one thing (a draft, a law, an Anliegen, an EU
 * act). The router matches path words in any case, and a messenger's
 * autocorrect or a register's padding writes the rest differently, so the
 * same page answered under several addresses, each naming itself canonical
 * (`app.vue`). A page hands its own address over (`draftPath`, `itemPath`,
 * `landDraftPath`, …) once the route names something, and any other spelling
 * goes there with a 301. Query and anchor go along: a comparison's
 * `?von=…&bis=…` and a section's `#…` are what the link was shared for.
 */
import type { RouteLocationNormalized } from 'vue-router'

export function toCanonicalAddress(to: Pick<RouteLocationNormalized, 'path' | 'query' | 'hash'>, path: string) {
  if (to.path.replace(/\/$/, '') === path) return
  return navigateTo({ path, query: to.query, hash: to.hash }, { redirectCode: 301 })
}
