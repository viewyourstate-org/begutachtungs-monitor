/**
 * The request for an AI assistant at one box of the checklist (maintainer,
 * 25.12.2026; `VisionListenDetail`): who opened „Verweis auf den Entwurf" at
 * their own Landesregierung wants to know how to do just that.
 *
 * EVERYTHING WE KNOW ABOUT THE BOX IS IN IT: what is there today, what it
 * takes, who has it already and how they do it, and the line's own address.
 * An assistant that cannot open the page works from that alone. It is drawn
 * from the list's data, so a box that changes changes its request.
 *
 * A PERSON HAS TO BE ABLE TO CHECK IT (maintainer, 25.12.2026): it is read
 * before it is copied, by people who never saw the list. So it is written in
 * whole sentences, a condition says „Wenn ich …", a box is called „Punkt" and
 * explained, no word of the page's stands in it alone („Fehlt.", „alle
 * zehn"), and each technical term it uses is explained in it
 * (`FACHWOERTER`). What the assistant may not do stands near the top, since
 * that decides whether one trusts the rest.
 *
 * ONE THING IS WRITTEN FOR IT (`VISION_MUSTER`): what the entry could look
 * like, as words one can copy. It stands in the request and not on the page,
 * which is long enough for who only wants to know what is missing. What our
 * proposal says of a box is in its pattern; the proposal itself is in the
 * request where it is a list, at a structure and at the answers.
 *
 * IT ASKS BEFORE IT PLANS, as the request at the end of the page does
 * (`visionAssistentText`), and for the same reasons: what fits depends on
 * where one works, and who does not work there needs a letter and no plan.
 * How a house works inside we do not know, and the request says that a guess
 * has to be called one.
 *
 * TRIED IN ROLES (25.12.2026, twice: at a Landesregierung, a Landtag's
 * office, a ministry, a small association). What each lacked is in it now.
 * Most who work there decide nothing, and some do not know who does: they
 * need a few sentences for that person or their own superior. Who asks from
 * outside was asked for programs and approvals. An address, a path and a
 * figure were made up, so it forbids that. Whoever got the text asked where
 * it comes from, so it names its source, the day and that nobody decided the
 * proposal. Where nobody can do it alone, no plan promises that they can.
 *
 * NO REQUEST FORBIDS A WEBSITE (maintainer, 25.12.2026; `VISION_PROMPT_REGELN`).
 * The publisher's pages stand beside ours, so that what we say can be checked
 * there. A page that excludes programs says so behind its name: that is a
 * fact, and it tells why an assistant may not get in.
 *
 * German copy lives here, so a second language can replace it without
 * touching the page. Pure module.
 */
import { CLOSED_SOURCES, isClosedUrl } from '#shared/utils/closedSources'
import { BUND_ADDRESSES, LAND_ADDRESSES, type LandAddresses, type SourceAddress } from '#shared/utils/quellenAdressen'
import { LAND_SLUG, sourceSlug } from '#shared/utils/laender'
import { VISION_CHANGES_PATH, VISION_DOC_PARAM, VISION_SOURCE_PARAM, visionZeileId, type VisionStelle } from '#shared/utils/visionAddress'
import { promptListe as liste, promptText } from './promptText'
import { VISION_STELLEN } from './visionBestand'
import { VISION_JE_DOKUMENT, VISION_VORSCHLAG, VISION_VORSCHLAG_DE, type VisionDokumentVorschlag, type VisionFeldVorschlag } from './visionDatenstruktur'
import { VISION_EIGENES, VISION_LISTE_DE, istAelteres, visionAllein, visionGezaehlt, visionListe, visionSchonBei, visionWartetAuf, type VisionDokument, type VisionForm, type VisionListengruppe, type VisionListenpunkt, type VisionListenzeile, type VisionZustaendig } from './visionHaekchen'
import { VISION_EINWAENDE_ID, VISION_PROMPT_REGELN, VISION_PROMPT_ZIEL, VISION_VORSCHLAG_ID } from './visionMelden'

/** What a box could look like, one for a Land and one for the Bund where they differ. */
type Muster = string | { land?: string; bund?: string }

const liefern = (dokument: string) => `Das Landesgesetzblatt liefert das Land schon heute im RIS‑Format. Wer das im Land macht, weiß am besten, was bei ${dokument} anders wäre.`
const EINTRAG = 'Er nennt einen Titel, den Inhalt in einem Satz, die verantwortliche Stelle, die Adresse der Daten und die Lizenz. Zuerst ist zu klären, wer im Haus schon Einträge auf data.gv.at betreut.'
/** What holds for either file of older documents. */
const DATEI = 'Die Datei hat eine feste Adresse. Ein Eintrag auf data.gv.at hilft, sie zu finden, ist aber nicht nötig. Schon mit der Datei findet ein Programm alles, ohne jede Seite einzeln zu lesen, und beim Übertragen sieht man, ob etwas fehlt. Zu klären ist, ob die Software, mit der man die Dokumente heute verwaltet, eine solche Datei selbst ausgeben kann.'
const CELEX = 'Aus „Richtlinie (EU) 2023/2413“ wird die Nummer 32023L2413: eine 3, das Jahr, ein L für Richtlinie und die Zahl nach dem Schrägstrich, auf vier Stellen ergänzt.'

const ERGEBNIS = 'Die Erläuterungen haben einen Abschnitt mit der Überschrift „Ergebnis der Begutachtung“. Er sagt, wie viele Stellungnahmen kamen, was sich danach geändert hat und in welchem Paragraphen, und welche größeren Anregungen nicht übernommen wurden und warum. Wenn sich nichts geändert hat, steht auch das dort.'
const ANTWORT = 'Eine Tabelle mit vier Spalten: die Anregung in einem Satz, die Stellungnahmen, aus denen sie stammt, die Stufe und der Grund. Gleiche Anregungen stehen in einer Zeile. Privatpersonen werden nicht genannt, sondern nur gezählt, außer sie willigen ein. Auch im Satz zur Anregung steht ihr Name nicht. Anregung und Stellungnahmen trägt man schon beim Durchgehen ein, Stufe und Grund erst, wenn der Text der Vorlage feststeht. Interne Notizen gehören in eine eigene Spalte, die nicht veröffentlicht wird. Klein anfangen kann man im eigenen Haus: Man führt die Tabelle von Anfang an mit diesen Spalten und entscheidet erst später, ob man sie veröffentlicht.'
/** What an official body asked for, as the reason one can give one's own superiors (`framing.md`, the yardsticks). A paragraph of its own: it is no part of what the entry looks like. */
const ENTSCHLIESSUNG = '2017 ersuchte der Nationalrat die Bundesregierung, in jeder Regierungsvorlage kurz zu begründen, welchen Anregungen sie gefolgt ist (Entschließung 200/E, XXV. Gesetzgebungsperiode, mit den Stimmen aller Klubs).'

/** The Bund's boxes it speaks for. */
const DAFUER: Readonly<Record<string, string>> = {
  'vorlage.ergebnis': ENTSCHLIESSUNG,
  'vorlage.antwort': `${ENTSCHLIESSUNG} Die Tabelle geht weiter: Sie nennt auch, was nicht übernommen wurde.`,
}

