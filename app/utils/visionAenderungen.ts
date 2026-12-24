/**
 * „Wer was ändern kann" (`/vision/aenderungen`): what would have to change for the
 * goal to hold, for Salzburg, by the institution that decides it
 * (23.12.2026).
 *
 * ONLY THE GOAL, NO INTERIM STEPS (maintainer, 23.12.2026): a change stands
 * here only if it still holds once everything is done. Every station refers
 * back to the one before it, never ahead: nobody knows the next one's
 * address yet.
 *
 * EVERY GAP HAS A CHANGE, EVERY CHANGE A GAP. `felder` names the fields of
 * the example's table (`visionBeispiel.ts`) a change turns into data;
 * `tests/vision.test.ts` fails when a gap has none, so the page cannot show
 * a goal without saying who could reach it. The fields' stations also place
 * a change in the overview; `station` does it where a change closes no
 * field.
 *
 * The evidence: `docs/research/vision-bestandsaufnahme.md`, „Die
 * Änderungen". „Nr. 10" in a text is this list's number and becomes a link
 * (`visionTeile`); a Vorlage's number is above it and stays text.
 *
 * German copy lives here, beside the keys. Pure module.
 */
import type { RouteLocationRaw } from 'vue-router'
import { VISION_CHANGE_PARAM, VISION_CHANGES_PATH } from '#shared/utils/visionAddress'
import { listDe } from '#shared/utils/draftList/listDe'
import { VISION_BEISPIEL_LUECKEN, VISION_BEISPIEL_STATIONEN, type VisionBeispielStation, type VisionFeld } from './visionBeispiel'
import { VISION_HAEUFIG, type VisionFrage, type VisionStation } from './visionBestand'

/**
 * What a change needs: an instruction inside the own house, a decision of
 * the Landtag for its register, an arrangement between two institutions, or
 * an agreement of all ten.
 */
export type VisionBraucht = 'anweisung' | 'entscheidung' | 'abmachung' | 'einigung'
export const VISION_BRAUCHT_DE: Readonly<Record<VisionBraucht, string>> = {
  anweisung: 'eine Anweisung im eigenen Haus',
  entscheidung: 'eine Entscheidung des Landtags',
  abmachung: 'eine Abmachung',
  einigung: 'eine Einigung von Bund und Ländern',
}
/** Who has to be in: the institution alone, two of them, or all ten. The bar's three looks. */
export type VisionWerMit = 'selbst' | 'zwei' | 'alle'
export const VISION_WER_MIT: Readonly<Record<VisionBraucht, VisionWerMit>> = { anweisung: 'selbst', entscheidung: 'selbst', abmachung: 'zwei', einigung: 'alle' }

/**
 * The formats of the goal, by the name they have on the page; „RIS‑Format"
 * is the XML the Gesetzblätter stand in there. „neue Regel" where no
 * standard exists yet: ELI‑DL has no field for where one writes to, for the
 * consent, or for the answer to a suggestion, so its name alone would
 * promise what is not there (24.12.2026).
 */
export type VisionStandardName = 'RIS‑Format' | 'ELI' | 'ELI‑DL' | 'Akoma Ntoso' | 'DCAT‑AP' | 'neue Regel'

export interface VisionAenderung {
  nr: number
  /** What there is to do, as an action. */
  titel: string
  /** What the figure names beside the bar; `format` says it in full. */
  standards: readonly VisionStandardName[]
  heute: string
  /** Where the answer stands in the goal. */
  ort: string
  neu: string
  /** Who does it already: in the figure's line in a few words (`kurz`), opened with what they do. */
  kurz: string
  schon: string
  braucht: VisionBraucht
  /** With whom, and which other change it hangs on; without it the change stands on its own (`VISION_UNABHAENGIG`). */
  dazu?: string
  format: string | readonly { lead?: string; text: string }[]
  ablauf: string
  grundlage: string
  felder: readonly VisionFeld[]
  station?: VisionBeispielStation
}

