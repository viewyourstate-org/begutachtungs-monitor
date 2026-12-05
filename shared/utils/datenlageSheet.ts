/**
 * A sheet of `/datenlage` (04.12.2026): one table of marks in the page's
 * grammar, drawn by the one component `DatenlageMatrix`. Rows are who
 * publishes, under level bars; columns are the procedure's own steps under
 * its phases; each cell two answers and one text (`DatenlageCell`). The
 * component draws any sheet from these data: the drafts', „Gesetzgebung der
 * EU" (`datenlageEu.ts`) and „Anliegen" (`datenlageAnliegen.ts`).
 *
 * What a sheet carries and the component does not decide:
 *  - its marks: the legend over a sheet lists only the fills and frames
 *    its cells draw, the fold „Was die Angaben heißen" only what they use
 *    (`datenlageSheetLegend`, `datenlageSheetKey`, 04.12.2026);
 *  - its figures: a row's at its cell, and a figure of several rows
 *    together (`joint`), a line of its own in an opened step, named by
 *    `joint`, and under each of its `rows` in an opened row; a figure of a
 *    row as a whole under its summary (`figures` of the row, 04.12.2026);
 *  - what closes an opened step (the drafts' need, the chapters of
 *    `/genauigkeit` that measure it, the needs of the text comparison) and
 *    an opened row (the source's own pages, then its links), as data on
 *    the step and the row;
 *  - its anchors. `?quelle=` and `?schritt=` open ONE thing on the page,
 *    so every row id and step id is unique across all sheets
 *    (`datenlageSheetAnchors`, held by a test). The drafts' matrix keeps
 *    its ids; the new sheets prefix theirs.
 *
 * Pure module (auto-imported; vitest imports it relatively).
 */
import {
  DATENLAGE_LEVEL_GROUPS,
  DATENLAGE_MATRIX_DE,
  DATENLAGE_PHASES,
  DATENLAGE_STEPS,
  datenlageRowName,
  type DatenlageBedarf,
} from './datenlage'
import { DATENLAGE_SOURCE_PARAM, DATENLAGE_STEP_PARAM } from './datenlageAddress'
import {
  DATENLAGE_KEY_GROUPS,
  DATENLAGE_LEGEND_DE,
  DATENLAGE_MARK_ORDER,
  datenlageCellLabel,
  datenlageCellMark,
  type DatenlageCell,
  type DatenlageKeyEntry,
  type DatenlageMark,
} from './datenlageCell'
import { DATENLAGE_FIGURES, DATENLAGE_ROW_FIGURES, datenlageBedarfAt, datenlageFigureSourceName } from './datenlageFigures'
import { DATENLAGE_ANLIEGEN_SHEET } from './datenlageAnliegen'
import { DATENLAGE_EU_SHEET } from './datenlageEu'
import { datenlageSourceAddresses, datenlageSourceLinks, datenlageStepLinks, type DatenlageLink, type DatenlageLinkedText } from './datenlageLinks'
import type { SourceAddress } from './quellenAdressen'

export interface DatenlageSheetStep {
  key: string
  /** The anchor of its column head, and its `?schritt=`. */
  id: string
  /** Its one name on the page. */
  label: string
  /** The name with soft hyphens where a narrow column may break it. */
  head: string
  /** What the step asks of a source, in one sentence. */
  question: string
  /** What the monitor would need to show the step („Was der Monitor dafür bräuchte"); the drafts' steps only. */
  needed?: string
  /** The chapters of `/genauigkeit` that measure the monitor's reading of it, under that page's title. */
  measured?: { title: string; chapters: readonly DatenlageLink[] } | null
  /** Whether the monitor keeps what a source takes offline at this step, one sentence, plain or with a link (the drafts' steps only, `DatenlageStepInfo`). */
  keptByMonitor?: string | DatenlageLinkedText
  /** What the text comparison would need for this step (`datenlageBedarfAt`). */
  needs?: readonly DatenlageBedarf[]
}

export interface DatenlageSheetPhase {
  id: string
  label: string
  steps: readonly string[]
}

