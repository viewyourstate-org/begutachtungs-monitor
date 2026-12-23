/**
 * The words of `/vision` that hold for all ten who make laws, the Bund and
 * the nine Länder (23.12.2026). What belongs to one Land stands in
 * `visionBeispiel.ts` and `visionAenderungen.ts`, the inventory in
 * `visionBestand.ts`.
 *
 * A GOAL IN THE MONITOR'S OWN VOICE, on this page alone
 * (`docs/decisions/framing.md`, „One page states a goal"): a vision by its
 * name, and „Woran man anknüpfen kann" says that nobody has agreed to it. No
 * date, no steps, no Land named as the bad example.
 *
 * WORDS: a point on a law's way is a „Station", never a „Schritt", which
 * would read as a plan's step; „Datenstruktur", never „Form" or „Schema";
 * links refer back, never ahead.
 *
 * The counts of federal laws and Vorlagen come from `/zahlen`'s record
 * (`BEDINGUNGEN`), never typed. The other figures are dated readings;
 * their sources stand in `docs/research/vision-bestandsaufnahme.md`.
 *
 * German copy lives here, so a second language can replace it without
 * touching the page. Pure module.
 */
import type { LawDiffSegment } from '#shared/types'
import { BEDINGUNGEN, periodDe } from '#shared/utils/bedingungen'
import { VISION_ANTWORT_STUFEN, visionZahlDe } from './visionAenderungen'
import type { VisionFrage } from './visionBestand'
import { VISION_STELLEN, visionLuecken } from './visionBestand'

/** A text with one link in it, cut around the link; an address outside the site opens a window of its own. */
export interface VisionLinkText { before: string; link: { label: string; href: string }; after: string }

const { laws, accounts } = BEDINGUNGEN
/** „keine im Ganzen, 12 bei einzelnen Bestimmungen", 105 „sagt dazu nichts": three classes of the hand reading; the one between them only mentions the Begutachtung. */
const [IM_GANZEN, EINZELNE, , NICHTS_DAZU] = accounts.classes as [number, number, number, number]

export const VISION_DE = {
  /** The h1's large line, under the page's name (`PAGE_NAME_DE`), cut where it breaks on a wide window. */
  spruch: ['Handlungsfähig bleibt,', 'wer sich koordinieren kann'],
  description: 'Wie ein Gesetz in Österreich entsteht, warum man seinen Weg so schwer verfolgen kann und was Bund und Länder dafür veröffentlichen müssten: die Vision des Begutachtungs-Monitors, mit einem Gesetz aus Salzburg als Beispiel.',
  lead: [
    'Vom ersten Entwurf bis zum Gesetzblatt sollte jede und jeder nachsehen können, was mit einem Gesetz geschieht, wo man mitreden kann und was aus den Stellungnahmen wurde. Beim Bund und in jedem Land. So wüssten auch die zehn Gesetzgeber voneinander und könnten sich abstimmen. Heute gelingt das nur mit viel Mühe.',
    // The proof after the problem: it works for the finished laws, and what
    // is left is mostly one institution's own decision. „Ein großer Teil":
    // the Bund's drafts and Vorlagen are in the RIS already.
    `Bei den fertigen Gesetzen geht das schon: Bund und Länder stellen sie in dasselbe öffentliche Verzeichnis, das RIS. Jedes Land hat das selbst beschlossen. Jetzt fehlt noch ein großer Teil des Weges davor. Und vieles davon braucht keine Einigung aller zehn: Im Beispiel Salzburg kann die zuständige Institution ${visionZahlDe('selbst')} von ${visionZahlDe()} Änderungen allein beschließen.`,
  ],
  abschnitte: 'Abschnitte dieser Seite',
} as const

/* ------------------------------------------------------------------ */
/* Zehn Stellen                                                        */
/* ------------------------------------------------------------------ */

