/**
 * Volksrechte der Länder (04.12.2026): how people in each Land can demand a
 * law themselves or vote on one — the Volksbegehren (Oberösterreich: the
 * Bürgerinnen- und Bürger-Initiative), the Volksabstimmung on a
 * Gesetzesbeschluss and the Volksbefragung. A section of `/rechtslage`,
 * maintainer's decision (`docs/research/volksrechte-laender.md`, B2): one
 * table (`RechtslageTable`), its columns in two groups, one per question a
 * reader has, the Länder in the alphabet's order, no grade; the differences
 * show by themselves. Two tables and a list of bases under them until the
 * page was widened the same day (04.12.2026): the bases open with a row now,
 * as on the table „Begutachtung".
 *
 * EVERY CELL IS READ AT ITS SOURCE, on 04.12.2026 in the RIS: the
 * Landesverfassung (Wien: the Wiener Stadtverfassung) for who may demand
 * what and what follows, the Ausführungsgesetz for how one signs and where
 * the result is published. The memo of 14.11.2026
 * (`wege-zu-einer-rechtsnorm.md`, „Volksbegehren, Volksabstimmung,
 * Volksbefragung") was the starting point; this reading added Burgenland's
 * Volksbegehren of Gemeinden (Art. 30 Abs. 1 Z 2, 3), the third of
 * Kärnten's Landtag that may demand a Volksbefragung (Art. 43 Abs. 2 Z 2),
 * Steiermark's year for the Landtag (Art. 69 Abs. 3) and Salzburg's
 * Volksbefragung on demand of 10.000 (Volksbefragungsgesetz § 3 Abs. 1).
 *
 * „In der Landesverfassung nicht geregelt" is the page's phrase for a
 * provision that is silent (`rechtslage.ts`): there, that nothing follows
 * from the Landtag's refusal. „Im Gesetz nicht geregelt" says the same of
 * the Ausführungsgesetz (Wien's names no publication). Thresholds stand as
 * the law states them, a share or a number: a share turned into a number
 * changes with every election.
 *
 * THE BUND AND SHORT ANSWERS (maintainer, 04.12.2026, the same day):
 * the Bund is the first row, as in „Begutachtung", read in the B-VG and the
 * Volksbegehrengesetz 2018; the section is „Volksrechte" since. Each cell
 * shows a short answer (`short`: a number or a word, an „oder" on a second
 * line), the full wording (`begehren`, `abstimmen`) opens with the row. The
 * Länder's official gazettes are one word, „Amtsblatt", by their own law:
 * the Kärntner Landeszeitung is „das Amts- und Informationsblatt des Landes
 * Kärnten" (K-KMG), the Amtliche Linzer Zeitung the „Amts- und
 * Informationsblatt für Oberösterreich" (Oö. Verlautbarungsgesetz 2015);
 * Burgenland's and Vorarlberg's carry the word in their name, and the
 * Salzburger Landes-Zeitung is the Landesregierung's organ for
 * announcements (Landes-Verlautbarungsgesetz). The opened row names each.
 *
 * The monitor follows the Bund's Volksbegehren, Petitionen and
 * Bürgerinitiativen in Parliament (`/bund/anliegen`) and none of the Länder's
 * procedures (`docs/decisions/routes.md`); the section says both.
 *
 * Copy in German, out of the page's logic. Pure module.
 */
import type { LandCode } from '../types'
import { LAND_CODES, LAND_NAME, LAND_SLUG } from './laender'
import { BUND_ANLIEGEN_PATH, WEGE_PATH } from './levelPaths'
import { NOT_IN_CONSTITUTION, SHORT_NOT_REGULATED, rechtslageOpenLine, type LawText, type RechtslageCellMark, type RechtslageLegendLine, type RechtslageTableColumn, type RechtslageTableRow } from './rechtslage'

/** The day every cell below was read at its source. */
export const VOLKSRECHTE_READ_ON = '2026-12-04'

