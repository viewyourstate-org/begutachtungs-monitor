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
 * BARS „EU", „Bund" and twice „Länder"; rows named as `/wege` names them.
 * A Land's row under the first bar of the Länder is the petition to its
 * Landtag, and its cells come from one reading of the Länder's sources
 * (`docs/research/petitionen-laender-und-eu.md`, 15.11.2026); the monitor
 * reads no Land's petitions. Wien stands under a bar of its own, the
 * petition to the Gemeinderat: Wien's law regulates no petition to the
 * Landtag, and its one regulated petition goes to the Gemeinderat and
 * concerns the administration of the Gemeinde, so it is not taken up (PLE
 * section 3, 04.12.2026).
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
 * the same day: no text states a licence or a reuse; a `published` cell
 * carries no gap (a gap of the source is `partial`, a limit of the monitor
 * `partlyRead`); „nicht im Monitor" (`outOfScope`) only where the monitor
 * leaves a thing out for every case of its kind: a private person, a source
 * that turns programs away, a subject that is no lawmaking. Each cell's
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
import { LAND_CODES, LAND_NAME, LAND_SLUG } from './laender'
import { EU_BAR_LABEL_DE, LEVEL_LABEL_DE } from './levels'

/** A soft hyphen: where a narrow head may break. */
const SHY = '\u00AD'

/** The section's anchor, heading, one sentence above the table, and the paragraph under it. */
export const DATENLAGE_ANLIEGEN_DE = {
  id: 'anliegen',
  // The header's label for the section (`AppHeader.vue`, 16.11.2026). „Anliegen an das
  // Parlament" (`ANLIEGEN_SECTION_DE`) is false for a table with EU and Länder rows.
  heading: 'Anliegen',
  // The old block's first sentence, still true.
  intro: 'Petitionen, Bürgerinitiativen und Volksbegehren sind keine Entwürfe und gehen keinen der Schritte oben.',
  caption: 'Was jede Quelle zu jedem Schritt eines Anliegens veröffentlicht und was der Monitor davon liest',
  // PLE, date; LTR „Nicht geprüft"; UPL:10. What a Land's row stands for, and what of the
  // Länder is not surveyed, stood here until 04.12.2026; the two bars „Länder" say it since
  // (`DATENLAGE_ANLIEGEN_LAND_BARS`).
  // Salzburg's and Wien's rows were held against the law, and Salzburg's against the Land's
  // list, on 04.12.2026 (PLE section 3).
  note: 'Die Angaben zu den Ländern stammen aus einer Durchsicht ihrer Quellen am 15.11.2026, für Salzburg und Wien ergänzt am 04.12.2026; der Monitor liest die Petitionen keines Landes.',
} as const

/**
 * The two bars „Länder" say what their rows are (04.12.2026): under „EU" and
 * „Bund" a row is an instrument, under „Länder" a Land, standing for the
 * petition to its Landtag, or in Wien to the Gemeinderat; until then only the
 * sentence under the table said so. One bar with Wien's row named „Wien
 * (Gemeinderat)" until the same day: PLE section 3 found that Wien's law
 * regulates no petition to the Landtag, only the one to the Gemeinderat
 * (Gesetz über Petitionen in Wien § 1 Abs. 1 Z 2; GO Landtag § 17 Abs. 1).
 * PLE, introduction (only petitions examined); the Gemeinden of the other
 * Länder: PLE section 3, „Petitionen an die Gemeinde" (not surveyed here).
 */
export const DATENLAGE_ANLIEGEN_LAND_BARS = {
  landtag: {
    of: 'Petition an den Landtag',
    note: 'Das Wiener Landesrecht regelt keine Petition an den Landtag. Volksbegehren, Bürgerinitiativen und andere Instrumente der Länder sind hier nicht erhoben.',
  },
  gemeinderat: {
    of: 'Petition an den Gemeinderat',
    note: 'Petitionen an Gemeinden in den anderen Ländern sind hier nicht erhoben.',
  },
} as const

