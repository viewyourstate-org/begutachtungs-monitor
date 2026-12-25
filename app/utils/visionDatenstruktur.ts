/**
 * Our proposal for the common data structure (`/vision/aenderungen#vorschlag`,
 * 24.12.2026): which entries every document of a law's way holds, and which
 * each kind adds. The checklist (`visionHaekchen.ts`) is held against it.
 *
 * NO NEW STANDARD. It takes the fields the RIS has and adds what is
 * missing; how each maps to ELI and ELI‑DL, the example filled in and what
 * is still open stand in `docs/research/vision-datenstruktur.md`. It is a
 * proposal of the monitor's, and the page says that nobody decided it.
 *
 * AN ENTRY HAS THE NAME ITS BOX HAS in the checklist (24.12.2026,
 * `tests/vision.test.ts`): a reader lays the list beside its yardstick. The
 * memo keeps the short names a field would have.
 *
 * THE ANSWERS ARE COUNTED BY STELLUNGNAHME (maintainer, 24.12.2026), in four
 * points anybody can check (`punkte`). Whether each single wish in it got an
 * answer would take a judgement on what a wish is, and the page says that it
 * does not make one.
 *
 * NO SENTENCE AFTER THE ENTRIES (maintainer, 24.12.2026). Six of seven
 * ended in one, and „„Tag“ ist hier der Eingang" spoke of an entry that
 * stands in „Jedes Dokument", another closed row further up. What a sentence
 * said stands at its entry now, and what „Tag" and „Station davor" are in
 * this document in two rows of its own (`hier`).
 *
 * AN ENTRY STANDS ONCE, and the EU's directive twice, because it says two
 * things: what the draft is meant to transpose and what the law passed does
 * (ELI has a term for each). Between them, at the Vorlage or the Antrag, it
 * stands only where there was no draft.
 *
 * German copy lives here, so a second language can replace it without
 * touching the page. Pure module.
 */

import { listDe } from '#shared/utils/draftList/listDe'

/** What an answer to a suggestion can say, in a sentence. As in Croatia and Estonia (`docs/research/mitreden-formate-europa.md`). */
export const VISION_ANTWORT_STUFEN = ['gefolgt', 'teilweise gefolgt', 'nicht gefolgt', 'zur Kenntnis genommen'] as const
/** Them in a sentence: „gefolgt, … oder zur Kenntnis genommen“. */
export const VISION_ANTWORT_STUFEN_DE = listDe(VISION_ANTWORT_STUFEN, 'oder')

/** `imRis`: where the RIS has no such field today: for no document, or for the Gesetzblatt alone. Said only of what belongs into the RIS. `punkte`: what an entry has to fulfil, where a filled field alone does not show it; `grenze`: what they leave open. */
export interface VisionFeldVorschlag { name: string; text: string; imRis?: 'neu' | 'gesetzblatt'; punkte?: readonly { name: string; text: string }[]; grenze?: string }
export interface VisionDokumentVorschlag {
  key: string
  name: string
  felder: readonly VisionFeldVorschlag[]
  /** The entries of every document that say something of their own here. */
  hier?: readonly VisionFeldVorschlag[]
}

