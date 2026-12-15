/**
 * The table „Anliegen" of `/datenlage` (04.12.2026): what each source
 * publishes for each step of an Anliegen, and what the monitor reads of it,
 * in the grammar of the drafts' matrix (`datenlageSheet.ts`). The European
 * Citizens' Initiative is a row here, not on the EU's sheet.
 *
 * BARS „EU", „Bund" and „Länder"; rows named as `/wege` names them.
 * A Land's row is the petition to its Landtag, and its cells come from one
 * reading of the Länder's sources
 * (`docs/research/petitionen-laender-und-eu.md`, 15.11.2026, and its
 * section 4, which measured every cell „nicht erhoben“ on 04.12.2026); the
 * monitor reads no Land's petitions. Wien has no row with marks: Wien's law
 * regulates no petition to the Landtag, and its one regulated petition
 * goes to the Gemeinderat and concerns the administration of the Gemeinde,
 * so it is not taken up (PLE section 3, 04.12.2026). Wien is the bar's last
 * row, a sentence and a gap sentence in place of its marks
 * (`DATENLAGE_ANLIEGEN_WIEN`, `DatenlageSheetAbsentRow`).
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
 * read whole carries no gap (a gap of the source is `partial`, work the
 * monitor has not done yet `monitor: 'part'`). A source that turns programs away is
 * `closed` („für Programme gesperrt"): a 403, a CAPTCHA,
 * a robots.txt that excludes programs or fails. So is a cell whose only
 * place does, also where nobody could see what people find there; its
 * text says what is known. A blocked cell is never „nicht erhoben", and
 * `none` stands only where the law or the publisher says it is not
 * published (maintainer, 04.12.2026). What the
 * monitor leaves out by its own rule, a private person, is read
 * whole, and its words name the rule (11.12.2026). Each cell's
 * evidence in the comment above it; abbreviations: PLE
 * `docs/research/petitionen-laender-und-eu.md`, LTR `landtagsregister.md`,
 * VB `volksbegehren.md`, UPV `umsetzungsplan-petitionen-volksbegehren.md`,
 * DA `docs/decisions/anliegen.md`, DE `docs/decisions/eu.md`, AS
 * `server/utils/parliament/anliegen.ts`, AV `app/utils/anliegenView.ts`, ECR
 * `server/utils/eu/eciRegister.ts`, EBI `app/utils/euBuergerinitiative.ts`,
 * VRL `docs/research/volksrechte-laender.md`.
 *
 * German copy lives here, beside the keys. Pure module (auto-imported;
 * vitest imports it relatively).
 */
import type { LandCode } from '../types'
import { ANLIEGEN_COUNT_FIRST_GP, ANLIEGEN_FIRST_LIST_GP, VOLKSBEGEHREN_FIRST_GP } from './anliegen'
import { SHY, type DatenlageCell } from './datenlageCell'
import { datenlageAnliegenLinks } from './datenlageLinks'
import type { DatenlageSheet, DatenlageSheetFigure, DatenlageSheetPhase, DatenlageSheetRow, DatenlageSheetStep } from './datenlageSheet'
import { EU_MEMBER_STATE_NAME_DE } from './eu'
import { gapDe } from './gaps'
import { intToRoman, romanToInt } from './gp'
import { LAND_CODES, LAND_NAME, LAND_SLUG } from './laender'
import { EU_BAR_LABEL_DE, LEVEL_LABEL_DE } from './levels'
import { EP_PETITIONEN, EU_ADDRESSES, PARLAMENT_PETITIONEN, type SourceAddress } from './quellenAdressen'

/** The section's anchor, heading, and the paragraph under its table. */
export const DATENLAGE_ANLIEGEN_DE = {
  id: 'anliegen',
  // The header's label for the section (`AppHeader.vue`, 16.11.2026). „Anliegen an den
  // Bund" (`ANLIEGEN_SECTION_DE`) is false for a table with EU and Länder rows.
  heading: 'Anliegen',
  caption: 'Was jede Quelle zu jedem Schritt eines Anliegens veröffentlicht und was der Monitor davon liest',
  // PLE, date; LTR „Nicht geprüft"; UPL:10. What a Land's row stands for, and what of the
  // Länder the table leaves out, the bar „Länder" says (`DATENLAGE_ANLIEGEN_LAND_BARS`).
  // Salzburg's row was held against the law and the Land's list on 04.12.2026 (PLE section 3),
  // and every Land's cells „nicht erhoben“ were measured the same day (PLE section 4).
  note: 'Die Angaben zu den Ländern stammen aus einer Durchsicht ihrer Quellen am 15.11.2026, ergänzt am 04.12.2026; der Monitor liest die Petitionen keines Landes.',
} as const

