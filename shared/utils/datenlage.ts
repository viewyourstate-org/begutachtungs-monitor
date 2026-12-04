/**
 * What each source publishes for each step of following a law, and why
 * something is missing — the facts behind /datenlage (14.11.2026).
 *
 * The Bund and the nine Länder side by side. Two readers: someone who
 * wonders why a page shows a gap, and a Land that is sent the link and
 * sees its own state beside the others'. So the page describes and never
 * grades: no totals per source, no order but the levels and the alphabet,
 * and every missing piece says whose it is. Only a gap of the source is the
 * source's to close; a gap of the monitor is ours: since 04.12.2026 every
 * cell answers both apart (`DatenlageCell`, the source's fill and the
 * monitor's frame of its mark).
 *
 * The page shows the cells once since 03.12.2026, as a matrix of marks:
 * the sources down the page under their levels' bars, the steps across
 * (`DATENLAGE_LEVEL_GROUPS`, `datenlageCellMark`). A source's row opens to
 * its words (`?quelle=`), a step's column to every source's words for it
 * (`?schritt=`), so a Land sent `/datenlage?quelle=tirol#tirol` reads its
 * own. The blocks „Nach Quelle" that said it a second time went with it.
 * The EU's cells went too (03.12.2026): eight of ten said „eigenes
 * Verfahren" or „nicht erhoben", and its own table says
 * what is read; another procedure gets a sheet of its own: since
 * 04.12.2026 „Gesetzgebung der EU" (`datenlageEu.ts`) and „Anliegen"
 * (`datenlageAnliegen.ts`), drawn by the one component from
 * `datenlageSheet.ts`.
 *
 * Each cell is its answers and one text (03.12.2026): the words a reader reads
 * after the cell's label and a colon (two answers since 04.12.2026, one
 * label composed of both, `datenlageCellLabel`). Until then a cell carried two, a few
 * words for a table of the Länder in the lists that no longer exists
 * (`LAND_COVERAGE`'s `cells`) and a reason written for this page, and an
 * opened row printed both: „liest der Monitor noch nicht: nicht gelesen –
 * die Form des Landes liest der Monitor noch nicht". The one text says what
 * the two said, once, and never what the label says; `tests/datenlage.test.ts`
 * holds that for every cell. The lists' notice reads the states
 * (`landsIncompleteFor`). The states and the Länder's texts are derived from
 * `docs/research/laender-luecken.md`, which says per gap whether the Land
 * does not publish it or the monitor does not read it.
 * `docs/research/datenlage-pruefung.md` checked those states against the
 * Länder's own pages and the lists (14.11.2026); the cells it corrected say
 * so beside them. Where neither memo nor another measured source settles a
 * cell, it is `unknown` („nicht erhoben", `notSurveyed` until 04.12.2026) —
 * never a guess.
 *
 * The Bund's cells come from `docs/api-exploration.md` (§1 Parliament, §2
 * RIS Begut, §2c Textgegenüberstellung, §2d Vorblatt and Cellar, §3 the
 * chain) and from the explanations on /so-funktionierts as of 14.11.2026.
 *
 * A count of the monitor's own lists checks the states since 03.12.2026
 * (`DATENLAGE_COUNT`, `shared/data/datenlage.json`): `tests/datenlageRecord.test.ts`
 * holds each state a list count can decide against it, and figures at the
 * cells are composed from it (two tables of the page until 04.12.2026).
 *
 * Every figure stands where its mark is since 03.12.2026: a measured figure
 * under its cell's words, in the opened source and the opened step
 * (`datenlageFiguresAt`), and what the text comparison would need in the
 * panel of the step it belongs to (`datenlageBedarfAt`). The sections
 * „Gemessen" and „Was der Textvergleich bräuchte" at the page's end went;
 * their anchors land on the overview (`DATENLAGE_OVERVIEW_FORMER_IDS`).
 *
 * What the LAW prescribes is no step here (29.11.2026): „Begutachtung
 * vorgeschrieben" stood among the steps from 14.11.2026, with states of its
 * own, and moved to `/rechtslage` (`shared/utils/rechtslage.ts`), which
 * answers the legal question for a reader who asks it. This module answers
 * what a source publishes.
 *
 * German copy lives here, beside the keys, so a second language can replace
 * it without touching the page.
 *
 * Pure module (auto-imported; vitest imports it relatively).
 */
import type { DatenlageGroupCount, DatenlageLandCount, DatenlageRecord, LandCode } from '../types'
import countData from '../data/datenlage.json'
import { LAND_CODES, LAND_NAME, LAND_SLUG } from './laender'
import { LAND_COVERAGE, type CoverageRow } from './laenderCoverage'
import { formatDateDe, formatNumberDe } from './format'
import { gapDe } from './gaps'
import { romanToInt } from './gp'
import { GENAUIGKEIT, GENAUIGKEIT_PATH, landList, wegFunnel } from './genauigkeit'
import { LEVELS, LEVEL_LABEL_DE, type Level } from './levels'

/**
 * A cell answers two questions (maintainer, 04.12.2026): what the SOURCE
 * publishes for the step, and what the MONITOR reads of that. Its mark
 * draws both, the source as the fill and the monitor as the frame
 * (`DatenlageMark.vue`). Until then a cell had one of eight states, four
 * about the source, three about the monitor and „nicht erhoben"; readers
 * could not tell whose gap a mark showed, and one state could not say both
 * („teilweise veröffentlicht" for Burgenland's few Textgegenüberstellungen,
 * which the monitor does not read). The union keeps the impossible cells
 * out: no answer of the monitor where the source publishes nothing, and
 * „vom Monitor selbst zugeordnet" (`derived`) only there.
 *
 *  - `published`, `partial`: the source publishes all of it or a part, and
 *    the monitor reads what there is (`all`), a part of it, or nothing of it.
 *    Nothing says „noch": some such cells are names of private persons the
 *    monitor never shows, and the cell's text says why.
 *  - `none`: the source does not publish it; `derived` where the monitor
 *    works it out itself (`inferred` until 04.12.2026).
 *  - `closed`: published for people, programs shut out („nicht im Monitor"
 *    named those cells until 04.12.2026; they are the source's, not the
 *    monitor's choice).
 *  - `unknown`: nobody has looked.
 *
 * „Nicht im Monitor" (`outOfScope`, 04.12.2026) is no answer any more: a
 * row the monitor leaves out entirely leaves the table (Wien's petition),
 * and a single cell the monitor leaves out by its own rule reads
 * „veröffentlicht, der Monitor liest es nicht". What the LAW prescribes is
 * no step here (29.11.2026, `/rechtslage`), and the EU's „eigenes
 * Verfahren" (`ownObject`) went with its cells on 03.12.2026
 * (`datenlageEu.ts`).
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

/** The name of the EU's own table (`datenlageEu.ts`), which the sentence under the drafts' matrix points to. */
export const EU_OBJECT_NAME_DE = 'Gesetzgebung der EU'

/**
 * The day the cells were held against the sources: the Länder's states
 * against their own pages and the monitor's lists
 * (`docs/research/datenlage-pruefung.md`), the Bund's and the EU's as the
 * site explained them that day. A cell corrected later says so in the
 * comment beside it; the measured figures carry their own days. The
 * page prints it as „Stand" in the credit line under the overview
 * (30.11.2026), where `/rechtslage` prints the day its provisions were read.
 */
export const DATENLAGE_CHECKED_ON = '2026-11-14'

export type DatenlageStep = CoverageRow | 'statementCount' | 'eu'

export interface DatenlageStepInfo {
  key: DatenlageStep
  /** The anchor of the step's column head in the overview, and its `?schritt=`: `/datenlage#kundmachung`. */
  id: string
  /** The step's name: its column head, and its name everywhere on the page (`DATENLAGE_NAMES_DE`). */
  label: string
  /** The same name as a narrow column sets it (the head, an opened source's step names), with a soft hyphen where it may break. */
  head: string
  /** What the step asks of a source, in one sentence. */
  question: string
  /**
   * What the monitor would need of a source to show the step, from the
   * „Ziel" of the matching gap in `docs/research/laender-luecken.md`, a
   * memo about the Länder. Absent where the memo names none. „Ziel für die
   * Länder" until 04.12.2026 (`target`), recast as a need: as a goal it
   * read as the monitor telling the Länder what to do
   * (`docs/decisions/framing.md`).
   */
  needed?: string
  /**
   * Whether the monitor keeps what a source takes offline again at this
   * step, one sentence in the opened step before „Was der Monitor dafür bräuchte"
   * (04.12.2026): the last column of „Was wieder verschwindet" until then.
   * Every Land it names has a cell at the step that is not „veröffentlicht“
   * read whole (`published`)
   * (`tests/datenlageSheets.test.ts`).
   */
  keptByMonitor?: string
}

/** A soft hyphen: where a column head may break, and only there. */
const SHY = '\u00AD'

/**
 * The words this page's matrix brought (03.12.2026), together so they can
 * be swapped in one place. The maintainer read them on 03.12.2026, kept
 * nine step names and renamed one: the third step is „Textgegenüberstellung",
 * „Änderungen" until then.
 *
 *  - `steps`: each step's name, its column head and its name everywhere
 *    on `/datenlage` (one word for one thing). Ten columns of long labels
 *    („Abgeschlossene Begutachtungen", the Länder table's, which is gone)
 *    fit no sheet, and a head that said something else than the row it
 *    opens would be a second word for one thing.
 *  - `stepHeads`: where a name breaks in a column of the table's width, and
 *    in the column of step names of an opened source:
 *    „Text·gegen·über·stellung" breaks into four lines of a column.
 *  - `bundRow`: the Bund's row under the bar „Bund", which would repeat the
 *    bar; in sentences and lists the source stays „Bund".
 *  - `stepsFold`: the fold under the legend that explains the short heads.
 */