export const VISION_EBENEN_DE = {
  heading: 'Zehn Stellen machen in Österreich Gesetze',
  lead: 'Der Bund und die neun Länder. Die EU gibt Richtlinien vor, die Gemeinden führen Gesetze aus.',
  eu: { name: 'EU', was: 'Verordnungen und Richtlinien', wer: 'Europäisches Parlament und Rat, etwa die Datenschutz-Grundverordnung' },
  euZuZehn: 'Eine Verordnung der EU gilt direkt. Eine Richtlinie muss erst in ein Gesetz übernommen werden, vom Bund oder vom Land, je nachdem, wer zuständig ist.',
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
  zahl: 'Wie viele Bundesgesetze hatten eine Begutachtung?',
} as const

/* ------------------------------------------------------------------ */
/* Warum es mühsam ist                                                 */
/* ------------------------------------------------------------------ */

/** Two groups the page speaks of twice: what is laborious for them here, and what they gain in `VISION_NUTZEN_DE`. */
const WER_DE = { lebt: 'Wer mit Gesetzen lebt', macht: 'Wer Gesetze macht' } as const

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
    heading: WER_DE.lebt,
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
        ziel: 'Alle zehn stellen ihre Entwürfe in derselben Datenstruktur ins RIS, wie heute schon ihre Gesetze. Der Bund tut es seit 2004.',
      },
      {
        heading: 'Der Weg hat Lücken',
        zahl: String(visionLuecken('vorlage', 'zusammenhang')),
        von: `von ${VISION_STELLEN.length}`,
        text: 'Stellen verweisen in der Regierungsvorlage nicht immer auf den Entwurf und die Stellungnahmen dazu.',
        mehr: 'Wer wissen will, was aus den Stellungnahmen wurde, muss die Vorlage dann selbst suchen, meist über den Titel, im Verzeichnis des Parlaments oder des Landtags. Das ist die öffentliche Suche, in der alle Vorlagen, Berichte und Protokolle stehen.',
        ziel: 'Jede Station verweist auf die davor, sobald sie erscheint, und der Entwurf bleibt auffindbar.',
      },
      {
        heading: 'Was wurde aus der Stellungnahme?',
        zahl: String(NICHTS_DAZU),
        von: `von ${accounts.vorlagen}`,
        text: 'Regierungsvorlagen des Bundes sagen nichts darüber, was sie aus der Begutachtung übernommen haben.',
        mehr: `2017 bat der Nationalrat die Bundesregierung einstimmig um diese Angabe (Entschließung 200/E). Von den ${accounts.vorlagen} Vorlagen der ${periodDe()}, die aus einem begutachteten Entwurf entstanden, sagen es ${EINZELNE} bei einzelnen Bestimmungen, ${IM_GANZEN === 0 ? 'keine' : IM_GANZEN} im Ganzen.`,
        ziel: 'Jede Vorlage sagt, was aus jeder Anregung wurde, auch wenn sie ihr nicht folgt.',
      },
    ],
  },
  {
    heading: WER_DE.macht,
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
          after: '. Seine Liste nennt die zuständigen Ministerien einzeln, die Länder nur als „Bundesländer“. Welche davon noch etwas beschließen müssen, bleibt offen.',
        },
        ziel: 'Jedes Gesetz nennt die Richtlinie, die es umsetzt, auch als eigene Angabe im RIS. Dann sieht man für jede Richtlinie, wer sein Gesetz schon beschlossen hat.',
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
  lead: 'Der Begutachtungs-Monitor zeigt, dass es geht. Er zeigt auch, was es dafür braucht: für jedes Land ein eigenes Leseprogramm und Handarbeit, sobald eine Website umgebaut wird. Von den Ländern stehen ausschließlich die fertigen Gesetze gleich aufgebaut an einem Ort: im RIS, dem Rechtsinformationssystem des Bundes. Der Bund veröffentlicht dort auch seine Entwürfe und Regierungsvorlagen.',
  ziel: 'Ziel',
  gruppen: VISION_FUNDE,
} as const

/* ------------------------------------------------------------------ */
/* Sieben Fragen                                                       */
/* ------------------------------------------------------------------ */

