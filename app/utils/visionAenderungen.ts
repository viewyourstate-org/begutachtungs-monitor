/**
 * „Wer was ändern kann" on `/vision`: what would have to change for the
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
import type { LocationQuery, RouteLocationRaw } from 'vue-router'
import { VISION_CHANGE_PARAM } from '#shared/utils/visionAddress'
import { VISION_BEISPIEL_LUECKEN, VISION_BEISPIEL_STATIONEN, type VisionBeispielStation, type VisionFeld } from './visionBeispiel'

/**
 * What a change needs: an instruction inside the own house, a decision of
 * the Landtag for its register, an arrangement between two institutions, or
 * an agreement of all ten.
 */
export type VisionBraucht = 'anweisung' | 'entscheidung' | 'abmachung' | 'einigung'
export const VISION_BRAUCHT_DE: Readonly<Record<VisionBraucht, string>> = {
  anweisung: 'Anweisung',
  entscheidung: 'Entscheidung',
  abmachung: 'Abmachung',
  einigung: 'Einigung',
}
/** Who has to be in: the institution alone, two of them, or all ten. The bar's three looks. */
export type VisionWerMit = 'selbst' | 'zwei' | 'alle'
export const VISION_WER_MIT: Readonly<Record<VisionBraucht, VisionWerMit>> = { anweisung: 'selbst', entscheidung: 'selbst', abmachung: 'zwei', einigung: 'alle' }

export interface VisionAenderung {
  nr: number
  titel: string
  heute: string
  /** Where the answer stands in the goal. */
  ort: string
  neu: string
  /** Who does it already. */
  schon: string
  braucht: VisionBraucht
  dazu?: string
  wo: string
  format: string | readonly { lead?: string; text: string }[]
  ablauf: string
  grundlage: string
  felder: readonly VisionFeld[]
  station?: VisionBeispielStation
}

export interface VisionInstitution {
  name: string
  wer: string
  bekommt?: readonly string[]
  gibt?: readonly string[]
  aenderungen: readonly VisionAenderung[]
}

/** What an answer to a suggestion can say in the goal, in a sentence: here in Nr. 2, and as the example of „Wie kann ich mitreden?“ (`visionTexte.ts`). */
export const VISION_ANTWORT_STUFEN = ['gefolgt', 'teilweise gefolgt', 'nicht gefolgt', 'zur Kenntnis genommen'] as const

/** Gaps that are not Austria's to close: the Commission's own portal. */
export const VISION_NICHT_HIER: readonly VisionFeld[] = ['mitreden:eu']

