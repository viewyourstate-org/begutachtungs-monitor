/**
 * The table „Anliegen" of `/datenlage` (04.12.2026): what each source
 * publishes for each step of an Anliegen, and what the monitor reads of it,
 * in the grammar of the drafts' matrix (`datenlageSheet.ts`). It replaces
 * the block „Anliegen an das Parlament" (`DATENLAGE_ANLIEGEN`, 15.11.2026 to
 * 04.12.2026), which listed what is covered, the sources and what is not,
 * for the Parliament alone; every line of it stands in a cell or a row's
 * summary now. The European Citizens' Initiative came over from the EU's
 * block.
 *
 * BARS „EU", „Bund" and „Länder"; rows named as `/wege` names them.
 * A Land's row is the petition to its Landtag, and its cells come from one
 * reading of the Länder's sources
 * (`docs/research/petitionen-laender-und-eu.md`, 15.11.2026, and its
 * section 4, which measured every cell „nicht erhoben“ on 04.12.2026); the
 * monitor reads no Land's petitions. Wien has no row with marks: Wien's law
 * regulates no petition to the Landtag, and its one regulated petition
 * goes to the Gemeinderat and concerns the administration of the Gemeinde,
 * so it is not taken up (PLE section 3, 04.12.2026). It stood under a bar
 * of its own, „Länder · Petition an den Gemeinderat", every cell „nicht im
 * Monitor", until the marks got their two channels the same day: a row
 * whose every cell says the monitor leaves it out is no row of a table of
 * what sources publish. The bar's note then said why Wien is missing; since
 * later the same day Wien is the bar's last row, a sentence and a gap
 * sentence in place of its marks (`DATENLAGE_ANLIEGEN_WIEN`,
 * `DatenlageSheetAbsentRow`).
 *
 * SEVEN STEPS in three phases. „Eingebracht von" and „Unterstützungen" are
 * the item page's own row titles (`anliegenView.ts`), „Verlauf" its
 * description, „Erledigung" the rail's word; „Folge" what became of it
 * afterwards. „Unterstützungen" means three things by source: the
 * electronic support in Parliament, the Eintragung of a Volksbegehren, a
 * statement of support for a European Citizens' Initiative; the cells say
 * which.
 *
 * THE CELLS follow the survey of 03.12.2026 and the maintainer's brief of
 * the same day: no text states a licence or a reuse; a cell „veröffentlicht"
 * read whole carries no gap (a gap of the source is `partial`, a limit of
 * the monitor `monitor: 'part'`). Since 04.12.2026 a source that turns
 * programs away is `closed` („für Programme gesperrt"), and what the
 * monitor leaves out by its own rule, a private person, is
 * „veröffentlicht, der Monitor liest es nicht"; both were „nicht im
 * Monitor" (`outOfScope`) until then. Each cell's
 * evidence in the comment above it; abbreviations: PLE
 * `docs/research/petitionen-laender-und-eu.md`, LTR `landtagsregister.md`,
 * VB `volksbegehren.md`, UPV `umsetzungsplan-petitionen-volksbegehren.md`,
 * DA `docs/decisions/anliegen.md`, DE `docs/decisions/eu.md`, AS
 * `server/utils/parliament/anliegen.ts`, AV `app/utils/anliegenView.ts`, ECR
 * `server/utils/eu/eciRegister.ts`, EBI `app/utils/euBuergerinitiative.ts`.
 *
 * German copy lives here, beside the keys. Pure module (auto-imported;
 * vitest imports it relatively).
 */
import type { LandCode } from '../types'
import { ANLIEGEN_FIRST_LIST_GP } from './anliegen'
import type { DatenlageCell } from './datenlage'
import { datenlageAnliegenLinks } from './datenlageLinks'
import type { DatenlageSheet, DatenlageSheetFigure, DatenlageSheetPhase, DatenlageSheetRow, DatenlageSheetStep } from './datenlageSheet'
import { EU_MEMBER_STATE_NAME_DE } from './eu'
import { gapDe } from './gaps'
import { LAND_CODES, LAND_NAME, LAND_SLUG } from './laender'
import { EU_BAR_LABEL_DE, LEVEL_LABEL_DE } from './levels'

/** A soft hyphen: where a narrow head may break. */
const SHY = '\u00AD'

/** The section's anchor, heading, and the paragraph under its table. */
export const DATENLAGE_ANLIEGEN_DE = {
  id: 'anliegen',
  // The header's label for the section (`AppHeader.vue`, 16.11.2026). „Anliegen an das
  // Parlament" (`ANLIEGEN_SECTION_DE`) is false for a table with EU and Länder rows.
  heading: 'Anliegen',
  caption: 'Was jede Quelle zu jedem Schritt eines Anliegens veröffentlicht und was der Monitor davon liest',
  // PLE, date; LTR „Nicht geprüft"; UPL:10. What a Land's row stands for, and what of the
  // Länder is not surveyed, stood here until 04.12.2026; the bar „Länder" says it since
  // (`DATENLAGE_ANLIEGEN_LAND_BARS`).
  // Salzburg's row was held against the law and the Land's list on 04.12.2026 (PLE section 3);
  // „für Salzburg und Wien“ until Wien's row left the table the same day. Every Land's cells
  // „nicht erhoben“ were measured the same day (PLE section 4); „für Salzburg ergänzt“ until then.
  note: 'Die Angaben zu den Ländern stammen aus einer Durchsicht ihrer Quellen am 15.11.2026, ergänzt am 04.12.2026; der Monitor liest die Petitionen keines Landes.',
} as const

