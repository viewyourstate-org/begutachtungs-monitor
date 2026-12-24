/**
 * The words of the vision (`/vision`, `/vision/luecken`, `/vision/aenderungen`)
 * that hold for all ten who make laws, the Bund and the nine Länder, up to
 * the overview of all ten; the names of its three parts, and what stands at
 * their ends (23.12.2026). Whom it helps and who does what stands in
 * `visionZiel.ts`, what belongs to one Land in `visionBeispiel.ts` and
 * `visionAenderungen.ts`, the inventory in `visionBestand.ts`.
 *
 * A GOAL IN THE MONITOR'S OWN VOICE, here and nowhere else
 * (`docs/decisions/framing.md`, „One place states a goal"): a vision by its
 * name, and „Der Weg dorthin hat schon begonnen" says that nobody has
 * agreed to it. No date, no steps, no Land named as the bad example.
 *
 * WORDS: a point on a law's way is a „Station", never a „Schritt", which
 * would read as a plan's step; „gemeinsame Datenstruktur" on
 * all three parts, never „Form", „Schema", „aufbereitete Daten" or a bare
 * „als Daten"; links refer back, never ahead.
 *
 * The counts of the Bund's Vorlagen come from `/zahlen`'s record
 * (`BEDINGUNGEN`), never typed. The other figures are dated readings;
 * their sources stand in `docs/research/vision-bestandsaufnahme.md`.
 *
 * German copy lives here, so a second language can replace it without
 * touching the page. Pure module.
 */
import type { LawDiffSegment } from '#shared/types'
import { BEDINGUNGEN, periodDe } from '#shared/utils/bedingungen'
import { VISION_PART_NAME_DE } from '#shared/utils/daten'
import { VISION_GAPS_PATH, VISION_PATH, VISION_CHANGES_PATH } from '#shared/utils/visionAddress'
import { grossDe, VISION_ANTWORT_STUFEN, visionZahlDe } from './visionAenderungen'
import type { VisionFrage } from './visionBestand'
import { VISION_STELLEN, visionLuecken } from './visionBestand'

/** A text with one link in it, cut around the link; an address outside the site opens a window of its own. */
export interface VisionLinkText { before: string; link: { label: string; href: string }; after: string }

const { accounts } = BEDINGUNGEN
/** „keine im Ganzen, 12 bei einzelnen Bestimmungen", 105 „sagt dazu nichts": three classes of the hand reading; the one between them only mentions the Begutachtung. */
const [IM_GANZEN, EINZELNE, NUR_ERWAEHNT, NICHTS_DAZU] = accounts.classes as [number, number, number, number]

export const VISION_DE = {
  /** The sentence to remember, bold before the lead's first paragraph, which gives the reason for it. */
  spruch: 'Handlungsfähig bleibt, wer sich koordinieren kann.',
  description: 'Wie ein Gesetz in Österreich entsteht, warum man seinen Weg so schwer verfolgen kann und was Bund und Länder dafür veröffentlichen müssten: die Vision des Begutachtungs-Monitors, mit Salzburg als Beispiel.',
  lead: [
    'Österreich hat zehn Gesetzgeber, den Bund und die neun Länder, und oft arbeiten mehrere an derselben Aufgabe. Abstimmen können sie sich nur, wenn sie voneinander wissen. Und mitreden kann nur, wer rechtzeitig davon erfährt. Darum sollte man den Weg jedes Gesetzes verfolgen können, vom ersten Entwurf bis zum Gesetzblatt: was gerade geschieht, wo man mitreden kann und was aus den Stellungnahmen wurde. Heute gelingt das nur mit viel Mühe.',
    // The proof after the problem: it works for the finished laws, and what
    // is left is mostly one institution's own decision. „Ein großer Teil":
    // the Bund's drafts and Vorlagen are in the RIS already.
    'Bei den fertigen Gesetzen geht das schon: Bund und Länder veröffentlichen sie an einem gemeinsamen Ort, dem RIS. Jedes Land hat das selbst beschlossen. Jetzt fehlt noch ein großer Teil des Weges davor. Vieles davon kann eine Institution allein ändern, etwa ein Landtag oder eine Landesregierung.',
  ],
} as const

/* ------------------------------------------------------------------ */
/* Die drei Teile                                                      */
/* ------------------------------------------------------------------ */

export type VisionTeil = keyof typeof VISION_PART_NAME_DE

/**
 * Three parts, each a page with one question (maintainer's idea,
 * 24.12.2026): what it is about, what is missing, who can change what. A
 * Ministerium or a Landtag gets the third as a link of its own. `text` says
 * under the name what stands there (`VisionTeile`), `tuer` the same on the
 * door at the end of the part before; `lead` opens the second and the third
 * for who comes there first.
 */