export const VOLKSRECHTE_DE = {
  // „Volksrechte der Länder" until the Bund became a row (04.12.2026).
  heading: 'Volksrechte',
  /** The intro in parts, its link between them. */
  intro: [
    { text: 'Wie Menschen selbst ein Gesetz verlangen oder über eines abstimmen können. Der Monitor verfolgt die Volksbegehren, Petitionen und Bürgerinitiativen des Bundes unter ' },
    { text: 'Anliegen', to: BUND_ANLIEGEN_PATH },
    { text: '.' },
  ],
  /**
   * What the monitor leaves out, as a gap with its lead word („Nicht im
   * Monitor", `GapNote`), the reason one link away. Part of the intro's
   * sentence until the branch's review (04.12.2026, maintainer): a gap
   * folded into a sentence about what is followed carried no lead word.
   * Below the table since 07.12.2026 (maintainer), above it until then.
   */
  notFollowed: { text: 'die Verfahren der Länder; warum, steht unter ', link: { text: 'Wege', to: WEGE_PATH }, after: '.' },
  /**
   * The table's legend (04.12.2026, a paragraph above the table until the
   * same day), in the form of „Begutachtung"'s: „nicht geregelt", the
   * table's one mark. The numbers and „nur Landtag" explain themselves under
   * their columns' names, so their entries went the same day (maintainer);
   * they and the other answers are no scale and stay words.
   */
  legend: [
    rechtslageOpenLine('Die Verfassung oder das Gesetz, das sie ausführt, sagt nichts dazu.'),
  ] satisfies RechtslageLegendLine[],
  caption: 'Volksrechte je Bund und Land: wie viele Wahlberechtigte ein Volksbegehren braucht, wie man unterschreibt, was folgt, wenn das Parlament nicht folgt, wo das Ergebnis steht, und wer eine Volksabstimmung oder eine Volksbefragung verlangen kann',
  rowHeader: 'Bund oder Land',
  /** The link from a row's detail to the same Land in „Begutachtung", and the Bund's to its Anliegen. */
  otherTable: 'Begutachtung',
  anliegen: { label: 'Volksbegehren, Petitionen und Bürgerinitiativen im Parlament', to: BUND_ANLIEGEN_PATH },
  begehren: 'Ein Gesetz verlangen',
  abstimmen: 'Über ein Gesetz abstimmen',
  basisHeading: 'Grundlagen',
} as const

export type BegehrenColumn = 'wer' | 'unterschreiben' | 'folge' | 'ergebnis'
export type AbstimmenColumn = 'volksabstimmung' | 'volksbefragung'

/**
 * `label` heads the column, `detail` names the full answer in the opened row.
 * A soft hyphen (`\u00AD`) marks a compound's joint, where a narrow column
 * breaks it („Volks-abstimmung“, never „Volksabstim-mung“).
 */
export const BEGEHREN_COLUMNS: readonly { key: BegehrenColumn; label: string; detail: string }[] = [
  { key: 'wer', label: 'Wahl\u00ADberechtigte nötig', detail: 'Wer es stellen kann' },
  { key: 'unterschreiben', label: 'Unterschreiben', detail: 'Unterschreiben' },
  // „Landtag" until the Bund became a row: a Landtag is the Land's parliament.
  { key: 'folge', label: 'Wenn das Parlament nicht folgt', detail: 'Wenn das Parlament nicht folgt' },
  { key: 'ergebnis', label: 'Ergebnis steht', detail: 'Wo das Ergebnis steht' },
]

export const ABSTIMMEN_COLUMNS: readonly { key: AbstimmenColumn; label: string; detail: string }[] = [
  // „über einen Gesetzesbeschluss" until the two tables became one (04.12.2026): the group's bar
  // „Über ein Gesetz abstimmen" says it now, and the long name squeezed the column.
  { key: 'volksabstimmung', label: 'Volks\u00ADabstimmung verlangen', detail: 'Volksabstimmung über einen Gesetzesbeschluss, auf Verlangen von' },
  { key: 'volksbefragung', label: 'Volks\u00ADbefragung verlangen', detail: 'Volksbefragung, auf Verlangen von' },
]