/**
 * By document and entry, `struktur` for a line's first box; and by the line for
 * what is done once for all ten. A day in a pattern is „[Tag]", or a made-up one
 * ends up in somebody's letter, and no private person is named in one, not even
 * in the sentence that sums up a wish (maintainer).
 */
export const VISION_MUSTER: Readonly<Record<string, Muster>> = {
  'entwurf.struktur': `${liefern('einem Entwurf')} Vorbereiten lässt sich schon jetzt ein Musterdokument für Entwürfe, in dem jeder Paragraph und die Frist eigens gekennzeichnet sind.`,
  'entwurf.beginn': 'In der Liste der Entwürfe und beim Entwurf selbst steht „Begutachtung von [Tag] bis [Tag]“ statt nur „bis [Tag]“. Als Beginn gilt der Tag, an dem der Entwurf zur Begutachtung versandt wurde.',
  'entwurf.an': 'Beim Parlament hat jeder Entwurf eine Seite mit dem Formular für Stellungnahmen. In das neue Feld gehört ihre Adresse.',
  'entwurf.eu': `In das neue Feld gehört dieselbe Nummer wie später beim Gesetzblatt. ${CELEX} Wenn der Entwurf keine Richtlinie umsetzt, steht dort „keine“.`,
  'entwurf.bleibt': 'Nach dem Ende der Frist wird nichts gelöscht. Es kommt nur ein Satz dazu: „Die Frist endete am [Tag].“ Entwurf und Stellungnahmen behalten ihre Adresse, auch wenn die Website umgebaut wird. Zu klären ist, wie man mit den Namen von Privatpersonen umgeht. Der Gesetzgebungsmonitor schlägt vor: Wer die Einwilligung zurücknimmt, wird nicht mehr genannt, sondern nur noch gezählt.',
  'stellungnahmen.struktur': 'Die Angaben zu den Stellungnahmen stehen in einer Tabelle oder Datei: eine Zeile je Stellungnahme und für alle dieselben Spalten. Welche dieser Angaben schon heute erfasst werden, etwa beim Eingang, lässt sich sofort nachsehen.',
  'stellungnahmen.beim-entwurf': 'Beim Entwurf steht ein Satz mit Link: „Die Stellungnahmen zu diesem Entwurf stehen hier.“ Wenn sie erst später erscheinen, steht dort, wann und wo.',
  'stellungnahmen.verzeichnis': `Der Eintrag gilt für alle Stellungnahmen zusammen, nicht für jedes Gesetz einzeln. ${EINTRAG}`,
  'stellungnahmen.lizenz': 'Beim Einreichen stehen zwei getrennte Fragen, denn Veröffentlichen und Weiterverwenden sind nicht dasselbe: „Dürfen wir Ihre Stellungnahme mit Ihrem Namen veröffentlichen?“ und „Darf man sie weiterverwenden, wenn man die Quelle nennt (CC BY 4.0)?“ Wer Nein sagt, kann trotzdem Stellung nehmen.',
  'vorlage.struktur': `${liefern('einer Regierungsvorlage')} Vorbereiten lässt sich schon jetzt ein Musterdokument, in dem Gesetzestext, Erläuterungen und der Verweis auf den Entwurf ihren festen Platz haben.`,
  'vorlage.entwurf': {
    land: 'Am Anfang der Erläuterungen steht eine Zeile: „Entwurf zur Begutachtung:“ und dahinter die Adresse des Entwurfs. Wenn die Stellungnahmen woanders stehen, kommt eine zweite Zeile dazu: „Stellungnahmen dazu:“ und ihre Adresse. Wenn mehrere Entwürfe zusammengelegt wurden, stehen alle da. Am wenigsten Arbeit macht es, wenn die Zeile schon in dem Musterdokument steht, aus dem neue Vorlagen entstehen. Zu klären ist, woher man beim Schreiben der Vorlage die Adresse des Entwurfs erfährt und ob sie auf Dauer gleich bleibt.',
    bund: 'In das neue Feld gehört die Adresse, die der Entwurf im RIS hat. Wenn mehrere Entwürfe zusammengelegt wurden, stehen alle Adressen dort.',
  },
  'vorlage.ergebnis': ERGEBNIS,
  'vorlage.antwort': { land: ANTWORT, bund: `${ANTWORT} Auf das Feld im RIS muss niemand warten: Bis es das gibt, kann die Tabelle in den Erläuterungen stehen.` },
  'gesetzblatt.vorlage': {
    land: 'Im Eintrag des Gesetzes im RIS steht der Link auf die Seite der Vorlage oder des Antrags beim Landtag, nicht nur deren Nummer.',
    bund: 'Neben der Nummer der Regierungsvorlage steht der Link auf ihre Seite. Wenn das Gesetz auf einen Antrag von Abgeordneten zurückgeht, führt der Link zum Antrag.',
  },
  'gesetzblatt.eu': `${CELEX} Wenn ein Gesetz mehrere Richtlinien umsetzt, stehen alle Nummern im Feld. Damit es niemand vergisst, gehört die Frage „Setzt das Gesetz eine EU‑Richtlinie um?“ auf die Prüfliste vor der Kundmachung.`,
  'antrag.struktur': 'Der Antrag ist als Gesetzesantrag gekennzeichnet, und sein Text ist in Paragraphen gegliedert, so wie später das Gesetzblatt.',
  'antrag.gesetz': 'Es genügt, wenn das Register Gesetzesanträge als eigene Art von Antrag führt oder mit einem Vermerk kennzeichnet. Wer den Antrag einträgt, weiß, ob ein Gesetzestext dabei ist.',
  'antrag.klub': 'Beim Antrag steht ein Satz wie „Eingebracht von Abgeordneten der Klubs A und B.“',
  'antrag.ergebnis': 'Beim Antrag gibt es ein Feld mit fünf möglichen Einträgen: offen, beschlossen, abgelehnt, zurückgezogen oder mit der Gesetzgebungsperiode verfallen. Daneben steht, seit welchem Tag das gilt.',
  'verfahren.struktur': 'Was heute veröffentlicht wird, bleibt, wie es ist. Dieselben Angaben gibt es zusätzlich im Standard ELI‑DL.',
  'verfahren.eingang': 'Dafür gibt es ein eigenes Feld: „Eingelangt am [Tag]“. Gemeint ist der Tag, an dem die Vorlage im Landtag eingelangt ist, nicht der Tag, an dem die Landesregierung sie beschlossen hat.',
  'verfahren.abstimmung': 'Für jede Abstimmung gibt es eine Zeile: der Tag, ob im Ausschuss oder im Landtag abgestimmt wurde, das Ergebnis und für jeden Klub „dafür“ oder „dagegen“. „Mehrstimmig“ allein sagt nicht, wer wie gestimmt hat.',
  'verfahren.bericht': 'Auf der Seite der Vorlage führt je ein Link zum Ausschussbericht und zum Protokoll der Sitzung. Wenn es keinen Bericht gibt, steht dort „kein Ausschussbericht“.',
  'verfahren.mitreden': 'Bei der Vorlage steht einer von zwei Sätzen: „Zu dieser Vorlage nimmt der Landtag bis [Tag] Stellungnahmen entgegen“, dazu die Adresse, an die man schreibt, oder „Zu dieser Vorlage nimmt der Landtag keine Stellungnahmen entgegen.“ Wenn für jede Vorlage dasselbe gilt, lässt sich der Satz automatisch einsetzen. Zu klären ist, was die Geschäftsordnung des Landtags dazu sagt.',
  'verfahren.verzeichnis': `Der Eintrag gilt für alle Verfahren im Landtag zusammen, nicht für jedes einzeln. ${EINTRAG}`,
  'verfahren.lizenz': '„Die Angaben zu den Verfahren dürfen weiterverwendet werden, wenn die Quelle genannt wird (CC BY 4.0).“ Der Satz steht dort, wo ihn alle finden, etwa am Ende jeder Seite. Zu klären ist, ob einzelne Dokumente davon ausgenommen sind.',
  'beschluss.struktur': 'Der beschlossene Text ist derselbe, der später ins Gesetzblatt kommt. Wer ihn dafür ins RIS‑Format bringt, müsste das schon beim Beschluss tun.',
  'beschluss.text': 'Beim Beschluss steht der ganze Gesetzestext als eigenes Dokument, in Paragraphen gegliedert und mit allen beschlossenen Änderungen. Vorlage und Änderungen nebeneinander genügen nicht, denn dann muss man sich den Text selbst zusammensetzen.',
  'aeltere-texte.struktur': {
    land: 'Jedes ältere Dokument steht im RIS so, wie es ist, auch als PDF. Dazu kommen die Angaben, die es schon gibt: Titel, Tag, Nummer und Verweise. Wenn eine Angabe fehlt und sich nicht mehr feststellen lässt, steht dort „nicht bekannt“. Niemand muss alte Texte neu gliedern oder alte Stellungnahmen beantworten. Dass es geht, zeigt das Gesetzblatt: Im RIS stehen auch ältere Landesgesetzblätter, manche aus dem Jahr 1946. Vorbereiten lässt sich schon jetzt eine Liste aller älteren Dokumente. Bis zur Übertragung sollte nichts davon gelöscht werden.',
    bund: 'Auch die Entwürfe und Vorlagen aus der Zeit vor 2004 stehen im RIS so, wie sie sind, auch als PDF. Dazu kommen die Angaben, die es schon gibt: Titel, Tag, Nummer und Verweise. Wenn eine Angabe fehlt und sich nicht mehr feststellen lässt, steht dort „nicht bekannt“. Niemand muss alte Texte neu gliedern oder alte Stellungnahmen beantworten. Dass es geht, zeigt das Gesetzblatt: Im RIS stehen auch Bundesgesetzblätter aus den Jahren 1945 bis 2003. Zu klären ist, zu welchen Dokumenten es noch einen Text gibt und wer ihn hat, etwa das Parlament oder die Ministerien.',
  },
  'aeltere-texte.daten': `Eine Datei zum Herunterladen, etwa im Format CSV, mit einer Zeile je Dokument: ob es ein Entwurf oder eine Vorlage ist, Titel, Tag, Nummer und die Adresse, unter der es heute steht. Wenn man sie kennt, kommen die Adressen der Stellungnahmen und des Gesetzblatts dazu. ${DATEI}`,
  'aeltere-verfahren.struktur': 'Die älteren Einträge haben dieselben Felder wie die neuen. Was früher nicht erfasst wurde, muss niemand nachtragen: Dort steht „nicht bekannt“. Ältere Anträge mit einem Gesetzestext und beschlossene Texte kommen so, wie sie sind, ins RIS, auch als PDF.',
  'aeltere-verfahren.daten': `Eine Datei zum Herunterladen, etwa im Format CSV, mit einer Zeile je Vorlage oder Antrag: Titel, Nummer, der Tag des Eingangs, das Ergebnis und die Adressen der Dokumente. ${DATEI}`,
  regel: 'Eine kurze Unterlage, höchstens eine A4-Seite, mit vier Abschnitten:\n- Der Nutzen: Wer sieht, was die anderen vorbereiten, kann sich mit ihnen abstimmen, bevor etwas beschlossen ist.\n- Was gleich bleibt: Jede Stelle entscheidet und veröffentlicht weiterhin selbst.\n- Die Kosten: Was es insgesamt kostet, weiß der Gesetzgebungsmonitor nicht.\n- Was zu entscheiden ist: Welche Angaben Pflicht sind, wie Adresse und Verfahrensnummer lauten und wer die Regel betreut.',
  ris: 'Vorbild ist das Landesgesetzblatt: Das Land liefert, das RIS veröffentlicht. Zu klären ist, was sich von der Anwendung für Entwürfe des Bundes für die Länder übernehmen lässt, was es kostet und wer die Kosten trägt.',
  felder: 'Eine Tabelle mit einer Zeile für jedes neue Feld: wie es heißt, was hineingehört, wer es ausfüllt und ob es Pflicht ist. Später bleibt kein Feld leer: Wenn es nichts einzutragen gibt, steht dort „keine“. So ist klar, dass es niemand vergessen hat.',
  adressen: 'Vorbild ist die Adresse, die ein Gesetzblatt heute schon hat. Sie besteht aus dem Kürzel des Landes, dem Jahr und der Nummer. Für einen Entwurf könnte sie so aussehen: eli/entwurf/[Land]/[Jahr]/[Nummer]. Sie bleibt gleich, auch wenn die Website umgebaut wird.',
  daten: 'Das RIS wandelt die Texte selbst in Akoma Ntoso um, einmal für alle. Bund und Länder liefern weiter im RIS‑Format.',
  'eu-meldung': 'Bei jeder Meldung steht die feste Adresse des Gesetzes, zum Beispiel https://ris.bka.gv.at/eli/lgbl/SA/2025/53/20250616, und nicht ein Link, der sich ändern kann. Dafür genügt ein Satz in der Anleitung für alle, die Meldungen eintragen.',
}

