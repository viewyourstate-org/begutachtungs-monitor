/**
 * Attaches the start of the Frist the ministry recorded in RIS to list-81
 * rows (`DraftSummary.fristStart`, decided 28.11.2026,
 * `shared/utils/fristStart.ts`).
 *
 * PURE MODULE — only type imports, so vitest runs it directly. The budgeted
 * read of the maps is `fristStartService.ts`.
 *
 * ENRICHMENT, never a precondition: a row the map does not pair, or a period
 * whose map was not at hand, keeps its row as it was and the page counts
 * from Einlangen. Each map is matched only to rows of ITS period: `inr`
 * restarts at 1 in every period, so a carried-over row of the period before
 * would otherwise get the start of another draft with the same number.
 */
import type { DraftSummary, RisMapRow } from '../../../shared/types'

/** One period's RIS map, as much of it as this step reads. */
export interface FristStartMap {
  gp: string
  rows: readonly Pick<RisMapRow, 'inr' | 'risBeginn'>[]
}

/**
 * `rows` with `fristStart` set wherever a map of the row's own period pairs
 * it with a RIS record that carries a start. Rows without one come back
 * unchanged (no `fristStart` key), and a missing map (`null`) changes
 * nothing.
 */
export function attachFristStart<T extends DraftSummary>(rows: readonly T[], maps: readonly (FristStartMap | null)[]): T[] {
  const byGp = new Map<string, Map<number, string>>()
  for (const map of maps) {
    if (!map) continue
    const starts = new Map<number, string>()
    for (const r of map.rows) if (r.risBeginn) starts.set(r.inr, r.risBeginn)
    byGp.set(map.gp, starts)
  }
  if (!byGp.size) return [...rows]
  return rows.map((row) => {
    const start = byGp.get(row.gp)?.get(row.inr)
    return start ? { ...row, fristStart: start } : row
  })
}