const DOKUMENTE = [
  {
    key: 'kopf',
    name: 'Jedes Dokument',
    felder: [
      { name: 'Adresse', text: 'die feste Adresse (ELI). Sie gilt auch in zehn Jahren noch', imRis: 'gesetzblatt' },
      { name: 'Verfahrensnummer', text: 'eine Nummer für den ganzen Weg des Gesetzes, dieselbe auf allen Stationen. Vergeben wird sie an der ersten, in Salzburg zum Beispiel entwurf/SA/2025/12. Werden zwei Entwürfe zusammengelegt, stehen beide Nummern da', imRis: 'neu' },
      { name: 'Station davor', text: 'die Adresse des Dokuments, das davor kam, bei der Vorlage also die des Entwurfs. Es können mehrere sein', imRis: 'gesetzblatt' },
      { name: 'Titel', text: 'der volle Titel' },
      { name: 'Stelle', text: 'wer es veröffentlicht, mit Land oder Bund' },
      { name: 'Tag', text: 'der Tag, an dem die Station beginnt: Versand, Regierungsbeschluss, Eingang, Gesetzesbeschluss oder Kundmachung' },
      { name: 'Lizenz', text: 'dass man es weiterverwenden darf, am einfachsten mit CC BY 4.0, also frei, wenn man die Quelle nennt. Im RIS gilt das schon für jedes Dokument, überall sonst genügt ein Satz für alle' },
    ],
  },
  {
    key: 'entwurf',
    name: 'Entwurf mit Frist',
    felder: [
      { name: 'Text', text: 'in Paragraphen gegliedert' },
      { name: 'Beginn der Frist', text: 'der Tag, an dem sie beginnt' },
      { name: 'Ende der Frist', text: 'der Tag, an dem sie endet. Er bleibt auch danach stehen' },
      { name: 'Wohin man schreibt', text: 'das Formular oder die Adresse für die Stellungnahme', imRis: 'neu' },
      { name: 'EU‑Richtlinie', text: 'die Nummer der Richtlinie, die der Entwurf umsetzen soll, zum Beispiel 32023L2413', imRis: 'gesetzblatt' },
      { name: 'Erläuterungen', text: 'ein eigenes Dokument daneben, wie heute beim Bund' },
    ],
    hier: [
      { name: 'Tag', text: 'wann der Entwurf zur Begutachtung versandt wurde' },
      { name: 'Station davor', text: 'keine, der Entwurf ist die erste' },
    ],
  },
  {
    key: 'stellungnahmen',
    name: 'Stellungnahme',
    felder: [
      { name: 'Von', text: 'Organisation oder Privatperson' },
      { name: 'Veröffentlichung', text: 'mit Namen, ohne Namen oder nicht öffentlich' },
      { name: 'Name', text: 'Privatpersonen werden gezählt und nicht genannt, außer sie willigen ein. Wer die Einwilligung zurücknimmt, wird nicht mehr genannt, nur noch gezählt' },
      { name: 'Text', text: 'als Dokument, wenn sie öffentlich ist' },
      { name: 'Paragraph', text: 'der Paragraph, auf den sie sich bezieht, wenn sie einen nennt' },
    ],
    hier: [
      { name: 'Tag', text: 'wann sie eingelangt ist' },
      { name: 'Station davor', text: 'der Entwurf, zu dem sie gehört' },
      { name: 'Lizenz', text: 'gilt je Stellungnahme. Danach wird beim Einreichen gefragt' },
    ],
  },
  {
    key: 'vorlage',
    name: 'Regierungsvorlage',
    felder: [
      { name: 'Text', text: 'in Paragraphen gegliedert' },
      { name: 'Ergebnis der Begutachtung', text: 'in ein paar Sätzen, was sich danach geändert hat und was nicht' },
      {
        name: 'Antworten auf die Stellungnahmen',
        text: 'eine Liste, am besten als eigene Datei neben der Vorlage. Daran lässt sich viererlei prüfen:',
        imRis: 'neu',
        punkte: [
          { name: 'Zeitpunkt', text: 'Die Liste erscheint spätestens mit der Vorlage. Kam keine Stellungnahme, steht das dort.' },
          { name: 'Herkunft', text: 'Jede Antwort nennt die Stellungnahmen, auf die sie sich bezieht. Nicht öffentliche werden nur gezählt.' },
          { name: 'Vollständigkeit', text: 'Jede Stellungnahme kommt mindestens einmal vor, auch eine, die nur zustimmt.' },
          { name: 'Inhalt', text: `Jede Antwort nennt die Anregung, also den einzelnen Änderungswunsch, in einem Satz, eine von vier Stufen (${VISION_ANTWORT_STUFEN_DE}) und den Grund.` },
        ],
        grenze: 'Ob auf jeden einzelnen Wunsch eine Antwort kam und ob der Grund überzeugt, lässt sich so nicht prüfen. Das beurteilt, wer die Stellungnahme geschrieben hat: Die Antwort verweist auf sie.',
      },
      { name: 'EU‑Richtlinie', text: 'nur, wenn es keinen Entwurf gab. Sonst steht sie dort', imRis: 'gesetzblatt' },
    ],
    hier: [
      { name: 'Tag', text: 'wann die Regierung sie beschlossen hat' },
      { name: 'Station davor', text: 'der Entwurf. Wurden mehrere zusammengelegt, stehen alle da' },
    ],
  },
  {
    key: 'antrag',
    name: 'Antrag von Abgeordneten',
    felder: [
      { name: 'Text', text: 'in Paragraphen gegliedert. Gemeint sind nur Anträge mit einem Gesetzestext, keine Aufforderungen an die Regierung' },
      { name: 'Aus welchen Klubs er kommt', text: 'jeder Klub mit seinem Namen', imRis: 'neu' },
      { name: 'Was daraus wurde', text: 'offen, beschlossen, abgelehnt, zurückgezogen oder mit der Gesetzgebungsperiode verfallen', imRis: 'neu' },
      { name: 'Antworten auf die Stellungnahmen', text: 'nur, wenn es eine Begutachtung gab. Dann wie bei der Regierungsvorlage', imRis: 'neu' },
      { name: 'EU‑Richtlinie', text: 'nur, wenn es keinen Entwurf gab. Sonst steht sie dort', imRis: 'gesetzblatt' },
    ],
    hier: [
      { name: 'Tag', text: 'wann er eingelangt ist' },
      { name: 'Station davor', text: 'der Entwurf, wenn es einen gab' },
    ],
  },
  {
    key: 'verfahren',
    name: 'Verfahren',
    felder: [
      { name: 'Wer wie gestimmt hat', text: 'zu jeder Abstimmung der Tag, das Gremium (Ausschuss, Nationalrat, Bundesrat oder Landtag), das Ergebnis und wie jeder Klub gestimmt hat' },
      { name: 'Ausschussbericht und Protokoll', text: 'ihre Adressen, sobald es sie gibt' },
      { name: 'Ob man noch mitreden kann', text: 'ja oder nein, bis wann und wo' },
    ],
    hier: [
      { name: 'Tag', text: 'wann die Vorlage oder der Antrag eingelangt ist' },
      { name: 'Station davor', text: 'die Vorlage oder der Antrag' },
    ],
  },
  {
    key: 'beschluss',
    name: 'Beschlossener Text',
    felder: [{ name: 'Text', text: 'in Paragraphen gegliedert, mit allen Änderungen, die beschlossen wurden' }],
    hier: [
      { name: 'Tag', text: 'wann das Gesetz beschlossen wurde' },
      { name: 'Station davor', text: 'die Vorlage oder der Antrag' },
    ],
  },
  {
    key: 'gesetzblatt',
    name: 'Gesetzblatt',
    felder: [
      { name: 'Text', text: 'in Paragraphen gegliedert' },
      { name: 'EU‑Richtlinie', text: 'die Nummer der Richtlinie, die das beschlossene Gesetz umsetzt, zum Beispiel 32023L2413' },
    ],
    hier: [
      { name: 'Tag', text: 'wann es kundgemacht wurde' },
      { name: 'Station davor', text: 'die Vorlage oder der Antrag, bei allen zehn im selben Feld' },
    ],
  },
] as const satisfies readonly VisionDokumentVorschlag[]

