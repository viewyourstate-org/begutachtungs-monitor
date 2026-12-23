/**
 * The words of what is to be gained and who does what: whom one data
 * structure helps (the end of `/vision`), and all of `/vision/aufgaben`
 * but its bars, which come from `visionAenderungen.ts` (24.12.2026).
 *
 * THREE ANSWERS IN ONE ORDER: who does what, with which standard; what
 * about our worries; what has been decided already. How the forms they take
 * were chosen: `docs/decisions/vision.md`, „Who can do what".
 *
 * Rules for the words: `visionTexte.ts`. German copy lives here, so a second
 * language can replace it without touching the page. Pure module.
 */
import { BEDINGUNGEN } from '#shared/utils/bedingungen'
import { listDe } from '#shared/utils/draftList/listDe'
import { grossDe, VISION_ANTWORT_STUFEN, VISION_UNABHAENGIG, visionZahlDe, zahlDe, type VisionStandardName } from './visionAenderungen'
import { VISION_HAEUFIG, type VisionFrage, type VisionStation } from './visionBestand'
import { VISION_WER_DE } from './visionTexte'

const { accounts, laws } = BEDINGUNGEN
/** How many of the Bund's Vorlagen say nothing about what they took over, as on the first part. */
const NICHTS_DAZU = accounts.classes[3]

/* ------------------------------------------------------------------ */
/* Wem es nützt                                                        */
/* ------------------------------------------------------------------ */

export const VISION_NUTZEN_DE = {
  heading: 'Eine gemeinsame Datenstruktur nützt allen',
  lead: 'Oft trifft eine Aufgabe mehrere Gesetzgeber zugleich, etwa wenn eine Richtlinie der EU umzusetzen ist. Heute ist es mühsam, voneinander zu wissen. Einfach wird es, wenn alle zehn dieselben Angaben in derselben Ordnung veröffentlichen, als Daten, die Programme direkt abrufen können. Das ist mit einer gemeinsamen Datenstruktur gemeint.',
  /** The two pictures (`VisionNetz`): from one of the ten go nine lines today, and one in the goal. */
  netz: {
    heute: { name: 'Heute', zahl: '9', text: 'Websites muss jede Stelle durchsuchen, wenn sie wissen will, was die anderen vorbereiten. Jede ist anders gebaut.' },
    ziel: { name: 'Ziel', zahl: '1', text: 'Abfrage genügt, weil alle zehn in derselben Datenstruktur veröffentlichen.' },
    mitte: ['dieselbe', 'Datenstruktur'],
  },
  gruppen: [
    {
      heading: VISION_WER_DE.macht,
      zeilen: [
        { wer: 'Ministerien und Landesregierungen', text: 'sehen, was die anderen gerade vorbereiten, und lernen von ihren Entwürfen, ohne etwas übernehmen zu müssen.' },
        { wer: 'Nationalrat und Landtage', text: 'sehen, was die Regierung nach der Begutachtung geändert hat und was andere zum selben Thema beschlossen haben.' },
        { wer: 'Die Verwaltung', text: 'erfasst jede Angabe nur einmal. Sie wandert vom Entwurf bis ins Gesetzblatt mit, und was veröffentlicht ist, muss niemand auf Anfrage heraussuchen.' },
        { wer: 'Österreich in der EU', text: 'sieht für jede Richtlinie, wer sie schon umgesetzt hat und wo noch etwas fehlt, bevor eine Frist versäumt ist.' },
      ],
    },
    {
      heading: VISION_WER_DE.lebt,
      zeilen: [
        { wer: 'Menschen und Vereine', text: 'finden jede Begutachtung an einem Ort und sehen, was aus ihrer Stellungnahme wurde. Zeit zum Suchen haben sie kaum: Mehr als die Hälfte der Entwürfe des Bundes hatte höchstens vier Wochen Frist.' },
        { wer: 'Gemeinden', text: 'erfahren früh, welche Aufgaben ein neues Gesetz ihnen bringt.' },
        { wer: 'Unternehmen', text: 'sehen neue Regeln aller neun Länder, bevor sie gelten, und können auf offenen Daten Produkte bauen.' },
        { wer: 'Medien und Forschung', text: 'streiten über dieselben Fakten, statt sie erst zusammenzusuchen.' },
      ],
    },
  ],
} as const

