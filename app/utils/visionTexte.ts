/**
 * The words of the vision (`/vision`, `/vision/luecken`, `/vision/aenderungen`)
 * that hold for all ten who make laws, the Bund and the nine Länder; the
 * names of its three parts, and what stands at their ends (23.12.2026). Whom
 * it helps stands in `visionZiel.ts`, the questions per station in
 * `visionStationen.ts`, what each of the ten has done in
 * `visionHaekchen.ts`, our proposal in `visionDatenstruktur.ts`, the
 * inventory in `visionBestand.ts`.
 *
 * A GOAL IN THE MONITOR'S OWN VOICE, here and nowhere else
 * (`docs/decisions/framing.md`, „One place states a goal"): a vision by its
 * name, never „Fahrplan" or „Zielbild", and „Der Weg dorthin hat schon
 * begonnen" says that nobody has agreed to it. No date, no steps, no Land
 * named as the bad example, and nothing a Land's own Landtag writes about
 * being late: a quote against them wins nobody over.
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
import { BEDINGUNGEN } from '#shared/utils/bedingungen'
import { VISION_PART_NAME_DE } from '#shared/utils/daten'
import { formatDateDe } from '#shared/utils/format'
import { LAND_DRAFTS_CLOSED } from '#shared/utils/laender'
import { euPagePath } from '#shared/utils/pagePaths'
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { VISION_GAPS_PATH, VISION_PATH, VISION_CHANGES_PATH, visionStandardHref } from '#shared/utils/visionAddress'
import { VISION_STELLEN, visionLuecken, type VisionFrage } from './visionBestand'
import { VISION_ANTWORT_STUFEN_DE } from './visionDatenstruktur'

/** A text with links in it: text and links in the order they are read (`VisionText`). */
export type VisionLinkText = readonly (string | { label: string; href: string })[]

const { accounts } = BEDINGUNGEN
/** The hand reading's four classes: „keine im Ganzen, 12 bei einzelnen Bestimmungen", 2 that only name the Begutachtung, 105 that do not mention it. */
const [, EINZELNE, NUR_ERWAEHNT, NICHT_ERWAEHNT] = accounts.classes as [number, number, number, number]
/** The last two together: the Vorlagen that do not say what they took over. */
export const VISION_VORLAGEN_OHNE_ANTWORT = NUR_ERWAEHNT + NICHT_ERWAEHNT