export const VISION_TEILE: readonly { key: VisionTeil; path: string; name: string; text: string; tuer?: string }[] = [
  { key: 'worum', path: VISION_PATH, name: VISION_PART_NAME_DE.worum, text: 'Wie ein Gesetz entsteht, warum man seinen Weg so schwer verfolgen kann und wem es hilft, wenn das einfacher wird.' },
  { key: 'luecken', path: VISION_GAPS_PATH, name: VISION_PART_NAME_DE.luecken, text: 'Was jede Station sagen sollte, was Bund und Länder heute veröffentlichen, und wo es schon eine gemeinsame Datenstruktur gibt.', tuer: 'Sieben Fragen, zehn Stellen und ein Land als Beispiel.' },
  { key: 'aendern', path: VISION_CHANGES_PATH, name: VISION_PART_NAME_DE.aendern, text: 'Welche Institution was tun kann, mit welchem Standard, und Antworten auf Einwände.', tuer: `${grossDe(visionZahlDe())} Änderungen, und wer sie machen kann.` },
]
export const VISION_TEILE_DE = {
  nav: 'Die drei Teile der Vision',
  weiter: 'Weiter',
  luecken: {
    description: 'Sieben Fragen, die jede Station eines Gesetzes beantworten sollte, was Bund und Länder heute dazu veröffentlichen und was fehlt, mit Salzburg als Beispiel.',
    lead: 'Vom Entwurf bis zum Gesetzblatt geht ein Gesetz durch mehrere Stationen. Wer es verfolgen will, stellt an jeder dieselben Fragen. Was der Bund und die neun Länder heute darauf antworten, haben wir nachgesehen, und am Beispiel Salzburg auch, ob die Antworten schon einer gemeinsamen Datenstruktur folgen.',
  },
  aendern: {
    description: 'Was Ministerien, Landesregierungen, Landtage und das Bundeskanzleramt tun können, damit man den Weg jedes Gesetzes verfolgen kann, mit welchem Standard, und Antworten auf Fragen und Einwände.',
    lead: ['Vom Entwurf bis zum Gesetzblatt sollte man den Weg jedes Gesetzes verfolgen können, beim Bund und in jedem Land. Das meiste dafür gibt es schon: das RIS als gemeinsamen Ort und offene Standards. Niemand muss warten, bis alle so weit sind. Jede Institution kann bei sich anfangen.', 'Wer mitmacht, hat selbst etwas davon: Jede Angabe wird nur einmal erfasst, und was veröffentlicht ist, muss niemand auf Anfrage heraussuchen. Mit jeder Stelle, die dazukommt, zeigt eine Abfrage mehr davon, was die anderen vorbereiten.'],
  },
} as const

/* ------------------------------------------------------------------ */
/* Zehn Stellen                                                        */
/* ------------------------------------------------------------------ */

export const VISION_EBENEN_DE = {
  heading: 'Zehn Stellen machen in Österreich Gesetze',
  lead: 'Der Bund und die neun Länder. Die EU gibt Richtlinien vor, die Gemeinden führen Gesetze aus.',
  eu: { name: 'EU', was: 'Verordnungen und Richtlinien', wer: 'Europäisches Parlament und Rat, etwa die Datenschutz-Grundverordnung' },
  euZuZehn: 'Eine Verordnung der EU gilt direkt. Eine Richtlinie muss erst in österreichisches Recht übernommen werden, vom Bund oder vom Land, je nachdem, wer zuständig ist.',
  zehn: { name: 'Bund und Länder', was: 'Gesetze', wer: 'Beide regeln je ihre eigenen Bereiche. In wenigen gibt der Bund die Grundsätze vor und das Land regelt die Einzelheiten, etwa bei den Krankenanstalten.' },
  bund: { name: 'Bund', was: 'Bundesgesetze', wer: 'Nationalrat und Bundesrat, etwa Strafrecht, Mietrecht, Pensionen' },
  laender: { name: 'Länder', was: 'Landesgesetze', wer: 'der Landtag, etwa Bauordnung, Naturschutz, Kindergarten' },
  zehnZuGemeinde: 'Die Gemeinden führen diese Gesetze aus und erlassen dazu Verordnungen.',
  gemeinde: { name: 'Gemeinde', was: 'Verordnungen, keine Gesetze', wer: 'der Gemeinderat, etwa der Flächenwidmungsplan' },
} as const

/* ------------------------------------------------------------------ */
/* Zwei Wege                                                           */
/* ------------------------------------------------------------------ */

/**
 * A station of a way: where one can take part, `mitreden` says so and `wo`
 * where exactly, which means not everywhere; `manchmal` a station only some
 * laws pass.
 */