/** The terms a request may use, and what each means, in the order in which one builds on the other. Said only of those that stand in it. */
const FACHWOERTER: readonly { wort: string; kommtVor: RegExp; heisst: string }[] = [
  { wort: 'Station', kommtVor: /\bStation\b/, heisst: 'ein Abschnitt auf dem Weg eines Gesetzes, zum Beispiel der Entwurf, die Regierungsvorlage oder der Beschluss' },
  { wort: 'Begutachtung', kommtVor: /Begutachtung(?!s-Monitor)|Stellungnahme/, heisst: 'die Zeit, in der alle zu einem Entwurf Stellung nehmen können' },
  { wort: 'Regierungsvorlage, kurz Vorlage', kommtVor: /Regierungsvorlage|\bVorlage/, heisst: 'der Gesetzestext, den die Regierung beschließt und dem Nationalrat oder dem Landtag vorlegt' },
  { wort: 'Erläuterungen', kommtVor: /Erläuterungen/, heisst: 'der Begleittext, der erklärt, was ein Gesetz regelt und warum' },
  { wort: 'Vorblatt', kommtVor: /Vorblatt/, heisst: 'die Kurzübersicht am Anfang eines Entwurfs' },
  { wort: 'Klub', kommtVor: /\bKlub/, heisst: 'der Zusammenschluss der Abgeordneten einer Partei im Nationalrat oder in einem Landtag' },
  { wort: 'Landtagsevidenz', kommtVor: /Landtagsevidenz/, heisst: 'das Register des Tiroler Landtags' },
  { wort: 'Kundmachung', kommtVor: /Kundmachung/, heisst: 'die Veröffentlichung eines Gesetzes im Gesetzblatt' },
  { wort: '„Synopse“', kommtVor: /„Synopse“/, heisst: 'so heißt in Niederösterreich ein Dokument neben der Regierungsvorlage, mit den Stellungnahmen und oft auch mit dem Entwurf' },
  { wort: 'Entschließung', kommtVor: /Entschließung/, heisst: 'ein Beschluss, mit dem der Nationalrat die Regierung um etwas ersucht' },
  { wort: 'RIS', kommtVor: /\bRIS\b/, heisst: 'das Rechtsinformationssystem des Bundes, in dem die Gesetze von Bund und Ländern stehen' },
  { wort: 'RIS‑Format', kommtVor: /RIS‑Format/, heisst: 'das Format (XML), in dem die Gesetzblätter von Bund und Ländern im RIS stehen' },
  { wort: 'ELI', kommtVor: /\bELI\b(?!‑DL)/, heisst: 'der europäische Standard für feste Adressen von Gesetzen' },
  { wort: 'ELI‑DL', kommtVor: /ELI‑DL/, heisst: 'der europäische Standard dafür, wie man den Weg eines Gesetzes bis zum Beschluss beschreibt' },
  { wort: 'Akoma Ntoso', kommtVor: /Akoma Ntoso/, heisst: 'der internationale Standard für Gesetzestexte' },
  { wort: 'EUREP', kommtVor: /EUREP/, heisst: 'die Datenbank, in der Ministerien und Länder dem Bundeskanzleramt melden, mit welchen Gesetzen sie EU‑Richtlinien umsetzen' },
  { wort: 'data.gv.at', kommtVor: /data\.gv\.at/, heisst: 'das Verzeichnis offener Daten der österreichischen Verwaltung' },
  { wort: 'DCAT‑AP', kommtVor: /DCAT‑AP/, heisst: 'der europäische Standard für Einträge in solchen Verzeichnissen' },
  { wort: 'CSV', kommtVor: /\bCSV\b/, heisst: 'ein einfaches Dateiformat für Tabellen, das jedes Tabellenprogramm öffnen und speichern kann' },
  { wort: 'Schnittstelle', kommtVor: /\bSchnittstelle\b/, heisst: 'ein Zugang, über den Programme Daten direkt abrufen können' },
  { wort: 'CC BY 4.0', kommtVor: /CC.BY.4\.0/, heisst: 'eine Lizenz, mit der man etwas weiterverwenden darf, wenn man die Quelle nennt' },
]
const fachwoerter = (text: string): string => FACHWOERTER.filter(({ kommtVor }) => kommtVor.test(text)).map(({ wort, heisst }) => `- ${wort}: ${heisst}`).join('\n')