/* ------------------------------------------------------------------ */
/* Wer was ändern kann                                                 */
/* ------------------------------------------------------------------ */

/**
 * A task: what, with which standard, who does it already, and the change
 * that holds it in full at the example (`nr`).
 *
 * WHO RUNS A SYSTEM PUTS A STANDARD IN PLACE, who writes fills its fields
 * in: a Ministerium does not „make" ELI‑DL. So the tasks go by what each
 * does on the way, and what is taken in from the public stands apart,
 * because in some Länder the Landtag's system holds the Stellungnahmen.
 */
export interface VisionAufgabe {
  was: string
  standards: readonly VisionStandardName[]
  schon: string
  nr: number
}
export interface VisionAufgabenGruppe { wer: string; rolle: string; aufgaben: readonly VisionAufgabe[] }

/** Who has closed the gap everywhere we read, by name (`VISION_HAEUFIG`): the list follows the inventory. */
const geloest = (station: VisionStation, frage: VisionFrage): string =>
  listDe(VISION_HAEUFIG.find((h) => h.station === station && h.frage === frage)!.geloest.map((s) => s.name))

export const VISION_AUFGABEN: readonly VisionAufgabenGruppe[] = [
  {
    wer: 'Ministerien und Landesregierungen',
    rolle: 'schreiben den Entwurf und legen ihn dem Parlament vor',
    aufgaben: [
      { was: 'Entwurf, Frist und Regierungsvorlage ins RIS stellen, als Daten und nicht nur als PDF', standards: ['RIS‑Format'], schon: 'Bund', nr: 1 },
      { was: 'in der Vorlage auf den Entwurf verweisen', standards: ['ELI'], schon: `${geloest('vorlage', 'zusammenhang')}, auf einer gemeinsamen Seite`, nr: 2 },
      { was: 'in der Vorlage sagen, was aus jeder Anregung wurde', standards: ['gemeinsame Regel'], schon: `${geloest('vorlage', 'mitreden')}, als Text`, nr: 2 },
    ],
  },
  {
    wer: 'Wer Stellungnahmen entgegennimmt',
    rolle: 'im Bund das Parlament, in den Ländern die Landesregierung oder der Landtag',
    aufgaben: [
      { was: 'jede mit fester Adresse und Verweis auf den Entwurf zeigen, und dazu, ob man sie weiterverwenden darf', standards: ['gemeinsame Regel'], schon: 'Bund, ohne Weiterverwendung', nr: 13 },
    ],
  },
  {
    wer: 'Parlament und Landtage',
    rolle: 'beraten und beschließen',
    aufgaben: [
      { was: 'im eigenen Register als Daten ausgeben, was geschieht: Einlangen, Ausschuss, Abstimmung, Beschluss', standards: ['ELI‑DL'], schon: 'Bund, in eigener Datenstruktur', nr: 6 },
      { was: 'dort sagen, ob und bis wann man sich noch äußern kann', standards: ['gemeinsame Regel'], schon: geloest('parlament', 'mitreden'), nr: 8 },
      { was: 'den beschlossenen Text veröffentlichen, bevor er im Gesetzblatt steht', standards: ['RIS‑Format'], schon: 'Kärnten, Niederösterreich, Steiermark und Vorarlberg, als Dokument', nr: 7 },
    ],
  },
  {
    wer: 'Bundeskanzleramt',
    rolle: 'betreibt das RIS',
    aufgaben: [
      { was: 'im RIS Platz schaffen für die Entwürfe und Vorlagen der Länder', standards: ['RIS‑Format'], schon: 'für die Gesetzblätter aller zehn', nr: 10 },
      { was: 'auch jedem Entwurf und jeder Vorlage eine feste Adresse geben, und im Gesetzblatt darauf verweisen', standards: ['ELI'], schon: 'feste Adressen für die Gesetze', nr: 11 },
      { was: 'Text und Verfahren auch in den internationalen Standards ausgeben', standards: ['Akoma Ntoso', 'ELI‑DL'], schon: 'Schweiz, beim Text', nr: 10 },
    ],
  },
  {
    wer: 'Alle gemeinsam',
    rolle: 'Regierungen und Parlamente von Bund und Ländern einigen sich',
    aufgaben: [
      { was: 'wie jedes Verfahren seine Nummer bekommt, vom Entwurf bis zum Gesetzblatt', standards: ['ELI‑DL'], schon: 'Lettland, bis zum Beschluss der Regierung', nr: 12 },
      { was: 'welche Angaben zu Frist, Stellungnahme und Antwort Pflicht sind, und wer diese Regel betreut', standards: ['gemeinsame Regel'], schon: 'für Einträge auf data.gv.at, in der Cooperation OGD Österreich', nr: 13 },
    ],
  },
]