/**
 * The bar „Länder" says what its rows are (04.12.2026): under „EU" and
 * „Bund" a row is an instrument, under „Länder" a Land, standing for the
 * petition to its Landtag. PLE section 3 found that Wien's law regulates no
 * petition to the Landtag, only the one to the Gemeinderat (Gesetz über
 * Petitionen in Wien § 1 Abs. 1 Z 2; GO Landtag § 17 Abs. 1), which
 * concerns the administration of the Gemeinde (PLE Wien, „Einschätzung");
 * Wien has a row without marks (`DATENLAGE_ANLIEGEN_WIEN`).
 *
 * The note says what of the Länder the table leaves out, and why, as a gap
 * sentence (`GapNote` in `DatenlageMatrix`). Until 04.12.2026 it said
 * „Volksbegehren, Bürgerinitiativen und andere Instrumente der Länder sind
 * hier nicht erhoben" (PLE, introduction: only petitions examined); VRL
 * read the Länder's Ausführungsgesetze the same day, and the maintainer
 * decided not to follow them (VRL, decision C1). The reasons: no Landtag
 * register read lists them as a kind of its own (LTR, overview; Niederösterreich
 * offers „ILGV", with no hit), and the law has most Länder announce them
 * in the Landesamtsblatt (Burgenland), the Kärntner Landeszeitung, the
 * Amtsblatt für das Land Vorarlberg, the Amtliche Linzer Zeitung or on an
 * Amtstafel (Niederösterreich, Steiermark) — sources the monitor does not
 * read; only Tirol's result stands in the Landesgesetzblatt (VRL, „Wo
 * veröffentlicht wird"). „Die meisten", not a count. „Im Amtsblatt des
 * Landes" since the same day: the four gazettes are each Land's Amtsblatt
 * by its own law (`volksrechte.ts`), so the sentence names one thing once.
 */
export const DATENLAGE_ANLIEGEN_LAND_BARS = {
  landtag: {
    of: 'Petition an den Landtag',
    note: gapDe('outOfScope', 'Volksbegehren und andere Instrumente der Länder. Kein gelesenes Landtagsregister führt sie als eigene Art, und die meisten Länder veröffentlichen sie im Amtsblatt des Landes oder an der Amtstafel. Volksbefragungen sind selten (fünf im Landesgesetzblatt).'),
  },
} as const

/**
 * Wien's row under „Länder · Petition an den Landtag" (04.12.2026): a
 * sentence and a gap sentence in place of its marks
 * (`DatenlageSheetAbsentRow`). A reader scans the Länder's names and finds
 * eight; the sentence in the bar's note was not where they look, and the
 * note mixed two things. A row with marks would measure Wien against a
 * procedure it does not have. The row stands for the petition to the Landtag that Wien
 * does not have; the petition to the Gemeinderat has no row. The first
 * line is a state of the law and no gap, so it takes no lead
 * word. What the monitor leaves out is said under its lead word
 * (`gapDe`, drawn with `GapNote`), as `/wege` says what it does not follow;
 * „Petition an den Gemeinderat" mirrors the bar's „Petition an den
 * Landtag"; what sets Wien apart is the addressee, not that the petition
 * concerns the administration of the Gemeinde. PLE section 3.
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
  // One column, so one short word: a longer name broke into three lines over a single column
  // on a phone, against the card's edge (a first reader's test, 04.12.2026).
  { id: 'anliegen-phase-danach', label: 'Danach', steps: ['folge'] },
]

type Cells = Readonly<Record<DatenlageAnliegenStep, DatenlageCell>>

/* Texts several cells share, worded once. */
const T = {
  // ANLIEGEN_FIRST_LIST_GP: the oldest period the monitor's list offers for Petitionen and
  // Bürgerinitiativen (an older list would say states nobody checked); list 101 holds older
  // periods too (AS, `ANLIEGEN_FILTERS`). The XIX.'s records stop after the committee (no
  // status, no sitting's number; 29 items, `pnpm corpus:anliegen -- --gp XIX`, 12.12.2026):
  // the source's fact that keeps it out, said so the reader knows why.
  petitionFromGp: `ab der ${ANLIEGEN_FIRST_LIST_GP}. Gesetzgebungsperiode; in der ${intToRoman(romanToInt(ANLIEGEN_FIRST_LIST_GP)! - 1)}. enden die Verläufe des Parlaments beim Ausschuss`,
  // VOLKSBEGEHREN_FIRST_GP: where a Volksbegehren's record starts to carry its course.
  volksbegehrenFromGp: `ab der ${VOLKSBEGEHREN_FIRST_GP}. Gesetzgebungsperiode`,
  // AV `presentersFact`; DA:44-47; until 08.12.2026 the club alone (UPV decision 6), since
  // then the member's name with it (docs/decisions/legal.md, „A holder of public office is named …").
  presenter: 'das Mitglied mit Namen und Klub',
  // list 143, `list143.ts`; DA:35-43. The first period with any recorded
  // (`ANLIEGEN_COUNT_FIRST_GP`, 12.12.2026): before it the record holds 0.
  electronic: `elektronisch, solange das Anliegen behandelt wird; verzeichnet ab der ${ANLIEGEN_COUNT_FIRST_GP.support}. Gesetzgebungsperiode`,
  // AS:10-16, 590-598; DA:68-69, 139 (34 of 59 forwarded items without an entry).
  forwarded: 'nach einer Weiterleitung an einen Fachausschuss fehlt oft jeder weitere Eintrag',
  // `stellungnahmen.get.ts` (list 142); AV; DA:47-49; the old block: „Das Parlament führt das
  // als freien Text, der auch einzelne Personen nennt; der Monitor zeigt nur die Zahl."
  // A part, not read whole (review, 12.12.2026): the free text names organisations too,
  // and telling them from persons is work not done, not the rule on persons.
  // Recorded from `ANLIEGEN_COUNT_FIRST_GP.statements` on (12.12.2026).
  requested: `wen der Ausschuss um eine gebeten hat, nur als Zahl; das Parlament führt das als freien Text, der auch einzelne Personen nennt; verzeichnet ab der ${ANLIEGEN_COUNT_FIRST_GP.statements}. Gesetzgebungsperiode`,
  // A name the monitor never shows (docs/decisions/legal.md): the source's words, then the rule.
  persons: (what: string) => `${what}; Privatpersonen nennt der Monitor nie`,
  // AV:790-794; DA:64-65; VB §5.3. The old block's last line.
  noLaw: 'keine Quelle verknüpft ein späteres Gesetz mit dem Anliegen',
} as const