export interface VisionWegStation { name: string; text: string; mitreden?: string; wo?: string; manchmal?: boolean }

const MITREDEN = 'Stellungnahme möglich'
export const VISION_WEGE_DE = {
  heading: 'Vor allem zwei Wege führen ins Parlament',
  lead: 'Bund und Länder gehen ähnliche Wege. Seltener kommt ein Gesetz über ein Volksbegehren.',
  regierung: {
    name: 'Über die Regierung',
    stationen: [
      { name: 'Gesetz einer anderen Ebene', text: 'manchmal: eine EU-Richtlinie oder ein Bundesgesetz, das umzusetzen ist', manchmal: true },
      { name: 'Entwurf', text: 'vom Ministerium oder der Landesregierung' },
      { name: 'Begutachtung', text: 'Der Entwurf ist öffentlich, wer will, nimmt schriftlich dazu Stellung.', mitreden: MITREDEN },
      { name: 'Regierungsvorlage', text: 'Die Regierung legt den Entwurf dem Parlament vor.' },
    ],
  },
  abgeordnete: {
    name: 'Über Abgeordnete',
    // Of the 67 laws from an Antrag of GP XXVIII, 43 had provably none, 6 came
    // from a ministry's draft and 3 had a committee's (`bedingungen-gesetze.json`).
    ohne: 'meist ohne Entwurf eines Ministeriums und ohne Begutachtung',
    stationen: [
      { name: 'Antrag', text: 'Abgeordnete bringen das Gesetz selbst ein, im Nationalrat wie im Landtag.' },
    ],
  },
  gemeinsam: {
    name: 'Beide Wege weiter',
    stationen: [
      {
        name: 'Parlament',
        text: 'Nationalrat oder Landtag beschließt, nach einem Ausschuss, in dem sich der Text noch ändern kann. Beim Bund folgt der Bundesrat.',
        mitreden: MITREDEN,
        wo: 'Im Bund zur Regierungsvorlage oder zum Antrag, solange das Parlament sie behandelt. In manchen Ländern zu einem Antrag, wenn der Ausschuss es beschließt.',
      },
      { name: 'Gesetzblatt', text: 'veröffentlicht, damit das Gesetz gilt' },
    ],
  },
  mehr: { before: 'Alle Wege, auch die der EU und der Volksbegehren, stehen unter ', after: '.' },
} as const

/* ------------------------------------------------------------------ */
/* Warum es mühsam ist                                                 */
/* ------------------------------------------------------------------ */

/** Two groups the page speaks of twice: what is laborious for them here, and what they gain in `VISION_NUTZEN_DE` (`visionZiel.ts`). */
export const VISION_WER_DE = { lebt: 'Wer mit Gesetzen lebt', macht: 'Wer Gesetze macht' } as const

/** One finding: a figure whose `text` reads on from it („6 von 10 Stellen verweisen …"), what stands behind it, and the goal. */
export interface VisionFund {
  heading: string
  zahl: string
  von?: string
  text: string
  mehr: string | VisionLinkText
  schreibweisen?: readonly string[]
  ziel: string
}

/**
 * Three findings for each side, in the order of its work: to find a draft,
 * follow it and learn what became of one's Stellungnahme; to prepare a law,
 * keep the overview and report it to the EU.
 */
