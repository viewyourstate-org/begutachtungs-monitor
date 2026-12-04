/**
 * Volksrechte der Länder (04.12.2026): how people in each Land can demand a
 * law themselves or vote on one — the Volksbegehren (Oberösterreich: the
 * Bürgerinnen- und Bürger-Initiative), the Volksabstimmung on a
 * Gesetzesbeschluss and the Volksbefragung. A section of `/rechtslage`,
 * maintainer's decision (`docs/research/volksrechte-laender.md`, B2): two
 * tables, one per question a reader has, the Länder in the alphabet's order,
 * no grade; the differences show by themselves.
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
 * The monitor follows none of these procedures (`docs/decisions/routes.md`);
 * the section says so and leads to `/wege`.
 *
 * Copy in German, out of the page's logic. Pure module.
 */
import type { LandCode } from '../types'
import { LAND_CODES, LAND_NAME } from './laender'
import type { LawText } from './rechtslage'

/** The day every cell below was read at its source. */
export const VOLKSRECHTE_READ_ON = '2026-12-04'

export const VOLKSRECHTE_DE = {
  heading: 'Volksrechte der Länder',
  intro:
    'Wie Menschen in jedem Land selbst ein Gesetz verlangen oder über eines abstimmen können, nach der Landesverfassung und dem Gesetz, das sie ausführt, im Rechtsinformationssystem gelesen. Der Monitor verfolgt keines dieser Verfahren; warum, steht unter ',
  introLink: { label: 'Wege', to: '/wege' },
  introAfter: '.',
  begehren: {
    heading: 'Ein Gesetz verlangen',
    caption: 'Volksbegehren je Land: wer es stellen kann, wie man unterschreibt, was folgt, wenn der Landtag nicht folgt, und wo das Ergebnis steht',
  },
  abstimmen: {
    heading: 'Über ein Gesetz abstimmen',
    caption: 'Wer je Land eine Volksabstimmung über einen Gesetzesbeschluss oder eine Volksbefragung verlangen kann',
  },
  landColumn: 'Land',
  basisHeading: 'Grundlagen',
} as const

export type BegehrenColumn = 'wer' | 'unterschreiben' | 'folge' | 'ergebnis'
export type AbstimmenColumn = 'volksabstimmung' | 'volksbefragung'

export const BEGEHREN_COLUMNS: readonly { key: BegehrenColumn; label: string }[] = [
  { key: 'wer', label: 'Wer es stellen kann' },
  { key: 'unterschreiben', label: 'Unterschreiben' },
  { key: 'folge', label: 'Wenn der Landtag nicht folgt' },
  { key: 'ergebnis', label: 'Wo das Ergebnis steht' },
]

export const ABSTIMMEN_COLUMNS: readonly { key: AbstimmenColumn; label: string }[] = [
  { key: 'volksabstimmung', label: 'Volksabstimmung über einen Gesetzesbeschluss, auf Verlangen von' },
  { key: 'volksbefragung', label: 'Volksbefragung, auf Verlangen von' },
]

export interface VolksrechteLand {
  land: LandCode
  name: string
  /** The instrument's own name where it is no „Volksbegehren". */
  instrument?: string
  begehren: Record<BegehrenColumn, string>
  abstimmen: Record<AbstimmenColumn, string>
  basis: readonly LawText[]
}

const NOT_IN_CONSTITUTION = 'in der Landesverfassung nicht geregelt'
const ONLY_LANDTAG = 'nur auf Beschluss des Landtags'
const PAPER_GEMEINDE = 'auf Papier, mit Bestätigung der Gemeinde'
const ONLINE = 'online mit ID Austria oder bei der Gemeinde'

/** The whole text of a Land's law in the RIS, as of the day it is opened. */
const law = (abfrage: string, nr: string, label: string): LawText => ({
  label,
  href: `https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=${abfrage}&Gesetzesnummer=${nr}`,
})