/** A standard, or what stands in for one: by the name the checklist's first box has, where what is in it stands, what it is, and its own description. */
export interface VisionStrukturVorschlag {
  key: string
  name: string
  wo: string
  text: string
  links: readonly { label: string; href: string }[]
  dokumente: readonly VisionDokumentVorschlag[]
}

type DokumentKey = (typeof DOKUMENTE)[number]['key']
const mit = (...keys: DokumentKey[]): readonly VisionDokumentVorschlag[] => keys.map((key) => DOKUMENTE.find((d) => d.key === key)!)

/**
 * What each standard is, in one short sentence, for the whole third part: the
 * proposal opens with it and goes on, and an opened line of the checklist says
 * it alone, in a narrow column at the structure's box (maintainer,
 * 24.12.2026: a standard may be explained in more than one way across the
 * parts, but on one page in the same words).
 */
export const VISION_STANDARD_DE = {
  eli: 'Der europäische Standard für feste Adressen von Gesetzen, dazu einheitliche Angaben und Verweise zwischen ihnen.',
  ris: 'Das österreichische Format (XML), in dem im RIS die Gesetzblätter aller zehn stehen.',
  eliDl: 'Der europäische Standard für den Weg eines Gesetzes bis zum Beschluss.',
  felder: 'Zu jeder Stellungnahme dieselben Angaben.',
  dcatAp: 'Der europäische Standard für Verzeichnisse offener Daten, wie data.gv.at eines ist.',
} as const