/**
 * The bar „Länder" says what its rows are (04.12.2026): under „EU" and
 * „Bund" a row is an instrument, under „Länder" a Land, standing for the
 * petition to its Landtag; until then only the sentence under the table
 * said so. PLE section 3 found that Wien's law regulates no petition to the
 * Landtag, only the one to the Gemeinderat (Gesetz über Petitionen in Wien
 * § 1 Abs. 1 Z 2; GO Landtag § 17 Abs. 1), which concerns the
 * administration of the Gemeinde (PLE Wien, „Einschätzung"). Wien stood
 * under a second bar, „Petition an den Gemeinderat", until the same day;
 * once its row left, the note said why Wien is missing, for some hours.
 * Since then the note says only what is not surveyed (PLE, introduction:
 * only petitions examined), and Wien has a row of its own again
 * (`DATENLAGE_ANLIEGEN_WIEN`).
 */
export const DATENLAGE_ANLIEGEN_LAND_BARS = {
  landtag: {
    of: 'Petition an den Landtag',
    note: 'Volksbegehren, Bürgerinitiativen und andere Instrumente der Länder sind hier nicht erhoben.',
  },
} as const

/**
 * Wien's row under „Länder · Petition an den Landtag" (04.12.2026): a
 * sentence and a gap sentence in place of its marks
 * (`DatenlageSheetAbsentRow`). A reader scans the Länder's names and finds
 * eight; the sentence in the bar's note was not where they look, and the
 * note mixed two things. A row with marks would measure Wien against a
 * procedure it does not have, which is why that row left the table earlier
 * the same day. The row stands for the petition to the Landtag that Wien
 * does not have; the petition to the Gemeinderat has no row. The first
 * line is a state of the law and no gap, so it takes no lead
 * word. What the monitor leaves out is said under its lead word
 * (`gapDe`, drawn with `GapNote`), as `/wege` says what it does not follow;
 * „Petition an den Gemeinderat" mirrors the bar's „Petition an den
 * Landtag". The bar note's „und betrifft die Verwaltung der Gemeinde,
 * nicht die Gesetzgebung" is gone: what sets Wien apart is the addressee.
 * PLE section 3.
 */
export const DATENLAGE_ANLIEGEN_WIEN = {
  text: 'Das Wiener Landesrecht regelt keine Petition an den Landtag.',
  gap: gapDe('outOfScope', 'die Wiener Petition an den Gemeinderat.'),
} as const

/** The Länder with a row with marks: every one but Wien, whose law regulates no petition to the Landtag (its row carries sentences, `DATENLAGE_ANLIEGEN_WIEN`). */
type AnliegenLand = Exclude<LandCode, 'w'>
const ANLIEGEN_LANDS: readonly AnliegenLand[] = LAND_CODES.filter((land): land is AnliegenLand => land !== 'w')

export type DatenlageAnliegenStep = 'liste' | 'wer' | 'unterstuetzung' | 'verlauf' | 'stellungnahmen' | 'erledigung' | 'folge'

const step = (key: DatenlageAnliegenStep, slug: string, label: string, question: string, head = label): DatenlageSheetStep => ({ key, id: `anliegen-${slug}`, label, head, question })

export const DATENLAGE_ANLIEGEN_STEPS: readonly DatenlageSheetStep[] = [
  step('liste', 'liste', 'Liste', 'Ob die Quelle die Anliegen als Liste führt, die ein Programm lesen kann.'),
  step('wer', 'eingebracht-von', 'Eingebracht von', 'Wer das Anliegen eingebracht hat.'),
  step('unterstuetzung', 'unterstuetzungen', 'Unterstützungen', 'Wie viele das Anliegen unterstützen.', `Unter${SHY}stützungen`),
  step('verlauf', 'verlauf', 'Verlauf', 'Welche Schritte das Anliegen in seiner Behandlung geht.'),
  step('stellungnahmen', 'stellungnahmen', 'Stellungnahmen', 'Welche Stellungnahmen zum Anliegen eingelangt sind.', `Stellung${SHY}nahmen`),
  step('erledigung', 'erledigung', 'Erledigung', 'Wie die Behandlung endet: mit einer Antwort, einem Bericht oder einem Beschluss.', `Erle${SHY}digung`),
  step('folge', 'folge', 'Folge', 'Was danach aus dem Anliegen wurde, etwa ein Gesetz.'),
]

export const DATENLAGE_ANLIEGEN_PHASES: readonly DatenlageSheetPhase[] = [
  { id: 'anliegen-phase-anliegen', label: 'Das Anliegen', steps: ['liste', 'wer', 'unterstuetzung'] },
  { id: 'anliegen-phase-behandlung', label: 'Die Behandlung', steps: ['verlauf', 'stellungnahmen', 'erledigung'] },
  // One column. „Nach der Erledigung" until a first reader's test (04.12.2026): over a
  // single column on a phone it broke into three lines („Nach der / Erle- / digung") against
  // the card's edge.
  { id: 'anliegen-phase-danach', label: 'Danach', steps: ['folge'] },
]

type Cells = Readonly<Record<DatenlageAnliegenStep, DatenlageCell>>