export interface DatenlageSheetRow {
  key: string
  /** The anchor of its row, and its `?quelle=`. */
  id: string
  /** Its name in sentences and lists, and in an opened step. */
  name: string
  /** Its name on its row, where the bar above would make `name` repeat itself. */
  rowName: string
  /** One or two sentences on what the monitor follows of it. */
  summary: string
  /** A gap sentence for the row as a whole, under its summary in an opened row, before its figures (the Steiermark's, `DATENLAGE_ROW_GAPS`, 04.12.2026). */
  gap?: string
  cells: Readonly<Record<string, DatenlageCell>>
  /**
   * The source's own pages, outside the site (05.12.2026,
   * `shared/utils/quellenAdressen.ts`): at an opened row's end, before
   * `links`. Kept apart from `links`, which stay on the site.
   */
  sources?: readonly SourceAddress[]
  /** Where an opened row leads on the site, at its end. */
  links: readonly DatenlageLink[]
  /** Figures of the row as a whole, under its summary in an opened row and in no opened step (the Bund's join, 04.12.2026). */
  figures?: readonly Pick<DatenlageSheetFigure, 'text' | 'population' | 'date'>[]
}

export interface DatenlageSheetGroup {
  key: string
  /** The bar's words. */
  label: string
  /**
   * What the bar's rows are, where the label alone does not say it: under
   * the Anliegen's bar „Länder" a row is a Land and stands for its
   * petition to the Landtag, under „EU" and „Bund" a row is an instrument
   * (04.12.2026; Wien is a row without marks under „Länder", `absent`).
   * Drawn in the bar after the label and a middle dot, in normal weight.
   */
  of?: string
  /**
   * One sentence under the bar, in secondary ink. A row of its own under
   * the bar, not part of the row group's header: a screen reader repeats
   * that header at every cell of the group.
   */
  note?: string
  rows: readonly DatenlageSheetRow[]
  /** The bar's rows without marks, drawn after `rows` (`DatenlageSheetAbsentRow`, 04.12.2026). */
  absent?: readonly DatenlageSheetAbsentRow[]
}

/**
 * A row the bar promises where the thing the bar's rows stand for does not
 * exist (04.12.2026): „Länder" promises nine Länder, and Wien has no
 * petition to its Landtag. It carries in place of its marks a sentence
 * and, where the monitor leaves something out, its gap sentence; it
 * cannot be opened (no `?quelle=`), and stands in no opened step and in no
 * count of cells: `datenlageSheetRows` does not return it. Not a way to
 * skip a row: a source that exists and is not read keeps its marks.
 */
export interface DatenlageSheetAbsentRow {
  key: string
  /** The anchor of its row. It opens nothing: no `?quelle=`. */
  id: string
  /** Its name on its row. */
  rowName: string
  /** The sentence that stands where the other rows have their marks. */
  text: string
  /** A gap sentence under it (`gapDe`), drawn with `GapNote`, as `DatenlageSheetRow.gap` is in an opened row. */
  gap?: string
}

export interface DatenlageSheetFigure {
  step: string
  /** The rows the figure belongs to: at their cell in an opened step, under the step in each opened row. */
  rows: readonly string[]
  /** For a figure of several rows together, the name of its own line in an opened step. */
  joint: string | null
  text: string
  population: string
  date: string
}

export interface DatenlageSheet {
  /** The section it stands in. */
  id: string
  /** The table's hidden caption. */
  caption: string
  /** The anchors of the two folds under its legend. */
  folds: { meanings: string; steps: string }
  groups: readonly DatenlageSheetGroup[]
  steps: readonly DatenlageSheetStep[]
  phases: readonly DatenlageSheetPhase[]
  figures: readonly DatenlageSheetFigure[]
}

/** Every row of a sheet with marks, bar by bar; a row without marks (`absent`) is none of them. */
export function datenlageSheetRows(sheet: Pick<DatenlageSheet, 'groups'>): DatenlageSheetRow[] {
  return sheet.groups.flatMap((g) => [...g.rows])
}

/** Every cell of a sheet. */
function sheetCells(sheet: Pick<DatenlageSheet, 'groups'>): DatenlageCell[] {
  return datenlageSheetRows(sheet).flatMap((row) => Object.values(row.cells))
}

/** The fold „Was die Angaben heißen" of a sheet: each group with the entries its cells use; an empty group left out. */
export function datenlageSheetKey(sheet: Pick<DatenlageSheet, 'groups'>): { key: string; heading: string; entries: DatenlageKeyEntry[] }[] {
  const cells = sheetCells(sheet)
  return DATENLAGE_KEY_GROUPS
    .map((g) => ({ key: g.key, heading: g.heading, entries: g.entries.filter((e) => cells.some(e.uses)) }))
    .filter((g) => g.entries.length > 0)
}