export const DATENLAGE_NAMES_DE = {
  steps: {
    verordnungen: 'Verordnungen',
    archive: 'Archiv',
    tgu: 'Textgegenüberstellung',
    eu: 'EU-Bezug',
    frist: 'Frist',
    statements: 'Stellungnahmen',
    statementCount: 'Anzahl',
    way: 'Weg',
    texts: 'Texte',
    kundmachung: 'Kundmachung',
  },
  stepHeads: {
    verordnungen: `Verord${SHY}nungen`,
    tgu: `Text${SHY}gegen${SHY}über${SHY}stellung`,
    statements: `Stellung${SHY}nahmen`,
    kundmachung: `Kund${SHY}machung`,
  },
  bundRow: 'Parlament und RIS',
  stepsFold: 'Was die Schritte heißen',
} as const satisfies {
  steps: Record<DatenlageStep, string>
  stepHeads: Partial<Record<DatenlageStep, string>>
  bundRow: string
  stepsFold: string
}

const stepName = (key: DatenlageStep): Pick<DatenlageStepInfo, 'label' | 'head'> => {
  const heads: Partial<Record<DatenlageStep, string>> = DATENLAGE_NAMES_DE.stepHeads
  return { label: DATENLAGE_NAMES_DE.steps[key], head: heads[key] ?? DATENLAGE_NAMES_DE.steps[key] }
}

/** Every step, in procedure order. */
export const DATENLAGE_STEPS: readonly DatenlageStepInfo[] = [
  {
    key: 'verordnungen',
    id: 'verordnungsentwuerfe',
    ...stepName('verordnungen'),
    question: 'Ob die Quelle neben Gesetzesentwürfen auch Verordnungsentwürfe zur Begutachtung veröffentlicht.',
    // §5 (Oberösterreich) and §6d (Kärnten, Tirol).
    needed: 'Jeder Verordnungsentwurf mit Beginn und Frist als Datum im Registereintrag.',
  },
  {
    key: 'archive',
    id: 'abgeschlossene',
    ...stepName('archive'),
    question: 'Ob ein Entwurf nach dem Ende seiner Begutachtung auffindbar bleibt.',
    // §1 (Wien) and §6c (Tirol).
    needed: 'Eine Liste der abgeschlossenen Begutachtungen, in der die Entwürfe dauerhaft stehen.',
    // „Was wieder verschwindet" until 04.12.2026: „nein" for Niederösterreich, Vorarlberg and
    // Wien, „nicht erhoben" for Tirol. Tirol read from its reader the same day
    // (`server/utils/laender/sources.ts`, Tirol's `detail`): the monitor stores nothing; a
    // Gesetzesentwurf gone from the Land's list is still read from the Landtag's record
    // under its number (a Gegenstand with a document „Entwurf"), without its Frist, and
    // the monitor's lists, built from the Land's list, no longer hold it.
    keptByMonitor: 'Was in Niederösterreich, Tirol, Vorarlberg und Wien wieder verschwindet, bewahrt der Monitor nicht auf. Die Seite eines Tiroler Gesetzesentwurfs bleibt im Monitor erreichbar, solange der Landtag den Entwurf führt; in den Listen des Monitors steht er dann nicht mehr.',
  },
  {
    key: 'tgu',
    id: 'textgegenueberstellung',
    ...stepName('tgu'),
    question: 'Ob dem Entwurf eine Textgegenüberstellung beiliegt – geltende und vorgeschlagene Fassung nebeneinander.',
    // §3.
    needed: 'Zu jedem ändernden Entwurf eine Textgegenüberstellung, zweispaltig nach der Vorlage des Bundes, als eigenes Dokument.',
  },
  {
    key: 'eu',
    id: 'eu-bezug',
    ...stepName('eu'),
    question: 'Ob der Entwurf sagt, dass er EU-Recht umsetzt, und welches.',
  },
  {
    key: 'frist',
    id: 'frist',
    ...stepName('frist'),
    question: 'Beginn und Ende der Begutachtung, als Datum.',
    // §6a (Kärnten) and §6d.
    needed: 'Beginn und Ende der Frist als Datum, auch im Archiveintrag.',
    // „Was wieder verschwindet" until 04.12.2026: „nein" for Kärnten and Salzburg.
    keptByMonitor: 'Das Ende der Frist, das Kärnten und Salzburg nach dem Abschluss der Begutachtung nicht mehr nennen, bewahrt der Monitor nicht auf.',
  },
  {
    key: 'statements',
    id: 'stellungnahmen',
    ...stepName('statements'),
    question: 'Ob die eingelangten Stellungnahmen öffentlich sind.',
    // §6.
    needed: 'Die Stellungnahmen von Organisationen vollständig – Namen von Privatpersonen nicht.',
  },
  {
    key: 'statementCount',
    id: 'zahl-der-stellungnahmen',
    ...stepName('statementCount'),
    question: 'Wie viele Stellungnahmen eingelangt sind.',
    // §6.
    needed: 'Die Zahl der eingelangten Stellungnahmen.',
  },
  {
    key: 'way',
    id: 'weg',
    ...stepName('way'),
    question: 'Welche Regierungsvorlage und welcher Beschluss aus dem Entwurf wurden.',
    // §2 (Salzburg, Wien) and §6b (Kärnten).
    needed: 'Im Registereintrag die Regierungsvorlage, die aus dem Entwurf wurde.',
  },
  {
    key: 'texts',
    id: 'texte-im-vergleich',
    ...stepName('texts'),
    question: 'Welche späteren Fassungen der Monitor mit dem Entwurf vergleichen kann.',
  },
  {
    key: 'kundmachung',
    id: 'kundmachung',
    ...stepName('kundmachung'),
    question: 'In welchem Gesetzblatt das Ergebnis kundgemacht wurde.',
    // §2 and §5.
    needed: 'Im Registereintrag das Gesetzblatt, sobald das Ergebnis kundgemacht ist.',
  },
]

export const DATENLAGE_STEP_KEYS: readonly DatenlageStep[] = DATENLAGE_STEPS.map((s) => s.key)

/**
 * The steps grouped by the stretch of the procedure they belong to.
 * „Begutachtung" carries a soft hyphen, as the step heads do (a second
 * reader's test, 04.12.2026): over clusters of three marks on a 320 px
 * phone the two names ran 7 px apart, each a little wider than its
 * cluster; broken, they stand some 30 px apart. Wider, nothing breaks.
 */
export const DATENLAGE_PHASES: readonly { id: string; label: string; steps: readonly DatenlageStep[] }[] = [
  { id: 'phase-entwurf', label: 'Der Entwurf', steps: ['verordnungen', 'archive', 'tgu', 'eu'] },
  { id: 'phase-begutachtung', label: `Die Begut${SHY}achtung`, steps: ['frist', 'statements', 'statementCount'] },
  { id: 'phase-danach', label: `Nach der Begut${SHY}achtung`, steps: ['way', 'texts', 'kundmachung'] },
]

export type DatenlageSourceKey = 'bund' | LandCode

export interface DatenlageSource {
  key: DatenlageSourceKey
  /** The anchor of the source's row in the overview, and its `?quelle=`: `/datenlage?quelle=tirol#tirol`. */
  id: string
  /** The source's name in sentences and lists: „Bund", „Tirol". Its row may say more (`datenlageRowName`). */
  name: string
  /** The bar it stands under. */
  level: Level
  /** One sentence on what the monitor can follow of this source. */
  summary: string
  /** A gap sentence for the row as a whole (`gapDe`), under its summary in an opened row; `DATENLAGE_ROW_GAPS`. */
  gap?: string
  cells: Record<DatenlageStep, DatenlageCell>
}

/* ------------------------------------------------------------------ */
/* The Länder                                                          */
/* ------------------------------------------------------------------ */

/** A cell as its mark and its text, one line each (`datenlageCell`). */
/** A cell as a mark and a text; `'derived'` third where the monitor works out what it does not read of a source that publishes it. */
type StateAndText = readonly [DatenlageMark, string?, 'derived'?]

/* Texts several cells share, worded once. */
const R = {
  noStart: 'ohne Beginn',
  gone: 'Entwurf verschwindet mit Fristende',
  byTitle: 'Suche über den Titel',
  // Steiermark and Vorarlberg print Word's tracked changes: one text in one column, what
  // the draft adds in one colour and what it deletes in another (a survey of eight of
  // their documents, 24.11.2026; Vorarlberg's also in the head of `vorarlberg.ts`). „Die
  // Form, in der das Land sie veröffentlicht" until 04.12.2026, which named no form.
  oneTextColoured: 'ein Text in einer Spalte, die Änderungen farbig markiert',
  proseOnly: 'meist im Fließtext; welcher Akt, liest der Monitor dort nicht',
  lawsByLandtag: 'für Gesetze vom Landtag genannt, für Verordnungen nicht',
  vbgProject: 'auf der Seite des Gesetzesvorhabens',
  notCounted: 'nicht gezählt',
  ownHeading: 'unter eigener Überschrift',
  vorblatt: 'im Vorblatt',
  afterFrist: 'nach Fristende',
} as const

