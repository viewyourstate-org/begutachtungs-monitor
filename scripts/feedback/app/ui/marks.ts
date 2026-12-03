import type { RewriteWarning } from '../../types'

export interface Part {
  text: string
  mark: boolean
}

/** The words a warning points at: an address, a number, a name. */
export function marksOf(warnings: readonly RewriteWarning[], kinds?: readonly RewriteWarning['kind'][]): string[] {
  return warnings.flatMap((w) => 'match' in w && (!kinds || kinds.includes(w.kind)) ? [w.match] : [])
}

/** The text in parts, every occurrence of a mark highlighted; overlaps are joined. */
export function splitMarks(text: string, marks: readonly string[]): Part[] {
  const ranges: [number, number][] = []
  for (const m of marks) {
    if (!m) continue
    for (let i = text.indexOf(m); i >= 0; i = text.indexOf(m, i + m.length)) ranges.push([i, i + m.length])
  }
  ranges.sort((a, b) => a[0] - b[0])
  const parts: Part[] = []
  let at = 0
  for (const [start, end] of ranges) {
    if (end <= at) continue
    const from = Math.max(start, at)
    if (from > at) parts.push({ text: text.slice(at, from), mark: false })
    const last = parts[parts.length - 1]
    if (last?.mark && from === at) last.text += text.slice(from, end)
    else parts.push({ text: text.slice(from, end), mark: true })
    at = end
  }
  if (at < text.length) parts.push({ text: text.slice(at), mark: false })
  return parts
}
