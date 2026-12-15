/**
 * A cell of `/datenlage`, on every sheet of the page: its two answers (what
 * the source publishes, what the monitor reads of it), its mark, its label
 * in words, and the legend and fold that explain the marks
 * (`docs/decisions/ui.md`, „A grid of states is a matrix of marks"). The
 * drafts' rows and steps are `datenlage.ts`'s, the other sheets'
 * `datenlageEu.ts`'s and `datenlageAnliegen.ts`'s; the figures
 * `datenlageFigures.ts`'s.
 *
 * German copy lives here, beside the keys, so a second language can replace
 * it without touching the page. Pure module (auto-imported; vitest imports
 * it relatively).
 */

/**
 * A cell answers two questions (maintainer, 04.12.2026): what the SOURCE
 * publishes for the step, and what the MONITOR reads of that. Its mark
 * draws both, the source as the fill and the monitor as the frame
 * (`DatenlageMark.vue`); why one mark answers both is in
 * `docs/decisions/ui.md`. The union keeps the impossible cells
 * out: no answer of the monitor where the source publishes nothing, and
 * „vom Monitor selbst zugeordnet" (`derived`) only there.
 *
 *  - `published`, `partial`: the source publishes all of it or a part (all:
 *    no known gap among the drafts the step concerns; a part: one proven
 *    gap, `docs/decisions/ui.md`, „What makes the fill", 14.12.2026), and
 *    the monitor reads what there is (`all`), a part of it, or nothing of it.
 *    A part or nothing is the monitor's own gap: work not done yet
 *    (maintainer, 11.12.2026). What the monitor leaves out by its own rule
 *    (a private person's name, a statement's text it only links, rows
 *    behind „Weitere … lesen" up to a ceiling the words name) is `all`, and
 *    the cell's words name the rule. A gap of the source (a tie to the
 *    draft it does not publish) is `partial` in the fill; whether the
 *    monitor reads what there is stays the frame's answer.
 *  - `none`: the source does not publish it; `derived` where the monitor
 *    works it out itself.
 *  - `closed`: published for people, programs shut out (the source's
 *    choice, not the monitor's). Also a cell whose only place shuts programs out
 *    (a 403, a CAPTCHA, a robots.txt that excludes them or fails) where
 *    nobody could see what people find there; its text says what is known.
 *    A blocked cell is never `unknown` (maintainer, 04.12.2026).
 *  - `unknown`: nobody has looked.
 *
 * „Nicht im Monitor" is no answer: a row the monitor leaves out entirely
 * is a row without marks (Wien's petition, `DatenlageSheetAbsentRow`). What the LAW prescribes is
 * no step here (29.11.2026, `/rechtslage`).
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

/**
 * A cell's mark: the combination of its two answers, one key each, in the
 * order an opened step groups them (`DATENLAGE_MARK_ORDER`). `published` is
 * „veröffentlicht" read whole, `publishedPart` read in part, `publishedNone`
 * not read; the same for `partial`. The cells of the Länder are written as
 * a mark and a text (`StateAndText`), one line each.
 */
export type DatenlageMark =
  | 'published' | 'publishedPart' | 'publishedNone'
  | 'partial' | 'partialPart' | 'partialNone'
  | 'derived' | 'none' | 'closed' | 'unknown'

export const DATENLAGE_MARK_ORDER: readonly DatenlageMark[] = [
  'published', 'publishedPart', 'publishedNone',
  'partial', 'partialPart', 'partialNone',
  'derived', 'none', 'closed', 'unknown',
]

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
 * publishes nothing, that is the mark „vom Monitor selbst zugeordnet" (the
 * hatch). Beside a source that does publish it (04.12.2026: Burgenland's
 * Kundmachung, which its archive names and the reader drops) the mark and
 * the label say what the monitor reads, „liest es nicht", and the cell's
 * words say that it searches; only with `monitor: 'none'`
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
 * A cell in words, as an opened row, an opened step and a mark's hidden
 * text say it: „veröffentlicht", „teilweise veröffentlicht, der Monitor
 * liest es nicht", „nicht veröffentlicht, vom Monitor selbst zugeordnet".
 */
export function datenlageCellLabel(cell: DatenlageCell): string {
  const monitor = datenlageCellMonitor(cell)
  const clause = monitor && monitor !== 'all' ? MONITOR_DE[monitor] : cell.source === 'none' && cell.derived ? DERIVED_DE : null
  return clause ? `${SOURCE_DE[cell.source]}, ${clause}` : SOURCE_DE[cell.source]
}

/** A soft hyphen: where a column head may break, and only there. Every sheet's heads use it. */
export const SHY = '\u00AD'

/**
 * The word over a counted figure, wherever the page shows one: under a
 * cell's words in an opened row or step and under a row's summary
 * (`DatenlageFigureNote`). This page counts what is there; `/genauigkeit`
 * measures how often the monitor is right and says „Gemessen". „Gezählt" is
 * the word `/zahlen` gives its counts (`docs/decisions/measuring.md`).
 */
export const DATENLAGE_FIGURE_DE = {
  counted: 'Gezählt',
} as const

/**
 * The marks of the overview (03.12.2026): each cell a mark, the words one
 * click away (an opened source, an opened step), so where a step is thin
 * shows without reading 110 cells.
 *
 * TWO CHANNELS, ONE MARK (maintainer, 04.12.2026, after two first readers'
 * tests and six mocked variants): the FILL is the source, dark for all,
 * grey for a part, white for nothing, the hatch where the monitor works out
 * what the source does not name; the FRAME is the monitor, solid where it
 * reads what there is, brackets for a part, dotted where it does not read
 * it; a small dot without a frame is „nicht erhoben". The component draws a
 * mark from a cell (`DatenlageMark.vue`); which words stand for which fill
 * and frame is this module's.
 */