export const VISION_RIS_DE = {
  heading: 'Bei den fertigen Gesetzen geht es schon',
  text: 'Bund und Länder stellen sie ins RIS, das Rechtsinformationssystem des Bundes. Alle haben dort dieselbe Datenstruktur, eine feste Adresse und eine offene Lizenz. Kein Land musste mitmachen, jedes hat es selbst beschlossen.',
  bild: {
    caption: 'Wer was ins RIS stellt',
    bund: 'Bund',
    laender: 'neun Länder',
    fertig: { name: 'Fertige Gesetze', wer: 'alle zehn' },
    davor: { name: 'Entwürfe und Vorlagen', wer: 'nur der Bund' },
  },
} as const

export const VISION_AUFGABEN_DE = {
  heading: 'Aufgaben für den Weg vor dem Gesetzblatt',
  lead: 'Wer welche übernehmen kann, beim Bund wie in jedem Land, welcher Standard dazugehört und wo es schon so gemacht wird.',
  spalten: { wer: 'Wer', aufgabe: 'Aufgabe', standard: 'Standard' },
  schon: 'Schon heute',
  mehr: 'Im Einzelnen',
  /** What stands under the table: the value that is no standard, and what holds for everyone. */
  fuss: [
    'Wo „gemeinsame Regel“ steht, gibt es noch keinen Standard. Bund und Länder können ihn festlegen, auf der Grundlage von ELI‑DL.',
    'Dazu kommt für alle eine offene Lizenz bei den Daten und ein Eintrag auf data.gv.at, dem Verzeichnis für offene Daten (DCAT‑AP). Nur Stellungnahmen gehören denen, die sie schreiben.',
  ],
} as const