/**
 * The legend over a sheet (04.12.2026): the fill's line under its lead,
 * the frame's under its own, and the dot without a lead, each with only
 * what the sheet's cells use. The white fill stands once, named by what the
 * sheet's white cells are.
 */
export function datenlageSheetLegend(sheet: Pick<DatenlageSheet, 'groups'>): { key: string; lead: string | null; entries: { key: string; mark: DatenlageMark; label: string }[] }[] {
  return datenlageSheetKey(sheet).map((g) => {
    const none = g.entries.find((e) => e.key === 'none')
    const closed = g.entries.find((e) => e.key === 'closed')
    const entries = g.entries
      .filter((e) => !(none && closed && e === closed))
      .map((e) => ({ key: e.key, mark: e.mark, label: none && closed && e === none ? DATENLAGE_LEGEND_DE.noneOrClosed : e.label }))
    return { key: g.key, lead: g.key === 'fill' ? DATENLAGE_LEGEND_DE.fill : g.key === 'frame' ? DATENLAGE_LEGEND_DE.frame : null, entries }
  })
}

/** Every row's entry for one step, grouped by the cell's mark in `DATENLAGE_MARK_ORDER`, each group under its cells' label; empty groups left out. */
export function datenlageSheetByMark(sheet: Pick<DatenlageSheet, 'groups'>, step: string): { mark: DatenlageMark; label: string; entries: { row: DatenlageSheetRow; cell: DatenlageCell }[] }[] {
  const rows = datenlageSheetRows(sheet)
  return DATENLAGE_MARK_ORDER
    .map((mark) => {
      // Every row has a cell at every step: „draws three, … each row with a cell for every step in a phase" (`tests/datenlageSheets.test.ts`).
      const entries = rows.filter((row) => datenlageCellMark(row.cells[step]!) === mark).map((row) => ({ row, cell: row.cells[step]! }))
      return { mark, label: entries[0] ? datenlageCellLabel(entries[0].cell) : '', entries }
    })
    .filter((g) => g.entries.length > 0)
}

/** The figures under a row's cell: its own, and the joint ones it belongs to. */
export function datenlageSheetFiguresAt(sheet: Pick<DatenlageSheet, 'figures'>, row: string, step: string): DatenlageSheetFigure[] {
  return sheet.figures.filter((f) => f.step === step && f.rows.includes(row))
}

/** In an opened step, a row's entry shows its own figures only; a joint figure stands on its own line. */
export function datenlageSheetRowFiguresAt(sheet: Pick<DatenlageSheet, 'figures'>, row: string, step: string): DatenlageSheetFigure[] {
  return datenlageSheetFiguresAt(sheet, row, step).filter((f) => f.joint === null)
}

/** The joint figures of an opened step, each a line of its own named by `joint`. */
export function datenlageSheetJointFiguresAt(sheet: Pick<DatenlageSheet, 'figures'>, step: string): DatenlageSheetFigure[] {
  return sheet.figures.filter((f) => f.step === step && f.joint !== null)
}

/** The id of a row's or a step's opened panel: `tirol-angaben`. */
export const datenlagePanelId = (id: string): string => `${id}-angaben`
/** The id of the heading over an opened step's chapters of `/genauigkeit`. */
export const datenlageMeasuredId = (id: string): string => `${id}-genauigkeit`
/** The id of a row without marks' row header, which its one cell names as its header. */
export const datenlageAbsentHeaderId = (id: string): string => `${id}-zeile`

/**
 * Every anchor a sheet puts on the page: its rows and their opened panels,
 * its rows without marks and their row headers, its steps, their panels
 * and their measured lists, its phases, its two folds. The component
 * builds the panels' ids with the same three helpers.
 */
export function datenlageSheetAnchors(sheet: DatenlageSheet): string[] {
  const rows = datenlageSheetRows(sheet)
  return [
    ...rows.flatMap((r) => [r.id, datenlagePanelId(r.id)]),
    ...sheet.groups.flatMap((g) => g.absent ?? []).flatMap((r) => [r.id, datenlageAbsentHeaderId(r.id)]),
    ...sheet.steps.flatMap((s) => [s.id, datenlagePanelId(s.id), ...(s.measured ? [datenlageMeasuredId(s.id)] : [])]),
    ...sheet.phases.map((p) => p.id),
    sheet.folds.meanings,
    sheet.folds.steps,
  ]
}