export const VISION_FRAGEN_DE = {
  heading: 'Sieben Fragen pro Station',
  lead: 'Damit man den Weg eines Gesetzes verfolgen kann, sollte jede Station dieselben sieben Fragen beantworten: als aufbereitete Daten, die Programme über eine Schnittstelle, also einen eigenen Zugang, direkt abrufen können. Beim Bund und in allen Ländern sollten sie dieselbe Datenstruktur haben, also dieselben Angaben in derselben Ordnung. Gibt es an einer Station etwas nicht, sagt sie das ausdrücklich. Für fünf Fragen gibt es schon offene Standards. Die EU verwendet sie selbst, manche erst zum Teil.',
  frage: 'Was die Station sagt',
  beispiel: 'Beispiel',
  standard: 'Offener Standard',
  ziel: 'Ziel',
  fuss: 'Die Beispiele gehören zum Salzburger Gesetz am Ende der Seite, mit zwei Ausnahmen: Der Paragraph ist erfunden, und die vier Stufen der Antwort sind ein Ziel.',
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
    dazu: 'keinen Standard, sondern das Versprechen jeder Stelle. Für die Verwaltung ist es zum Teil schon Pflicht, für Landtage nicht.',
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
    dazu: 'internationaler Standard für Gesetzestexte. Das RIS gliedert Gesetze und die Entwürfe des Bundes schon in eigener Form.',
  },
  zusammenhang: {
    text: 'Jede Station verweist auf die davor, das Gesetz auch auf die Gesetze anderer Ebenen, die es umsetzt oder ausführt. Zurück und nicht nach vorne, weil die Adresse der nächsten Station noch niemand kennt. Den Weg nach vorne kann ein Programm daraus ableiten. Dazu nennen alle Stationen dieselbe Nummer, die die erste vergibt.',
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
    ziel: { text: 'Bund und Länder legen gemeinsam fest, welche Angaben zu Frist, Stellungnahme und Antwort Pflicht sind, auf der Grundlage von ELI‑DL. Welche das sind, steht unter', aenderung: 13 },
  },
  lizenz: {
    text: 'Eine Lizenz bei den Daten sagt, ob man sie kopieren, auswerten und weitergeben darf, etwa für eine Zeitung, eine Forschungsarbeit oder ein Werkzeug wie diesen Monitor.',
    beispiel: ['CC BY 4.0'],
    standard: 'vorhanden',
    standardName: 'DCAT‑AP',
    dazu: 'europäischer Standard für Datenkataloge. Auf data.gv.at ist die Lizenz Pflichtangabe.',
  },
}

/* ------------------------------------------------------------------ */
/* Bund und Länder                                                     */
/* ------------------------------------------------------------------ */

export const VISION_UEBERBLICK_DE = {
  heading: 'Bund und Länder: Fast überall fehlt noch eine Antwort',
  lead: 'Für alle zehn haben wir geprüft, ob jede Station die Fragen überhaupt beantwortet, egal ob als Daten, als PDF oder auf einer Website. Einheitlich ist erst das Gesetzblatt.',
  tabelle: 'Gibt es die Informationen überhaupt?',
  erklaerung: 'Fehlt an einer Station nur eine Antwort, gilt sie als teilweise veröffentlicht. Die Lizenz steht für sich. Jedes Zeichen lässt sich öffnen und zeigt die Antworten einzeln, der Name alle auf einmal.',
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
  gesetzblatt: 'Wie bei allen zehn im RIS: an einem Ort, in derselben Datenstruktur, über eine Schnittstelle abrufbar, mit fester Adresse und offener Lizenz.',
  fuss: 'Gesetze, keine Verordnungen. Wo wir nur ein oder zwei Fälle gelesen haben, steht es dabei.',
  /** The day the inventory was read, as the credit line prints it. */
  asOf: '23.12.2026',
  haeufig: 'Was am häufigsten fehlt',
  haeufigText: 'Bei so vielen der zehn Stellen fanden wir die Lücke. Jede davon ist anderswo schon geschlossen.',
  /** Under a gap: who has closed it, and after `duenn` who has as far as one or two cases show. */
  geloest: 'Schon gelöst:',
  duenn: 'soweit wir sehen auch',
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
  form: { ja: 'aufbereitete Daten', teils: 'nicht aufbereitet', fehlt: 'fehlt' },
  legendeHeute: {
    ja: 'aufbereitete Daten: einheitlich, über eine Schnittstelle',
    teils: 'nicht oder nur teils aufbereitet: PDF oder Website',
    fehlt: 'fehlt',
  },
  legendeZiel: {
    ja: 'aufbereitete Daten: einheitlich, über eine Schnittstelle',
    entfaellt: 'Daten sagen: „gibt es hier nicht“',
  },
  betrifftNicht: 'betrifft die Station nicht',
  caption: 'Sieben Fragen an jede Station des Gesetzes',
} as const

