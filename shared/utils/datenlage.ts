/**
 * What each source publishes for each step of following a law, and why
 * something is missing — the facts behind /datenlage (14.11.2026).
 *
 * The Bund and the nine Länder side by side. Two readers: someone who
 * wonders why a page shows a gap, and a Land that is sent the link and
 * sees its own state beside the others'. So the page describes and never
 * grades: no totals per source, no order but the levels and the alphabet,
 * and every missing piece says whose it is. Only a gap of the source is the
 * source's to close; a gap of the monitor is ours: every cell answers both
 * apart (`DatenlageCell`, the source's fill and the monitor's frame of its
 * mark).
 *
 * The page shows the cells once, as a matrix of marks: the sources down the
 * page under their levels' bars, the steps across
 * (`DATENLAGE_LEVEL_GROUPS`, `datenlageCellMark`). A source's row opens to
 * its words (`?quelle=`), a step's column to every source's words for it
 * (`?schritt=`), so a Land sent `/datenlage?quelle=tirol#tirol` reads its
 * own. The EU is no row: another procedure gets a sheet of its own,
 * „Entwürfe der EU" (`datenlageEu.ts`) and „Anliegen"
 * (`datenlageAnliegen.ts`), drawn by the one component from
 * `datenlageSheet.ts`.
 *
 * Each cell is its two answers and one text: the words a reader reads after
 * the cell's label and a colon (the label composed of both answers,
 * `datenlageCellLabel`). The text never says what the label says;
 * `tests/datenlage.test.ts` holds that for every cell. The lists' notice reads the states
 * (`landsIncompleteFor`). The states and the Länder's texts are derived from
 * `docs/research/laender-luecken.md`, which says per gap whether the Land
 * does not publish it or the monitor does not read it.
 * `docs/research/datenlage-pruefung.md` checked those states against the
 * Länder's own pages and the lists (14.11.2026); the cells it corrected say
 * so beside them. Where neither memo nor another measured source settles a
 * cell, it is `unknown` („nicht erhoben") — never a guess.
 *
 * The Bund's cells come from `docs/api-exploration.md` (§1 Parliament, §2
 * RIS Begut, §2c Textgegenüberstellung, §2d Vorblatt and Cellar, §3 the
 * chain) and from the explanations on /so-funktionierts as of 14.11.2026.
 *
 * A count of the monitor's own lists checks the states (since 03.12.2026,
 * `DATENLAGE_COUNT`, `shared/data/datenlage.json`): `tests/datenlageRecord.test.ts`
 * holds each state a list count can decide against it, and figures at the
 * cells are composed from it. It decides none at „Abstimmung"
 * (05.12.2026): the lists carry no vote, so those cells rest on the readers'
 * caches and the memos their comments name.
 * The count and every figure stand in `datenlageFigures.ts`, so this module
 * carries no data and a page that reads a cell does not load the record.
 *
 * Every figure stands where its mark is: a measured figure under its
 * cell's words, in the opened source and the opened step
 * (`datenlageSheetFiguresAt`), and what the text comparison would need in the
 * panel of the step it belongs to (`datenlageBedarfAt`). Old anchors of
 * sections land on the overview (`DATENLAGE_OVERVIEW_FORMER_IDS`).
 *
 * What the LAW prescribes is no step here (29.11.2026): `/rechtslage`
 * (`shared/utils/rechtslage.ts`) answers the legal question for a reader
 * who asks it. This module answers what a source publishes.
 *
 * German copy lives here, beside the keys, so a second language can replace
 * it without touching the page.
 *
 * Pure module (auto-imported; vitest imports it relatively).
 */
import type { LandCode } from '../types'
import { DATENLAGE_STEP_ID, datenlageSourceId } from './datenlageAddress'
import { DATENSCHUTZ_HOSTING_LINK, type DatenlageLinkedText } from './datenlageLinks'
import { datenlageCell, SHY, type DatenlageCell, type DatenlageMark } from './datenlageCell'
import { LAND_CODES, LAND_NAME } from './laender'
import { LAND_COVERAGE, type CoverageRow } from './laenderCoverage'
import { LEVELS, LEVEL_LABEL_DE, type Level } from './levels'

/**
 * The day the cells were last held against the sources: the Länder's
 * states against their own pages and the monitor's lists
 * (`docs/research/datenlage-pruefung.md`, first on 14.11.2026, its
 * „Erhebung" on 04.12.2026; the step „Abstimmung" in every source on
 * 05.12.2026, `docs/research/landtagsregister.md`, „Abstimmungen"; every
 * cell of every source again on 14.12.2026, „Nachprüfung 14.12.2026"), the
 * Bund's as the site explained them. The
 * comment beside a cell names the reading it rests on; the measured figures
 * carry their own days. The page prints it as „Stand" in the credit line
 * under the overview, where `/rechtslage` prints the day its provisions
 * were read.
 */
export const DATENLAGE_CHECKED_ON = '2026-12-14'

export type DatenlageStep = CoverageRow | 'statementCount' | 'eu' | 'vote'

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
   * What the monitor would need of a source to show the step. Every step
   * has one (10.12.2026). Where `docs/research/laender-luecken.md`, a memo
   * about the Länder, names a „Ziel" for the matching gap, the need comes
   * from it; „Abstimmung" (05.12.2026: the memo has the row
   * „Landtagsbeschluss" and no „Ziel" for it), „EU-Bezug" and „Texte"
   * (10.12.2026) brought their own. Worded so it fits the Bund's row as
   * well as a Land's. A need, never a goal for the Länder
   * (`docs/decisions/ui.md`, „An opened step ends in what the monitor
   * would need").
   */
  needed: string
  /**
   * Whether the monitor keeps what a source takes offline again at this
   * step, one sentence in the opened step before „Was der Monitor dafür
   * bräuchte". Every Land it names has a cell at the step that is not „veröffentlicht“
   * read whole (`published`)
   * (`tests/datenlageSheets.test.ts`). A plain sentence, or one with a link
   * in it where the step points to the page that holds the rest
   * (05.12.2026, „Archiv").
   */
  keptByMonitor?: string | DatenlageLinkedText
}

/**
 * The words of this page's matrix, together so they can be swapped in one
 * place. The maintainer read the step names on 03.12.2026.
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
    vote: 'Abstimmung',
    texts: 'Texte',
    kundmachung: 'Kundmachung',
  },
  stepHeads: {
    verordnungen: `Verord${SHY}nungen`,
    tgu: `Text${SHY}gegen${SHY}über${SHY}stellung`,
    statements: `Stellung${SHY}nahmen`,
    vote: `Abstim${SHY}mung`,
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

/** A step's anchor (`DATENLAGE_STEP_ID`) and its names. */
const stepName = (key: DatenlageStep): Pick<DatenlageStepInfo, 'id' | 'label' | 'head'> => {
  const heads: Partial<Record<DatenlageStep, string>> = DATENLAGE_NAMES_DE.stepHeads
  return { id: DATENLAGE_STEP_ID[key], label: DATENLAGE_NAMES_DE.steps[key], head: heads[key] ?? DATENLAGE_NAMES_DE.steps[key] }
}