export const VISION_INSTITUTIONEN: readonly VisionInstitution[] = [
  {
    name: 'Landesregierung',
    wer: 'im Amt: vor allem das Referat Legislativ- und Verfassungsdienst',
    bekommt: ['Richtlinien der EU und Bundesgesetze, die umzusetzen sind', 'später die Stellungnahmen und den Beschluss des Landtags'],
    gibt: ['Entwurf und Vorlage an den Landtag, das Bundeskanzleramt, den Gemeindebund und den Städtebund', 'das Gesetz ans RIS', 'die Meldung an die EU'],
    aenderungen: [
      {
        nr: 1,
        titel: 'Entwurf, Frist und Vorlage im RIS',
        heute: 'Der Entwurf steht als PDF auf der Website des Landes, die Vorlage im Register des Landtags. Ist die Frist vorbei, fehlt ihr Ende. Eine Lizenz fehlt bei beiden.',
        ort: 'RIS',
        neu: 'alles an einem Ort, der Text in Paragraphen, Beginn und Ende der Frist als Daten, mit der Lizenz des RIS',
        schon: 'der Bund, seit 2004',
        braucht: 'abmachung',
        dazu: 'mit dem Bundeskanzleramt, gehört zu Nr. 10',
        wo: 'das RIS, neben dem Landesgesetzblatt',
        format: 'Text: dasselbe Format, in dem heute das Landesgesetzblatt im RIS steht (XML), geprüft an diesem Gesetz und einem Entwurf des Bundes. Angaben: die Felder des Bundes, für die Frist BeginnBegutachtungsfrist und EndeBegutachtungsfrist. Lizenz: CC BY 4.0, wie bei den Daten des RIS.',
        ablauf: 'Das Land stößt die Abmachung an und schreibt Entwurf und Vorlage in der Form des Gesetzblatts. Den Entwurf liefert es, wenn die Begutachtung beginnt, die Vorlage, wenn die Landesregierung sie beschließt.',
        grundlage: 'Bundesgesetzblattgesetz, § 13: Im RIS dürfen auch Daten stehen, die nur über das Recht von Bund, Ländern und Gemeinden informieren. Weiterverwenden darf man Entwürfe nach dem Landesgesetz grundsätzlich schon heute (DDSG-Gesetz, §§ 11 und 15).',
        felder: ['auffindbar:begutachtung', 'ereignis:entwurf', 'ereignis:begutachtung', 'text:entwurf', 'text:vorlage', 'zusammenhang:entwurf', 'lizenz:entwurf', 'lizenz:vorlage'],
      },
      {
        nr: 2,
        titel: 'Verweis und Liste in der Vorlage',
        heute: 'Die Vorlage sagt, was die Begutachtung ergab, aber selten, wo Entwurf und Stellungnahmen stehen.',
        ort: 'Regierungsvorlage',
        neu: 'sie verweist auf den Entwurf und seine Stellungnahmen, und eine Liste sagt, was aus jeder Anregung wurde',
        schon: 'Salzburg selbst: 13 von 209 gelesenen Vorlagen nennen die Adresse der Stellungnahmen, Nr. 467 hat auch die Liste',
        braucht: 'anweisung',
        dazu: 'als Daten zusammen mit Nr. 1 und 13',
        wo: 'der Abschnitt „Ergebnis des Begutachtungsverfahrens“, den die Vorlagen schon haben',
        format: `zwei feste Adressen als eigene Angaben: die des Entwurfs und die seiner Stellungnahmen. In der Liste je Anregung: aus welchen Stellungnahmen, zu welchem Paragraphen, ob ihr gefolgt wurde, und warum. Dafür reichen vier Stufen, wie in Kroatien und Estland: ${VISION_ANTWORT_STUFEN.join(', ')}. Gleiche Anregungen stehen zusammen. Alles auf der Grundlage von ELI‑DL, wie in Nr. 13.`,
        ablauf: 'beim Schreiben der Vorlage, als fester Teil des Musters. Erst dann steht fest, was aus den Stellungnahmen wurde. Darum gehört es hierher und nicht zum Entwurf.',
        grundlage: 'keine nötig',
        felder: ['zusammenhang:vorlage', 'mitreden:vorlage'],
      },
      {
        nr: 3,
        titel: 'Richtlinie im Gesetzblatt',
        heute: 'Sie steht im Text des Gesetzes. Das Feld dafür im RIS ist leer.',
        ort: 'RIS',
        neu: 'auch das Feld ist ausgefüllt, mit der festen Adresse der Richtlinie',
        schon: 'sieben andere Länder füllen es aus, mit der Nummer',
        braucht: 'anweisung',
        dazu: 'die feste Adresse zusammen mit Nr. 11',
        wo: 'der Eintrag des Landesgesetzblatts im RIS',
        format: 'die feste Adresse der Richtlinie (ELI), bei diesem Gesetz unter anderem data.europa.eu/eli/dir/2023/2413/oj, neben ihrer Nummer bei der EU (CELEX), hier 32023L2413',
        ablauf: 'wenn das Gesetz ins Gesetzblatt kommt. Die Angabe steht schon im Gesetz, sie wird nur übertragen.',
        grundlage: 'Dass ein Gesetz seine Richtlinie nennt, verlangt die EU. Das Feld im RIS ist freiwillig.',
        felder: ['zusammenhang:gesetzblatt'],
      },
      {
        nr: 4,
        titel: 'Meldung an die EU',
        heute: 'Bei diesem Gesetz steht nur die Nummer, ohne Link.',
        ort: 'Meldung',
        neu: 'ein Link mit der festen Adresse aus dem RIS',
        schon: '87 der 140 Meldungen zur Richtlinie (EU) 2023/2413 verlinken schon ins RIS, noch keine mit der festen Adresse',
        braucht: 'anweisung',
        wo: 'das Feld für den Link in der Meldung an die EU-Kommission, dass eine Richtlinie umgesetzt ist',
        format: 'die feste Adresse (ELI), hier ris.bka.gv.at/eli/lgbl/SA/2025/53/20250616',
        ablauf: 'nach der Kundmachung. Dann gibt es die Adresse schon.',
        grundlage: 'Melden muss Österreich jede Umsetzung ohnehin.',
        felder: [],
        station: 'gesetzblatt',
      },
    ],
  },
  {
    name: 'Landtag',
    wer: 'führt sein eigenes Register; neue Angaben darin brauchen auch eine Änderung am Programm und eine Schnittstelle',
    bekommt: ['den Entwurf, sobald die Begutachtung beginnt (jede Partei)', 'die Vorlage', 'Anträge von Abgeordneten'],
    gibt: ['den Beschluss, zur Kundmachung im Landesgesetzblatt'],
    aenderungen: [
      {
        nr: 5,
        titel: 'Einlangen der Vorlage',
        heute: 'Der Tag, an dem die Vorlage einlangt, fehlt im Register.',
        ort: 'Register',
        neu: 'der Tag, die Nummer des Verfahrens und die feste Adresse der Vorlage im RIS',
        schon: 'den Tag nennt das Parlament des Bundes',
        braucht: 'entscheidung',
        dazu: 'gehört zu Nr. 1',
        wo: 'der Eintrag der Vorlage im Register des Landtags',
        format: 'ein Datum, eine Nummer und eine Adresse, benannt nach dem europäischen Standard für Verfahren (ELI‑DL)',
        ablauf: 'wenn die Vorlage einlangt. Ihre Adresse gibt es dann schon, und von der Vorlage führt der Verweis weiter zurück zum Entwurf.',
        grundlage: 'Landtags-Geschäftsordnungsgesetz: Die Präsidentin oder der Präsident veröffentlicht, was der Landtag behandelt (§ 30 Abs. 5). Zur Form sagt es nichts.',
        felder: ['ereignis:vorlage', 'zusammenhang:landtag'],
      },
      {
        nr: 6,
        titel: 'Abstimmung',
        heute: 'Sie steht nur im Text des Ausschussberichts.',
        ort: 'Register',
        neu: 'Tag, Gremium und Ergebnis als eigene Angaben',
        schon: 'das Parlament des Bundes, nach Klubs',
        braucht: 'entscheidung',
        wo: 'der Eintrag im Register des Landtags',
        format: 'je eine Angabe für Tag, Ausschuss oder Plenum, Ergebnis und Parteien (ELI‑DL)',
        ablauf: 'nach jeder Abstimmung',
        grundlage: 'keine nötig',
        felder: ['ereignis:landtag'],
      },
      {
        nr: 7,
        titel: 'Beschlossener Text',
        heute: 'Er steht erst im Landesgesetzblatt, bei diesem Gesetz zwölf Tage nach dem Beschluss.',
        ort: 'Register',
        neu: 'ein eigenes Dokument, bevor er kundgemacht wird, mit Verweis auf die Vorlage',
        schon: 'Kärnten, Niederösterreich, Steiermark und Vorarlberg zeigen ihn als eigenes Dokument',
        braucht: 'entscheidung',
        dazu: 'und eine Abmachung mit dem Amt, das ihn kundmacht',
        wo: 'der Eintrag im Register des Landtags',
        format: 'der Text in Paragraphen, im selben Format wie danach im RIS (XML), dazu die feste Adresse der Vorlage oder des Antrags',
        ablauf: 'sobald der ganze Text zusammengestellt ist. Am Tag des Beschlusses gab es ihn bei diesem Gesetz noch nicht: Beschlossen wurde die Vorlage mit einer Änderung.',
        grundlage: 'Landtags-Geschäftsordnungsgesetz, § 30 Abs. 5. Ob das auch für den beschlossenen Text gilt, sagt es nicht.',
        felder: ['dokumente:landtag', 'text:landtag', 'zusammenhang:landtag'],
      },
      {
        nr: 8,
        titel: 'Mitreden im Landtag',
        heute: 'Beim Eintrag steht nicht, ob man sich noch äußern kann.',
        ort: 'Register',
        neu: 'eine Angabe dazu, auch wenn die Antwort Nein ist',
        schon: 'das Parlament des Bundes, mit Formular',
        braucht: 'entscheidung',
        wo: 'der Eintrag der Vorlage oder des Antrags im Register des Landtags',
        format: 'ja oder nein, bis wann (oder „solange das Verfahren läuft“) und an wen, auf der Grundlage von ELI‑DL, wie in Nr. 13',
        ablauf: 'beim Anlegen des Eintrags',
        grundlage: 'keine nötig. Eine Stellungnahme zur Vorlage ist in Salzburg nicht vorgesehen, und die Angabe ändert daran nichts.',
        felder: ['mitreden:landtag'],
      },
      {
        nr: 9,
        titel: 'Lizenz und Eintrag im Verzeichnis',
        heute: 'Das Register nennt keine Lizenz und steht nicht auf data.gv.at.',
        ort: 'Register und data.gv.at',
        neu: 'eine Lizenz für Bericht, Beschluss und Protokoll, und ein Eintrag, der sagt, wo man sie abruft',
        schon: 'die Landtage der Steiermark und von Tirol, mit CC BY 4.0 auf data.gv.at',
        braucht: 'entscheidung',
        wo: 'die Lizenz bei jedem Dokument im Register, der Eintrag auf data.gv.at',
        format: 'Lizenz: ein Link, am einfachsten dieselbe wie im RIS, CC BY 4.0. Eintrag: das Formular des Verzeichnisses mit Titel, Beschreibung, Link, Lizenz und weiteren Pflichtangaben (DCAT‑AP AT 2.1).',
        ablauf: 'einmal, für das ganze Register',
        grundlage: 'freiwillig: Das Informationsfreiheitsgesetz verpflichtet den Landtag nicht.',
        felder: ['lizenz:landtag'],
      },
    ],
  },
  {
    name: 'Bundeskanzleramt',
    wer: 'betreibt das RIS',
    bekommt: ['die Entwürfe und Vorlagen aller neun Länder, seit 1999, nur um die Kosten zu prüfen, nicht für das RIS', 'für das RIS alle Gesetzblätter'],
    gibt: ['das RIS, offen für alle'],
    aenderungen: [
      {
        nr: 10,
        titel: 'Platz für Entwürfe und Vorlagen der Länder',
        heute: 'Das RIS nimmt von den Ländern Gesetzblätter und geltendes Recht an, keine Entwürfe und keine Vorlagen.',
        ort: 'RIS',
        neu: 'es nimmt beides an, mit denselben Angaben wie beim Bund',
        schon: 'der Bund: 4.639 Entwürfe von Gesetzen und Verordnungen',
        braucht: 'abmachung',
        dazu: 'mit jedem Land, auch über die Kosten, dann Umbau des RIS; gehört zu Nr. 1',
        wo: 'das RIS, als neuer Bereich beim Landesrecht',
        format: 'Angaben wie beim Bund: Titel, wer ihn vorlegt, Beginn und Ende der Frist. Neu dazu: das Land, die Richtlinie, die Nummer des Verfahrens, wohin man die Stellungnahme schickt, und bei der Vorlage die Adresse des Entwurfs. Text: in der Form des Gesetzblatts. Daraus gibt das RIS für alle zehn auch die gemeinsamen Standards aus: den Text in Akoma Ntoso, wie es die Schweiz schon tut, die Angaben in ELI‑DL.',
        ablauf: 'Das Land liefert, das RIS veröffentlicht, wie heute beim Landesgesetzblatt. Beim Bund entscheidet heute jedes Ministerium selbst, ob es einen Entwurf einstellt. Verlässlich ist es erst, wenn alle zehn jeden Entwurf liefern.',
        grundlage: 'Bundesgesetzblattgesetz, § 13',
        felder: ['auffindbar:begutachtung', 'ereignis:entwurf', 'ereignis:begutachtung', 'text:entwurf', 'text:vorlage', 'zusammenhang:entwurf', 'zusammenhang:vorlage', 'lizenz:entwurf', 'lizenz:vorlage'],
      },
      {
        nr: 11,
        titel: 'Verweis im Gesetzblatt',
        heute: 'Es gibt Felder für Vorlage und Ausschussbericht, keines für den Entwurf.',
        ort: 'RIS',
        neu: 'auch Felder für den Entwurf und die Nummer des Verfahrens, und für jede Station davor die feste Adresse, ebenso für die Richtlinie',
        schon: 'noch niemand',
        braucht: 'anweisung',
        dazu: 'und Umbau des RIS; ausfüllen muss es jedes Land',
        wo: 'der Eintrag jedes Gesetzblatts im RIS, beim Bund und bei den Ländern',
        format: 'feste Adressen (ELI) statt Links auf PDFs',
        ablauf: 'Das Land füllt die Felder aus, wenn das Gesetz ins Gesetzblatt kommt, wie heute schon zwei davon.',
        grundlage: 'keine nötig',
        felder: ['zusammenhang:gesetzblatt'],
      },
    ],
  },
  {
    name: 'Bund und Länder gemeinsam',
    wer: 'Einen Ort für solche Einigungen gibt es bei data.gv.at schon: In der Cooperation OGD Österreich vereinbaren Bund, Länder, Städte und Gemeinden, wie Einträge beschrieben werden.',
    aenderungen: [
      {
        nr: 12,
        titel: 'Feste Adressen und eine Nummer',
        heute: 'Eine gemeinsame Regel gibt es nur für Gesetze, keine für die Stationen davor.',
        ort: 'RIS, Register der Landtage und Stellungnahmen',
        neu: 'jedes Dokument hat eine feste Adresse, verweist auf die Station davor und nennt die Nummer des Verfahrens',
        schon: 'feste Adressen: die Schweiz und das Europäische Parlament; eine Nummer von der Beteiligung bis zum Beschluss der Regierung: Lettland',
        braucht: 'einigung',
        dazu: 'auch der Landtage',
        wo: 'überall, wo ein Dokument zum ersten Mal erscheint: Entwurf, Stellungnahme, Vorlage, Antrag, Bericht, Beschluss',
        format: 'dieselbe Regel wie beim Gesetzblatt (ELI), mit ihrer Erweiterung für Entwürfe und Verfahren (ELI‑DL). Dazu eine Nummer für das ganze Verfahren: Die erste Station vergibt sie, jede spätere nennt sie. So hält der Zusammenhang auch, wenn ein Verweis fehlt.',
        ablauf: 'Das Dokument bekommt die Adresse, wenn es erscheint, und behält sie. Steht es an zwei Orten, gilt dieselbe. Es verweist zurück und nie nach vorne, denn die Adresse der nächsten Station kennt noch niemand.',
        grundlage: 'freiwillig, wie ELI in der ganzen EU. Dass nichts verschwindet, sagt jede Institution für sich zu.',
        felder: ['dokumente:entwurf', 'dokumente:vorlage', 'dokumente:landtag', 'auffindbar:entwurf', 'auffindbar:vorlage', 'auffindbar:landtag', 'zusammenhang:begutachtung', 'zusammenhang:landtag'],
      },
      {
        nr: 13,
        titel: 'Angaben zum Mitreden',
        heute: 'Frist, Adresse und Stellungnahmen zeigt jede Stelle anders.',
        ort: 'Bei allen zehn',
        neu: 'dieselben Angaben zu Frist, Stellungnahme und Antwort, abrufbar über eine Schnittstelle',
        schon: 'der Bund: die Frist im RIS, die Stellungnahmen zu Gesetzesentwürfen beim Parlament, jede mit eigener Adresse, Tag und Verweis auf den Entwurf',
        braucht: 'einigung',
        wo: 'Frist und Adresse beim Entwurf im RIS · die Stellungnahmen dort, wo sie heute stehen, in Salzburg bei der Landesregierung, im Bund beim Parlament · was aus ihnen wurde, in der Vorlage · auf data.gv.at, wo man die Stellungnahmen abruft',
        format: [
          { lead: 'Frist', text: 'zu welchem Entwurf, bei welcher Stelle, Beginn, Ende (oder „solange das Verfahren läuft“), wohin man schreibt.' },
          { lead: 'Stellungnahme', text: 'feste Adresse, Tag, von einer Organisation oder Privatperson, zu welchem Entwurf und, wenn genannt, zu welchem Paragraphen, öffentlich oder nicht, Weiterverwendung erlaubt oder nicht.' },
          { lead: 'Antwort', text: 'je Anregung das Ergebnis und die Begründung, wie in Nr. 2.' },
          { text: 'Alles auf der Grundlage des europäischen Standards für Verfahren (ELI‑DL). Österreich legt fest, welche Angaben Pflicht sind.' },
        ],
        ablauf: 'Beim Einreichen wird gefragt, ob die Stellungnahme weiterverwendet werden darf. Privatpersonen werden gezählt, nicht genannt, außer sie willigen ein. In beidem geht das Ziel weiter als das Parlament heute: Dort stehen viele mit Namen, und die Weiterverwendung ist ausgeschlossen.',
        grundlage: 'freiwillig',
        felder: ['auffindbar:begutachtung', 'zusammenhang:begutachtung', 'mitreden:begutachtung', 'mitreden:vorlage', 'lizenz:begutachtung'],
      },
    ],
  },
]