/** How a sentence speaks of a document: „beim Entwurf", „Der Entwurf steht …", „Er steht …". `viele` where it is a plural. */
const DOKUMENT_DE: Readonly<Record<VisionDokument, { bei: string; zu: string; name: string; er: string; viele?: boolean }>> = {
  entwurf: { bei: 'beim Entwurf', zu: 'Zum Entwurf', name: 'Der Entwurf', er: 'Er' },
  stellungnahmen: { bei: 'bei den Stellungnahmen', zu: 'Zu jeder Stellungnahme', name: 'Die Stellungnahmen', er: 'Sie', viele: true },
  vorlage: { bei: 'bei der Regierungsvorlage', zu: 'Zur Regierungsvorlage', name: 'Die Regierungsvorlage', er: 'Sie' },
  gesetzblatt: { bei: 'beim Gesetzblatt', zu: 'Zum Gesetzblatt', name: 'Das Gesetzblatt', er: 'Es' },
  antrag: { bei: 'beim Antrag von Abgeordneten', zu: 'Zum Antrag', name: 'Der Antrag', er: 'Er' },
  verfahren: { bei: 'bei den Angaben zum Verfahren', zu: 'Zum Verfahren', name: 'Die Angaben zum Verfahren', er: 'Sie', viele: true },
  beschluss: { bei: 'beim beschlossenen Text', zu: 'Zum beschlossenen Text', name: 'Der beschlossene Text', er: 'Er' },
  'aeltere-texte': { bei: 'bei den älteren Entwürfen und Vorlagen', zu: 'Zu den älteren Entwürfen und Vorlagen', name: 'Die älteren Entwürfe und Vorlagen', er: 'Sie', viele: true },
  'aeltere-verfahren': { bei: 'bei den älteren Anträgen und Verfahren', zu: 'Zu den älteren Anträgen und Verfahren', name: 'Die älteren Anträge und Verfahren', er: 'Sie', viele: true },
}
/** What is missing where the structure is: the box's name alone („RIS‑Format") says too little without the list around it. */
const STRUKTUR_DE: Readonly<Record<VisionDokument, string>> = {
  entwurf: 'Der Entwurf steht noch nicht im RIS‑Format.',
  stellungnahmen: 'Zu den Stellungnahmen gibt es noch keine Angaben, die bei Bund und Ländern dieselben sind.',
  vorlage: 'Die Regierungsvorlage steht noch nicht im RIS‑Format.',
  gesetzblatt: 'Das Gesetzblatt steht noch nicht im RIS‑Format.',
  antrag: 'Der Antrag von Abgeordneten steht noch nicht im RIS‑Format.',
  verfahren: 'Die Angaben zum Verfahren gibt es noch nicht im Standard ELI‑DL.',
  beschluss: 'Der beschlossene Text steht noch nicht im RIS‑Format.',
  'aeltere-texte': 'Die älteren Entwürfe und Vorlagen stehen noch nicht im RIS.',
  'aeltere-verfahren': 'Auch zu den älteren Anträgen und Verfahren gibt es die Angaben noch nicht im Standard ELI‑DL.',
}
/** The Bund's own are there since 2004. */
const AELTERE_BUND = 'Von den Entwürfen und Vorlagen aus der Zeit vor 2004 stehen erst einzelne im RIS.'
/** „In Salzburg", „die Liste für Salzburg", but „Im Burgenland" and „für das Burgenland". */
const ORT_DE: Partial<Record<VisionStelle, { dort: string; fuer: string }>> = {
  bund: { dort: 'Beim Bund', fuer: 'den Bund' },
  bgld: { dort: 'Im Burgenland', fuer: 'das Burgenland' },
  stmk: { dort: 'In der Steiermark', fuer: 'die Steiermark' },
}
const ortDe = (stelle: VisionStelle): { dort: string; fuer: string } => {
  const { name } = VISION_STELLEN.find((s) => s.key === stelle)!
  return ORT_DE[stelle] ?? { dort: `In ${name}`, fuer: name }
}
/** Who answers for a box, and where one works who does. */
const STELLE_DE: Readonly<Record<'bund' | 'land', Readonly<Record<VisionZustaendig, { name: string; dort: string }>>>> = {
  bund: {
    regierung: { name: 'die Bundesregierung', dort: 'im Bundeskanzleramt, in einem Ministerium' },
    parlament: { name: 'das Parlament', dort: 'beim Parlament' },
  },
  land: {
    regierung: { name: 'die Landesregierung', dort: 'im Amt der Landesregierung' },
    parlament: { name: 'der Landtag', dort: 'beim Landtag' },
  },
}
const stelleDe = (stelle: VisionStelle, wer: VisionZustaendig): { name: string; dort: string } => {
  const de = STELLE_DE[stelle === 'bund' ? 'bund' : 'land'][wer]
  return stelle === 'w' && wer === 'regierung' ? { ...de, dort: 'im Magistrat der Stadt Wien' } : de
}