export interface VisionInstitution {
  name: string
  /** What it does on the way, and who does the same at the Bund, whose reader looks for itself here. */
  rolle: string
  /** Its lines tell what holds in the example's Land today, and say so: the other nine stand elsewhere (`/vision/luecken`). */
  desLandes?: true
  aenderungen: readonly VisionAenderung[]
}

/** What an answer to a suggestion can say in the goal, in a sentence: here in Nr. 2, and as the example of „Wie kann ich mitreden?“ (`visionTexte.ts`). */
export const VISION_ANTWORT_STUFEN = ['gefolgt', 'teilweise gefolgt', 'nicht gefolgt', 'zur Kenntnis genommen'] as const

/** Who has closed the gap everywhere we read, by name (`VISION_HAEUFIG`): the lines follow the inventory. */
function geloest(station: VisionStation, frage: VisionFrage, verb?: { eines: string; mehrere: string }): string {
  const namen = VISION_HAEUFIG.find((h) => h.station === station && h.frage === frage)!.geloest.map((l) => l.name)
  return [listDe(namen), ...(verb ? [namen.length === 1 ? verb.eines : verb.mehrere] : [])].join(' ')
}

/** Gaps that are not Austria's to close: the Commission's own portal. */
export const VISION_NICHT_HIER: readonly VisionFeld[] = ['mitreden:eu']