/* ------------------------------------------------------------------ */
/* Wem es nützt                                                        */
/* ------------------------------------------------------------------ */

export const VISION_NUTZEN_DE = {
  heading: 'Wem eine gemeinsame Datenstruktur nützt',
  gruppen: [
    {
      heading: WER_DE.lebt,
      zeilen: [
        { wer: 'Menschen und Vereine', text: 'Sie finden jede Begutachtung an einem Ort, ein kleiner Verein so leicht wie ein großer Verband, und sehen, was aus ihrer Stellungnahme wurde.', dazu: 'Im Bund soll die Frist im Regelfall mindestens sechs Wochen betragen. Mehr als die Hälfte der Entwürfe hatte höchstens vier. Jeder Tag, an dem man sucht, fehlt für die Stellungnahme.' },
        { wer: 'Gemeinden', text: 'Sie erfahren früh, was ein Gesetz ihnen aufträgt.', dazu: 'Sie führen Gesetze von Bund und Land aus und erlassen dazu eigene Verordnungen.' },
        { wer: 'Unternehmen', text: 'Sie sehen neue Regeln für alle neun Länder an einem Ort, bevor sie gelten, und können auf offenen Daten Produkte bauen.', dazu: 'Das RIS gibt seine Daten unter CC BY 4.0 frei. Darauf baut auch dieser Monitor.' },
      ],
    },
    {
      heading: WER_DE.macht,
      zeilen: [
        { wer: 'Landtage', text: 'Sie sehen, was die Landesregierung nach der Begutachtung am Entwurf geändert hat, und was die anderen Landtage zum selben Thema beschlossen haben.', dazu: 'In Salzburg zum Beispiel beschreibt die Regierungsvorlage, was die Begutachtung ergab. Zum Entwurf und zu den Stellungnahmen führt sie nur in einzelnen Fällen.' },
        { wer: 'Nationalrat', text: 'Er kann prüfen, worum er selbst gebeten hat: dass jede Regierungsvorlage sagt, welchen Anregungen aus der Begutachtung sie folgt.' },
        { wer: 'Ministerien und Landesregierungen', text: 'Sie sehen, was die anderen gerade vorbereiten, und lernen beim eigenen Entwurf vom Entwurf eines anderen Landes. Eine Stellungnahme zeigt auf den Paragraphen, den sie meint.', dazu: 'Der Bund und jedes Land schicken einander ihre Entwürfe schon heute, seit 1999 (Konsultationsmechanismus). Dass ein Land seine Entwürfe auch den anderen acht schickt, sieht er nicht vor.' },
      ],
    },
    {
      heading: 'Österreich als Ganzes',
      zeilen: [
        { wer: 'Weniger doppelte Arbeit', text: 'Einmal erfassen, überall verwenden: Ein Entwurf trägt seine Angaben selbst weiter, bis ins Gesetzblatt. Was von sich aus veröffentlicht ist, muss nicht auf jede Anfrage einzeln beantwortet werden. Wer Recht bereinigen will, sieht, was gilt und was worauf verweist.', dazu: 'Die Bereinigung von 2018 erfasste rund 5.000 Bundesvorschriften aus der Zeit vor 2000; rund 2.450 sollten außer Kraft treten. Wie viel eine gemeinsame Datenstruktur spart, dafür kennen wir keine Zahl.' },
        { wer: 'Neun Länder lernen voneinander', text: 'Bauordnung, Kindergarten, Naturschutz: Neun Länder geben neun Antworten auf dieselbe Frage. In derselben Datenstruktur lassen sie sich vergleichen, und jedes Land kann vom anderen lernen, ohne etwas übernehmen zu müssen.' },
        { wer: 'Österreich in Europa', text: 'Es sieht auf einen Blick, wie weit eine Richtlinie umgesetzt ist, und kann in Brüssel mitreden, solange ihr Inhalt noch offen ist.', dazu: 'Was eine Richtlinie vorgibt, kann kein Landtag mehr ändern.' },
        { wer: 'Vertrauen', text: 'Was aus den Stellungnahmen wurde, wird sichtbar, auch wenn nichts übernommen wurde.', dazu: 'Medien und Forschung streiten dann über dieselben Fakten.' },
      ],
    },
  ],
} as const

