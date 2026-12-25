/**
 * The request for an AI assistant at one box of the checklist (maintainer,
 * 25.12.2026; `VisionListenDetail`): who opened „Verweis auf den Entwurf" at
 * their own Landesregierung wants to know how to do just that.
 *
 * EVERYTHING WE KNOW ABOUT THE BOX IS IN IT: what is there today, what it
 * takes, what our proposal says of the entry, who has it already and how they
 * do it, and the line's own address. An assistant that cannot open the page
 * works from that alone. It is drawn from the list's data, so a box that
 * changes changes its request.
 *
 * ONE THING IS WRITTEN FOR IT (`VISION_MUSTER`): what the entry could look
 * like, as words one can copy. It stands in the request and not on the page,
 * which is long enough for who only wants to know what is missing.
 *
 * IT ASKS BEFORE IT PLANS, as the request at the end of the page does
 * (`visionAssistentAbsaetze`), and for the same reasons: what fits depends on
 * where one works, and who does not work there needs a letter and no plan.
 * How a house works inside we do not know, and the request says that a guess
 * has to be called one.
 *
 * TRIED IN FIVE ROLES (25.12.2026: a Landesregierung twice, a Landtag's office,
 * a ministry, a cyclists' club). What each lacked is in it now. Most who work
 * there decide nothing and need a few sentences for who does, before any plan.
 * Who asks from outside was asked for programs and approvals. An address, a
 * path and a figure were made up, so it forbids that. Whoever got the text
 * asked where it comes from, so it names its source, the day and that nobody
 * decided the proposal.
 *
 * German copy lives here, so a second language can replace it without
 * touching the page. Pure module.
 */
import { LAND_SLUG, sourceSlug } from '#shared/utils/laender'
import { VISION_CHANGES_PATH, VISION_DOC_PARAM, VISION_SOURCE_PARAM, visionZeileId, type VisionStelle } from '#shared/utils/visionAddress'
import { VISION_STELLEN } from './visionBestand'
import { VISION_ANTWORT_STUFEN_DE, VISION_VORSCHLAG, VISION_VORSCHLAG_DE, type VisionDokumentVorschlag, type VisionFeldVorschlag } from './visionDatenstruktur'
import { VISION_GEMEINSAM, VISION_LISTE_DE, visionAllein, visionGezaehlt, visionListe, visionSchonBei, visionWartetAuf, type VisionListengruppe, type VisionListenpunkt, type VisionListenzeile, type VisionWartetAuf } from './visionHaekchen'

/** What a box could look like, one for a Land and one for the Bund where they differ. */
type Muster = string | { land?: string; bund?: string }

const LIEFERN = 'Beim Landesgesetzblatt liefert das Land schon heute in diesem Format ans RIS. Wer das macht, weiß am besten, was bei diesem Dokument anders wäre.'
const EINTRAG = 'Er braucht einen Titel, einen Satz zum Inhalt, wer dafür verantwortlich ist, die Adresse der Daten und die Lizenz. Zuerst ist zu klären, wer im Haus schon Einträge auf data.gv.at betreut.'
const CELEX = 'Aus „Richtlinie (EU) 2023/2413“ wird die Nummer 32023L2413: eine 3, das Jahr, ein L für Richtlinie und die vierstellige Nummer.'

const ERGEBNIS = 'Ein Abschnitt in den Erläuterungen mit der Überschrift „Ergebnis der Begutachtung“: wie viele Stellungnahmen kamen, was sich danach geändert hat und in welchem Paragraphen, welche größeren Wünsche nicht übernommen wurden und warum. Hat sich nichts geändert, steht auch das dort.'
const ANTWORT = `Eine Tabelle mit vier Spalten: die Anregung in einem Satz, zu welchen Stellungnahmen sie gehört, die Stufe (${VISION_ANTWORT_STUFEN_DE}) und der Grund. Gleiche Anregungen stehen in einer Zeile. Privatpersonen werden nicht genannt, nur gezählt, außer sie willigen ein, auch nicht im Satz zur Anregung. Von nicht öffentlichen Stellungnahmen steht nur da, wie viele es sind. Anregung und Stellungnahme hält man beim Durchgehen fest, Stufe und Grund erst, wenn der Text der Vorlage steht. Interne Notizen gehören in eine eigene Spalte, die nicht veröffentlicht wird. Klein anfangen lässt sich im eigenen Haus: die Spalten schon beim Durchgehen so führen und über das Veröffentlichen später entscheiden.`
/** What an official body asked for, as the reason one can give one's own superiors (`framing.md`, the yardsticks). */
const ENTSCHLIESSUNG = '2017 bat der Nationalrat die Bundesregierung, in jeder Regierungsvorlage kurz zu begründen, welchen Anregungen sie gefolgt ist (Entschließung 200/E, alle Klubs dafür).'