const satz = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}${/[.:“]$/.test(text) ? '' : '.'}`
const dokumente = VISION_VORSCHLAG.flatMap((s) => s.dokumente)
const dokument = (key: string): VisionDokumentVorschlag => dokumente.find((d) => d.key === key)!
const feldWorte = (f: VisionFeldVorschlag): string => [satz(f.punkte ? f.text.replace(/ [^.]*:$/, '') : f.text), ...(f.punkte ?? []).map((p) => p.text)].join(' ')
const zeilen = (felder: readonly VisionFeldVorschlag[]) => felder.map((f) => `- ${f.name}: ${feldWorte(f)}`).join('\n')
/** Our proposal, where it is a list: at a structure every entry of the document, those every one has first, at the answers what each has to say. Anywhere else the pattern says it, and a second time in other words only confused. */
function vorschlagZu(key: VisionDokument, punkt: string): string | undefined {
  if (istAelteres(key)) return undefined
  const { felder } = dokument(key)
  if (punkt === 'struktur') return `${DOKUMENT_DE[key].zu} sollen diese Angaben gehören:\n${zeilen([...dokument('kopf').felder.filter((k) => !felder.some((f) => f.name === k.name)), ...felder])}`
  if (key !== 'vorlage' || punkt !== 'antwort') return undefined
  const { text, punkte } = felder.find((f) => f.punkte)!
  return `${satz(text)}\n${zeilen(punkte!)}`
}
/** A name inside a sentence: one that is a question („Wohin man schreibt“) starts small, and „Von“ says of whom. */
const mitten = (name: string): string => name === 'Von' ? 'von wem sie kommt' : name.replace(/^(?:Wohin|Was|Wer|Ob|Aus)\b/, (w) => w.toLowerCase())
/** The entry „Name" never stands without its limit: who drafts the rule from this text would ask for the names of private persons. */
const genannt = ({ name, text }: VisionFeldVorschlag): string => (name === 'Name' ? `${name} (${text.split('. ')[0]})` : mitten(name))
/** At the line about the rule itself: the entries of every document in full, of the others the names of what they add. */
const JEDES = [...dokument('kopf').felder, ...VISION_JE_DOKUMENT]
const VORSCHLAG_GANZ = `Diese Angaben sind immer dabei:\n${zeilen(JEDES)}\nDazu kommen noch:\n${dokumente.filter((d) => d.key !== 'kopf').map((d) => `- ${d.name}: ${d.felder.filter((f) => !JEDES.some((j) => j.name === f.name)).map(genannt).join(', ')}`).join('\n')}`

const adresse = (key: string, stelle?: VisionStelle): string => {
  const query = [...(stelle ? [`${VISION_SOURCE_PARAM}=${sourceSlug(stelle)}`] : []), `${VISION_DOC_PARAM}=${key}`].join('&')
  return `${VISION_CHANGES_PATH}?${query}#${visionZeileId(key)}`
}

/** What differs from one request to the next; `prompt` puts it in order. */
interface Teile {
  /** After the goal (`VISION_PROMPT_ZIEL`): what is missing, and who answers for it. */
  worum: string
  heute: string
  braucht: string
  vorschlag?: string
  muster?: { stichwort: string; text: string }
  /** A reason an official body gave. */
  dafuer?: string
  schon?: string
  gemeinsam?: string
  fragen: string
  hilfe: string
  /** Our own pages, and the publisher's. */
  nachlesen: string
  seiten?: string
}

/** What it will do, said at once: who checks the text wants to know that before the rest. */
const HILF = 'Stell mir zuerst ein paar Fragen und hilf mir dann mit einem Text, der zu mir passt.'
const FRAGEN = 'Stell mir eine Frage nach der anderen, insgesamt höchstens fünf.'
const FRAGEN_PRIVAT = 'Sonst frag nur noch, in wessen Namen ich schreibe und was ich selbst wissen will.'
const FRAGEN_PASST_NICHT = 'Wenn dieser Punkt nicht zu meinem Anliegen passt, sag es mir offen.'
/** For who works there and decides nothing. */
const andere = (zuTun: string) => `Wenn jemand anderer entscheidet, auch im selben Haus, schreib zuerst eine kurze Nachricht an diese Person, im Zweifel an meine Leitung: Was soll sie entscheiden, was bringt es, ${zuTun}, was spricht dagegen, und womit kann man klein anfangen? Sag mir danach, was ich selbst beitragen kann.`
const anfrage = (an: string) => `Wenn ich privat oder für eine Organisation frage, schreib eine Anfrage an ${an}, in Alltagssprache und mit höchstens 100 Wörtern. Erklär mir vorher in zwei Sätzen die Fachwörter darin. Such auch heraus, an welche Adresse ich die Anfrage schicken kann, und sag mir, wo du das gefunden hast. Wenn du nichts findest, sag mir, wonach ich auf der Website der Stelle suchen kann.`
const ZUSTAENDIG = 'die zuständige Stelle'
const UNTERLAGE = 'für die Runde, in der sich meine Stelle mit den anderen abstimmt. Sie muss auch ohne diesen Text verständlich sein und auf die Einwände eingehen. Sie sagt, was von diesem Punkt meine Stelle betrifft, und schlägt nur vor, was die Runde selbst beschließen kann. Wenn dort jemand anderer das Thema einbringt, schreib zuerst eine kurze Nachricht an diese Person.'