/** „Nicht geregelt", dotted in the table's layout; every other answer stays a word. */
export const VOLKSRECHTE_MARKS: Readonly<Record<string, RechtslageCellMark>> = {
  [SHORT_NOT_REGULATED]: { mark: 'open' },
}

/** The table's columns, in their two groups. */
export type VolksrechteColumn = BegehrenColumn | AbstimmenColumn

export const VOLKSRECHTE_COLUMNS: readonly (RechtslageTableColumn<VolksrechteColumn> & { detail: string; group: string })[] = [
  ...BEGEHREN_COLUMNS.map((c) => ({ ...c, group: VOLKSRECHTE_DE.begehren })),
  ...ABSTIMMEN_COLUMNS.map((c) => ({ ...c, group: VOLKSRECHTE_DE.abstimmen })),
]

export interface VolksrechteLand {
  land: LandCode | 'bund'
  name: string
  /** The table's short answers (04.12.2026): a number or a word, an „oder" after a line break. */
  short: Record<VolksrechteColumn, string>
  /** The instrument's own name where it is no „Volksbegehren". */
  instrument?: string
  begehren: Record<BegehrenColumn, string>
  abstimmen: Record<AbstimmenColumn, string>
  basis: readonly LawText[]
}

const ONLY_LANDTAG = 'nur auf Beschluss des Landtags'
const PAPER_GEMEINDE = 'auf Papier, mit Bestätigung der Gemeinde'
const ONLINE = 'online mit ID Austria oder bei der Gemeinde'

/** The whole text of a Land's law in the RIS, as of the day it is opened. */
const law = (abfrage: string, nr: string, label: string): LawText => ({
  label,
  href: `https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=${abfrage}&Gesetzesnummer=${nr}`,
})

/** One string with the table's mark and grey (`VOLKSRECHTE_MARKS`, `RECHTSLAGE_MUTED`), so a rewording cannot part them. */
const NG = SHORT_NOT_REGULATED
const sh = (wer: string, unterschreiben: string, folge: string, ergebnis: string, volksabstimmung: string, volksbefragung: string): Record<VolksrechteColumn, string> =>
  ({ wer, unterschreiben, folge, ergebnis, volksabstimmung, volksbefragung })

/**
 * The Bund (04.12.2026): B-VG Art. 41 Abs. 2 (100 000 or a sixth in three
 * Länder; electronic support may be provided by law), Art. 43 (a
 * Volksabstimmung on the Nationalrat's decision or the demand of the
 * majority of its members), Art. 44 Abs. 3 (on a change of the
 * constitution), Art. 49b (a Volksbefragung on the Nationalrat's decision);
 * Volksbegehrengesetz 2018 §§ 6, 9, 11 (online with the electronic proof of
 * identity of § 4 E-GovG, or at a Gemeinde), § 14 Abs. 3 (the result „auf
 * der Amtstafel des Bundesministeriums für Inneres sowie im Internet").
 */
export const VOLKSRECHTE_BUND: VolksrechteLand = {
  land: 'bund',
  name: 'Bund',
  short: sh('100.000\noder ⅙ in drei Ländern', 'online', NG, 'Amtstafel, Internet', 'Nationalrat oder Bundesrat', 'nur Nationalrat'),
  begehren: {
    wer: '100.000 Wahlberechtigte oder je ein Sechstel der Wahlberechtigten dreier Länder',
    unterschreiben: 'online mit ID Austria oder bei einer Gemeinde',
    folge: 'in der Bundesverfassung nicht geregelt',
    ergebnis: 'Amtstafel des Innenministeriums und Internet',
  },
  abstimmen: {
    volksabstimmung: 'nur auf Beschluss des Nationalrats oder Verlangen der Mehrheit seiner Mitglieder; eine Gesamtänderung der Bundesverfassung immer, eine Teiländerung auf Verlangen eines Drittels des Nationalrats oder des Bundesrates',
    volksbefragung: 'nur auf Beschluss des Nationalrats',
  },
  basis: [
    { label: 'Art. 41, 43, 44 und 49b B-VG', href: 'https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10000138' },
    { label: 'Volksbegehrengesetz 2018', href: 'https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=20009719' },
    { label: 'Volksabstimmungsgesetz 1972', href: 'https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10000530' },
    { label: 'Volksbefragungsgesetz 1989', href: 'https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10001008' },
  ],
}