/** The Land whose row stands under the second bar. */
const GEMEINDERAT_LAND: LandCode = 'w'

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
  // PLE §1 „Zugang für Programme": HTTP 403 for every address, `robots.txt` included;
  // „Quelle": no download, no interface. The EP's portal, worded once.
  epTurnsAway: 'das Portal weist Programme ab',
  // PLE Wien, „Recht" (§ 1 Abs. 1 Z 2) and „Einschätzung": the Wiener Petition goes to
  // the Gemeinderat's committee and concerns the administration of the Gemeinde.
  wienNoLaw: 'die Wiener Petition betrifft die Verwaltung der Gemeinde, nicht die Gesetzgebung',
  // The same reason in two words, for the five cells after „Liste": the row's summary and
  // its first cell say it in full, and six lines ending in one long clause repeated it
  // (04.12.2026). A cell still names its reason, so an opened step shows it too.
  wienNoLawShort: 'keine Gesetzgebung',
} as const

const ns: DatenlageCell = { state: 'notSurveyed' }

/** The EU's two rows. */
const EU: Readonly<Record<'eci' | 'ep-petition', Cells>> = {
  eci: {
    // ECR:9-12, 76-84 (every initiative, JSON, checked against `recordsFound`).
    liste: { state: 'published' },
    // ECR:14-24, `ECI_DETAILS_FIELDS` (`members`, `funding` never read); the old block:
    // „Das Register nennt dazu Personen; der Monitor liest diese Angaben nicht."
    wer: { state: 'outOfScope', text: 'das Register nennt Personen, die eine Initiative organisieren oder finanzieren' },
    // ECR `ECI_COUNT_FIELDS`; EBI:56-61, 156.
    unterstuetzung: { state: 'published', text: `insgesamt und aus ${EU_MEMBER_STATE_NAME_DE}` },
    // EBI:19-47; DE „The rail comes from the register's progress".
    verlauf: { state: 'published', text: 'Registrierung, Sammlung, Prüfung, Einreichung' },
    // No memo or reader names any.
    stellungnahmen: { state: 'notSurveyed', text: 'ob das Register Stellungnahmen zu einer Initiative führt, ist nicht geprüft' },
    // ECR `ECI_ANSWER_FIELDS`; EBI:142-152 (Mitteilung, Pressemitteilung, Folgemaßnahmen).
    erledigung: { state: 'published', text: 'die Antwort der Kommission mit ihren Dokumenten' },
    // ECR:166 (`FOLLOW_UP`); eu-zyklus.md „Was nicht gezeigt werden kann" 9; DE „no field of
    // the register joins an initiative to a legal act".
    folge: { state: 'partial', text: 'ein Link zu Folgemaßnahmen; einen Rechtsakt verknüpft das Register nicht' },
  },
  'ep-petition': {
    // PLE §1 „Quelle" (a search by keyword, year, subject, status and country; no download,
    // no CSV or JSON, no interface) and „Zugang für Programme".
    liste: { state: 'outOfScope', text: `eine Suche nach Stichwort, Jahr, Thema, Status und Land, ohne Download und ohne Schnittstelle; ${T.epTurnsAway}` },
    // PLE §1 „Personendaten": a registered petition is a public document, the petitioner's
    // identity may be published, anonymised on request.
    wer: { state: 'outOfScope', text: `nach dem Datenschutzhinweis des Portals kann eine Petition mit dem Namen erscheinen, auf Wunsch anonymisiert; ${T.epTurnsAway}` },
    // PLE §1 „Unterstützen": „only the number of supporters is visible to the public".
    unterstuetzung: { state: 'outOfScope', text: `öffentlich nur die Zahl der Unterstützungen; ${T.epTurnsAway}` },
    // PLE §1 „Quelle": the statuses „Available to supporters", „Not available to supporters".
    verlauf: { state: 'outOfScope', text: `ein Status je Petition, etwa „Available to supporters“; ${T.epTurnsAway}` },
    // PLE §1: the committee may ask the Commission for one; whether the portal publishes it, not read.
    stellungnahmen: ns,
    // PLE §1 „Quelle": the statuses „Closed", „Not admissible".
    erledigung: { state: 'outOfScope', text: `der Status „Closed“ oder „Not admissible“; ${T.epTurnsAway}` },
    // Nothing on the EP in the memos.
    folge: ns,
  },
}