function prompt(t: Teile, siteUrl: string, email: string): string {
  const inhalt = [t.heute, t.braucht, t.vorschlag, t.muster?.text, t.dafuer, t.schon].filter(Boolean).join('\n')
  // „Dürfen wir Ihre Stellungnahme …“ is somebody else's „wir".
  const wir = /\b(wir|uns|unser\w*)\b/i.test(inhalt.replace(/„[^“]*“/g, ''))
  const woerter = fachwoerter([t.worum, inhalt, t.gemeinsam, t.hilfe].join('\n'))
  return promptText([
    ['Worum es geht', `${VISION_PROMPT_ZIEL} ${t.worum} ${HILF}`],
    ['Was dabei gilt', liste('Stütz dich auf das, was hier steht, was ich dir sage und was du selbst nachgelesen hast, vor allem, wenn du in meinem Namen schreibst.', ...VISION_PROMPT_REGELN)],
    ['Woher die Angaben stammen', `Vom Gesetzgebungsmonitor (${siteUrl}), einer Website zur Gesetzgebung in Österreich. Er ist kein amtliches Angebot, und was er vorschlägt, hat niemand beschlossen. Für den Bund und für jedes Land hält er in einer Liste fest, was zu einem Gesetz veröffentlicht wird und was noch fehlt. Ein Punkt der Liste gilt als vorhanden, wenn er öffentlich zu finden ist und auch Programme ihn lesen dürfen, nicht nur Menschen. Die Liste hat den Stand vom ${VISION_LISTE_DE.asOf}. Wenn du anderswo etwas anderes findest, sag es mir. ${wir ? 'Wo „wir“ oder „unser“ steht, ist er gemeint. ' : ''}Nenn den Gesetzgebungsmonitor als Quelle, wenn du seine Angaben in einem Text für andere verwendest.`],
    ['Fachwörter in diesem Text', woerter && `\n${woerter}`],
    ['Heute', t.heute],
    ['Es braucht', satz(t.braucht)],
    ['Vorschlag des Gesetzgebungsmonitors', t.vorschlag],
    [t.muster?.stichwort ?? '', t.muster?.text],
    ['Was dafür spricht', t.dafuer],
    ['Wo es das schon gibt', t.schon],
    ['Was nur gemeinsam geht', t.gemeinsam],
    ['Frag mich zuerst', t.fragen],
    ['Hilf mir danach so', t.hilfe],
    ['Zum Nachlesen beim Gesetzgebungsmonitor', t.nachlesen],
    ['Zum Nachlesen auf den amtlichen Seiten', t.seiten],
    ['Wenn es so weit ist', `Dann kann man die Änderung dem Gesetzgebungsmonitor melden, an ${email} und mit der Adresse der Seite, auf der sie zu sehen ist.`],
  ])
}

const VORSCHLAG_UND_EINWAENDE = (siteUrl: string) => [`Der ganze Vorschlag: ${siteUrl}${VISION_CHANGES_PATH}#${VISION_VORSCHLAG_ID}`, `Antworten auf Fragen und Einwände: ${siteUrl}${VISION_CHANGES_PATH}#${VISION_EINWAENDE_ID}`] as const
const MUSTER = 'So könnte es aussehen'
const musterFuer = (key: string, stelle?: VisionStelle) => {
  const m = VISION_MUSTER[key]!
  return { stichwort: MUSTER, text: typeof m === 'string' ? m : (stelle === 'bund' ? m.bund : m.land)! }
}
/**
 * How a publisher turns programs away, as measured (`docs/research/landtagsregister.md`,
 * „Tirol" and „Kärnten"; `datenlage-pruefung.md`, „Nebenbefunde"). While the
 * request named three ways it can be done, the person had to find out what is
 * known.
 */
const WODURCH: Partial<Record<VisionStelle, string>> = {
  ktn: 'Die Website des Landes schließt sie aus, und zwar in der Datei robots.txt, in der steht, was Programme dürfen (gelesen am 4.12.2026). Zugelassen sind nur Suchmaschinen und die Vorschauen sozialer Netzwerke. Außerdem verlangt das Impressum des Landes für jede Nutzung der Inhalte außerhalb der eigenen Website eine schriftliche Genehmigung.',
  t: 'Die Landtagsevidenz schließt sie alle aus, und zwar in der Datei robots.txt, in der steht, was Programme dürfen (gelesen im November 2026). Auf Anfrage des Gesetzgebungsmonitors hat der Landtag im Dezember 2026 geantwortet, dass er Programmen den Zugriff nicht erlaubt.',
}
/**
 * Where programs are turned away it takes a leave, or the same text at a
 * second place: a box asks for one place they may read (`visionHaekchen.ts`).
 * An entry on data.gv.at is no such place by itself: Kärnten's can be read,
 * and the files it names lie where nobody could ask (the memo, section 5).
 */
const sperre = (stelle: VisionStelle, gesperrte: number) => ({
  stichwort: 'Zur Sperre',
  text: `Gemeint sind Programme, die dieselben öffentlichen Seiten aufrufen wie ein Mensch, zum Beispiel der Gesetzgebungsmonitor. ${WODURCH[stelle]!} Zu klären ist, warum das so eingerichtet wurde und wer es ändern darf. Wenn die Sperre vor zu vielen Zugriffen schützen soll, genügt oft eine Obergrenze. Dieselbe Erlaubnis betrifft alle ${gesperrte} gesperrten Punkte in der Liste für ${ortDe(stelle).fuer}. Was davon schon vorhanden ist, sieht man erst danach. Es gibt auch einen zweiten Weg: Der Punkt gilt als vorhanden, wenn dieselbe Angabe zusätzlich an einem Ort steht, den Programme lesen dürfen, etwa auf data.gv.at. Ein Eintrag dort genügt aber nur, wenn Programme auch die Dateien lesen dürfen, auf die er verweist.`,
})
/** Where those who would have to agree meet already; whose round is not known to us gets none named. */
const rundeDe = (stelle: VisionStelle, wer: VisionZustaendig): string => {
  if (wer === 'regierung') return 'wo sich Bund und Länder ohnehin abstimmen, etwa in ihrer Kooperation für Standards der digitalen Verwaltung (BLSG)'
  return stelle === 'bund' ? 'wo sich Bund und Länder ohnehin abstimmen' : 'wo sich die Landtage ohnehin abstimmen, etwa in der Konferenz der Landtagspräsidentinnen und Landtagspräsidenten'
}

/** What else of the same publisher's list one has to know at a box: a reference to a draft is worth nothing once that is gone. */
const AUCH: Readonly<Record<string, { satz: string; zeile: VisionDokument; punkt: string }>> = {
  'vorlage.entwurf': { satz: 'Zu „Bleibt auffindbar“ beim Entwurf steht dort:', zeile: 'entwurf', punkt: 'bleibt' },
}
const zeileVon = (stelle: VisionStelle, key: string): VisionListenzeile => visionListe(stelle).flatMap((g) => g.zeilen).find((z) => z.key === key)!
const punktVon = (stelle: VisionStelle, key: string, punkt: string) => {
  const z = zeileVon(stelle, key)
  return punkt === 'struktur' ? z.struktur! : z.angaben.find((a) => a.key === punkt)!
}