export const VISION_INSTITUTIONEN: readonly VisionInstitution[] = [
  {
    name: 'Landesregierung',
    rolle: 'schreibt den Entwurf und legt ihn dem Landtag vor, beim Bund macht das ein Ministerium',
    desLandes: true,
    aenderungen: [
      {
        nr: 1,
        titel: 'Entwurf, Frist und Vorlage ins RIS stellen',
        kurz: 'Bund',
        standards: ['RIS‑Format'],
        heute: 'Der Entwurf steht als PDF auf der Website des Landes, die Vorlage im Register des Landtags. Ist die Frist vorbei, fehlt ihr Ende. Eine Lizenz fehlt bei beiden.',
        ort: 'RIS',
        neu: 'alles an einem Ort und in der gemeinsamen Datenstruktur: der Text in Paragraphen, Beginn und Ende der Frist als eigene Angaben, mit der Lizenz des RIS',
        schon: 'der Bund, seit 2004',
        braucht: 'abmachung',
        dazu: 'mit dem Bundeskanzleramt (Nr. 10)',
        format: 'Text: dasselbe Format, in dem heute das Landesgesetzblatt im RIS steht (XML), geprüft an einem Salzburger Gesetz und einem Entwurf des Bundes. Angaben: die Felder des Bundes, für die Frist BeginnBegutachtungsfrist und EndeBegutachtungsfrist. Lizenz: CC BY 4.0, wie bei den Daten des RIS.',
        ablauf: 'Das Land stößt die Abmachung an und schreibt Entwurf und Vorlage im RIS‑Format. Den Entwurf liefert es, wenn die Begutachtung beginnt, die Vorlage, wenn die Landesregierung sie beschließt.',
        grundlage: 'Bundesgesetzblattgesetz, § 13: Im RIS dürfen auch Daten stehen, die nur über das Recht von Bund, Ländern und Gemeinden informieren. Weiterverwenden darf man Entwürfe nach dem Landesgesetz grundsätzlich schon heute (DDSG-Gesetz, §§ 11 und 15).',
        felder: ['auffindbar:begutachtung', 'ereignis:entwurf', 'ereignis:begutachtung', 'text:entwurf', 'text:vorlage', 'zusammenhang:entwurf', 'lizenz:entwurf', 'lizenz:vorlage'],
      },
      {
        nr: 2,
        titel: 'Entwurf verlinken, Anregungen beantworten',
        kurz: `${geloest('vorlage', 'zusammenhang')} auf einer Seite, ${geloest('vorlage', 'mitreden')} mit Antworten als Text`,
        standards: ['ELI', 'neue Regel'],
        heute: 'Die Vorlage sagt, was die Begutachtung ergab, aber selten, wo Entwurf und Stellungnahmen stehen.',
        ort: 'Regierungsvorlage',
        neu: 'Der Abschnitt „Ergebnis des Begutachtungsverfahrens“, den die Vorlagen schon haben, verweist auf den Entwurf und seine Stellungnahmen, und eine Liste sagt, was aus jeder Anregung wurde.',
        schon: `${geloest('vorlage', 'zusammenhang', { eines: 'zeigt', mehrere: 'zeigen' })} Entwurf und Vorlage auf derselben Seite. In Salzburg beschreibt jede Vorlage, was die Begutachtung ergab. 13 von 209 gelesenen nennen die Adresse der Stellungnahmen, Nr. 467 hat auch die Liste.`,
        braucht: 'anweisung',
        dazu: 'in der gemeinsamen Datenstruktur erst mit Nr. 1 (Bundeskanzleramt) und Nr. 13 (Bund und Länder)',
        format: `zwei feste Adressen als eigene Angaben: die des Entwurfs und die seiner Stellungnahmen. In der Liste je Anregung: aus welchen Stellungnahmen, zu welchem Paragraphen, ob ihr gefolgt wurde, und warum. Dafür reichen vier Stufen, wie in Kroatien und Estland: ${VISION_ANTWORT_STUFEN.join(', ')}. Gleiche Anregungen stehen zusammen. Alles auf der Grundlage von ELI‑DL, wie in Nr. 13.`,
        ablauf: 'beim Schreiben der Vorlage, als fester Teil des Musters. Erst dann steht fest, was aus den Stellungnahmen wurde. Darum gehört es hierher und nicht zum Entwurf.',
        grundlage: 'keine nötig',
        felder: ['zusammenhang:vorlage', 'mitreden:vorlage'],
      },
      {
        nr: 3,
        titel: 'Die EU‑Richtlinie im Gesetzblatt eintragen',
        kurz: 'Bund und sieben andere Länder',
        standards: ['ELI'],
        heute: 'Sie steht im Text des Gesetzes. Das Feld dafür im RIS ist leer.',
        ort: 'RIS',
        neu: 'auch das Feld ist ausgefüllt, mit der festen Adresse der Richtlinie',
        schon: 'der Bund und sieben andere Länder füllen es aus, mit der Nummer',
        braucht: 'anweisung',
        dazu: 'die feste Adresse erst mit Nr. 11 (Bundeskanzleramt)',
        format: 'die feste Adresse der Richtlinie (ELI), zum Beispiel data.europa.eu/eli/dir/2023/2413/oj, neben ihrer Nummer bei der EU (CELEX), in dem Fall 32023L2413',
        ablauf: 'wenn das Gesetz ins Gesetzblatt kommt. Die Angabe steht schon im Gesetz, sie wird nur übertragen.',
        grundlage: 'Dass ein Gesetz seine Richtlinie nennt, verlangt die EU. Das Feld im RIS ist freiwillig.',
        felder: ['zusammenhang:gesetzblatt'],
      },
      {
        nr: 4,
        titel: 'Der EU die feste Adresse des Gesetzes melden',
        kurz: 'Links ins RIS, noch ohne feste Adresse',
        standards: ['ELI'],
        heute: 'Österreich meldet der EU‑Kommission, mit welchen Gesetzen es eine Richtlinie umsetzt. Manche Meldungen nennen nur die Nummer des Gesetzes, ohne Link.',
        ort: 'Meldung',
        neu: 'ein Link mit der festen Adresse aus dem RIS',
        schon: '87 der 140 Meldungen zur Richtlinie (EU) 2023/2413 verlinken schon ins RIS, noch keine mit der festen Adresse',
        braucht: 'anweisung',
        format: 'die feste Adresse (ELI), zum Beispiel ris.bka.gv.at/eli/lgbl/SA/2025/53/20250616',
        ablauf: 'nach der Kundmachung, dann gibt es die Adresse schon. Das Land trägt sein Gesetz in die Datenbank des Bundeskanzleramts ein (EUREP), das Bundeskanzleramt meldet es der Kommission.',
        grundlage: 'Melden muss Österreich jede Umsetzung ohnehin.',
        felder: [],
        station: 'gesetzblatt',
      },
    ],
  },
  {
    name: 'Landtag',
    rolle: 'berät und beschließt, beim Bund macht das das Parlament',
    desLandes: true,
    aenderungen: [
      {
        nr: 5,
        titel: 'Den Eingang der Vorlage eintragen',
        kurz: 'Bund und vier Länder',
        standards: ['ELI‑DL'],
        heute: 'Das Register nennt bei der Vorlage einen Tag, sagt aber nicht, wofür er steht.',
        ort: 'Register',
        neu: 'der Tag, die Nummer des Verfahrens und die feste Adresse der Vorlage im RIS',
        schon: 'den Tag nennen der Bund, Burgenland, Niederösterreich, Oberösterreich und die Steiermark',
        braucht: 'entscheidung',
        dazu: 'die Adresse der Vorlage im RIS erst mit Nr. 1 (Landesregierung)',
        format: 'ein Datum, eine Nummer und eine Adresse, benannt nach dem europäischen Standard für Verfahren (ELI‑DL)',
        ablauf: 'wenn die Vorlage einlangt. Ihre Adresse gibt es dann schon, und von der Vorlage führt der Verweis weiter zurück zum Entwurf.',
        grundlage: 'in Salzburg das Landtags-Geschäftsordnungsgesetz: Die Präsidentin oder der Präsident veröffentlicht, was der Landtag behandelt (§ 30 Abs. 5). Zur Form sagt es nichts.',
        felder: ['ereignis:vorlage', 'zusammenhang:landtag'],
      },
      {
        nr: 6,
        titel: 'Das Ergebnis jeder Abstimmung eintragen',
        kurz: 'Bund und vier Länder, für das Plenum',
        standards: ['ELI‑DL'],
        heute: 'Das Ergebnis steht nur im Text des Ausschussberichts.',
        ort: 'Register',
        neu: 'Tag, Gremium und Ergebnis als eigene Angaben',
        schon: 'die Abstimmung im Plenum nennen der Bund, Burgenland, Niederösterreich, die Steiermark und Wien, einstimmig oder nach Klubs',
        braucht: 'entscheidung',
        format: 'je eine Angabe für Tag, Ausschuss oder Plenum, Ergebnis und Parteien (ELI‑DL)',
        ablauf: 'nach jeder Abstimmung',
        grundlage: 'keine nötig',
        felder: ['ereignis:landtag'],
      },
      {
        nr: 7,
        titel: 'Den beschlossenen Text veröffentlichen',
        kurz: `${geloest('parlament', 'text')}, als Dokument`,
        standards: ['RIS‑Format'],
        heute: 'Er steht erst im Landesgesetzblatt, oft eine bis drei Wochen nach dem Beschluss.',
        ort: 'Register',
        neu: 'ein eigenes Dokument, bevor er kundgemacht wird, mit Verweis auf die Vorlage',
        schon: `${geloest('parlament', 'text', { eines: 'zeigt', mehrere: 'zeigen' })} ihn als eigenes Dokument`,
        braucht: 'abmachung',
        dazu: 'mit dem Amt, das ihn kundmacht. Die Entscheidung trifft der Landtag.',
        format: 'der Text in Paragraphen, im selben Format wie danach im RIS (XML), dazu die feste Adresse der Vorlage oder des Antrags',
        ablauf: 'sobald der ganze Text zusammengestellt ist. Am Tag des Beschlusses gibt es ihn nicht immer schon: Ändert der Landtag die Vorlage, muss das erst jemand einarbeiten.',
        grundlage: 'in Salzburg das Landtags-Geschäftsordnungsgesetz, § 30 Abs. 5. Ob das auch für den beschlossenen Text gilt, sagt es nicht.',
        felder: ['dokumente:landtag', 'text:landtag', 'zusammenhang:landtag'],
      },
      {
        nr: 8,
        titel: 'Sagen, ob man sich noch äußern kann',
        kurz: geloest('parlament', 'mitreden'),
        standards: ['neue Regel'],
        heute: 'Beim Eintrag steht nicht, ob man sich noch äußern kann.',
        ort: 'Register',
        neu: 'eine Angabe dazu, auch wenn die Antwort Nein ist',
        schon: 'das Parlament des Bundes, mit Formular',
        braucht: 'entscheidung',
        dazu: 'in der gemeinsamen Datenstruktur erst mit Nr. 13 (Bund und Länder)',
        format: 'ja oder nein, bis wann (oder „solange das Verfahren läuft“) und an wen, auf der Grundlage von ELI‑DL, wie in Nr. 13',
        ablauf: 'beim Anlegen des Eintrags',
        grundlage: 'keine nötig. Eine Stellungnahme zur Vorlage ist in Salzburg nicht vorgesehen, und die Angabe ändert daran nichts.',
        felder: ['mitreden:landtag'],
      },
      {
        nr: 9,
        titel: 'Lizenz angeben, auf data.gv.at eintragen',
        kurz: 'Landtage der Steiermark, von Tirol und Vorarlberg',
        standards: ['DCAT‑AP'],
        heute: 'Das Register nennt keine Lizenz und steht nicht auf data.gv.at.',
        ort: 'Register und data.gv.at',
        neu: 'eine Lizenz für Bericht, Beschluss und Protokoll, und ein Eintrag, der sagt, wo man sie abruft',
        schon: 'die Landtage der Steiermark, von Tirol und Vorarlberg: Ihr Eintrag auf data.gv.at trägt die Lizenz CC BY 4.0',
        braucht: 'entscheidung',
        format: 'Lizenz: ein Link, am einfachsten dieselbe wie im RIS, CC BY 4.0. Eintrag: das Formular des Verzeichnisses mit Titel, Beschreibung, Link, Lizenz und weiteren Pflichtangaben (DCAT‑AP AT 2.1).',
        ablauf: 'einmal, für das ganze Register',
        grundlage: 'freiwillig: Das Informationsfreiheitsgesetz verpflichtet den Landtag nicht.',
        felder: ['lizenz:landtag'],
      },
    ],
  },
  {
    name: 'Bundeskanzleramt',
    rolle: 'betreibt das RIS, auch für die Länder',
    aenderungen: [
      {
        nr: 10,
        titel: 'Das RIS für Entwürfe der Länder öffnen',
        kurz: 'Bund, für seine eigenen',
        standards: ['RIS‑Format', 'ELI‑DL', 'Akoma Ntoso'],
        heute: 'Das RIS nimmt von den Ländern Gesetzblätter und geltendes Recht an, keine Entwürfe und keine Vorlagen.',
        ort: 'RIS',
        neu: 'es nimmt beides an, mit denselben Angaben wie beim Bund',
        schon: 'der Bund: 4.639 Entwürfe von Gesetzen und Verordnungen',
        braucht: 'abmachung',
        dazu: 'mit jedem Land (Nr. 1), auch über die Kosten, dann Umbau des RIS',
        format: 'Angaben wie beim Bund: Titel, wer ihn vorlegt, Beginn und Ende der Frist. Neu dazu: das Land, die Richtlinie, die Nummer des Verfahrens, wohin man die Stellungnahme schickt, und bei der Vorlage die Adresse des Entwurfs. Text: im RIS‑Format. Daraus gibt das RIS für alle zehn auch die gemeinsamen Standards aus: den Text in Akoma Ntoso, wie es die Schweiz schon tut, die Angaben in ELI‑DL.',
        ablauf: 'Das Land liefert, das RIS veröffentlicht, wie heute beim Landesgesetzblatt. Verlässlich ist es erst, wenn alle zehn jeden Entwurf liefern. Beim Bund fehlen dort heute einzelne.',
        grundlage: 'Bundesgesetzblattgesetz, § 13. Das Regierungsprogramm 2025 will das RIS ausbauen, „als zentrale Plattform für Veröffentlichungen von Bund, Ländern und Gemeinden“. Entwürfe nennt es dabei nicht.',
        felder: ['auffindbar:begutachtung', 'ereignis:entwurf', 'ereignis:begutachtung', 'text:entwurf', 'text:vorlage', 'zusammenhang:entwurf', 'zusammenhang:vorlage', 'lizenz:entwurf', 'lizenz:vorlage'],
      },
      {
        nr: 11,
        titel: 'Im RIS ein Feld für den Entwurf anlegen',
        kurz: 'Felder für Vorlage und Ausschussbericht',
        standards: ['ELI'],
        heute: 'Beim Gesetzblatt gibt es kein Feld für den Entwurf.',
        ort: 'RIS',
        neu: 'beim Gesetzblatt auch Felder für den Entwurf und die Nummer des Verfahrens, und für jede Station davor die feste Adresse, ebenso für die Richtlinie',
        schon: 'Felder für Vorlage und Ausschussbericht, mit Links auf PDFs',
        braucht: 'anweisung',
        dazu: 'und Umbau des RIS. Ausfüllen wird das Feld jedes Land.',
        format: 'feste Adressen (ELI) statt Links auf PDFs',
        ablauf: 'Das Land füllt die Felder aus, wenn das Gesetz ins Gesetzblatt kommt, wie heute schon zwei davon.',
        grundlage: 'keine nötig',
        felder: ['zusammenhang:gesetzblatt'],
      },
    ],
  },
  {
    name: 'Bund und Länder gemeinsam',
    rolle: 'Regierungen und Parlamente einigen sich',
    aenderungen: [
      {
        nr: 12,
        titel: 'Feste Adressen und eine Nummer vereinbaren',
        kurz: 'Schweiz bei den Adressen, Lettland bei der Nummer',
        standards: ['ELI', 'ELI‑DL'],
        heute: 'Eine gemeinsame Regel gibt es nur für Gesetze, keine für die Stationen davor.',
        ort: 'RIS, Register der Landtage und Stellungnahmen',
        neu: 'jedes Dokument, vom Entwurf und den Stellungnahmen bis zum Beschluss, hat eine feste Adresse, verweist auf die Station davor und nennt die Nummer des Verfahrens',
        schon: 'feste Adressen: die Schweiz und das Europäische Parlament; eine Nummer von der Beteiligung bis zum Beschluss der Regierung: Lettland',
        braucht: 'einigung',
        dazu: 'auch der Landtage. Für alles, was im RIS liegt, vergibt das Bundeskanzleramt die Adresse.',
        format: 'dieselbe Regel wie beim Gesetzblatt (ELI), mit ihrer Erweiterung für Entwürfe und Verfahren (ELI‑DL). Dazu eine Nummer für das ganze Verfahren: Die erste Station vergibt sie, jede spätere nennt sie. So hält der Zusammenhang auch, wenn ein Verweis fehlt.',
        ablauf: 'Das Dokument bekommt die Adresse, wenn es erscheint, und behält sie. Steht es an zwei Orten, nennen beide dieselbe. Es verweist zurück und nie nach vorne, denn die Adresse der nächsten Station kennt noch niemand.',
        grundlage: 'freiwillig, wie ELI in der ganzen EU. Dass nichts verschwindet, sagt jede Institution für sich zu.',
        felder: ['dokumente:entwurf', 'dokumente:vorlage', 'dokumente:landtag', 'auffindbar:entwurf', 'auffindbar:vorlage', 'auffindbar:landtag', 'zusammenhang:begutachtung', 'zusammenhang:landtag'],
      },
      {
        nr: 13,
        titel: 'Die Angaben zum Mitreden festlegen',
        kurz: 'Bund, in eigener Datenstruktur',
        standards: ['neue Regel'],
        heute: 'Frist, Adresse und Stellungnahmen zeigt jede Stelle anders.',
        ort: 'Bei allen zehn',
        neu: 'die Angaben zu Frist, Stellungnahme und Antwort in der gemeinsamen Datenstruktur, direkt abrufbar',
        schon: 'der Bund: die Frist im RIS, die Stellungnahmen zu Gesetzesentwürfen beim Parlament, jede mit eigener Adresse, Tag und Verweis auf den Entwurf',
        braucht: 'einigung',
        format: [
          { lead: 'Frist, beim Entwurf im RIS', text: 'zu welchem Entwurf, bei welcher Stelle, Beginn, Ende (oder „solange das Verfahren läuft“), wohin man schreibt.' },
          { lead: 'Stellungnahme, dort, wo sie heute steht (in Salzburg bei der Landesregierung, im Bund beim Parlament)', text: 'feste Adresse, Tag, von einer Organisation oder Privatperson, zu welchem Entwurf und, wenn genannt, zu welchem Paragraphen, öffentlich oder nicht, Weiterverwendung erlaubt oder nicht.' },
          { lead: 'Antwort, in der Vorlage', text: 'je Anregung das Ergebnis und die Begründung, wie in Nr. 2.' },
          { text: 'Alles auf der Grundlage des europäischen Standards für Verfahren (ELI‑DL). Österreich legt fest, welche Angaben Pflicht sind.' },
        ],
        ablauf: 'Beim Einreichen wird gefragt, ob die Stellungnahme weiterverwendet werden darf. Privatpersonen werden gezählt, nicht genannt, außer sie willigen ein. Wer die Einwilligung zurücknimmt, wird nicht mehr genannt, nur noch gezählt. Beim Parlament ist die Weiterverwendung heute ausgeschlossen.',
        grundlage: 'freiwillig',
        felder: ['auffindbar:begutachtung', 'zusammenhang:begutachtung', 'mitreden:begutachtung', 'mitreden:vorlage', 'lizenz:begutachtung'],
      },
    ],
  },
]