/** The EU's two rows. */
const EU: Readonly<Record<'eci' | 'ep-petition', Cells>> = {
  eci: {
    // ECR:9-12, 76-84 (every initiative, JSON, checked against `recordsFound`).
    liste: { source: 'published', monitor: 'all' },
    // ECR:14-24, `ECI_DETAILS_FIELDS` (`members`, `funding` never read); the old block:
    // „Das Register nennt dazu Personen; der Monitor liest diese Angaben nicht." Read whole
    // since 11.12.2026: a limit by the monitor's own rule is no gap (`datenlageCell.ts`).
    // The organisers are natural persons by law (Regulation (EU) 2019/788, Art. 5). Who
    // finances an initiative is no answer to „Wer" (review, 12.12.2026: the words named it).
    wer: { source: 'published', monitor: 'all', text: T.persons('das Register nennt die Personen, die eine Initiative organisieren') },
    // ECR `ECI_COUNT_FIELDS`; EBI:56-61, 156.
    unterstuetzung: { source: 'published', monitor: 'all', text: `insgesamt und aus ${EU_MEMBER_STATE_NAME_DE}` },
    // EBI:19-47; DE „The rail comes from the register's progress".
    verlauf: { source: 'published', monitor: 'all', text: 'Registrierung, Sammlung, Prüfung, Einreichung' },
    // PLE section 4, „Europäische Bürgerinitiative · Stellungnahmen“ (04.12.2026): the register
    // carries none; resolutions of the EP and opinions of the EESC exist (4 and 2 on a named
    // initiative in ten years), and the Cellar joins 4 of the 6 to a document the register names.
    stellungnahmen: { source: 'partial', monitor: 'none', text: 'Entschließungen des Europäischen Parlaments und Stellungnahmen des Wirtschafts- und Sozialausschusses; das Register nennt sie nicht' },
    // ECR `ECI_ANSWER_FIELDS`; EBI:142-152 (Mitteilung, Pressemitteilung, Folgemaßnahmen).
    erledigung: { source: 'published', monitor: 'all', text: 'die Antwort der Kommission mit ihren Dokumenten' },
    // ECR:166 (`FOLLOW_UP`); eu-zyklus.md „Was nicht gezeigt werden kann" 9; DE „no field of
    // the register joins an initiative to a legal act".
    folge: { source: 'partial', monitor: 'all', text: 'ein Link zu Folgemaßnahmen; einen Rechtsakt verknüpft das Register nicht' },
  },
  // PLE §1 „Zugang für Programme": HTTP 403 for every address, `robots.txt` included. Every
  // cell the portal holds is `closed` (maintainer, 04.12.2026), its label „für Programme gesperrt“.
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
    // the type „NOTICE_MEMBERS_PETI“, its open-data API serves none (HTTP 204). The portal turns
    // programs away, so the cell is `closed` (maintainer, 04.12.2026: a blocked cell is never
    // „nicht erhoben“), though whether the portal shows them is not proven.
    stellungnahmen: { source: 'closed', text: 'die offene Schnittstelle des Parlaments führt die Mitteilungen zu Petitionen nicht' },
    // PLE §1 „Quelle": the statuses „Closed", „Not admissible".
    erledigung: { source: 'closed', text: 'der Status „Closed“ oder „Not admissible“' },
    // PLE section 4: no field of the open-data API joins a petition to a legal act; numbers stand
    // only in the titles of a few EP resolutions. The portal turns programs away: `closed`.
    folge: { source: 'closed', text: 'die offene Schnittstelle des Parlaments verknüpft keine Petition mit einem Rechtsakt' },
  },
}