/* ------------------------------------------------------------------ */
/* Was es schwer macht                                                 */
/* ------------------------------------------------------------------ */

export const VISION_SCHWER_DE = {
  heading: 'Was es schwer macht',
  lead: 'Die größte Sorge zuerst: mit einer gemeinsamen Datenstruktur Kontrolle abzugeben.',
  kontrolle: {
    heading: 'Selbst entscheiden, gemeinsam veröffentlichen',
    text: 'Jede Stelle entscheidet weiter selbst, was sie beschließt. Gemeinsam wäre, wie sie es veröffentlicht, und in wenigen Punkten auch, dass sie es veröffentlicht: das Ende der Frist, den beschlossenen Text, die Lizenz und was aus den Stellungnahmen wurde. Erst das lässt zehn Gesetzgeber voneinander wissen, ohne dass einer über die anderen bestimmt.',
    karten: [
      {
        heading: 'Überblick schützt die Zuständigkeit',
        absaetze: [
          'Zum Salzburger Gesetz am Ende dieser Seite berichtete ein Abgeordneter im Ausschuss, es habe einige Zeit gedauert, bis der Bund tätig geworden sei, und das sei die Voraussetzung für die Länder gewesen. Daher sei „nicht nur Salzburg, sondern der Großteil der Bundesländer säumig geworden“.',
          'Setzt ein Land eine Vorgabe der EU nicht rechtzeitig um und stellt das der Gerichtshof der EU fest, geht die Zuständigkeit dafür auf den Bund über, bis das Land selbst handelt (Art. 23d Abs. 5 B-VG).',
        ],
        schluss: 'Wer sieht, wo alle zehn stehen, sieht früher, wo noch etwas fehlt.',
      },
      {
        heading: 'Wer selbst veröffentlicht, erzählt selbst',
        absaetze: [
          'Heute setzen andere den Weg eines Gesetzes aus Websites zusammen: Medien, Forschung, Werkzeuge wie dieser Monitor. Wo sie nichts finden, bleibt eine Lücke.',
          `Bei ${laws.unknown} von ${laws.total} Bundesgesetzen lässt sich aus den Quellen nicht feststellen, ob es eine Begutachtung gab.`,
        ],
        schluss: 'Mit eigenen Daten zeigt jede Stelle ihren Weg selbst, auch was sie gut macht.',
      },
      {
        heading: 'Gemeinsame Datenstruktur, eigene Gesetze',
        absaetze: [
          'Jedes Land macht seine Gesetze selbst kund, im eigenen Landesgesetzblatt (Art. 97 B-VG). Und doch stehen alle zehn Gesetzblätter im RIS, in derselben Datenstruktur.',
          'In der EU führen Staaten freiwillig dieselben festen Adressen für Gesetze ein (ELI), Österreich auch. Jeder behält sein eigenes Recht.',
        ],
        schluss: 'Wer dort mitmacht, hat keine Zuständigkeit abgegeben.',
      },
    ],
    danach: 'Daten entscheiden nichts. Sie zeigen, was geschieht. Was daraus folgt, entscheiden weiter die, die zuständig sind.',
  },
  huerden: {
    heading: 'Sechs weitere Hürden',
    ansatz: 'Ansatz',
    liste: [
      { heading: 'Keiner kann es allein anordnen', text: 'Bund und Länder entscheiden je selbst, wie sie ihre Entwürfe veröffentlichen.', ansatz: 'Vieles kann eine Institution selbst beschließen, wie das Beispiel am Ende zeigt. Nur weniges braucht eine Einigung aller zehn. Dass sie gelingen kann, zeigt das RIS.' },
      { heading: 'Die Umstellung kostet', text: 'Abläufe, Programme und Schulung, an zehn Stellen. Wer umstellt, zahlt, und andere sparen mit.', ansatz: 'Ein gemeinsamer Bau, den nicht jede Stelle allein trägt, wie das RIS. Für den Text reicht die Form, in der dort heute schon die Gesetzblätter stehen, geprüft an einem Gesetz aus Salzburg.' },
      { heading: 'Für das Mitreden fehlt ein gemeinsamer Standard', text: 'Frist, Adresse und Stellungnahmen zeigt jede Stelle anders.', ansatz: 'Österreich legt fest, welche Angaben Pflicht sind, auf der Grundlage des europäischen Standards für Verfahren (ELI‑DL). Welche Arten von Fristen und Stellungnahmen es gibt, überlässt er jedem Staat.' },
      { heading: 'Stellungnahmen gehören denen, die sie schreiben', text: 'Namen von Privatpersonen und das Urheberrecht setzen Grenzen.', ansatz: 'Privatpersonen zählen statt nennen, außer sie willigen ein. Beim Einreichen fragen, ob die Stellungnahme weiterverwendet werden darf.' },
      { heading: 'Sichtbarkeit kann ausweichen lassen', text: 'Wird jede Änderung nachvollziehbar, könnten Verhandlungen auf Wege ausweichen, die keine Spuren hinterlassen.', ansatz: 'Verhindern kann das keine Datenstruktur. Sie zeigt aber, welchen Weg ein Gesetz genommen hat, auch den über Abgeordnete.' },
      { heading: 'Wer Daten auswerten kann, ist zuerst im Vorteil', text: 'Wer Fachleute für Daten hat, nützt sie früher als ein kleiner Verein.', ansatz: 'Offene Lizenz und offene Werkzeuge, damit der Vorsprung allen gehört.' },
    ],
  },
  anknuepfen: {
    heading: 'Woran man anknüpfen kann',
    text: 'Eine gemeinsame Datenstruktur für den Weg eines Gesetzes hat noch niemand zugesagt. Aber es gibt Beschlüsse, die in dieselbe Richtung gehen.',
    liste: [
      { jahr: '1999', name: 'Konsultationsmechanismus', text: 'Der Bund schickt seine Entwürfe den Ländern, jedes Land schickt seine dem Bund, beide auch den Verbänden der Gemeinden, mit mindestens vier Wochen Frist.', gilt: 'gilt für Bund, Länder und Gemeinden' },
      { jahr: '2001', name: 'E-Recht', text: 'Die Bundesregierung beschließt einen durchgehend elektronischen Weg vom Entwurf bis zur Kundmachung.', gilt: 'gilt für den Bund' },
      { jahr: '2012', name: 'Rat der EU', text: 'Er regt an, dass Staaten feste Adressen für ihre Gesetze einführen (ELI). Österreich verwendet sie im RIS.', gilt: 'EU, freiwillig' },
      { jahr: '2013', name: 'WFA-Grundsatz-Verordnung', text: 'Die Frist einer Begutachtung soll im Regelfall mindestens sechs Wochen betragen.', gilt: 'gilt für den Bund' },
      { jahr: '2017', name: 'Entschließung 200/E, einstimmig', text: 'Jede Regierungsvorlage soll sagen, welchen Anregungen aus der Begutachtung sie folgt.', gilt: 'Bitte des Nationalrats an die Bundesregierung' },
      { jahr: '2025', name: 'Regierungsprogramm', text: 'Der Bund will das RIS weiter ausbauen, „als zentrale Plattform für Veröffentlichungen von Bund, Ländern und Gemeinden“. Entwürfe nennt es dabei nicht.', gilt: 'Vorhaben der Bundesregierung bis 2029' },
      { jahr: '2025', name: 'Informationsfreiheit', text: 'Informationen von allgemeinem Interesse sind von sich aus zu veröffentlichen, über ein gemeinsames Verzeichnis (data.gv.at) und mit Angabe der Lizenz. Gesetzesentwürfe nennt das Gesetz nicht eigens.', gilt: 'gilt für die Verwaltung von Bund, Ländern und Gemeinden ab 5.000 Einwohnern, nicht für die Landtage' },
    ],
  },
} as const