/**
 * THE STANDARDS ARE THE PROPOSAL'S HEADINGS (maintainer, 24.12.2026): each
 * is explained in sight, over the documents that use it. Until that day the
 * documents stood three times on the page: in a table of where everything
 * lies in the end, in the checklist, and here, with the standards folded
 * under the first of the three.
 */
export const VISION_VORSCHLAG: readonly VisionStrukturVorschlag[] = [
  {
    key: 'eli',
    name: 'ELI',
    wo: 'überall',
    text: `${VISION_STANDARD_DE.eli} In der EU freiwillig. Das RIS verwendet die Adressen schon für Gesetzblätter und geltendes Recht.`,
    links: [{ label: 'ELI bei EUR‑Lex', href: 'https://eur-lex.europa.eu/eli-register/about.html' }],
    dokumente: mit('kopf'),
  },
  {
    key: 'ris',
    name: 'RIS‑Format',
    wo: 'im RIS',
    text: `${VISION_STANDARD_DE.ris} Beim Bund gilt das auch für Entwürfe und Regierungsvorlagen. Akoma Ntoso, den internationalen Standard für Gesetzestexte, muss keine Stelle eigens einführen: Das RIS könnte seine Texte einmal für alle zehn umwandeln.`,
    links: [
      { label: 'Offene Daten des RIS', href: 'https://www.ris.bka.gv.at/UI/Ogd.aspx' },
      { label: 'Akoma Ntoso bei OASIS', href: 'https://www.oasis-open.org/news/announcements/akoma-ntoso-version-1-0-becomes-an-oasis-standard/' },
    ],
    dokumente: mit('entwurf', 'vorlage', 'antrag', 'beschluss', 'gesetzblatt'),
  },
  {
    key: 'eli-dl',
    name: 'ELI‑DL',
    wo: 'im Register jedes Landtags und im Parlament',
    text: `${VISION_STANDARD_DE.eliDl} Er erweitert ELI und hält fest, wer etwas tut, wann, mit welchem Ergebnis und unter welcher Nummer. Das Register bleibt und gibt seine Angaben zusätzlich so aus. Fassung 3 von 2023, verwendet vom Europäischen Parlament. Verantwortlich ist die ELI Task Force. Ob eine weitere Fassung kommt, ist offen.`,
    links: [{ label: 'ELI‑DL, Fassung 3', href: 'https://interoperable-europe.ec.europa.eu/collection/eli-european-legislation-identifier/solution/eli-ontology-draft-legislation-eli-dl/release/3' }],
    dokumente: mit('verfahren'),
  },
  {
    key: 'felder',
    name: 'gemeinsame Felder',
    wo: 'bei der Landesregierung oder im Landtag, beim Bund im Parlament',
    text: `${VISION_STANDARD_DE.felder} Einen fertigen Standard dafür haben wir auch anderswo in Europa nicht gefunden. Es genügt, wenn sich Bund und Länder auf diese Angaben einigen.`,
    links: [],
    dokumente: mit('stellungnahmen'),
  },
  {
    key: 'dcat-ap',
    name: 'DCAT‑AP',
    wo: 'auf data.gv.at',
    text: `${VISION_STANDARD_DE.dcatAp} Ein Eintrag sagt, wo die Daten liegen und unter welcher Lizenz man sie weiterverwenden darf. Einen eigenen brauchen nur die Stellungnahmen und das Verfahren. Für alles, was im RIS steht, gibt es ihn schon.`,
    links: [{ label: 'DCAT‑AP für Österreich', href: 'https://www.dcat-ap.at/' }],
    dokumente: [],
  },
]

/** A Stellungnahme and the answer to it, as files. Everything in them is invented, and the page says so. */
const BEISPIEL = [
  {
    name: 'Eine Stellungnahme',
    datei: {
      Adresse: 'https://…/eli/stellungnahme/SA/2025/12/3',
      Verfahrensnummer: 'entwurf/SA/2025/12',
      StationDavor: 'https://…/eli/entwurf/SA/2025/12',
      Titel: 'Stellungnahme zum Entwurf eines Beispielgesetzes',
      Stelle: 'Land Salzburg',
      Tag: '2025-04-10',
      Lizenz: 'https://creativecommons.org/licenses/by/4.0/',
      Von: 'Organisation',
      Veroeffentlichung: 'mit Namen',
      Name: 'Beispielverein',
      Text: 'https://…/stellungnahme-3.pdf',
      Paragraph: '§ 15 Abs. 2',
    },
  },
  {
    name: 'Eine Antwort aus der Liste neben der Vorlage',
    datei: {
      Anregung: 'Die Frist in § 15 Abs. 2 soll sechs statt drei Monate dauern.',
      Stellungnahmen: ['https://…/eli/stellungnahme/SA/2025/12/3'],
      Stufe: 'teilweise gefolgt',
      Begruendung: 'Vier Monate reichen für die Prüfung.',
      Paragraph: '§ 15 Abs. 2',
    },
  },
] as const