const LAND: Record<LandCode, Omit<VolksrechteLand, 'land' | 'name'>> = {
  bgld: {
    begehren: {
      // L-VG Art. 30 Abs. 1 Z 1–3.
      wer: '6.000 Wahlberechtigte, 10 Gemeinden einstimmig oder 18 Gemeinden',
      // Volksbegehrensgesetz § 4 Abs. 1, 2 (Antragslisten, Bestätigung der Gemeinde); § 6 (Eintragungslisten).
      unterschreiben: PAPER_GEMEINDE,
      folge: NOT_IN_CONSTITUTION,
      // Volksbegehrensgesetz § 19 Abs. 2, 3: „im Landesamtsblatt zu verlautbaren".
      ergebnis: 'Landesamtsblatt',
    },
    abstimmen: {
      // L-VG Art. 33 Abs. 1; Art. 67 Abs. 2.
      volksabstimmung: '12.000 Wahlberechtigten',
      volksbefragung: '6.000 Wahlberechtigten',
    },
    basis: [law('LrBgld', '10000141', 'Art. 30, 33 und 67 L-VG'), law('LrBgld', '10000147', 'Burgenländisches Volksbegehrensgesetz')],
  },
  ktn: {
    begehren: {
      // K-LVG Art. 31 Abs. 2.
      wer: '7.500 Wahlberechtigte',
      // K-VbegG 2023 § 6 (online, § 4 E-GovG), § 8 Abs. 4, § 9 (Gemeinde).
      unterschreiben: ONLINE,
      folge: NOT_IN_CONSTITUTION,
      // K-VbegG 2023 § 15 Abs. 3: „in der Kärntner Landeszeitung und auf der Homepage des Landes Kärnten".
      ergebnis: 'Kärntner Landeszeitung und Homepage des Landes',
    },
    abstimmen: {
      // K-LVG Art. 34 Abs. 1; Art. 43 Abs. 2.
      volksabstimmung: ONLY_LANDTAG,
      volksbefragung: '7.500 Wahlberechtigten oder einem Drittel der Abgeordneten',
    },
    basis: [law('LrK', '10000208', 'Art. 31, 34 und 43 K-LVG'), law('LrK', '20000574', 'Kärntner Volksbegehrensgesetz 2023')],
  },
  noe: {
    begehren: {
      // NÖ LV Art. 26 Abs. 2.
      wer: '25.000 Wahlberechtigte oder 50 Gemeinden',
      // NÖ VVVG § 9 (online), § 10 Abs. 8, § 12 Abs. 1 (Gemeinde); NÖ LV Art. 26 Abs. 4.
      unterschreiben: ONLINE,
      // NÖ LV Art. 47a Abs. 3.
      folge: 'ab 10 % Unterstützung: eine Volksbefragung, wenn der Landtag ihm binnen eines Jahres nicht wenigstens den Grundsätzen nach Rechnung trägt',
      // NÖ VVVG: „auf der Amtstafel des Amtes der NÖ Landesregierung und auf der Homepage des Landes NÖ".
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
    instrument: 'Bürgerinnen- und Bürger-Initiative',
    begehren: {
      // Oö. L-VG Art. 59 Abs. 3.
      wer: '2 % der Wahlberechtigten',
      // Bürgerinnen- und Bürgerrechtegesetz §§ 4–6: Unterstützungslisten, Wahlrechtsbestätigung, Eintragung beim Gemeindeamt.
      unterschreiben: 'auf Papier, im Gemeindeamt oder mit Bestätigung der Gemeinde',
      // Oö. L-VG Art. 59 Abs. 5–7.
      folge: 'ab 4 %: eine Befragung; fällt sie für die Initiative aus, beschließt der Landtag binnen sechs Monaten neu und begründet es',
      // Bürgerinnen- und Bürgerrechtegesetz § 9 Abs. 2: „in der Amtlichen Linzer Zeitung".
      ergebnis: 'Amtliche Linzer Zeitung',
    },
    abstimmen: {
      // Oö. L-VG Art. 60 Abs. 1; Art. 59 Abs. 5 (no general Volksbefragung in the L-VG).
      volksabstimmung: ONLY_LANDTAG,
      volksbefragung: 'nur nach einer Bürgerinnen- und Bürger-Initiative',
    },
    basis: [law('LrOO', '10000595', 'Art. 59 und 60 Oö. L-VG'), law('LrOO', '20000152', 'Oö. Bürgerinnen- und Bürgerrechtegesetz')],
  },
  sbg: {
    begehren: {
      // L-VG Art. 21 Abs. 2.
      wer: '10.000 Wahlberechtigte; an den Landtag erst nach einer Volksabstimmung',
      // Volksabstimmungs- und Volksbegehrengesetz § 18 Abs. 3, 4 („bestätigten Unterstützungserklärungen", Gemeinden).
      unterschreiben: PAPER_GEMEINDE,
      folge: NOT_IN_CONSTITUTION,
      // Volksabstimmungs- und Volksbegehrengesetz § 16 Abs. 1.
      ergebnis: 'nach der Volksabstimmung: Amtstafel und Salzburger Landes-Zeitung',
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
    begehren: {
      // L-VG 2010 Art. 69 Abs. 3.
      wer: '17.000 Wahlberechtigte; der Landtag beschließt binnen eines Jahres',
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
    basis: [law('LrStmk', '20000229', 'Art. 69, 70, 72 und 74 L-VG 2010'), law('LrStmk', '20000542', 'Steiermärkisches Volksrechtegesetz')],
  },
  t: {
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