/** Every step, in procedure order. */
export const DATENLAGE_STEPS: readonly DatenlageStepInfo[] = [
  {
    key: 'verordnungen',
    ...stepName('verordnungen'),
    question: 'Ob die Quelle neben Gesetzesentwürfen auch Verordnungsentwürfe zur Begutachtung veröffentlicht.',
    // §5 (Oberösterreich) and §6d (Kärnten, Tirol).
    needed: 'Jeder Verordnungsentwurf mit Beginn und Frist als Datum im Eintrag des Entwurfs.',
  },
  {
    key: 'archive',
    ...stepName('archive'),
    question: 'Ob ein Entwurf nach dem Ende seiner Begutachtung auffindbar bleibt.',
    // §1 (Wien) and §6c (Tirol).
    needed: 'Eine Liste der abgeschlossenen Begutachtungen, in der die Entwürfe dauerhaft stehen.',
    // Tirol read from its reader on 04.12.2026
    // (`server/utils/laender/sources.ts`, Tirol's `detail`): the pages read nothing the
    // monitor kept; a Gesetzesentwurf gone from the Land's list was still read from the
    // Landtag's record under its number. Not since 15.12.2026, when the reading of the
    // Landtagsevidenz ended (the Landtag does not let programs read it): a draft gone from
    // the Land's list is gone from the monitor too, and the sentence on it went.
    // 05.12.2026: the sentence said „bewahrt der Monitor nicht auf", while the server has
    // kept a daily copy of the Länder's lists and of documents they name since 02.11.2026
    // (`deploy/bin/laender-archive.mjs`), which no page reads. It now says what a reader
    // sees and that the copy exists. The COPY is the subject of what it leaves out, not
    // the monitor: the monitor's reader does fetch Vorarlberg's documents for the
    // comparisons; only the archive job, which obeys `robots.txt`
    // (`docs/decisions/foundations.md`, „The archive job obeys `robots.txt`"), leaves
    // them out. Niederösterreich's rows and those of Tirol's Gesetze name no documents
    // (`parseNoeList`, `parseTirolList`), so they are kept as rows only, and it says so.
    // „samt Dokumenten", without the article, claims no completeness: what else the copy
    // leaves out stands on `/datenschutz#hosting`, which the sentence links, and is not
    // repeated here (`docs/decisions/legal.md`, „Each of the prose pages has one job, and
    // a fact stands on one of them").
    keptByMonitor: {
      before: 'Was in Niederösterreich, Tirol, Vorarlberg und Wien wieder verschwindet, zeigt der Monitor danach nicht mehr. Seit 02.11.2026 legt sein Server täglich eine Kopie der Listen der Länder ab, samt Dokumenten, die diese Listen nennen. Die Listen Niederösterreichs und der Tiroler Gesetzesentwürfe nennen keine, und Vorarlbergs Dokumente nimmt die Kopie nicht auf, weil die Seite des Landes sie vom Abruf durch Programme ausschließt. Was die Kopie sonst auslässt, steht in der ',
      link: DATENSCHUTZ_HOSTING_LINK,
      after: '. Die Seiten des Monitors lesen daraus nicht.',
    },
  },
  {
    key: 'tgu',
    ...stepName('tgu'),
    question: 'Ob dem Entwurf eine Textgegenüberstellung beiliegt – geltende und vorgeschlagene Fassung nebeneinander.',
    // §3.
    needed: 'Zu jedem ändernden Entwurf eine Textgegenüberstellung, zweispaltig nach der Vorlage des Bundes, als eigenes Dokument.',
  },
  {
    key: 'eu',
    ...stepName('eu'),
    question: 'Ob der Entwurf sagt, dass er EU-Recht umsetzt, und welches.',
    // 10.12.2026 (maintainer): the memo names no „Ziel" here; the need follows from the
    // cells, where the act stands mostly in running text.
    needed: 'Beim Entwurf die Nummer des EU-Rechtsakts, den er umsetzt, als eigene Angabe, nicht nur im Text des Entwurfs.',
  },
  {
    key: 'frist',
    ...stepName('frist'),
    question: 'Beginn und Ende der Begutachtung, als Datum.',
    // §6a (Kärnten) and §6d.
    needed: 'Beginn und Ende der Frist als Datum, auch im Archiveintrag.',
    // 05.12.2026: as at „Archiv" above. The daily copy holds a Frist from the days the
    // Land's list still stated it, so only for drafts that ran on or after 02.11.2026.
    keptByMonitor: 'Das Ende der Frist, das Kärnten und Salzburg nach dem Abschluss der Begutachtung nicht mehr nennen, zeigt der Monitor dann auch nicht mehr. Für Entwürfe, deren Begutachtung am 02.11.2026 oder später lief, steht es in der täglichen Kopie der Listen auf seinem Server; die Seiten des Monitors lesen daraus nicht.',
  },
  {
    key: 'statements',
    ...stepName('statements'),
    question: 'Ob die eingelangten Stellungnahmen öffentlich sind.',
    // §6.
    needed: 'Die Stellungnahmen von Organisationen vollständig – Namen von Privatpersonen nicht.',
  },
  {
    key: 'statementCount',
    ...stepName('statementCount'),
    question: 'Wie viele Stellungnahmen eingelangt sind.',
    // §6.
    needed: 'Die Zahl der eingelangten Stellungnahmen.',
  },
  {
    key: 'way',
    ...stepName('way'),
    question: 'Welche Regierungsvorlage und welcher Beschluss aus dem Entwurf wurden.',
    // §2 (Salzburg, Wien) and §6b (Kärnten).
    needed: 'Beim Entwurf die Regierungsvorlage, die aus ihm wurde.',
  },
  // 05.12.2026, the maintainer's decision: the pages show a Klub's vote where the source
  // records it (`docs/decisions/framing.md`, „A Klub is named where the source names it"), so
  // this page says per source whether it publishes the vote and whose gap a missing one is
  // (`docs/decisions/laender.md`, „A Landtag's vote"). After „Weg": the vote is a fact of
  // the Beschluss that step names; „Texte" and „Kundmachung" follow the text, not the act.
  // The plenary's vote is the step; a committee's vote is not it (Tirol's own row).
  {
    key: 'vote',
    ...stepName('vote'),
    question: 'Wie im Nationalrat oder im Landtag über den Beschluss abgestimmt wurde, nach Klubs.',
    needed: 'Bei der Vorlage die Abstimmung im Nationalrat oder Landtag, nach Klubs.',
  },
  {
    key: 'texts',
    ...stepName('texts'),
    question: 'Welche späteren Fassungen der Monitor mit dem Entwurf vergleichen kann.',
    // 10.12.2026 (maintainer): as at „EU-Bezug", a need the memo does not name.
    needed: 'Vorlage, Text des Ausschusses und Beschluss als eigene Dokumente, jedes mit einem Verweis auf den Entwurf.',
  },
  {
    key: 'kundmachung',
    ...stepName('kundmachung'),
    question: 'In welchem Gesetzblatt das Ergebnis kundgemacht wurde.',
    // §2 and §5.
    needed: 'Beim Entwurf oder bei seiner Vorlage das Gesetzblatt, sobald das Ergebnis kundgemacht ist.',
  },
]

export const DATENLAGE_STEP_KEYS: readonly DatenlageStep[] = DATENLAGE_STEPS.map((s) => s.key)

/**
 * The steps grouped by the stretch of the procedure they belong to.
 * „Begutachtung" carries a soft hyphen, as the step heads do (a second
 * reader's test, 04.12.2026): over clusters of three marks on a 320 px
 * phone the two names ran 7 px apart, each a little wider than its
 * cluster; broken, they stand some 30 px apart. Wider, nothing breaks.
 * „Nach der Begutachtung" spans four marks since „Abstimmung" (05.12.2026),
 * as „Der Entwurf" does, so its name has a third more room than before.
 */