/** The standards the tasks name, for who puts them in place: what each settles, where it is used, and its own description. */
export const VISION_STANDARDS_DE: { heading: string; liste: readonly { name: VisionStandardName; text: string; link: { label: string; href: string } }[] } = {
  heading: 'Die Standards im Einzelnen',
  liste: [
    {
      name: 'RIS‑Format',
      text: 'Das Format (XML), in dem im RIS die Gesetzblätter und die Entwürfe des Bundes stehen. Es ist kein internationaler Standard, aber Bund und Länder arbeiten schon damit.',
      link: { label: 'Offene Daten des RIS', href: 'https://www.ris.bka.gv.at/UI/Ogd.aspx' },
    },
    {
      name: 'ELI',
      text: 'Feste Adressen für Gesetze, dazu einheitliche Angaben und Verweise zwischen ihnen. In der EU freiwillig. Das RIS verwendet die Adressen für Gesetzblätter und geltendes Recht.',
      link: { label: 'ELI bei EUR‑Lex', href: 'https://eur-lex.europa.eu/eli-register/about.html' },
    },
    {
      name: 'ELI‑DL',
      text: 'Erweitert ELI um Entwürfe und Verfahren: wer etwas tut, wann, mit welchem Ergebnis und unter welcher Nummer. Fassung 3 von 2023, verwendet vom Europäischen Parlament. Wer ihn weiter pflegt, ist offen.',
      link: { label: 'ELI‑DL, Fassung 3', href: 'https://interoperable-europe.ec.europa.eu/collection/eli-european-legislation-identifier/solution/eli-ontology-draft-legislation-eli-dl/release/3' },
    },
    {
      name: 'Akoma Ntoso',
      text: 'Internationaler Standard für den Text von Gesetzen, seit 2018. Die Schweiz gibt ihre Gesetze darin aus.',
      link: { label: 'Akoma Ntoso bei OASIS', href: 'https://www.oasis-open.org/news/announcements/akoma-ntoso-version-1-0-becomes-an-oasis-standard/' },
    },
    {
      name: 'DCAT‑AP',
      text: 'Europäischer Standard für Einträge in Datenverzeichnissen. Für data.gv.at gilt die österreichische Fassung 2.1.',
      link: { label: 'DCAT‑AP für Österreich', href: 'https://www.dcat-ap.at/' },
    },
  ],
}

/* ------------------------------------------------------------------ */
/* Fragen und Einwände                                                 */
/* ------------------------------------------------------------------ */

/** A worry as a question, its answer in a line, and what stands behind it once opened. */
export interface VisionEinwand { frage: string; kurz: string; mehr: readonly string[] }

/** „der Meldung an die EU (Nr. 4), …": the changes that wait for nobody, by title and number; „Nr. 4" becomes a link (`VisionText`). */
const UNABHAENGIG_DE = listDe(VISION_UNABHAENGIG.map((a) => `„${a.titel}“ (Nr. ${a.nr})`))