const VISION_FUNDE: readonly { heading: string; funde: readonly VisionFund[] }[] = [
  {
    heading: VISION_WER_DE.lebt,
    funde: [
      {
        heading: 'Zehn Orte, jeder anders gebaut',
        zahl: '10',
        text: 'Orte muss man im Blick behalten, um keine Frist zum Mitreden zu verpassen: das Parlament für den Bund und je eine Website pro Land.',
        mehr: {
          before: 'Ein Verein, der in mehreren Ländern arbeitet, sucht sie einzeln ab. Dasselbe gilt für jedes Programm, das für ihn sucht: Baut ein Land seine Website um, findet es dort nichts mehr, bis jemand nachbessert. Das Bundeskanzleramt führt selbst eine ',
          link: { label: 'Liste mit Links', href: 'https://www.bundeskanzleramt.gv.at/agenda/verfassung/legistik/aktuelle-begutachtungsverfahren-links.html' },
          after: ' zu allen zehn.',
        },
        ziel: 'Alle zehn stellen ihre Entwürfe in einer gemeinsamen Datenstruktur ins RIS, wie heute schon ihre Gesetze. Der Bund tut es seit 2004.',
      },
      {
        heading: 'Der Weg hat Lücken',
        zahl: String(visionLuecken('vorlage', 'zusammenhang')),
        von: `von ${VISION_STELLEN.length}`,
        text: 'Stellen verweisen in der Regierungsvorlage nicht immer auf den Entwurf und die Stellungnahmen dazu.',
        mehr: 'Wer wissen will, was aus den Stellungnahmen wurde, muss die Vorlage dann selbst suchen, meist über den Titel, im Register des Parlaments oder des Landtags. Das ist die öffentliche Suche, in der alle Vorlagen, Berichte und Protokolle stehen.',
        ziel: 'Jede Station verweist auf die davor, sobald sie erscheint, und der Entwurf bleibt auffindbar.',
      },
      {
        heading: 'Was wurde aus der Stellungnahme?',
        zahl: String(NICHTS_DAZU),
        von: `von ${accounts.vorlagen}`,
        text: 'Regierungsvorlagen des Bundes sagen nichts darüber, was sie aus der Begutachtung übernommen haben.',
        mehr: `2017 bat der Nationalrat die Bundesregierung um diese Angabe, alle Klubs stimmten dafür (Entschließung 200/E). Von den ${accounts.vorlagen} Vorlagen der ${periodDe()}, die aus einem begutachteten Entwurf entstanden, sagen es ${EINZELNE} bei einzelnen Bestimmungen, ${IM_GANZEN === 0 ? 'keine' : IM_GANZEN} im Ganzen. ${NUR_ERWAEHNT} erwähnen die Begutachtung nur.`,
        ziel: 'Jede Vorlage sagt, was aus jeder Anregung wurde, auch wenn sie ihr nicht folgt.',
      },
    ],
  },
  {
    heading: VISION_WER_DE.macht,
    funde: [
      {
        // At least five: some Länder take their drafts offline, and Tirol's older ones are closed to programs.
        heading: 'Fünf Länder, dieselbe Aufgabe',
        zahl: '5',
        text: 'Länder schrieben zur selben EU‑Richtlinie über Gleichbehandlungsstellen eigene Gesetzesentwürfe.',
        mehr: {
          before: 'Jedes veröffentlichte sie auf seiner eigenen Website. Wer von den anderen lernen will, sucht dort einzeln, und manche Länder nehmen ihre Entwürfe später vom Netz. Darum können es auch mehr als fünf sein: Gefunden haben wir sie ',
          link: { label: 'mit dem Monitor', href: '/eu-recht/richtlinie/2024/1499' },
          after: ', der alle zehn Orte abfragt.',
        },
        ziel: 'Jeder Entwurf verweist auf die Richtlinie, die er umsetzt. Dann zeigt eine Abfrage, was die anderen gerade vorbereiten.',
      },
      {
        heading: 'Überfällig, aber wo?',
        zahl: '10',
        von: 'von 24',
        text: 'überfälligen EU‑Richtlinien sind auch Sache der Länder, Stand\u00A001.07.2026.',
        mehr: {
          before: 'So antwortete der Bundeskanzler ',
          link: { label: 'auf eine Anfrage im Nationalrat', href: 'https://www.parlament.gv.at/gegenstand/XXVIII/AB/6045' },
          after: '. Seine Liste nennt die zuständigen Ministerien einzeln, die Länder nur als „Bundesländer“. Welche davon noch etwas beschließen müssen, bleibt offen. Ministerien und Länder tragen ihre Umsetzung in eine Datenbank des Bundeskanzleramts ein (EUREP). Eine öffentliche Fassung haben wir nicht gefunden.',
        },
        ziel: 'Jedes Gesetz nennt im RIS die Richtlinie, die es umsetzt. Dann sieht man für jede Richtlinie, wer sein Gesetz schon beschlossen hat.',
      },
      {
        heading: 'Eine Richtlinie, zehn Gesetzgeber',
        zahl: '140',
        text: 'Meldungen zur Umsetzung der Richtlinie (EU) 2023/2413 für erneuerbare Energie hat Österreich der EU‑Kommission geschickt.',
        mehr: 'Manche Gesetze stehen mehrfach darin, und ob alles umgesetzt ist, zeigt die Liste nicht. 44 Meldungen haben keinen Link, und keine nennt die feste Adresse aus dem RIS. Schon die Nummern der Gesetzblätter stehen verschieden da:',
        schreibweisen: ['LGBl. Nr. 19/2025', 'LGBl Nr 53/2025', 'LGBl.Nr 21/2025', 'LGBl. 7800', '12/2021 idF 29/2022'],
        ziel: 'Jede Meldung nennt die feste Adresse des Gesetzes aus dem RIS. Dann führt sie zum richtigen Gesetz, egal wie jemand die Nummer schreibt.',
      },
    ],
  },
]