/** By document and entry, `struktur` for a line's first box; and by the line for what is done once for all ten. */
export const VISION_MUSTER: Readonly<Record<string, Muster>> = {
  'entwurf.struktur': `${LIEFERN} Vorbereiten lässt sich eine Formatvorlage für Entwürfe, die Paragraphen und Frist als eigene Angaben führt.`,
  'entwurf.beginn': '„Begutachtung von [Tag] bis [Tag]“ statt nur „bis [Tag]“, in der Liste der Entwürfe und beim Entwurf selbst. Der Beginn ist der Tag, an dem der Entwurf zur Begutachtung versandt wurde.',
  'entwurf.an': 'Beim Parlament hat jeder Entwurf eine Seite mit dem Formular. In das neue Feld gehört ihre Adresse.',
  'entwurf.eu': `In das neue Feld gehört dieselbe Nummer wie später beim Gesetzblatt. ${CELEX} Setzt der Entwurf nichts um, steht dort „keine“.`,
  'entwurf.bleibt': 'Endet die Frist, wird nichts gelöscht, nur ergänzt: „Die Frist endete am [Tag].“ Entwurf und Stellungnahmen behalten ihre Adresse, auch wenn die Website umgebaut wird. Zu klären ist, wie man mit Namen von Privatpersonen umgeht: Wer die Einwilligung zurücknimmt, wird nicht mehr genannt, nur noch gezählt.',
  'stellungnahmen.struktur': 'Eine Tabelle oder Datei mit einer Zeile je Stellungnahme und denselben Spalten für alle. Welche dieser Angaben schon erfasst werden, etwa beim Eingang, lässt sich sofort nachsehen.',
  'stellungnahmen.beim-entwurf': 'Beim Entwurf steht ein Satz mit Link: „Die Stellungnahmen zu diesem Entwurf stehen hier.“ Kommen sie erst später, steht dort, wann und wo sie erscheinen.',
  'stellungnahmen.verzeichnis': `Ein Eintrag für alle Stellungnahmen genügt, nicht einer je Gesetz. ${EINTRAG}`,
  'stellungnahmen.lizenz': 'Beim Einreichen stehen zwei Fragen nebeneinander, denn sie sind nicht dasselbe: „Dürfen wir Ihre Stellungnahme mit Ihrem Namen veröffentlichen?“ und „Darf man sie weiterverwenden, wenn man Sie als Quelle nennt (CC BY 4.0)?“ Wer Nein sagt, kann trotzdem Stellung nehmen.',
  'vorlage.struktur': `${LIEFERN} Vorbereiten lässt sich eine Formatvorlage, in der Gesetzestext, Erläuterungen und der Verweis auf den Entwurf ihren festen Platz haben.`,
  'vorlage.entwurf': {
    land: 'Eine Zeile am Anfang der Erläuterungen: „Entwurf zur Begutachtung:“ und seine Adresse. Stehen die Stellungnahmen woanders, kommt eine zweite dazu: „Stellungnahmen dazu:“. Wurden mehrere Entwürfe zusammengelegt, stehen alle da. Am wenigsten Arbeit macht es, wenn die Zeile schon in dem Muster steht, aus dem neue Vorlagen entstehen. Zu klären ist, woher man beim Schreiben der Vorlage die Adresse des Entwurfs weiß und ob sie auf Dauer gleich bleibt.',
    bund: 'In das neue Feld gehört die Adresse, die der Entwurf im RIS hat. Wurden mehrere Entwürfe zusammengelegt, stehen alle da.',
  },
  'vorlage.ergebnis': { land: ERGEBNIS, bund: `${ERGEBNIS} ${ENTSCHLIESSUNG}` },
  'vorlage.antwort': { land: ANTWORT, bund: `${ANTWORT} Auf das Feld im RIS muss niemand warten: Bis dahin kann die Tabelle in den Erläuterungen stehen. ${ENTSCHLIESSUNG} Die Tabelle nennt auch, was nicht übernommen wurde.` },
  'gesetzblatt.vorlage': {
    land: 'Im Eintrag des Gesetzes im RIS steht der Link auf die Seite der Vorlage oder des Antrags im Register des Landtags, nicht nur deren Nummer.',
    bund: 'Neben der Nummer der Regierungsvorlage steht der Link auf ihre Seite. Kam das Gesetz aus einem Antrag, führt er zum Antrag.',
  },
  'gesetzblatt.eu': `${CELEX} Setzt ein Gesetz mehrere Richtlinien um, stehen alle da. Damit es niemand vergisst, gehört die Frage „Setzt das Gesetz eine EU-Richtlinie um?“ auf die Prüfliste vor der Kundmachung.`,
  'antrag.struktur': 'Der Antrag ist im Register als Gesetzesantrag gekennzeichnet, und sein Text ist in Paragraphen gegliedert, so wie später das Gesetzblatt.',
  'antrag.gesetz': 'Eine eigene Art im Register oder ein Vermerk genügt. Wer den Antrag einträgt, weiß, ob ein Gesetzestext dabei ist.',
  'antrag.klub': '„Eingebracht von Abgeordneten der Klubs A und B.“ Bringen mehrere Klubs ihn gemeinsam ein, stehen alle da.',
  'antrag.ergebnis': 'Ein Feld mit fünf möglichen Antworten: offen, beschlossen, abgelehnt, zurückgezogen oder mit der Gesetzgebungsperiode verfallen. Dazu der Tag.',
  'verfahren.struktur': `Das Register bleibt, wie es ist, und gibt seine Angaben zusätzlich in diesem Standard aus. Welche Angabe dort wie heißt, steht hier: ${VISION_VORSCHLAG_DE.technik.link.href}`,
  'verfahren.eingang': '„Eingelangt am [Tag]“, als eigenes Feld mit diesem Namen. Gemeint ist der Tag im Landtag, nicht der Beschluss der Landesregierung davor.',
  'verfahren.abstimmung': 'Je Abstimmung eine Zeile: der Tag, Ausschuss oder Plenum, das Ergebnis und für jeden Klub „dafür“ oder „dagegen“. „Mehrstimmig“ allein sagt nicht, wer wie gestimmt hat.',
  'verfahren.bericht': 'Auf der Seite der Vorlage führt je ein Link zum Ausschussbericht und zum Protokoll der Sitzung. Gibt es keinen Bericht, steht dort „kein Ausschussbericht“.',
  'verfahren.mitreden': 'Ein Satz bei der Vorlage: „Zu dieser Vorlage nimmt der Landtag Stellungnahmen bis [Tag] entgegen“, mit der Adresse, oder „Zu dieser Vorlage nimmt der Landtag keine Stellungnahmen entgegen.“ Gilt dasselbe bei jeder Vorlage, kann das Register den Satz selbst einsetzen. Zu klären ist, was die Geschäftsordnung des Landtags dazu sagt.',
  'verfahren.verzeichnis': `Ein Eintrag für das ganze Register genügt. ${EINTRAG}`,
  'verfahren.lizenz': '„Die Angaben aus diesem Register dürfen weiterverwendet werden, wenn die Quelle genannt wird (CC BY 4.0).“ Der Satz steht dort, wo ihn jeder findet, etwa am Ende jeder Seite des Registers. Zu klären ist, ob einzelne Dokumente davon ausgenommen sind.',
  'beschluss.struktur': 'Der beschlossene Text ist derselbe, der später ins Gesetzblatt kommt. Wer ihn dafür ins RIS-Format bringt, müsste das schon beim Beschluss tun.',
  'beschluss.text': 'Der ganze Gesetzestext mit allen beschlossenen Änderungen, als eigenes Dokument beim Beschluss. Vorlage und Änderungen nebeneinander genügen nicht, denn dann muss sie jeder selbst zusammensetzen.',
  regel: 'Ein Papier von einer Seite. Was es bringt: Wer sieht, was die anderen vorbereiten, kann sich abstimmen, bevor etwas beschlossen ist. Was bleibt: Jede Stelle entscheidet und veröffentlicht weiter selbst. Was es kostet: Eine Zahl für das Ganze kennt der Begutachtungs-Monitor nicht. Was zu entscheiden ist: welche Angaben Pflicht sind, wie Adresse und Verfahrensnummer lauten und wer die Regel betreut.',
  ris: 'Beim Landesgesetzblatt gibt es das schon: Das Land liefert, das RIS veröffentlicht. Für Entwürfe des Bundes gibt es im RIS schon eine eigene Anwendung. Zu klären ist, was davon sich für die Länder übernehmen lässt, was es kostet und wer es trägt.',
  felder: 'Für jedes Feld eine Zeile: wie es heißt, was hineingehört, wer es ausfüllt und ob es Pflicht ist. Gibt es etwas nicht, steht dort „keine“, damit klar ist, dass es niemand vergessen hat.',
  adressen: 'Die Adresse beim Gesetzblatt ist das Vorbild: Kürzel des Landes, Jahr, Nummer. Für einen Entwurf könnte sie so aussehen: eli/entwurf/[Land]/[Jahr]/[Nummer]. Sie bleibt gleich, auch wenn die Website umgebaut wird.',
  daten: 'Eine einzige Umwandlung im RIS für alle Texte. Bund und Länder liefern weiter im RIS-Format.',
  'eu-meldung': 'Bei jeder Meldung steht die feste Adresse des Gesetzes, zum Beispiel https://ris.bka.gv.at/eli/lgbl/SA/2025/53/20250616, statt eines Links, der sich ändern kann. Ein Satz in der Anleitung für alle, die dort eintragen, genügt.',
}