/**
 * Each Land's mark and text per step. A „–" of the old table of the Länder
 * was the Land's gap where the memo says so (Niederösterreich without
 * archive, Wien deleting the draft) and `unknown` where nobody has
 * looked or could look (the Steiermark's way after the Begutachtung;
 * Burgenland's was read on 04.12.2026).
 * Where the Land publishes a step on a page the monitor does not read, the
 * Land publishes it and the monitor does not read it (`publishedNone`),
 * never a gap of the Land: Vorarlberg keeps closed drafts,
 * their way and their Stellungnahmen on the page of each Gesetzesvorhaben
 * (datenlage-pruefung.md, 14.11.2026).
 */
const LAND_STATE: Record<LandCode, Record<CoverageRow, StateAndText>> = {
  bgld: {
    verordnungen: ['published'],
    archive: ['published', 'seit 2007'],
    frist: ['partial', R.noStart],
    // The same line of the archive; the Regierungsvorlage the Land names nowhere
    // (datenlage-pruefung.md, 04.12.2026). „Nicht erhoben" until then.
    way: ['partialNone', 'das Archiv nennt zu abgeschlossenen Gesetzesentwürfen den Beschluss des Landtags und das Gesetzblatt, die Vorlage nicht'],
    // The Land names it: under 29 of 30 closed Gesetzesentwürfe read, the archive prints
    // „Beschluss des Landtags, vom …, LGBl. Nr. …" with a link (datenlage-pruefung.md,
    // 04.12.2026). The reader drops that line and the monitor searches by title, as the count
    // beside the cell says. „Nicht genannt, vom Monitor erschlossen" until then, which was
    // wrong. Verordnungsentwürfe were not read, so the source's answer is „teilweise".
    // `derived` beside it: the monitor still finds it itself, so a list that counts our
    // finding (`landsIncompleteFor`) holds Burgenland as before.
    kundmachung: ['partialNone', 'das Archiv nennt zu abgeschlossenen Gesetzesentwürfen Beschluss und Gesetzblatt; der Monitor liest die Zeile nicht und sucht über den Titel', 'derived'],
    // datenlage-pruefung.md, measured 14.11.2026: 6 of 130 Gesetzesentwürfe in the period of
    // GP XXVII (2019–2024) carry one, none of the 111 in the periods of GP XXVI and XXVIII.
    // „selten beigelegt; die beigelegten liest der Monitor noch nicht“ as `partial` until
    // 04.12.2026: one state could not say both answers, the label says the second since.
    tgu: ['partialNone', 'selten beigelegt'],
    // The Landtag's documents rest on one item read (datenlage-pruefung.md, 04.12.2026). „Nicht
    // erhoben" with „ohne den Weg keine späteren Fassungen" until then.
    texts: ['partialNone', 'das Archiv verlinkt das Gesetzblatt; Vorlage und beschlossenen Text führt der Landtag, ohne Verweis auf den Entwurf'],
    statements: ['published', R.afterFrist],
  },
  ktn: {
    verordnungen: ['published'],
    archive: ['partial', 'seit 2021; das Archiv nennt weder Beginn noch Frist'],
    // The Frist the monitor reckons: `deadlineFrom`, Kärnten's figure at this cell. The first
    // clause since 04.12.2026, with the count of the dropped end beside it
    // (`deadlineDroppedFigure`); „Was wieder verschwindet" said it until then.
    frist: ['partial', 'bei Gesetzesentwürfen nur, solange die Begutachtung läuft; bei Verordnungen teils nur „vier Wochen ab Zustellung“; die Frist rechnet dann der Monitor'],
    way: ['derived', 'Vorlage und Beschluss, über die Geschäftszahl'],
    kundmachung: ['derived', 'gelesen am Beschlussdatum im Titel des Gesetzblatts'],
    tgu: ['publishedPart', 'ganze Paragraphen und Absätze; rechts stehen die Anweisungen des Entwurfs; was feiner als ein Absatz ändert, zeigt der Monitor nicht'],
    // 15.11.2026: that the Land publishes no committee text was never checked — the reader
    // reads the Verfassungsdienst's pages only (`LAND_COMMITTEE_TEXT`: `reportNotRead`).
    // What is published and read is Vorlage and Gesetz; the rest is said as unknown.
    texts: ['partial', 'Vorlage, Gesetz; ob es einen Text des Ausschusses gibt, ist nicht erhoben'],
    statements: ['published', R.afterFrist],
  },
  noe: {
    verordnungen: ['published'],
    archive: ['none', R.gone],
    frist: ['partial', R.noStart],
    // The Landtag keeps the Vorlage a draft becomes; whether the Land links the two is
    // what is missing (as in Wien). Unchecked against the Landtag (datenlage-pruefung.md).
    way: ['none', 'das Land verknüpft den Entwurf nicht mit seiner Vorlage im Landtag'],
    kundmachung: ['none', R.gone],
    // One read in the survey of 24.11.2026 (two more were offline by then): two columns,
    // „Geltende Fassung" and „Vorgeschlagene Fassung", the right one keeping the old words
    // struck through (13 strike rules, 625 struck characters, no colour). The Land keeps no
    // archive, so the document goes with the draft at the end of the Frist; on 04.12.2026
    // none of its five running drafts, all Verordnungsentwürfe, carried one. So „teilweise".
    // „Die Form, in der das Land sie veröffentlicht" until 04.12.2026, which named no form.
    tgu: ['partialNone', 'nicht jedem Entwurf beigelegt und nach Fristende vom Netz; zweispaltig, das Gestrichene steht durchgestrichen in der rechten Spalte'],
    texts: ['none', R.gone],
    // datenlage-pruefung.md (14.11.2026): published at the Landtag, so by the legend the
    // monitor's gap — it cannot tie them to the draft.
    // Where they are, then the one obstacle, in the words of the cell „Weg" (04.12.2026).
    // „Beim Landtag, ohne Verknüpfung zum Entwurf" until then, which a first reader could
    // not place; the draft page's own wording („beim Gegenstand, zu dem der Entwurf dort
    // wird", `NOE_STATEMENTS_GAP`) did not carry in a cell either. The Land's page says it
    // of Gesetzesentwürfe, which go on to the Landtag (datenlage-pruefung.md, 14.11.2026);
    // where Stellungnahmen to a Verordnungsentwurf stand is not checked.
    statements: ['publishedNone', 'das Land veröffentlicht sie auf der Website des Landtags; welche Vorlage im Landtag zu welchem Entwurf gehört, sagt es nicht'],
  },
  ooe: {
    verordnungen: ['partial', `${R.noStart}; nach der Frist nichts mehr`],
    archive: ['published', 'seit 2020'],
    // datenlage-pruefung.md, measured 14.11.2026: all 7 Verordnungsentwürfe without a start.
    frist: ['partial', 'Verordnungsentwürfe ohne Beginn'],
    way: ['published'],
    kundmachung: ['partial', R.lawsByLandtag],
    tgu: ['published'],
    texts: ['published', 'Vorlage, Ausschuss, Gesetz'],
    statements: ['published', 'ab der Vorlage'],
  },
  sbg: {
    verordnungen: ['published'],
    archive: ['published', 'seit 2004'],
    frist: ['partial', 'solange sie läuft; bei abgeschlossenen nur noch der Beginn'],
    way: ['derived', 'erst nach der Kundmachung, über das RIS'],
    kundmachung: ['derived', 'Suche im Landesgesetzblatt, aus dem Text entschieden'],
    tgu: ['partial', 'nicht jedem Gesetzesentwurf beigelegt'],
    texts: ['partial', 'Vorlage, Gesetz; der Ausschussbericht trägt keinen Text'],
    statements: ['published', 'mit Zustimmung'],
  },
  stmk: {
    // datenlage-pruefung.md, read 14.11.2026: listed with Geschäftszahl, Frist and documents.
    verordnungen: ['publishedNone', 'das Land führt sie auf seiner „Plattform Landesrecht“ seit 2008; der Monitor liest nur die Seite des Landtags'],
    // datenlage-pruefung.md, read 14.11.2026: the Land's „Plattform Landesrecht" keeps
    // Gesetzesentwürfe from November 2000; June 2015 is where the monitor's reading starts.
    archive: ['publishedPart', 'das Land führt Gesetzesentwürfe seit November 2000; der Monitor liest die seit Juni 2015'],
    frist: ['published'],
    // Proven from a saved page of a Begutachtung. The Landtag's page of a Vorlage nobody could
    // open: its system answers the monitor with 403 (datenlage-pruefung.md, 04.12.2026).
    way: ['unknown', 'die Seite der Begutachtung nennt keine Vorlage; ob die Vorlage im Landtag die Begutachtung nennt, ist offen'],
    kundmachung: ['derived', R.byTitle],
    tgu: ['publishedNone', R.oneTextColoured],
    texts: ['unknown', 'Vorlage und Beschluss führt der Landtag als eigene Einträge; ob sie den Gesetzestext tragen, ist offen'],
    statements: ['published'],
  },
  t: {
    verordnungen: ['partial', 'nur im Informationsregister, ohne Fristfeld'],
    archive: ['partial', 'die Liste hält einen Entwurf nur einige Wochen; der Landtag führt ihn nur hinter einem Suchformular'],
    frist: ['partial', 'Verordnungsentwürfe ohne Frist'],
    way: ['published'],
    // datenlage-pruefung.md, measured 14.11.2026: for its 17 Verordnungsentwürfe nobody
    // names it; the title search finds 3. How the monitor searches stood in „Was der Monitor
    // selbst erschließt" until 04.12.2026; the cell says it since, beside the count.
    kundmachung: ['partial', `${R.lawsByLandtag}; der Monitor sucht sie über den Titel`],
    tgu: ['published'],
    // 15.11.2026, the Landtag's 52 Gegenstände of the type Regierungsvorlage (cached
    // pages of `tirol.ts`): „Bericht und Antrag" with 38, „Gesetz nach Beschlussfassung
    // im Landtag" with 20. The reader keeps neither (`report: null`,
    // `LAND_COMMITTEE_TEXT`). One report read: a page of reasoning, no law text
    // (docs/research/tirol-beschlusstext.md).
    texts: ['publishedPart', 'Vorlage, Gesetz; Bericht des Ausschusses und Beschluss des Landtags liest der Monitor noch nicht'],
    statements: ['published'],
  },
  // datenlage-pruefung.md, read 14.11.2026 (and again the same day): the page the monitor
  // reads loses a draft at its Frist's end, but the Land keeps a page per Gesetzesvorhaben,
  // listed under „Laufende und kürzlich abgeschlossene Gesetzesvorhaben"
  // (vorarlberg.at/laufende-gesetzesvorhaben), with the draft, „Externe Stellungnahmen",
  // Regierungsvorlage, Gesetzesbeschluss and Landesgesetzblatt. How long „kürzlich"
  // lasts the Land does not say.
  vbg: {
    // Five central pages read in full on 04.12.2026 (datenlage-pruefung.md); the portal's
    // categories per subject law were not opened, so no absence is claimed.
    verordnungen: ['unknown', 'die zentralen Seiten des Landes führen nur Gesetzesentwürfe; ob Fachrubriken seines Veröffentlichungsportals Verordnungsentwürfe auflegen, ist offen'],
    archive: ['publishedNone', `das Land führt kürzlich abgeschlossene ${R.vbgProject} weiter; wie lange, sagt es nicht`],
    frist: ['partial', R.noStart],
    way: ['publishedNone', `Vorlage und Beschluss stehen ${R.vbgProject}`],
    kundmachung: ['publishedNone', `das Gesetzblatt steht ${R.vbgProject}`],
    tgu: ['publishedNone', R.oneTextColoured],
    texts: ['publishedNone', `Vorlage und Beschluss stehen ${R.vbgProject}`],
    statements: ['publishedNone', `die von Organisationen stehen ${R.vbgProject}; die von Privatpersonen nur mit Einwilligung`],
  },
  w: {
    verordnungen: ['published'],
    archive: ['partial', 'mit dem Beschluss des Landtags vom Netz, höchstens nach einem Jahr'],
    frist: ['published'],
    way: ['none', 'das Land nennt die Vorlage nicht, und der Entwurf geht vom Netz'],
    kundmachung: ['derived', R.byTitle],
    tgu: ['published'],
    texts: ['none', 'der Entwurf geht mit dem Beschluss des Landtags vom Netz'],
    statements: ['published'],
  },
}

