/**
 * The words of the second half of `/vision` (24.12.2026): what one data
 * structure brings to everyone, who puts which standard in place, what
 * speaks against it, and what has been decided already. The example between
 * the first two stands in `visionBeispiel.ts` and `visionAenderungen.ts`.
 *
 * FOUR ANSWERS IN ONE ORDER: what do we get, how does it look at one law,
 * who does what, what about our worries. Until 24.12.2026 the same content stood in
 * five sections and eleven kinds of figure, list and card, each to be
 * learned anew (`docs/decisions/vision.md`, „The second half").
 *
 * Rules for the words: `visionTexte.ts`. German copy lives here, so a second
 * language can replace it without touching the page. Pure module.
 */
import { BEDINGUNGEN } from '#shared/utils/bedingungen'
import { listDe } from '#shared/utils/draftList/listDe'
import { grossDe, VISION_ANTWORT_STUFEN, VISION_UNABHAENGIG, visionZahlDe, zahlDe, type VisionStandardName } from './visionAenderungen'
import { VISION_WER_DE } from './visionTexte'

const { laws } = BEDINGUNGEN

/* ------------------------------------------------------------------ */
/* Wem es nützt                                                        */
/* ------------------------------------------------------------------ */

export const VISION_NUTZEN_DE = {
  heading: 'Eine gemeinsame Datenstruktur nützt allen',
  lead: 'Oft trifft eine Aufgabe mehrere Gesetzgeber zugleich, etwa wenn eine Richtlinie der EU umzusetzen ist. Heute voneinander zu wissen, ist mühsam. Mit derselben Datenstruktur wird es einfach.',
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

/** One of the four who have something to do: each task beside the standard it needs, and who shows already that it can be done. */
export interface VisionAufgabe {
  wer: string
  rolle: string
  aufgaben: readonly { was: string; standards: readonly VisionStandardName[] }[]
  schon: string
  /** The same institution's changes in the example (`VISION_INSTITUTIONEN`, by its place there). */
  beispiel: number
}

export const VISION_AUFGABEN: readonly VisionAufgabe[] = [
  {
    wer: 'Ministerien und Landesregierungen',
    rolle: 'schreiben den Entwurf und legen ihn dem Parlament vor',
    aufgaben: [
      { was: 'Entwurf, Frist und Regierungsvorlage ins RIS stellen, den Text in Paragraphen gegliedert', standards: ['RIS‑Format'] },
      { was: 'jeder Stellungnahme eine eigene feste Adresse geben (im Bund macht das das Parlament)', standards: ['ELI'] },
      { was: 'in der Vorlage auf den Entwurf verweisen und sagen, was aus jeder Anregung wurde', standards: ['ELI', 'ELI‑DL'] },
    ],
    schon: 'Der Bund stellt Entwürfe und Vorlagen seit 2004 ins RIS.',
    beispiel: 0,
  },
  {
    wer: 'Parlament und Landtage',
    rolle: 'beraten und beschließen',
    aufgaben: [
      { was: 'im eigenen Register als Daten zeigen, was geschieht: Einlangen, Ausschuss, Abstimmung, Beschluss', standards: ['ELI‑DL'] },
      { was: 'dort auch sagen, ob und bis wann man sich noch äußern kann', standards: ['ELI‑DL'] },
      { was: 'den beschlossenen Text veröffentlichen, bevor er im Gesetzblatt steht', standards: ['RIS‑Format'] },
    ],
    schon: 'Das Parlament des Bundes nennt jede Abstimmung nach Klubs. Vier Landtage zeigen den beschlossenen Text als eigenes Dokument.',
    beispiel: 1,
  },
  {
    wer: 'Bundeskanzleramt',
    rolle: 'betreibt das RIS',
    aufgaben: [
      { was: 'im RIS Platz schaffen für die Entwürfe und Vorlagen der Länder', standards: ['RIS‑Format'] },
      { was: 'beim Gesetzblatt Felder anbieten, die auf jede Station davor verweisen', standards: ['ELI'] },
      { was: 'alles auch in den gemeinsamen Standards Europas ausgeben', standards: ['Akoma Ntoso', 'ELI‑DL'] },
    ],
    schon: 'Das RIS nimmt die Gesetzblätter aller zehn an.',
    beispiel: 2,
  },
  {
    wer: 'Alle zehn gemeinsam',
    rolle: 'einigen sich auf zwei Regeln',
    aufgaben: [
      { was: 'wie jedes Dokument seine feste Adresse bekommt und jedes Verfahren seine Nummer', standards: ['ELI', 'ELI‑DL'] },
      { was: 'welche Angaben zu Frist, Stellungnahme und Antwort Pflicht sind', standards: ['ELI‑DL'] },
    ],
    schon: 'Für data.gv.at vereinbaren Bund, Länder, Städte und Gemeinden gemeinsame Regeln, in der Cooperation OGD Österreich.',
    beispiel: 3,
  },
]

export const VISION_WER_WAS_DE = {
  heading: 'Wer was ändern kann',
  ris: 'Bei den fertigen Gesetzen geht es schon: Bund und Länder stellen sie ins RIS, das Rechtsinformationssystem des Bundes. Alle haben dort dieselbe Datenstruktur, eine feste Adresse und eine offene Lizenz. Kein Land musste mitmachen, jedes hat es selbst beschlossen.',
  bild: {
    caption: 'Wer was ins RIS stellt',
    bund: 'Bund',
    laender: 'neun Länder',
    fertig: { name: 'Fertige Gesetze', wer: 'alle zehn' },
    davor: { name: 'Entwürfe und Vorlagen', wer: 'nur der Bund' },
  },
  aufgaben: 'Die Aufgaben für den Weg davor',
  aufgabenText: 'Wer welche übernehmen kann, beim Bund wie in jedem Land, und welcher Standard dazugehört:',
  spalten: { wer: 'Wer', aufgabe: 'Aufgabe', standard: 'Standard' },
  schon: 'Schon heute',
  imBeispiel: 'Im Beispiel Salzburg',
  alle: {
    text: 'Für alle gilt: eine offene Lizenz bei den Daten und ein Eintrag auf data.gv.at, dem Verzeichnis für offene Daten. Der Standard dafür heißt ',
    standard: 'DCAT‑AP' satisfies VisionStandardName,
  },
} as const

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
        `Im Beispiel Salzburg genügt für ${visionZahlDe('selbst')} von ${visionZahlDe()} Änderungen die Entscheidung einer einzigen Institution. ${grossDe(zahlDe(VISION_UNABHAENGIG.length))} davon hängen auch an keiner anderen Änderung: ${UNABHAENGIG_DE}. Weitere ${visionZahlDe('zwei')} brauchen eine Abmachung zwischen zwei Institutionen, nur ${visionZahlDe('alle')} eine Einigung aller zehn.`,
        'Jeder Entwurf, der im RIS steht, ist einer weniger, den man übersehen kann. Verlässlich wird die Suche aber erst, wenn alle zehn jeden Entwurf liefern.',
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
        'Steht ein Dokument an zwei Orten, hat es an beiden dieselbe feste Adresse. Rechtlich verbindlich bleibt das Gesetzblatt.',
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
    { jahr: '2025', name: 'Informationsfreiheit', text: 'Die Verwaltung veröffentlicht Informationen von allgemeinem Interesse von sich aus, mit Lizenz und über data.gv.at. Gesetzesentwürfe nennt das Gesetz nicht eigens.', gilt: 'gilt für die Verwaltung von Bund, Ländern und Gemeinden ab 5.000 Einwohnern, nicht die Landtage' },
  ],
  ziel: { name: 'Der ganze Weg eines Gesetzes als Daten', text: 'vom Entwurf bis ins Gesetzblatt, beim Bund und in jedem Land' },
} as const