const LAND: Record<LandCode, Omit<VolksrechteLand, 'land' | 'name'>> = {
  bgld: {
    short: sh('6.000\noder 10 Gemeinden', 'Papier', NG, 'Amtsblatt', '12.000', '6.000'),
    begehren: {
      // L-VG Art. 30 Abs. 1 Z 1–3.
      wer: '6.000 Wahlberechtigte, 10 Gemeinden einstimmig oder 18 Gemeinden',
      // Volksbegehrensgesetz § 4 Abs. 1, 2 (Antragslisten, Bestätigung der Gemeinde); § 6 (Eintragungslisten).
      unterschreiben: PAPER_GEMEINDE,
      folge: NOT_IN_CONSTITUTION,
      // Volksbegehrensgesetz § 19 Abs. 2, 3: „im Landesamtsblatt zu verlautbaren".
      ergebnis: 'Amtsblatt: Landesamtsblatt',
    },
    abstimmen: {
      // L-VG Art. 33 Abs. 1; Art. 67 Abs. 2.
      volksabstimmung: '12.000 Wahlberechtigten',
      volksbefragung: '6.000 Wahlberechtigten',
    },
    basis: [law('LrBgld', '10000141', 'Art. 30, 33 und 67 L-VG'), law('LrBgld', '10000147', 'Burgenländisches Volksbegehrensgesetz')],
  },
  ktn: {
    short: sh('7.500', 'online', NG, 'Amtsblatt', 'nur Landtag', '7.500'),
    begehren: {
      // K-LVG Art. 31 Abs. 2.
      wer: '7.500 Wahlberechtigte',
      // K-VbegG 2023 § 6 (online, § 4 E-GovG), § 8 Abs. 4, § 9 (Gemeinde).
      unterschreiben: ONLINE,
      folge: NOT_IN_CONSTITUTION,
      // K-VbegG 2023 § 15 Abs. 3: „in der Kärntner Landeszeitung und auf der Homepage des Landes Kärnten".
      ergebnis: 'Amtsblatt: Kärntner Landeszeitung, auf der Homepage des Landes',
    },
    abstimmen: {
      // K-LVG Art. 34 Abs. 1; Art. 43 Abs. 2.
      volksabstimmung: ONLY_LANDTAG,
      volksbefragung: '7.500 Wahlberechtigten oder einem Drittel der Abgeordneten',
    },
    basis: [law('LrK', '10000208', 'Art. 31, 34 und 43 K-LVG'), law('LrK', '20000574', 'Kärntner Volksbegehrensgesetz 2023')],
  },
  noe: {
    short: sh('25.000\noder 50 Gemeinden', 'online', 'Volks\u00ADbefragung\nüber 10 %', 'Amtstafel, Internet', '25.000\noder 50 Gemeinden', '25.000\noder 50 Gemeinden'),
    begehren: {
      // NÖ LV Art. 26 Abs. 2.
      wer: '25.000 Wahlberechtigte oder 50 Gemeinden',
      // NÖ VVVG § 9 (online), § 10 Abs. 8, § 12 Abs. 1 (Gemeinde); NÖ LV Art. 26 Abs. 4.
      unterschreiben: ONLINE,
      // NÖ LV Art. 47a Abs. 3: „von mehr als 10 %", and the Volksbefragung only where the
      // Bevollmächtigte demands it within four weeks of the year's end. Read again in the RIS
      // on 05.12.2026: the row said „ab 10 %" until then, and left the demand out.
      folge: 'über 10 % Unterstützung: eine Volksbefragung, wenn der Landtag ihm binnen eines Jahres nicht wenigstens den Grundsätzen nach Rechnung trägt und die oder der Bevollmächtigte sie verlangt',
      // NÖ VVVG § 19 Abs. 3: „auf der Amtstafel des Amtes der NÖ Landesregierung und auf der Homepage des Landes NÖ" (read again 04.12.2026 in the review).
      ergebnis: 'Amtstafel und Homepage des Landes',
    },
    abstimmen: {
      // NÖ LV Art. 27 Abs. 1; Art. 47a Abs. 2.
      volksabstimmung: '25.000 Wahlberechtigten oder 50 Gemeinden, binnen sechs Wochen',
      volksbefragung: '25.000 Wahlberechtigten oder 50 Gemeinden',
    },
    basis: [law('LrNO', '20000038', 'Art. 26, 27 und 47a NÖ LV'), law('LrNO', '20001187', 'NÖ Volksbegehrens-, Volksabstimmungs- und Volksbefragungsgesetz')],
  },
  ooe: {
    short: sh('2 %', 'Papier', 'Befragung\nab 4 %', 'Amtsblatt', 'nur Landtag', 'nach einer Initiative'),
    instrument: 'Bürgerinnen- und Bürger-Initiative',
    begehren: {
      // Oö. L-VG Art. 59 Abs. 3.
      wer: '2 % der Wahlberechtigten',
      // Bürgerinnen- und Bürgerrechtegesetz §§ 4–6: Unterstützungslisten, Wahlrechtsbestätigung, Eintragung beim Gemeindeamt.
      unterschreiben: 'auf Papier, im Gemeindeamt oder mit Bestätigung der Gemeinde',
      // Oö. L-VG Art. 59 Abs. 5–7. Abs. 5 read again in the RIS on 05.12.2026 („von mindestens
      // 4 %"): the Befragung follows only where Landtag or Landesregierung pass nothing that
      // meets the Initiative within six months and the zustellungsbevollmächtigte Person
      // demands it within four weeks; the row named neither condition until then.
      folge: 'ab 4 %: eine Befragung, wenn Landtag oder Landesregierung binnen sechs Monaten nichts beschließen, das der Initiative wenigstens den Grundsätzen nach entspricht, und die zustellungsbevollmächtigte Person sie verlangt; fällt sie für die Initiative aus, beschließt der Landtag binnen sechs Monaten neu und begründet es',
      // Bürgerinnen- und Bürgerrechtegesetz § 9 Abs. 2: „in der Amtlichen Linzer Zeitung".
      ergebnis: 'Amtsblatt: Amtliche Linzer Zeitung',
    },
    abstimmen: {
      // Oö. L-VG Art. 60 Abs. 1; Art. 59 Abs. 5 (no general Volksbefragung in the L-VG).
      volksabstimmung: ONLY_LANDTAG,
      volksbefragung: 'nur nach einer Bürgerinnen- und Bürger-Initiative',
    },
    basis: [law('LrOO', '10000595', 'Art. 59 und 60 Oö. L-VG'), law('LrOO', '20000152', 'Oö. Bürgerinnen- und Bürgerrechtegesetz')],
  },
  sbg: {
    short: sh('10.000', 'Papier', NG, 'Amtstafel, Amtsblatt\nnach der Volksabstimmung', 'nur Landtag', '10.000'),
    begehren: {
      // L-VG Art. 21 Abs. 2.
      wer: '10.000 Wahlberechtigte; an den Landtag erst nach einer Volksabstimmung',
      // Volksabstimmungs- und Volksbegehrengesetz § 18 Abs. 3, 4 („bestätigten Unterstützungserklärungen", Gemeinden).
      unterschreiben: PAPER_GEMEINDE,
      folge: NOT_IN_CONSTITUTION,
      // Volksabstimmungs- und Volksbegehrengesetz § 16 Abs. 1.
      ergebnis: 'nach der Volksabstimmung: Amtstafel und Amtsblatt, die Salzburger Landes-Zeitung',
    },
    abstimmen: {
      // L-VG Art. 22 Abs. 4 (Landtag or the majority of its members); Art. 29 Abs. 3; Volksbefragungsgesetz § 3 Abs. 1 Z 2.
      volksabstimmung: ONLY_LANDTAG,
      volksbefragung: '10.000 Wahlberechtigten oder einem Drittel der Abgeordneten',
    },
    basis: [
      law('LrSbg', '10001123', 'Art. 21, 22 und 29 L-VG'),
      law('LrSbg', '10000485', 'Salzburger Volksabstimmungs- und Volksbegehrengesetz'),
      law('LrSbg', '10000486', 'Salzburger Volksbefragungsgesetz'),
    ],
  },
  stmk: {
    short: sh('17.000\noder 50 Gemeinden', 'Papier', 'Volks\u00ADabstimmung\nab 50.000', 'Amtstafel, Presse', '50.000\noder 50 Gemeinden', '17.000\noder 50 Gemeinden'),
    begehren: {
      // L-VG 2010 Art. 69 Abs. 3; Art. 71 (Gemeindeinitiative: gleich lautende Beschlüsse
      // von mindestens 50 Gemeinden, als Gesetzesentwurf; the Landtag decides within a year
      // as well). Art. 71 read in the RIS on 05.12.2026: until then the row named the
      // voters only, and `/wege` counted six Länder with such an initiative where this
      // table showed five.
      wer: '17.000 Wahlberechtigte oder 50 Gemeinden; der Landtag beschließt binnen eines Jahres',
      // Volksrechtegesetz § 17 Abs. 1 (Antragslisten), § 23 Abs. 1 (Eintragungslisten der Gemeinde).
      unterschreiben: 'auf Papier, in der Gemeinde',
      // L-VG 2010 Art. 70 Abs. 1.
      folge: 'ab 50.000: eine Volksabstimmung, wenn die Einbringer sie verlangen',
      // Volksrechtegesetz § 33 Abs. 3.
      ergebnis: 'Amtstafel, Presse und Rundfunk',
    },
    abstimmen: {
      // L-VG 2010 Art. 72 Abs. 1; Art. 74 Abs. 2.
      volksabstimmung: '50.000 Wahlberechtigten oder 50 Gemeinden, binnen sechs Wochen',
      volksbefragung: '17.000 Wahlberechtigten, 50 Gemeinden oder einem Drittel der Abgeordneten',
    },
    basis: [law('LrStmk', '20000229', 'Art. 69 bis 72 und 74 L-VG 2010'), law('LrStmk', '20000542', 'Steiermärkisches Volksrechtegesetz')],
  },
  t: {
    short: sh('7.500\noder 40 Gemeinden', 'Papier', NG, 'Landesgesetzblatt', '7.500\noder 40 Gemeinden', '7.500\noder 40 Gemeinden'),
    begehren: {
      // TLO Art. 37 Abs. 1.
      wer: '7.500 Wahlberechtigte, 40 Gemeinden oder Innsbruck',
      // Volksrechtegesetz: Unterstützungserklärung with the Bürgermeister's Stimmrechtsbestätigung.
      unterschreiben: 'auf Papier, mit Bestätigung des Bürgermeisters',
      folge: NOT_IN_CONSTITUTION,
      // Volksrechtegesetz § 18 Abs. 3: „durch Kundmachung im Landesgesetzblatt".
      ergebnis: 'Landesgesetzblatt',
    },
    abstimmen: {
      // TLO Art. 39 Abs. 1; Art. 60 Abs. 2.
      volksabstimmung: '7.500 Wahlberechtigten oder 40 Gemeinden, binnen sechs Wochen',
      volksbefragung: '7.500 Wahlberechtigten oder 40 Gemeinden',
    },
    basis: [law('LrT', '10000103', 'Art. 37, 39 und 60 Tiroler Landesordnung 1989'), law('LrT', '10000117', 'Tiroler Volksrechtegesetz')],
  },
  vbg: {
    short: sh('5.000\noder 10 Gemeinden', 'Papier', 'Volks\u00ADabstimmung\nab 10 %', 'Amtsblatt', '10.000\noder 10 Gemeinden', '5.000\noder 10 Gemeinden'),
    begehren: {
      // Landesverfassung Art. 33 Abs. 4.
      wer: '5.000 Wahlberechtigte oder 10 Gemeinden',
      // Landes-Volksabstimmungsgesetz § 11 Abs. 3, § 12, § 13 Abs. 2.
      unterschreiben: 'auf dem Formular, im Gemeindeamt oder anderswo',
      // Landesverfassung Art. 33 Abs. 5.
      folge: 'ab 10 %: eine Volksabstimmung, wenn der Landtag ablehnt',
      // Landes-Volksabstimmungsgesetz § 15 Abs. 2, § 21 Abs. 2.
      ergebnis: 'Amtsblatt für das Land Vorarlberg',
    },
    abstimmen: {
      // Landesverfassung Art. 35 Abs. 1; Art. 58 Abs. 1, 2.
      volksabstimmung: '10.000 Wahlberechtigten oder 10 Gemeinden, binnen acht Wochen',
      volksbefragung: '5.000 Wahlberechtigten oder 10 Gemeinden, zu Fragen der Landesverwaltung',
    },
    basis: [law('LrVbg', '20000001', 'Art. 33, 35 und 58 Landesverfassung'), law('LrVbg', '20000076', 'Landes-Volksabstimmungsgesetz')],
  },
  w: {
    short: sh('5 %', 'Papier', NG, NG, 'nur Landtag', 'nur in der Gemeinde'),
    begehren: {
      // WStV § 131b Abs. 1.
      wer: '5 % der Wahlberechtigten',
      // Wiener Volksbegehrensgesetz § 7.
      unterschreiben: 'auf Papier, mit Bestätigung des Magistrats',
      folge: NOT_IN_CONSTITUTION,
      // Wiener Volksbegehrensgesetz §§ 10, 11: the Magistrat forwards; no publication is named.
      ergebnis: 'im Gesetz nicht geregelt',
    },
    abstimmen: {
      // WStV § 131c Abs. 1; § 112a (Volksbefragung only in the Gemeinde).
      volksabstimmung: ONLY_LANDTAG,
      volksbefragung: 'auf Landesebene keine; in der Gemeinde 5 % der Wahlberechtigten',
    },
    basis: [law('LrW', '20000308', '§§ 112a, 131b und 131c Wiener Stadtverfassung'), law('LrW', '20000328', 'Wiener Volksbegehrensgesetz')],
  },
}