/* ------------------------------------------------------------------ */
/* Das RIS                                                             */
/* ------------------------------------------------------------------ */

export const VISION_RIS_DE = {
  heading: 'Das RIS: Mit fertigen Gesetzen geht es schon',
  /** Over the figure: what works, and that no Land had to. */
  fertig: [
    'Ist ein Gesetz fertig, steht es im RIS, dem Rechtsinformationssystem des Bundes. Das gilt für die Gesetze des Bundes und aller neun Länder. Alle haben dort dieselbe Datenstruktur, eine feste Adresse und eine offene Lizenz, und Programme können sie über eine Schnittstelle abrufen.',
    'Kein Land musste da mitmachen. Die Bundesverfassung erlaubt es nur, und jedes der neun hat es selbst beschlossen, in einem eigenen Gesetz.',
  ],
  /** Under it: what is missing, the goal, and what the Bund could take over. */
  davor: 'Entwürfe und Regierungsvorlagen findet man im RIS bisher nur vom Bund, und das schon seit 2004. Bei den Ländern muss man sie auf den Seiten jedes einzelnen Landes suchen, und überall sind sie anders aufgebaut.',
  ziel: { name: 'Ziel', text: 'Auch die Länder veröffentlichen ihre Entwürfe und Regierungsvorlagen im RIS. Dann findet man ein Gesetz dort schon, solange man noch mitreden kann, und nicht erst, wenn es fertig ist.' },
  bund: 'Auch der Bund kann sich etwas abschauen: Das Salzburger Landesgesetzblatt verlinkt die Regierungsvorlage und den Ausschussbericht. Das Bundesgesetzblatt nennt nur ihre Nummern.',
  bild: {
    caption: 'Wer was ins RIS stellt',
    bund: 'Bund',
    laender: 'neun Länder',
    fertig: { name: 'Fertige Gesetze', wer: 'alle zehn' },
    davor: { name: 'Entwürfe und Vorlagen', wer: 'nur der Bund' },
  },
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
  fragen: { before: 'Fragen zu dieser Seite beantwortet der Monitor gern, die Adresse steht unter ', link: { label: 'Kontakt', href: '/ueber#contact' }, after: '.' } satisfies VisionLinkText,
  quellen: 'Quellen',
} as const