/** Where what stands in the goal, and in which format. */
export const VISION_ORTE: readonly { ort: string; was: string; teile: readonly string[]; formate: readonly string[]; worte: string }[] = [
  { ort: 'RIS', was: 'die Texte, dazu die Frist', teile: ['Entwurf', 'Frist', 'Regierungsvorlage', 'Gesetz'], formate: ['XML', 'Akoma Ntoso', 'ELI‑DL'], worte: 'In Paragraphen gegliedert (XML), wie heute das Gesetzblatt. Das RIS gibt die Texte auch im internationalen Standard aus (Akoma Ntoso) und die Angaben dazu im europäischen für Verfahren (ELI‑DL).' },
  { ort: 'Register des Landtags', was: 'was im Landtag geschieht', teile: ['Einlangen', 'Anträge', 'Ausschussbericht', 'Abstimmung', 'beschlossener Text', 'Protokoll'], formate: ['ELI‑DL'], worte: 'Der europäische Standard für Verfahren.' },
  { ort: 'Landesregierung', was: 'die Stellungnahmen', teile: ['jede Stellungnahme', 'Verweis auf ihren Entwurf im RIS'], formate: ['ELI‑DL'], worte: 'Bei allen zehn dieselben Angaben, auf der Grundlage von ELI‑DL. Welche Pflicht sind, legen Bund und Länder gemeinsam fest (Nr. 13).' },
  { ort: 'data.gv.at', was: 'das Verzeichnis', teile: ['wo man das alles abruft', 'mit welcher Lizenz'], formate: ['DCAT‑AP'], worte: 'Der europäische Standard für Datenkataloge.' },
]