/** What a document is in today, read on after „Der Entwurf erscheint". */
const FORM_DE: Readonly<Record<Exclude<VisionForm, 'Fehlt'>, string>> = {
  Website: 'auf einer Website',
  'Website und PDF': 'auf einer Website und als PDF',
  'Website und Register des Landtags': 'auf einer Website und im Register des Landtags',
  'Register des Landtags': 'im Register des Landtags',
  'Register des Landtags und PDF': 'im Register des Landtags und als PDF',
  'Register des Landtags und Word': 'im Register des Landtags und als Word-Datei',
  'Eigenes Register des Landtags': 'in einem eigenen Register des Landtags',
  PDF: 'als PDF',
  'PDF je Sitzung': 'als PDF je Sitzung',
  'PDF, nicht bei jedem Gesetz': 'als PDF, nicht bei jedem Gesetz',
  'Word oder PDF': 'als Word-Datei oder PDF',
  'Dokument, nicht bei jedem Gesetz': 'als Dokument, nicht bei jedem Gesetz',
  'Eigene Datenstruktur': 'in einer eigenen Datenstruktur',
}
/**
 * What a structure's box says today is a word or two („Website und PDF."),
 * read on after its name on the page: here in a sentence, with where the
 * document lies. Tirol's and Kärnten's words on that have a verb and no
 * subject. `tests/vision.test.ts` reads every form this makes.
 */
function strukturHeute(stelle: VisionStelle, key: VisionDokument, { struktur, wo }: VisionListenzeile): string {
  // Its words are sentences already.
  if (istAelteres(key)) return `In der Liste steht zu „${struktur!.name}“: ${struktur!.worte}`
  const { name, er, viele } = DOKUMENT_DE[key]
  const form = VISION_EIGENES[stelle].heute[key]!
  if (form === 'Fehlt') return `${name} wird nicht als eigenes Dokument veröffentlicht. Erst das Gesetzblatt zeigt ihn.`
  const steht = viele ? 'stehen' : 'steht'
  const ort = wo?.worte
    .replace(/^Steht /, `${wo.statt ? name : er} ${steht} `)
    .replace(/^Ob es (.+?) steht,/, `Ob ${name.charAt(0).toLowerCase()}${name.slice(1)} $1 ${steht},`)
  const unveraendert = ort === wo?.worte
  if (wo?.statt) return unveraendert ? `${name} ${steht} ${ort!.charAt(0).toLowerCase()}${ort!.slice(1)}` : ort!
  return `${name} ${viele ? 'erscheinen' : 'erscheint'} ${FORM_DE[form]}.${ort ? ` ${unveraendert ? 'Dazu steht in der Liste: ' : ''}${ort}` : ''}`
}

/** Which line's pages show a document whose own line names none: the Stellungnahmen lie at the draft, unless they are in the Landtag's register, and what the Landtag decides is there too. */
const SEITEN_BEI: Partial<Record<VisionDokument, VisionDokument>> = { stellungnahmen: 'entwurf', antrag: 'verfahren', beschluss: 'verfahren' }
/**
 * The publisher's own pages. A closed one is among them: a person may look
 * there. Kärnten has no register, so whatever it has is on the Land's closed
 * website, also where a box is open. Where the Landesregierung answers for a
 * box and the document lies in the Landtag's register, the Land's own page is
 * named too, or whoever asks from outside is sent to the Landtag. Steiermark's
 * one address is the Landtag's list of drafts, so there no other document has
 * a page.
 */
function seitenZu(stelle: VisionStelle, key: VisionDokument, gesperrt: boolean, regierung: boolean): readonly SourceAddress[] {
  const von = (k: VisionDokument) => zeileVon(stelle, k).wo?.links ?? []
  const { drafts, landtag }: Partial<LandAddresses> = stelle === 'bund' ? {} : LAND_ADDRESSES[stelle]
  const imRegister = key === 'stellungnahmen' && landtag && VISION_EIGENES[stelle].heute.stellungnahmen?.startsWith('Register')
  const verweigert = gesperrt || !landtag ? [drafts, landtag].filter((a) => a && isClosedUrl(a.href, VERWEIGERT)) as SourceAddress[] : []
  const land = regierung && drafts && landtag ? [{ label: `Seite ${stelle === 'w' ? 'der Stadt' : 'des Landes'} zu den Entwürfen`, href: drafts.href }] : []
  const alle = [...von(imRegister ? 'verfahren' : SEITEN_BEI[key] ?? key), ...verweigert, ...land]
    // The RIS has the Bund's drafts and none of the Stellungnahmen.
    .filter((s) => key !== 'stellungnahmen' || s.href !== BUND_ADDRESSES.ris.href)
  return alle.filter((s, i) => alle.findIndex((a) => a.href === s.href) === i)
}

/** The pages whose publisher does not let programs read them. How each does it is measured and written out (`WODURCH`). */
const VERWEIGERT = CLOSED_SOURCES.filter((s) => s.why === 'refused')
/** A page by its name and address. A bare host as a name says nothing the address does not. */
function seiteDe({ label, href }: SourceAddress): string {
  const zu = isClosedUrl(href, VERWEIGERT)
  const name = /\.at$/.test(label) ? (zu ? 'Website des Landes' : '') : label
  return `${name}${zu ? ' (schließt Programme aus)' : ''}${name && ': '}${href}`
}