/** The Bund's four kinds. */
const BUND: Readonly<Record<'petition' | 'buergerinitiative' | 'volksbegehren' | 'petition-bundesrat', Cells>> = {
  petition: {
    // `ANLIEGEN_FIRST_LIST_GP`; DA:90-95; list 101, AS:1045-1055. The monitor's limit,
    // not the list's (the survey had `published`).
    liste: { source: 'published', monitor: 'part', text: T.petitionFromGp },
    // AV:317-329 (`presentersFact`); DA:44-47; AS:17-24.
    wer: { source: 'published', monitor: 'all', text: T.presenter },
    unterstuetzung: { source: 'published', monitor: 'all', text: T.electronic },
    verlauf: { source: 'partial', monitor: 'all', text: T.forwarded },
    stellungnahmen: { source: 'published', monitor: 'part', text: T.requested },
    // AT:90-111; AV:797-806; DA:52-57.
    erledigung: { source: 'published', monitor: 'all' },
    folge: { source: 'none', text: T.noLaw },
  },
  buergerinitiative: {
    liste: { source: 'published', monitor: 'part', text: T.petitionFromGp },
    // AS:21-24; AV:14-15, 405; DA:44-46. The old block: „ist eine Privatperson und wird nie genannt".
    wer: { source: 'published', monitor: 'all', text: T.persons('die Erstunterzeichnerin oder der Erstunterzeichner ist eine Privatperson') },
    unterstuetzung: { source: 'published', monitor: 'all', text: T.electronic },
    // As the Petition; a Bürgerinitiative is carried over to the next period (AS:991-995, DA:70-72).
    verlauf: { source: 'partial', monitor: 'all', text: T.forwarded },
    stellungnahmen: { source: 'published', monitor: 'part', text: T.requested },
    // As the Petition: AT:90-111; AV:797-806; DA:52-57.
    erledigung: { source: 'published', monitor: 'all' },
    folge: { source: 'none', text: T.noLaw },
  },
  volksbegehren: {
    // AS:125-146 (`VOLKSBEGEHREN_FIRST_GP`; older than `ANLIEGEN_FIRST_LIST_GP` since
    // 12.12.2026); VB §5.1 (all 85 in list 101); DA „Volksbegehren from GP XXII on".
    liste: { source: 'published', monitor: 'part', text: T.volksbegehrenFromGp },
    // VB §5.2, §5.5, §5.6 („private persons — their republication was not assessed"); AV:400-405.
    wer: { source: 'published', monitor: 'all', text: T.persons('die Bevollmächtigten sind Privatpersonen') },
    // Since 08.12.2026 the total, as the Bundeswahlbehörde found it, from the Beilage the
    // page reads (`volksbegehrenResult`, `docs/research/volksbegehren-eintragung.md`); the
    // days and the split per Land stay at the Bundesministerium für Inneres, linked from the
    // station „Eintragung". VB §5.5 (the BMI publishes them), §5.2.
    unterstuetzung: { source: 'published', monitor: 'part', text: 'die Summe der gültigen Eintragungen aus der Beilage des Nationalrats; den Eintragungszeitraum führt das Bundesministerium für Inneres; im Nationalrat ist keine Unterstützung möglich' },
    // AS:125-132; VB §5.1 („Pre-1996 rows are skeletal"); UPV „Step 0" (15 with one stage,
    // GP X–XVIII; 6 without a plenary step, GP XX–XXI).
    verlauf: { source: 'partial', monitor: 'all', text: `vor der ${VOLKSBEGEHREN_FIRST_GP}. Gesetzgebungsperiode oft nur das Einlangen` },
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
    wer: { source: 'published', monitor: 'all', text: T.presenter },
    // `list143.ts`, `rowIsBundesratParticipation`; UPV open decision 1.
    unterstuetzung: { source: 'published', monitor: 'all' },
    // AS:785-806 (the closed vocabulary, all 42); the figure below.
    verlauf: { source: 'published', monitor: 'all' },
    // AV:220 („Stellungnahmen an den Bundesrat"); UPV open decision 1.
    stellungnahmen: { source: 'published', monitor: 'all' },
    // `anliegen.ts` `anliegenStateOf`; DA:76-86, 149.
    erledigung: { source: 'published', monitor: 'all', text: 'Übermittlung an die Verwaltung, Bericht oder Zurückziehung' },
    // `anliegenSectionGaps` in app/utils/anliegenView.ts (the gap in the committee's step since
    // 06.12.2026; „Was diese Seite nicht zeigt" until then): „Der Verlauf des Parlaments endet
    // mit der Übermittlung."
    folge: { source: 'none', text: 'der Verlauf des Parlaments endet mit der Übermittlung; ein späteres Gesetz verknüpft keine Quelle' },
  },
}