export const VISION_AENDERUNGEN: readonly VisionAenderung[] = VISION_INSTITUTIONEN.flatMap((i) => i.aenderungen)

/** The anchor of a change's line; `visionAenderungTo` opens it too. */
export const visionAenderungId = (nr: number): string => `aenderung-${nr}`

/** The address that opens a change and brings it into view, whatever else stands open: `?aenderung=7#aenderung-7`. */
export const visionAenderungTo = (query: LocationQuery, nr: number): RouteLocationRaw =>
  ({ query: { ...query, [VISION_CHANGE_PARAM]: String(nr) }, hash: `#${visionAenderungId(nr)}` })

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

/** A text cut at its „Nr. 10" and „Nr. 1 und 13", each number of this list a link to its change. */
export function visionTeile(text: string): { text: string; nr?: number }[] {
  const out: { text: string; nr?: number }[] = []
  let at = 0
  for (const m of text.matchAll(/Nr\. (\d+)(?: und (\d+))?/g)) {
    for (const [i, zahl] of [m[1], m[2]].entries()) {
      if (!zahl || Number(zahl) > VISION_AENDERUNGEN.length) continue
      const start = i === 0 ? m.index + 'Nr. '.length : m.index + m[0].length - zahl.length
      out.push({ text: text.slice(at, start) }, { text: zahl, nr: Number(zahl) })
      at = start + zahl.length
    }
  }
  out.push({ text: text.slice(at) })
  return out.filter((t) => t.text)
}