const satz = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}${/[.“]$/.test(text) ? '' : '.'}`
const dokumente = VISION_VORSCHLAG.flatMap((s) => s.dokumente)
const dokument = (key: string): VisionDokumentVorschlag => dokumente.find((d) => d.key === key)!
const feldWorte = (f: VisionFeldVorschlag): string => [satz(f.text.replace(/:$/, '.')), ...(f.punkte ?? []).map((p) => `${p.name}: ${p.text}`)].join(' ')
const zeilen = (felder: readonly VisionFeldVorschlag[]) => felder.map((f) => `- ${f.name}: ${feldWorte(f)}`).join('\n')
/** What our proposal says of a box: at the structure every entry of the document, at an entry what belongs in it. An entry it knows by another name („Station davor") has its pattern instead: in the trials the second name only confused. */
function vorschlagZu(key: string, punkt: string, name: string): string | undefined {
  const { felder } = dokument(key)
  if (punkt === 'struktur') return `Diese Angaben gehören dazu:\n${zeilen(felder)}`
  const feld = felder.find((f) => f.name === name)
  return feld && feldWorte(feld)
}
/** At the line about the rule itself: the entries of every document in full, of the others the names. */
const VORSCHLAG_GANZ = `${dokument('kopf').name} hat diese Angaben:\n${zeilen(dokument('kopf').felder)}\nDazu kommen:\n${dokumente.filter((d) => d.key !== 'kopf').map((d) => `- ${d.name}: ${d.felder.map((f) => f.name).join(', ')}`).join('\n')}`

const adresse = (key: string, stelle?: VisionStelle): string => {
  const query = [...(stelle ? [`${VISION_SOURCE_PARAM}=${sourceSlug(stelle)}`] : []), `${VISION_DOC_PARAM}=${key}`].join('&')
  return `${VISION_CHANGES_PATH}?${query}#${visionZeileId(key)}`
}

