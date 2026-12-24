/**
 * The words of what is to be gained and what speaks for and against it:
 * whom one data structure helps (the end of `/vision`), and all of
 * `/vision/aenderungen` but its thirteen changes, which stand in
 * `visionAenderungen.ts` (24.12.2026): the proof that it works, the
 * standards, the worries with their answers, what has been decided already.
 *
 * Rules for the words: `visionTexte.ts`. German copy lives here, so a second
 * language can replace it without touching the page. Pure module.
 */
import { BEDINGUNGEN } from '#shared/utils/bedingungen'
import { listDe } from '#shared/utils/draftList/listDe'
import { grossDe, VISION_ANTWORT_STUFEN, VISION_UNABHAENGIG, visionZahlDe, zahlDe, type VisionStandardName } from './visionAenderungen'
import { VISION_WER_DE } from './visionTexte'

const { accounts } = BEDINGUNGEN
/** How many of the Bund's Vorlagen say nothing about what they took over, as on the first part. */
const NICHTS_DAZU = accounts.classes[3]

/* ------------------------------------------------------------------ */
/* Wem es nützt                                                        */
/* ------------------------------------------------------------------ */

export const VISION_NUTZEN_DE = {
  heading: 'Eine gemeinsame Datenstruktur nützt allen',
  lead: 'Oft trifft eine Aufgabe mehrere Gesetzgeber zugleich, etwa wenn eine Richtlinie der EU umzusetzen ist. Heute ist es mühsam, voneinander zu wissen. Einfach wird es, wenn alle zehn dieselben Angaben in derselben Ordnung veröffentlichen, als Daten, die Programme direkt abrufen können. Das ist mit einer gemeinsamen Datenstruktur gemeint.',
  /**
   * The two pictures (`VisionAufbau`): ten sheets, today with ten strokes of
   * the marker, in the goal with one. `marke` wears the same yellow in the
   * sentence, and so says what the strokes stand for.
   */
  aufbau: {
    heute: { name: 'Heute', zahl: '10', text: 'Websites, und jede ist anders gebaut. Wo ', marke: 'das Ende der Frist', danach: ' steht, muss man auf jeder neu herausfinden.' },
    ziel: { name: 'Ziel', zahl: '1', text: 'Abfrage genügt, weil jede Angabe bei allen zehn am selben Platz steht.', marke: '', danach: '' },
  },
  // One shared structure is no central office, and the RIS is the proof: run
  // by the Bund, filled by each Land with what it decided itself.
  selbst: 'Dafür gibt niemand etwas aus der Hand: Jede Stelle veröffentlicht weiter selbst, gemeinsam ist nur die Datenstruktur. Bei den fertigen Gesetzen ist es schon so. Sie stehen alle im RIS, und doch bestimmt jedes Land selbst, was in seinem Gesetzblatt steht.',
  gruppen: [
    {
      heading: VISION_WER_DE.lebt,
      zeilen: [
        { wer: 'Menschen und Vereine', text: 'finden mit einer Suche alles, was zu ihrem Thema gerade in Begutachtung ist, beim Bund und in allen neun Ländern. Später sehen sie, was aus ihrer Stellungnahme wurde.' },
        { wer: 'Gemeinden', text: 'sehen selbst und früh, welche Aufgaben ein neues Gesetz ihnen bringt.' },
        { wer: 'Unternehmen', text: 'sehen früh, wo sich Regeln ändern, etwa im Baurecht der neun Länder, und können sich darauf einstellen.' },
        { wer: 'Medien und Forschung', text: 'reden über dieselben Fakten, statt sie erst zusammenzusuchen.' },
      ],
    },
    {
      heading: VISION_WER_DE.macht,
      zeilen: [
        { wer: 'Ministerien und Landesregierungen', text: 'sehen, was die anderen gerade vorbereiten, und lernen von ihren Entwürfen, ohne etwas übernehmen zu müssen.' },
        { wer: 'Nationalrat und Landtage', text: 'sehen, was die Regierung nach der Begutachtung geändert hat und was andere zum selben Thema beschlossen haben.' },
        { wer: 'Die Verwaltung', text: 'erfasst jede Angabe nur einmal. Sie wandert vom Entwurf bis ins Gesetzblatt mit, und was veröffentlicht ist, muss niemand auf Anfrage heraussuchen.' },
        { wer: 'Österreich in der EU', text: 'kann für jede Richtlinie zeigen, wer sie schon umgesetzt hat, und sieht, wo noch etwas fehlt, bevor eine Frist versäumt ist.' },
      ],
    },
  ],
} as const

/* ------------------------------------------------------------------ */
/* Dass es geht, und womit                                             */
/* ------------------------------------------------------------------ */