/* ------------------------------------------------------------------ */
/* The drafts' sheet                                                   */
/* ------------------------------------------------------------------ */

/**
 * The matrix of the drafts, the page's first sheet: its ids unprefixed
 * (`#tirol`, `#frist`, `#angaben`, `#schritte`), its figures (the Länder's together as their own line, in
 * no Land's opened row), what closes an opened step and an opened source.
 */
export const DATENLAGE_DRAFT_SHEET: DatenlageSheet = {
  id: 'uebersicht',
  caption: DATENLAGE_MATRIX_DE.caption,
  folds: { meanings: 'angaben', steps: 'schritte' },
  groups: DATENLAGE_LEVEL_GROUPS.map((g) => ({
    key: g.level,
    label: g.label,
    rows: g.sources.map((s) => ({
      key: s.key,
      id: s.id,
      name: s.name,
      rowName: datenlageRowName(s),
      summary: s.summary,
      ...(s.gap ? { gap: s.gap } : {}),
      cells: s.cells,
      sources: datenlageSourceAddresses(s.key),
      links: datenlageSourceLinks(s.key),
      ...(DATENLAGE_ROW_FIGURES[s.key] ? { figures: DATENLAGE_ROW_FIGURES[s.key] } : {}),
    })),
  })),
  steps: DATENLAGE_STEPS.map((s) => {
    const links = datenlageStepLinks(s.key)
    return { ...s, measured: links.genauigkeit, needs: datenlageBedarfAt(s.key) }
  }),
  phases: DATENLAGE_PHASES,
  figures: DATENLAGE_FIGURES.map((f) => ({
    step: f.step,
    rows: f.source === 'laender' ? [] : [f.source],
    joint: f.source === 'laender' ? datenlageFigureSourceName('laender') : null,
    text: f.text,
    population: f.population,
    date: f.date,
  })),
}

/**
 * The day the cells of the two new sheets, „Entwürfe der EU" and
 * „Anliegen", were held against the code and the research memos their
 * comments name (03.12.2026). The page prints it as „Stand" in the credit
 * line under each of the two (a first reader's test, 04.12.2026, found no
 * day and no way to report an error under them); the drafts' sheet keeps
 * its own day (`DATENLAGE_CHECKED_ON`).
 *
 * „Anliegen" has a later day of its own (04.12.2026): Wien's and Salzburg's
 * rows were held against the law texts that day
 * (`docs/research/petitionen-laender-und-eu.md`, section 3), and Wien's row
 * without marks takes its two sentences from the same reading
 * (`DatenlageSheetAbsentRow`). A line that said 03.12. under
 * words of 04.12. would name a day older than its
 * content; the EU's sheet was not read again and keeps its day.
 */
export const DATENLAGE_SHEETS_CHECKED_ON = '2026-12-03'
export const DATENLAGE_ANLIEGEN_CHECKED_ON = '2026-12-04'

/** The page's sheets in its order: the drafts, the EU's lawmaking, the Anliegen. */
export const DATENLAGE_SHEETS: readonly DatenlageSheet[] = [DATENLAGE_DRAFT_SHEET, DATENLAGE_EU_SHEET, DATENLAGE_ANLIEGEN_SHEET]

/* ------------------------------------------------------------------ */
/* What stands open, across the page                                   */
/* ------------------------------------------------------------------ */

const firstOf = (value: unknown): unknown => (Array.isArray(value) ? value[0] : value)

/**
 * What stands open on a page of sheets, from `?quelle=` and `?schritt=`:
 * a row of any sheet, or a step of any sheet, never both; the row wins, as
 * a link that names a row is the more specific (`DATENLAGE_SOURCE_PARAM`).
 * An unknown value opens nothing.
 */
export function datenlageSheetsOpenFromQuery(query: Record<string, unknown>, sheets: readonly DatenlageSheet[]): { source: string | null; step: string | null } {
  const s = firstOf(query[DATENLAGE_SOURCE_PARAM])
  const source = typeof s === 'string' && sheets.some((sheet) => datenlageSheetRows(sheet).some((r) => r.id === s)) ? s : null
  if (source) return { source, step: null }
  const t = firstOf(query[DATENLAGE_STEP_PARAM])
  const step = typeof t === 'string' && sheets.some((sheet) => sheet.steps.some((x) => x.id === t)) ? t : null
  return { source: null, step }
}
