/**
 * Where the three draft halves of a list stand, and the periods they
 * offer (moved from `app/utils/draftFilters.ts`, 22.12.2026, so the rows
 * the server reads for a list are decided by the same states as the
 * page's: `listRowsOf`).
 */
import { romanToInt } from '../gp'

/**
 * Where one half of `/entwuerfe` stands (12.11.2026): not asked for, on its
 * way, there, or failed.
 *
 * `loading` covers two cases the page treats alike: the first answer is
 * still out, and the server's render passed its deadline without it — the
 * payload then carries `null`, so the browser starts in the same state the
 * server rendered (`useDraftHalves`). An error wins over stale data: a half
 * that failed is said to have failed, never counted from an older answer.
 */
export type HalfState = 'off' | 'loading' | 'ready' | 'failed'

export function halfState(wanted: boolean, data: unknown, error: unknown): HalfState {
  if (!wanted) return 'off'
  if (error) return 'failed'
  return data ? 'ready' : 'loading'
}

/**
 * The halves the list is still waiting for while it already shows rows:
 * every half on its way except the one that carries the page, whose wait
 * is the list's own loading state.
 */
/* `NoInfer`: the halves are the keys of `states`, never only the lead's
 * literal — inferred from `lead`, a literal `{ me, ris }` failed the check. */
export function lateHalves<H extends string>(lead: NoInfer<H>, states: Record<H, HalfState>): H[] {
  return (Object.keys(states) as H[]).filter((half) => half !== lead && states[half] === 'loading')
}

/**
 * Both halves know the periods and the ressorts; the union is the menu — the
 * union of the halves that are ASKED FOR (the caller passes nothing for a
 * half it did not fetch). Under an Art filter the menu therefore names the
 * Ressorts of the half on the page: a Ressort that could only empty the list
 * is not a choice.
 *
 * Newest period first, by the NUMBER the Roman code stands for — comparing
 * the strings would put XXVIII before XXX, and the table reaches far enough
 * that this stops being hypothetical.
 */
export function unionGps(...halves: (readonly string[] | undefined)[]): string[] {
  const all = new Set(halves.flatMap((h) => h ?? []))
  return [...all].sort((a, b) => (romanToInt(b) ?? 0) - (romanToInt(a) ?? 0))
}