/** Three kinds of box: one a publisher fills, one that is closed to programs, and a line that is done once for all ten. */
interface Fall { art: 'eigen' | 'gesperrt' | 'gemeinsam'; name: string; wo: string; wer: string; heute: string; braucht: string; muster?: string; vorschlag?: string; schon?: string; wartetAuf?: VisionWartetAuf; seiten?: readonly { label: string; href: string }[]; pfad: string }

/** What to ask who works there; who asks from outside is asked something else (`prompt`). */
const FRAGEN: Readonly<Record<Fall['art'], string>> = {
  eigen: 'Was ist meine Aufgabe? Wie entsteht das heute, und mit welchem Programm? Wer muss zustimmen, und was spricht bei uns dagegen?',
  gesperrt: 'Was weiß ich darüber, wie und warum gesperrt ist? Wer betreibt die Website, und wen kenne ich dort?',
  gemeinsam: 'Was ist meine Aufgabe, und in welchem Land? In welcher Runde sitzt mein Haus mit den anderen, und wie kommt dort etwas auf die Tagesordnung? Was wird man dort dagegen sagen?',
}
const PLAN = 'Kann ich es selbst umsetzen: ein kurzer Plan. Was richtet man einmal ein, und was ist danach jedes Mal zu tun? Dazu das Muster, fertig geschrieben.'
const ANDERE = 'Entscheidet jemand anderer, auch im selben Haus: zuerst ein paar Sätze an diese Stelle. Was soll sie entscheiden, was bringt es, was ist dafür einmal und was jedes Mal zu tun, was spricht dagegen, und womit könnte man klein anfangen? Danach, was ich selbst beitragen kann.'
const RUNDE = 'Arbeite ich in einer Regierung, einem Landtag oder im Parlament: ein Papier von einer Seite für die Runde, in der das Thema Platz hat. Es muss ohne diesen Prompt verständlich sein und sagen, was davon mein Haus betrifft. Bitte die Runde nur um etwas, das sie selbst beschließen kann.'