/**
 * The two steps the old table of the Länder did not have. The count: „Wie
 * viele eingehen, zählt kein Land öffentlich" (/so-funktionierts #laender).
 * The EU relation: where each Land states it (/so-funktionierts #eu-recht).
 */
const LAND_EXTRA: Record<LandCode, Record<'statementCount' | 'eu', StateAndText>> = {
  bgld: { statementCount: ['none', R.notCounted], eu: ['published', R.vorblatt] },
  ktn: { statementCount: ['none', R.notCounted], eu: ['publishedPart', R.proseOnly] },
  noe: { statementCount: ['none', R.notCounted], eu: ['publishedPart', `${R.ownHeading}; den Gesetzestext liest der Monitor nicht`] },
  ooe: { statementCount: ['none', R.notCounted], eu: ['published', 'in Abschnitt V und je Bestimmung'] },
  sbg: { statementCount: ['none', R.notCounted], eu: ['published', R.ownHeading] },
  stmk: { statementCount: ['none', R.notCounted], eu: ['published', 'in der Folgenabschätzung'] },
  t: { statementCount: ['none', R.notCounted], eu: ['publishedPart', R.proseOnly] },
  vbg: { statementCount: ['none', R.notCounted], eu: ['published', R.ownHeading] },
  w: { statementCount: ['none', R.notCounted], eu: ['published', R.vorblatt] },
}

/**
 * A gap sentence for a row as a whole (04.12.2026), under its summary in an
 * opened row: for a source the monitor cannot reach at the moment. The cells
 * keep saying what the source publishes and what the reader takes from it.
 *
 * Typed and dated, not a live status: the live state is what `/api/laender`
 * reports per source. Worded as a gap sentence is, the thing and then a
 * sentence, with the day the monitor's own log shows the first refusal;
 * never „derzeit" (`gaps.ts`). The Steiermark's sentence goes when the source answers
 * again; if the Landtag declines automated reading, the row becomes „für
 * Programme gesperrt" instead.
 */
export const DATENLAGE_ROW_GAPS: Partial<Record<DatenlageSourceKey, string>> = {
  stmk: gapDe('unavailable', 'das Dokumentensystem des Landtags, seit 25.11.2026. Die Zeile zeigt, was der Monitor bis dahin las.'),
}

const cellOf = ([mark, text, derived]: StateAndText): DatenlageCell => {
  const cell = datenlageCell(mark, text)
  return derived && (cell.source === 'published' || cell.source === 'partial') ? { ...cell, derived: true } : cell
}

function landSource(land: LandCode): DatenlageSource {
  const steps = { ...LAND_STATE[land], ...LAND_EXTRA[land] }
  const cells = Object.fromEntries(Object.entries(steps).map(([step, cell]) => [step, cellOf(cell)])) as Record<DatenlageStep, DatenlageCell>
  return {
    key: land,
    id: LAND_SLUG[land],
    name: LAND_NAME[land],
    level: 'land',
    summary: `${LAND_NAME[land]} ${LAND_COVERAGE[land].summary}`,
    ...(DATENLAGE_ROW_GAPS[land] ? { gap: DATENLAGE_ROW_GAPS[land] } : {}),
    cells,
  }
}

/* ------------------------------------------------------------------ */
/* The Bund                                                            */
/* ------------------------------------------------------------------ */

const BUND: DatenlageSource = {
  key: 'bund',
  id: 'bund',
  name: 'Bund',
  level: 'bund',
  summary: 'Der Bund veröffentlicht jeden Entwurf im Rechtsinformationssystem (RIS), Gesetzesentwürfe zusätzlich beim Parlament, das jeden weiteren Schritt bis zur Kundmachung führt. Beide Listen haben Lücken; der Monitor liest beide.',
  cells: {
    // api-exploration §2: 3.012 of 4.574 records are Verordnungen.
    verordnungen: { source: 'published', monitor: 'all', text: 'im RIS' },
    // api-exploration §2: closed consultations are retained, practical coverage from ~2004.
    archive: { source: 'published', monitor: 'all', text: 'seit etwa 2004' },
    // api-exploration §2c; so-funktionierts #gegenueberstellung.
    tgu: { source: 'published', monitor: 'all', text: 'zu den meisten Entwürfen; im RIS teils nur als Bild, der Monitor liest dann das PDF' },
    // api-exploration §2d; so-funktionierts #eu-recht.
    eu: { source: 'published', monitor: 'all', text: 'im Vorblatt, in festen Sätzen; den Akt nennt meist erst der Gesetzestext' },
    // api-exploration §2 (Beginn/Ende in RIS) and §1 (list 81).
    frist: { source: 'published', monitor: 'all' },
    // so-funktionierts #ohne-stellungnahmen.
    statements: { source: 'partial', monitor: 'all', text: 'zu Gesetzesentwürfen, beim Parlament; zu Verordnungen gibt es keine öffentliche Liste' },
    // api-exploration §1 (list 81, statement count); so-funktionierts #ohne-stellungnahmen.
    statementCount: { source: 'partial', monitor: 'all', text: 'zu Gesetzesentwürfen; Stellungnahmen zu Verordnungen zählt niemand' },
    // api-exploration §1 (stages, preconst) and §3. `partial` since datenlage-pruefung.md
    // (14.11.2026): two known gaps of the source, and „veröffentlicht“ has none in the legend.
    // That the Parlament names every step is the summary's sentence above.
    way: { source: 'partial', monitor: 'all', text: 'ein Entwurf, der als Antrag weitergeht, trägt keinen Verweis; von zusammengeführten Entwürfen verknüpft das Parlament nur einen mit der Vorlage' },
    // api-exploration §1 (statements.documents); so-funktionierts #vergleich.
    texts: { source: 'published', monitor: 'all', text: 'Vorlage, Ausschuss, Plenum, Gesetz' },
    // api-exploration §3 (bgbllinks); so-funktionierts, step „bundesgesetzblatt-ii".
    kundmachung: { source: 'partial', monitor: 'all', text: 'für Gesetze vom Parlament genannt, für Verordnungen von keiner Quelle; der Monitor sucht sie über Titel, Ministerium und Datum' },
  },
}

/** Every source in the page's order: the levels top down, then the Länder alphabetically. */
export const DATENLAGE_SOURCES: readonly DatenlageSource[] = [BUND, ...LAND_CODES.map(landSource)]