export const VISION_AENDERUNGEN: readonly VisionAenderung[] = VISION_INSTITUTIONEN.flatMap((i) => i.aenderungen)

/** The anchor of a change's line; `visionAenderungTo` opens it too. */
export const visionAenderungId = (nr: number): string => `aenderung-${nr}`

/** The address that opens a change and brings it into view, from any part of the vision: `/vision/aenderungen?aenderung=7#aenderung-7`. */
export const visionAenderungTo = (nr: number): RouteLocationRaw =>
  ({ path: VISION_CHANGES_PATH, query: { [VISION_CHANGE_PARAM]: String(nr) }, hash: `#${visionAenderungId(nr)}` })

/** Who could close a gap of the example: the changes that name the field, by institution. */
export function visionWer(feld: VisionFeld): { institution: string; aenderungen: VisionAenderung[] }[] {
  return VISION_INSTITUTIONEN
    .map((i) => ({ institution: i.name, aenderungen: i.aenderungen.filter((a) => a.felder.includes(feld)) }))
    .filter((i) => i.aenderungen.length > 0)
}

/** The gaps no change closes, and the fields a change names that are no gap; both empty, held by the test. */
export function visionOffen(): { ohneAenderung: VisionFeld[]; ohneLuecke: VisionFeld[] } {
  const genannt = new Set(VISION_AENDERUNGEN.flatMap((a) => a.felder))
  return {
    ohneAenderung: VISION_BEISPIEL_LUECKEN.filter((f) => !genannt.has(f) && !VISION_NICHT_HIER.includes(f)),
    ohneLuecke: [...genannt].filter((f) => !VISION_BEISPIEL_LUECKEN.includes(f)),
  }
}