export const VISION_WARUM_DE = {
  heading: 'Warum man den Weg heute nur mühsam verfolgen kann',
  lead: 'Der Begutachtungs-Monitor zeigt, dass es geht, und was es heute dafür braucht: für jedes Land ein eigenes Leseprogramm und Handarbeit, sobald eine Website umgebaut wird. An einem Ort und in einer gemeinsamen Datenstruktur stehen von den Ländern nur die fertigen Gesetze, im RIS, dem Rechtsinformationssystem des Bundes. Der Bund veröffentlicht dort auch seine Entwürfe und Regierungsvorlagen.',
  ziel: 'Ziel',
  gruppen: VISION_FUNDE,
} as const

/* ------------------------------------------------------------------ */
/* Sieben Fragen                                                       */
/* ------------------------------------------------------------------ */

export const VISION_FRAGEN_DE = {
  heading: 'Sieben Fragen pro Station',
  lead: 'An jeder Station sollte man Antworten auf dieselben sieben Fragen finden, beim Bund und in jedem Land in einer gemeinsamen Datenstruktur, also dieselben Angaben in derselben Ordnung. Dann kann ein Programm sie überall auf dieselbe Weise abrufen. Gibt es an einer Station etwas nicht, sagt sie das ausdrücklich. Für fünf der sieben Fragen gibt es schon offene Standards. Die EU verwendet sie selbst, manche erst zum Teil.',
  frage: 'Was die Station sagt',
  beispiel: 'Beispiel',
  standard: 'Offener Standard',
  ziel: 'Ziel',
  aenderung: 'Änderung',
  fuss: 'Die Beispiele gehören zu einem Salzburger Gesetz von 2025. Der Paragraph ist erfunden, der Verweis auf den Entwurf und die vier Stufen der Antwort sind ein Ziel.',
} as const

export type VisionStandard = 'vorhanden' | 'zusage' | 'fehlt'

/** The example of „Was steht im Text?": one word goes, one comes. Invented, and said to be (`VISION_FRAGEN_DE.fuss`). */
export const VISION_PARAGRAPH: LawDiffSegment[] = [
  { type: 'equal', text: '§ 15 (2) Die Frist beträgt' },
  { type: 'removed', text: 'sechs' },
  { type: 'inserted', text: 'drei' },
  { type: 'equal', text: 'Monate.' },
]

/**
 * `standardName` heads the last column: the standard by its name, or in words
 * that there is none. `dazu` says what it is for. Where there is none, `ziel`
 * says what would take its place, up to the title of the change that holds it
 * in full (`aenderung`, its number), which the page adds as a link.
 */
export const VISION_FRAGE_DE: Readonly<Record<VisionFrage, { text: string; beispiel: readonly string[]; standard: VisionStandard; standardName: string; dazu: string; ziel?: { text: string; aenderung: number } }>> = {
  dokumente: {
    text: 'Jedes hat eine feste Adresse, die sich nie ändert, auch jede spätere Fassung. Ein Link führt dann in zehn Jahren noch zum selben Text.',
    beispiel: ['ris.bka.gv.at/eli/lgbl/SA/2025/53/20250616'],
    standard: 'vorhanden',
    standardName: 'ELI',
    dazu: 'europäischer Standard für feste Adressen von Gesetzen',
  },
  auffindbar: {
    text: 'Auch nach dem Ende der Station, mit Entwurf und Stellungnahmen. Sonst lässt sich später nicht mehr zeigen, was aus ihnen wurde.',
    beispiel: ['dauerhaft, unter derselben Adresse'],
    standard: 'zusage',
    standardName: 'Braucht eine Zusage',
    dazu: 'keinen Standard, sondern das Versprechen jeder Stelle',
  },
  ereignis: {
    text: 'Wer was getan hat, an welchem Tag, mit welchem Ergebnis. Dann sieht man jederzeit, wo ein Gesetz gerade steht.',
    beispiel: ['Landtag Salzburg, 04.06.2025: Beschluss, einstimmig'],
    standard: 'vorhanden',
    standardName: 'ELI‑DL',
    dazu: 'Erweiterung von ELI für Entwürfe und Verfahren',
  },
  text: {
    text: 'In Paragraphen gegliedert, nicht nur als PDF. Dann lässt sich jede Fassung mit der vorigen vergleichen.',
    beispiel: [],
    standard: 'vorhanden',
    standardName: 'Akoma Ntoso',
    dazu: 'internationaler Standard für Gesetzestexte. Das RIS gliedert Gesetze und die Entwürfe des Bundes schon, im eigenen RIS‑Format.',
  },
  zusammenhang: {
    text: 'Jede Station verweist auf die davor, das Gesetz auch auf die Gesetze anderer Ebenen, die es umsetzt oder ausführt. Alle Stationen tragen dieselbe Nummer. So findet ein Programm auch den Weg nach vorne.',
    beispiel: ['verweist auf: Entwurf, Richtlinie (EU) 2023/2413'],
    standard: 'vorhanden',
    standardName: 'ELI und ELI‑DL',
    dazu: 'ELI für die Verweise auf feste Adressen, ELI‑DL für die gemeinsame Nummer',
  },
  mitreden: {
    text: 'Ob man hier eine Stellungnahme abgeben kann, bis wann und an wen. Danach: was aus jeder Anregung wurde. Eine Anregung ist ein einzelner Änderungswunsch aus einer Stellungnahme. Dieselbe Anregung kann in vielen Stellungnahmen stehen.',
    beispiel: ['Begutachtung: Frist, Adresse, 6 Stellungnahmen', `Vorlage, je Anregung: ${VISION_ANTWORT_STUFEN.slice(0, -1).join(', ')} oder ${VISION_ANTWORT_STUFEN.at(-1)}`],
    standard: 'fehlt',
    standardName: 'Standard fehlt',
    dazu: 'Auch anderswo in Europa fanden wir keinen gemeinsamen.',
    ziel: { text: 'Bund und Länder legen gemeinsam fest, welche Angaben zu Frist, Stellungnahme und Antwort Pflicht sind, auf der Grundlage von ELI‑DL. Welche das sind, zeigt', aenderung: 13 },
  },
  lizenz: {
    text: 'Eine Lizenz bei den Daten sagt, ob man sie kopieren, auswerten und weitergeben darf, etwa für eine Zeitung, eine Forschungsarbeit oder ein Werkzeug wie diesen Monitor.',
    beispiel: ['CC BY 4.0'],
    standard: 'vorhanden',
    standardName: 'DCAT‑AP',
    dazu: 'europäischer Standard für Datenkataloge wie data.gv.at, mit einer eigenen Angabe für die Lizenz',
  },
}