function prompt(f: Fall, siteUrl: string, email: string): string {
  const allein = f.art !== 'gemeinsam' && visionAllein(f)
  const seite = `${siteUrl}${VISION_CHANGES_PATH}`
  return [
    `Worum es geht: Ich möchte mithelfen, dass man in Österreich den Weg jedes Gesetzes verfolgen kann, vom ersten Entwurf bis zum Gesetzblatt. ${f.art === 'gesperrt' ? `Bei „${f.name}“ (${f.wo}) dürfen Programme heute nicht nachsehen.` : `Dafür fehlt noch: „${f.name}“ (${f.wo}).`} Zuständig: ${f.wer}. Hilf mir, genau das ${f.art === 'gesperrt' ? 'zu ändern' : 'umzusetzen'}.`,
    `Woher das kommt: Vom Begutachtungs-Monitor (${siteUrl}). Er ist ein Projekt mit offenem Quelltext, kein amtliches Angebot. Nachgesehen hat er bis ${VISION_LISTE_DE.asOf}. Was er vorschlägt, hat niemand beschlossen. Schreibst du etwas davon für andere auf, nenn ihn als Quelle. Steht hier „wir“, ist er gemeint.`,
    `Heute:${f.art === 'gemeinsam' ? '\n' : ' '}${f.heute}`,
    `Es braucht: ${satz(f.braucht)}`,
    f.vorschlag && `Was der Begutachtungs-Monitor dazu vorschlägt: ${f.vorschlag}`,
    f.muster && `So könnte es aussehen: ${f.muster}`,
    f.schon && `Wer es schon hat (manche lösen es anders, auch das genügt):\n${f.schon}`,
    f.wartetAuf && !allein && `Was gemeinsam nötig ist: Ganz lösen kann es keine Stelle allein, es hängt an „${visionWartetAuf(f.wartetAuf)}“ (${siteUrl}${adresse(f.wartetAuf)}). Hilf mir darum bei dem, was sich jetzt schon tun lässt: vorbereiten, nachfragen und das Thema dort einbringen, wo sich Bund und Länder ohnehin abstimmen.`,
    f.wartetAuf && allein && `Wer das Feld anlegt: das Bundeskanzleramt, es betreibt das RIS. Mehr dazu: ${siteUrl}${adresse(f.wartetAuf)}`,
    f.seiten?.length && `Die Seiten der Stelle, für mich: ${f.seiten.map((s) => `${s.label} (${s.href})`).join(', ')}. Öffne sie nicht selbst, nicht jede erlaubt das Programmen.`,
    `Nachlesen: ${siteUrl}${f.pfad} zeigt die Liste, ${seite}#vorschlag den ganzen Vorschlag, ${seite}#einwaende Antworten auf Fragen und Einwände.${f.art === 'gemeinsam' ? ` Jede Stelle hat dort auch ihre eigene Liste, etwa ${seite}?${VISION_SOURCE_PARAM}=${LAND_SLUG.sbg}.` : ''} Wenn du eine Seite nicht öffnen kannst, sag es mir und arbeite mit dem, was hier steht.`,
    `Zuerst mich fragen: Immer nur eine Frage auf einmal, höchstens fünf, und nur, was du wirklich brauchst. Die erste: Arbeite ich ${f.art === 'gemeinsam' ? 'in einer Regierung, einem Landtag, im Parlament oder im Bundeskanzleramt' : 'dort, in einer anderen Stelle'}, oder frage ich von außen? Arbeite ich in der Verwaltung, dann weiter: ${FRAGEN[f.art]} Frage ich von außen, dann nur: Schreibe ich für mich oder für eine Organisation, und was will ich selbst wissen? Passt dieses Kästchen nicht dazu, sag es mir offen. Vertrauliches brauchst du dafür nicht.`,
    ['Dann helfen, je nachdem, was auf mich zutrifft:',
      ...(f.wer === GEMEINSAM ? [] : [PLAN, ANDERE]),
      ...(f.art === 'gemeinsam' ? [RUNDE] : []),
      'Frage ich von außen: eine Anfrage in Alltagssprache, höchstens 100 Wörter. Erklär mir davor in zwei Sätzen die Fachwörter darin, und sag mir, wonach ich auf den Seiten der Stelle suche, um die richtige Adresse zu finden.',
    ].join('\n- '),
    'Was dabei gilt: Halte dich an das, was hier steht und was ich dir sage. Erfinde keine Adressen, Zahlen, Fristen oder Stellen. Was du nur vermutest, etwa wie das Haus arbeitet oder was ein Gesetz verlangt, nennst du eine Vermutung. Schreib in meinem Namen nichts, was ich nicht selbst weiß. Verschicke nichts, bevor ich zugestimmt habe.',
    `Zum Schluss: Vorhanden ist es, wenn es öffentlich zu finden ist und auch Programme es lesen dürfen. Dann kann es jeder an ${email} melden, mit der Adresse, unter der man es sieht.`,
  ].filter(Boolean).join('\n\n')
}

