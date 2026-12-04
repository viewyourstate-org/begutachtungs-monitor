/**
 * A sheet of `/datenlage` (04.12.2026): one table of marks in the page's
 * grammar, drawn by the one component `DatenlageMatrix`. Rows are who
 * publishes, under level bars; columns are the procedure's own steps under
 * its phases; each cell a state and one text (`DatenlageCell`). Until then
 * the component drew the drafts' matrix alone and called this module's
 * neighbour directly; with „Gesetzgebung der EU" and „Anliegen" as tables
 * of their own (`datenlageEu.ts`, `datenlageAnliegen.ts`) it draws any
 * sheet from these data.
 *
 * What a sheet carries and the component does not decide:
 *  - its marks and states: the legend over a sheet lists only the marks
 *    that occur in it, the fold „Was die Angaben heißen" only those states
 *    (`datenlageSheetMarks`, `datenlageSheetStateGroups`);
 *  - its figures: a row's at its cell, and a figure of several rows
 *    together (`joint`), a line of its own in an opened step, named by
 *    `joint`, and under each of its `rows` in an opened row; a figure of a
 *    row as a whole under its summary (`figures` of the row, 04.12.2026);
 *  - what closes an opened step (the drafts' need, the chapters of
 *    `/genauigkeit` that measure it, the needs of the text comparison) and
 *    an opened row (its links), as data on the step and the row;
 *  - its anchors. `?quelle=` and `?schritt=` open ONE thing on the page,
 *    so every row id and step id is unique across all sheets
 *    (`datenlageSheetAnchors`, held by a test). The drafts' matrix keeps
 *    its ids; the new sheets prefix theirs.
 *
 * Pure module (auto-imported; vitest imports it relatively).
 */
import {
  DATENLAGE_FIGURES,
  DATENLAGE_LEVEL_GROUPS,
  DATENLAGE_MARKS,
  DATENLAGE_MATRIX_DE,
  DATENLAGE_PHASES,
  DATENLAGE_ROW_FIGURES,
  DATENLAGE_SOURCE_PARAM,
  DATENLAGE_STATE_GROUPS,
  DATENLAGE_STATE_ORDER,
  DATENLAGE_STEP_PARAM,
  DATENLAGE_STEPS,
  datenlageBedarfAt,
  datenlageFigureSourceName,
  datenlageMark,
  datenlageRowName,
  type DatenlageBedarf,
  type DatenlageCell,
  type DatenlageMark,
  type DatenlageState,
} from './datenlage'
import { DATENLAGE_ANLIEGEN_SHEET } from './datenlageAnliegen'
import { DATENLAGE_EU_SHEET } from './datenlageEu'
import { datenlageSourceLinks, datenlageStepLinks, type DatenlageLink } from './datenlageLinks'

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
  /** Whether the monitor keeps what a source takes offline at this step, one sentence (the drafts' steps only, `DatenlageStepInfo`). */
  keptByMonitor?: string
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
  cells: Readonly<Record<string, DatenlageCell>>
  /** Where an opened row leads, at its end. */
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
   * the Anliegen's two bars „Länder" a row is a Land and stands for its
   * petition to the Landtag, or in Wien to the Gemeinderat, under „EU" and
   * „Bund" a row is an instrument (04.12.2026).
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

/** Every row of a sheet, bar by bar. */
export function datenlageSheetRows(sheet: Pick<DatenlageSheet, 'groups'>): DatenlageSheetRow[] {
  return sheet.groups.flatMap((g) => [...g.rows])
}

/** The states a sheet's cells take, in `DATENLAGE_STATE_ORDER`. */
export function datenlageSheetStates(sheet: Pick<DatenlageSheet, 'groups'>): DatenlageState[] {
  const used = new Set(datenlageSheetRows(sheet).flatMap((row) => Object.values(row.cells).map((c) => c.state)))
  return DATENLAGE_STATE_ORDER.filter((s) => used.has(s))
}

