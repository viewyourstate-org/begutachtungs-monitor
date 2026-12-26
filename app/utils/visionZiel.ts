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
import { VISION_VORLAGEN_OHNE_ANTWORT, VISION_WER_DE } from './visionTexte'

const { accounts } = BEDINGUNGEN

/* ------------------------------------------------------------------ */
/* Wem es nützt                                                        */
/* ------------------------------------------------------------------ */

/**
 * WHAT A GROUP GAINS HAS TO COME FROM THE DATA STRUCTURE (maintainer): no
 * longer Frist, since data makes none longer, no product a company could
 * build, and no words with a quarrel in them.
 */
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
    ziel: { name: 'Ziel', zahl: '1', text: 'Suche genügt, weil jede Angabe bei allen zehn am selben Platz steht.', marke: '', danach: '' },
  },
  // One shared structure is no central office, and the RIS is the proof: run
  // by the Bund, filled by each Land with what it decided itself.
  selbst: 'Bei den fertigen Gesetzen ist es schon so. Sie stehen alle im RIS, und jedes Land bestimmt weiter selbst, was in seinem Gesetzblatt steht.',
  gruppen: [
    {
      heading: VISION_WER_DE.lebt,
      zeilen: [
        { wer: 'Menschen und Vereine', text: 'finden mit einer Suche alles, was zu ihrem Thema gerade in Begutachtung ist, beim Bund und in allen neun Ländern. Später sehen sie, was aus ihrer Stellungnahme wurde.' },
        { wer: 'Gemeinden', text: 'sehen früh, welche Aufgaben ein neues Gesetz ihnen bringt.' },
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
  text: 'Eine gemeinsame Datenstruktur bedeutet, dass Bund und Länder dieselben Angaben in derselben Ordnung veröffentlichen. Beim Gesetzblatt ist das fast erreicht: Alle zehn stellen es im selben Format ins RIS, das Rechtsinformationssystem des Bundes. Davor veröffentlicht jede Stelle auf ihre Weise. Nur der Bund stellt auch Entwürfe und Regierungsvorlagen ins RIS. Das Parlament hat eigene Daten, die Programme abrufen können, aber anders aufgebaut und ohne gemeinsame Nummer. Was zusammengehört, muss man selbst herausfinden.',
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
 *
 * They stand on the page because who gets the link at a ministry asks just
 * these first. A closed line settles its worry and raises no other:
 * „Dieselben Angaben auch in der gemeinsamen Datenstruktur" was heard as
 * entering everything twice, while each entry is made once.
 */
export const VISION_EINWAENDE_DE = {
  heading: 'Fragen und Einwände',
  /** What „dafür" and „das" in the questions are about: the section stands behind „Was kann ich tun?". */
  lead: 'Hier geht es um die gemeinsame Datenstruktur und unseren Vorschlag dafür. Ein Klick zeigt, worauf eine Antwort beruht.',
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
      kurz: 'Nein. Jede Stelle entscheidet weiter selbst, was sie beschließt und ob sie mitmacht. Geteilt werden nur die Datenstruktur und der Ort für die Texte, das RIS.',
      mehr: [
        // Coordination takes nobody's responsibility, it is what keeps it.
        'Mehr Überblick stärkt die eigene Entscheidung. Heute findet man erst im Gesetzblatt an einem gemeinsamen Ort, was ein anderes Land beschlossen hat. Für eine Absprache ist es dann zu spät.',
        'Das RIS zeigt, wie das geht. Der Bund betreibt es, und jedes Land macht seine Gesetze weiter selbst kund, im eigenen Landesgesetzblatt (Art. 97 B-VG). Dass es im RIS steht, hat jedes Land selbst beschlossen. Die Verfassung erlaubt es und schreibt es nicht vor (Art. 15 Abs. 7 B-VG).',
        'Was zur gemeinsamen Datenstruktur gehört, legen Bund und Länder miteinander fest. Manches würde neu veröffentlicht, etwa der beschlossene Text und was aus jeder Stellungnahme wurde.',
        'Heute setzen andere den Weg eines Gesetzes aus vielen Websites zusammen: Medien, Forschung, Werkzeuge wie dieser Monitor. In der gemeinsamen Datenstruktur zeigt jede Stelle ihren Weg selbst, auch was sie gut macht.',
      ],
    },
    /*
     * Answered by what there is to do (maintainer). We have no figure for the
     * whole and say so; the one figure there is official (data.gv.at).
     * Rejected: „weniger, als man denkt", which nothing proves, and that AI
     * makes programming faster: no study we found shows a whole project getting
     * cheaper by the same measure, and the sentence made readers doubt the rest.
     */
    {
      frage: 'Was kostet das?',
      kurz: 'Eine Zahl für das Ganze kennen wir nicht. Das meiste sind Einträge oder neue Felder in Programmen, die es schon gibt.',
      mehr: [
        'Manches braucht gar kein Programm, etwa ein Eintrag auf data.gv.at oder ein Feld im RIS, das es schon gibt. Die Register der Landtage bekämen Felder dazu. Das RIS würde einmal für alle neun Länder erweitert, wie 2014 und 2015 für ihre Gesetzblätter. Am meisten Neues käme bei den Stellungnahmen dazu, denn dafür gibt es noch keinen fertigen Standard.',
        'Einen Anhaltspunkt gibt data.gv.at, das Verzeichnis offener Daten. Es wurde für das Informationsfreiheitsgesetz ausgebaut, weil Bund, Länder und Gemeinden dort seit 2025 ihre Informationen eintragen. 2023 schätzte die Bundesregierung dafür 800.000 Euro einmalig und 500.000 Euro im Jahr. 2025 ging der Bundeskanzler davon aus, dass die Kosten weit darunter liegen.',
        'Dazu kommt einmal die Übernahme von allem, was heute schon online steht. Wie viel Arbeit das macht, hängt davon ab, wie ein Register seine Einträge ausgeben kann. Das wissen wir nicht.',
        'Ein geändertes Programm macht mehr Arbeit als ein ausgefülltes Feld: Jemand muss es beauftragen, prüfen und betreiben. Und auf Dauer bleibt, was kein Programm abnimmt: jeden Entwurf liefern, jede Abstimmung eintragen, auf jede Stellungnahme antworten.',
      ],
    },
    {
      frage: 'Müssen Land und Landtag ihre Websites aufgeben oder alles doppelt pflegen?',
      kurz: 'Weder noch. Jede Angabe wird nur einmal eingetragen, im RIS oder im eigenen Register. Die Website bleibt und zeigt sie von dort.',
      mehr: [
        'Das Parlament macht es schon so: Seine Website zeigt dieselben Angaben, die auch Programme dort abrufen können.',
        'Ein Landtag trägt weiter in sein Register ein. Ans RIS gehen nur die Texte mit ihren Angaben, wie heute beim Gesetzblatt: vom Land Entwurf und Vorlage, vom Landtag Anträge mit einem Gesetzestext und beschlossene Texte. Steht ein Dokument trotzdem an zwei Orten, nennen beide dieselbe feste Adresse.',
      ],
    },
    {
      frage: 'Muss dann jede Stellungnahme einzeln beantwortet werden?',
      kurz: 'Nein. Steht derselbe Wunsch in vielen Stellungnahmen, reicht eine Antwort für alle. Vorkommen soll aber jede mindestens einmal.',
      mehr: [
        `Vier Stufen reichen dafür: ${VISION_ANTWORT_STUFEN.join(', ')}. Dazu ein Satz, warum. Eine Stellungnahme, die nur zustimmt, wird zur Kenntnis genommen.`,
        'Für die meisten Stellen ist das neue Arbeit, und sie fällt bei jeder Vorlage an. Ein Teil davon geschieht schon: In Niederösterreich sagen acht der letzten zehn Vorlagen mit Stellungnahmen zu mindestens einer, was daraus wurde, in Salzburg neun.',
        '2017 bat der Nationalrat die Bundesregierung, in der Regierungsvorlage kurz zu begründen, welchen Anregungen sie gefolgt ist. Unser Vorschlag nennt auch, was nicht übernommen wurde.',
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
      kurz: 'Nein. Beim Gesetzblatt begannen 2014 vier Länder, die anderen fünf folgten 2015. Und vieles lässt sich schon heute ergänzen, ohne dass es später noch einmal gemacht werden muss.',
      mehr: [
        'Was im Register des Landtags oder beim Gesetzblatt im RIS eingetragen wird, steht schon am endgültigen Ort, etwa ob man noch mitreden kann oder welche EU‑Richtlinie ein Gesetz umsetzt. Auch die Antworten auf die Stellungnahmen gehören weiter zur Vorlage.',
        'Nur bei Entwurf und Vorlage wechselt der Ort. Neue trägt man dann mit Frist und Verweisen im RIS ein statt auf der Website, nicht zusätzlich. Ältere werden dorthin übernommen, mit allem, was schon dabeisteht. Für die Daten des RIS gilt CC\u00A0BY\u00A04.0. Hält die Vereinbarung das auch für die Dokumente der Länder fest, brauchen sie dort keine eigene Lizenz.',
        'Jeder Entwurf, der im RIS steht, ist einer weniger, den man übersehen kann. Verlässlich wird die Suche aber erst, wenn alle zehn jeden Entwurf liefern.',
      ],
    },
    {
      frage: 'Gehören auch ältere Entwürfe und Vorlagen dazu?',
      kurz: 'Ja, alles, was heute online steht. Sonst bliebe es eine halbe Sache: Ältere Gesetze müsste man weiter auf jeder Website einzeln suchen.',
      mehr: [
        'Beim Gesetzblatt wurde das schon gemacht. Im RIS stehen auch Bundesgesetzblätter aus den Jahren 1945 bis 2003 und ältere Landesgesetzblätter, manche aus dem Jahr 1946. Auch der Bund hat noch etwas zu übernehmen: Im RIS reichen seine Entwürfe und Vorlagen nur bis 2004 zurück.',
        'Übernommen wird ein Dokument, wie es ist, auch als PDF. Dazu kommen die Angaben, die es schon gibt, etwa Titel, Tag, Nummer und Verweise. Was in einem Register schon geordnet ist, kann ein Programm auf einmal übertragen.',
        'Jede Stelle überträgt ihre eigenen Dokumente. Alle zehn müssen das nicht zugleich tun. Der Bund kann mit seinen Entwürfen und Vorlagen gleich beginnen: Im RIS gibt es dafür schon eigene Anwendungen, und einzelne ältere stehen dort. Die Länder können folgen, sobald das RIS auch ihre neuen aufnimmt. Bis dahin können sie alles, was online ist, in einer Datei auflisten, die ein Programm auf einmal abrufen kann. Schon das hilft beim Suchen.',
        'Nachholen muss niemand etwas: Alte Texte werden nicht neu gegliedert und alte Stellungnahmen nicht beantwortet. Privatpersonen werden auch dort nur gezählt, außer sie willigen ein.',
        'Am einfachsten ist das, wenn bis dahin alles online bleibt. Dafür steht in der Liste das Kästchen „Bleibt auffindbar“. Was schon vom Netz genommen wurde, kommt dazu, wenn die Stelle es noch hat. Danach leitet jede alte Adresse auf die neue weiter.',
      ],
    },
    {
      frage: 'Wer legt die gemeinsame Datenstruktur fest?',
      kurz: 'Bund und Länder miteinander, ihre Regierungen und Parlamente. Für das meiste gibt es schon Standards, nur für die Stellungnahmen noch keinen fertigen.',
      mehr: [
        'Auch für die Stellungnahmen gibt es eine Grundlage: ELI‑DL beschreibt, wer etwas tut, wann und mit welchem Ergebnis. Welche Arten von Ereignissen und Dokumenten es gibt, legt jeder Staat selbst fest. Österreich kann also selbst bestimmen, welche Angaben zu Frist, Stellungnahme und Antwort dazugehören. Unser Vorschlag dafür steht oben.',
        'Dass sich alle Ebenen auf gemeinsame Angaben einigen können, zeigt data.gv.at: Was dort bei jedem Eintrag steht, haben Arbeitsgruppen von Bund, Ländern, Städten und Gemeinden festgelegt.',
        'Zur Einigung gehört auch, wer die gemeinsame Regel in Österreich betreut. Bei fertigen Gesetzen ist es das Bundeskanzleramt, denn es betreibt das RIS. Für den Weg davor haben wir keine zuständige Stelle gefunden.',
        'Runden, in denen man darüber reden könnte, gibt es schon. Standards für die digitale Verwaltung legt die Kooperation von Bund, Ländern, Städten und Gemeinden fest (BLSG), betreut vom Bundeskanzleramt. Für die Landtage gibt es die Konferenz ihrer Präsidentinnen und Präsidenten.',
      ],
    },
    {
      frage: 'Ist der Bund nicht schon am Ziel?',
      kurz: 'Noch nicht. Seine Entwürfe und Regierungsvorlagen stehen schon im RIS. Es fehlen feste Adressen, eine gemeinsame Verfahrensnummer mit dem Parlament und Antworten auf die Stellungnahmen.',
      mehr: [
        'Derselbe Entwurf steht im RIS und beim Parlament. Im RIS fehlen einzelne, aus der Zeit vor 2004 fast alle. Das Parlament veröffentlicht Stellungnahmen und Verfahren so, dass Programme sie abrufen können, aber anders aufgebaut als das RIS.',
        `Von den ${accounts.vorlagen} Regierungsvorlagen dieser Gesetzgebungsperiode, die aus einem begutachteten Entwurf entstanden, sagen ${VISION_VORLAGEN_OHNE_ANTWORT} nicht, was sie aus der Begutachtung übernommen haben. Gezählt ist das am ${formatDateDe(accounts.readOn)}.`,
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

/** Decisions that lead the same way, oldest first, as stations on a line; the last stretch is open. Each says whom it binds and, where that is so, that it does not mention drafts. */
export const VISION_BEGONNEN_DE = {
  heading: 'Der Weg dorthin hat schon begonnen',
  lead: 'Eine Zusage für eine gemeinsame Datenstruktur auf dem ganzen Weg eines Gesetzes haben wir nicht gefunden. Aber diese Beschlüsse gehen in dieselbe Richtung:',
  liste: [
    { jahr: '1999', name: 'Konsultationsmechanismus', text: 'Der Bund schickt seine Entwürfe allen Ländern, jedes Land seine dem Bund, beide auch dem Gemeindebund und dem Städtebund. Für die Antwort sind mindestens vier Wochen vorgesehen.', gilt: 'gilt für Bund, Länder und Gemeinden' },
    { jahr: '2001', name: 'E-Recht', text: 'Die Bundesregierung beschließt einen durchgehend elektronischen Weg vom Entwurf bis zur Kundmachung.', gilt: 'gilt für den Bund' },
    { jahr: '2012', name: 'Feste Adressen für Gesetze (ELI)', text: 'Der Rat der EU regt sie an, Österreich verwendet sie im RIS.', gilt: 'EU, freiwillig' },
    { jahr: '2014', name: 'Landesgesetzblätter im RIS', text: 'Vier Länder machen ihre Gesetze ab 2014 im RIS kund, die anderen fünf ab 2015. Dafür wurde es schon einmal für die Länder erweitert.', gilt: 'gilt in allen neun Ländern, jedes hat es selbst beschlossen' },
    { jahr: '2017', name: 'Entschließung 200/E', text: 'Jede Regierungsvorlage soll kurz begründen, welchen Anregungen aus der Begutachtung sie folgt.', gilt: 'Bitte des Nationalrats an die Bundesregierung, alle Klubs dafür' },
    { jahr: '2021', name: 'Offene Daten im Parlament', text: 'Die Parlamentsdirektion setzt sich das Ziel: „Die Entstehung von Gesetzen wird vollständig und verlinkt veröffentlicht.“', gilt: 'Konzept der Parlamentsdirektion' },
    { jahr: '2024', name: 'Gemeinsame Angaben für data.gv.at', text: 'Arbeitsgruppen von Bund, Ländern, Städten und Gemeinden legen fest, was bei jedem Eintrag steht, nach dem europäischen Standard DCAT‑AP.', gilt: 'gilt für Einträge auf data.gv.at' },
    { jahr: '2024', name: 'Informationsfreiheit', text: 'Die Verwaltung veröffentlicht Informationen von allgemeinem Interesse von sich aus, seit Dezember 2025 auch über data.gv.at und mit Lizenz. Das Parlament tut es auf seiner Website. Gesetzesentwürfe nennt das Gesetz nicht eigens.', gilt: 'gilt seit September 2025 für Bund, Länder und Gemeinden ab 5.000 Einwohnern, nicht für die Landtage' },
    { jahr: '2025', name: 'Regierungsprogramm', text: 'Das RIS soll weiter ausgebaut werden, „als zentrale Plattform für Veröffentlichungen von Bund, Ländern und Gemeinden“. Entwürfe nennt es dabei nicht.', gilt: 'Vorhaben der Bundesregierung bis 2029' },
  ],
  ziel: { name: 'Der ganze Weg eines Gesetzes in einer gemeinsamen Datenstruktur, beim Bund und in jedem Land', text: 'Was dafür fehlt, ist eine gemeinsame Regel von Bund und Ländern. Womit jede Stelle bei sich anfangen kann, steht oben in ihrer Liste.' },
} as const