/* ------------------------------------------------------------------ */
/* Bund und Länder                                                     */
/* ------------------------------------------------------------------ */

export const VISION_UEBERBLICK_DE = {
  heading: 'Bund und Länder: Fast überall fehlt noch eine Antwort',
  lead: 'Für alle zehn haben wir geprüft, ob jede Station die Fragen überhaupt beantwortet, egal ob auf einer Website, in einem PDF oder anders. Eine gemeinsame Datenstruktur hat erst das Gesetzblatt.',
  tabelle: 'Gibt es die Informationen überhaupt?',
  erklaerung: 'Ein Klick auf ein Zeichen zeigt die Antworten dazu, ein Klick auf den Namen alle auf einmal.',
  caption: 'Was Bund und Länder zu einem Gesetzesentwurf veröffentlichen, Station für Station',
  spalte: 'Bund oder Land',
  stationen: { entwurf: 'Entwurf', begutachtung: 'Begut\u00ADachtung', vorlage: 'Regierungs\u00ADvorlage', parlament: 'Parla\u00ADment', gesetzblatt: 'Gesetz\u00ADblatt', lizenz: 'Lizenz' },
  kurz: { vorlage: 'Vorlage' },
  dazu: { gesetzblatt: 'im RIS', lizenz: 'vor dem Gesetzblatt' },
  /** In a Land's opened row the parliament is its Landtag. */
  landtag: 'Landtag',
  stand: {
    ja: 'alles veröffentlicht',
    teils: 'teilweise veröffentlicht',
    fehlt: 'nicht veröffentlicht',
    gesperrt: 'ganz oder teils nur dort, wo Programme nicht lesen dürfen',
  },
  legende: { ja: 'alles veröffentlicht', teils: 'teilweise', fehlt: 'fehlt', gesperrt: 'ganz oder teils nur dort, wo Programme nicht lesen dürfen' },
  /** In an opened row, where a station answers every question in the same words. */
  alleFragen: 'Alle Fragen',
  antwort: { ja: 'beantwortet', fehlt: 'fehlt', gesperrt: 'für Programme gesperrt' },
  lizenz: { ja: 'mit freier Lizenz', teils: 'nur für einen Teil oder unklar', fehlt: 'nicht angegeben' },
  gesetzblatt: 'Wie bei allen zehn im RIS: an einem Ort, in einer gemeinsamen Datenstruktur, über eine Schnittstelle abrufbar, mit fester Adresse und offener Lizenz.',
  /** The day the inventory was read, as the credit line prints it. */
  asOf: '24.12.2026',
  haeufig: 'Was am häufigsten fehlt',
  haeufigText: 'Bei so vielen der zehn Stellen fanden wir die Lücke. Jede davon ist anderswo schon geschlossen.',
  /** Under a gap: who has closed it. */
  geloest: 'Schon gelöst:',
} as const

/* ------------------------------------------------------------------ */
/* Die Tabelle des Beispiels                                           */
/* ------------------------------------------------------------------ */