/** Each source's entry for one step, grouped by its mark in `DATENLAGE_MARK_ORDER`; empty groups left out. */
export function datenlageByMark<S extends DatenlageSource = DatenlageSource>(
  step: DatenlageStep,
  sources: readonly S[] = DATENLAGE_SOURCES as readonly S[],
): { mark: DatenlageMark; entries: { source: S; cell: DatenlageCell }[] }[] {
  return DATENLAGE_MARK_ORDER
    .map((mark) => ({
      mark,
      entries: sources
        .filter((source) => datenlageCellMark(source.cells[step]) === mark)
        .map((source) => ({ source, cell: source.cells[step] })),
    }))
    .filter((group) => group.entries.length > 0)
}

/* ------------------------------------------------------------------ */
/* The count of the monitor's own lists                                */
/* ------------------------------------------------------------------ */

/**
 * The monitor's own lists of the Länder, counted on one day (03.12.2026):
 * `shared/data/datenlage.json`, written by `pnpm corpus:datenlage` from
 * saved answers of `/api/laender`, never by hand. Figures at the cells read
 * it: the links the monitor makes itself, and the end of the Frist a Land
 * drops (two tables between the first and the second sheet until
 * 04.12.2026).
 * `tests/datenlageRecord.test.ts` holds the states above against it, where
 * a count of the lists can decide one.
 *
 * A Land the answers could not read has no counts (`read: false`); its
 * cell says so with the record's day, never a zero.
 */
export const DATENLAGE_COUNT: DatenlageRecord = countData as DatenlageRecord

const num = formatNumberDe

type LandCountOf = DatenlageLandCount
type GroupKey = 'open' | 'closed' | 'fristUnknown'
type FigureWords = Pick<DatenlageFigure, 'text' | 'population' | 'date'>

/** A Land's counts, or null where the answers could not read it. */
function landCount(r: DatenlageRecord, land: LandCode): LandCountOf | null {
  const c = r.lands[land]
  return c.read ? c : null
}

/** One figure summed over the kinds a sentence speaks of. */
function sumOf(c: LandCountOf, kinds: readonly ('gesetz' | 'verordnung')[], groups: readonly GroupKey[], pick: (g: DatenlageGroupCount) => number): number {
  return kinds.reduce((sum, kind) => sum + groups.reduce((s, group) => s + pick(c[kind][group]), 0), 0)
}

/** „am 03.12.2026 nicht abrufbar": a Land the answers of the record's day could not read. */
function unreadDe(r: DatenlageRecord): string {
  return `am ${formatDateDe(r.date)} nicht abrufbar`
}

/** „Zu 507 fand der Monitor die Kundmachung", „Zu einem …": the head of a Kundmachung sentence, or its whole where none was found. */
function kundmachungHeadDe(found: number): string | null {
  return found === 0 ? null : `Zu ${found === 1 ? 'einem' : num(found)} fand der Monitor die Kundmachung`
}
const NONE_FOUND_DE = 'Zu keinem fand der Monitor eine Kundmachung.'

/**
 * How often the monitor's own search found the Kundmachung of a closed
 * draft, and how often it had more than one candidate, as the figure at
 * the Land's cell „Kundmachung". „Jedes Mal mit einem einzigen Kandidaten"
 * only where every find was the search's and none had a second. The last
 * column of „Was der Monitor selbst erschließt" until 04.12.2026
 * (`kundmachungFoundDe`), which said the same as a line of its own.
 */
export function kundmachungFigure(land: LandCode, r: DatenlageRecord = DATENLAGE_COUNT): FigureWords {
  const date = formatDateDe(r.date)
  const c = landCount(r, land)
  // A Land the record could not read says so, never a zero (as `verordnungFristFigure`).
  if (!c) return { text: unreadDe(r), population: 'abgeschlossene Entwürfe', date }
  const all = ['gesetz', 'verordnung'] as const
  const closed = sumOf(c, all, ['closed'], (g) => g.rows)
  const found = sumOf(c, all, ['closed'], (g) => g.kundmachung.found)
  const bySearch = sumOf(c, all, ['closed'], (g) => g.kundmachung.bySearch)
  const notUnique = sumOf(c, all, ['closed'], (g) => g.kundmachung.notUnique)
  const head = kundmachungHeadDe(found)
  const text = !head
    ? NONE_FOUND_DE
    : notUnique > 0
      ? `${head}; bei ${num(notUnique)} gab es mehr als einen Kandidaten.`
      : bySearch === found ? `${head}, jedes Mal mit einem einzigen Kandidaten.` : `${head}.`
  return { text, population: closed === 1 ? '1 abgeschlossener Entwurf' : `${num(closed)} abgeschlossene Entwürfe`, date }
}

/**
 * How often the monitor found the Kundmachung of a Land's Verordnungsentwurf,
 * over every one the list holds, closed or not: Tirol names no Frist for
 * its Verordnungen (`fristUnknown`), so none of them is „abgeschlossen".
 * A line of „Was der Monitor selbst erschließt" until 04.12.2026
 * (`verordnungKundmachungFoundDe`).
 */
export function verordnungKundmachungFigure(land: LandCode, r: DatenlageRecord = DATENLAGE_COUNT): FigureWords {
  const date = formatDateDe(r.date)
  const c = landCount(r, land)
  if (!c) return { text: unreadDe(r), population: 'Verordnungsentwürfe', date }
  const found = sumOf(c, ['verordnung'], ['open', 'closed', 'fristUnknown'], (g) => g.kundmachung.found)
  const head = kundmachungHeadDe(found)
  return { text: head ? `${head}.` : NONE_FOUND_DE, population: `${num(c.verordnung.rows)} Verordnungsentwürfe`, date }
}

/** „keiner", „alle" or the number: how many of `of` rows carry a field. */
function howManyDe(count: number, of: number): string {
  if (count === 0) return 'keiner'
  return count === of ? 'alle' : num(count)
}

/**
 * The end of the Frist on closed and open rows, as a figure at the Land's
 * cell „Frist": a Land that names it while the Begutachtung runs and drops
 * it once it is over. `kinds` is what the figure speaks of: Kärnten's
 * Gesetzesentwürfe, all of Salzburg's. „Wann" of a line of „Was wieder
 * verschwindet" until 04.12.2026 (`deadlineDroppedDe`).
 */
export function deadlineDroppedFigure(land: LandCode, kinds: readonly ('gesetz' | 'verordnung')[], r: DatenlageRecord = DATENLAGE_COUNT): FigureWords {
  const date = formatDateDe(r.date)
  const noun = kinds.length === 1 && kinds[0] === 'gesetz' ? 'Gesetzesentwürfe' : kinds.length === 1 ? 'Verordnungsentwürfe' : 'Entwürfe'
  const c = landCount(r, land)
  if (!c) return { text: unreadDe(r), population: noun, date }
  const closed = sumOf(c, kinds, ['closed'], (g) => g.rows)
  const closedWith = sumOf(c, kinds, ['closed'], (g) => g.frist.deadline)
  const open = sumOf(c, kinds, ['open'], (g) => g.rows)
  const openWith = sumOf(c, kinds, ['open'], (g) => g.frist.deadline)
  const subject = howManyDe(closedWith, closed)
  const verb = subject === 'keiner' || closedWith === 1 ? 'trägt' : 'tragen'
  return {
    text: `Von ${num(closed)} abgeschlossenen ${verb} ${subject} das Ende der Frist, von ${num(open)} laufenden ${howManyDe(openWith, open)}.`,
    population: `${num(closed + open)} ${noun} ${periodsDe(r.gps)}`,
    date,
  }
}

/**
 * The links the monitor makes itself where a source does not name them, a
 * figure each at its cell (04.12.2026): a search of its own for the
 * Kundmachung, a join for Kärnten's Vorlage and Beschluss. They stood as
 * the table „Was der Monitor selbst erschließt" between the first and the
 * second table from 03.12.2026 (`datenlageErschlossen`), and seven of its
 * ten lines said what the hatched cells say; the count stood only there.
 * A figure of the record is composed from its counts; a typed one keeps
 * its own day. Salzburg's Regierungsvorlage was „nicht gezählt" there and
 * has no figure: its cell says how the monitor finds it.
 */
export function datenlageLinkFigures(r: DatenlageRecord = DATENLAGE_COUNT): DatenlageFigure[] {
  return [
    // so-funktionierts, step „bundesgesetzblatt-ii": 91,1 % where the Frist ended more than a year before.
    { source: 'bund', step: 'kundmachung', text: 'Zu 85,4 % fand der Monitor die Kundmachung.', population: '294 Verordnungsentwürfe seit 2024', date: 'Oktober 2026' },
    { source: 'bgld', step: 'kundmachung', ...kundmachungFigure('bgld', r) },
    // laender-luecken.md, table and §6a/§6b: 27 without a Vorlage stand in no period.
    { source: 'ktn', step: 'way', text: 'Zu 108 fand der Monitor Regierungsvorlage und Beschluss.', population: '135 Entwürfe seit 2021', date: '23.10.2026' },
    { source: 'ktn', step: 'kundmachung', ...kundmachungFigure('ktn', r) },
    { source: 'sbg', step: 'kundmachung', ...kundmachungFigure('sbg', r) },
    { source: 'stmk', step: 'kundmachung', ...kundmachungFigure('stmk', r) },
    { source: 't', step: 'kundmachung', ...verordnungKundmachungFigure('t', r) },
    { source: 'w', step: 'kundmachung', ...kundmachungFigure('w', r) },
  ]
}

/**
 * The figures of a row as a whole, under its summary in an opened row
 * (04.12.2026). The Bund's: the join that makes its two sources one row,
 * the first line of „Was der Monitor selbst erschließt" until then; it
 * belongs to no step, so it shows in no opened step.
 */