/* Texts several cells share, worded once. */
const T = {
  // ANLIEGEN_FIRST_LIST_GP: the oldest period the monitor's list offers (an older list
  // would say states nobody checked); list 101 holds older periods too (AS, `ANLIEGEN_FILTERS`).
  fromGp: `ab der ${ANLIEGEN_FIRST_LIST_GP}. Gesetzgebungsperiode`,
  // AV `presentersFact`; DA:44-47; UPV decision 6: the club, never the member's name.
  club: 'den Klub, nicht den Namen des Mitglieds',
  // list 143, `list143.ts`; DA:35-43.
  electronic: 'elektronisch, solange das Anliegen behandelt wird',
  // AS:10-16, 590-598; DA:68-69, 139 (34 of 59 forwarded items without an entry).
  forwarded: 'nach einer Weiterleitung an einen Fachausschuss fehlt oft jeder weitere Eintrag',
  // `stellungnahmen.get.ts` (list 142); AV; DA:47-49; the old block: „Das Parlament führt das
  // als freien Text, der auch einzelne Personen nennt; der Monitor zeigt nur die Zahl."
  requested: 'wen der Ausschuss um eine gebeten hat, nur als Zahl; das Parlament führt das als freien Text, der auch einzelne Personen nennt',
  // AV:790-794; DA:64-65; VB §5.3. The old block's last line.
  noLaw: 'keine Quelle verknüpft ein späteres Gesetz mit dem Anliegen',
} as const

const ns: DatenlageCell = { source: 'unknown' }

/** The EU's two rows. */
const EU: Readonly<Record<'eci' | 'ep-petition', Cells>> = {
  eci: {
    // ECR:9-12, 76-84 (every initiative, JSON, checked against `recordsFound`).
    liste: { source: 'published', monitor: 'all' },
    // ECR:14-24, `ECI_DETAILS_FIELDS` (`members`, `funding` never read); the old block:
    // „Das Register nennt dazu Personen; der Monitor liest diese Angaben nicht."
    wer: { source: 'published', monitor: 'none', text: 'das Register nennt Personen, die eine Initiative organisieren oder finanzieren' },
    // ECR `ECI_COUNT_FIELDS`; EBI:56-61, 156.
    unterstuetzung: { source: 'published', monitor: 'all', text: `insgesamt und aus ${EU_MEMBER_STATE_NAME_DE}` },
    // EBI:19-47; DE „The rail comes from the register's progress".
    verlauf: { source: 'published', monitor: 'all', text: 'Registrierung, Sammlung, Prüfung, Einreichung' },
    // PLE section 4, „Europäische Bürgerinitiative · Stellungnahmen“ (04.12.2026): the register
    // carries none; resolutions of the EP and opinions of the EESC exist (4 and 2 on a named
    // initiative in ten years), and the Cellar joins 4 of the 6 to a document the register names.
    // „Nicht erhoben“ until then.
    stellungnahmen: { source: 'partial', monitor: 'none', text: 'Entschließungen des Europäischen Parlaments und Stellungnahmen des Wirtschafts- und Sozialausschusses; das Register nennt sie nicht' },
    // ECR `ECI_ANSWER_FIELDS`; EBI:142-152 (Mitteilung, Pressemitteilung, Folgemaßnahmen).
    erledigung: { source: 'published', monitor: 'all', text: 'die Antwort der Kommission mit ihren Dokumenten' },
    // ECR:166 (`FOLLOW_UP`); eu-zyklus.md „Was nicht gezeigt werden kann" 9; DE „no field of
    // the register joins an initiative to a legal act".
    folge: { source: 'partial', monitor: 'all', text: 'ein Link zu Folgemaßnahmen; einen Rechtsakt verknüpft das Register nicht' },
  },
  // PLE §1 „Zugang für Programme": HTTP 403 for every address, `robots.txt` included. Every
  // cell the portal holds is `closed` since 04.12.2026, its label „für Programme gesperrt“;
  // until then „nicht im Monitor“, each text ending „; das Portal weist Programme ab“.
  'ep-petition': {
    // PLE §1 „Quelle" (a search by keyword, year, subject, status and country; no download,
    // no CSV or JSON, no interface) and „Zugang für Programme".
    liste: { source: 'closed', text: 'eine Suche nach Stichwort, Jahr, Thema, Status und Land, ohne Download und ohne Schnittstelle' },
    // PLE §1 „Personendaten": a registered petition is a public document, the petitioner's
    // identity may be published, anonymised on request.
    wer: { source: 'closed', text: 'nach dem Datenschutzhinweis des Portals kann eine Petition mit dem Namen erscheinen, auf Wunsch anonymisiert' },
    // PLE §1 „Unterstützen": „only the number of supporters is visible to the public".
    unterstuetzung: { source: 'closed', text: 'öffentlich nur die Zahl der Unterstützungen' },
    // PLE §1 „Quelle": the statuses „Available to supporters", „Not available to supporters".
    verlauf: { source: 'closed', text: 'ein Status je Petition, etwa „Available to supporters“' },
    // PLE §1: the committee may ask the Commission for one. PLE section 4: the EP's vocabulary has
    // the type „NOTICE_MEMBERS_PETI“, its open-data API serves none (HTTP 204); the portal turns
    // programs away, so whether it shows them is not proven.
    stellungnahmen: { source: 'unknown', text: 'die offene Schnittstelle des Parlaments führt die Mitteilungen zu Petitionen nicht; ob das Portal sie zeigt, ist nicht geprüft' },
    // PLE §1 „Quelle": the statuses „Closed", „Not admissible".
    erledigung: { source: 'closed', text: 'der Status „Closed“ oder „Not admissible“' },
    // PLE section 4: no field of the open-data API joins a petition to a legal act; numbers stand
    // only in the titles of a few EP resolutions. The portal is not read.
    folge: { source: 'unknown', text: 'die offene Schnittstelle des Parlaments verknüpft keine Petition mit einem Rechtsakt; das Portal ist nicht geprüft' },
  },
}

