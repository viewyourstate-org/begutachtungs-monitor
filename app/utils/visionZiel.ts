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
import { formatDateDe } from '#shared/utils/format'
import { grossDe, VISION_AENDERUNGEN, VISION_ANTWORT_STUFEN, VISION_UNABHAENGIG, VISION_WER_MIT, visionZahlDe, zahlDe, type VisionStandardName } from './visionAenderungen'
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
      text: 'Erweitert ELI um Entwürfe und Verfahren: wer etwas tut, wann, mit welchem Ergebnis und unter welcher Nummer. Fassung 3 von 2023, verwendet vom Europäischen Parlament. Verantwortlich ist die ELI Task Force. Ob eine weitere Fassung kommt, ist offen.',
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
/** How many one institution decides alone, for the count of those that wait for something else. */
const ALLEIN = VISION_AENDERUNGEN.filter((a) => VISION_WER_MIT[a.braucht] === 'selbst').length

/**
 * First why at all, then in the order of what a reader stands to lose, to
 * pay and to do; the Bund's own question comes after. Few numbers of
 * changes: the answers hold for the list whatever it counts.
 */
export const VISION_EINWAENDE_DE = {
  heading: 'Fragen und Einwände',
  lead: 'Jede Antwort lässt sich öffnen.',
  liste: [
    {
      frage: 'Es ist doch schon alles veröffentlicht. Warum reicht das nicht?',
      kurz: 'Vieles ist veröffentlicht, aber bis zum Gesetzblatt macht es jede Stelle anders. Wer den Weg eines Gesetzes verfolgt, muss jede Angabe einzeln suchen, und manche steht nirgends.',
      mehr: [
        'Auch ein Programm muss auf jeder Website und in jedem PDF erst suchen, und dabei passieren Fehler. Baut eine Stelle ihre Website um, findet es dort nichts mehr, bis jemand nachbessert.',
        'Was nirgends steht, findet auch KI nicht, etwa was aus einer Anregung wurde.',
        'Dieser Monitor braucht heute für jedes Land ein eigenes Leseprogramm. Mit einer gemeinsamen Datenstruktur genügt eines für alle.',
      ],
    },
    {
      frage: 'Geben Länder und Landtage damit Kontrolle ab?',
      kurz: 'Nein. Jede Institution entscheidet weiter selbst, was sie beschließt und ob sie mitmacht. Gemeinsam ist nur die Datenstruktur.',
      mehr: [
        'Das RIS zeigt, wie das geht. Der Bund betreibt es, und trotzdem macht jedes Land seine Gesetze selbst kund, im eigenen Landesgesetzblatt (Art. 97 B-VG). Dass es im RIS steht, hat jedes Land selbst beschlossen. Die Verfassung erlaubt es und schreibt es nicht vor (Art. 15 Abs. 7 B-VG).',
        'Was zur gemeinsamen Datenstruktur gehört, legen Bund und Länder miteinander fest. Manches würde neu veröffentlicht, etwa der beschlossene Text, die Lizenz und was aus jeder Anregung wurde.',
        'Heute setzen andere den Weg eines Gesetzes aus vielen Websites zusammen: Medien, Forschung, Werkzeuge wie dieser Monitor. In der gemeinsamen Datenstruktur zeigt jede Stelle ihren Weg selbst, auch was sie gut macht.',
      ],
    },
    {
      frage: 'Was kostet das?',
      kurz: 'Eine Zahl für das Ganze kennen wir nicht. Das meiste sind Einträge oder neue Felder in Programmen, die es schon gibt. Und Programmieren geht heute schneller als früher, weil KI dabei hilft.',
      mehr: [
        'Manches braucht gar kein Programm, etwa eine Lizenz, ein Eintrag auf data.gv.at oder ein Feld im RIS, das es schon gibt. Die Register der Landtage bekommen Felder dazu. Für Entwürfe und Vorlagen wird das RIS einmal für alle neun Länder erweitert, wie 2014 für ihre Gesetzblätter. Am meisten Neues kommt bei den Stellungnahmen dazu, denn dafür gibt es noch keinen Standard.',
        'Einen Anhaltspunkt gibt data.gv.at, das Verzeichnis offener Daten. Es wurde für das Informationsfreiheitsgesetz ausgebaut, weil Bund, Länder und Gemeinden dort seit 2025 ihre Informationen eintragen. 2023 schätzte die Bundesregierung dafür 800.000 Euro einmalig und 500.000 Euro im Jahr. 2025 ging der Bundeskanzler davon aus, dass die Kosten weit darunter liegen.',
        'Auch dieser Monitor ist mit Hilfe von KI entstanden. Er liest die Entwürfe des Bundes und aller neun Länder, obwohl jede Stelle sie anders veröffentlicht. Mehr Arbeit als ein ausgefülltes Feld ist ein geändertes Programm trotzdem: Jemand muss es beauftragen, prüfen und betreiben.',
        'Auf Dauer bleibt, was kein Programm abnimmt: jeden Entwurf liefern, jede Abstimmung eintragen, jede Anregung beantworten. Dafür muss niemand mehr auf Anfrage heraussuchen, was schon veröffentlicht ist.',
      ],
    },
    {
      frage: 'Müssen Land und Landtag ihre Websites aufgeben oder alles doppelt pflegen?',
      kurz: 'Weder noch. Jede Angabe wird nur einmal eingetragen, in der gemeinsamen Datenstruktur. Die Website bleibt und zeigt sie von dort.',
      mehr: [
        'Das Parlament macht es schon so, in eigener Datenstruktur: Seine Website zeigt dieselben Angaben, die auch Programme dort abrufen können.',
        'Ein Landtag trägt weiter in sein Register ein, und nur dort. Ein Land liefert Entwurf und Vorlage ans RIS, wie heute sein Gesetzblatt, und zeigt sie auf seiner Website von dort oder verlinkt sie.',
        'Steht ein Dokument trotzdem an zwei Orten, nennen beide dieselbe feste Adresse. Rechtlich verbindlich ist im RIS nur das Gesetzblatt. Entwürfe und Vorlagen stehen dort zur Information.',
      ],
    },
    {
      frage: 'Muss dann jede Stellungnahme einzeln beantwortet werden?',
      kurz: 'Nein. Eine Antwort bekommt jede Anregung, also jeder Änderungswunsch. Steht derselbe Wunsch in vielen Stellungnahmen, reicht eine Antwort für alle.',
      mehr: [
        `Vier Stufen reichen dafür: ${VISION_ANTWORT_STUFEN.join(', ')}. Dazu ein Satz, warum.`,
        'Für die meisten Stellen ist das neue Arbeit. Sie fällt an, wenn die Vorlage geschrieben wird. In Salzburg beschreibt jede Vorlage schon heute, was die Begutachtung ergab.',
        'Die Bundesregierung hat der Nationalrat 2017 ersucht, in der Regierungsvorlage kurz zu begründen, welchen Anregungen sie gefolgt ist. Das Ziel geht weiter und nennt auch, was nicht übernommen wurde.',
      ],
    },
    {
      frage: 'Braucht es dafür neue Gesetze?',
      kurz: 'Im Beispiel Salzburg haben wir keine Änderung gefunden, die ein neues Gesetz verlangt. Meist reicht eine Anweisung im eigenen Haus oder eine Entscheidung des Landtags.',
      mehr: [
        'Im RIS dürfen auch Daten stehen, die nur über das Recht von Bund, Ländern und Gemeinden informieren (§ 13 Bundesgesetzblattgesetz). So steht dort das geltende Recht aller neun Länder. Der Bund stellt seit 2004 auch seine Entwürfe hinein.',
        'Beim Gesetzblatt war mehr nötig, weil es rechtlich verbindlich ist. Dafür wurde 2012 die Verfassung ergänzt. Ein Entwurf ist nicht verbindlich, er informiert nur.',
        'Worauf sich jede Änderung stützt, steht oben im Beispiel. Das ist unsere Lesart, keine Rechtsauskunft.',
      ],
    },
    {
      frage: 'Muss ein Land oder ein Landtag warten, bis alle mitmachen?',
      kurz: `Nein. Im Beispiel Salzburg entscheidet über ${visionZahlDe('selbst')} von ${visionZahlDe()} Änderungen eine Institution allein, und ${zahlDe(VISION_UNABHAENGIG.length)} davon wirken sofort.`,
      mehr: [
        `Sofort wirken ${UNABHAENGIG_DE}. Für jede davon gibt es schon einen Standard, darum bleibt die Arbeit gültig, auch wenn später mehr dazukommt. Die anderen ${zahlDe(ALLEIN - VISION_UNABHAENGIG.length)} wirken erst ganz, wenn noch etwas dazukommt. ${grossDe(visionZahlDe('zwei'))} Änderungen vereinbaren zwei Institutionen miteinander, und nur ${visionZahlDe('alle')} brauchen eine Einigung von Bund und Ländern.`,
        'Jeder Entwurf, der im RIS steht, ist einer weniger, den man übersehen kann. Verlässlich wird die Suche aber erst, wenn alle zehn jeden Entwurf liefern.',
      ],
    },
    {
      frage: 'Wer legt die gemeinsame Datenstruktur fest?',
      kurz: 'Bund und Länder miteinander, ihre Regierungen und Parlamente. Für das meiste gibt es schon Standards, nur für das Mitreden noch keinen fertigen.',
      mehr: [
        'Für das Mitreden an Gesetzen haben wir auch anderswo in Europa keinen fertigen Standard gefunden. Eine Grundlage gibt es: ELI‑DL beschreibt Verfahren und ihre Ereignisse. Welche Arten von Ereignissen und Dokumenten es gibt, legt jeder Staat selbst fest. Österreich kann also selbst bestimmen, welche Angaben zu Frist, Stellungnahme und Antwort dazugehören (Nr. 13).',
        'Verwendet wird ELI‑DL heute vom Europäischen Parlament. Verantwortlich ist die Arbeitsgruppe hinter ELI, die ELI Task Force. Die letzte Fassung ist von 2023, und ob eine weitere kommt, ist offen. Darum gehört zur Einigung auch, wer die gemeinsame Regel in Österreich betreut.',
      ],
    },
    {
      frage: 'Ist der Bund nicht schon am Ziel?',
      kurz: 'Noch nicht. Seine Entwürfe und Regierungsvorlagen stehen schon im RIS. Es fehlen feste Adressen, eine gemeinsame Nummer mit dem Parlament und meist auch die Antwort auf die Anregungen.',
      mehr: [
        'Derselbe Entwurf steht im RIS und beim Parlament, aber ohne gemeinsame Nummer. Einzelne fehlen im RIS. Eine feste Adresse nach dem Standard ELI bekommt dort erst, was im Gesetzblatt steht.',
        `Von den ${accounts.vorlagen} Regierungsvorlagen dieser Gesetzgebungsperiode, die aus einem begutachteten Entwurf entstanden, sagen ${NICHTS_DAZU} nichts darüber, was sie aus der Begutachtung übernommen haben. Gezählt ist das am ${formatDateDe(accounts.readOn)}.`,
      ],
    },
    {
      frage: 'Was kann eine gemeinsame Datenstruktur nicht?',
      kurz: 'Sie entscheidet nichts, und sie zeigt nur, was veröffentlicht wird. Was sonst noch besprochen wurde, steht nicht darin.',
      mehr: [
        'Wer Fachleute für Daten hat, nützt sie früher als ein kleiner Verein. Darum braucht es eine offene Lizenz und Werkzeuge, die dieselben Daten allen zeigen, kostenlos und mit offenem Quelltext wie dieser Monitor.',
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