/** The Bund's four kinds. */
const BUND: Readonly<Record<'petition' | 'buergerinitiative' | 'volksbegehren' | 'petition-bundesrat', Cells>> = {
  petition: {
    // `ANLIEGEN_FIRST_LIST_GP`; DA:90-95; list 101, AS:1045-1055. The monitor's limit,
    // not the list's (the survey had `published`).
    liste: { state: 'partlyRead', text: T.fromGp },
    // AV:317-329 (`presentersFact`); DA:44-47; AS:17-24.
    wer: { state: 'partlyRead', text: T.club },
    unterstuetzung: { state: 'published', text: T.electronic },
    verlauf: { state: 'partial', text: T.forwarded },
    stellungnahmen: { state: 'partlyRead', text: T.requested },
    // AT:90-111; AV:797-806; DA:52-57.
    erledigung: { state: 'published' },
    folge: { state: 'notPublished', text: T.noLaw },
  },
  buergerinitiative: {
    liste: { state: 'partlyRead', text: T.fromGp },
    // AS:21-24; AV:14-15, 405; DA:44-46. The old block: „ist eine Privatperson und wird nie genannt".
    wer: { state: 'outOfScope', text: 'die Erstunterzeichnerin oder der Erstunterzeichner ist eine Privatperson' },
    unterstuetzung: { state: 'published', text: T.electronic },
    // As the Petition; a Bürgerinitiative is carried over to the next period (AS:991-995, DA:70-72).
    verlauf: { state: 'partial', text: T.forwarded },
    stellungnahmen: { state: 'partlyRead', text: T.requested },
    // As the Petition: AT:90-111; AV:797-806; DA:52-57.
    erledigung: { state: 'published' },
    folge: { state: 'notPublished', text: T.noLaw },
  },
  volksbegehren: {
    // AS:125-146 (`VOLKSBEGEHREN_FIRST_GP`, equal to `ANLIEGEN_FIRST_LIST_GP`); VB §5.1 (all 85
    // in list 101); DA „Volksbegehren from GP XXII on".
    liste: { state: 'partlyRead', text: T.fromGp },
    // VB §5.2, §5.5, §5.6 („private persons — their republication was not assessed"); AV:400-405.
    wer: { state: 'outOfScope', text: 'die Bevollmächtigten sind Privatpersonen' },
    // As the item page and `/wege` say it (`gapDe('outOfScope', …)`, AV:244, `wege.ts`
    // `VOLKSBEGEHREN_GAP`); VB §5.5 (the BMI publishes them), §5.2; DL old line.
    unterstuetzung: { state: 'outOfScope', text: 'sie liegen beim Bundesministerium für Inneres; im Nationalrat ist keine Unterstützung möglich' },
    // AS:125-132; VB §5.1 („Pre-1996 rows are skeletal"); UPV „Step 0" (15 with one stage,
    // GP X–XVIII; 6 without a plenary step, GP XX–XXI).
    verlauf: { state: 'partial', text: `vor der ${ANLIEGEN_FIRST_LIST_GP}. Gesetzgebungsperiode oft nur das Einlangen` },
    // VB §2 and §6; `stellungnahmen.get.ts` (type `I`).
    stellungnahmen: { state: 'published', text: 'möglich seit 1. August 2021 (§ 23b GOG-NR)' },
    // AT:153-158; VB §5.2.
    erledigung: { state: 'published' },
    // VB §5.3 (Entschließung → Antrag: „no"); AV:790-794.
    folge: { state: 'notPublished', text: T.noLaw },
  },
  'petition-bundesrat': {
    // AS:1045-1088 (`{ ITYP: ['PET-BR'] }` once); `anliegen.ts`; AT:322-335.
    liste: { state: 'published', text: 'alle, ohne Gesetzgebungsperiode' },
    // AS:170-184; AV:325-327; DA:86.
    wer: { state: 'partlyRead', text: T.club },
    // `list143.ts`, `rowIsBundesratParticipation`; UPV open decision 1.
    unterstuetzung: { state: 'published' },
    // AS:785-806 (the closed vocabulary, all 42); the figure below.
    verlauf: { state: 'published' },
    // AV:220 („Stellungnahmen an den Bundesrat"); UPV open decision 1.
    stellungnahmen: { state: 'published' },
    // `anliegen.ts` `anliegenStateOf`; DA:76-86, 149.
    erledigung: { state: 'published', text: 'Übermittlung an die Verwaltung, Bericht oder Zurückziehung' },
    // AV:827-840 (`bundesratNotShown`); the old block: „Der Verlauf des Parlaments endet mit
    // der Übermittlung."
    folge: { state: 'notPublished', text: 'der Verlauf des Parlaments endet mit der Übermittlung; ein späteres Gesetz verknüpft keine Quelle' },
  },
}