/** The Bund's four kinds. */
const BUND: Readonly<Record<'petition' | 'buergerinitiative' | 'volksbegehren' | 'petition-bundesrat', Cells>> = {
  petition: {
    // `ANLIEGEN_FIRST_LIST_GP`; DA:90-95; list 101, AS:1045-1055. The monitor's limit,
    // not the list's (the survey had `published`).
    liste: { source: 'published', monitor: 'part', text: T.fromGp },
    // AV:317-329 (`presentersFact`); DA:44-47; AS:17-24.
    wer: { source: 'published', monitor: 'part', text: T.club },
    unterstuetzung: { source: 'published', monitor: 'all', text: T.electronic },
    verlauf: { source: 'partial', monitor: 'all', text: T.forwarded },
    stellungnahmen: { source: 'published', monitor: 'part', text: T.requested },
    // AT:90-111; AV:797-806; DA:52-57.
    erledigung: { source: 'published', monitor: 'all' },
    folge: { source: 'none', text: T.noLaw },
  },
  buergerinitiative: {
    liste: { source: 'published', monitor: 'part', text: T.fromGp },
    // AS:21-24; AV:14-15, 405; DA:44-46. The old block: „ist eine Privatperson und wird nie genannt".
    wer: { source: 'published', monitor: 'none', text: 'die Erstunterzeichnerin oder der Erstunterzeichner ist eine Privatperson' },
    unterstuetzung: { source: 'published', monitor: 'all', text: T.electronic },
    // As the Petition; a Bürgerinitiative is carried over to the next period (AS:991-995, DA:70-72).
    verlauf: { source: 'partial', monitor: 'all', text: T.forwarded },
    stellungnahmen: { source: 'published', monitor: 'part', text: T.requested },
    // As the Petition: AT:90-111; AV:797-806; DA:52-57.
    erledigung: { source: 'published', monitor: 'all' },
    folge: { source: 'none', text: T.noLaw },
  },
  volksbegehren: {
    // AS:125-146 (`VOLKSBEGEHREN_FIRST_GP`, equal to `ANLIEGEN_FIRST_LIST_GP`); VB §5.1 (all 85
    // in list 101); DA „Volksbegehren from GP XXII on".
    liste: { source: 'published', monitor: 'part', text: T.fromGp },
    // VB §5.2, §5.5, §5.6 („private persons — their republication was not assessed"); AV:400-405.
    wer: { source: 'published', monitor: 'none', text: 'die Bevollmächtigten sind Privatpersonen' },
    // As the item page and `/wege` say it (`gapDe('outOfScope', …)`, AV:244, `wege.ts`
    // `VOLKSBEGEHREN_GAP`); VB §5.5 (the BMI publishes them), §5.2; DL old line.
    unterstuetzung: { source: 'published', monitor: 'none', text: 'sie liegen beim Bundesministerium für Inneres; im Nationalrat ist keine Unterstützung möglich' },
    // AS:125-132; VB §5.1 („Pre-1996 rows are skeletal"); UPV „Step 0" (15 with one stage,
    // GP X–XVIII; 6 without a plenary step, GP XX–XXI).
    verlauf: { source: 'partial', monitor: 'all', text: `vor der ${ANLIEGEN_FIRST_LIST_GP}. Gesetzgebungsperiode oft nur das Einlangen` },
    // VB §2 and §6; `stellungnahmen.get.ts` (type `I`).
    stellungnahmen: { source: 'published', monitor: 'all', text: 'möglich seit 1. August 2021 (§ 23b GOG-NR)' },
    // AT:153-158; VB §5.2.
    erledigung: { source: 'published', monitor: 'all' },
    // VB §5.3 (Entschließung → Antrag: „no"); AV:790-794.
    folge: { source: 'none', text: T.noLaw },
  },
  'petition-bundesrat': {
    // AS:1045-1088 (`{ ITYP: ['PET-BR'] }` once); `anliegen.ts`; AT:322-335.
    liste: { source: 'published', monitor: 'all', text: 'alle, ohne Gesetzgebungsperiode' },
    // AS:170-184; AV:325-327; DA:86.
    wer: { source: 'published', monitor: 'part', text: T.club },
    // `list143.ts`, `rowIsBundesratParticipation`; UPV open decision 1.
    unterstuetzung: { source: 'published', monitor: 'all' },
    // AS:785-806 (the closed vocabulary, all 42); the figure below.
    verlauf: { source: 'published', monitor: 'all' },
    // AV:220 („Stellungnahmen an den Bundesrat"); UPV open decision 1.
    stellungnahmen: { source: 'published', monitor: 'all' },
    // `anliegen.ts` `anliegenStateOf`; DA:76-86, 149.
    erledigung: { source: 'published', monitor: 'all', text: 'Übermittlung an die Verwaltung, Bericht oder Zurückziehung' },
    // AV:827-840 (`bundesratNotShown`); the old block: „Der Verlauf des Parlaments endet mit
    // der Übermittlung."
    folge: { source: 'none', text: 'der Verlauf des Parlaments endet mit der Übermittlung; ein späteres Gesetz verknüpft keine Quelle' },
  },
}