/** The words of an example's table (`visionBeispiel.ts`), the same for every Land. */
export const VISION_FORM_DE = {
  frage: 'Frage',
  heute: 'Heute',
  ziel: 'Ziel',
  wer: 'Wer es ändern kann',
  /** Names the switch between the two pictures. */
  ansicht: 'Heute oder Ziel',
  /** The three states of an answer today: the legend, and the word before each answer. */
  form: { ja: 'gemeinsame Datenstruktur', teils: 'ohne gemeinsame Datenstruktur', fehlt: 'fehlt' },
  legendeZiel: {
    ja: 'gemeinsame Datenstruktur',
    entfaellt: 'steht ausdrücklich da: „gibt es hier nicht“',
  },
  betrifftNicht: 'betrifft die Station nicht',
  caption: 'Sieben Fragen an jede Station eines Gesetzes',
} as const

/* ------------------------------------------------------------------ */
/* Der Schluss                                                         */
/* ------------------------------------------------------------------ */

export const VISION_SCHLUSS_DE = {
  mitreden: {
    heading: 'Selbst mitreden',
    text: 'Die laufenden Begutachtungen stehen schon heute an einem Ort, hier im Monitor.',
    bund: 'Begutachtungen des Bundes',
    laender: 'Begutachtungen der Länder',
  },
  /** The door at the end of the last part, for who works at one of the institutions. */
  fragen: { to: '/ueber#contact', label: 'Fragen zu einer Änderung', text: 'Der Monitor beantwortet sie gern: Ministerien, Landesregierungen, Landtagen, dem Parlament und dem Bundeskanzleramt.' },
  quellen: 'Quellen',
} as const

/** The sources of a part, folded at its end: text and links, in the order they are read. */
export type VisionQuelle = readonly (string | { label: string; href: string })[]

/** What the Bund and the Länder publish: the reading the first two parts rest on. */
/** Who enters what is transposed, and who reports it to the Commission (GZ 2026-0.118.013). */
const RUNDSCHREIBEN = {
  label: 'Rundschreiben des Bundeskanzleramts',
  href: 'https://www.bundeskanzleramt.gv.at/dam/jcr:19904ea2-ee81-44ef-a3dd-1c779bf9cc58/rs_2026-0-118-013_richtlinien-umsetzungsdefizit_nb.pdf',
}
const QUELLE_BESTAND: VisionQuelle = ['Was Bund und Länder veröffentlichen, hat der Begutachtungs-Monitor am 23. und 24.12.2026 an ihren Seiten und Registern und an früheren Lesungen geprüft.']