const ZAHL_DE = ['null', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn']
/** How many changes there are, in words: all, those that need one thing or take one, two or all ten, and of one institution. */
export function visionZahlDe(welche?: VisionBraucht | VisionWerMit, institution?: string): string {
  const n = VISION_INSTITUTIONEN
    .filter((i) => !institution || i.name === institution)
    .flatMap((i) => i.aenderungen)
    .filter((a) => !welche || a.braucht === welche || VISION_WER_MIT[a.braucht] === welche).length
  return ZAHL_DE[n]!
}
const gross = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** The section's own words. */
export const VISION_AENDERN_DE = {
  heading: 'Wer was ändern kann',
  lead: `${gross(visionZahlDe())} Änderungen für Salzburg, geordnet nach der Institution, die darüber entscheidet. ${gross(visionZahlDe('anweisung', 'Landesregierung'))} davon kann die Salzburger Landesregierung im eigenen Haus anweisen, weitere ${visionZahlDe('entscheidung', 'Landtag')} kann der Landtag für sein Register entscheiden. Soweit wir sehen, ist dafür kein neues Gesetz nötig.`,
  ueberblick: 'Die meisten Änderungen kann eine Institution selbst beschließen',
  ueberblickText: 'Jeder Balken liegt dort am Weg des Gesetzes, wo die Änderung wirkt. Jede Zeile lässt sich öffnen und zeigt heute, das Ziel und was es dafür braucht.',
  legende: {
    selbst: 'beschließt die Institution selbst: mit einer Anweisung im eigenen Haus, im Landtag mit einer Entscheidung',
    zwei: 'Abmachung zwischen zwei Institutionen',
    alle: 'Einigung aller zehn',
  } satisfies Record<VisionWerMit, string>,
  felder: { braucht: 'Braucht eine', heute: 'Heute', ziel: 'Ziel', vorbild: 'Vorbild', bekommt: 'Bekommt', gibt: 'Gibt weiter', ort: 'Ort', format: 'Format', ablauf: 'Ablauf', grundlage: 'Grundlage' },
  austausch: 'Was sie bekommen und weitergeben',
  orte: 'Was künftig wo steht, und in welchem Format',
  orteText: 'Jedes Dokument hat eine feste Adresse (ELI), und alles ist über eine Schnittstelle abrufbar. Die Websites von Land und Landtag bleiben, zum Lesen.',
} as const