export const VOLKSRECHTE_LAENDER: readonly VolksrechteLand[] = LAND_CODES.map((land) => ({
  land,
  name: LAND_NAME[land],
  ...LAND[land],
}))

/** The anchor of a row: `volksrechte-bund`, `volksrechte-<land slug>`. */
export function volksrechteRowId(land: LandCode | 'bund'): string {
  return `volksrechte-${land === 'bund' ? 'bund' : LAND_SLUG[land]}`
}

/** All rows, the Bund first, as in „Begutachtung". */
export const VOLKSRECHTE_ROWS_DATA: readonly VolksrechteLand[] = [VOLKSRECHTE_BUND, ...VOLKSRECHTE_LAENDER]

/** The table's rows: the short answers by column, and the record the opened row shows. */
export function volksrechteRows(): RechtslageTableRow<VolksrechteColumn, VolksrechteLand>[] {
  return VOLKSRECHTE_ROWS_DATA.map((l) => ({
    id: volksrechteRowId(l.land),
    name: l.name,
    sub: l.instrument,
    cells: l.short,
    data: l,
  }))
}

/** A row's full answers by column, both groups in one record, as the opened row lists them. */
export function volksrechteFull(l: VolksrechteLand): Record<VolksrechteColumn, string> {
  return { ...l.begehren, ...l.abstimmen }
}