/** One entry of the legend and of the fold „Was die Angaben heißen": a mark, its words, one sentence, and which cells it stands for. */
export interface DatenlageKeyEntry {
  key: 'published' | 'partial' | 'none' | 'closed' | 'derived' | 'readAll' | 'readPart' | 'readNone' | 'unknown'
  /** The mark drawn beside the words: a frame's sample is drawn around the dark fill. */
  mark: DatenlageMark
  label: string
  meaning: string
  uses: (cell: DatenlageCell) => boolean
}

/**
 * The fold under a sheet's legend, „Was die Angaben heißen", in three
 * groups: the fill, the frame, and what the overview does not say. A
 * sheet lists only what its cells use (`datenlageSheetKey`). „Nicht
 * veröffentlicht" and „für Programme gesperrt" share the white fill and
 * have a sentence each.
 */
export const DATENLAGE_KEY_GROUPS: readonly { key: 'fill' | 'frame' | 'unsaid'; heading: string; entries: readonly DatenlageKeyEntry[] }[] = [
  {
    key: 'fill',
    heading: 'Die Füllung: was die Quelle veröffentlicht',
    entries: [
      { key: 'published', mark: 'published', label: SOURCE_DE.published, meaning: 'Die Quelle veröffentlicht es; eine Lücke ist nicht bekannt.', uses: (c) => c.source === 'published' },
      { key: 'partial', mark: 'partial', label: SOURCE_DE.partial, meaning: 'Die Quelle veröffentlicht es, doch mindestens eine Lücke ist belegt; was fehlt, steht dabei.', uses: (c) => c.source === 'partial' },
      { key: 'none', mark: 'none', label: SOURCE_DE.none, meaning: 'Die Quelle veröffentlicht es nicht, oder nicht lange genug, um ihm zu folgen.', uses: (c) => c.source === 'none' && !c.derived },
      { key: 'closed', mark: 'closed', label: SOURCE_DE.closed, meaning: 'Die Quelle schließt Programme aus. Was sie Menschen zeigt, steht dabei, soweit es bekannt ist. Der Monitor kann es dann nicht lesen.', uses: (c) => c.source === 'closed' },
      { key: 'derived', mark: 'derived', label: `${SOURCE_DE.none}, ${DERIVED_DE}`, meaning: 'Die Quelle nennt es nicht; der Monitor schließt es aus ihren Dokumenten oder sucht es im Rechtsinformationssystem. Die Seite eines Entwurfs sagt dann, dass die Zuordnung unsere ist.', uses: (c) => c.source === 'none' && c.derived === true },
    ],
  },
  {
    key: 'frame',
    heading: 'Der Rahmen: was der Monitor davon liest',
    entries: [
      { key: 'readAll', mark: 'published', label: 'liest, was es gibt', meaning: 'Der Monitor liest, was die Quelle dazu veröffentlicht. Was er nach seinen Regeln auslässt, etwa Namen von Privatpersonen oder Texte, die er nur verlinkt, steht dabei.', uses: (c) => datenlageCellMonitor(c) === 'all' },
      { key: 'readPart', mark: 'publishedPart', label: 'liest einen Teil davon', meaning: 'Der Monitor liest bisher nur einen Teil davon; welchen, steht dabei.', uses: (c) => datenlageCellMonitor(c) === 'part' },
      { key: 'readNone', mark: 'publishedNone', label: 'liest es nicht', meaning: 'Der Monitor liest es bisher nicht; der Leser dafür fehlt noch.', uses: (c) => datenlageCellMonitor(c) === 'none' },
    ],
  },
  {
    key: 'unsaid',
    heading: 'Was diese Übersicht nicht sagt',
    entries: [
      { key: 'unknown', mark: 'unknown', label: SOURCE_DE.unknown, meaning: 'Was die Quelle hier veröffentlicht, ist nicht geprüft. Der Monitor zeigt es nicht.', uses: (c) => c.source === 'unknown' },
    ],
  },
]

/**
 * The legend over a sheet (04.12.2026): a line for the fill and a line for
 * the frame, each under its lead, and the dot alone. The white fill is
 * named by what the sheet's white cells are (`noneOrClosed` where both).
 * A lead says whose mark it is in parentheses, as an aside (maintainer,
 * 04.12.2026): a middle dot separates plain facts only
 * (`docs/decisions/ui.md`).
 */
export const DATENLAGE_LEGEND_DE = {
  fill: 'Füllung (Quelle)',
  frame: 'Rahmen (Monitor)',
  noneOrClosed: `${SOURCE_DE.none} oder ${SOURCE_DE.closed}`,
} as const

/**
 * The words after an entry's lead, by one rule for both things that open
 * and for the matrix's hidden cell text: the source's name in an opened
 * step („Tirol: Verordnungsentwürfe ohne Frist"), the cell's label in an
 * opened source and in a cell („teilweise veröffentlicht:
 * Verordnungsentwürfe ohne Frist"). The cell's text after a colon, or
 * nothing where the cell has none.
 */
export function datenlageCellRest(cell: DatenlageCell): string {
  return cell.text ? `: ${cell.text}` : ''
}