/** The sources, folded at the end: text and links, in the order they are read. */
export type VisionQuelle = readonly (string | { label: string; href: string })[]
export const VISION_QUELLEN: readonly VisionQuelle[] = [
  [
    'Was Bund und Länder veröffentlichen, hat der Begutachtungs-Monitor am 23.12.2026 an ihren Seiten und Registern und an früheren Lesungen geprüft. Die Zahlen zu den Bundesgesetzen, Fristen und Regierungsvorlagen des Bundes stammen von der Seite ',
    { label: 'Begutachtung im Bund in Zahlen', href: '/zahlen' },
    '.',
  ],
  [
    'Die Meldungen zur Richtlinie (EU) 2023/2413 stammen aus EUR‑Lex, © Europäische Union, abgefragt am 22.12.2026. Die Einträge auf ',
    { label: 'data.gv.at', href: 'https://www.data.gv.at' },
    ', die Entwürfe des Bundes und die Angaben zu EU‑Richtlinien im RIS und die Angaben zur Schweiz bei ',
    { label: 'Fedlex', href: 'https://www.fedlex.admin.ch' },
    ', ihrem Rechtsportal, sind abgefragt am 23.12.2026.',
  ],
  [
    'Die Liste der überfälligen EU‑Richtlinien ist Beilage 5 der ',
    { label: 'Anfragebeantwortung 6045/AB', href: 'https://www.parlament.gv.at/gegenstand/XXVIII/AB/6045' },
    ' des Bundeskanzlers vom 16.09.2026. Die Entwürfe der Länder zur ',
    { label: 'Richtlinie (EU) 2024/1499', href: '/eu-recht/richtlinie/2024/1499' },
    ' sind gezählt am 23.12.2026.',
  ],
  [
    'Für das Mitreden haben wir an diesem Tag 50 Staaten in Europa durchgesehen, nicht alle gleich gründlich: Manche Websites sperren Programme, einige Parlamente fehlen. Feste Stufen für die Antwort fanden wir in Estland, Kosovo, Kroatien, Lettland, Serbien, der Slowakei und Tschechien.',
  ],
  [
    'Die Angaben zum Salzburger Gesetz stammen aus dem ',
    { label: 'Register der Entwürfe', href: 'https://service.salzburg.gv.at/pub/get/attachments/32025' },
    ' des Landes, dem Register des Landtags, der ',
    { label: 'Regierungsvorlage Nr. 444', href: 'https://www.salzburg.gv.at/00201lpi/17Gesetzgebungsperiode/3Session/444.pdf' },
    ', dem ',
    { label: 'Ausschussbericht Nr. 515', href: 'https://www.salzburg.gv.at/00201lpi/17Gesetzgebungsperiode/3Session/515.pdf' },
    ' und dem ',
    { label: 'Landesgesetzblatt', href: 'https://www.ris.bka.gv.at/eli/lgbl/SA/2025/53/20250616' },
    ', gelesen am 23.12.2026. Wer im Amt wofür zuständig ist, steht in der Geschäftseinteilung des Amtes der Landesregierung, die Regeln des Landtags im Landtags-Geschäftsordnungsgesetz, die Weiterverwendung im Gesetz über Dokumentenweiterverwendung, Datenschutz, Landesstatistik und Geodateninfrastruktur (DDSG-Gesetz).',
  ],
  [
    'Die Rechtsgrundlagen stehen im RIS: Art. 22a, 23d und 97 B‑VG, Art. 15 Abs. 7 B‑VG (Gesetzblätter der Länder im RIS, bis 31.01.2019 Art. 101a), die Gesetze der neun Länder über ihr Landesgesetzblatt, das Informationsfreiheitsgesetz (§§ 4 und 5), das Bundesgesetzblattgesetz (§§ 6 und 13), die Vereinbarung über einen Konsultationsmechanismus (BGBl. I Nr. 35/1999) und das Zweite Bundesrechtsbereinigungsgesetz; dessen Zahlen stammen aus der ',
    { label: 'Regierungsvorlage 192 d.B.', href: 'https://www.parlament.gv.at/PAKT/VHG/XXVI/I/I_00192/' },
    ' E-Recht beschreibt das ',
    { label: 'Bundeskanzleramt', href: 'https://www.bundeskanzleramt.gv.at/agenda/verfassung/legistik/e-recht-legistische-richtlinien.html' },
    ', den Ausbau des RIS das Regierungsprogramm 2025 bis 2029 (S. 136), ELI beschreiben die Schlussfolgerungen des Rates im Amtsblatt C 325 vom 26.10.2012.',
  ],
]

/** The page's sections in order: their anchors, and the short names of the links at its top. */
export const VISION_ABSCHNITTE = [
  { id: 'ebenen', kurz: 'Zehn Stellen' },
  { id: 'wege', kurz: 'Zwei Wege' },
  { id: 'warum', kurz: 'Warum es mühsam ist' },
  { id: 'fragen', kurz: 'Sieben Fragen' },
  { id: 'uebersicht', kurz: 'Bund und Länder' },
  { id: 'nutzen', kurz: 'Wem es nützt' },
  { id: 'ris', kurz: 'Das RIS' },
  { id: 'schwer', kurz: 'Was es schwer macht' },
  { id: 'beispiel', kurz: 'Beispiel Salzburg' },
  { id: 'aendern', kurz: 'Wer was ändern kann' },
] as const