export const DATENLAGE_ROW_FIGURES: Partial<Record<DatenlageSourceKey, readonly FigureWords[]>> = {
  bund: [
    // `pnpm corpus:tgu-deckung -- --gp XXVIII` (decisions.md, „The monitor's own accuracy and coverage"): one only by date and ministry, one not in RIS.
    { text: 'Zu 162 fand der Monitor den Datensatz im RIS.', population: '163 Ministerialentwürfe der XXVIII. Gesetzgebungsperiode', date: '18.11.2026' },
  ],
}

/* ------------------------------------------------------------------ */
/* Measured figures                                                    */
/* ------------------------------------------------------------------ */

export interface DatenlageFigure {
  /** A source of the matrix, or the Länder together. The EU's figures are its table's (`datenlageEu.ts`). */
  source: DatenlageSourceKey | 'laender'
  step: DatenlageStep
  text: string
  /** What was counted. */
  population: string
  /** When — a day, or the month where the source names only that. */
  date: string
}

/**
 * Where a Land's Verordnungsentwürfe carry the end of their Frist, from the
 * count (03.12.2026): on the Land's page, reckoned by the monitor from the
 * cover letter (`deadlineFrom`, set only where the page names no day), or
 * nowhere. Over every Verordnungsentwurf the list holds, open, closed or
 * neither. A clause whose number is zero goes, except the first, which
 * carries the sentence's subject. Kärnten's figure, typed from
 * `laender-luecken.md` on 23.10.2026 until the count could say it.
 */
export function verordnungFristFigure(land: LandCode, r: DatenlageRecord = DATENLAGE_COUNT): Pick<DatenlageFigure, 'text' | 'population' | 'date'> {
  const date = formatDateDe(r.date)
  const c = landCount(r, land)
  // The table's words for a Land the record could not read, never a zero.
  if (!c) return { text: unreadDe(r), population: 'Verordnungsentwürfe', date }
  const groups = ['open', 'closed', 'fristUnknown'] as const
  const rows = c.verordnung.rows
  const withEnd = sumOf(c, ['verordnung'], groups, (g) => g.frist.deadline)
  const reckoned = sumOf(c, ['verordnung'], groups, (g) => g.frist.deadlineFrom)
  const missing = rows - withEnd
  const clauses = [
    `Die Frist steht bei ${num(withEnd - reckoned)} auf der Seite`,
    ...(reckoned > 0 ? [`bei ${num(reckoned)} ist sie aus dem Anschreiben gerechnet`] : []),
    ...(missing > 0 ? [`bei ${num(missing)} fehlt sie`] : []),
  ]
  return { text: `${clauses.join(', ')}.`, population: `${num(rows)} Verordnungsentwürfe`, date }
}

/**
 * The record's periods as the population says them: „im Zeitraum der
 * XXVIII. Gesetzgebungsperiode", „in den Zeiträumen der XXVI. bis XXVIII.
 * Gesetzgebungsperiode" for a run of three or more, the periods listed
 * where they do not run on. Never typed: a record of other periods says
 * its own. Written out since 04.12.2026, as everywhere else on the site
 * („GP" until then).
 */
function periodsDe(gps: readonly string[]): string {
  const dotted = gps.map((gp) => `${gp}.`)
  if (dotted.length === 1) return `im Zeitraum der ${dotted[0]} Gesetzgebungsperiode`
  const numbers = gps.map(romanToInt)
  const run = numbers.every((n, i) => n !== null && (i === 0 || n === numbers[i - 1]! + 1))
  const listed = run && dotted.length > 2
    ? `${dotted[0]} bis ${dotted.at(-1)}`
    : `${dotted.slice(0, -1).join(', ')} und ${dotted.at(-1)}`
  return `in den Zeiträumen der ${listed} Gesetzgebungsperiode`
}

/**
 * How many of a Land's Gesetzesentwürfe carry a Textgegenüberstellung, from
 * the count (03.12.2026): over the three groups of `gesetz`, open, closed
 * and neither, in the periods the record asked. Salzburg's figure, typed
 * from `laender-luecken.md` until 03.12.2026 as 151 of 357 in the Land's
 * register since 2004 (23.10.2026); the maintainer chose the count's,
 * which renews itself and counts drafts a reader can open here.
 */
export function gesetzTguFigure(land: LandCode, r: DatenlageRecord = DATENLAGE_COUNT): Pick<DatenlageFigure, 'text' | 'population' | 'date'> {
  const date = formatDateDe(r.date)
  const c = landCount(r, land)
  // The words `verordnungFristFigure` gives a Land the record could not read, never a zero.
  if (!c) return { text: unreadDe(r), population: 'Gesetzesentwürfe', date }
  const rows = c.gesetz.rows
  const withTgu = sumOf(c, ['gesetz'], ['open', 'closed', 'fristUnknown'], (g) => g.tgu.withTgu)
  const share = rows > 0 ? ` (${Math.round((100 * withTgu) / rows)} %)` : ''
  return {
    text: `${num(withTgu)} haben eine Textgegenüberstellung${share}.`,
    population: `${num(rows)} Gesetzesentwürfe ${periodsDe(r.gps)}`,
    date,
  }
}

/**
 * The measured figures behind the cells, each with its population and day.
 * They are not re-measured here: re-measure in the named source first. Two
 * are the count's (Kärnten's Frist, `verordnungFristFigure`; Salzburg's
 * Textgegenüberstellung, `gesetzTguFigure`) and move with it.
 *
 * Each stands where its mark is (03.12.2026): in the opened source under the
 * step's words, and in the opened step under the source's entry; the
 * Länder's together as a line of their own after the step's groups
 * (`datenlageFiguresAt`). Until then they stood in a list „Gemessen" at the
 * page's end, far from the cells they explain; the EU's went to its own
 * block, which its lawmaking walks instead of these steps, and stand at the
 * cells of its table since (`datenlageEu.ts`).
 *
 * What the monitor makes of a source — how often its own comparisons are
 * right — stands on `/genauigkeit` since 19.11.2026, from a measurement
 * round's record (`shared/data/genauigkeit.json`); the two Lesefassung
 * figures that stood here moved there. What stays is what a source
 * publishes. How often the monitor finds by a join or a search of its own
 * what a source does not name stood from 03.12.2026 in the table „Was der
 * Monitor selbst erschließt", and the five figures of that kind that stood
 * here went there; since 04.12.2026 that table is gone and every such
 * count stands here again, at its cell (`datenlageLinkFigures`), with the
 * end of the Frist Kärnten and Salzburg drop (`deadlineDroppedFigure`,
 * „Was wieder verschwindet" until then). The Bund's join of RIS and
 * Parliament belongs to no step: it stands under the Bund's summary
 * (`DATENLAGE_ROW_FIGURES`). The same thing stood twice, as a mark with its
 * „how" and as a line with its count.
 *
 * Two typed figures of the Länder are held against the count or say why
 * not (`tests/datenlageRecord.test.ts`): Burgenland's is the count's numbers
 * with a split by period the count does not have; Oberösterreich's the
 * count cannot say, its list carries no documents.
 */
export const DATENLAGE_FIGURES: readonly DatenlageFigure[] = [
  {
    // api-exploration §2, „The type split".
    source: 'bund',
    step: 'statements',
    text: '65,9 % der Begutachtungen betreffen Verordnungen; zu ihren Stellungnahmen gibt es keine öffentliche Liste.',
    population: '4.574 Datensätze im RIS',
    date: '17.09.2026',
  },
  {
    // `pnpm corpus:tgu-deckung -- --gp XXVIII`, line „(d) Vereinigung": at Parliament
    // or in the joined RIS record. 121 of 132 on 10.09.2026 (api-exploration §2c).
    source: 'bund',
    step: 'tgu',
    text: '147 haben eine Textgegenüberstellung.',
    population: '163 Ministerialentwürfe der XXVIII. Gesetzgebungsperiode',
    date: '18.11.2026',
  },
  {
    // so-funktionierts #eu-recht.
    source: 'bund',
    step: 'eu',
    text: 'Bei 43 sagt das Vorblatt, der Entwurf setze eine Richtlinie um (28 %); einen Bezug zum EU-Recht nennen 64 (42 %).',
    population: '154 Ministerialentwürfe der XXVIII. Gesetzgebungsperiode mit Datensatz im RIS',
    date: '04.11.2026',
  },
  {
    // so-funktionierts #eu-recht.
    source: 'laender',
    step: 'eu',
    text: '57 sagen, dass sie EU-Recht umsetzen (12 %), 37 davon mit Akt.',
    population: '489 Landesentwürfe der XXVIII. Gesetzgebungsperiode',
    date: '04.11.2026',
  },
  // The end of the Frist Kärnten drops, of its Gesetzesentwürfe, first at the cell; then the
  // Verordnungsentwürfe's. „Was wieder verschwindet" until 04.12.2026.
  { source: 'ktn', step: 'frist', ...deadlineDroppedFigure('ktn', ['gesetz']) },
  // The count of 03.12.2026; typed until then from laender-luecken.md (table, „Verordnungen",
  // and §6d) as 14 on the page, 9 reckoned, 3 missing of 26 (23.10.2026).
  { source: 'ktn', step: 'frist', ...verordnungFristFigure('ktn') },
  // The end of the Frist Salzburg drops, of all its drafts. „Was wieder verschwindet" until 04.12.2026.
  { source: 'sbg', step: 'frist', ...deadlineDroppedFigure('sbg', ['gesetz', 'verordnung']) },
  {
    // laender-luecken.md, table. The count cannot say it: Oberösterreich's list rows carry
    // no documents (`tgu.withDocuments` 0), the Land's page is read per draft.
    source: 'ooe',
    step: 'tgu',
    text: '73 haben eine Textgegenüberstellung.',
    population: '90 Gesetzesentwürfe',
    date: '23.10.2026',
  },
  // The count's (03.12.2026, decided by the maintainer): the lists of the record's periods.
  // laender-luecken.md keeps the register's 151 of 357 since 2004 (23.10.2026).
  { source: 'sbg', step: 'tgu', ...gesetzTguFigure('sbg') },
  {
    // datenlage-pruefung.md, „Was nicht stimmt" (Burgenland). The count of 03.12.2026 has
    // the same 6 of 241 over the three periods; the test holds the two together. 241 is
    // 71 + 130 + 40, the three periods the line named until 04.12.2026: „6 haben eine
    // Textgegenüberstellung; in den Zeiträumen der XXVI. GP (71) und der XXVIII. GP (40)
    // keiner." over „130 Gesetzesentwürfe im Zeitraum der XXVII. GP".
    source: 'bgld',
    step: 'tgu',
    text: '6 haben eine Textgegenüberstellung, alle aus dem Zeitraum der XXVII. Gesetzgebungsperiode.',
    population: '241 Gesetzesentwürfe in den Zeiträumen der XXVI. bis XXVIII. Gesetzgebungsperiode',
    date: '14.11.2026',
  },
  ...datenlageLinkFigures(),
]