export const VISION_DE = {
  /** The sentence to remember, bold at the head of the lead's second paragraph: the first says what the trouble is, and the words after it why no one gives anything up. */
  spruch: 'Handlungsfähig bleibt, wer sich koordinieren kann.',
  description: 'Wie ein Gesetz in Österreich entsteht, warum man seinen Weg so schwer verfolgen kann und was Bund und Länder dafür veröffentlichen müssten: die Vision des Gesetzgebungsmonitors.',
  /**
   * The trouble and the reason, and no more (maintainer). A third paragraph,
   * on who has to do what and what the Bund or a Land can add alone, stood
   * here for two days: it answered the third part's question before the page
   * had explained an entry or the RIS.
   */
  lead: [
    'Österreich hat zehn Gesetzgeber, den Bund und die neun Länder. Ihre fertigen Gesetze stehen an einem Ort. Woran sie gerade arbeiten, steht an zehn. Wer mitreden will, muss aber rechtzeitig davon erfahren. Wer mitgeredet hat, will wissen, was daraus wurde. Und wer Gesetze macht, will sehen, was die anderen vorbereiten.',
    'Wer nicht sieht, was die anderen tun, kann für die eigene Entscheidung schwer Verantwortung tragen. Darum sollte man den Weg jedes Gesetzes verfolgen können, vom ersten Entwurf bis zum Gesetzblatt. Bund und Länder entscheiden dabei weiter selbst, nur mit mehr Überblick.',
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
 * under the name what stands there (`VisionTeile`) and on the way back,
 * `tuer` on the door that leads on to it, with what to expect there; `lead` opens the second and the third
 * for who comes there first.
 */
export const VISION_TEILE: readonly { key: VisionTeil; path: string; name: string; text: string; tuer?: string }[] = [
  { key: 'worum', path: VISION_PATH, name: VISION_PART_NAME_DE.worum, text: 'Warum man den Weg eines Gesetzes so schwer verfolgen kann, wem es hilft, wenn das einfacher wird, und wie ein Gesetz entsteht.' },
  { key: 'luecken', path: VISION_GAPS_PATH, name: VISION_PART_NAME_DE.luecken, text: 'Wo es schon eine gemeinsame Datenstruktur gibt, was jede Station sagen sollte und welche Antworten heute fehlen.', tuer: 'Sieben Fragen, und was der Bund und jedes Land heute darauf antworten. Ab hier geht es ins Einzelne.' },
  { key: 'aendern', path: VISION_CHANGES_PATH, name: VISION_PART_NAME_DE.aendern, text: 'Was am meisten bringt, der Stand bei Bund und Ländern, ein Vorschlag für die gemeinsame Datenstruktur und Antworten auf Einwände.', tuer: 'Was am meisten bringt, was beim Bund und in jedem Land schon vorhanden ist und wer den Rest ergänzen kann.' },
]
export const VISION_TEILE_DE = {
  nav: 'Die drei Teile der Vision',
  /** The doors at a part's end (`VisionRahmen`), beside the row of all three over its first section. */
  nachbarn: 'Vorheriger und nächster Teil',
  zurueck: 'Zurück',
  weiter: 'Weiter',
  /** The link under every part's lead; its section stands at the part's end (`VisionMitmachen`). */
  wasTun: 'Was kann ich tun?',
  quellen: 'Quellen',
  luecken: {
    description: 'Wo Bund und Länder schon eine gemeinsame Datenstruktur haben, sieben Fragen, die jede Station eines Gesetzes beantworten sollte, und welche Antworten heute fehlen.',
    /** Why it matters who makes laws too, not only who follows one: until 24.12.2026 the part spoke to the second alone. */
    lead: 'Bund und Länder können sich nur abstimmen, wenn sie sehen, woran die anderen arbeiten. Mitreden kann nur, wer davon weiß. Dieser Teil zeigt Station für Station, vom Entwurf bis zum Gesetzblatt, was dafür heute fehlt.',
  },
  aendern: {
    description: 'Was Ministerien und Parlament, Landesregierungen und Landtage und das Bundeskanzleramt tun können, damit man den Weg jedes Gesetzes verfolgen kann: was am meisten bringt, der Stand bei Bund und Ländern, ein Vorschlag für die gemeinsame Datenstruktur und Antworten auf Einwände.',
    // For who comes here first, by a link sent to a ministry or a Landtag: the aim, who can do what, and that nobody gives anything up.
    lead: [
      'Vom Entwurf bis zum Gesetzblatt sollte man den Weg jedes Gesetzes verfolgen können. Wer sieht, was die anderen vorbereiten, kann sich mit ihnen abstimmen, bevor etwas beschlossen ist. Dafür müssten Bund und Länder dieselben Angaben in derselben Ordnung veröffentlichen, in einer gemeinsamen Datenstruktur.',
      'Bund und Länder müssten gemeinsam festlegen, welche Angaben dazugehören. Und jedes Gesetz sollte vom ersten Entwurf oder Antrag an im RIS stehen, dem Rechtsinformationssystem des Bundes, nicht erst, wenn es fertig ist. Anstoßen kann das jede Stelle, und vieles andere kann sie sofort bei sich ergänzen. Verantwortung gibt dabei niemand ab: Jede entscheidet und veröffentlicht weiter selbst.',
    ],
  },
} as const

/* ------------------------------------------------------------------ */
/* Zehn Stellen                                                        */
/* ------------------------------------------------------------------ */

export const VISION_EBENEN_DE = {
  heading: 'Wer in Österreich Gesetze macht',
  lead: 'Der Bund und die neun Länder. Manches gibt ihnen die EU vor.',
  eu: { name: 'EU', was: 'Verordnungen und Richtlinien', wer: 'Europäisches Parlament und Rat, etwa die Datenschutz-Grundverordnung' },
  euZuZehn: 'Eine Verordnung der EU gilt direkt. Eine Richtlinie muss erst in österreichisches Recht übernommen werden, vom Bund oder vom Land, je nachdem, wer zuständig ist.',
  zehn: { name: 'Bund und Länder', was: 'Gesetze', wer: 'Beide regeln je ihre eigenen Bereiche. In wenigen gibt der Bund die Grundsätze vor und das Land regelt die Einzelheiten, etwa bei den Krankenanstalten.' },
  bund: { name: 'Bund', was: 'Bundesgesetze', wer: 'Nationalrat und Bundesrat, etwa Strafrecht, Mietrecht, Pensionen' },
  laender: { name: 'Länder', was: 'Landesgesetze', wer: 'der Landtag, etwa Bauordnung, Naturschutz, Kindergarten' },
  /** Under the figure: who looks for the fourth level learns why it is not in it. */
  gemeinden: 'Gemeinden machen keine Gesetze. Sie führen viele davon aus und beschließen eigene Verordnungen, etwa den Flächenwidmungsplan. Darum geht es auf diesen Seiten nur um den Bund und die neun Länder.',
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
  heading: 'Vor allem zwei Wege führen zu einem Gesetz',
  lead: 'Bund und Länder gehen ähnliche Wege. Seltener kommt ein Gesetz über ein Volksbegehren.',
  regierung: {
    name: 'Über die Regierung',
    stationen: [
      { name: 'Gesetz einer anderen Ebene', text: 'manchmal: eine EU-Richtlinie oder ein Bundesgesetz, das umzusetzen ist', manchmal: true },
      { name: 'Entwurf', text: 'vom Ministerium oder der Landesregierung' },
      { name: 'Begutachtung', text: 'Der Entwurf ist öffentlich, wer will, nimmt schriftlich dazu Stellung.', mitreden: MITREDEN },
      { name: 'Regierungsvorlage', text: 'Die Regierung legt den Entwurf dem Parlament oder dem Landtag vor.' },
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
        name: 'Parlament oder Landtag',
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
  ziel: string
}

/**
 * The first part's first section (24.12.2026): one task all ten know, before
 * any figure about them. It names no Land, and that the directive was overdue
 * is the Bundeskanzler's own list.
 */
export const VISION_BEISPIEL_DE = {
  heading: 'Ein Beispiel: eine Richtlinie, zehn Gesetzgeber',
  lead: 'Die EU will mehr erneuerbare Energie und hat dafür 2023 eine Richtlinie beschlossen, (EU) 2023/2413. In Österreich müssen sie der Bund und die Länder umsetzen, jeder in eigenen Gesetzen. Was ist geschafft, wer arbeitet gerade daran, und wo fehlt noch etwas? Eine Antwort an einem Ort gibt es nicht.',
  fund: {
    heading: 'Was man dazu findet',
    zahl: '140',
    text: 'Meldungen zu dieser einen Richtlinie hat Österreich der EU‑Kommission geschickt. Ob sie damit umgesetzt ist, zeigt die Liste nicht.',
    mehr: [
      'Manche Gesetze stehen mehrfach darin, und 44 Meldungen haben keinen Link. Mit Stand 01.07.2026 zählte der Bundeskanzler die Richtlinie noch ',
      { label: 'zu den überfälligen', href: 'https://www.parlament.gv.at/gegenstand/XXVIII/AB/6045' },
      '. Welche Entwürfe gerade entstehen, steht an zehn verschiedenen Orten.',
    ],
    ziel: 'Jeder Entwurf und jedes Gesetz nennt die Richtlinie am selben Platz. Dann zeigt eine Suche, wer fertig ist, wer daran arbeitet und wo noch etwas fehlt.',
  } satisfies VisionFund,
} as const

/**
 * Three findings for who lives with laws, in the order of their work: to find
 * a draft, follow it and learn what became of one's Stellungnahme. Two for
 * who makes them; theirs too is the example before.
 */
const VISION_FUNDE: readonly { heading: string; funde: readonly VisionFund[] }[] = [
  {
    heading: VISION_WER_DE.lebt,
    funde: [
      {
        heading: 'Zehn Orte, jeder anders gebaut',
        zahl: '10',
        text: 'Orte muss man im Blick behalten, um keine Frist zum Mitreden zu verpassen: das Parlament für den Bund und je eine Website pro Land.',
        mehr: [
          'Ein Verein, der in mehreren Ländern arbeitet, sucht sie einzeln ab. Und baut ein Land seine Website um, findet ein Programm dort nichts mehr, bis jemand nachbessert. Das Bundeskanzleramt führt selbst eine ',
          { label: 'Liste mit Links', href: 'https://www.bundeskanzleramt.gv.at/agenda/verfassung/legistik/aktuelle-begutachtungsverfahren-links.html' },
          ' zu allen zehn.',
        ],
        ziel: 'Die Entwürfe aller zehn stehen mit denselben Angaben im RIS, dem Rechtsinformationssystem des Bundes, wie heute schon ihre Gesetze. Die des Bundes stehen dort seit 2004.',
      },
      {
        heading: 'Der Weg hat Lücken',
        zahl: String(visionLuecken('vorlage', 'zusammenhang')),
        von: `von ${VISION_STELLEN.length}`,
        text: 'Regierungen verweisen in ihren Vorlagen nicht oder nicht immer auf den Entwurf und die Stellungnahmen dazu.',
        mehr: 'Zwei tun es, und bei einer dürfen Programme nicht nachsehen. Wer wissen will, was aus den Stellungnahmen wurde, sucht die Vorlage sonst selbst, meist über den Titel, im Register des Parlaments oder des Landtags.',
        ziel: 'Jede Regierungsvorlage verweist auf ihren Entwurf und die Stellungnahmen dazu. Und der Entwurf bleibt auffindbar, auch wenn die Frist vorbei ist.',
      },
      {
        heading: 'Was wurde aus der Stellungnahme?',
        zahl: String(VISION_VORLAGEN_OHNE_ANTWORT),
        von: `von ${accounts.vorlagen}`,
        text: 'Regierungsvorlagen des Bundes sagen nicht, was sie aus der Begutachtung übernommen haben.',
        mehr: [
          `Die anderen ${EINZELNE} sagen es bei einzelnen Bestimmungen. 2017 bat der Nationalrat die Bundesregierung um diese Angabe, alle Klubs stimmten dafür. Gezählt sind am ${formatDateDe(accounts.readOn)} die Vorlagen dieser Gesetzgebungsperiode nach einer Begutachtung, mehr unter `,
          { label: PAGE_NAME_DE['/zahlen'], href: '/zahlen' },
          '.',
        ],
        ziel: 'Jede Vorlage sagt, was aus jeder Anregung wurde, auch wenn sie ihr nicht folgt.',
      },
    ],
  },
  {
    heading: VISION_WER_DE.macht,
    funde: [
      {
        // At least five: some Länder take their drafts offline, and Tirol's older ones are closed to programs.
        heading: 'Dieselbe Aufgabe, jedes Land für sich',
        zahl: '5',
        text: 'Länder schrieben zu einer EU‑Richtlinie über Gleichbehandlungsstellen eigene Gesetzesentwürfe.',
        mehr: [
          'Wer nicht ohnehin mit den anderen im Austausch steht, sucht auf jeder Website einzeln. Es können auch mehr als fünf sein, denn manche Länder nehmen Entwürfe später vom Netz. Gefunden haben wir sie ',
          { label: 'mit dem Monitor', href: euPagePath('richtlinie', 2024, 1499) },
          // One of the five is Kärnten's; the page linked to misses it while the Land's website is not read. No Land is named here.
          LAND_DRAFTS_CLOSED.includes('ktn') ? ', als er noch alle neun Länder las.' : '.',
        ],
        ziel: 'Jeder Entwurf nennt die Richtlinie, die er umsetzt. Dann sehen alle zehn, was die anderen dazu vorbereiten.',
      },
      {
        // What the institutions already do among themselves is said: they enter what they transpose, planned
        // measures too, in EUREP, a database of the Bundeskanzleramt. Missing is the public side, and the page
        // claims no more. Who works there would put away a page that writes as if nobody knew.
        heading: 'Überfällig, aber wo?',
        zahl: '10',
        von: 'von 24',
        text: 'überfälligen EU‑Richtlinien sind auch Sache der Länder, Stand\u00A001.07.2026.',
        mehr: [
          'So antwortete der Bundeskanzler ',
          { label: 'auf eine Anfrage im Nationalrat', href: 'https://www.parlament.gv.at/gegenstand/XXVIII/AB/6045' },
          '. Seine Liste nennt die Ministerien einzeln, die Länder nur als „Bundesländer“. Beide melden dem Bundeskanzleramt, was sie umgesetzt haben. Eine öffentliche Übersicht, welches Land wo noch fehlt, haben wir nicht gefunden.',
        ],
        ziel: 'Jedes Gesetz nennt im RIS die Richtlinie, die es umsetzt. Dann sieht man für jede Richtlinie, wer sein Gesetz schon beschlossen hat.',
      },
    ],
  },
]

export const VISION_WARUM_DE = {
  heading: 'Warum man den Weg heute nur mühsam verfolgen kann',
  // The two words the findings need, for a layperson who meets them before the picture of the ways below.
  lead: 'In der Begutachtung ist ein Entwurf öffentlich, und alle können dazu Stellung nehmen. Danach macht die Regierung daraus ihre Vorlage für das Parlament oder den Landtag. Was auf diesem Weg geschieht, muss man sich heute zusammensuchen.',
  ziel: 'Ziel',
  gruppen: VISION_FUNDE,
} as const

/* ------------------------------------------------------------------ */
/* Sieben Fragen                                                       */
/* ------------------------------------------------------------------ */

export const VISION_FRAGEN_DE = {
  heading: 'Sieben Fragen pro Station',
  lead: 'An jeder Station sollte man Antworten auf dieselben sieben Fragen finden, beim Bund und in jedem Land. Stehen sie in einer gemeinsamen Datenstruktur, kann ein Programm sie überall auf dieselbe Weise abrufen. Gibt es etwas nicht, wird auch das angegeben.',
  frage: 'Was die Station sagt',
  beispiel: 'Beispiel',
  fuss: 'Die Beispiele gehören zu einem Salzburger Gesetz von 2025. Der Paragraph ist erfunden. Den Verweis auf den Entwurf und die vier Stufen der Antwort gibt es dort noch nicht.',
} as const

/** The example of „Was steht im Text?": one word goes, one comes. Invented, and said to be (`VISION_FRAGEN_DE.fuss`). */
export const VISION_PARAGRAPH: LawDiffSegment[] = [
  { type: 'equal', text: '§ 15 (2) Die Frist beträgt' },
  { type: 'removed', text: 'sechs' },
  { type: 'inserted', text: 'drei' },
  { type: 'equal', text: 'Monate.' },
]

/** A standard's name, leading to what our proposal says of it. Akoma Ntoso is explained there with the RIS‑Format, since the RIS could give it out once for all ten. */
const standard = (key: string, label: string) => ({ label, href: visionStandardHref(key) })

/**
 * `standard`: whether there is one for it already, first in plain words with
 * whose it is (Austrian, European, international), then the name (`docs/decisions/vision.md`, „The second part").
 */
export const VISION_FRAGE_DE: Readonly<Record<VisionFrage, { text: string; standard: readonly (string | { label: string; href: string })[]; beispiel: readonly string[] }>> = {
  dokumente: {
    text: 'Jedes hat eine feste Adresse, die sich nie ändert, auch jede spätere Fassung. Ein Link führt dann in zehn Jahren noch zum selben Text.',
    standard: ['Dafür gibt es schon einen europäischen Standard für feste Adressen: ', standard('eli', 'ELI'), '.'],
    beispiel: ['ris.bka.gv.at/eli/lgbl/SA/2025/53/20250616'],
  },
  auffindbar: {
    text: 'Entwurf und Stellungnahmen bleiben online, auch wenn die Frist vorbei und das Gesetz beschlossen ist. Sonst lässt sich später nicht mehr zeigen, was aus ihnen wurde.',
    standard: ['Dafür braucht es keinen Standard, sondern eine Zusage jeder Stelle.'],
    beispiel: ['dauerhaft, unter derselben Adresse'],
  },
  ereignis: {
    text: 'Wer was getan hat, an welchem Tag, mit welchem Ergebnis. Dann sieht man jederzeit, wo ein Gesetz gerade steht.',
    standard: ['Dafür gibt es schon einen europäischen Standard für den Weg eines Gesetzes: ', standard('eli-dl', 'ELI‑DL'), '.'],
    beispiel: ['Landtag Salzburg, 04.06.2025: Beschluss, einstimmig'],
  },
  text: {
    text: 'In Paragraphen gegliedert, nicht nur als PDF. Dann lässt sich jede Fassung mit der vorigen vergleichen.',
    standard: ['Dafür gibt es schon das österreichische ', standard('ris', 'RIS‑Format'), ', in dem alle Gesetzblätter stehen, und den internationalen Standard ', standard('ris', 'Akoma Ntoso'), '.'],
    beispiel: [],
  },
  zusammenhang: {
    text: 'Jede Station verweist auf die davor, das Gesetz auch auf die Gesetze anderer Ebenen, die es umsetzt oder ausführt. Alle Stationen tragen dieselbe Nummer. So findet man vom Entwurf auch zum fertigen Gesetz.',
    standard: ['Dafür gibt es schon zwei europäische Standards: ', standard('eli', 'ELI'), ' für die Verweise und ', standard('eli-dl', 'ELI‑DL'), ' für die gemeinsame Nummer.'],
    beispiel: ['verweist auf: Entwurf, Richtlinie (EU) 2023/2413'],
  },
  mitreden: {
    text: 'Ob man hier eine Stellungnahme abgeben kann, bis wann und wo. Danach: was aus jeder Stellungnahme wurde und warum.',
    standard: ['Dafür fehlt noch ein fertiger Standard. Es genügt, wenn sich Bund und Länder auf ', standard('felder', 'gemeinsame Felder'), ' einigen.'],
    beispiel: ['Begutachtung: Frist, E‑Mail‑Adresse, 6 Stellungnahmen', `Vorlage: ${VISION_ANTWORT_STUFEN_DE}`],
  },
  lizenz: {
    text: 'Eine Lizenz bei den Daten sagt, ob man sie kopieren, auswerten und weitergeben darf, etwa für eine Zeitung, eine Forschungsarbeit oder ein Werkzeug wie diesen Monitor.',
    standard: ['Dafür gibt es schon einen europäischen Standard für Verzeichnisse offener Daten wie data.gv.at, mit einer eigenen Angabe für die Lizenz: ', standard('dcat-ap', 'DCAT‑AP'), '.'],
    beispiel: ['CC BY 4.0: frei verwendbar, wenn man die Quelle nennt'],
  },
}

/* ------------------------------------------------------------------ */
/* Die Quellen                                                         */
/* ------------------------------------------------------------------ */

/** Who enters what is transposed, and who reports it to the Commission (GZ 2026-0.118.013). */
const RUNDSCHREIBEN = {
  label: 'Rundschreiben des Bundeskanzleramts',
  href: 'https://www.bundeskanzleramt.gv.at/dam/jcr:19904ea2-ee81-44ef-a3dd-1c779bf9cc58/rs_2026-0-118-013_richtlinien-umsetzungsdefizit_nb.pdf',
}
/** What the Bund and the Länder publish: the reading all three parts rest on. */
const QUELLE_BESTAND: VisionLinkText = ['Was Bund und Länder veröffentlichen, hat der Gesetzgebungsmonitor vom 23. bis 26.12.2026 an ihren Seiten und Registern und an früheren Lesungen geprüft.']

/** The sources of a part, folded at its end. */
export const VISION_QUELLEN: Readonly<Record<VisionTeil, readonly VisionLinkText[]>> = {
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
      ' des Bundeskanzlers vom 16.09.2026. Wie Ministerien und Länder dem Bundeskanzleramt ihre Umsetzung melden (Datenbank EUREP), beschreibt ein ',
      RUNDSCHREIBEN,
      ' vom 20.08.2026. Die Entwürfe der Länder zur ',
      { label: 'Richtlinie (EU) 2024/1499', href: euPagePath('richtlinie', 2024, 1499) },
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
      'Die Beispiele bei den sieben Fragen gehören zum 1. Salzburger Erneuerbaren Ausbaugesetz: ',
      { label: 'Entwurf', href: 'https://service.salzburg.gv.at/pub/get/attachments/32025' },
      ', ',
      { label: 'Regierungsvorlage Nr. 444', href: 'https://www.salzburg.gv.at/00201lpi/17Gesetzgebungsperiode/3Session/444.pdf' },
      ', ',
      { label: 'Ausschussbericht Nr. 515', href: 'https://www.salzburg.gv.at/00201lpi/17Gesetzgebungsperiode/3Session/515.pdf' },
      ' und ',
      { label: 'LGBl. Nr. 53/2025', href: 'https://www.ris.bka.gv.at/eli/lgbl/SA/2025/53/20250616' },
      '.',
    ],
    ['Nach einem Standard für das Mitreden haben wir am 23.12.2026 in 50 Staaten Europas gesucht, nicht überall gleich gründlich: Manche Websites sperren Programme, einige Parlamente fehlen.'],
  ],
  aendern: [
    [
      ...QUELLE_BESTAND,
      ' Für die Häkchen beim Gesetzblatt sind alle Gesetze von Bund und Ländern seit 01.10.2024 im RIS gezählt, am 24.12.2026. Die Einträge auf ',
      { label: 'data.gv.at', href: 'https://www.data.gv.at' },
      ' sind abgefragt am 23. und 25.12.2026, die Entwürfe des Bundes im RIS am 23.12.2026, die Felder des RIS und seine älteren Gesetzblätter am 25.12.2026, die Meldungen zur Richtlinie (EU) 2023/2413 am 22.12.2026 bei EUR‑Lex, © Europäische Union. Wie Ministerien und Länder dem Bundeskanzleramt ihre Umsetzung melden (Datenbank EUREP), beschreibt ein ',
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
      'Die Rechtsgrundlagen stehen im RIS: Art. 22a, 30 Abs. 7 und 97 B‑VG, Art. 15 Abs. 7 B‑VG (Gesetzblätter der Länder im RIS, bis 31.01.2019 Art. 101a), die Gesetze der neun Länder über ihr Landesgesetzblatt, das Informationsfreiheitsgesetz (§§ 4 und 5), das Geschäftsordnungsgesetz des Nationalrates (§ 14 Abs. 8), das Bundesgesetzblattgesetz (§§ 6 und 13), und die Vereinbarung über einen Konsultationsmechanismus (BGBl. I Nr. 35/1999). E-Recht (Beschluss der Bundesregierung vom 06.06.2001) beschreibt das ',
      { label: 'Bundeskanzleramt', href: 'https://www.bundeskanzleramt.gv.at/agenda/verfassung/legistik/e-recht-legistische-richtlinien.html' },
      ', den Ausbau des RIS das Regierungsprogramm 2025 bis 2029 (S. 136). Seit wann die Länder ihr Gesetzblatt dort kundmachen, steht im Handbuch der Anwendung „Landesgesetzblatt authentisch“ (April 2024). Das Ziel des Parlaments steht in ',
      { label: 'Offenes Parlament – Offene Daten', href: 'https://www.parlament.gv.at/dokument/unterlagen/Offenes_Parlament-Offene_Daten.pdf' },
      ' vom 31.05.2021 (S. 9 und 15), die gemeinsamen Angaben für data.gv.at in ',
      { label: 'DCAT‑AP AT 2.1', href: 'https://dcat-ap.at/2.1' },
      ' vom 19.06.2024. Die Entschließung des Nationalrats beschreibt das ',
      { label: 'Parlament', href: 'https://www.parlament.gv.at/gegenstand/XXV/E/200' },
      ', ELI beschreiben die Schlussfolgerungen des Rates im Amtsblatt C 325 vom 26.10.2012.',
    ],
    [
      'In welchen Runden sich Bund und Länder schon abstimmen: ',
      { label: 'Gremium Bund, Länder, Städte und Gemeinden', href: 'https://www.digitalaustria.gv.at/verwaltung/gremien/gremium-bund-laender-staedte-und-gemeinden.html' },
      ' (BLSG, Digital Austria) und die Konferenz der Landtagspräsidentinnen und Landtagspräsidenten, genannt in ',
      { label: 'Aufgaben und Arbeitsweise des Bundesrates', href: 'https://www.parlament.gv.at/dokument/unterlagen/AUFGABEN-UND-ARBEITSWEISE-im-BR_112025-Mein-Arbeitsplatz_Fachwissen_Gesetzgebung.pdf' },
      ' (Parlamentsdirektion, November 2025). Einen Beschluss dieser Runden zu den Angaben auf dem Weg eines Gesetzes haben wir nicht gefunden.',
    ],
  ],
}
