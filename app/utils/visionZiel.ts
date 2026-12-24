/**
 * The words of what is to be gained and what speaks for and against it
 * (24.12.2026): whom one data structure helps (the end of `/vision`), the
 * proof that it works (`/vision/luecken`), and on `/vision/aenderungen` the
 * worries with their answers and what has been decided already. The
 * checklist there stands in `visionHaekchen.ts`, the proposal with its
 * standards in `visionDatenstruktur.ts`.
 *
 * Rules for the words: `visionTexte.ts`. German copy lives here, so a second
 * language can replace it without touching the page. Pure module.
 */
import { BEDINGUNGEN } from '#shared/utils/bedingungen'
import { formatDateDe } from '#shared/utils/format'
import { VISION_ANTWORT_STUFEN } from './visionDatenstruktur'
import { VISION_WER_DE } from './visionTexte'

const { accounts } = BEDINGUNGEN
/** How many of the Bund's Vorlagen do not say what they took over, as on the first part: the ones that only name the Begutachtung, and the ones that do not mention it. */
const NICHTS_DAZU = accounts.classes[2]! + accounts.classes[3]!

/* ------------------------------------------------------------------ */
/* Wem es nützt                                                        */
/* ------------------------------------------------------------------ */

export const VISION_NUTZEN_DE = {
  heading: 'Eine gemeinsame Datenstruktur nützt allen',
  lead: 'Sich abzustimmen wird einfach, wenn alle zehn dieselben Angaben in derselben Ordnung veröffentlichen, als Daten, die Programme direkt abrufen können. Das ist mit einer gemeinsamen Datenstruktur gemeint.',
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
  selbst: 'Dafür gibt niemand Verantwortung ab: Jede Stelle entscheidet und veröffentlicht weiter selbst, nur in einer gemeinsamen Datenstruktur. Bei den fertigen Gesetzen ist es schon so. Sie stehen alle im RIS, und doch bestimmt jedes Land selbst, was in seinem Gesetzblatt steht.',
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
/* Dass es geht                                                        */
/* ------------------------------------------------------------------ */

export const VISION_RIS_DE = {
  heading: 'Eine gemeinsame Datenstruktur',
  text: 'Eine gemeinsame Datenstruktur bedeutet, dass Bund und Länder dieselben Angaben in derselben Ordnung veröffentlichen. Bei den fertigen Gesetzen ist das fast erreicht: Sie stehen alle im RIS, dem Rechtsinformationssystem des Bundes, im selben Format, mit fester Adresse und offener Lizenz. Verschieden ist dort nur noch, wie ein Gesetz auf seine Vorlage und auf die EU‑Richtlinie verweist. Auf dem Weg dorthin veröffentlicht jede Stelle auf ihre Weise. Nur der Bund stellt auch seine Entwürfe und Regierungsvorlagen ins RIS. Auch das Parlament stellt seine Angaben so bereit, dass Programme sie abrufen können. Sie sind aber anders aufgebaut als im RIS, und eine gemeinsame Nummer fehlt. Wer ein Gesetz verfolgen will, muss selbst herausfinden, was zusammengehört.',
  bild: {
    caption: 'Wer welche Station schon im RIS veröffentlicht',
    bund: 'Bund',
    laender: 'neun Länder',
  },
} as const

/* ------------------------------------------------------------------ */
/* Fragen und Einwände                                                 */
/* ------------------------------------------------------------------ */

/** A worry as a question, its answer in a line, and what stands behind it once opened. */
export interface VisionEinwand { frage: string; kurz: string; mehr: readonly string[] }

/**
 * First why at all, then in the order of what a reader stands to lose, to
 * pay and to do; the Bund's own question comes after. No answer counts the
 * boxes of the list: it holds whatever is ticked.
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
      kurz: 'Nein. Jede Institution entscheidet weiter selbst, was sie beschließt und ob sie mitmacht. Geteilt werden nur die Datenstruktur und der Ort für die Texte, das RIS.',
      mehr: [
        // Coordination takes nobody's responsibility, it is what keeps it.
        'Wer früh sieht, was die anderen vorbereiten, kann sich mit ihnen absprechen, bevor etwas beschlossen ist. Heute findet man erst im Gesetzblatt an einem gemeinsamen Ort, was ein anderes Land beschlossen hat. Für eine Absprache ist es dann zu spät.',
        'Das RIS zeigt, wie das geht. Der Bund betreibt es, und trotzdem macht jedes Land seine Gesetze selbst kund, im eigenen Landesgesetzblatt (Art. 97 B-VG). Dass es im RIS steht, hat jedes Land selbst beschlossen. Die Verfassung erlaubt es und schreibt es nicht vor (Art. 15 Abs. 7 B-VG).',
        'Was zur gemeinsamen Datenstruktur gehört, legen Bund und Länder miteinander fest. Manches würde neu veröffentlicht, etwa der beschlossene Text, die Lizenz und was aus jeder Stellungnahme wurde.',
        'Heute setzen andere den Weg eines Gesetzes aus vielen Websites zusammen: Medien, Forschung, Werkzeuge wie dieser Monitor. In der gemeinsamen Datenstruktur zeigt jede Stelle ihren Weg selbst, auch was sie gut macht.',
      ],
    },
    {
      frage: 'Was kostet das?',
      kurz: 'Eine Zahl für das Ganze kennen wir nicht. Das meiste sind Einträge oder neue Felder in Programmen, die es schon gibt.',
      mehr: [
        'Manches braucht gar kein Programm, etwa eine Lizenz, ein Eintrag auf data.gv.at oder ein Feld im RIS, das es schon gibt. Die Register der Landtage bekommen Felder dazu. Für Entwürfe, Vorlagen, Anträge und beschlossene Texte wird das RIS einmal für alle neun Länder erweitert, wie 2014 und 2015 für ihre Gesetzblätter. Am meisten Neues kommt bei den Stellungnahmen dazu, denn dafür gibt es noch keinen fertigen Standard.',
        'Einen Anhaltspunkt gibt data.gv.at, das Verzeichnis offener Daten. Es wurde für das Informationsfreiheitsgesetz ausgebaut, weil Bund, Länder und Gemeinden dort seit 2025 ihre Informationen eintragen. 2023 schätzte die Bundesregierung dafür 800.000 Euro einmalig und 500.000 Euro im Jahr. 2025 ging der Bundeskanzler davon aus, dass die Kosten weit darunter liegen.',
        'Ein geändertes Programm macht mehr Arbeit als ein ausgefülltes Feld: Jemand muss es beauftragen, prüfen und betreiben. Und auf Dauer bleibt, was kein Programm abnimmt: jeden Entwurf liefern, jede Abstimmung eintragen, auf jede Stellungnahme antworten.',
      ],
    },
    {
      frage: 'Müssen Land und Landtag ihre Websites aufgeben oder alles doppelt pflegen?',
      kurz: 'Weder noch. Jede Angabe wird nur einmal eingetragen, im RIS oder im eigenen Register. Die Website bleibt und zeigt sie von dort.',
      mehr: [
        'Das Parlament macht es schon so: Seine Website zeigt dieselben Angaben, die auch Programme dort abrufen können.',
        'Ein Landtag trägt weiter in sein Register ein. Ans RIS gehen nur die Texte mit ihren Angaben, wie heute beim Gesetzblatt: vom Land Entwurf und Vorlage, vom Landtag Anträge mit einem Gesetzestext und beschlossene Texte. Die Websites zeigen sie von dort oder verlinken sie.',
        'Steht ein Dokument trotzdem an zwei Orten, nennen beide dieselbe feste Adresse. Rechtlich verbindlich ist im RIS nur das Gesetzblatt. Entwürfe und Vorlagen stehen dort zur Information.',
      ],
    },
    {
      frage: 'Muss dann jede Stellungnahme einzeln beantwortet werden?',
      kurz: 'Nein. Steht derselbe Wunsch in vielen Stellungnahmen, reicht eine Antwort für alle. Vorkommen soll aber jede mindestens einmal.',
      mehr: [
        `Vier Stufen reichen dafür: ${VISION_ANTWORT_STUFEN.join(', ')}. Dazu ein Satz, warum. Eine Stellungnahme, die nur zustimmt, wird zur Kenntnis genommen.`,
        'Für die meisten Stellen ist das neue Arbeit, und sie fällt bei jeder Vorlage an. Ein Teil davon geschieht schon: In Niederösterreich sagen acht der letzten zehn Vorlagen mit Stellungnahmen von mindestens einer, was daraus wurde, in Salzburg neun. In der Liste oben gibt es das Häkchen, wenn fünf Vorlagen in Folge auf jede Stellungnahme antworten.',
        'Der Nationalrat hat die Bundesregierung 2017 ersucht, in der Regierungsvorlage kurz zu begründen, welchen Anregungen sie gefolgt ist. Unser Vorschlag geht weiter: Auch was nicht übernommen wurde, soll dort stehen.',
      ],
    },
    {
      frage: 'Braucht es dafür neue Gesetze?',
      kurz: 'In Salzburg haben wir die Gesetze durchgesehen und nichts gefunden, wofür es ein neues bräuchte. Dort reichen Anweisungen im eigenen Haus, Entscheidungen im Landtag und Vereinbarungen zwischen den Stellen.',
      mehr: [
        'Im RIS dürfen auch Daten stehen, die nur über das Recht von Bund, Ländern und Gemeinden informieren (§ 13 Bundesgesetzblattgesetz). So steht dort das geltende Recht aller neun Länder. Der Bund stellt seit 2004 auch seine Entwürfe hinein.',
        'Beim Gesetzblatt war mehr nötig, weil es rechtlich verbindlich ist. Dafür wurde 2012 die Verfassung ergänzt. Ein Entwurf ist nicht verbindlich, er informiert nur.',
        'In Salzburg ist manches schon geregelt: Was der Landtag behandelt, veröffentlicht die Präsidentin oder der Präsident (§ 30 Abs. 5 Landtags-Geschäftsordnungsgesetz), und Entwürfe darf man grundsätzlich weiterverwenden (§§ 11 und 15 DDSG-Gesetz). Das ist unsere Lesart, keine Rechtsauskunft.',
      ],
    },
    {
      frage: 'Muss ein Land oder ein Landtag warten, bis alle mitmachen?',
      kurz: 'Nein. Fehlende Angaben kann jede Stelle sofort bei sich ergänzen, etwa den Beginn der Frist, den Verweis auf den Entwurf oder eine Lizenz.',
      mehr: [
        'Für die gemeinsame Datenstruktur braucht es bei den Texten das RIS, bei Stellungnahmen und Verfahren eine gemeinsame Regel. Was bis dahin ergänzt ist, wird später übernommen und muss nicht neu erhoben werden.',
        'Jeder Entwurf, der im RIS steht, ist einer weniger, den man übersehen kann. Verlässlich wird die Suche aber erst, wenn alle zehn jeden Entwurf liefern.',
      ],
    },
    {
      frage: 'Wer legt die gemeinsame Datenstruktur fest?',
      kurz: 'Bund und Länder miteinander, ihre Regierungen und Parlamente. Für das meiste gibt es schon Standards, nur für die Stellungnahmen noch keinen fertigen.',
      mehr: [
        'Für Stellungnahmen zu Gesetzen haben wir auch anderswo in Europa keinen fertigen Standard gefunden. Eine Grundlage gibt es: ELI‑DL beschreibt, wer etwas tut, wann und mit welchem Ergebnis. Welche Arten von Ereignissen und Dokumenten es gibt, legt jeder Staat selbst fest. Österreich kann also selbst bestimmen, welche Angaben zu Frist, Stellungnahme und Antwort dazugehören. Unser Vorschlag dafür steht oben.',
        'Dass sich alle Ebenen auf gemeinsame Angaben einigen können, zeigt data.gv.at: Was dort bei jedem Eintrag steht, haben Arbeitsgruppen von Bund, Ländern, Städten und Gemeinden festgelegt.',
        'Zur Einigung gehört auch, wer die gemeinsame Regel in Österreich betreut. Bei fertigen Gesetzen ist es das Bundeskanzleramt, denn es betreibt das RIS. Für den Weg davor haben wir keine zuständige Stelle gefunden.',
      ],
    },
    {
      frage: 'Ist der Bund nicht schon am Ziel?',
      kurz: 'Noch nicht. Seine Entwürfe und Regierungsvorlagen stehen schon im RIS. Es fehlen feste Adressen, eine gemeinsame Verfahrensnummer mit dem Parlament und meist auch die Antworten auf die Stellungnahmen.',
      mehr: [
        'Derselbe Entwurf steht im RIS und beim Parlament, aber ohne gemeinsame Verfahrensnummer. Einzelne fehlen im RIS. Eine feste Adresse nach dem Standard ELI bekommt dort erst, was im Gesetzblatt steht. Das Parlament veröffentlicht Stellungnahmen und Verfahren so, dass Programme sie abrufen können, aber anders aufgebaut als das RIS.',
        `Von den ${accounts.vorlagen} Regierungsvorlagen dieser Gesetzgebungsperiode, die aus einem begutachteten Entwurf entstanden, sagen ${NICHTS_DAZU} nicht, was sie aus der Begutachtung übernommen haben. Gezählt ist das am ${formatDateDe(accounts.readOn)}.`,
      ],
    },
    {
      frage: 'Was kann eine gemeinsame Datenstruktur nicht?',
      kurz: 'Sie entscheidet nichts, und sie zeigt nur, was veröffentlicht wird. Was sonst noch besprochen wurde, steht nicht darin.',
      mehr: [
        'Organisationen mit eigenen Fachleuten für Daten nützen sie früher als ein kleiner Verein. Darum braucht es eine offene Lizenz und Werkzeuge, die dieselben Daten allen zeigen, kostenlos und mit offenem Quelltext wie dieser Monitor.',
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
    { jahr: '2014', name: 'Landesgesetzblätter im RIS', text: 'Vier Länder machen ihre Gesetze ab 2014 im RIS kund, die anderen fünf ab 2015. Dafür wurde es schon einmal für die Länder erweitert.', gilt: 'gilt in allen neun Ländern, jedes hat es selbst beschlossen' },
    { jahr: '2017', name: 'Entschließung 200/E', text: 'Jede Regierungsvorlage soll kurz begründen, welchen Anregungen aus der Begutachtung sie folgt.', gilt: 'Bitte des Nationalrats an die Bundesregierung, alle Klubs dafür' },
    { jahr: '2021', name: 'Offene Daten im Parlament', text: 'Die Parlamentsdirektion setzt sich das Ziel: „Die Entstehung von Gesetzen wird vollständig und verlinkt veröffentlicht.“ Eine Nummer, die Parlament und RIS gemeinsam verwenden, gibt es bis heute nicht.', gilt: 'Konzept der Parlamentsdirektion' },
    { jahr: '2024', name: 'Gemeinsame Angaben für data.gv.at', text: 'Arbeitsgruppen von Bund, Ländern, Städten und Gemeinden legen fest, was bei jedem Eintrag steht, nach dem europäischen Standard DCAT‑AP.', gilt: 'gilt für Einträge auf data.gv.at' },
    { jahr: '2024', name: 'Informationsfreiheit', text: 'Die Verwaltung veröffentlicht Informationen von allgemeinem Interesse von sich aus, mit Lizenz und über data.gv.at, das Parlament auf seiner Website. Gesetzesentwürfe nennt das Gesetz nicht eigens.', gilt: 'gilt seit September 2025 für Bund, Länder und Gemeinden ab 5.000 Einwohnern, nicht für die Landtage' },
    { jahr: '2025', name: 'Regierungsprogramm', text: 'Das RIS soll weiter ausgebaut werden, „als zentrale Plattform für Veröffentlichungen von Bund, Ländern und Gemeinden“. Entwürfe nennt es dabei nicht.', gilt: 'Vorhaben der Bundesregierung bis 2029' },
  ],
  ziel: { name: 'Der ganze Weg eines Gesetzes in einer gemeinsamen Datenstruktur, beim Bund und in jedem Land', text: 'Den nächsten Beitrag dazu kann jede Stelle für sich leisten. Womit sie anfangen kann, steht oben in ihrer Liste.' },
} as const