/** The figures of one source, or of the Länder together, at one step: what its cell shows under its words. */
export function datenlageFiguresAt(source: DatenlageFigure['source'], step: DatenlageStep): DatenlageFigure[] {
  return DATENLAGE_FIGURES.filter((f) => f.source === source && f.step === step)
}

/**
 * The word over a counted figure, wherever the page shows one: under a
 * cell's words in an opened row or step and under a row's summary
 * (`DatenlageFigureNote`); the last column of „Was der Monitor selbst
 * erschließt" too, until that table went (04.12.2026). „Gemessen" until
 * 03.12.2026: this page counts what is there; `/genauigkeit` measures how
 * often the monitor is right and keeps „Gemessen". „Gezählt" is the word
 * `/zahlen` gives its counts. It stood among the row labels of the object
 * blocks (`DATENLAGE_OBJECT_DE`) until they became tables (04.12.2026).
 */
export const DATENLAGE_FIGURE_DE = {
  counted: 'Gezählt',
} as const

/* ------------------------------------------------------------------ */
/* What the text comparison would need                                 */
/* ------------------------------------------------------------------ */

/**
 * What a source would have to publish for the monitor's text comparisons
 * to show more and to check more surely (20.11.2026) — the other side of
 * `/genauigkeit`. That page says how often a comparison holds and where a §
 * ends on its way; this block says which of those ends are the source's to
 * close, and with what. Each need stands beside what happens today, with
 * the count of the measurement round (`shared/data/genauigkeit.json`), so a
 * figure is never typed here and never differs from the other page.
 *
 * A NEED, NOT A REPROACH: the sentence names the data and what the monitor
 * does without it. Nothing here says a source ought to have published it —
 * no law asks a ministry for a consolidated text of its draft.
 *
 * ONLY WHAT THE RECORD CARRIES. A need whose size no harness has measured
 * (tables in RIS, a draft written against a text RIS does not carry yet) is
 * not listed until it is. And none whose cause is not proven the source's:
 * the 232 §§ where the annex's standing text was „not found like this in
 * RIS" stood here for an hour as a need towards RIS, until all 232 were held
 * against every Fassung — in 152 the monitor misread the annex or the RIS
 * text, or looked up a Fassung promulgated after the reference date.
 *
 * IN ITS STEPS (03.12.2026). It stood as a section of its own under the
 * object blocks; each need belongs to one step and stands now in that
 * step's opened panel, after „Was der Monitor dafür bräuchte", under the section's
 * heading and with its intro (`DATENLAGE_BEDARF_DE`): the
 * Textgegenüberstellung and the whole Paragraph under „Textgegenüberstellung" (`tgu`),
 * documents as text under „Texte" (`texts`). The section's anchor lands on
 * the overview (`DATENLAGE_OVERVIEW_FORMER_IDS`).
 */
export interface DatenlageNeed {
  what: string
  today: string
  /** The step whose opened panel shows it. */
  step: DatenlageStep
}

export interface DatenlageBedarf {
  /** Whose data it would be: „Vom Bund". */
  from: string
  needs: readonly DatenlageNeed[]
}

/** The section's anchor until 03.12.2026; an old link lands on the overview. */
export const DATENLAGE_BEDARF_ID = 'vergleich-bedarf'

/** The block's heading, the section's until 03.12.2026, the same words. */
export const DATENLAGE_BEDARF_DE = {
  heading: 'Was der Textvergleich bräuchte',
} as const

/**
 * The block's intro, the section's three sentences, cut around the link to
 * `/genauigkeit` so the component can link the name without retyping them.
 */
export function datenlageBedarfIntro(r = GENAUIGKEIT): { before: string; link: { label: string; href: string }; after: string } {
  return {
    before: 'Wie viel der Monitor von einer Änderung zeigen kann, hängt an dem, was die Quellen veröffentlichen. Mit diesen Angaben könnte er mehr zeigen und sicherer prüfen. Die Zahlen sind die der Seite ',
    link: { label: 'Genauigkeit', href: GENAUIGKEIT_PATH },
    after: `, gemessen am ${datenlageBedarfDateDe(r)}.`,
  }
}

/**
 * `sources` are the matrix's rows: the Länder whose Textgegenüberstellung the
 * monitor reads in part (`monitor: 'part'` at `tgu`) are named from them, after the record's
 * list, since a first reader's test (04.12.2026) found the panel's lines
 * disagreeing: „Kärnten: liest der Monitor teilweise" above, and a list of
 * four without Kärnten below. The record holds Kärnten apart (`kaernten`).
 */
export function datenlageBedarf(r = GENAUIGKEIT, sources: readonly DatenlageSource[] = DATENLAGE_SOURCES): DatenlageBedarf[] {
  const n = formatNumberDe
  const funnel = wegFunnel(r.lesefassung.funnel)
  const cause = r.lesefassung.funnel.causes
  const ls = r.laender.stations
  const tguRead: readonly string[] = r.laender.tgu.lands
  const tguInPart = sources.filter((s) => s.level === 'land' && datenlageCellMonitor(s.cells.tgu) === 'part' && !tguRead.includes(s.key)).map((s) => s.key)
  return [
    {
      from: 'Vom Bund',
      needs: [
        {
          what: 'Den ganzen Paragraphen in der vorgeschlagenen Fassung, vom Ministerium selbst veröffentlicht',
          step: 'tgu',
          today: `Ein Entwurf enthält nur die Anweisungen, was zu ändern ist. Der Monitor wendet sie selbst an; bei ${n(cause.verweigert ?? 0)} von ${n(funnel.total)} Paragraphen gelingt das nicht sicher.`,
        },
        {
          what: 'Die Textgegenüberstellung als Daten: je Paragraph, mit dem Gesetz, zu dem er gehört',
          step: 'tgu',
          today: `Der Monitor liest sie aus einer Tabelle oder einem PDF. Bei ${n(cause['anhang-ungeteilt'] ?? 0)} Paragraphen liest er nicht heraus, wo ein Gesetz endet und das nächste beginnt.`,
        },
        {
          what: 'Eine Textgegenüberstellung, die jeden geänderten Paragraphen ganz zeigt',
          step: 'tgu',
          today: `Oft zeigt sie Auszüge. Bei ${n(cause['anhang-schweigt'] ?? 0)} Paragraphen zeigt sie keine Änderung, an der sich unser Ergebnis prüfen ließe.`,
        },
      ],
    },
    {
      from: 'Von den Ländern',
      needs: [
        {
          what: 'Eine Textgegenüberstellung zu jedem Gesetzesentwurf, in einer Form, die sich lesen lässt',
          step: 'tgu',
          // A second sentence sent the reader to „die Übersicht oben" for the other Länder, written
          // for the section under the matrix. Removed 03.12.2026: the need stands inside the
          // step's own panel now, under every Land's entry for that step.
          today: `Der Monitor liest sie bei ${landList(tguRead)}${tguInPart.length ? `, zum Teil bei ${landList(tguInPart)}` : ''}.`,
        },
        {
          what: 'Die Dokumente von Land und Landtag als Text, nicht nur als PDF',
          step: 'texts',
          today: `Aus den PDFs liest der Monitor nicht alles: ${n(ls.unread)} Anweisungen sind als „Nicht lesbar“ benannt, ${n(ls.withheld)} nicht gezeigt.`,
        },
      ],
    },
  ]
}

/** The needs one step's panel shows, in their groups; a group without a need for the step left out. */
export function datenlageBedarfAt(step: DatenlageStep, r = GENAUIGKEIT): DatenlageBedarf[] {
  return datenlageBedarf(r)
    .map((group) => ({ from: group.from, needs: group.needs.filter((need) => need.step === step) }))
    .filter((group) => group.needs.length > 0)
}

/** „Die Zahlen sind vom 19.11.2026." */
export function datenlageBedarfDateDe(r = GENAUIGKEIT): string {
  return formatDateDe(r.date)
}