/** Our research memos, in the public repository. */
const MEMOS = 'https://github.com/viewyourstate-org/begutachtungs-monitor/blob/main/docs/research/'

export const VISION_VORSCHLAG_DE = {
  heading: 'Unser Vorschlag für die gemeinsame Datenstruktur',
  /** What it rests on, before what it is (maintainer, 25.12.2026): without it a proposal of ours read like an idea and not like what we found. */
  recherche: {
    lead: 'Er ist das Ergebnis unserer Recherche. Nachgesehen haben wir:',
    liste: [
      { wo: 'Beim Bund und in allen neun Ländern', text: 'was sie heute zu einem Gesetz veröffentlichen und in welcher Form.', link: { label: 'Bestandsaufnahme', href: `${MEMOS}vision-bestandsaufnahme.md` } },
      { wo: 'In der EU und international', text: 'welche Standards es für Gesetze und offene Daten schon gibt und wo darin jede unserer Angaben Platz hat.', link: { label: 'Zuordnung der Felder', href: `${MEMOS}vision-datenstruktur.md` } },
      { wo: 'In 50 Staaten Europas', text: 'wie man dort bei Gesetzen mitredet und Antwort bekommt. Ein gemeinsames Format dafür haben wir nicht gefunden. In sieben Staaten gibt es aber feste Stufen für die Antwort, und überall sind dieselben drei dabei: gefolgt, teilweise gefolgt, nicht gefolgt. Unser Vorschlag übernimmt diese drei und ergänzt „zur Kenntnis genommen“.', link: { label: 'Vergleich', href: `${MEMOS}mitreden-formate-europa.md` } },
    ],
  },
  /** `link` leads to our offer to talk (`VISION_MITMACHEN_DE.gespraech`). */
  lead: { before: 'Für fast alles gibt es schon einen Standard. Nur für die Stellungnahmen gibt es keinen fertigen, dort schlagen wir gemeinsame Felder vor. Beschlossen hat unseren Vorschlag niemand, er ist ein Ausgangspunkt für ein ', link: 'Gespräch', after: '. Ein Klick auf ein Dokument zeigt, was in jeder Angabe steht.' },
  pflicht: 'Keine Angabe bleibt leer. Gibt es etwas nicht, steht dort „keine“. So ist klar, dass es niemand vergessen hat.',
  /** What is online today belongs to it, as it is (maintainer, 25.12.2026). „Nicht bekannt" is no „keine": nobody has looked, or it was never written down. */
  aelteres: 'Auch was heute schon online steht, gehört dazu, und jede Stelle überträgt ihre eigenen Dokumente. Ein älteres wird übernommen, wie es ist, auch als PDF, mit allen Angaben, die es dazu schon gibt. Fehlt eine und lässt sie sich nicht mehr feststellen, steht dort „nicht bekannt“.',
  /** Under an entry's name, where the RIS lacks the field. */
  imRis: { neu: 'im RIS neu', gesetzblatt: 'im RIS nur beim Gesetzblatt' } satisfies Record<NonNullable<VisionFeldVorschlag['imRis']>, string>,
  /** Over a document's rows for `hier`, so that one sees where „Tag" and „Station davor" come from. */
  hier: 'Angaben jedes Dokuments, hier genauer',
  /** The memo's mapping, for who would build it. */
  technik: { before: 'Für die Technik: ', link: { label: 'welches Feld es im RIS, in ELI und ELI‑DL dafür gibt', href: `${MEMOS}vision-datenstruktur.md` }, after: '.' },
  beispiel: {
    summary: 'So sähe das als Datei aus',
    text: 'Alles darin ist erfunden.',
    dateien: BEISPIEL.map((b) => ({ name: b.name, text: JSON.stringify(b.datei, null, 2) })),
  },
} as const