const musterFuer = (key: string, stelle?: VisionStelle): string | undefined => {
  const m = VISION_MUSTER[key]
  return typeof m === 'object' ? (stelle === 'bund' ? m.bund : m.land) : m
}
/** Where programs are turned away it takes a leave, or the same text at a second place: a box asks for one place they may read (`visionHaekchen.ts`). */
const ERLAUBNIS = 'Gemeint sind Programme, die dieselben öffentlichen Seiten aufrufen wie ein Mensch, zum Beispiel der Begutachtungs-Monitor. Gesperrt wird das in den Nutzungsbedingungen, in der Datei robots.txt der Website oder durch eine technische Sperre. Zu klären ist zuerst, wodurch und warum gesperrt ist und wer das ändern darf. Geht es um zu viele Zugriffe, genügt oft eine Obergrenze. Es gibt auch einen zweiten Weg: Steht dasselbe zusätzlich an einem Ort, den Programme lesen dürfen, etwa auf data.gv.at, ist es ebenfalls vorhanden.'

/** What else of the same publisher's list one has to know at a box: a reference to a draft is worth nothing once that is gone. */
const AUCH: Readonly<Record<string, { satz: string; zeile: string; punkt: string }>> = {
  'vorlage.entwurf': { satz: 'Was nach der Frist mit dem Entwurf geschieht:', zeile: 'entwurf', punkt: 'bleibt' },
}
const punktVon = (stelle: VisionStelle, zeile: string, punkt: string) => {
  const z = visionListe(stelle).flatMap((g) => g.zeilen).find((x) => x.key === zeile)!
  return punkt === 'struktur' ? z.struktur! : z.angaben.find((a) => a.key === punkt)!
}