/** The petition to each Landtag (PLE, 15.11.2026; its cells „nicht erhoben“ measured on 04.12.2026, PLE section 4). `folge`: no Land's source read has a field for it. */
const LAENDER: Readonly<Record<AnliegenLand, Cells>> = {
  bgld: {
    // PLE Burgenland; LTR:268-280.
    liste: { source: 'published', monitor: 'none', text: 'eine Ansicht „Petitionen“ je Gesetzgebungsperiode, mit Zahl und Betreff' },
    // PLE section 4, Burgenland (04.12.2026): one petition's page read, a Gemeinde's. Since GP
    // XXII every petition has an address of its own; „hat keine eigene Adresse“ until then held
    // only for GP XIX to XXI. Names in „von“ and in the Enderledigung are the Land's, and private.
    wer: { source: 'published', monitor: 'none', text: 'auf der Seite der Petition, nach dem Tag des Einlangens' },
    // GO Landtag § 34 knows no number; the page has no field.
    unterstuetzung: { source: 'none', text: 'die Geschäftsordnung kennt keine Zahl, die Seite einer Petition kein Feld dafür' },
    verlauf: { source: 'partial', monitor: 'none', text: 'die Seite einer Petition nennt den Tag des Einlangens und den der Behandlung im Ausschuss, keine Zuweisung und keinen Schritt im Landtag' },
    // „Anhänge Endfassung“: the Äußerung of a department under GO Landtag § 34 Abs. 3.
    stellungnahmen: { source: 'published', monitor: 'none', text: 'als Anhang der Petition, etwa die Äußerung einer Abteilung des Landes' },
    erledigung: { source: 'published', monitor: 'none', text: 'unter „Enderledigung“, mit dem Antwortschreiben als Anhang' },
    folge: ns,
  },
  ktn: {
    // LTR:244-256 (one PDF per session); PLE „Salzburg, Niederösterreich, Kärnten".
    liste: { source: 'none', text: 'kein Register; eine Petition steht nur im PDF ihrer Sitzung' },
    // K-LTGO § 26 Abs. 1 (PLE section 4, Kärnten). The session PDFs were not read again: the
    // host's robots.txt excludes programs since at least 04.12.2026.
    wer: { source: 'unknown', text: 'überreicht wird eine Petition von einem Mitglied des Landtages oder der Landesregierung; ob das PDF der Sitzung die Einbringer nennt, ist nicht geprüft' },
    unterstuetzung: ns,
    // One PDF read is no proof of the course (brief, 03.12.2026).
    verlauf: ns,
    stellungnahmen: ns,
    erledigung: ns,
    folge: ns,
  },
  noe: {
    // PLE section 4, Niederösterreich (04.12.2026): 51 items of the type „Eingabe an den Landtag“
    // (EL) since 2015, both hits of a search for „Petition“ among them; two items' pages read.
    liste: { source: 'published', monitor: 'none', text: 'als „Eingabe an den Landtag“ im Register des Landtags' },
    // 25 Gemeinden, 13 private persons by name, the rest associations and initiatives.
    wer: { source: 'published', monitor: 'none', text: 'am Ende des Titels' },
    unterstuetzung: { source: 'none', text: 'die Geschäftsordnung kennt keine Zahl, die Seite einer Eingabe kein Feld dafür' },
    // The item's „Historie“: Einbringung, Zuweisung an <Ausschuss>, Behandlung im Ausschuss.
    verlauf: { source: 'published', monitor: 'none', text: 'Einbringung, Zuweisung an einen Ausschuss und Behandlung, je mit Datum' },
    stellungnahmen: { source: 'unknown', text: 'die Geschäftsordnung sieht keine vor; die gelesenen Seiten tragen keine' },
    // „erledigt durch Brief an den Verein …, kein Antrag an den Landtag“; the letter is not attached.
    erledigung: { source: 'partial', monitor: 'none', text: 'der Verlauf nennt, wie die Behandlung endete, etwa mit einem Brief; den Brief selbst nicht' },
    folge: ns,
  },
  ooe: {
    // PLE Oberösterreich („Quelle", „Fälle"): the types „PET" and „PETAT" (Beantwortung).
    liste: { source: 'published', monitor: 'none', text: 'ein eigener Typ im Landtagsinformationssystem' },
    // PLE Oberösterreich „Wer einbringt", „Was eine Zeile trägt": the subject names the
    // Gemeinde, the Verein or the person. The text says where, not whom: beside „der Monitor
    // liest es nicht" a private person's name would read as one it might show.
    wer: { source: 'published', monitor: 'none', text: 'im Titel der Petition' },
    // PLE section 4, Oberösterreich (04.12.2026): no field on a petition's page, no number in any
    // of 554 titles, and the law sets none (only § 8 Oö. Bürgerinnen- und Bürgerrechtegesetz
    // names a threshold, for Anträge). „Nicht erhoben“ until then; the text says that no number
    // is foreseen, since „nicht veröffentlicht“ alone read as if the Land withheld one.
    unterstuetzung: { source: 'none', text: 'eine Zahl sieht das Landesrecht nicht vor, und die Seite einer Petition hat kein Feld dafür' },
    // The page (`InternetLtgBeilagenAnzeige.jsp`, not the drafts' `…2020.jsp`) names no step; the
    // answer's text names the committee's sessions.
    verlauf: { source: 'partial', monitor: 'none', text: 'die Seite einer Petition nennt keinen Schritt; die Sitzungen des Ausschusses stehen in der Beantwortung' },
    // § 59 Abs. 1 Z 2 LGO; read as the annex of one answer.
    stellungnahmen: { source: 'published', monitor: 'none', text: 'die des zuständigen Mitglieds der Landesregierung, als Beilage der Beantwortung' },
    // PLE section 4: each page names the other („Bezüge auf andere Landtagsbeilagen“), and 268 of
    // 270 answers carry their petition's number plus 5000. „zu welcher Petition sie gehört, ist
    // nicht geprüft“ until then.
    erledigung: { source: 'published', monitor: 'none', text: 'als eigene Beantwortung, mit der Petition verknüpft' },
    folge: ns,
  },
  sbg: {
    // PLE section 3, „Salzburg veröffentlicht Eingaben": § 83a
    // Landtags-Geschäftsordnungsgesetz (RIS LSB40029282, in force since 04.04.2015) has the
    // Land publish submissions to the Landtag on its website, and its petition portal
    // heads a page „Liste aller Petitionen" (read once on 04.12.2026, from a saved copy: 25
    // petitions since November 2017, each with date, title, the number of electronic
    // supports and a status). The Landtag's register has no type for them (LTR:359-375),
    // which the row's summary says. `notPublished` until 04.12.2026, on the register alone.
    liste: { source: 'published', monitor: 'none', text: 'eine „Liste aller Petitionen“ auf der Internetseite des Landes, mit Datum, Titel und Status' },
    // The list's columns name no one; the page of a petition was not opened (it may name
    // private persons).
    wer: { source: 'unknown', text: 'die Liste nennt es nicht; die Seite einer Petition ist nicht gelesen' },
    // The list's column „elektronische Unterstützungen".
    unterstuetzung: { source: 'published', monitor: 'none', text: 'die Liste nennt die Zahl der elektronischen Unterstützungen' },
    verlauf: { source: 'unknown', text: 'die Liste nennt nur einen Status; die Seite einer Petition ist nicht gelesen' },
    // PLE section 4, Salzburg: §§ 83, 83a, 46 and 50 of the Landtags-Geschäftsordnungsgesetz
    // provide none. The portal was not asked again: its robots.txt answered 503 twice.
    stellungnahmen: { source: 'unknown', text: 'das Landtags-Geschäftsordnungsgesetz sieht keine vor; die Seite einer Petition ist nicht gelesen' },
    // The list's column „Status": „Offen" once, „Erledigt" 24 times. That a treatment
    // ended is published; how, the list does not say. PLE section 4: the committee reports to
    // the Landtag (§ 83 Abs. 3) in a numbered Beilage; one read was not on a listed petition.
    erledigung: { source: 'unknown', text: 'die Liste nennt „Offen“ oder „Erledigt“; der Ausschuss berichtet dem Landtag, doch welcher Bericht zu welcher Petition gehört, ist nicht gelesen' },
    folge: ns,
  },
  stmk: {
    // PLE Steiermark; DF „Upstream blocks are respected". Whether the platform lists
    // petitions is not proven (LTR:204-211): `unknown` (brief, 03.12.2026).
    // PLE section 4, Steiermark (04.12.2026): the Landtag describes the platform only for filing
    // and supporting; no duty to publish a list was found in the law.
    liste: { source: 'unknown', text: 'die Petitionsplattform verlangt eine Sicherheitsprüfung gegen automatisierte Zugriffe; ob sie Petitionen auflistet, sagt der Landtag nicht' },
    wer: ns,
    // The Landtag's page: support is possible until the petition is filed.
    unterstuetzung: { source: 'unknown', text: 'unterstützt wird bis zur Einbringung, auf Papier oder auf der Plattform; ob sie eine Zahl zeigt, ist nicht geprüft' },
    // The Landtag's page: „Die Beratungen des Petitionsausschusses sind nicht öffentlich.“
    verlauf: { source: 'none', text: 'die Beratungen des Petitionsausschusses sind nicht öffentlich; über den Stand wird nur verständigt, wer die Petition eingebracht hat' },
    stellungnahmen: ns,
    // GeoLT § 32 Abs. 4 (a written answer; a yearly report to the Landtag); LTR:49, 204. The
    // report stands in the Landtag's document system, which turns the monitor away.
    erledigung: { source: 'unknown', text: 'der Ausschuss beantwortet eine Petition schriftlich; dem Landtag berichtet er jährlich, im Dokumentensystem des Landtags' },
    folge: ns,
  },
  t: {
    // PLE Tirol („Petitionsübersicht" on the Landtagsevidenz); LTR:120-152; DF (a source whose
    // `robots.txt` excludes everything is asked before it is built).
    liste: { source: 'closed', text: 'die Landtagsevidenz führt eine Petitionsübersicht; ihre robots.txt schließt Programme aus' },
    // PLE section 4, Tirol (04.12.2026): the overview read once, its first 25 of 221 rows. What
    // the monitor may not read is not „veröffentlicht“ for it (maintainer, 04.12.2026): the cells
    // from the overview are „für Programme gesperrt“ until the Landtagsdirektion answers
    // (`docs/decisions/ui.md`); with a yes they turn to „veröffentlicht, der Monitor liest es nicht“.
    wer: { source: 'unknown', text: 'die Übersicht nennt es nicht; die Seite einer Petition ist nicht gelesen' },
    // „Anzahl Zustimmungen“, the total including people not named.
    unterstuetzung: { source: 'closed', text: 'die Übersicht nennt die Zahl der elektronischen Zustimmungen' },
    // „Zustimmung von“, „Zustimmung bis“, „Aktueller Status“.
    verlauf: { source: 'closed', text: 'die Übersicht nennt die Frist der Zustimmung und den Stand' },
    // The status „Stellungnahme zur Petition“ on 3 of 25 rows; the petition's page is not read.
    stellungnahmen: { source: 'unknown', text: 'der Stand „Stellungnahme zur Petition“ kommt vor; was er heißt, ist nicht gelesen' },
    // „Kenntnisnahme Ausschuss - enderledigt“ 17, „Weitere Bearbeitung durch ein Regierungsmitglied“ 3,
    // „keine Angelegenheit im Wirkungsbereiches des Landes“ 2 (GO 2015 § 65 Abs. 5).
    erledigung: { source: 'closed', text: 'der Stand nennt die Art der Erledigung, etwa „Kenntnisnahme Ausschuss“' },
    folge: ns,
  },
  vbg: {
    // PLE Vorarlberg („Quelle": the field type „Petition").
    liste: { source: 'published', monitor: 'none', text: 'Typ „Petition“ im Landtagsinformationssystem' },
    // PLE section 4, Vorarlberg (04.12.2026): no title names a person; the page's field
    // „Person(en)“ holds a name, whose is not proven.
    wer: { source: 'unknown', text: 'die Seite einer Petition nennt im Feld „Person(en)“ einen Namen; wessen, ist nicht geprüft' },
    // No field, no number in 86 titles; GO § 13 speaks only of „Unterzeichner“.
    unterstuetzung: { source: 'none', text: 'die Geschäftsordnung kennt keine Zahl, die Seite einer Petition kein Feld dafür' },
    // PLE Vorarlberg „Einzelseite": title, period, type, „Eingelangt in der Landtagsdirektion"
    // with a date; no assignment, no treatment, no status. „liest der Monitor noch nicht“, not
    // `partial`, since a first reader's test (04.12.2026): a grey mark whose meaning then ended
    // „und der Monitor liest es" read as if the monitor read something here; it reads no Land's
    // petitions. Mapped as it stood when the marks got two channels the same day.
    // PLE section 4: a second page (2020) also names the „Anhörung des erweiterten Präsidiums“
    // (GO § 13 Abs. 3); „aber keine Zuweisung, keine Behandlung“ until then.
    verlauf: { source: 'published', monitor: 'none', text: 'die Seite einer Petition nennt den Tag des Einlangens, manchmal die Anhörung des erweiterten Präsidiums, keine Zuweisung und keinen Status' },
    // None among the 66 documents since 2010 that mention „Petition“.
    stellungnahmen: { source: 'unknown', text: 'die Geschäftsordnung sieht keine vor, und im Landtagsinformationssystem fand sich keine' },
    // GO § 13 Abs. 4: a letter; no document type for an answer; 33 minutes not read. PLE „Offen“ 3.
    erledigung: { source: 'unknown', text: 'der Präsident teilt die Behandlung brieflich mit; als Dokument fand sich im Landtagsinformationssystem keine Antwort' },
    folge: ns,
  },
}