export const VISION_QUELLEN: Readonly<Record<VisionTeil, readonly VisionQuelle[]>> = {
  worum: [
    [
      ...QUELLE_BESTAND,
      ' Wie viele Regierungsvorlagen des Bundes etwas zur Begutachtung sagen, steht unter ',
      { label: 'Begutachtung im Bund in Zahlen', href: '/zahlen' },
      '.',
    ],
    [
      'Die Meldungen zur Richtlinie (EU) 2023/2413 stammen aus EUR‑Lex, © Europäische Union, abgefragt am 22.12.2026. Die Liste der überfälligen EU‑Richtlinien ist Beilage 5 der ',
      { label: 'Anfragebeantwortung 6045/AB', href: 'https://www.parlament.gv.at/gegenstand/XXVIII/AB/6045' },
      ' des Bundeskanzlers vom 16.09.2026. Die Datenbank EUREP nennt ein ',
      RUNDSCHREIBEN,
      ' vom 20.08.2026. Die Entwürfe der Länder zur ',
      { label: 'Richtlinie (EU) 2024/1499', href: '/eu-recht/richtlinie/2024/1499' },
      ' sind gezählt am 23.12.2026.',
    ],
    ['Dass die Länder ihr Gesetzblatt im RIS veröffentlichen, stellt ihnen die Verfassung frei: Art. 15 Abs. 7 B‑VG, bis 31.01.2019 Art. 101a. Beschlossen hat es jedes Land im Gesetz über sein Landesgesetzblatt.'],
  ],
  luecken: [
    [
      ...QUELLE_BESTAND,
      ' Lizenzen stehen beim Text selbst oder am Eintrag auf ',
      { label: 'data.gv.at', href: 'https://www.data.gv.at' },
      '. Wie viele Regierungsvorlagen des Bundes etwas zur Begutachtung sagen, steht unter ',
      { label: 'Begutachtung im Bund in Zahlen', href: '/zahlen' },
      '.',
    ],
    [
      'Die Angaben zu Salzburg stammen aus dem Register der Entwürfe des Landes, dem Register des Landtags mit seinen Ausschussberichten und dem Landesgesetzblatt im RIS, gelesen am 23. und 24.12.2026. Die Beispiele bei den sieben Fragen gehören zum 1. Salzburger Erneuerbaren Ausbaugesetz: ',
      { label: 'Entwurf', href: 'https://service.salzburg.gv.at/pub/get/attachments/32025' },
      ', ',
      { label: 'Regierungsvorlage Nr. 444', href: 'https://www.salzburg.gv.at/00201lpi/17Gesetzgebungsperiode/3Session/444.pdf' },
      ', ',
      { label: 'Ausschussbericht Nr. 515', href: 'https://www.salzburg.gv.at/00201lpi/17Gesetzgebungsperiode/3Session/515.pdf' },
      ' und ',
      { label: 'LGBl. Nr. 53/2025', href: 'https://www.ris.bka.gv.at/eli/lgbl/SA/2025/53/20250616' },
      '. Die Weiterverwendung regelt in Salzburg das Gesetz über Dokumentenweiterverwendung, Datenschutz, Landesstatistik und Geodateninfrastruktur (DDSG-Gesetz).',
    ],
    ['Nach einem Standard für das Mitreden haben wir an diesem Tag in 50 Staaten Europas gesucht, nicht überall gleich gründlich: Manche Websites sperren Programme, einige Parlamente fehlen.'],
  ],
  aendern: [
    [
      'Wer etwas schon heute so macht, steht bei der Änderung. Die Einträge auf ',
      { label: 'data.gv.at', href: 'https://www.data.gv.at' },
      ', die Entwürfe des Bundes und die Angaben zu EU‑Richtlinien im RIS und die Angaben zur Schweiz bei ',
      { label: 'Fedlex', href: 'https://www.fedlex.admin.ch' },
      ', ihrem Rechtsportal, sind abgefragt am 23.12.2026, die Meldungen zur Richtlinie (EU) 2023/2413 am 22.12.2026 bei EUR‑Lex, © Europäische Union. Wie das Bundeskanzleramt sie weitergibt, steht in seinem ',
      RUNDSCHREIBEN,
      ' vom 20.08.2026. Nach Standards und Vorbildern für das Mitreden haben wir am 23.12.2026 in 50 Staaten Europas gesucht, nicht überall gleich gründlich. Feste Stufen für die Antwort auf eine Anregung fanden wir in Estland, Kosovo, Kroatien, Lettland, Serbien, der Slowakei und Tschechien.',
    ],
    [
      'In Salzburg stehen die Regeln des Landtags im Landtags-Geschäftsordnungsgesetz, die Weiterverwendung im Gesetz über Dokumentenweiterverwendung, Datenschutz, Landesstatistik und Geodateninfrastruktur (DDSG-Gesetz). Die Regierungsvorlagen des Bundes sind gezählt unter ',
      { label: 'Begutachtung im Bund in Zahlen', href: '/zahlen' },
      '. Was der Ausbau von data.gv.at kosten sollte, steht in der ',
      { label: 'Folgenabschätzung zum Informationsfreiheitsgesetz', href: 'https://www.parlament.gv.at/gegenstand/XXVII/I/2238' },
      ', was 2025 erwartet wurde, in der ',
      { label: 'Anfragebeantwortung 1841/AB', href: 'https://www.parlament.gv.at/gegenstand/XXVIII/AB/1841' },
      ' des Bundeskanzlers vom 08.07.2025.',
    ],
    [
      'Die Rechtsgrundlagen stehen im RIS: Art. 22a, 30 Abs. 7 und 97 B‑VG, Art. 15 Abs. 7 B‑VG (Gesetzblätter der Länder im RIS, bis 31.01.2019 Art. 101a), die Gesetze der neun Länder über ihr Landesgesetzblatt, das Informationsfreiheitsgesetz (§§ 4 und 5), das Geschäftsordnungsgesetz des Nationalrates (§§ 14 Abs. 8 und 23b), das Bundesgesetzblattgesetz (§§ 6 und 13), und die Vereinbarung über einen Konsultationsmechanismus (BGBl. I Nr. 35/1999). E-Recht (Beschluss der Bundesregierung vom 06.06.2001) beschreibt das ',
      { label: 'Bundeskanzleramt', href: 'https://www.bundeskanzleramt.gv.at/agenda/verfassung/legistik/e-recht-legistische-richtlinien.html' },
      ', den Ausbau des RIS das Regierungsprogramm 2025 bis 2029 (S. 136), die Entschließung des Nationalrats das ',
      { label: 'Parlament', href: 'https://www.parlament.gv.at/gegenstand/XXV/E/200' },
      ', ELI beschreiben die Schlussfolgerungen des Rates im Amtsblatt C 325 vom 26.10.2012.',
    ],
  ],
}
