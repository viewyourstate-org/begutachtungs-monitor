/**
 * What the gaps of one place are held to (`shared/utils/mergeGaps.ts`;
 * `docs/decisions/ui.md`, „Gaps that stand together say each lead word
 * once"): the two checks the frozen lists and the lists with today's closed
 * sources share.
 */
import type { ListGap } from '../../shared/utils/draftList/notes'
import { splitGap } from '../../shared/utils/gaps'

/** The lead words said more than once, but for a gap with a button of its own (the Länder asked again). */
export function leadWordsTwice(gaps: readonly ListGap[]): string[] {
  const kinds = gaps.filter((g) => g.kind && !g.parts.some((p) => p.link && 'action' in p.link)).map((g) => g.kind!)
  return kinds.filter((k, i) => kinds.indexOf(k) !== i)
}

/** Whether a gap's reason opens with a word that points back: other gaps can stand between the two. */
export function pointsBack(text: string): boolean {
  const rest = splitGap(text)?.rest
  return rest !== undefined && /[.;] (?:Sie|sie|Er|er|Es|es|Ihre|ihre|Seine|seine)\s/.test(rest)
}