export const DATENLAGE_PHASES: readonly { id: string; label: string; steps: readonly DatenlageStep[] }[] = [
  { id: 'phase-entwurf', label: 'Der Entwurf', steps: ['verordnungen', 'archive', 'tgu', 'eu'] },
  { id: 'phase-begutachtung', label: `Die Begut${SHY}achtung`, steps: ['frist', 'statements', 'statementCount'] },
  { id: 'phase-danach', label: `Nach der Begut${SHY}achtung`, steps: ['way', 'vote', 'texts', 'kundmachung'] },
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

/** A cell as a mark and a text; `'derived'` third where the monitor works out what it does not read of a source that publishes it. */
type StateAndText = readonly [DatenlageMark, string?, 'derived'?]

/* Texts several cells share, worded once. */
const R = {
  noStart: 'ohne Beginn',
  gone: 'Entwurf verschwindet mit Fristende',
  byTitle: 'Suche über den Titel',
  // Vorarlberg prints Word's tracked changes: one text in one column, what the draft adds in
  // one colour and what it deletes in another (a survey of eight documents of Steiermark and
  // Vorarlberg, 24.11.2026; Vorarlberg's also in the head of `vorarlberg.ts`). Steiermark
  // prints this and the Bund's two columns (14.12.2026). The
  // monitor reads Vorarlberg's since 13.12.2026, the Steiermark's not yet.
  oneTextColoured: 'ein Text in einer Spalte, die Änderungen farbig markiert',
  prose: 'meist im Fließtext',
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
 * looked or could look (the Steiermark's way after the Begutachtung, read
 * on 16.12.2026; Burgenland's was read on 04.12.2026).
 * Where the Land publishes a step on a page the monitor does not read, the
 * Land publishes it and the monitor does not read it (`publishedNone`),
 * never a gap of the Land; only a tie the Land does not publish (which
 * Vorlage belongs to the draft) is the Land's, in the fill (11.12.2026,
 * `datenlageCell.ts`). Vorarlberg keeps closed drafts,
 * their way and their Stellungnahmen on the page of each Gesetzesvorhaben
 * (datenlage-pruefung.md, 14.11.2026).
 */
const LAND_STATE: Record<LandCode, Record<CoverageRow, StateAndText>> = {
  bgld: {
    // Count of 03.12.2026: 344 Verordnungsentwürfe in the periods XXVI–XXVIII; the running list
    // held two on 14.12.2026.
    verordnungen: ['published'],
    // Archive views from 2007 (Gesetze 3 pages, Verordnungen 5); 2006 answers „keine
    // abgeschlossenen Begutachtungen“ (14.12.2026).
    archive: ['published', 'seit 2007'],
    // No page names a start: 585 of 585 rows without one (count of 03.12.2026, the live list of
    // 14.12.2026).
    frist: ['partial', R.noStart],
    // The same line of the archive; the Regierungsvorlage the Land names nowhere
    // (datenlage-pruefung.md, 04.12.2026).
    way: ['partialNone', 'das Archiv nennt zu abgeschlossenen Entwürfen den Beschluss und das Gesetzblatt, die Vorlage nicht'],
    // The Land names it: under 29 of 30 closed Gesetzesentwürfe read, the archive prints
    // „Beschluss des Landtags, vom …, LGBl. Nr. …" with a link (datenlage-pruefung.md,
    // 04.12.2026); under 30 of 30 Verordnungsentwürfe read (2007, 2020, 2024) „Beschluss der
    // Landesregierung" or „Verordnung des Landeshauptmannes, vom …, LGBl. Nr. …" (14.12.2026).
    // The reader drops that line and the monitor searches by title, as the count beside the
    // cell says. „Teilweise" for the one Gesetzesentwurf of 30 without it.
    // `derived` beside it: the monitor still finds it itself, so a list that counts our
    // finding (`landsIncompleteFor`) holds Burgenland as before.
    kundmachung: ['partialNone', 'das Archiv nennt zu abgeschlossenen Gesetzes- und Verordnungsentwürfen fast immer Beschluss und Gesetzblatt; der Monitor liest die Zeile nicht und sucht über den Titel', 'derived'],
    // datenlage-pruefung.md, measured 14.11.2026: 6 of 130 Gesetzesentwürfe in the period of
    // GP XXVII (2019–2024) carry one, none of the 111 in the periods of GP XXVI and XXVIII.
    tgu: ['partialNone', 'selten beigelegt'],
    // The Landtag's documents rest on one item read (datenlage-pruefung.md, 04.12.2026).
    texts: ['partialNone', 'das Archiv verlinkt das Gesetzblatt; Vorlage und beschlossenen Text führt der Landtag, ohne Verweis auf den Entwurf'],
    // Sample of 14.12.2026: the archive of 2024, its first page, links 37 Stellungnahmen under
    // Gesetzesentwürfe and 20 under Verordnungsentwürfe; the two running drafts none yet.
    statements: ['published', R.afterFrist],
  },
  ktn: {
    // 30 drafts on the page of Verordnungsentwürfe on 14.12.2026; 25 in the count of
    // 14.12.2026 (periods XXVI–XXVIII).
    verordnungen: ['published'],
    // 14.12.2026: the page of 2021 names the end of the Frist („Begutachtungsfrist:
    // 16.12.2021"; 23 of the 25 entries of the fixture of 23.10.2026, 23 closed rows in the
    // count of 14.12.2026); those of 2022 to 2026 name no date. Beginn on none.
    archive: ['partial', 'seit 2021; das Archiv nennt keinen Beginn, das Ende der Frist nur für 2021'],
    // The Frist the monitor reckons: `deadlineFrom`, Kärnten's figure at this cell. The count
    // of the dropped end stands beside the first clause (`deadlineDroppedFigure`).
    // The archive of 2021 writes its dates in digits („16.12.2021"); `fristOf` reads them since
    // 14.12.2026.
    frist: ['partial', 'bei Gesetzesentwürfen nur, solange die Begutachtung läuft, und im Archiv von 2021; bei Verordnungen teils nur „vier Wochen ab Zustellung“, die Frist rechnet dann der Monitor'],
    // Read 14.12.2026: the archive's entries link no Vorlage; the Vorlagen and Beschlüsse pages
    // carry the Akt in their file names, which joins them.
    way: ['derived', 'Vorlage und Beschluss, über die Geschäftszahl'],
    // Read 14.12.2026: no LGBl on the archive, Vorlagen or Beschlüsse pages; matched by the
    // Beschluss's date in the LGBl's title (`ktnKundmachung`).
    kundmachung: ['derived', 'gelesen am Beschlussdatum im Titel des Gesetzblatts'],
    // 13.12.2026, measured over the 121 cached Textgegenüberstellungen of 2011–2026
    // (`landTguKaerntenWording.ts`): of the §§ an instruction below a whole Absatz touches,
    // the engine composes 838; 419 stay out with „Die Novelle ändert dort einzelne Wörter …",
    // where an instruction is not read, not found exactly once, or names more than one §.
    // Of the 838, 467 equal a later version in RIS word for word; every one that differs was
    // read by hand (`scripts/harness/ktnWording.ts`). So still „teilweise".
    tgu: ['publishedPart', 'rechts steht nur, was der Entwurf ändern soll; den neuen Wortlaut setzt der Monitor daraus zusammen, auch bei einzelnen Wörtern, Sätzen und Ziffern; wo das nicht sicher gelingt, zeigt er den Paragraphen nicht und nennt ihn'],
    // 15.11.2026: that the Land publishes no committee text was never checked — the reader
    // reads the Verfassungsdienst's pages only (`LAND_COMMITTEE_TEXT`: `reportNotRead`).
    // What is published and read is Vorlage and Gesetz; the rest is said as unknown.
    texts: ['partial', 'Vorlage, Gesetz; ob es einen Text des Ausschusses gibt, ist nicht erhoben'],
    // The running page says they are published under the archive; the list of 56052 names
    // organisations (14.12.2026).
    statements: ['published', R.afterFrist],
  },
  noe: {
    // Both running drafts on 14.12.2026 are Verordnungen; 2 in the count of 14.12.2026.
    verordnungen: ['published'],
    // Read 14.12.2026: the list holds the running drafts only, no archive or closed section;
    // the Land's own page says the drafts go to the Landtag after the Begutachtung.
    archive: ['none', R.gone],
    // Both draft pages of 14.12.2026 name the end only („Bürgerbegutachtung bis 31.12.2026“); 2
    // of 2 rows without a start (count of 14.12.2026).
    frist: ['partial', R.noStart],
    // The Landtag keeps the Vorlage a draft becomes, with its steps (Ltg.-1056/XX-2026, read
    // 14.12.2026); it names no draft, and the Land's page names no Vorlage. A tie the source
    // does not publish is its gap in the fill, „teilweise" (ui.md, 11.12.2026), as for the
    // Stellungnahmen below; no reader for the Landtag's register, so the monitor reads none.
    way: ['partialNone', 'das Land verknüpft den Entwurf nicht mit seiner Vorlage im Landtag'],
    // 14.12.2026: the Landtag's item of a Regierungsvorlage names its Kundmachung („Kundmachung
    // in LGBl. Nr. 52/2026", Ltg.-1056/XX-2026); the tie to the draft is what is missing, as
    // for the way, so „teilweise" as there.
    kundmachung: ['partialNone', 'die Vorlage im Landtag nennt das Gesetzblatt; mit dem Entwurf verknüpft das Land sie nicht'],
    // One read in the survey of 24.11.2026 (two more were offline by then): two columns,
    // „Geltende Fassung" and „Vorgeschlagene Fassung", the right one keeping the old words
    // struck through (13 strike rules, 625 struck characters, no colour). The Land keeps no
    // archive, so the document goes with the draft at the end of the Frist; on 04.12.2026
    // none of its five running drafts, all Verordnungsentwürfe, carried one. So „teilweise".
    tgu: ['partialNone', 'nicht jedem Entwurf beigelegt und nach Fristende vom Netz; zweispaltig, das Gestrichene steht durchgestrichen in der rechten Spalte'],
    // As the archive: the list of 14.12.2026 keeps no draft past its Frist, so no later text
    // can be tied to it.
    texts: ['none', R.gone],
    // datenlage-pruefung.md (14.11.2026): published at the Landtag, without the tie to the
    // draft: the Land's gap, in the fill (11.12.2026; „publishedNone" until then). And no
    // reader for the Landtag's register, in the frame (maintainer, 12.12.2026): its imprint
    // asks written permission for any reuse (landtagsregister.md, Niederösterreich), which
    // the monitor has not asked for.
    // Where they are, then the one obstacle, in the words of the cell „Weg" (04.12.2026),
    // so a first reader can place it; the draft page's own wording („beim Gegenstand, zu dem
    // der Entwurf dort wird", `NOE_STATEMENTS_ELSEWHERE`) does not carry in a cell. The Land's page says it
    // of Gesetzesentwürfe, which go on to the Landtag (datenlage-pruefung.md, 14.11.2026);
    // where Stellungnahmen to a Verordnungsentwurf stand is not checked.
    statements: ['partialNone', 'sie stehen auf der Website des Landtags; welche Vorlage dort zu welchem Entwurf gehört, sagt das Land nicht, und jede Weiterverwendung braucht nach dem Impressum des Landtags seine schriftliche Genehmigung'],
  },
  ooe: {
    // 14.12.2026: closed Verordnungsentwürfe stay in an archive of their own, „Alle
    // abgelaufenen Begutachtungsentwürfe von Landesverordnungen seit September 2017" (190602.htm,
    // a page per year; 2025: 107 PDFs, each with its Frist). The reader reads the current list
    // (`OOE_VERORDNUNGEN`) only; that gap is the archive's cell, the running ones are read whole.
    // „Teilweise": 8 of 8 running Verordnungsentwürfe name no start (14.12.2026).
    verordnungen: ['partial', `${R.noStart}; die abgeschlossenen stehen im Archiv`],
    // Gesetzesentwürfe: 89 in the archive, the oldest with its Frist on 27.04.2020;
    // Verordnungsentwürfe: above (14.12.2026).
    archive: ['publishedPart', 'Gesetzesentwürfe seit 2020, Verordnungsentwürfe seit September 2017; diese liest der Monitor nicht'],
    // datenlage-pruefung.md, measured 14.11.2026: all 7 Verordnungsentwürfe without a start.
    frist: ['partial', 'Verordnungsentwürfe ohne Beginn'],
    // The Landtag's page of each Gesetzesentwurf: 2025-16101 read on 14.12.2026 with Vorlage,
    // „Antrag angenommen“ and LGBl; of the 88 the live list holds, 83 kundgemacht, 3 in the
    // Landtag, 2 at the Vorlage.
    way: ['published'],
    // Gesetze: 83 of 91 closed from the Landtag's record; Verordnungen: none named, 0 of 7
    // closed found (count of 14.12.2026).
    kundmachung: ['partial', R.lawsByLandtag],
    // The rule of 14.12.2026 (ui.md): of the 61 amending Gesetzesentwürfe the monitor holds, 55
    // carry one; 6 do not, among them the Feuerwehrgesetz-Novelle 2023 (ooe-2023-16039, four
    // pages, none inside either). The figure beside the cell counts every Gesetzesentwurf.
    tgu: ['partial', 'nicht jedem ändernden Gesetzesentwurf beigelegt'],
    // Vorlage, committee report with the law text, LGBl: 2025-16101 read on 14.12.2026, the three
    // texts each a document of the Landtag's page.
    texts: ['published', 'Vorlage, Ausschuss, Gesetz'],
    // 2025-16101: 13 dated Stellungnahmen after the Vorlage; 2026-16124, its Frist over and no
    // Vorlage yet, none so far (14.12.2026), as the Land's own rule has it.
    statements: ['published', 'ab der Vorlage'],
  },
  sbg: {
    // The register of Verordnungsentwürfe: 1.553 rows since 19.07.2004 (14.12.2026).
    verordnungen: ['published'],
    // The register of Gesetzesentwürfe: 842 rows since 20.07.2004 (14.12.2026).
    archive: ['published', 'seit 2004'],
    // The register's columns are Titel, Datum, Dokumente: 0 of 767 closed rows carry the end
    // (count of 14.12.2026, the register of 14.12.2026).
    frist: ['partial', 'solange sie läuft; bei abgeschlossenen nur noch der Beginn'],
    // Read 14.12.2026: neither lists nor register name a Vorlage or an LGBl; RIS's LgblAuth
    // names the Vorlage (Nr. 5/2026: Beilage 97), only once promulgated.
    // „Teilweise" since 23.12.2026: a few Vorlagen name the address of the draft's
    // Stellungnahmen (`salzburg.ts`, `…/pub/get/attachments/<the draft's number>`) in their
    // chapter on the Begutachtung, before the Kundmachung: in the XVII. GP six of the Vorlagen
    // held in the cache (datenlage-pruefung.md, „Nachprüfung 23.12.2026"). The monitor does not
    // read it and finds the Vorlage itself, so `derived` stands beside it as at Burgenland's
    // Kundmachung.
    way: ['partialNone', 'nur einzelne Regierungsvorlagen nennen die Adresse der Stellungnahmen zum Entwurf; der Monitor findet die Vorlage erst nach der Kundmachung, über das RIS', 'derived'],
    // Read 14.12.2026: no link to a Kundmachung in lists or register; decided from the text
    // (`resolveGesetz`, `resolveVerordnung`).
    kundmachung: ['derived', 'Suche im Landesgesetzblatt, aus dem Text entschieden'],
    // 93 of 239 Gesetzesentwürfe carry one; 35442 enacts the Energieeffizienzgesetz and amends
    // the S.EU-Rechtsvorschriften-Begleitgesetz without one, in its PDF either (14.12.2026).
    tgu: ['partial', 'nicht jedem ändernden Gesetzesentwurf beigelegt'],
    // The committee's report on LGBl. Nr. 5/2026 (Beilage 138) holds the motion only, no §
    // (14.12.2026).
    texts: ['partial', 'Vorlage, Gesetz; der Ausschussbericht trägt keinen Text'],
    // Published with the submitter's consent, organisations' too, after the Frist (the list's
    // own words); 35442: ten organisations' files (14.12.2026).
    statements: ['published', 'mit Zustimmung'],
  },
  stmk: {
    // datenlage-pruefung.md, read 14.11.2026: listed with Geschäftszahl, Frist and documents.
    verordnungen: ['publishedNone', 'das Land führt sie auf seiner „Plattform Landesrecht“ seit 2008; der Monitor liest nur das System des Landtags'],
    // datenlage-pruefung.md, read 14.11.2026: the Land's „Plattform Landesrecht" keeps
    // Gesetzesentwürfe from November 2000; June 2015 is where the monitor's reading starts.
    archive: ['publishedPart', 'das Land führt Gesetzesentwürfe seit November 2000; der Monitor liest die seit Juni 2015'],
    // The interface left the Frist out on 07.12.2026 and delivers it by 14.12.2026
    // (`datEvaluation` in 3 of 3 drafts read, one of the closed XVII. GP among them; the live
    // list then held every draft of the current period with its Frist, datenlage-pruefung.md,
    // „Nachprüfung 14.12.2026"). Start and end both.
    frist: ['published'],
    // datenlage-pruefung.md, „Erhebung 16.12.2026": the Begutachtung's answer names no Vorlage,
    // the Vorlage no Begutachtung, but the Vorlage carries the Begutachtung's Geschäftszahl with a
    // later Stück (Seveso-Betriebe Gesetz ABT03VD-413465/2024-7 → EZ 363/1 …-11; StKBBG/StKBFG-
    // Novelle 2026 ABT03VD-1957/2012-109 → EZ 1409/1 …-113), and the Beschluss stands under the
    // Vorlage's EZ (363/3, 1409/6). The tie is the monitor's, as Kärnten's (`stmkLandtag.ts`,
    // 17.12.2026): the hatch. Over all three periods the Akt holds for most but not all (the
    // Verfassungsdienst runs the Begutachtung under its own Akt), so the title is a second route:
    // 175 of 213 found. A list row without a Kundmachung of the title search takes the
    // Vorlage from the index, read in the background (`stmkListStages`); the Beschluss is read
    // on the draft's page only (`LAND_FOLLOWED_STATIONS`). Until then `partialNone` (RIS's
    // `Materialien`, only once promulgated: „Erhebung 04.12.2026" 1).
    way: ['derived', 'Vorlage und Beschluss, über Titel und Geschäftszahl: die Vorlage trägt oft die der Begutachtung mit einer späteren Nummer; die Listen zeigen die Vorlage, wo sie kein Gesetzblatt finden; den Beschluss zeigt nur die Seite des Entwurfs'],
    // Read 14.12.2026: the interface's draft answers carry no Gesetzblatt field (3 of 3);
    // matched by title. Since 17.12.2026 (`stmkLandtag.ts`, `lgblOfBeschluss`): where the chain
    // found the Landtag's Beschluss, the Landesgesetzblatt RIS dates to its day (`lawDecidedAt`:
    // RIS's BeschlussDatum, else the title's „Gesetz vom …"), as Kärnten's; on the draft's page
    // only (the Beschluss is read there). A list row keeps the title search's find; where it found
    // none, the Vorlage the chain found is the row's furthest stage.
    kundmachung: ['derived', 'wo der Monitor den Beschluss des Landtags kennt, am Beschlussdatum, das das RIS dem Gesetzblatt gibt; sonst über den Titel'],
    // Both forms seen: one text with the changes in colour (eight documents, 24.11.2026) and two
    // columns as the Bund's, the changes marked in yellow (two of 2025 and 2026, 14.12.2026).
    // The rule of 14.12.2026 (ui.md): 40 of the 176 Gesetzesentwürfe in the count of 14.12.2026
    // list no document titled as one; the Hundeabgabegesetz-Novelle of 2026
    // (stmk-659d60a8-5e85-4817-b362-1d23d5ebf61e) lists cover letter, Entwurf and Erläuterungen
    // only; it amends by instructions, and neither Entwurf nor Erläuterungen (three pages each)
    // hold a comparison in either form (15.12.2026). No figure beside the cell: a count of
    // documents titled as one misses the coloured form, which can sit inside the Entwurf.
    tgu: ['partialNone', `nicht jedem ändernden Gesetzesentwurf beigelegt; zweispaltig wie beim Bund oder ${R.oneTextColoured}`],
    // datenlage-pruefung.md, „Erhebung 16.12.2026": Vorlage (EZ 363/1, 1409/1) and
    // Landtagsbeschluss (Nr. 39, Nr. 477) each carry a Beilage „Gesetzestext" in Word; the
    // Landesgesetzblatt's text is in RIS (438 of 438, „Erhebung 04.12.2026" 2). Read since
    // 17.12.2026 (`docxText.ts`, `LAND_PLENUM_TEXT.stmk`): the Vorlage against the Beschluss's
    // text, 6 of 6 and 65 of 66 units unchanged in the two. The committee's „Bericht (§ 36
    // GeoLT)" (1409/3) was not opened: whether it carries the text is not known, so said, as
    // Kärnten's. The words as the Bund's row names its texts.
    texts: ['published', 'Vorlage, Landtag, Gesetz; Vorlage und Beschluss tragen den Gesetzestext als Word-Dokument; ob der Bericht des Ausschusses einen Text trägt, ist nicht erhoben'],
    // Every draft read lists them as Beilagen, 3 of 3 (14.12.2026); files that bundle several
    // stand apart (`statementBundles`): counted as files, never opened (14.12.2026).
    statements: ['publishedPart', 'Sammeldateien nur gezählt, nicht geöffnet'],
  },
  t: {
    // 16 datasets of the Landesregierung in the register, none with a Frist field (14.12.2026).
    verordnungen: ['partial', 'nur im Informationsregister, ohne Fristfeld'],
    // The list of 14.12.2026 holds one entry, and no archive page exists; a Gegenstand opens at
    // its address once its number is known. The Landtagsevidenz, where it stays, is shut to
    // programs since the Landtag's no of 15.12.2026 (`docs/decisions/foundations.md`).
    archive: ['partial', 'die Liste hält einen Entwurf nur einige Wochen; der Landtag führt ihn weiter, in seiner Landtagsevidenz, die er Programme nicht lesen lässt'],
    // 16 of 16 Verordnungsentwürfe without a Frist (count of 14.12.2026).
    frist: ['partial', 'Verordnungsentwürfe ohne Frist'],
    // 135/2026 read on 14.12.2026: Vorlage, „Annahme Ausschuss“, „Annahme Landtag“ and LGBl.
    // Nr. 39/2026 in its own fields. Only there, in the Landtagsevidenz: „closed" since the
    // Landtag's no of 15.12.2026 (ui.md, a source that shuts programs out).
    way: ['closed', 'die Landtagsevidenz führt beim Entwurf Vorlage, die Annahme in Ausschuss und Landtag und das Gesetzblatt; der Landtag lässt Programme sie nicht lesen'],
    // datenlage-pruefung.md, measured 14.11.2026: for its 17 Verordnungsentwürfe nobody
    // names it; the title search finds 3. The cell says how the monitor searches, beside the
    // count.
    // The Landtag's naming stands in the Landtagsevidenz, which the monitor no longer reads
    // (15.12.2026): for programs the Land names none, and the monitor finds it by the title
    // alone, as the Steiermark's (`matchLgbl`). The hatch, not „closed": the monitor's own
    // claim keeps its mark (ui.md), and the words say where the Landtag names it.
    kundmachung: ['derived', 'für Gesetze nennt es nur die Landtagsevidenz, die der Landtag Programme nicht lesen lässt, für Verordnungen niemand; der Monitor sucht es über den Titel'],
    // The rule of 14.12.2026 (ui.md): the amending draft 841/2026 (Sportförderungsgesetz, a new
    // Abschnitt and two §§ renumbered) carries none, in the Landtagsevidenz or inside its draft.
    // The documents of a Gesetzesentwurf stand only in the Landtagsevidenz: „closed" since the
    // Landtag's no of 15.12.2026.
    tgu: ['closed', 'nicht jedem ändernden Gesetzesentwurf beigelegt; die Dokumente der Gesetzesentwürfe stehen nur in der Landtagsevidenz, die der Landtag Programme nicht lesen lässt'],
    // 15.11.2026, the Landtag's 52 Gegenstände of the type Regierungsvorlage (cached
    // pages of `tirol.ts`): „Bericht und Antrag" with 38, „Gesetz nach Beschlussfassung
    // im Landtag" with 20. One report read: a page of reasoning, no law text
    // (docs/research/tirol-beschlusstext.md); eight by 12.12.2026, each so, and the report
    // is linked since (`tirol.ts`, `LAND_COMMITTEE_TEXT`). The text the Landtag passed is
    // read since 12.12.2026 (`LAND_PLENUM_TEXT`): Vorlage against it, 17 of 20 compared, the
    // two scans of 2025 said as „Nicht lesbar", one Vorlage without a unit the reader finds
    // (2026-9). The words as the Bund's row names its texts („Vorlage, Ausschuss, Nationalrat, Gesetz").
    // Not read since 15.12.2026: Vorlage and the text the Landtag passed stand only in the
    // Landtagsevidenz, which the Landtag does not let programs read; the Gesetzblatt stands in
    // RIS, and without the Vorlage there is nothing to hold it against.
    texts: ['closed', 'Vorlage und den Text, den der Landtag beschlossen hat, führt nur die Landtagsevidenz, die der Landtag Programme nicht lesen lässt; der Ausschussbericht trägt keinen Text, das Gesetzblatt steht im RIS'],
    // 135/2026 lists 16 Stellungnahmen, 841/2026 two (14.12.2026), in the Landtagsevidenz; the
    // Verordnungsentwürfe' stand in the Informationsregister, which the monitor reads. For
    // programs a part since the Landtag's no of 15.12.2026.
    statements: ['partial', 'die zu Verordnungsentwürfen im Informationsregister; die zu Gesetzesentwürfen in der Landtagsevidenz, die der Landtag Programme nicht lesen lässt'],
  },
  // datenlage-pruefung.md, read 14.11.2026 (and again the same day): the page the monitor
  // reads loses a draft at its Frist's end, but the Land keeps a page per Gesetzesvorhaben,
  // listed under „Laufende und kürzlich abgeschlossene Gesetzesvorhaben"
  // (vorarlberg.at/laufende-gesetzesvorhaben), with the draft, „Externe Stellungnahmen",
  // Regierungsvorlage, Gesetzesbeschluss and Landesgesetzblatt. How long „kürzlich"
  // lasts the Land does not say.
  vbg: {
    // datenlage-pruefung.md, „Erhebung 04.12.2026" 3: Raumplanungsgesetz § 6 Abs. 5–6 and
    // Gesetz über Naturschutz und Landschaftsentwicklung § 46a Abs. 2 require drafts of
    // Landesraumpläne and some Verordnungen to stand four weeks on the Veröffentlichungsportal
    // for comment; on 04.12.2026 none stood there (16 entries, all in the page), and an entry
    // leaves at its end (five central pages, read the same morning).
    verordnungen: ['partialNone', 'das Gesetz verlangt es für Landesraumpläne und einige Verordnungen des Naturschutzes, vier Wochen auf dem Veröffentlichungsportal; am 04.12.2026 stand keiner dort'],
    // The page „Laufende und kürzlich abgeschlossene Gesetzesvorhaben“ links about 21 closed
    // ones (14.12.2026).
    // Kept „kürzlich", for a span the Land does not state; no closed project was seen gone, so
    // no proven gap: it stays the monitor's (ui.md, „What makes the fill", 14.12.2026).
    archive: ['publishedNone', `das Land führt kürzlich abgeschlossene ${R.vbgProject} weiter; wie lange, sagt es nicht`],
    // 3 of 3 running entries name the end only (14.12.2026).
    frist: ['partial', R.noStart],
    // The Campingplatzgesetz's page: Regierungsvorlage 51/2026 and the Gesetzesbeschluss
    // (14.12.2026).
    way: ['publishedNone', `Vorlage und Beschluss stehen ${R.vbgProject}`],
    // The same page: LGBl. Nr. 34/2026 vom 10. Juli 2026 (14.12.2026).
    kundmachung: ['publishedNone', `das Gesetzblatt steht ${R.vbgProject}`],
    // Read since 13.12.2026, by its colours and rules (`landTguColour.ts`, `READ_TGU`); a § in
    // which a third colour marks another draft's changes is withheld and named on the page.
    tgu: ['published', R.oneTextColoured],
    // The same page: Vorlage and Beschluss as documents (14.12.2026).
    texts: ['publishedNone', `Vorlage und Beschluss stehen ${R.vbgProject}`],
    // „Externe Stellungnahmen“ on the project pages: the Campingplatzgesetz's and the
    // Vergabenachprüfungsgesetz's, four organisations (14.12.2026).
    statements: ['publishedNone', `die von Organisationen stehen ${R.vbgProject}; die von Privatpersonen nur mit Einwilligung`],
  },
  w: {
    // One Verordnungsentwurf (WWPG) on the page of 14.12.2026.
    verordnungen: ['published'],
    // The page: „bis zum Beschluss des Landtages bzw. maximal 1 Jahr“ (14.12.2026).
    archive: ['partial', 'mit dem Beschluss des Landtags vom Netz, höchstens nach einem Jahr'],
    // 5 of 5 entries with start and end (14.12.2026).
    frist: ['published'],
    // Read 14.12.2026: the page names no Vorlage and no Beschluss for any of its five entries.
    way: ['none', 'das Land nennt die Vorlage nicht, und der Entwurf geht vom Netz'],
    // Read 14.12.2026: the page names no LGBl; the title search found none for the three closed
    // entries (two Gesetzesentwürfe, one Verordnungsentwurf; count of 14.12.2026).
    kundmachung: ['derived', R.byTitle],
    // Inside the draft's PDF, two columns: 2026009 and 2026007 (14.12.2026).
    tgu: ['published'],
    // The page of 14.12.2026: „bis zum Beschluss des Landtages bzw. maximal 1 Jahr“, then the
    // draft goes.
    texts: ['none', 'der Entwurf geht mit dem Beschluss des Landtags vom Netz'],
    // 2026007: 25 files, 2026008: 7 (14.12.2026).
    statements: ['published'],
  },
}

/**
 * The two steps the old table of the Länder did not have. The count: „Wie
 * viele eingehen, zählt kein Land öffentlich" (/so-funktionierts #laender).
 * The EU relation: where each Land states it (/so-funktionierts #eu-recht).
 *
 * The evidence (14.12.2026, the rule in `docs/decisions/ui.md`, „What makes
 * the fill"): the count is printed by no page any check read, in no Land —
 * its „nicht veröffentlicht" rests on every list and draft page read that
 * day, each Land's. The EU relation, a sample each: Burgenland's Vorblatt of
 * the Heizungs- und Klimaanlagengesetz-Novelle 2024, Wien's of 2026009 and
 * 2026007, Salzburg's heading „Übereinstimmung mit dem EU-Recht" in 35442;
 * Oberösterreich's Abschnitt V and Steiermark's Folgenabschätzung (its
 * heading in 36 of 40 drafts of GP XXVIII, the other four say it in prose:
 * a form, no gap) as `landErlaeuterungen.ts` records them; Vorarlberg's
 * heading „4. EU-Recht" there too, not re-read on 14.12.2026 (its documents
 * lie under `/documents/`, which its robots.txt excludes); Kärnten, Tirol and
 * Niederösterreich below.
 */
const LAND_EXTRA: Record<LandCode, Record<'statementCount' | 'eu', StateAndText>> = {
  bgld: { statementCount: ['none', R.notCounted], eu: ['published', R.vorblatt] },
  // Kärnten and Tirol: the act from the prose's own sentence (`proseActSentences`) and from
  // the law text. `pnpm corpus:eu-laender -- --cached-only`, 13.12.2026 (cache of 04.11.2026):
  // Kärnten 5 of its 6 facts name the act (3 before), the sixth only a short name
  // („Whistleblowing-Richtlinie"), which the monitor resolves for no Land; Tirol 3 of 3, all
  // from the law text, no fact on the prose road.
  ktn: { statementCount: ['none', R.notCounted], eu: ['published', R.prose] },
  // Niederösterreich: the law text since 13.12.2026 (`enactingLineOf`, its dated clause and its
  // Verordnungen's „…, verordnet:", also wrapped onto a line of its own): all 10 cached drafts
  // read, 0 before (docs/decisions/laender.md, measured figures). One law text names an act (the
  // Wolf directive, 2025/1237, in a Verordnung whose „EU-Konformität" reads as a no).
  noe: { statementCount: ['none', R.notCounted], eu: ['published', R.ownHeading] },
  ooe: { statementCount: ['none', R.notCounted], eu: ['published', 'in Abschnitt V und je Bestimmung'] },
  sbg: { statementCount: ['none', R.notCounted], eu: ['published', R.ownHeading] },
  stmk: { statementCount: ['none', R.notCounted], eu: ['published', 'in der Folgenabschätzung'] },
  // Tirol since 15.12.2026: a Gesetzesentwurf's documents stand only in the Landtagsevidenz,
  // which the Landtag does not let programs read; a Verordnungsentwurf's in the register.
  t: { statementCount: ['none', R.notCounted], eu: ['partial', `${R.prose}; lesbar nur in den Dokumenten der Verordnungsentwürfe, die der Gesetzesentwürfe stehen in der Landtagsevidenz, die der Landtag Programme nicht lesen lässt`] },
  vbg: { statementCount: ['none', R.notCounted], eu: ['published', R.ownHeading] },
  w: { statementCount: ['none', R.notCounted], eu: ['published', R.vorblatt] },
}

/**
 * „Abstimmung" (05.12.2026): whether the Land publishes how the Landtag
 * voted on the Beschluss, by Klub, and whether the monitor reads it. The
 * draft pages say the same per Beschluss (`LAND_VOTE_GAP_DE` in
 * `shared/utils/laender.ts`), and by the same evidence: a vote the monitor
 * does not find is a gap of the Land only with proof that the Land
 * publishes none, which no Land has given (`docs/decisions/laender.md`, „A
 * Landtag's vote"). So where the Landtag's protocols are the only place
 * left, the cell names them as not read, never the Land's gap. The counts
 * stand at the cells (`DATENLAGE_FIGURES`). The lists carry no vote, so the
 * count of the lists decides none of these (`tests/datenlageRecord.test.ts`).
 */
const LAND_VOTE: Record<LandCode, StateAndText> = {
  // landtagsregister.md, Burgenland: a Gegenstand's timeline ends in „Beschluss —
  // Abstimmungsergebnis: angenommen (dafür: …)" (one Initiativantrag read, 22 - 2004). The
  // monitor reads nothing of the Landtag's register.
  bgld: ['publishedNone', 'das Register des Landtags nennt beim Beschluss das Abstimmungsergebnis und wer dafür stimmte; gelesen an einem Initiativantrag'],
  // `LAND_VOTE_GAP_DE.ktn`: the Verfassungsdienst's pages give the Beschluss with its sitting
  // and no vote (35 of 35, 2021 and 2026). The Landtag's protocols stand on www.ktn.gv.at,
  // whose robots.txt reads „User-agent: *" / „Disallow: /" (read 05.12.2026,
  // landtagsregister.md, „Abstimmungen"): shut to programs, so „closed", not „unknown".
  ktn: ['closed', 'die Protokolle des Landtags stehen auf den Seiten des Landes, deren robots.txt Programme ausschließt; ob sie die Abstimmung nennen, ist nicht gelesen. Die Seiten des Verfassungsdienstes nennen den Beschluss ohne Abstimmung'],
  // landtagsregister.md, „Abstimmungen" (05.12.2026): a Regierungsvorlage's page ends in
  // „Behandlung und Beschluss – n. Landtagssitzung", linked to the sitting's page, which
  // gives „Abstimmung" for every item: „Antrag einstimmig angenommen" (Ltg.-1056/XX and
  // Ltg.-992/XX), „Antrag angenommen : Zustimmung ÖVP, FPÖ, SPÖ, NEOS, Ablehnung GRÜNE".
  // Not read by the monitor. `way`: the Land does not link a draft to its Vorlage there.
  noe: ['publishedNone', 'die Seite der Sitzung im Register des Landtags nennt bei jedem Punkt die Abstimmung: „einstimmig angenommen“ oder die Klubs dafür und dagegen; gelesen an zwei Gesetzen. Den Entwurf verknüpft das Land nicht mit seiner Vorlage dort'],
  // `oberoesterreich.ts` (the vote after „Antrag angenommen"); docs/decisions/laender.md,
  // „Landtag votes read": 81 of 81 Beschlüsse in the cache, 64 naming the Klubs, 17
  // „mehrstimmig" alone. „Veröffentlicht": that the 17 lack the Klubs is the record's; the
  // Wortprotokolle are not read, so it is no proof that the Land publishes them nowhere.
  ooe: ['published', 'im Verzeichnis des Landtags nach „Antrag angenommen“, meist mit den Klubs'],
  // `salzburgLandtag.ts` (`voteOf`): from the committee's report, which RIS links at the law,
  // so only once it is promulgated (as „Weg"); 53 of 54 reports read, 6 of 374 laws with a
  // linked Vorlage link no report (`LAND_VOTE_GAP_DE`). Deputies without a Klub are named as the
  // report names them (`checkedVote`, since 08.12.2026; until then cut).
  sbg: ['published', 'aus dem Bericht des Ausschusses, den das RIS nach der Kundmachung beim Gesetz verlinkt: „einstimmig“ oder mit den Klubs'],
  // Since 17.12.2026 read (`stmkVoteOf`): the head of the Landtag's Beschluss in PALLAST, which
  // the chain finds under the Vorlage's EZ (`stmkLandtag.ts`), gives the vote — „Der Beschluss
  // wurde einstimmig angenommen." (EZ 363/3), „… mehrheitlich (mit den Stimmen von FPÖ und ÖVP)
  // angenommen." per part of the law where the Landtag voted the parts apart (EZ 1409/6). On the
  // draft's page only, as the Beschluss. Until then „publishedNone": landtagsregister.md,
  // „Abstimmungen" (05.12.2026), the stenographic protocol gives it too.
  stmk: ['published', 'im Beschluss des Landtags in PALLAST: „einstimmig“ oder mit den Klubs, die zustimmen, bei getrennter Abstimmung je Teil des Gesetzes; der Monitor liest sie, wo er den Beschluss zum Entwurf findet'],
  // `tirol.ts` (`tirolCommitteeVote`): the Landtagsevidenz gives the vote in the committee's
  // row only, 22 of 26 Gesetzesvorlagen in the cache; its plenary rows carry none (0 of 20).
  // The step is the plenary's vote, so the committee's is no part of it; the draft page shows
  // it in a row of its own. The Evidenz holds „sämtliche dazugehörige Protokolle"
  // (landtagsregister.md, Tirol) on lte.tirol.gv.at, whose robots.txt reads „Disallow: /":
  // „closed", as Kärnten (the branch's review, 05.12.2026; „partial" until then). Since the
  // Landtag's no of 15.12.2026 the monitor reads none of it, the committee's row included.
  t: ['closed', 'die Landtagsevidenz nennt beim Gegenstand die Abstimmung im Ausschuss, die im Plenum allenfalls in den Protokollen dort; der Landtag lässt Programme sie nicht lesen'],
  // landtagsregister.md, „Abstimmungen" (05.12.2026): the protocol of the sitting of
  // 07.06.2023, the newest in the LIS, gives the vote in second and third reading with the
  // Klubs: „Das sind sämtliche Abgeordneten, mit Ausnahme der Abgeordneten der FPÖ, und damit
  // ist die Beilage 74/2023 in zweiter Lesung mehrheitlich angenommen". The LIS items give
  // „Status: Angenommen" and no vote; protocols after June 2023 are not in the LIS.
  vbg: ['publishedNone', 'das Protokoll der Sitzung nennt die Abstimmung in zweiter und dritter Lesung, mit den Klubs, die nicht zustimmen; gelesen an einer Sitzung von 2023, neuere Protokolle führt das Verzeichnis des Landtags nicht'],
  // landtagsregister.md, Wien: a Beschlussantrag in the Infodat carries „Erledigung" and a
  // comment with the parties' voting. Not read; and the draft leaves the web with the
  // Beschluss (`way`, `texts`), so nothing would tie the vote to it.
  w: ['publishedNone', 'die Infodat hält das Stimmverhalten der Fraktionen in einem Kommentar fest, gesehen an einem Beschlussantrag; der Entwurf geht mit dem Beschluss vom Netz'],
}

/**
 * A gap sentence for a row as a whole (04.12.2026), under its summary in an
 * opened row: for a source the monitor cannot reach at the moment. The cells
 * keep saying what the source publishes and what the reader takes from it.
 *
 * Typed and dated, not a live status: the live state is what `/api/laender`
 * reports per source. Worded as a gap sentence is, the thing and then a
 * sentence, with the day the monitor's own log shows the first refusal;
 * never „derzeit" (`gaps.ts`). None stands today: the Steiermark's („Gerade
 * nicht abrufbar: das Dokumentensystem des Landtags, seit 25.11.2026") went
 * when the monitor read it again, through its REST interface (07.12.2026).
 */
export const DATENLAGE_ROW_GAPS: Partial<Record<DatenlageSourceKey, string>> = {}

const cellOf = ([mark, text, derived]: StateAndText): DatenlageCell => {
  const cell = datenlageCell(mark, text)
  return derived && (cell.source === 'published' || cell.source === 'partial') ? { ...cell, derived: true } : cell
}

function landSource(land: LandCode): DatenlageSource {
  const steps = { ...LAND_STATE[land], ...LAND_EXTRA[land], vote: LAND_VOTE[land] }
  const cells = Object.fromEntries(Object.entries(steps).map(([step, cell]) => [step, cellOf(cell)])) as Record<DatenlageStep, DatenlageCell>
  return {
    key: land,
    id: datenlageSourceId(land),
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
  id: datenlageSourceId('bund'),
  name: 'Bund',
  level: 'bund',
  // „fast jeden": 60/ME of GP XXVIII has no RIS record, 12 of 350 of GP XXVII had none
  // (docs/decisions/parliament.md, the join's figures; 14.12.2026). „Die weiteren Schritte",
  // not „jeden": the cell „Weg" names the two the Parlament leaves unlinked.
  summary: 'Der Bund veröffentlicht fast jeden Entwurf im Rechtsinformationssystem (RIS), Gesetzesentwürfe zusätzlich beim Parlament, das die weiteren Schritte bis zur Kundmachung führt. Beide Listen haben Lücken; der Monitor liest beide.',
  cells: {
    // api-exploration §2: 3.012 of 4.574 records are Verordnungen; 3.033 of 4.627 in the corpus
    // of 28.11.2026 (14.12.2026).
    verordnungen: { source: 'published', monitor: 'all', text: 'im RIS' },
    // api-exploration §2: closed consultations are retained, practical coverage from ~2004: the
    // oldest regular records end in December 2003 and January 2004 (14.12.2026).
    archive: { source: 'published', monitor: 'all', text: 'seit etwa 2004' },
    // api-exploration §2c; so-funktionierts #gegenueberstellung.
    // The rule of 14.12.2026 (ui.md): of the 116 amending drafts of GP XXVIII that stand in RIS
    // without a Ministerialentwurf (mostly Verordnungen), 93 carry one; 23 do not, among them the
    // Bäderhygienegesetz (BEGUT_B171591E_…, draft, Erläuterungen and cover letter only) and
    // Ausbildungsordnungen. The Ministerialentwürfe: the figure beside the cell.
    tgu: { source: 'partial', monitor: 'all', text: 'zu den meisten ändernden Entwürfen; im RIS teils nur als Bild, der Monitor liest dann das PDF' },
    // api-exploration §2d; so-funktionierts #eu-recht. All 47 drafts of GP XXVIII marked
    // „umsetzung" (14.12.2026): the act from the law text in 37, from the Vorblatt in none.
    eu: { source: 'published', monitor: 'all', text: 'im Vorblatt, in festen Sätzen; den Akt nennt meist erst der Gesetzestext' },
    // api-exploration §2 (Beginn/Ende in RIS) and §1 (list 81). 1 of 4.627 records in the corpus
    // of 28.11.2026 carries neither date: BEGUT_COO_2026_100_2_364137, a Novelle of the
    // Flughafen-Bodenabfertigungsgesetz (14.12.2026). One proven gap: „teilweise" (ui.md).
    frist: { source: 'partial', monitor: 'all', text: 'einem Eintrag im RIS fehlen Beginn und Ende' },
    // so-funktionierts #ohne-stellungnahmen.
    // Verordnungen: RIS's Begut record has no field for Stellungnahmen, and no other source
    // lists them (any of the 3.033 Verordnungen of the corpus, 14.12.2026).
    statements: { source: 'partial', monitor: 'all', text: 'zu Gesetzesentwürfen, beim Parlament; zu Verordnungen gibt es keine öffentliche Liste' },
    // api-exploration §1 (list 81, statement count); so-funktionierts #ohne-stellungnahmen.
    // Verordnungen: no source counts them; list 81's column 13 counts the Ministerialentwürfe'
    // only (14.12.2026).
    statementCount: { source: 'partial', monitor: 'all', text: 'zu Gesetzesentwürfen; Stellungnahmen zu Verordnungen zählt niemand' },
    // api-exploration §1 (stages, preconst) and §3. `partial` since datenlage-pruefung.md
    // (14.11.2026): two known gaps of the source, and „veröffentlicht“ has none in the legend.
    // A merged draft without the link: 44/ME and 93/ME (parliament.md); in the multi-draft
    // Vorlagen of the cache every draft carries it (14.12.2026), so „manchmal".
    way: { source: 'partial', monitor: 'all', text: 'ein Entwurf, der als Antrag weitergeht, trägt keinen Verweis; von zusammengeführten Entwürfen verknüpft das Parlament manchmal nur einen mit der Vorlage' },
    // api-exploration §1 (statements.documents); so-funktionierts #vergleich.
    // api-exploration §1 „How the clubs voted" and List 101 (the third reading, `content.vote`),
    // „The Bundesrat's decision and its vote" (`findBundesratDecisions`) and „The movers of an
    // Abänderungsantrag" (`amendmentMoverClubsOf`), 05.12.2026. Where upstream has no club
    // list it ships its own word („Einstimmig", „Namentliche Abstimmung"). The committee's
    // vote: the 459 Ausschussberichte of GP XXVIII carry none (List 101). The procedure's
    // stage „Ausschussberatungen NR" does name the clubs for and against an adopted committee
    // Abänderungsantrag („angenommen Dafür: …, dagegen: …", 46 Vorlagen in the cache,
    // 14.12.2026), never the committee's vote on the Vorlage itself. No reader takes that line
    // (`readClubVote` serves the Bundesrat and the Anliegen), so the monitor reads a part.
    vote: { source: 'published', monitor: 'part', text: 'die dritte Lesung im Nationalrat und der Beschluss des Bundesrats, nach Klubs oder als „einstimmig“, dazu die Klubs hinter einem angenommenen Abänderungsantrag; aus dem Ausschuss nennen die Daten des Verfahrens nur die Abstimmung über einen Abänderungsantrag, nicht die über die Vorlage; diese liest der Monitor nicht' },
    // Every station's text where it changed: 129 d.B. and 12/ME read on 14.12.2026 (Gesetzestext,
    // „Geändert im Ausschuss", „Geändert im Plenum"), the BGBl from RIS.
    texts: { source: 'published', monitor: 'all', text: 'Vorlage, Ausschuss, Nationalrat, Gesetz' },
    // api-exploration §3 (bgbllinks); so-funktionierts, step „bundesgesetzblatt-ii".
    // Verordnungen: RIS's Begut record has no BGBl field, and Parliament names none
    // (14.12.2026); the monitor's search finds 263 of 304 (the figure).
    kundmachung: { source: 'partial', monitor: 'all', text: 'für Gesetze vom Parlament genannt, für Verordnungen von keiner Quelle; der Monitor sucht sie über Titel, Ministerium und Datum' },
  },
}

/** Every source in the page's order: the levels top down, then the Länder alphabetically. */
export const DATENLAGE_SOURCES: readonly DatenlageSource[] = [BUND, ...LAND_CODES.map(landSource)]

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
 * RIS" are no need towards RIS, since held against every Fassung, in 152
 * the monitor misread the annex or the RIS text, or looked up a Fassung
 * promulgated after the reference date.
 *
 * IN ITS STEPS (03.12.2026). Each need belongs to one step and stands in
 * that step's opened panel, after „Was der Monitor dafür bräuchte", under its
 * heading and with its intro (`DATENLAGE_BEDARF_DE`): the
 * Textgegenüberstellung and the whole Paragraph under „Textgegenüberstellung" (`tgu`),
 * documents as text under „Texte" (`texts`). Its old anchor lands on the
 * overview (`DATENLAGE_OVERVIEW_FORMER_IDS`).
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

/** An old anchor of the needs; a link to it lands on the overview. */
export const DATENLAGE_BEDARF_ID = 'vergleich-bedarf'

/** The heading the needs are folded under in an opened step. */
export const DATENLAGE_BEDARF_DE = {
  heading: 'Was der Textvergleich bräuchte',
} as const

/* ------------------------------------------------------------------ */
/* The drafts' matrix: its words and its rows                          */
/* ------------------------------------------------------------------ */

/**
 * The matrix's words: its hidden caption, the hidden name of the sources'
 * column, the label of a step's need, the label of the legend's fold. The
 * step names stand together in `DATENLAGE_NAMES_DE`.
 */
export const DATENLAGE_MATRIX_DE = {
  /** The drafts' sheet's section; with „Entwürfe der EU" and „Anliegen" the page names each table by what it follows (maintainer, 04.12.2026; „Quelle für Quelle, Schritt für Schritt" until then). */
  heading: 'Entwürfe von Bund und Ländern',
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

/* ------------------------------------------------------------------ */
/* Old anchors                                                         */
/* ------------------------------------------------------------------ */

/**
 * The anchors the overview answers to besides its own (`ProseSection`
 * `formerId`), each a section the overview absorbed: „Nach Quelle"
 * (03.12.2026, the opened source), „Gemessen" and „Was der Textvergleich
 * bräuchte" (03.12.2026, the figures at their cells, the needs in their
 * steps). A fragment cannot open a step, so an old link lands on the
 * matrix, closed. `#erschlossen` is none of them: it was never deployed.
 */
export const DATENLAGE_OVERVIEW_FORMER_IDS: readonly string[] = ['nach-quelle', 'gemessen', DATENLAGE_BEDARF_ID]