export const VISION_EINWAENDE_DE = {
  heading: 'Fragen und Einwände',
  lead: 'Die größte Sorge zuerst. Jede Zeile lässt sich öffnen und zeigt, worauf sich die Antwort stützt.',
  liste: [
    {
      frage: 'Geben die Länder damit Kontrolle ab?',
      kurz: 'Nein. Jede Stelle entscheidet weiter selbst, was sie beschließt. Gemeinsam ist, wie sie es veröffentlicht.',
      mehr: [
        'Das RIS zeigt, wie das geht: Jedes Land macht seine Gesetze selbst kund, im eigenen Landesgesetzblatt (Art. 97 B-VG). Trotzdem stehen alle zehn Gesetzblätter in derselben Datenstruktur an einem Ort. Zuständigkeit hat dabei niemand abgegeben.',
        'In wenigen Punkten ginge es auch darum, dass etwas veröffentlicht wird: das Ende der Frist, der beschlossene Text, die Lizenz und was aus den Stellungnahmen wurde.',
      ],
    },
    {
      frage: 'Muss ein Land warten, bis alle mitmachen?',
      kurz: 'Nein. Vieles kann jede Institution allein ändern, und mit jedem Land, das mitmacht, wird die Suche für alle anderen kürzer.',
      mehr: [
        `Im Beispiel Salzburg entscheidet über ${visionZahlDe('selbst')} von ${visionZahlDe()} Änderungen eine einzige Institution. ${grossDe(zahlDe(VISION_UNABHAENGIG.length))} davon hängen auch an keiner anderen Änderung: ${UNABHAENGIG_DE}. Weitere ${visionZahlDe('zwei')} brauchen eine Abmachung zwischen zwei Institutionen, nur ${visionZahlDe('alle')} eine Einigung aller zehn.`,
        'Jeder Entwurf, der im RIS steht, ist einer weniger, den man übersehen kann. Verlässlich wird die Suche aber erst, wenn alle zehn jeden Entwurf liefern.',
      ],
    },
    {
      frage: 'Ist der Bund nicht schon am Ziel?',
      kurz: 'Nein. Er stellt Entwürfe und Vorlagen schon ins RIS, aber die Aufgaben gelten auch für ihn.',
      mehr: [
        'Seine Entwürfe stehen im RIS und beim Parlament, aber ohne gemeinsame Nummer. Ob ein Entwurf ins RIS kommt, entscheidet jedes Ministerium selbst. Feste Adressen haben dort nur die Gesetze, nicht die Entwürfe.',
        `Und ${NICHTS_DAZU} von ${accounts.vorlagen} Regierungsvorlagen sagen nichts darüber, was sie aus der Begutachtung übernommen haben.`,
      ],
    },
    {
      frage: 'Braucht es dafür neue Gesetze?',
      kurz: 'Im Beispiel Salzburg haben wir keine Änderung gefunden, die ein neues Gesetz verlangt.',
      mehr: [
        'Im RIS dürfen auch Daten stehen, die nur über das Recht von Bund, Ländern und Gemeinden informieren (§ 13 Bundesgesetzblattgesetz). So hält es der Bund mit seinen Entwürfen seit 2004. Worauf sich jede Änderung stützt, steht oben im Beispiel. Das ist unsere Lesart, keine Rechtsauskunft.',
      ],
    },
    {
      frage: 'Was kostet das?',
      kurz: 'Die Umstellung kostet Geld und Zeit. Wie viel, und wie viel sie später spart, dafür kennen wir keine Zahl.',
      mehr: [
        'Es braucht neue Abläufe, angepasste Programme und Schulung. Wer umstellt, zahlt, und andere sparen mit. Darum spricht viel für einen gemeinsamen Bau wie das RIS, den nicht jede Stelle allein trägt.',
        'Neu erfunden werden muss wenig: Für den Text reicht das Format, in dem im RIS schon die Gesetzblätter stehen. Das haben wir an einem Gesetz aus Salzburg und einem Entwurf des Bundes verglichen.',
      ],
    },
    {
      frage: 'Müssen Land und Landtag ihre Websites aufgeben?',
      kurz: 'Nein. Sie bleiben, zum Lesen. Neu ist, dass dieselben Angaben auch als Daten abrufbar sind.',
      mehr: [
        'Steht ein Dokument an zwei Orten, nennen beide dieselbe feste Adresse. Rechtlich verbindlich bleibt das Gesetzblatt.',
        'Heute setzen andere den Weg eines Gesetzes aus diesen Websites zusammen: Medien, Forschung, Werkzeuge wie dieser Monitor. Wo sie nichts finden, bleibt eine Lücke. ' +
        `Bei ${laws.unknown} von ${laws.total} Bundesgesetzen lässt sich zum Beispiel nicht feststellen, ob es eine Begutachtung gab. Mit eigenen Daten zeigt jede Stelle ihren Weg selbst, auch was sie gut macht.`,
      ],
    },
    {
      frage: 'Muss dann jede Stellungnahme einzeln beantwortet werden?',
      kurz: 'Nein. Gleiche Anregungen stehen zusammen und bekommen eine Antwort.',
      mehr: [
        `Vier Stufen reichen dafür: ${VISION_ANTWORT_STUFEN.join(', ')}. Dazu ein Satz, warum.`,
        'Für manche Stellen wäre das neu und mehr als ein Format. Den Bund hat der Nationalrat 2017 einstimmig darum gebeten. In Salzburg beschreibt die Regierungsvorlage das Ergebnis der Begutachtung schon heute.',
      ],
    },
    {
      frage: 'Gibt es für das Mitreden überhaupt einen Standard?',
      kurz: 'Einen fertigen nicht, auch nicht anderswo in Europa. Eine Grundlage schon: ELI‑DL.',
      mehr: [
        'ELI‑DL beschreibt Verfahren und ihre Ereignisse. Welche Arten von Fristen und Stellungnahmen es gibt, überlässt er jedem Staat. Österreich kann also selbst festlegen, welche Angaben Pflicht sind (Nr. 13).',
        'Verwendet wird ELI‑DL heute vom Europäischen Parlament, und wer ihn weiter pflegt, ist offen. Darum gehört zur gemeinsamen Regel auch, wer sie in Österreich betreut.',
      ],
    },
    {
      frage: 'Was ist mit Datenschutz und Urheberrecht?',
      kurz: 'Privatpersonen werden gezählt, nicht genannt, außer sie willigen ein.',
      mehr: [
        'Eine Stellungnahme gehört denen, die sie schreiben. Darum wird schon beim Einreichen gefragt, ob sie weiterverwendet werden darf.',
      ],
    },
    {
      frage: 'Was kann eine Datenstruktur nicht?',
      kurz: 'Entscheiden. Was aus den Daten folgt, bestimmen weiter die, die zuständig sind.',
      mehr: [
        'Sie kann auch nicht verhindern, dass woanders verhandelt wird. Aber sie zeigt, welchen Weg ein Gesetz genommen hat.',
        'Und wer Fachleute für Daten hat, nützt sie früher als ein kleiner Verein. Darum braucht es eine offene Lizenz und Werkzeuge, die dieselben Daten allen zeigen, kostenlos und mit offenem Quelltext wie dieser Monitor.',
      ],
    },
  ] satisfies readonly VisionEinwand[],
} as const