/** Each row's summary (the survey's §3). The Länder's without the Landtag's adjective: the row names the Land. */
const SUMMARY: Readonly<Record<string, string>> = {
  eci: `Der Monitor folgt jeder Europäischen Bürgerinitiative von der Registrierung bis zur Antwort der Kommission, mit den Unterstützungen insgesamt und aus ${EU_MEMBER_STATE_NAME_DE}. Quelle ist das Register der Europäischen Bürgerinitiative.`,
  'ep-petition': 'Der Monitor verlinkt das Petitionsportal des Europäischen Parlaments. Es bietet keine Schnittstelle und weist automatische Abfragen ab.',
  petition: 'Der Monitor folgt Petitionen an den Nationalrat auf eigenen Seiten, solange der Nationalrat sie behandelt. Quellen sind die Liste der Gegenstände des Parlaments mit dem Verlauf jedes Gegenstands und die Liste der Beteiligungen mit den Zahlen der Unterstützungen und Stellungnahmen.',
  buergerinitiative: 'Der Monitor folgt parlamentarischen Bürgerinitiativen auf eigenen Seiten, solange der Nationalrat sie behandelt. Quellen wie bei der Petition an den Nationalrat.',
  volksbegehren: `Der Monitor folgt Volksbegehren ab der ${ANLIEGEN_FIRST_LIST_GP}. Gesetzgebungsperiode, für ihre Zeit im Nationalrat. Quellen wie bei der Petition an den Nationalrat; Unterstützung und Eintragung davor liegen beim Bundesministerium für Inneres.`,
  'petition-bundesrat': 'Der Monitor folgt Petitionen an den Bundesrat auf eigenen Seiten, solange der Bundesrat sie behandelt. Quellen wie bei der Petition an den Nationalrat.',
  bgld: 'Der Monitor folgt Petitionen an den Landtag nicht. Der Landtag führt sie in einer Ansicht je Gesetzgebungsperiode.',
  ktn: 'Der Monitor folgt Petitionen an den Landtag nicht. Der Landtag hat kein Register; eine Petition steht im PDF der Sitzung, in der sie einlangt. Die Seiten des Landes schließen Programme in ihrer robots.txt aus.',
  noe: 'Der Monitor folgt Petitionen an den Landtag nicht. Das Register des Landtags führt sie als „Eingabe an den Landtag“, mit ihrem Verlauf.',
  ooe: 'Der Monitor folgt Petitionen an den Landtag nicht. Das Landtagsinformationssystem führt sie und ihre Beantwortungen je als eigenen Typ.',
  sbg: 'Der Monitor folgt Petitionen an den Landtag nicht. Das Register des Landtags hat keinen Typ für sie; das Land führt sie auf seiner Internetseite in einer „Liste aller Petitionen“.',
  stmk: 'Der Monitor folgt Petitionen an den Landtag nicht. Die Petitionsplattform verlangt eine Sicherheitsprüfung gegen automatisierte Zugriffe.',
  t: 'Der Monitor folgt Petitionen an den Landtag nicht. Die Landtagsevidenz schließt Programme in ihrer robots.txt aus.',
  vbg: 'Der Monitor folgt Petitionen an den Landtag nicht. Das Landtagsinformationssystem führt sie mit dem Tag des Einlangens.',
}