/** The petition to each Landtag (PLE, 15.11.2026). `folge`: nobody read a Land's item page. */
const LAENDER: Readonly<Record<LandCode, Cells>> = {
  bgld: {
    // PLE Burgenland; LTR:268-280.
    liste: { state: 'notRead', text: 'eine Ansicht „Petitionen“ je Gesetzgebungsperiode, mit Zahl und Betreff' },
    // PLE Burgenland („Einzelseite … nicht geprüft").
    wer: { state: 'notSurveyed', text: 'die Seite einer Petition ist nicht gelesen' },
    unterstuetzung: ns,
    // PLE Burgenland (it opens by an XPages request, not by an address); PLE „Offen" 2.
    verlauf: { state: 'notSurveyed', text: 'die Seite einer Petition hat keine eigene Adresse und ist nicht gelesen' },
    stellungnahmen: ns,
    erledigung: ns,
    folge: ns,
  },
  ktn: {
    // LTR:244-256 (one PDF per session); PLE „Salzburg, Niederösterreich, Kärnten".
    liste: { state: 'notPublished', text: 'kein Register; eine Petition steht nur im PDF ihrer Sitzung' },
    wer: ns,
    unterstuetzung: ns,
    // One PDF read is no proof of the course (brief, 03.12.2026).
    verlauf: ns,
    stellungnahmen: ns,
    erledigung: ns,
    folge: ns,
  },
  noe: {
    // PLE „Salzburg, Niederösterreich, Kärnten"; LTR:52.
    liste: { state: 'notSurveyed', text: 'kein Typ „Petition“; ob Petitionen unter „Eingabe an den Landtag“ stehen, ist nicht geprüft' },
    wer: ns,
    unterstuetzung: ns,
    verlauf: ns,
    stellungnahmen: ns,
    erledigung: ns,
    folge: ns,
  },
  ooe: {
    // PLE Oberösterreich („Quelle", „Fälle"): the types „PET" and „PETAT" (Beantwortung).
    liste: { state: 'notRead', text: 'ein eigener Typ im Landtagsinformationssystem' },
    // PLE Oberösterreich „Wer einbringt", „Was eine Zeile trägt": the subject names the
    // Gemeinde, the Verein or the person. The text says where, not whom: beside „liest der
    // Monitor noch nicht" a private person's name would read as one it might show.
    wer: { state: 'notRead', text: 'im Titel der Petition' },
    // PLE Oberösterreich „Recht": „Eine elektronische Unterstützung gibt es nicht." The memo
    // says no more: whether signatures on paper are counted, nobody checked. So „nicht
    // erhoben", the weakest state the evidence carries; „nicht veröffentlicht" read as if
    // the Land withheld a number (04.12.2026).
    unterstuetzung: { state: 'notSurveyed', text: 'eine elektronische Unterstützung gibt es nicht; ob Unterschriften gezählt werden, ist nicht geprüft' },
    // PLE Oberösterreich „Was nicht gelesen ist"; PLE „Offen" 1.
    verlauf: { state: 'notSurveyed', text: 'die Seite einer Petition antwortet unter der bekannten Adresse nicht' },
    stellungnahmen: ns,
    // PLE Oberösterreich („PETAT", 270 in GP XXIX; subject match 170 of 281).
    erledigung: { state: 'notRead', text: 'als eigene Beantwortung; zu welcher Petition sie gehört, ist nicht geprüft' },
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
    liste: { state: 'notRead', text: 'eine „Liste aller Petitionen“ auf der Internetseite des Landes, mit Datum, Titel und Status' },
    // The list's columns name no one; the page of a petition was not opened (it may name
    // private persons).
    wer: { state: 'notSurveyed', text: 'die Liste nennt es nicht; die Seite einer Petition ist nicht gelesen' },
    // The list's column „elektronische Unterstützungen".
    unterstuetzung: { state: 'notRead', text: 'die Liste nennt die Zahl der elektronischen Unterstützungen' },
    verlauf: { state: 'notSurveyed', text: 'die Liste nennt nur einen Status; die Seite einer Petition ist nicht gelesen' },
    stellungnahmen: ns,
    // The list's column „Status": „Offen" once, „Erledigt" 24 times. That a treatment
    // ended is published; how, the list does not say.
    erledigung: { state: 'notSurveyed', text: 'die Liste nennt den Status „Offen“ oder „Erledigt“; wie die Behandlung endet, ist nicht gelesen' },
    folge: ns,
  },
  stmk: {
    // PLE Steiermark; DF „Upstream blocks are respected". Whether the platform lists
    // petitions is not proven (LTR:204-211): `notSurveyed` (brief, 03.12.2026).
    liste: { state: 'notSurveyed', text: 'die Petitionsplattform verlangt eine Sicherheitsprüfung gegen automatisierte Zugriffe; ob sie Petitionen auflistet, ist nicht geprüft' },
    wer: ns,
    unterstuetzung: ns,
    verlauf: ns,
    stellungnahmen: ns,
    // LTR:49, 204; LTR „Nicht geprüft".
    erledigung: { state: 'notSurveyed', text: 'das Register des Landtags führt Berichte des Petitionsausschusses; sie sind nicht gelesen' },
    folge: ns,
  },
  t: {
    // PLE Tirol („Petitionsübersicht" on the Landtagsevidenz); LTR:120-152; DF (a source whose
    // `robots.txt` excludes everything is asked before it is built).
    liste: { state: 'outOfScope', text: 'die Landtagsevidenz führt eine Petitionsübersicht; ihre robots.txt schließt Programme aus' },
    // LTR „Nicht geprüft" („Tirol, alles").
    wer: { state: 'notSurveyed', text: 'die Übersicht ist nicht gelesen' },
    // PLE Tirol „Recht" (since 1 September 2013).
    unterstuetzung: { state: 'notSurveyed', text: 'eine elektronische Zustimmung gibt es; die Übersicht ist nicht gelesen' },
    verlauf: ns,
    stellungnahmen: ns,
    erledigung: ns,
    folge: ns,
  },
  vbg: {
    // PLE Vorarlberg („Quelle": the field type „Petition").
    liste: { state: 'notRead', text: 'Typ „Petition“ im Landtagsinformationssystem' },
    // The fields of one item page are no proof of absence.
    wer: ns,
    unterstuetzung: ns,
    // PLE Vorarlberg „Einzelseite": title, period, type, „Eingelangt in der Landtagsdirektion"
    // with a date; no assignment, no treatment, no status. `notRead`, not `partial`, since a
    // first reader's test (04.12.2026): a grey mark of the family whose first meaning ends „und
    // der Monitor liest es" read as if the monitor read something here; it reads no Land's
    // petitions.
    verlauf: { state: 'notRead', text: 'die Seite einer Petition nennt den Tag des Einlangens, aber keine Zuweisung, keine Behandlung und keinen Status' },
    stellungnahmen: ns,
    // PLE Vorarlberg; PLE „Offen" 3.
    erledigung: { state: 'notSurveyed', text: 'ob die Antwort als eigenes Dokument im Landtagsinformationssystem steht, ist nicht geprüft' },
    folge: ns,
  },
  w: {
    // PLE Wien „Quelle": a list with date of submission, title, number of supports and status.
    liste: { state: 'outOfScope', text: `die Plattform der Stadt führt die Petitionen an den Gemeinderat mit Datum, Titel und Status; ${T.wienNoLaw}` },
    // PLE Wien „Quelle": the detail page's „Eingebracht von"; § 1 Abs. 4.
    wer: { state: 'outOfScope', text: `die Seite einer Petition nennt unter „Eingebracht von“ die Einbringenden; ${T.wienNoLawShort}` },
    // PLE Wien „Recht" (§ 1 Abs. 2, 5: electronically with ID Austria, a year) and „Quelle".
    unterstuetzung: { state: 'outOfScope', text: `elektronisch mit ID Austria, die Liste nennt ihre Zahl; ${T.wienNoLawShort}` },
    // PLE Wien „Quelle": status „Freigegeben", „Ausgezählt".
    verlauf: { state: 'outOfScope', text: `ein Status wie „Freigegeben“ oder „Ausgezählt“; ${T.wienNoLawShort}` },
    // PLE Wien „Recht" (§ 3 Abs. 4, 5) and the detail page's „Stellungnahme(n)/Beantwortung(en)".
    stellungnahmen: { state: 'outOfScope', text: `der Ausschuss holt Stellungnahmen ein und veröffentlicht sie; ${T.wienNoLawShort}` },
    // PLE Wien „Recht" (§ 5 Abs. 1: the answer is published).
    erledigung: { state: 'outOfScope', text: `die Beantwortung steht auf der Seite der Petition; ${T.wienNoLawShort}` },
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
  ktn: 'Der Monitor folgt Petitionen an den Landtag nicht. Der Landtag hat kein Register; eine Petition steht im PDF der Sitzung, in der sie einlangt.',
  noe: 'Der Monitor folgt Petitionen an den Landtag nicht. Ob das Register des Landtags sie führt, ist nicht geprüft.',
  ooe: 'Der Monitor folgt Petitionen an den Landtag nicht. Das Landtagsinformationssystem führt sie und ihre Beantwortungen je als eigenen Typ.',
  sbg: 'Der Monitor folgt Petitionen an den Landtag nicht. Das Register des Landtags hat keinen Typ für sie; das Land führt sie auf seiner Internetseite in einer „Liste aller Petitionen“.',
  stmk: 'Der Monitor folgt Petitionen an den Landtag nicht. Die Petitionsplattform verlangt eine Sicherheitsprüfung gegen automatisierte Zugriffe.',
  t: 'Der Monitor folgt Petitionen an den Landtag nicht. Die Landtagsevidenz schließt Programme in ihrer robots.txt aus.',
  vbg: 'Der Monitor folgt Petitionen an den Landtag nicht. Das Landtagsinformationssystem führt sie mit dem Tag des Einlangens.',
  w: 'Die Wiener Petition richtet sich an den Gemeinderat und betrifft die Verwaltung der Gemeinde; der Monitor folgt ihr nicht. Eine Petition an den Landtag regelt das Wiener Landesrecht nicht.',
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

const landRow = (land: LandCode) => row(land, LAND_NAME[land], LAND_SLUG[land], LAENDER[land])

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
      rows: LAND_CODES.filter((land) => land !== GEMEINDERAT_LAND).map(landRow),
    },
    {
      key: 'land-gemeinderat',
      label: LEVEL_LABEL_DE.land,
      ...DATENLAGE_ANLIEGEN_LAND_BARS.gemeinderat,
      rows: [landRow(GEMEINDERAT_LAND)],
    },
  ],
  steps: DATENLAGE_ANLIEGEN_STEPS,
  phases: DATENLAGE_ANLIEGEN_PHASES,
  figures: DATENLAGE_ANLIEGEN_FIGURES,
}