/** The name a figure's source goes by on the page: a row's source by its name, the Länder by their level. */
export function datenlageFigureSourceName(source: DatenlageFigure['source']): string {
  if (source === 'laender') return LEVEL_LABEL_DE.land
  return DATENLAGE_SOURCES.find((s) => s.key === source)!.name
}

export function datenlageStepLabel(step: DatenlageStep): string {
  return DATENLAGE_STEPS.find((s) => s.key === step)!.label
}

/* ------------------------------------------------------------------ */
/* The overview: a matrix of marks                                     */
/* ------------------------------------------------------------------ */

/**
 * The marks of the overview (03.12.2026): each cell a mark, the words one
 * click away (an opened source, an opened step). The text views alone made
 * a reader read 110 cells to see where a step is thin.
 *
 * TWO CHANNELS, ONE MARK (maintainer, 04.12.2026, after two first readers'
 * tests and six mocked variants): the FILL is the source, dark for all,
 * grey for a part, white for nothing, the hatch where the monitor works out
 * what the source does not name; the FRAME is the monitor, solid where it
 * reads what there is, brackets for a part, dotted where it does not read
 * it; a small dot without a frame is „nicht erhoben". Eight marks for eight
 * states stood here until then (`DATENLAGE_MARK_OF`, `DATENLAGE_MARKS`), and
 * readers could not tell whose gap a mark showed. The component draws a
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
 * The fold under a sheet's legend, „Was die Angaben heißen" (03.12.2026; a
 * section of its own further down until then), in three groups since
 * 04.12.2026: the fill, the frame, and what the overview does not say. A
 * sheet lists only what its cells use (`datenlageSheetKey`). „Nicht
 * veröffentlicht" and „für Programme gesperrt" share the white fill and
 * have a sentence each.
 */
export const DATENLAGE_KEY_GROUPS: readonly { key: 'fill' | 'frame' | 'unsaid'; heading: string; entries: readonly DatenlageKeyEntry[] }[] = [
  {
    key: 'fill',
    heading: 'Die Füllung: was die Quelle veröffentlicht',
    entries: [
      { key: 'published', mark: 'published', label: SOURCE_DE.published, meaning: 'Die Quelle veröffentlicht es.', uses: (c) => c.source === 'published' },
      { key: 'partial', mark: 'partial', label: SOURCE_DE.partial, meaning: 'Die Quelle veröffentlicht einen Teil; was fehlt, steht dabei.', uses: (c) => c.source === 'partial' },
      { key: 'none', mark: 'none', label: SOURCE_DE.none, meaning: 'Die Quelle veröffentlicht es nicht, oder nicht lange genug, um einem Entwurf zu folgen.', uses: (c) => c.source === 'none' && !c.derived },
      { key: 'closed', mark: 'closed', label: SOURCE_DE.closed, meaning: 'Die Quelle veröffentlicht es für Menschen und schließt Programme aus. Der Monitor kann es dann nicht lesen.', uses: (c) => c.source === 'closed' },
      { key: 'derived', mark: 'derived', label: `${SOURCE_DE.none}, ${DERIVED_DE}`, meaning: 'Die Quelle nennt es nicht; der Monitor schließt es aus ihren Dokumenten oder sucht es im Rechtsinformationssystem. Die Seite eines Entwurfs sagt dann, dass die Zuordnung unsere ist.', uses: (c) => c.source === 'none' && c.derived === true },
    ],
  },
  {
    key: 'frame',
    heading: 'Der Rahmen: was der Monitor davon liest',
    entries: [
      { key: 'readAll', mark: 'published', label: 'liest, was es gibt', meaning: 'Der Monitor liest alles, was die Quelle dazu veröffentlicht.', uses: (c) => datenlageCellMonitor(c) === 'all' },
      { key: 'readPart', mark: 'publishedPart', label: 'liest einen Teil davon', meaning: 'Der Monitor liest bisher nur einen Teil davon; welchen, steht dabei.', uses: (c) => datenlageCellMonitor(c) === 'part' },
      { key: 'readNone', mark: 'publishedNone', label: 'liest es nicht', meaning: 'Der Monitor liest es nicht: weil der Leser dafür noch fehlt, oder weil es Privatpersonen nennt. Welcher Grund gilt, steht dabei.', uses: (c) => datenlageCellMonitor(c) === 'none' },
    ],
  },
  {
    // 16.11.2026, „Was nicht geprüft ist" until then.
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
 */
export const DATENLAGE_LEGEND_DE = {
  fill: 'Füllung · die Quelle',
  frame: 'Rahmen · der Monitor',
  noneOrClosed: `${SOURCE_DE.none} oder ${SOURCE_DE.closed}`,
} as const

/**
 * The matrix's words: its hidden caption, the hidden name of the sources'
 * column (the word the count tables' first column said until 04.12.2026), the label of a
 * step's need („Ziel für die Länder" until 04.12.2026), the label of the legend's fold. The words this matrix
 * brought stand together in `DATENLAGE_NAMES_DE`.
 */
export const DATENLAGE_MATRIX_DE = {
  caption: 'Was jede Quelle zu jedem Schritt veröffentlicht und was der Monitor davon liest',
  sourceColumn: 'Quelle',
  needed: 'Was der Monitor dafür bräuchte',
  meanings: 'Was die Angaben heißen',
} as const

/**
 * The matrix's rows (03.12.2026): the sources under their levels' bars,
 * the Bund's one row under „Bund", the nine Länder under „Länder". Sources
 * go down the page because they grow (more levels, more countries) and
 * the steps stay near ten.
 */
export const DATENLAGE_LEVEL_GROUPS: readonly { level: Level; label: string; sources: readonly DatenlageSource[] }[] = LEVELS.map((level) => ({
  level,
  label: LEVEL_LABEL_DE[level],
  sources: DATENLAGE_SOURCES.filter((source) => source.level === level),
}))

/** A source's name on its row: the Bund's says which two lists it is, since the bar above already says „Bund". */
export function datenlageRowName(source: DatenlageSource): string {
  return source.key === 'bund' ? DATENLAGE_NAMES_DE.bundRow : source.name
}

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

/** The sentence under the matrix: why the EU is no row, and where its table is. */
const EU_NOTE_DE = `Die Schritte hier sind die eines Entwurfs. Die Gesetzgebung der EU hat andere; was der Monitor davon liest und was nicht, steht unter „${EU_OBJECT_NAME_DE}“.`

/**
 * The sentence under the matrix, cut around the table's name where it
 * points to it, so the page can link the name without retyping the
 * sentence. It was the meaning of the state `ownObject` until 03.12.2026.
 */
export function datenlageEuNote(): { before: string; name: string; after: string } {
  const at = EU_NOTE_DE.lastIndexOf(EU_OBJECT_NAME_DE)
  return { before: EU_NOTE_DE.slice(0, at), name: EU_OBJECT_NAME_DE, after: EU_NOTE_DE.slice(at + EU_OBJECT_NAME_DE.length) }
}

/* ------------------------------------------------------------------ */
/* What stands open, in the URL                                        */
/* ------------------------------------------------------------------ */

/**
 * `?quelle=tirol` opens a source's row, `?schritt=kundmachung` a step's
 * column (03.12.2026; `?schritt=` opened a step's row before the matrix
 * turned). One thing at a time, so an opened row or column can be sent and
 * the server renders it open; given both, the source wins, as a link that
 * names a source is the more specific. An unknown value opens nothing.
 * `?ansicht=`, the parameter of the two views the matrix replaced, is
 * simply ignored. Not `?quellen=`, the lists' choice of sources
 * (`SOURCE_PARAM`).
 */
export const DATENLAGE_SOURCE_PARAM = 'quelle'

/**
 * The anchors the overview answers to besides its own (`ProseSection`
 * `formerId`), each a section the overview absorbed: „Nach Quelle"
 * (03.12.2026, the opened source), „Gemessen" and „Was der Textvergleich
 * bräuchte" (03.12.2026, the figures at their cells, the needs in their
 * steps). A fragment cannot open a step, so an old link lands on the
 * matrix, closed. „Was der Monitor selbst erschließt" (`#erschlossen`) is
 * none of them since 04.12.2026: it stood here the same morning only for
 * the link on `/ueber`, the anchor was never deployed, and that link opens
 * the step „Kundmachung" since (`datenlageStepHref`).
 */
export const DATENLAGE_OVERVIEW_FORMER_IDS: readonly string[] = ['nach-quelle', 'gemessen', DATENLAGE_BEDARF_ID]
export const DATENLAGE_STEP_PARAM = 'schritt'

const firstOf = (value: unknown): unknown => (Array.isArray(value) ? value[0] : value)

export function parseDatenlageSource(value: unknown, sources: readonly Pick<DatenlageSource, 'id'>[] = DATENLAGE_SOURCES): string | null {
  const v = firstOf(value)
  return typeof v === 'string' && sources.some((s) => s.id === v) ? v : null
}

export function parseDatenlageStep(value: unknown, steps: readonly Pick<DatenlageStepInfo, 'id'>[] = DATENLAGE_STEPS): string | null {
  const v = firstOf(value)
  return typeof v === 'string' && steps.some((s) => s.id === v) ? v : null
}

/** What stands open from a query: a source, a step, or nothing; never both. */
export function datenlageOpenFromQuery(query: Record<string, unknown>): { source: string | null; step: string | null } {
  const source = parseDatenlageSource(query[DATENLAGE_SOURCE_PARAM])
  return { source, step: source ? null : parseDatenlageStep(query[DATENLAGE_STEP_PARAM]) }
}