/* ------------------------------------------------------------------ */
/* Der Weg dorthin                                                     */
/* ------------------------------------------------------------------ */

/** Decisions that lead the same way, oldest first, as stations on a line; the last stretch is open. */
export const VISION_BEGONNEN_DE = {
  heading: 'Der Weg dorthin hat schon begonnen',
  lead: 'Eine gemeinsame Datenstruktur für den ganzen Weg eines Gesetzes hat noch niemand zugesagt. Aber diese Beschlüsse gehen in dieselbe Richtung:',
  liste: [
    { jahr: '1999', name: 'Konsultationsmechanismus', text: 'Der Bund und jedes Land schicken einander ihre Entwürfe, mit mindestens vier Wochen Frist.', gilt: 'gilt für Bund, Länder und Gemeinden' },
    { jahr: '2001', name: 'E-Recht', text: 'Die Bundesregierung beschließt einen durchgehend elektronischen Weg vom Entwurf bis zur Kundmachung.', gilt: 'gilt für den Bund' },
    { jahr: '2012', name: 'Feste Adressen für Gesetze (ELI)', text: 'Der Rat der EU regt sie an, Österreich verwendet sie im RIS.', gilt: 'EU, freiwillig' },
    { jahr: '2017', name: 'Entschließung 200/E, einstimmig', text: 'Jede Regierungsvorlage soll sagen, welchen Anregungen aus der Begutachtung sie folgt.', gilt: 'Bitte des Nationalrats an die Bundesregierung' },
    { jahr: '2025', name: 'Regierungsprogramm', text: 'Das RIS soll weiter ausgebaut werden, „als zentrale Plattform für Veröffentlichungen von Bund, Ländern und Gemeinden“. Entwürfe nennt es dabei nicht.', gilt: 'Vorhaben der Bundesregierung bis 2029' },
    { jahr: '2025', name: 'Informationsfreiheit', text: 'Wer verpflichtet ist, veröffentlicht Informationen von allgemeinem Interesse von sich aus, mit Lizenz und über data.gv.at. Gesetzesentwürfe nennt das Gesetz nicht eigens.', gilt: 'gilt für die Verwaltung von Bund, Ländern und Gemeinden ab 5.000 Einwohnern, für Nationalrat und Bundesrat, nicht für die Landtage' },
  ],
  ziel: { name: 'Der ganze Weg eines Gesetzes als Daten', text: 'vom Entwurf bis ins Gesetzblatt, beim Bund und in jedem Land' },
} as const