/** The legend over a sheet: the marks its cells draw, in the legend's order. */
export function datenlageSheetMarks(sheet: Pick<DatenlageSheet, 'groups'>): { key: DatenlageMark; label: string }[] {
  const drawn = new Set(datenlageSheetStates(sheet).map(datenlageMark))
  return DATENLAGE_MARKS.filter((m) => drawn.has(m.key))
}

/** The fold „Was die Angaben heißen" of a sheet: its groups, each with the states the sheet uses; an empty group left out. */
export function datenlageSheetStateGroups(sheet: Pick<DatenlageSheet, 'groups'>): { heading: string; states: DatenlageState[] }[] {
  const used = new Set(datenlageSheetStates(sheet))
  return DATENLAGE_STATE_GROUPS
    .map((g) => ({ heading: g.heading, states: g.states.filter((s) => used.has(s)) }))
    .filter((g) => g.states.length > 0)
}

/** Every row's entry for one step, grouped by state in `DATENLAGE_STATE_ORDER`; empty groups left out. */
export function datenlageSheetByState(sheet: Pick<DatenlageSheet, 'groups'>, step: string): { state: DatenlageState; entries: { row: DatenlageSheetRow; cell: DatenlageCell }[] }[] {
  const rows = datenlageSheetRows(sheet)
  return DATENLAGE_STATE_ORDER
    .map((state) => ({
      state,
      entries: rows.filter((row) => row.cells[step]!.state === state).map((row) => ({ row, cell: row.cells[step]! })),
    }))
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

/**
 * Every anchor a sheet puts on the page: its rows and their opened panels,
 * its steps, their panels and their measured lists, its phases, its two
 * folds. The component derives the panels' ids by the same rules
 * (`${id}-angaben`, `${id}-genauigkeit`).
 */
export function datenlageSheetAnchors(sheet: DatenlageSheet): string[] {
  const rows = datenlageSheetRows(sheet)
  return [
    ...rows.flatMap((r) => [r.id, `${r.id}-angaben`]),
    ...sheet.steps.flatMap((s) => [s.id, `${s.id}-angaben`, ...(s.measured ? [`${s.id}-genauigkeit`] : [])]),
    ...sheet.phases.map((p) => p.id),
    sheet.folds.meanings,
    sheet.folds.steps,
  ]
}

/* ------------------------------------------------------------------ */
/* The drafts' sheet                                                   */
/* ------------------------------------------------------------------ */

/**
 * The matrix of the drafts, the page's first sheet, as it stood before the
 * other two joined it: its ids unchanged (`#tirol`, `#frist`, `#angaben`,
 * `#schritte`), its figures (the Länder's together as their own line, in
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
      cells: s.cells,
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
 * The day the cells of the two new sheets, „Gesetzgebung der EU" and
 * „Anliegen", were held against the code and the research memos their
 * comments name (03.12.2026). The page prints it as „Stand" in the credit
 * line under each of the two (a first reader's test, 04.12.2026, found no
 * day and no way to report an error under them); the drafts' sheet keeps
 * its own day (`DATENLAGE_CHECKED_ON`).
 *
 * „Anliegen" has a later day of its own (04.12.2026): Wien's and Salzburg's
 * rows were held against the law texts that day and changed
 * (`docs/research/petitionen-laender-und-eu.md`, section 3). A line that
 * said 03.12. under words of 04.12. would name a day older than its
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
 * a row of any sheet, or a step of any sheet, never both (the row wins, as
 * on the drafts' sheet alone, `datenlageOpenFromQuery`). An unknown value
 * opens nothing.
 */
export function datenlageSheetsOpenFromQuery(query: Record<string, unknown>, sheets: readonly DatenlageSheet[]): { source: string | null; step: string | null } {
  const s = firstOf(query[DATENLAGE_SOURCE_PARAM])
  const source = typeof s === 'string' && sheets.some((sheet) => datenlageSheetRows(sheet).some((r) => r.id === s)) ? s : null
  if (source) return { source, step: null }
  const t = firstOf(query[DATENLAGE_STEP_PARAM])
  const step = typeof t === 'string' && sheets.some((sheet) => sheet.steps.some((x) => x.id === t)) ? t : null
  return { source: null, step }
}