/** The stations a change may stand at in the overview: all but the EU's. */
export const VISION_WEG_STATIONEN = VISION_BEISPIEL_STATIONEN.filter((s) => s.key !== 'eu')

/** The stretch of the way a change takes effect on, as the first and the last of `VISION_WEG_STATIONEN` (from 0). */
export function visionStrecke(a: VisionAenderung): { von: number; bis: number } {
  const stationen = a.felder.length ? a.felder.map((f) => f.split(':')[1]) : [a.station]
  const plaetze = stationen.map((s) => VISION_WEG_STATIONEN.findIndex((w) => w.key === s))
  return { von: Math.min(...plaetze), bis: Math.max(...plaetze) }
}

/** A text cut at its „Nr. 10" and „Nr. 4, 6 und 9", each number of this list a link to its change. */
export function visionTeile(text: string): { text: string; nr?: number }[] {
  const out: { text: string; nr?: number }[] = []
  let at = 0
  for (const m of text.matchAll(/Nr\. \d+(?:(?:, | und )\d+)*/g)) {
    for (const zahl of m[0].matchAll(/\d+/g)) {
      if (Number(zahl[0]) > VISION_AENDERUNGEN.length) continue
      const start = m.index + zahl.index
      out.push({ text: text.slice(at, start) }, { text: zahl[0], nr: Number(zahl[0]) })
      at = start + zahl[0].length
    }
  }
  out.push({ text: text.slice(at) })
  return out.filter((t) => t.text)
}