/** The request at one open box of a publisher's list; `punkt.key` is `struktur` for the line's first. */
export function visionKaestchenPrompt(stelle: VisionStelle, zeile: VisionListenzeile, punkt: VisionListenpunkt, { siteUrl, email }: { siteUrl: string; email: string }): string {
  const key = zeile.key as VisionDokument
  const ort = ortDe(stelle)
  const gruppen = visionListe(stelle)
  const gruppe = gruppen.find((g) => g.zeilen.some((z) => z.key === key))!
  const wer = stelleDe(stelle, gruppe.key)
  const gesperrt = punkt.stand === 'gesperrt'
  const struktur = punkt.key === 'struktur'
  const oeffnet = gesperrt && !gruppe.sperre?.selbst ? stelleDe(stelle, gruppen.find((g) => g.sperre?.selbst)!.key) : undefined
  const allein = visionAllein(punkt)
  // Carried over once and done: nothing comes back with every law.
  const einmal = istAelteres(key)
  const auch = gesperrt ? undefined : AUCH[`${key}.${punkt.key}`]
  const schon = gesperrt ? undefined : visionSchonBei(key, punkt.key, stelle)
  const seiten = seitenZu(stelle, key, gesperrt, gruppe.key === 'regierung')
  const name = `„${punkt.name}“ ${DOKUMENT_DE[key].bei}`
  const worum = gesperrt
    ? `${ort.dort} ist dafür noch etwas zu ändern: Programme dürfen die Seiten nicht lesen, auf denen man den Punkt ${name} nachprüfen könnte. Deshalb gilt er nicht als vorhanden.`
    : `${ort.dort} fehlt dafür noch ${struktur ? `etwas: ${stelle === 'bund' && key === 'aeltere-texte' ? AELTERE_BUND : STRUKTUR_DE[key]}` : `ein Punkt, ganz oder teilweise: ${name}.`}`
  const dort = [oeffnet?.dort, wer.dort].filter(Boolean).join(', ')
  return prompt({
    worum: `${worum} ${oeffnet ? `Für den Punkt selbst ist ${wer.name} zuständig, erlauben kann das Lesen ${oeffnet.name}.` : `Zuständig ist ${wer.name}.`}`,
    heute: `${struktur ? strukturHeute(stelle, key, zeile) : `In der Liste steht zu „${punkt.name}“: ${punkt.worte}`}${auch ? ` ${auch.satz} ${punktVon(stelle, auch.zeile, auch.punkt).worte}` : ''}`,
    braucht: punkt.braucht!,
    vorschlag: gesperrt ? undefined : vorschlagZu(key, punkt.key),
    muster: gesperrt ? sperre(stelle, visionGezaehlt(...gruppen.flatMap((g) => g.zeilen)).gesperrt) : musterFuer(`${key}.${punkt.key}`, stelle),
    dafuer: stelle === 'bund' ? DAFUER[`${key}.${punkt.key}`] : undefined,
    // A structure is there or it is not, and once it is, only the right field counts (`visionHaekchen.ts`): any other entry can be solved in more than one way.
    schon: schon?.length ? `${liste(...schon.map((s) => `${s.name}: ${punktVon(s.key, key, punkt.key).worte}`))}${struktur || zeile.struktur?.stand === 'ja' ? '' : '\nAuch eine andere Lösung als die oben beschriebene genügt.'}` : undefined,
    gemeinsam: allein ? undefined : `Ganz lösen kann das keine Stelle allein. Vorher muss ein Punkt gelöst sein, der Bund und Länder gemeinsam betrifft: „${visionWartetAuf(punkt.wartetAuf!)}“. Hilf mir deshalb bei dem, was schon jetzt möglich ist: etwas vorbereiten, nachfragen oder das Thema dort einbringen, ${rundeDe(stelle, gruppe.key)}.`,
    fragen: `${FRAGEN} Frag als Erstes, ob ich ${dort} oder bei einer anderen öffentlichen Stelle arbeite oder ob ich privat oder für eine Organisation frage.${liste(
      gesperrt
        ? 'Wenn ich bei einer öffentlichen Stelle arbeite, frag weiter, warum es die Sperre gibt, wer sie technisch ändern kann, wer das entscheidet und was dagegen spricht.'
        : 'Wenn ich bei einer öffentlichen Stelle arbeite, frag weiter, was meine Aufgabe ist, wie dort heute gearbeitet wird und mit welcher Software, wer zustimmen muss und was dagegen spricht.',
      FRAGEN_PRIVAT,
    )}\n${FRAGEN_PASST_NICHT}`,
    hilfe: liste(
      gesperrt
        ? 'Wenn ich die Erlaubnis selbst geben kann, schreib mir einen kurzen Plan: Was ist einmal zu ändern, und worauf ist danach zu achten?'
        : allein
          ? `Wenn ich es selbst umsetzen kann, schreib mir einen kurzen Plan: ${einmal ? 'Was ist vorher zu klären, und was ist dann zu tun?' : 'Was ist einmal einzurichten, und was ist danach jedes Mal zu tun?'} Schreib außerdem fertig aus, was unter „${MUSTER}“ beschrieben ist.`
          : 'Wenn ich das selbst anstoßen kann, schreib mir einen kurzen Plan: Was lässt sich schon jetzt vorbereiten, und wen muss ich wofür fragen?',
      andere(gesperrt ? 'was ist dafür zu ändern' : einmal ? 'was ist dafür zu tun' : 'was ist dafür einmal zu tun und was jedes Mal'),
      anfrage(gesperrt ? 'die Stelle, die das Lesen erlauben kann' : ZUSTAENDIG),
    ),
    nachlesen: liste(
      `Die Liste für ${ort.fuer}: ${siteUrl}${adresse(key, stelle)}`,
      punkt.wartetAuf && `${allein ? 'Welche Felder im RIS fehlen' : 'Was Bund und Länder dafür gemeinsam tun müssen'}: ${siteUrl}${adresse(punkt.wartetAuf)}`,
      ...VORSCHLAG_UND_EINWAENDE(siteUrl),
      (key === 'verfahren' || key === 'aeltere-verfahren') && struktur && `Wie die Angaben im Standard ELI‑DL heißen: ${VISION_VORSCHLAG_DE.technik.link.href}`,
    ),
    seiten: seiten.length ? liste(...seiten.map(seiteDe)) : undefined,
  }, siteUrl, email)
}

/** The request at a line that is done once for all ten, one for the whole line, as what it takes is. The rule is all ten's: no one of them can carry it out alone, so nobody gets a plan for it. */
export function visionGemeinsamPrompt(gruppe: Pick<VisionListengruppe, 'key' | 'name'>, zeile: VisionListenzeile, { siteUrl, email }: { siteUrl: string; email: string }): string {
  const alle = gruppe.key === 'gemeinsam'
  return prompt({
    worum: `Manches ist dafür nur einmal zu tun, für Bund und Länder gemeinsam. Hier geht es um einen solchen Punkt: „${zeile.name}“. ${alle ? 'Zuständig sind Bund und Länder gemeinsam, Regierungen und Parlamente.' : `Zuständig ist das ${gruppe.name}.`}`,
    heute: liste(...zeile.angaben.filter((a) => a.stand !== 'ja').map((a) => `${a.name}: ${a.worte}`)),
    braucht: zeile.braucht!,
    vorschlag: zeile.key === 'regel' ? VORSCHLAG_GANZ : undefined,
    muster: musterFuer(zeile.key),
    fragen: `${FRAGEN} Frag als Erstes, ob ich im Bundeskanzleramt, in einem Ministerium, im Amt einer Landesregierung, bei einem Landtag oder beim Parlament arbeite oder ob ich privat oder für eine Organisation frage.${liste(
      'Wenn ich bei einer dieser Stellen arbeite, frag weiter, was meine Aufgabe ist, in welcher Runde sich meine Stelle mit den anderen abstimmt, wer dort ein Thema einbringen kann und welche Einwände zu erwarten sind.',
      FRAGEN_PRIVAT,
    )}\n${FRAGEN_PASST_NICHT}`,
    hilfe: liste(
      !alle && `Wenn ich im ${gruppe.name} arbeite, schreib mir einen kurzen Plan: Was ist einmal einzurichten, was ist danach laufend zu tun, und wer muss zustimmen? Wenn dort jemand anderer entscheidet, schreib zuerst eine kurze Nachricht an diese Person.`,
      alle
        ? `Wenn ich bei einer dieser Stellen arbeite, schreib die Unterlage, die unter „${MUSTER}“ beschrieben ist, ${UNTERLAGE}`
        : `Wenn ich bei einer anderen dieser Stellen arbeite, schreib eine kurze Unterlage, höchstens eine A4-Seite, ${UNTERLAGE}`,
      anfrage(ZUSTAENDIG),
    ),
    nachlesen: liste(
      `Die Liste mit diesem Punkt: ${siteUrl}${adresse(zeile.key)}`,
      ...VORSCHLAG_UND_EINWAENDE(siteUrl),
      `Die Liste eines einzelnen Landes, zum Beispiel für Salzburg: ${siteUrl}${VISION_CHANGES_PATH}?${VISION_SOURCE_PARAM}=${LAND_SLUG.sbg}`,
    ),
  }, siteUrl, email)
}