/** The request at one open box of a publisher's list; `punkt.key` is `struktur` for the line's first. */
export function visionKaestchenPrompt(stelle: VisionStelle, zeile: VisionListenzeile, punkt: VisionListenpunkt, { siteUrl, email }: { siteUrl: string; email: string }): string {
  const { name: ort } = VISION_STELLEN.find((s) => s.key === stelle)!
  const gruppen = visionListe(stelle)
  const gruppe = gruppen.find((g) => g.zeilen.some((z) => z.key === zeile.key))!
  const wer = (g: VisionListengruppe) => (stelle === 'bund' ? g.name : `${g.name} ${ort}`)
  const key = `${zeile.key}.${punkt.key}`
  const gesperrt = punkt.stand === 'gesperrt'
  const oeffnet = gesperrt && !gruppe.sperre?.selbst && gruppen.find((g) => g.sperre?.selbst)
  const { gesperrt: gesperrte } = visionGezaehlt(...gruppen.flatMap((g) => g.zeilen))
  const auch = gesperrt ? undefined : AUCH[key]
  return prompt({
    art: gesperrt ? 'gesperrt' : 'eigen',
    name: punkt.name,
    wo: zeile.name,
    wer: `${wer(gruppe)}${oeffnet ? `, für die Erlaubnis ${wer(oeffnet)}` : ''}`,
    heute: `${punkt.worte}${auch ? ` ${auch.satz} ${punktVon(stelle, auch.zeile, auch.punkt).worte}` : ''}`,
    braucht: punkt.braucht!,
    muster: gesperrt ? `${ERLAUBNIS} Dieselbe Erlaubnis öffnet alle ${gesperrte} gesperrten Kästchen (${ort}).` : musterFuer(key, stelle),
    vorschlag: gesperrt ? undefined : vorschlagZu(zeile.key, punkt.key, punkt.name),
    schon: gesperrt ? undefined : visionSchonBei(zeile.key, punkt.key, stelle)?.map((s) => `- ${s.name}: ${punktVon(s.key, zeile.key, punkt.key).worte} ${siteUrl}${adresse(zeile.key, s.key)}`).join('\n'),
    wartetAuf: punkt.wartetAuf,
    // A line without pages of its own (the Gesetzblatt, the Stellungnahmen) gets the ones its publisher has for another.
    seiten: [zeile, ...gruppe.zeilen].map((z) => z.wo?.links).find((links) => links?.length),
    pfad: adresse(zeile.key, stelle),
  }, siteUrl, email)
}

/** Whoever is named for the rule is all ten: no one of them can carry it out alone, so it gets no plan. */
const GEMEINSAM = VISION_GEMEINSAM[0]!.name
/** The request at a line that is done once for all ten, one for the whole line, as what it takes is. */
export function visionGemeinsamPrompt(gruppe: string, zeile: VisionListenzeile, { siteUrl, email }: { siteUrl: string; email: string }): string {
  return prompt({
    art: 'gemeinsam',
    name: zeile.name,
    wo: 'einmal für Bund und Länder',
    wer: gruppe,
    heute: zeile.angaben.filter((a) => a.stand !== 'ja').map((a) => `- ${a.name}: ${a.worte}`).join('\n'),
    braucht: zeile.braucht!,
    vorschlag: zeile.key === 'regel' ? VORSCHLAG_GANZ : undefined,
    muster: musterFuer(zeile.key),
    pfad: adresse(zeile.key),
  }, siteUrl, email)
}