const ZAHLEN = ['null', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn']
/** The changes one institution decides alone and that hang on no other change either: where one could begin. */
export const VISION_UNABHAENGIG: readonly VisionAenderung[] = VISION_AENDERUNGEN.filter((a) => VISION_WER_MIT[a.braucht] === 'selbst' && !a.dazu)

/** A count up to fifteen as a word: „acht“. */
export const zahlDe = (n: number): string => ZAHLEN[n]!

/** How many changes there are, in words: all, those that need one thing or take one, two or all ten, and of one institution. */
export function visionZahlDe(welche?: VisionBraucht | VisionWerMit, institution?: string): string {
  const n = VISION_INSTITUTIONEN
    .filter((i) => !institution || i.name === institution)
    .flatMap((i) => i.aenderungen)
    .filter((a) => !welche || a.braucht === welche || VISION_WER_MIT[a.braucht] === welche).length
  return zahlDe(n)
}
/** A word at the start of a sentence. */
export const grossDe = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1)

/** The words around the figure (`VisionStrecken`). */
export const VISION_AENDERN_DE = {
  heading: `${grossDe(visionZahlDe())} Änderungen am Beispiel Salzburg`,
  /** Why Salzburg, for who comes here first; the link leads to its table on the second part. */
  land: { before: 'Der Begutachtungs-Monitor hat in Salzburg ', link: 'jede Station', after: ' durchgesehen. Daran zeigt sich, was es für den ganzen Weg braucht.' },
  /** Where the other nine stand; the link leads to the overview. */
  stand: { before: 'In jedem anderen Land und beim Bund sind es großteils dieselben Änderungen. Was dort schon veröffentlicht ist, zeigt ', link: 'die Übersicht', after: '.' },
  lead: `${grossDe(zahlDe(VISION_UNABHAENGIG.length))} wirken sofort, ohne dass jemand anderer mitzieht: Nr. ${listDe(VISION_UNABHAENGIG.map((a) => String(a.nr)))}. Jede Zeile lässt sich öffnen.`,
  legende: {
    selbst: 'entscheidet eine Institution allein',
    zwei: 'vereinbaren zwei miteinander',
    alle: 'vereinbaren Bund und Länder gemeinsam',
  } satisfies Record<VisionWerMit, string>,
  spalte: 'Änderung',
  standard: 'Standard',
  neueRegel: 'Wo „neue Regel“ steht, gibt es noch keinen Standard. Bund und Länder legen sie gemeinsam fest, auf der Grundlage von ELI‑DL (Nr. 13).',
  felder: { heute: 'Heute', heuteDort: 'Heute in Salzburg', ziel: 'Ziel', schon: 'Schon heute', braucht: 'Braucht', format: 'Format', ablauf: 'Ablauf', grundlage: 'Grundlage' },
} as const