/** The petition to each Landtag (PLE, 15.11.2026; its cells „nicht erhoben“ measured on 04.12.2026, PLE section 4). `folge`: no Land's source read has a field for it. */
const LAENDER: Readonly<Record<AnliegenLand, Cells>> = {
  bgld: {
    // PLE Burgenland; LTR:268-280.
    liste: { source: 'published', monitor: 'none', text: 'eine Ansicht „Petitionen“ je Gesetzgebungsperiode, mit Zahl und Betreff' },
    // PLE section 4, Burgenland (04.12.2026): all 55 pages of GP XXII and XXIII read. Since GP
    // XXII every petition has an address of its own (GP XIX to XXI: none). „von“ is filled on
    // Zahl 1 to 23 and empty from Zahl 24 (09.03.2022) on, with „Enderledigung“ and „Anhang
    // Petition“. Names in „von“ and in the Enderledigung are the Land's, and private.
    wer: { source: 'partial', monitor: 'none', text: 'auf der Seite der Petition, nach dem Tag des Einlangens; seit März 2022 bleibt das Feld leer' },
    // GO Landtag § 34 knows no number; the page has no field.
    unterstuetzung: { source: 'none', text: 'die Geschäftsordnung kennt keine Zahl, die Seite einer Petition kein Feld dafür' },
    verlauf: { source: 'partial', monitor: 'none', text: 'die Seite einer Petition nennt den Tag des Einlangens und den der Behandlung im Ausschuss, keine Zuweisung und keinen Schritt im Landtag' },
    // „Anhänge Endfassung“: the Äußerung of a department under GO Landtag § 34 Abs. 3. PLE
    // section 4: a statement on 44 of 55 pages, 36 as a file of its own (a unit of the
    // Landesregierung on 34), 8 inside the answer letter.
    stellungnahmen: { source: 'published', monitor: 'none', text: 'als Anhang der Petition, meist die Äußerung einer Abteilung des Landes' },
    // The answer letter on 50 of 55 pages; the field „Enderledigung“ on Zahl 1 to 23 only.
    erledigung: { source: 'published', monitor: 'none', text: 'das Antwortschreiben als Anhang, bis März 2022 auch im Feld „Enderledigung“' },
    // PLE section 4: no page links a later item of the Landtag. Two Enderledigungen (Zahl 4 and
    // 9, 2020) transmit a Landtag item (22-37, 22-190) by number, in text; whether it followed
    // the petition is not read.
    folge: { source: 'none', text: 'keine Seite verknüpft eine Petition mit einem späteren Gegenstand des Landtags' },
  },
  ktn: {
    // LTR:244-256 (one PDF per session); PLE „Salzburg, Niederösterreich, Kärnten".
    liste: { source: 'none', text: 'kein Register; eine Petition steht nur im PDF ihrer Sitzung' },
    // K-LTGO § 26 (PLE section 4, Kärnten). Every cell below lives in the session PDFs on
    // www.ktn.gv.at, whose robots.txt excludes programs since at least 04.12.2026: `closed`
    // (maintainer, 04.12.2026: what the monitor may not read is not „veröffentlicht“ for it,
    // and a blocked cell is never „nicht erhoben“). Until the Land answers
    // (`docs/decisions/foundations.md`); the drafts' reader keeps reading the host meanwhile.
    wer: { source: 'closed', text: 'überreicht wird eine Petition von einem Mitglied des Landtages oder der Landesregierung; ob das PDF der Sitzung die Einbringer nennt, ist nicht gelesen' },
    // K-LTGO § 26 Abs. 2: petitions „werden weder verlesen noch in Druck gelegt“: the Land
    // publishes no support, whatever its robots.txt says (maintainer, 04.12.2026).
    unterstuetzung: { source: 'none', text: 'Petitionen werden „weder verlesen noch in Druck gelegt“' },
    // The survey of 15.11.2026 saw the assignment to a committee in one session's PDF.
    verlauf: { source: 'closed', text: 'das PDF einer Sitzung nennt die Zuweisung an einen Ausschuss' },
    stellungnahmen: { source: 'closed', text: 'die PDFs der Sitzungen sind nicht gelesen' },
    erledigung: { source: 'closed', text: 'die PDFs der Sitzungen sind nicht gelesen' },
    folge: { source: 'closed', text: 'die PDFs der Sitzungen sind nicht gelesen' },
  },
  noe: {
    // PLE section 4, Niederösterreich (04.12.2026): 51 items of the type „Eingabe an den Landtag“
    // (EL) since 2015, both hits of a search for „Petition“ among them; every page read, and the
    // 115 older Eingaben of GP XV to XVIII, typed „Sonstiger Verhandlungsgegenstand“.
    liste: { source: 'published', monitor: 'none', text: 'als „Eingabe an den Landtag“ im Register des Landtags' },
    // Of the 51 titles: 25 Gemeinden, 12 natural persons by name, 12 associations and
    // initiatives, a party branch and a works council.
    wer: { source: 'published', monitor: 'none', text: 'am Ende des Titels' },
    unterstuetzung: { source: 'none', text: 'die Geschäftsordnung kennt keine Zahl, die Seite einer Eingabe kein Feld dafür' },
    // The item's „Historie“: Einbringung, Zuweisung an <Ausschuss>, Behandlung im Ausschuss.
    verlauf: { source: 'published', monitor: 'none', text: 'Einbringung, Zuweisung an einen Ausschuss und Behandlung, je mit Datum' },
    // PLE section 4: every document on the 51 pages, and on the 115 older ones, is the
    // petitioner's own.
    stellungnahmen: { source: 'none', text: 'die Geschäftsordnung sieht keine vor, und keine der 51 Eingaben trägt eine' },
    // „erledigt durch Brief an den Verein …, kein Antrag an den Landtag“; the letter is not attached.
    erledigung: { source: 'partial', monitor: 'none', text: 'der Verlauf nennt, wie die Behandlung endete, etwa mit einem Brief; den Brief selbst nicht' },
    // PLE section 4: all 49 closed items end „erledigt durch Brief an …, kein Antrag an den
    // Landtag“; none links another item. The register can link one: ten Eingaben of 2001
    // closed „durch Ltg.-854/P-8/1-2001“, a motion with a draft law passed that month.
    folge: { source: 'none', text: 'jede der 49 erledigten Eingaben endet mit einem Brief und „kein Antrag an den Landtag“' },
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
    // names a threshold, for Anträge). The text says that no number is foreseen, since „nicht
    // veröffentlicht“ alone reads as if the Land withheld one.
    unterstuetzung: { source: 'none', text: 'eine Zahl sieht das Landesrecht nicht vor, und die Seite einer Petition hat kein Feld dafür' },
    // The page (`InternetLtgBeilagenAnzeige.jsp`, not the drafts' `…2020.jsp`) names no step; the
    // answer's text names the committee's sessions.
    verlauf: { source: 'partial', monitor: 'none', text: 'die Seite einer Petition nennt keinen Schritt; die Sitzungen des Ausschusses stehen in der Beantwortung' },
    // § 59 Abs. 1 Z 2 LGO. PLE section 4, all 270 answers of GP XXIX (04.12.2026): 161 pages carry
    // their letter, from May 2023 on; 109 (2022 to early 2023) carry the subject alone. 133 of the
    // 161 attach a member's statement.
    stellungnahmen: { source: 'partial', monitor: 'none', text: 'die des zuständigen Mitglieds der Landesregierung, als Beilage der Beantwortung; seit Mai 2023, die Beantwortungen davor stehen ohne Schreiben im System' },
    // PLE section 4: each page names the other („Bezüge auf andere Landtagsbeilagen“), and 268 of
    // 270 answers carry their petition's number plus 5000.
    // PLE section 4: every published letter names the committee's sessions, the vote and the
    // outcome; the 109 answers before May 2023 carry no letter.
    erledigung: { source: 'partial', monitor: 'none', text: 'als eigene Beantwortung, mit der Petition verknüpft; das Schreiben seit Mai 2023, davor nur der Betreff' },
    // PLE section 4: the Bezüge join only answer and petition. In the text, 3 of 161 letters name a
    // law that takes up the concern (Beilagen 26073/2024, 26253/2026, 26273/2026); 4 name an
    // earlier motion, rejected.
    folge: { source: 'partial', monitor: 'none', text: 'dreimal nennt eine Beantwortung ein Gesetz, das dem Anliegen entspricht, als Text; verknüpft ist keines' },
  },
  sbg: {
    // PLE section 3, „Salzburg veröffentlicht Eingaben": § 83a
    // Landtags-Geschäftsordnungsgesetz (RIS LSB40029282, in force since 04.04.2015) has the
    // Land publish submissions to the Landtag on its website, and its petition portal
    // heads a page „Liste aller Petitionen" (read once on 04.12.2026, from a saved copy: 25
    // petitions since November 2017, each with date, title, the number of electronic
    // supports and a status). The Landtag's register has no type for them (LTR:359-375),
    // which the row's summary says.
    // The portal and the Landtag's register (LPI) live on service.salzburg.gv.at, whose
    // robots.txt answered 503 three times on 04.12.2026; RFC 9309 reads that as excluding
    // everything. Every cell from them is `closed` since (maintainer, 04.12.2026: what the
    // monitor may not read is not „veröffentlicht“ for it), `published` again once the file
    // answers and allows them; the drafts' reader on /pub/ keeps reading meanwhile
    // (`docs/decisions/foundations.md`).
    liste: { source: 'closed', text: 'eine „Liste aller Petitionen“ auf der Internetseite des Landes, mit Datum, Titel und Status' },
    // The list's columns name no one; the page of a petition stands on the same portal.
    wer: { source: 'closed', text: 'die Liste nennt es nicht; die Seite einer Petition steht auf demselben Portal' },
    // The list's column „elektronische Unterstützungen".
    unterstuetzung: { source: 'closed', text: 'die Liste nennt die Zahl der elektronischen Unterstützungen' },
    verlauf: { source: 'closed', text: 'die Liste nennt nur einen Status; die Seite einer Petition steht auf demselben Portal' },
    // PLE section 4, Salzburg: §§ 83, 83a, 46 and 50 of the Landtags-Geschäftsordnungsgesetz
    // provide none.
    stellungnahmen: { source: 'closed', text: 'das Landtags-Geschäftsordnungsgesetz sieht keine vor' },
    // The list's column „Status": „Offen" once, „Erledigt" 24 times. That a treatment
    // ended is published; how, the list does not say. PLE section 4: the committee reports to
    // the Landtag (§ 83 Abs. 3) in a numbered Beilage, found only through the register.
    erledigung: { source: 'closed', text: 'die Liste nennt „Offen“ oder „Erledigt“; der Ausschuss berichtet dem Landtag in einer Beilage, die das Register des Landtags führt' },
    folge: { source: 'closed', text: 'die Liste hat kein Feld dafür' },
  },
  stmk: {
    // PLE Steiermark; DF „Upstream blocks are respected". Whether the platform lists
    // petitions is not proven (LTR:204-211). PLE section 4, Steiermark (04.12.2026): the
    // Landtag describes the platform only for filing and supporting; no duty to publish a list
    // was found in the law. The platform puts up a CAPTCHA: its cells (list, filer, support)
    // are `closed` (maintainer, 04.12.2026: a blocked cell is never „nicht erhoben“). The
    // Landtag's document system has not answered since 25.11.2026 (the drafts' row gap,
    // `DATENLAGE_ROW_GAPS`); a temporary outage, no block (maintainer, 04.12.2026). The cells
    // that rest on it say what the Landtag writes it holds, as the drafts' cells of the same
    // system do, and the row's gap sentence says that nobody could look.
    liste: { source: 'closed', text: 'die Petitionsplattform verlangt eine Sicherheitsprüfung gegen automatisierte Zugriffe; ob sie Petitionen auflistet, sagt der Landtag nicht' },
    wer: { source: 'closed', text: 'die Petitionsplattform verlangt eine Sicherheitsprüfung gegen automatisierte Zugriffe' },
    // The Landtag's page: support is possible until the petition is filed.
    unterstuetzung: { source: 'closed', text: 'unterstützt wird bis zur Einbringung, auf Papier oder auf der Plattform; ob sie eine Zahl zeigt, ist nicht gelesen' },
    // The Landtag's page: „Die Beratungen des Petitionsausschusses sind nicht öffentlich.“
    verlauf: { source: 'none', text: 'die Beratungen des Petitionsausschusses sind nicht öffentlich; über den Stand wird nur verständigt, wer die Petition eingebracht hat' },
    stellungnahmen: { source: 'partial', monitor: 'none', text: 'die Beratungen des Ausschusses sind nicht öffentlich; seine Berichte stehen im Dokumentensystem des Landtags' },
    // GeoLT § 32 Abs. 4 (a written answer; a yearly report to the Landtag); LTR:49, 204. The
    // report stands in the Landtag's document system.
    erledigung: { source: 'partial', monitor: 'none', text: 'der Ausschuss beantwortet eine Petition schriftlich; dem Landtag berichtet er jährlich, im Dokumentensystem des Landtags' },
    folge: { source: 'partial', monitor: 'none', text: 'die Berichte des Ausschusses an den Landtag stehen im Dokumentensystem' },
  },
  t: {
    // PLE Tirol („Petitionsübersicht" on the Landtagsevidenz); LTR:120-152; DF (a source whose
    // `robots.txt` excludes everything is asked before it is built).
    liste: { source: 'closed', text: 'die Landtagsevidenz führt eine Petitionsübersicht; der Landtag lässt Programme sie nicht lesen' },
    // PLE section 4, Tirol (04.12.2026): the overview read once, its first 25 of 221 rows. What
    // the monitor may not read is not „veröffentlicht“ for it (maintainer, 04.12.2026): the cells
    // from the overview are „für Programme gesperrt“ until the Landtagsdirektion answers
    // (`docs/decisions/ui.md`). It answered no on 15.12.2026: the Landtag does not let programs
    // read the Landtagsevidenz, the overview included, so they stay so.
    // Eingebracht von, Stellungnahmen and Folge would come from a petition's page in the same
    // Landtagsevidenz: `closed` too (maintainer, 04.12.2026: a blocked cell is never „nicht
    // erhoben“).
    wer: { source: 'closed', text: 'die Übersicht nennt es nicht; die Seite einer Petition steht in derselben Landtagsevidenz' },
    // „Anzahl Zustimmungen“, the total including people not named.
    unterstuetzung: { source: 'closed', text: 'die Übersicht nennt die Zahl der elektronischen Zustimmungen' },
    // „Zustimmung von“, „Zustimmung bis“, „Aktueller Status“.
    verlauf: { source: 'closed', text: 'die Übersicht nennt die Frist der Zustimmung und den Stand' },
    // The status „Stellungnahme zur Petition“ on 3 of 25 rows; the petition's page is not read.
    stellungnahmen: { source: 'closed', text: 'der Stand „Stellungnahme zur Petition“ kommt vor; was er heißt, sagt die Seite einer Petition in derselben Landtagsevidenz' },
    // „Kenntnisnahme Ausschuss - enderledigt“ 17, „Weitere Bearbeitung durch ein Regierungsmitglied“ 3,
    // „keine Angelegenheit im Wirkungsbereiches des Landes“ 2 (GO 2015 § 65 Abs. 5).
    erledigung: { source: 'closed', text: 'der Stand nennt die Art der Erledigung, etwa „Kenntnisnahme Ausschuss“' },
    // GO 2015 § 65 Abs. 5 lit. e: the committee may file a motion of its own; no row of the
    // overview's first page carries that status.
    folge: { source: 'closed', text: 'der Ausschuss kann einen eigenen Antrag stellen; auf der ersten Seite der Übersicht trägt keine Petition diesen Stand' },
  },
  vbg: {
    // PLE Vorarlberg („Quelle": the field type „Petition").
    liste: { source: 'published', monitor: 'none', text: 'Typ „Petition“ im Landtagsinformationssystem' },
    // PLE section 4, Vorarlberg (04.12.2026), all 86 pages read: „Person(en)“ holds one name on
    // 50, every page from 2016 to 2024 and none before; held against the Landtag's members, 2 of
    // the 50 are members at the time, 48 are not. The page never says the person's role.
    wer: { source: 'partial', monitor: 'none', text: 'seit 2016 nennt die Seite einer Petition eine Person, fast nie ein Mitglied des Landtags; in welcher Rolle, sagt sie nicht' },
    // No field, no number in 86 titles; GO § 13 speaks only of „Unterzeichner“.
    unterstuetzung: { source: 'none', text: 'die Geschäftsordnung kennt keine Zahl, die Seite einer Petition kein Feld dafür' },
    // PLE Vorarlberg „Einzelseite": title, period, type, „Eingelangt in der Landtagsdirektion"
    // with a date; no assignment, no treatment, no status. The monitor's answer is „liest es
    // nicht“: in a first reader's test (04.12.2026) a mark that said „und der Monitor liest es"
    // read as if the monitor read something here; it reads no Land's petitions.
    // PLE section 4: a second page (2020) also names the „Anhörung des erweiterten Präsidiums“
    // (GO § 13 Abs. 3). All 86 pages read (04.12.2026): the hearing on 44 of the 53 pages since
    // 2017 and on 1 before.
    verlauf: { source: 'partial', monitor: 'none', text: 'die Seite einer Petition nennt den Tag des Einlangens, seit 2017 meist auch den der Anhörung des erweiterten Präsidiums; keinen Status' },
    // PLE section 4: no page of the 86 carries one; the Landesregierung gives them (the
    // Rechenschaftsbericht 2025: five coordinated). The one letter of the Land on a petition
    // published anywhere, a „Beantwortung“ of 2012, is a scan annexed to an Anfragebeantwortung
    // of 2018.
    stellungnahmen: { source: 'none', text: 'die Landesregierung gibt welche ab; keine der 86 Seiten trägt eine' },
    // GO § 13 Abs. 4: a letter. PLE section 4: no page names an outcome but one of 1980
    // („Angenommen“); no answer among the 99 other documents; the 33 protocols report none.
    erledigung: { source: 'none', text: 'der Präsident teilt die Behandlung brieflich mit; keine der 86 Seiten nennt, wie sie endete' },
    // PLE section 4: no petition page is linked to another document, either way. Eight motions
    // take up a petition in their text, two of them adopted.
    folge: { source: 'none', text: 'keine Seite ist mit einem anderen Dokument verknüpft; Anträge nennen eine Petition nur im Text' },
  },
}

