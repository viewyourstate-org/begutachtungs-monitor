/**
 * A cell of the monitor's own account of its sources (`datenlage.ts`): its
 * two answers (what the source publishes, what the monitor reads of it), its
 * mark and its label in words. Pure module (auto-imported; vitest imports it
 * relatively).
 */

/**
 * A cell answers two questions (maintainer, 04.12.2026): what the SOURCE
 * publishes for the step, and what the MONITOR reads of that. The union
 * keeps the impossible cells out: no answer of the monitor where the source publishes nothing, and
 * „vom Monitor selbst zugeordnet" (`derived`) as the label only there.
 *
 *  - `published`, `partial`: the source publishes all of it or a part (all:
 *    no known gap among the drafts the step concerns; a part: one proven
 *    gap, `docs/decisions/vision.md`, „What makes the fill", 14.12.2026), and
 *    the monitor reads what there is (`all`), a part of it, or nothing of it.
 *    A part or nothing is the monitor's own gap: work not done yet
 *    (maintainer, 11.12.2026). So is a limit of our parser on a complete
 *    document, or the record would blame the Land for it. What the monitor
 *    leaves out by its own rule (a private person's name, a statement's text
 *    it only links, rows behind „Weitere … lesen" up to a ceiling the words
 *    name) is `all`, and
 *    the cell's words name the rule. A gap of the source (a tie to the
 *    draft it does not publish) is `partial`; whether the
 *    monitor reads what there is stays the second answer.
 *  - `none`: the source does not publish it; `derived` where the monitor
 *    works it out itself.
 *  - `closed`: published for people, programs shut out (the source's
 *    choice, not the monitor's). Also a cell whose only place shuts programs out
 *    (a 403, a CAPTCHA, a robots.txt that excludes them or fails) where
 *    nobody could see what people find there; its text says what is known.
 *    A blocked cell is never `unknown` (maintainer, 04.12.2026).
 *  - `unknown`: nobody has looked.
 *
 * What the LAW prescribes is no step here (29.11.2026, `/rechtslage`).
 */
export type DatenlageSourceState = 'published' | 'partial' | 'none' | 'closed' | 'unknown'
export type DatenlageMonitorState = 'all' | 'part' | 'none'

/**
 * One cell: its two answers, and the words a reader reads after the cell's
 * label and a colon. A gap (every cell but „veröffentlicht" read whole)
 * says why; a cell read whole has words only where they add a fact (since
 * when, where, a limit). The words never repeat the label, are never a
 * bare „ja", „nein" or „–", start lower-case unless with a noun and end
 * without a period (`tests/datenlage.test.ts`).
 */
export type DatenlageCell =
  | { source: 'published' | 'partial'; monitor: DatenlageMonitorState; derived?: true; text?: string }
  | { source: 'none'; derived?: true; text?: string }
  | { source: 'closed'; text?: string }
  | { source: 'unknown'; text?: string }

export const DATENLAGE_MARKS = [
  'published', 'publishedPart', 'publishedNone',
  'partial', 'partialPart', 'partialNone',
  'derived', 'none', 'closed', 'unknown',
] as const

/**
 * A cell's mark: the combination of its two answers, one key each.
 * `published` is
 * „veröffentlicht" read whole, `publishedPart` read in part, `publishedNone`
 * not read; the same for `partial`. The cells of the Länder are written as
 * a mark and a text (`StateAndText`), one line each.
 */
export type DatenlageMark = (typeof DATENLAGE_MARKS)[number]

const MARK_CELL: Readonly<Record<DatenlageMark, DatenlageCell>> = {
  published: { source: 'published', monitor: 'all' },
  publishedPart: { source: 'published', monitor: 'part' },
  publishedNone: { source: 'published', monitor: 'none' },
  partial: { source: 'partial', monitor: 'all' },
  partialPart: { source: 'partial', monitor: 'part' },
  partialNone: { source: 'partial', monitor: 'none' },
  derived: { source: 'none', derived: true },
  none: { source: 'none' },
  closed: { source: 'closed' },
  unknown: { source: 'unknown' },
}

/** The cell a mark stands for, with its text where it has one. */
export function datenlageCell(mark: DatenlageMark, text?: string): DatenlageCell {
  return text ? { ...MARK_CELL[mark], text } : { ...MARK_CELL[mark] }
}

/** A cell's mark. */
export function datenlageCellMark(cell: DatenlageCell): DatenlageMark {
  switch (cell.source) {
    case 'published': return cell.monitor === 'all' ? 'published' : cell.monitor === 'part' ? 'publishedPart' : 'publishedNone'
    case 'partial': return cell.monitor === 'all' ? 'partial' : cell.monitor === 'part' ? 'partialPart' : 'partialNone'
    case 'none': return cell.derived ? 'derived' : 'none'
    default: return cell.source
  }
}

/**
 * Whether the monitor works a cell's answer out itself. Where the source
 * publishes nothing, that is the mark „vom Monitor selbst zugeordnet".
 * Beside a source that does publish it (04.12.2026) the mark and the
 * label say what the monitor reads, and the cell's words say that it
 * searches: for what it does not read (Salzburg's Vorlage), or for what the
 * source leaves out (Burgenland's Kundmachung, read since 26.12.2026 where
 * its archive names it); never beside a step published and read whole
 * (`tests/datenlage.test.ts`). Whoever asks what the monitor HAS of a step
 * asks this, not the mark (`landsIncompleteFor`).
 */
export function datenlageCellDerived(cell: DatenlageCell): boolean {
  return 'derived' in cell && cell.derived === true
}

/** What the monitor reads of a cell, where the source publishes something; null elsewhere. */
export function datenlageCellMonitor(cell: DatenlageCell): DatenlageMonitorState | null {
  return cell.source === 'published' || cell.source === 'partial' ? cell.monitor : null
}

/**
 * The words of a cell's two answers, composed into its label
 * (`datenlageCellLabel`): the source's words, then the monitor's clause
 * where it does not read what there is. Ten combinations from two small
 * maps, not ten literals.
 */
const SOURCE_DE: Readonly<Record<DatenlageSourceState, string>> = {
  published: 'veröffentlicht',
  partial: 'teilweise veröffentlicht',
  none: 'nicht veröffentlicht',
  closed: 'für Programme gesperrt',
  unknown: 'nicht erhoben',
}
const MONITOR_DE: Readonly<Record<Exclude<DatenlageMonitorState, 'all'>, string>> = {
  part: 'der Monitor liest einen Teil davon',
  none: 'der Monitor liest es nicht',
}
const DERIVED_DE = 'vom Monitor selbst zugeordnet'

/**
 * A cell in words, as `pnpm corpus:datenlage -- --todo` prints it: „veröffentlicht", „teilweise veröffentlicht, der Monitor
 * liest es nicht", „nicht veröffentlicht, vom Monitor selbst zugeordnet".
 */
export function datenlageCellLabel(cell: DatenlageCell): string {
  const monitor = datenlageCellMonitor(cell)
  const clause = monitor && monitor !== 'all' ? MONITOR_DE[monitor] : cell.source === 'none' && cell.derived ? DERIVED_DE : null
  return clause ? `${SOURCE_DE[cell.source]}, ${clause}` : SOURCE_DE[cell.source]
}

/** The words after a cell's label („teilweise veröffentlicht: Verordnungsentwürfe ohne Frist"): its text after a colon, or nothing where it has none. */
export function datenlageCellRest(cell: DatenlageCell): string {
  return cell.text ? `: ${cell.text}` : ''
}