/**
 * The rows' names, as `/wege` writes them (`app/utils/wege.ts`); the Länder's `LAND_NAME`.
 * The Petition names its addressee here alone (04.12.2026): beside „Petition an den
 * Bundesrat" and a bar of petitions to the Landtage, „Petition" did not say which one.
 * Elsewhere on the site it stays „Petition".
 */
const NAME: Readonly<Record<keyof typeof EU | keyof typeof BUND, string>> = {
  eci: 'Europäische Bürgerinitiative',
  'ep-petition': 'Petition an das Europäische Parlament',
  petition: 'Petition an den Nationalrat',
  buergerinitiative: 'Parlamentarische Bürgerinitiative',
  volksbegehren: 'Volksbegehren',
  'petition-bundesrat': 'Petition an den Bundesrat',
}

/** The rows' anchors and `?quelle=`: prefixed, so none collides with the drafts' matrix (`#tirol`). */
const ROW_SLUG: Readonly<Record<keyof typeof EU | keyof typeof BUND, string>> = {
  eci: 'europaeische-buergerinitiative',
  'ep-petition': 'petition-europaeisches-parlament',
  petition: 'petition-nationalrat',
  buergerinitiative: 'buergerinitiative',
  volksbegehren: 'volksbegehren',
  'petition-bundesrat': 'petition-bundesrat',
}