/** A row of the table with marks: an EU or Bund instrument, or a Land. */
type AnliegenRowKey = keyof typeof EU | keyof typeof BUND | AnliegenLand

/** The Länder's summaries open with the gap sentence Wien's row carries (`DATENLAGE_ANLIEGEN_WIEN`): whose gap it is, the monitor's. */
const LANDTAG_NOT_FOLLOWED = gapDe('outOfScope', 'Petitionen an den Landtag.')

/**
 * The petition to the European Parliament, said once (10.12.2026): its
 * row's summary here, and the gap sentence under the Citizens' Initiatives
 * on the EU's Anliegen page (`/eu/anliegen`), which links the portal
 * between `linked` and `reason`.
 */
export const EP_PETITION_DE = {
  object: 'Petitionen an das Europäische Parlament.',
  linked: 'Der Monitor verlinkt das Petitionsportal des Europäischen Parlaments',
  reason: 'Es bietet keine Schnittstelle und weist automatische Abfragen ab.',
} as const

/** Each row's summary (the survey's §3). The Länder's without the Landtag's adjective: the row names the Land. */
const SUMMARY: Readonly<Record<AnliegenRowKey, string>> = {
  eci: `Der Monitor folgt jeder Europäischen Bürgerinitiative von der Registrierung bis zur Antwort der Kommission, mit den Unterstützungen insgesamt und aus ${EU_MEMBER_STATE_NAME_DE}. Quelle ist das Register der Europäischen Bürgerinitiative.`,
  'ep-petition': `${EP_PETITION_DE.linked}. ${EP_PETITION_DE.reason}`,
  petition: 'Der Monitor folgt Petitionen an den Nationalrat auf eigenen Seiten, solange der Nationalrat sie behandelt. Quellen sind die Liste der Gegenstände des Parlaments mit dem Verlauf jedes Gegenstands und die Liste der Beteiligungen mit den Zahlen der Unterstützungen und Stellungnahmen.',
  buergerinitiative: 'Der Monitor folgt parlamentarischen Bürgerinitiativen auf eigenen Seiten, solange der Nationalrat sie behandelt. Quellen wie bei der Petition an den Nationalrat.',
  volksbegehren: `Der Monitor folgt Volksbegehren ab der ${VOLKSBEGEHREN_FIRST_GP}. Gesetzgebungsperiode, für ihre Zeit im Nationalrat. Quellen wie bei der Petition an den Nationalrat; Unterstützung und Eintragung davor liegen beim Bundesministerium für Inneres.`,
  'petition-bundesrat': 'Der Monitor folgt Petitionen an den Bundesrat auf eigenen Seiten, solange der Bundesrat sie behandelt. Quellen wie bei der Petition an den Nationalrat.',
  bgld: `${LANDTAG_NOT_FOLLOWED} Der Landtag führt sie in einer Ansicht je Gesetzgebungsperiode.`,
  ktn: `${LANDTAG_NOT_FOLLOWED} Der Landtag hat kein Register; eine Petition steht im PDF der Sitzung, in der sie einlangt. Die Seiten des Landes schließen Programme in ihrer robots.txt aus.`,
  noe: `${LANDTAG_NOT_FOLLOWED} Das Register des Landtags führt sie als „Eingabe an den Landtag“, mit ihrem Verlauf.`,
  ooe: `${LANDTAG_NOT_FOLLOWED} Das Landtagsinformationssystem führt sie und ihre Beantwortungen je als eigenen Typ.`,
  sbg: `${LANDTAG_NOT_FOLLOWED} Das Register des Landtags hat keinen Typ für sie; das Land führt sie auf seiner Internetseite in einer „Liste aller Petitionen“. Beide liegen auf einem Server, dessen robots.txt am 04.12.2026 nur mit Fehlern antwortete; bis sie antwortet, gelten sie als für Programme gesperrt.`,
  stmk: `${LANDTAG_NOT_FOLLOWED} Die Petitionsplattform verlangt eine Sicherheitsprüfung gegen automatisierte Zugriffe.`,
  t: `${LANDTAG_NOT_FOLLOWED} Der Landtag lässt Programme seine Landtagsevidenz nicht lesen, auch nicht ihre Petitionsübersicht.`,
  vbg: `${LANDTAG_NOT_FOLLOWED} Das Landtagsinformationssystem führt sie mit dem Tag des Einlangens.`,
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

/**
 * A gap sentence for a row as a whole, under its summary in an opened row,
 * as the drafts' row of the same source has one (`DATENLAGE_ROW_GAPS`): the
 * Steiermark's document system, which holds the committee's reports, has
 * not answered since 25.11.2026.
 */
export const DATENLAGE_ANLIEGEN_ROW_GAPS: Partial<Record<AnliegenRowKey, string>> = {
  stmk: gapDe('unavailable', 'das Dokumentensystem des Landtags, seit 25.11.2026. Was es zu Petitionen führt, ist deshalb nicht gelesen.'),
}

/**
 * A row's source pages (05.12.2026), where `quellenAdressen.ts` holds one
 * for exactly that source, the same objects `/wege` links at its rows: the
 * register of the European Citizens' Initiative, the European Parliament's
 * petitions portal, and Parliament's page for Petitionen and
 * Bürgerinitiativen, which covers both houses. None for the Volksbegehren:
 * the code holds no page of Parliament's for them, and the ministry's page
 * `/wege` links is about Volksabstimmung and Volksbefragung. None for the
 * Länder: no Landtag's petition page is held.
 */
const SOURCES: Partial<Record<AnliegenRowKey, readonly SourceAddress[]>> = {
  eci: [EU_ADDRESSES.eci],
  'ep-petition': [EP_PETITIONEN],
  petition: [PARLAMENT_PETITIONEN],
  buergerinitiative: [PARLAMENT_PETITIONEN],
  'petition-bundesrat': [PARLAMENT_PETITIONEN],
}

function row(key: AnliegenRowKey, name: string, slug: string, cells: Cells): DatenlageSheetRow {
  const gap = DATENLAGE_ANLIEGEN_ROW_GAPS[key]
  const sources = SOURCES[key]
  return { key, id: `anliegen-${slug}`, name, rowName: name, summary: SUMMARY[key], ...(gap ? { gap } : {}), cells, ...(sources ? { sources } : {}), links: datenlageAnliegenLinks(key) }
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