export const VISION_RIS_DE = {
  heading: 'Bei den fertigen Gesetzen geht es schon',
  text: 'Bund und Länder veröffentlichen sie im RIS, dem Rechtsinformationssystem des Bundes, alle in einer gemeinsamen Datenstruktur, also dieselben Angaben in derselben Ordnung, mit fester Adresse und offener Lizenz. Jedes Land hat das selbst beschlossen.',
  bild: {
    caption: 'Wer was ins RIS stellt',
    bund: 'Bund',
    laender: 'neun Länder',
    fertig: { name: 'Fertige Gesetze', wer: 'alle zehn' },
    davor: { name: 'Entwürfe und Vorlagen', wer: 'nur der Bund' },
  },
} as const

/** The standards the changes name, for who puts them in place: what each settles, where it is used, and its own description. */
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
      text: 'Internationaler Standard für den Text von Gesetzen, seit 2018. Die Schweiz gibt neue Gesetze darin aus.',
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

/** „Nr. 4, 6 und 9": the changes that wait for nobody; each number becomes a link (`VisionText`). */
const UNABHAENGIG_DE = `Nr. ${listDe(VISION_UNABHAENGIG.map((a) => String(a.nr)))}`

export const VISION_EINWAENDE_DE = {
  heading: 'Fragen und Einwände',
  lead: 'Die größte Sorge zuerst. Jede Antwort lässt sich öffnen und zeigt, worauf sie sich stützt.',
  liste: [
    {
      frage: 'Geben die Länder damit Kontrolle ab?',
      kurz: 'Nein. Jede Stelle entscheidet weiter selbst, was sie beschließt. Gemeinsam ist, wie sie es veröffentlicht.',
      mehr: [
        'Das RIS zeigt, wie das geht: Jedes Land macht seine Gesetze selbst kund, im eigenen Landesgesetzblatt (Art. 97 B-VG). Trotzdem stehen alle zehn Gesetzblätter in einer gemeinsamen Datenstruktur an einem Ort. Zuständigkeit hat dabei niemand abgegeben.',
        'In einigen Punkten ginge es auch darum, dass etwas Neues veröffentlicht wird, etwa das Ende der Frist, der beschlossene Text, die Lizenz und was aus den Stellungnahmen wurde.',
      ],
    },
    {
      frage: 'Muss ein Land warten, bis alle mitmachen?',
      kurz: 'Nein. Vieles kann jede Institution allein ändern, und mit jedem Land wird die Suche für alle kürzer.',
      mehr: [
        `Im Beispiel Salzburg entscheidet über ${visionZahlDe('selbst')} von ${visionZahlDe()} Änderungen eine Institution allein. ${grossDe(zahlDe(VISION_UNABHAENGIG.length))} davon wirken sofort (${UNABHAENGIG_DE}), die anderen erst ganz, wenn eine zweite Änderung dazukommt. Nur ${visionZahlDe('alle')} brauchen eine Einigung von Bund und Ländern.`,
        'Jeder Entwurf, der im RIS steht, ist einer weniger, den man übersehen kann. Verlässlich wird die Suche aber erst, wenn alle zehn jeden Entwurf liefern.',
      ],
    },
    {
      frage: 'Ist der Bund nicht schon am Ziel?',
      kurz: 'Nein. Er stellt Entwürfe und Vorlagen schon ins RIS, aber manche Änderung betrifft auch ihn.',
      mehr: [
        'Seine Entwürfe stehen im RIS und beim Parlament, aber ohne gemeinsame Nummer. Einzelne fehlen im RIS. Eine feste Adresse nach dem Standard ELI bekommt dort erst, was im Gesetzblatt steht.',
        `Und von den ${accounts.vorlagen} Regierungsvorlagen dieser Gesetzgebungsperiode, die aus einem begutachteten Entwurf entstanden, sagen ${NICHTS_DAZU} nichts darüber, was sie aus der Begutachtung übernommen haben.`,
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
      kurz: 'Eine Zahl kennen wir nicht. Klein sind eine Lizenz, ein Eintrag auf data.gv.at oder ein ausgefülltes Feld im RIS. Größer ist alles, wofür ein Programm umgebaut wird.',
      mehr: [
        'Dazu kommen neue Abläufe und Schulung. Entwürfe und Vorlagen könnte das RIS für alle aufnehmen, wie heute die Gesetzblätter. Dann müsste nicht jedes Land selbst bauen. Ihr Register führen Parlament und Landtage weiter selbst, dort braucht jeder neue Eintrag auch ein geändertes Programm.',
        'Neu erfunden werden muss wenig: Für den Text reicht das Format, in dem im RIS schon die Gesetzblätter stehen. Das haben wir an einem Gesetz aus Salzburg und einem Entwurf des Bundes verglichen.',
      ],
    },
    {
      frage: 'Müssen Land und Landtag ihre Websites aufgeben?',
      kurz: 'Nein. Sie bleiben, zum Lesen. Neu ist, dass dieselben Angaben auch in der gemeinsamen Datenstruktur abrufbar sind.',
      mehr: [
        'Steht ein Dokument an zwei Orten, nennen beide dieselbe feste Adresse. Rechtlich verbindlich bleibt das Gesetzblatt.',
        'Heute setzen andere den Weg eines Gesetzes aus diesen Websites zusammen: Medien, Forschung, Werkzeuge wie dieser Monitor. Mit eigenen Daten zeigt jede Stelle ihren Weg selbst, auch was sie gut macht.',
      ],
    },
    {
      frage: 'Muss dann jede Stellungnahme einzeln beantwortet werden?',
      kurz: 'Nicht jede Stellungnahme, aber jede Anregung. Gleiche Anregungen bekommen eine gemeinsame Antwort.',
      mehr: [
        `Vier Stufen reichen dafür: ${VISION_ANTWORT_STUFEN.join(', ')}. Dazu ein Satz, warum.`,
        'Für die meisten Stellen wäre das neu und mehr als ein Format. Den Bund hat der Nationalrat 2017 gebeten, in jeder Regierungsvorlage kurz zu begründen, welchen Anregungen sie folgt. In Salzburg beschreibt die Vorlage das Ergebnis der Begutachtung schon heute.',
      ],
    },
    {
      frage: 'Gibt es für das Mitreden überhaupt einen Standard?',
      kurz: 'Einen fertigen haben wir nicht gefunden, auch nicht anderswo in Europa. Eine Grundlage gibt es: ELI‑DL.',
      mehr: [
        'ELI‑DL beschreibt Verfahren und ihre Ereignisse. Welche Arten von Fristen und Stellungnahmen es gibt, überlässt er jedem Staat. Österreich kann also selbst festlegen, welche Angaben Pflicht sind (Nr. 13).',
        'Verwendet wird ELI‑DL heute vom Europäischen Parlament, und wer ihn weiter pflegt, ist offen. Darum gehört zur gemeinsamen Regel auch, wer sie in Österreich betreut.',
      ],
    },
    {
      frage: 'Was ist mit Datenschutz und Urheberrecht?',
      kurz: 'Privatpersonen sollen gezählt und nur mit ihrer Einwilligung genannt werden.',
      mehr: [
        'Eine Stellungnahme gehört denen, die sie schreiben. Darum soll schon beim Einreichen gefragt werden, ob sie weiterverwendet werden darf.',
      ],
    },
    {
      frage: 'Was kann eine gemeinsame Datenstruktur nicht?',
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
  lead: 'Eine Zusage für eine gemeinsame Datenstruktur auf dem ganzen Weg eines Gesetzes haben wir nicht gefunden. Aber diese Beschlüsse gehen in dieselbe Richtung:',
  liste: [
    { jahr: '1999', name: 'Konsultationsmechanismus', text: 'Der Bund schickt seine Entwürfe allen Ländern, jedes Land seine dem Bund. Für die Antwort bleiben mindestens vier Wochen.', gilt: 'gilt für Bund, Länder und Gemeinden' },
    { jahr: '2001', name: 'E-Recht', text: 'Die Bundesregierung beschließt einen durchgehend elektronischen Weg vom Entwurf bis zur Kundmachung.', gilt: 'gilt für den Bund' },
    { jahr: '2012', name: 'Feste Adressen für Gesetze (ELI)', text: 'Der Rat der EU regt sie an, Österreich verwendet sie im RIS.', gilt: 'EU, freiwillig' },
    { jahr: '2017', name: 'Entschließung 200/E', text: 'Jede Regierungsvorlage soll kurz begründen, welchen Anregungen aus der Begutachtung sie folgt.', gilt: 'Bitte des Nationalrats an die Bundesregierung, alle Klubs dafür' },
    { jahr: '2024', name: 'Informationsfreiheit', text: 'Die Verwaltung veröffentlicht Informationen von allgemeinem Interesse von sich aus, mit Lizenz und über data.gv.at, das Parlament auf seiner Website. Gesetzesentwürfe nennt das Gesetz nicht eigens.', gilt: 'gilt seit September 2025 für Bund, Länder und Gemeinden ab 5.000 Einwohnern, nicht für die Landtage' },
    { jahr: '2025', name: 'Regierungsprogramm', text: 'Das RIS soll weiter ausgebaut werden, „als zentrale Plattform für Veröffentlichungen von Bund, Ländern und Gemeinden“. Entwürfe nennt es dabei nicht.', gilt: 'Vorhaben der Bundesregierung bis 2029' },
  ],
  ziel: { name: 'Der ganze Weg eines Gesetzes in einer gemeinsamen Datenstruktur, beim Bund und in jedem Land', text: 'Den nächsten Punkt auf dieser Linie kann eine einzige Institution setzen.' },
} as const