function row(key: string, name: string, slug: string, cells: Cells): DatenlageSheetRow {
  return { key, id: `anliegen-${slug}`, name, rowName: name, summary: SUMMARY[key]!, cells, links: datenlageAnliegenLinks(key) }
}

const landRow = (land: AnliegenLand) => row(land, LAND_NAME[land], LAND_SLUG[land], LAENDER[land])

/** Every row's cells, by row key: for the tests and the reading page. */
export const DATENLAGE_ANLIEGEN_CELLS: Readonly<Record<string, Cells>> = { ...EU, ...BUND, ...LAENDER }

export const DATENLAGE_ANLIEGEN_FIGURES: readonly DatenlageSheetFigure[] = [
  {
    // Step 0 of the plan (`pnpm corpus:anliegen`), 15.11.2026: one population of both kinds,
    // as the Länder's joint figures of the drafts' matrix.
    step: 'erledigung',
    rows: ['petition', 'buergerinitiative'],
    joint: `${NAME.petition} und ${NAME.buergerinitiative}`,
    text: 'Der Ausschuss für Petitionen und Bürgerinitiativen hat 354 durch Kenntnisnahme erledigt und 122 an einen Fachausschuss weitergeleitet.',
    population: '616 Petitionen und Bürgerinitiativen der XXV. bis XXVIII. Gesetzgebungsperiode',
    date: '15.11.2026',
  },
  {
    // `pnpm corpus:anliegen` and the reader over the 42 cached records: 0 stages unread.
    step: 'verlauf',
    rows: ['petition-bundesrat'],
    joint: null,
    text: 'Jeden Eintrag im Verlauf der Petitionen an den Bundesrat ordnet der Monitor einem bekannten Schritt zu.',
    population: '42 Petitionen an den Bundesrat, die letzte vom April 2024',
    date: '15.11.2026',
  },
]

export const DATENLAGE_ANLIEGEN_SHEET: DatenlageSheet = {
  id: DATENLAGE_ANLIEGEN_DE.id,
  caption: DATENLAGE_ANLIEGEN_DE.caption,
  folds: { meanings: `${DATENLAGE_ANLIEGEN_DE.id}-angaben`, steps: `${DATENLAGE_ANLIEGEN_DE.id}-schritte` },
  groups: [
    { key: 'eu', label: EU_BAR_LABEL_DE, rows: (['eci', 'ep-petition'] as const).map((k) => row(k, NAME[k], ROW_SLUG[k], EU[k])) },
    { key: 'bund', label: LEVEL_LABEL_DE.bund, rows: (['petition', 'buergerinitiative', 'volksbegehren', 'petition-bundesrat'] as const).map((k) => row(k, NAME[k], ROW_SLUG[k], BUND[k])) },
    {
      key: 'land',
      label: LEVEL_LABEL_DE.land,
      ...DATENLAGE_ANLIEGEN_LAND_BARS.landtag,
      rows: ANLIEGEN_LANDS.map(landRow),
      absent: [{ key: 'w', id: `anliegen-${LAND_SLUG.w}`, rowName: LAND_NAME.w, text: DATENLAGE_ANLIEGEN_WIEN.text, gap: DATENLAGE_ANLIEGEN_WIEN.gap }],
    },
  ],
  steps: DATENLAGE_ANLIEGEN_STEPS,
  phases: DATENLAGE_ANLIEGEN_PHASES,
  figures: DATENLAGE_ANLIEGEN_FIGURES,
}
