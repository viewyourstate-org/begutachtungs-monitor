/**
 * The checklist of `/vision/aenderungen` (24.12.2026): what each of the ten
 * who make laws has done for one common data structure, and what is missing, a
 * line per document, by who is responsible for it.
 *
 * STRUCTURE FIRST, THEN WHAT STANDS IN IT (maintainer, 24.12.2026). A line
 * begins with what the document should be in, with a box: „RIS‑Format". It
 * has a tick or it has none, so no word „Ziel" is needed. In a list of tasks
 * („Fertig, wenn …"), tried first, the structure was lost. The documents
 * stand here and in the proposal, never a third time. Then the entries, each
 * with a box. What it is in today says the opened line, under „Heute".
 *
 * WHEN A BOX IS TICKED (`docs/research/vision-datenstruktur.md`, section 6):
 *  1. the structure, when the document can be fetched in the named format;
 *  2. an entry, while the structure is open, when it is published at all;
 *     once the structure is there, only the right field counts.
 * So a Land that moves to the RIS and leaves a field empty loses a tick;
 * without the first half of 2 all nine Länder would look alike.
 * A gap that came back several times counts as closed once the five cases
 * after it are all in order: Niederösterreich fills in the EU's directive
 * since March 2026, and has nothing left to change. Rejected: twelve months
 * without a gap, by which a Land that changed its practice in spring would
 * read as if it had not.
 *
 * NO LEGAL BASIS STANDS AT A LINE: the laws have been read for Salzburg
 * alone.
 *
 * NO LICENCE IS ASKED FOR WHERE THE RIS CAN BRING ONE (25.12.2026): CC BY 4.0
 * holds for the data in it today, so a sentence at a draft on a Land's website
 * would be work nobody needs later. That it will hold for the Länder's
 * documents too nobody has promised: the agreement has to say so, and the
 * texts say that. The same holds for the entry on data.gv.at. The Gesetzblatt
 * has the box because it shows that.
 *
 * THE ANSWERS TO THE STELLUNGNAHMEN ARE NO FORMAT (maintainer) but come with
 * every Vorlage anew, so their box is ticked by the last five Vorlagen, held
 * against four points of the proposal, and until then says in how many of the
 * last ten an answer stands (`VISION_ANTWORTEN`). Stellungnahmen are counted,
 * not Anregungen, and whether a reason is good the monitor does not judge
 * (`visionDatenstruktur.ts`). „Ergebnis der Begutachtung", the section that
 * sums up, is a box of its own.
 *
 * WHAT IT TAKES IS SAID PER OPEN BOX, for the one who would do it: three
 * readers looked for what they could do alone, and one sentence per line
 * mixed it with what needs an agreement.
 *
 * MOST TICKS ARE THE OVERVIEW'S (`visionBestand.ts`, `aus`), state and
 * words: the two pages cannot contradict each other. What the inventory does
 * not ask, or asks less strictly, stands in `EIGENES` with its evidence in
 * `docs/research/vision-bestandsaufnahme.md`, section 5; `tests/vision.test.ts`
 * holds both.
 *
 * OLDER DOCUMENTS HAVE A LINE OF THEIR OWN IN EVERY LIST, one for each who is
 * responsible (maintainer, 25.12.2026). For some hours they were one line of
 * „Einmal für alle zehn" that asked for an agreement on what belongs to it.
 * None is needed: what is online today does, and each carries over its own.
 * What waits is where it goes, and that is said at the box like anywhere
 * else. The second box is what everyone can begin with: all of them in one
 * file, which helps a program before any of it is in the RIS.
 *
 * NO SUM BEYOND A LINE, NO ORDER (`docs/decisions/vision.md`): one
 * publisher at a time, always in the order of `LAND_CODES`; who wants to
 * compare changes the publisher, and the opened line stays open.
 *
 * German copy lives here, beside the keys. Pure module.
 */
import { sourceSlug } from '#shared/utils/laender'
import { VISION_CHANGES_PATH, VISION_SOURCE_PARAM, type VisionStelle } from '#shared/utils/visionAddress'
import { VISION_ANTWORT_STUFEN, VISION_STANDARD_DE } from './visionDatenstruktur'
import { visionOpenAt } from './visionZeilen'
import { BUND_ADDRESS_LIST, LAND_ADDRESSES, type LandAddresses, type SourceAddress } from '#shared/utils/quellenAdressen'
import { EVIDENZ_OB, VISION_BESTAND, VISION_STELLEN, type VisionAntwort, type VISION_BETRIFFT, type VisionFrage, type VisionStation } from './visionBestand'

/** A box: ticked, open, or only where programs are turned away. */
export type VisionHaken = VisionAntwort
/** How a box is drawn: an empty one that nobody can fill alone has a sign of its own (`visionZeichen`). */
export type VisionZeichen = VisionHaken | 'wartet'
/** The list's own signs: of the empty boxes, those to begin with (`visionListenzeichen`). */
export type VisionListenzeichen = VisionZeichen | 'anfang'
/** What a box says, and the words behind it: what is there today. */
export type VisionKaestchen = readonly [VisionHaken, string]

/** What is carried over once, by who is responsible: no document of the proposal, but a line of the list. */
export type VisionAelteres = 'aeltere-texte' | 'aeltere-verfahren'
export const istAelteres = (key: string): key is VisionAelteres => key.startsWith('aeltere-')
export type VisionDokument = 'entwurf' | 'stellungnahmen' | 'vorlage' | 'gesetzblatt' | 'antrag' | 'verfahren' | 'beschluss' | VisionAelteres
/** Who is responsible: the government, or the parliament. */
export type VisionZustaendig = 'regierung' | 'parlament'

/** A station with a question the inventory asks there. */
type Stationsfrage = { [S in VisionStation]: readonly [S, (typeof VISION_BETRIFFT)[S][number]] }[VisionStation]
/** An answer of the inventory, taken over with its words. The pair is one it asks (`Stationsfrage`), so the answer is there. */
const aus = (...[station, frage]: Stationsfrage) => (stelle: VisionStelle): VisionKaestchen =>
  (VISION_BESTAND[stelle].stationen[station] as Partial<Record<VisionFrage, VisionKaestchen>>)[frage]!
/** The draft, its Frist and the Stellungnahmen stay online: the gap of either station, the draft's first, and a proven one before what programs may not read, since opening that would not fill it. */
const bleibt = (stelle: VisionStelle): VisionKaestchen => {
  const beide = [aus('entwurf', 'auffindbar')(stelle), aus('begutachtung', 'auffindbar')(stelle)]
  return beide.find(([stand]) => stand === 'fehlt') ?? beide.find(([stand]) => stand === 'gesperrt') ?? beide[1]!
}
/** Before the Gesetzblatt no Land names a licence at the document itself; what it says instead is the inventory's. For what the RIS will not hold. */
const lizenz = (stelle: VisionStelle): VisionKaestchen => VISION_BESTAND[stelle].lizenz
const fuerAlle = (kaestchen: VisionKaestchen) => () => kaestchen
/** A box each publisher has its own words for (`Eigenes`, which asks for them). */
const jeEigens = (): VisionKaestchen => {
  throw new Error('A box without words of its own')
}
/**
 * What more there is to say on where a document lies, in the inventory's
 * words, read on after what it is in („Register des Landtags und PDF. Dort
 * mindestens seit 1954."). Where nobody could look, the first says so.
 */
const wo = (...fragen: readonly Stationsfrage[]) => (stelle: VisionStelle): string => {
  const antworten = fragen.map((f) => aus(...f)(stelle))
  const da = antworten.filter(([stand]) => stand === 'ja')
  return (da.length ? da : antworten.slice(0, 1)).map(([, worte]) => worte).join(' ')
}
const land = (stelle: VisionStelle): LandAddresses | null => (stelle === 'bund' ? null : LAND_ADDRESSES[stelle])
const ENTWUERFE = (stelle: VisionStelle) => (stelle === 'bund' ? BUND_ADDRESS_LIST : [land(stelle)!.drafts])
const REGISTER = (stelle: VisionStelle) => [land(stelle)?.landtag].filter((a) => a !== undefined)

/** What an open box takes, read on after „Es braucht": one for a Land and one for the Bund where they differ. */
type Braucht = string | { land?: string; bund?: string }
/**
 * What an open box needs beyond the document itself, as the line of
 * `VISION_GEMEINSAM` that says more. `regel` and `ris` are a solution for all
 * ten. `felder` is not: only the Bund's boxes need a new field in the RIS,
 * and the Bundeskanzleramt, which adds it, is the Bund's own
 * (`visionAllein`). None: the publisher's own house is enough.
 */
export type VisionWartetAuf = 'regel' | 'ris' | 'felder'
interface AngabeDef {
  key: string
  name: string
  von: (stelle: VisionStelle) => VisionKaestchen
  braucht?: Braucht
  /** The Bund's documents are in the RIS already, so an entry without a field there needs one. */
  bundWartetAuf?: VisionWartetAuf
  /** When it is ticked, for a box that is decided by counting and not by a format; said as long as it is not. */
  regel?: string
  /** Behind its name in the closed line, where an empty box alone would say too little: how often it is there, or where. */
  zahl?: (stelle: VisionStelle) => string | undefined
}
interface DokumentDef {
  key: VisionDokument
  name: string
  /** What it should be in, by the name the proposal uses; what that name means; and what it takes. */
  struktur: { name: string; was: string; braucht?: Braucht; wartetAuf?: VisionWartetAuf; /** The RIS takes the Bund's already. */ bundAllein?: boolean }
  angaben: readonly AngabeDef[]
  /** Where it lies today, for the documents the inventory asks that of; no words where the structure's own say it already (`aeltere-texte`). `statt`: these words name the register already, so they stand in place of the structure's own („Eigenes Register des Landtags. … Im Register des Landtags"). */
  wo?: { worte: (stelle: VisionStelle) => string; links: (stelle: VisionStelle) => readonly SourceAddress[]; statt?: (stelle: VisionStelle) => boolean }
  /** What it looks like once everything is ticked. */
  wie: string
}

const AUF_EINMAL = 'Alle auf einmal abrufbar'
/** Never „eine Tabelle genügt": a web page holds a table too, and that is what does not count (maintainer, 25.12.2026). */
const DATEI_REICHT = 'Ein einfaches Format wie CSV reicht, eine Schnittstelle braucht es dafür nicht.'
const RIS_FELD = 'ein Feld im RIS. Das legt das Bundeskanzleramt an.'
/** Its documents are in the RIS, so a box without a field there is empty although the answer is published: the closed line says where. */
const beimBund = (wo: string) => (stelle: VisionStelle) => (stelle === 'bund' ? wo : undefined)
const VERZEICHNIS = 'einen einzigen Eintrag auf data.gv.at (DCAT‑AP). Er sagt, wo die Daten liegen und unter welcher Lizenz man sie weiterverwenden darf.'

/**
 * Of the last ten Vorlagen to whose draft there are published Stellungnahmen,
 * how many say of at least one what became of it. Read on 24.12.2026, each
 * Vorlage named in the memo (section 5). Null where nobody can count ten:
 * Tirol's register is closed to programs, and Wien takes the Stellungnahmen
 * offline with the draft, so of its eight we know it of one.
 */
export const VISION_ANTWORTEN: Readonly<Record<VisionStelle, number | null>> = { bund: 0, bgld: 0, ktn: 3, noe: 8, ooe: 1, sbg: 9, stmk: 0, t: null, vbg: 1, w: null }
export const VISION_ANTWORTEN_NAME = 'Antworten auf die Stellungnahmen'
const ZAHLWORT = ['Keine', 'Eine', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn']
/** The count in a sentence, and what else there is to say of this publisher. */
const antworten = (stelle: VisionStelle, mehr = ''): VisionKaestchen => {
  const n = VISION_ANTWORTEN[stelle]!
  const satz = n === 0 ? 'sagt, was aus einer Stellungnahme wurde' : `${n === 1 ? 'sagt' : 'sagen'} zu mindestens einer, was daraus wurde`
  return ['fehlt', `${ZAHLWORT[n]} der letzten zehn Vorlagen mit Stellungnahmen ${satz}.${mehr && ` ${mehr}`}`]
}

export const VISION_DOKUMENTE: readonly DokumentDef[] = [
  {
    key: 'entwurf',
    name: 'Entwurf mit Frist',
    struktur: { name: 'RIS‑Format', was: VISION_STANDARD_DE.ris, braucht: 'eine Vereinbarung mit dem Bundeskanzleramt, denn das RIS nimmt von den Ländern noch keine Entwürfe an.', wartetAuf: 'ris' },
    angaben: [
      { key: 'text', name: 'Text', von: aus('entwurf', 'text') },
      { key: 'beginn', name: 'Beginn der Frist', von: aus('begutachtung', 'ereignis'), braucht: 'neben dem Ende der Frist auch den Tag, an dem sie beginnt.' },
      { key: 'ende', name: 'Ende der Frist', von: fuerAlle(['ja', 'Steht da, solange die Frist läuft. Ob es danach bleibt, zählt beim Kästchen „Bleibt auffindbar“.']) },
      { key: 'an', name: 'Wohin man schreibt', von: aus('begutachtung', 'mitreden'), zahl: beimBund('steht nur beim Parlament'), braucht: { bund: RIS_FELD }, bundWartetAuf: 'felder' },
      { key: 'eu', name: 'EU‑Richtlinie', von: aus('entwurf', 'zusammenhang'), zahl: beimBund('steht nur im Text'), braucht: { bund: RIS_FELD }, bundWartetAuf: 'felder' },
      { key: 'bleibt', name: 'Bleibt auffindbar', von: bleibt, braucht: 'eine Zusage, dass Entwurf, Fristende und Stellungnahmen auf Dauer online bleiben. Was gelöscht ist, kommt auch dann nicht zurück, wenn Entwürfe später im RIS stehen.' },
    ],
    wo: { worte: wo(['entwurf', 'dokumente']), links: ENTWUERFE, statt: (stelle) => stelle === 't' },
    wie: 'Entwurf und Frist stehen im RIS wie heute das Gesetzblatt, die Frist in den Feldern BeginnBegutachtungsfrist und EndeBegutachtungsfrist. Für die Daten des RIS gilt CC\u00A0BY\u00A04.0. Dass das auch für die Entwürfe der Länder gilt, hält die Vereinbarung mit ihnen fest.',
  },
  {
    key: 'stellungnahmen',
    name: 'Stellungnahmen',
    struktur: { name: 'gemeinsame Felder', was: VISION_STANDARD_DE.felder, braucht: 'eine gemeinsame Regel von Bund und Ländern, welche Angaben dazugehören.', wartetAuf: 'regel' },
    angaben: [
      { key: 'beim-entwurf', name: 'Beim Entwurf zu finden', von: aus('begutachtung', 'zusammenhang'), braucht: 'einen Link vom Entwurf zu den Stellungnahmen.' },
      { key: 'verzeichnis', name: 'Eintrag auf data.gv.at', von: fuerAlle(['fehlt', 'Kein Eintrag für die Stellungnahmen.']), braucht: VERZEICHNIS },
      { key: 'lizenz', name: 'Lizenz', von: lizenz, braucht: 'beim Einreichen die Frage, ob andere die Stellungnahme weiterverwenden dürfen.' },
    ],
    wie: 'Zu jeder Stellungnahme stehen dieselben Angaben in einer Datei. Welche das sind, steht unten im Vorschlag.',
  },
  {
    key: 'vorlage',
    name: 'Regierungsvorlage',
    struktur: { name: 'RIS‑Format', was: VISION_STANDARD_DE.ris, braucht: 'eine Vereinbarung mit dem Bundeskanzleramt, dieselbe wie für Entwürfe, denn das RIS nimmt von den Ländern noch keine Regierungsvorlagen an.', wartetAuf: 'ris' },
    angaben: [
      { key: 'text', name: 'Text', von: aus('vorlage', 'text') },
      { key: 'entwurf', name: 'Verweis auf den Entwurf', von: aus('vorlage', 'zusammenhang'), zahl: beimBund('steht meist beim Parlament'), braucht: { land: 'die Adresse des Entwurfs in der Vorlage.', bund: RIS_FELD }, bundWartetAuf: 'felder' },
      {
        key: 'ergebnis',
        name: 'Ergebnis der Begutachtung',
        von: aus('vorlage', 'mitreden'),
        braucht: 'einen Abschnitt in jeder Vorlage, der sagt, was sich nach der Begutachtung geändert hat und was nicht.',
      },
      {
        // Stricter than the one before it, and what the inventory does not ask: every publisher has its own words.
        key: 'antwort',
        name: VISION_ANTWORTEN_NAME,
        von: antworten,
        zahl: (stelle) => (VISION_ANTWORTEN[stelle] === null ? undefined : `${VISION_ANTWORTEN[stelle] ? 'teilweise ' : ''}in ${VISION_ANTWORTEN[stelle]} von 10 Vorlagen`),
        braucht: {
          land: 'bei jeder Vorlage eine Liste, die auf jede Stellungnahme antwortet. Eine Tabelle in der Vorlage genügt. Was hineingehört, steht unten in unserem Vorschlag.',
          bund: 'bei jeder Vorlage eine Liste, die auf jede Stellungnahme antwortet. Was hineingehört, steht unten in unserem Vorschlag. Dazu ein Feld im RIS, das das Bundeskanzleramt anlegt.',
        },
        bundWartetAuf: 'felder',
        // It comes with every Vorlage, while most boxes are set up once: so a rule of its own (maintainer, 24.12.2026).
        // When the tick is lost again stands in the memo alone (`vision-datenstruktur.md`, section 6), as long as nobody has one.
        regel: 'Das Häkchen gibt es, wenn fünf Vorlagen in Folge eine Liste mit allen Antworten haben.',
      },
    ],
    wo: { worte: (stelle) => wo(['vorlage', aus('vorlage', 'auffindbar')(stelle)[0] === 'ja' ? 'auffindbar' : 'dokumente'])(stelle), links: REGISTER, statt: (stelle) => stelle === 't' },
    wie: `Ein paar Sätze sagen, was die Begutachtung geändert hat. Eine Liste sagt zu jeder Stellungnahme, was daraus wurde (${VISION_ANTWORT_STUFEN.join(', ')}) und warum. Gleiche Anregungen bekommen eine gemeinsame Antwort.`,
  },
  {
    key: 'gesetzblatt',
    name: 'Gesetzblatt',
    struktur: { name: 'RIS‑Format', was: VISION_STANDARD_DE.ris },
    angaben: [
      { key: 'text', name: 'Text', von: fuerAlle(['ja', 'Im RIS, in Paragraphen gegliedert.']) },
      {
        key: 'vorlage',
        name: 'Link zur Vorlage',
        von: jeEigens,
        braucht: { land: 'den Link in einem Feld, das es im RIS schon gibt, etwa „Materialien“.', bund: 'im RIS ein Feld für den Link neben dem für die Nummer. Das legt das Bundeskanzleramt an.' },
        bundWartetAuf: 'felder',
      },
      { key: 'eu', name: 'EU‑Richtlinie', von: jeEigens, braucht: 'die Nummer der Richtlinie im Feld CelexNummer, zum Beispiel 32023L2413.' },
      { key: 'lizenz', name: 'Lizenz', von: fuerAlle(['ja', 'CC BY 4.0, wie alle Daten des RIS.']) },
    ],
    wie: 'Vom Gesetz im RIS führt ein Klick zur Vorlage und einer zur Richtlinie.',
  },
  {
    // The other way a law begins: of the 219 federal laws since October 2024, 71 came from one. The inventory does not ask about it, so every box has its own words.
    key: 'antrag',
    name: 'Antrag von Abgeordneten',
    struktur: { name: 'RIS‑Format', was: VISION_STANDARD_DE.ris, braucht: 'eine Vereinbarung mit dem Bundeskanzleramt, denn das RIS nimmt noch keine Anträge auf.', wartetAuf: 'ris' },
    angaben: [
      { key: 'text', name: 'Text', von: fuerAlle(['ja', 'Als PDF im Register des Landtags.']) },
      { key: 'gesetz', name: 'Als Gesetzesantrag erkennbar', von: fuerAlle(['fehlt', 'Nur am Titel, und der sagt es nicht immer.']), braucht: 'einen Vermerk im Register, dass der Antrag einen Gesetzestext enthält und nicht nur eine Aufforderung an die Regierung.' },
      { key: 'klub', name: 'Aus welchen Klubs er kommt', von: fuerAlle(['ja', 'Steht bei jedem Antrag.']), braucht: 'bei jedem Antrag die Angabe, aus welchen Klubs die Abgeordneten kommen, die ihn einbringen.' },
      { key: 'ergebnis', name: 'Was daraus wurde', von: fuerAlle(['ja', 'Auch eine Ablehnung steht beim Antrag.']), braucht: 'bei jedem Antrag den letzten Stand, auch wenn kein Gesetz daraus wurde.' },
    ],
    wie: 'Anträge mit einem Gesetzestext stehen neben den Regierungsvorlagen, in der gemeinsamen Datenstruktur. Dabei steht, aus welchen Klubs sie kommen und was daraus wurde.',
  },
  {
    key: 'verfahren',
    name: 'Verfahren',
    // ELI‑DL leaves to each state which kinds of event and document there are: without the
    // common rule ten registers would make ten dialects, so no Landtag's own decision is enough.
    struktur: {
      name: 'ELI‑DL',
      was: VISION_STANDARD_DE.eliDl,
      braucht: {
        land: 'eine gemeinsame Regel von Bund und Ländern, welche Angaben dazugehören, und einen Auftrag des Landtags, sie im Standard ELI‑DL auszugeben.',
        bund: 'eine gemeinsame Regel von Bund und Ländern, welche Angaben dazugehören, und danach die Anpassung im Parlament. Die Angaben selbst hat das Parlament schon alle.',
      },
      wartetAuf: 'regel',
    },
    angaben: [
      { key: 'eingang', name: 'Eingang der Vorlage', von: aus('vorlage', 'ereignis'), braucht: 'den Tag, an dem die Vorlage im Landtag eingelangt ist.' },
      { key: 'abstimmung', name: 'Wer wie gestimmt hat', von: aus('parlament', 'ereignis'), braucht: 'bei jedem Beschluss die Angabe, welcher Klub wie gestimmt hat.' },
      { key: 'bericht', name: 'Ausschussbericht und Protokoll', von: aus('parlament', 'dokumente'), braucht: 'beide Dokumente bei der Vorlage oder beim Antrag, sonst den Vermerk, dass es keinen Bericht gibt.' },
      { key: 'mitreden', name: 'Ob man noch mitreden kann', von: aus('parlament', 'mitreden'), braucht: 'einen Satz bei der Vorlage, ob man sich noch äußern kann. Auch ein Nein genügt.' },
      { key: 'verzeichnis', name: 'Eintrag auf data.gv.at', von: fuerAlle(['fehlt', 'Kein Eintrag des Landtags.']), braucht: VERZEICHNIS },
      { key: 'lizenz', name: 'Lizenz', von: lizenz, braucht: 'einen Satz, dass man die Angaben zum Verfahren weiterverwenden darf, am einfachsten mit CC\u00A0BY\u00A04.0. Er kann auch beim Eintrag auf data.gv.at stehen.' },
    ],
    wo: { worte: wo(['parlament', 'auffindbar'], ['parlament', 'zusammenhang']), links: REGISTER, statt: (stelle) => stelle !== 'bund' },
    wie: 'Tag, Ausschuss oder Plenum, Ergebnis und Klubs stehen als eigene Angaben da. Beim Mitreden steht ja oder nein, bis wann und wo.',
  },
  {
    key: 'beschluss',
    name: 'Beschlossener Text',
    struktur: {
      name: 'RIS‑Format',
      was: VISION_STANDARD_DE.ris,
      braucht: 'den Text schon beim Beschluss in dem Format, das er für das Gesetzblatt ohnehin bekommt, und eine Vereinbarung mit dem Bundeskanzleramt, denn im RIS steht erst das Gesetzblatt.',
      wartetAuf: 'ris',
    },
    angaben: [
      {
        key: 'text',
        name: 'Text',
        von: aus('parlament', 'text'),
        braucht: { land: 'den ganzen Text gleich nach dem Beschluss. Stellt ihn das Amt der Landesregierung zusammen, muss es ihn dafür dem Landtag schicken.', bund: 'den ganzen Text zu jedem Beschluss.' },
      },
    ],
    wie: 'Der ganze Text mit allen Änderungen, die beschlossen wurden, erscheint, bevor er im Gesetzblatt steht.',
  },
  {
    key: 'aeltere-texte',
    name: 'Ältere Entwürfe und Vorlagen',
    struktur: {
      name: 'Im RIS',
      was: 'Dort bleibt jedes Dokument, wie es ist, auch als PDF.',
      braucht: {
        land: 'eine Vereinbarung mit dem Bundeskanzleramt, dieselbe wie für neue Entwürfe und Vorlagen. Danach überträgt das Land seine Dokumente einmal, mit allen Angaben, die es dazu schon gibt.',
        bund: 'die einmalige Übertragung der Entwürfe und Vorlagen aus der Zeit vor 2004, mit allen Angaben, die es dazu schon gibt. Im RIS gibt es für beides schon eine eigene Anwendung, und einzelne ältere Einträge stehen dort.',
      },
      wartetAuf: 'ris',
      bundAllein: true,
    },
    angaben: [{ key: 'daten', name: AUF_EINMAL, von: jeEigens, braucht: `eine Datei zum Herunterladen mit einer Zeile je Dokument: Titel, Tag, Nummer, Verweise und Adresse. ${DATEI_REICHT}` }],
    wo: { worte: () => '', links: (stelle) => [...ENTWUERFE(stelle), ...REGISTER(stelle)] },
    wie: 'Auch ältere Gesetze findet man mit derselben Suche. Beim Gesetzblatt ist es schon so: Im RIS stehen auch Bundesgesetzblätter aus den Jahren 1945 bis 2003 und ältere Landesgesetzblätter, manche aus dem Jahr 1946. Ältere Stellungnahmen stehen in derselben Datei wie neue, und auch dort werden Privatpersonen nur gezählt, außer sie willigen ein.',
  },
  {
    key: 'aeltere-verfahren',
    name: 'Ältere Anträge und Verfahren',
    struktur: {
      name: 'ELI‑DL',
      was: VISION_STANDARD_DE.eliDl,
      braucht: {
        land: 'eine gemeinsame Regel von Bund und Ländern, welche Angaben dazugehören, dieselbe wie für neue Verfahren. Danach gibt der Landtag auch die älteren Einträge so aus.',
        bund: 'eine gemeinsame Regel von Bund und Ländern, welche Angaben dazugehören, dieselbe wie für neue Verfahren. Danach gibt das Parlament auch die älteren Einträge so aus.',
      },
      wartetAuf: 'regel',
    },
    angaben: [{ key: 'daten', name: AUF_EINMAL, von: jeEigens, braucht: `eine Datei zum Herunterladen mit einer Zeile je Eintrag im Register: Titel, Tag, Nummer, Ergebnis und die Adressen der Dokumente. ${DATEI_REICHT}` }],
    wo: { worte: () => '', links: REGISTER },
    wie: 'Ältere Verfahren kann man auf dieselbe Weise abrufen wie neue. Ältere Anträge mit einem Gesetzestext und beschlossene Texte stehen im RIS, so wie sie sind, auch als PDF.',
  },
]

/** What a document is in today where it is not in the named structure: the opened line's words under „Heute", as printed, without the full stop. A new one needs its sentence for the prompts too (`visionPrompt.ts`, `FORM_DE`). */
export type VisionForm =
  | 'Website' | 'Website und PDF' | 'Website und Register des Landtags'
  | 'Register des Landtags' | 'Register des Landtags und PDF' | 'Register des Landtags und Word' | 'Eigenes Register des Landtags'
  | 'PDF' | 'PDF je Sitzung' | 'PDF, nicht bei jedem Gesetz' | 'Word oder PDF' | 'Dokument, nicht bei jedem Gesetz'
  | 'Eigene Datenstruktur' | 'Fehlt'
interface Eigenes {
  /** Per document: null where the structure is there. The older ones have sentences, each its own. */
  heute: Readonly<Record<Exclude<VisionDokument, VisionAelteres>, VisionForm | null> & Record<VisionAelteres, string>>
  /** What there is to say where the structure is there: since when, and the slip that takes no tick away. */
  da?: Partial<Record<VisionDokument, string>>
  /** Boxes the inventory does not decide, by document and entry (`entwurf.an`); four of them each has to say (`jeEigens`). */
  kaestchen: Readonly<Record<'gesetzblatt.vorlage' | 'gesetzblatt.eu' | `${VisionAelteres}.daten`, VisionKaestchen> & Partial<Record<`${VisionDokument}.${string}`, VisionKaestchen>>>
}

const NUMMER: VisionKaestchen = ['fehlt', 'Im RIS steht nur die Nummer, ohne Link.']
const MATERIALIEN: VisionKaestchen = ['ja', 'Im RIS, im Feld „Materialien“.']
const EU_LEER: VisionKaestchen = ['fehlt', 'Das Gesetz nennt die Richtlinie im Text, das Feld im RIS bleibt leer.']
/** What counts: the law itself names the directive it carries out. `ausser` a single law that leaves the field empty; `seit` when a gap that kept coming back ended. */
const euJa = ({ ausser, seit }: { ausser?: string; seit?: string } = {}): VisionKaestchen => [
  'ja',
  seit ? `${seit} im RIS bei jedem Gesetz ausgefüllt, das eine Richtlinie umsetzt.` : `Im RIS ausgefüllt, wo ein Gesetz eine Richtlinie umsetzt${ausser ? `, bis auf eines (${ausser})` : ''}.`,
]
const OFFENE_LIZENZ: VisionKaestchen = ['ja', 'Der Eintrag des Landtags auf data.gv.at trägt CC BY 4.0.']
const LANDTAG_LIZENZ = {
  'verfahren.verzeichnis': ['ja', 'Der Landtag hat dort einen Eintrag für sein Register.'],
  'verfahren.lizenz': OFFENE_LIZENZ,
} as const satisfies Partial<Record<`${VisionDokument}.${string}`, VisionKaestchen>>
const EVIDENZ_OFFEN: VisionKaestchen = ['gesperrt', EVIDENZ_OB]
/** „Gefunden", since no register says that it has no export. */
const NUR_SEITEN: VisionKaestchen = ['fehlt', 'Gefunden haben wir sie nur auf einzelnen Webseiten, nicht in einer Datei.']
const VBG_SEITEN: VisionKaestchen = ['fehlt', 'Der Eintrag auf data.gv.at führt zu Webseiten, nicht zu einer Datei.']
const KTN_AELTERE: VisionKaestchen = ['gesperrt', 'Was online ist, steht auf der Website des Landes. Programme dürfen sie nicht lesen.']
const T_AELTERE: VisionKaestchen = ['gesperrt', 'Ob die Landtagsevidenz sie so ausgibt, dürfen Programme nicht nachsehen.']
const EVIDENZ_WEIT = 'Wie weit sie zurückreicht, dürfen Programme nicht nachsehen'
const PARLAMENT_LIZENZ: VisionKaestchen = ['ja', 'Die Listen tragen CC BY 4.0, die Dokumente nennt das Parlament freie Werke.']

export const VISION_EIGENES: Readonly<Record<VisionStelle, Eigenes>> = {
  bund: {
    heute: {
      entwurf: null, stellungnahmen: 'Eigene Datenstruktur', vorlage: null, gesetzblatt: null, antrag: 'Eigene Datenstruktur', verfahren: 'Eigene Datenstruktur', beschluss: 'Dokument, nicht bei jedem Gesetz',
      'aeltere-texte': 'Im RIS stehen Entwürfe und Vorlagen seit 2004, aus der Zeit davor nur einzelne. Das Parlament listet die Entwürfe seit 1979 auf',
      'aeltere-verfahren': 'Das Parlament führt Anträge und Verfahren nach Gesetzgebungsperioden, in einer eigenen Datenstruktur',
    },
    da: { entwurf: 'Steht im RIS seit 2004. In der laufenden Gesetzgebungsperiode fehlt dort ein Entwurf (60/ME).', vorlage: 'Steht im RIS seit 2004.' },
    kaestchen: {
      'entwurf.ende': ['ja', 'Im Feld EndeBegutachtungsfrist, auch nach dem Ende.'],
      'entwurf.an': ['fehlt', 'Das Formular steht beim Parlament. Im RIS gibt es dafür kein Feld.'],
      'entwurf.eu': ['fehlt', 'Sie steht im Vorblatt oder im Gesetzestext. Nur bei zwei der 155 Entwürfe dieser Gesetzgebungsperiode steht nicht, um welche Richtlinie es geht. Im RIS gibt es beim Entwurf kein Feld dafür.'],
      'stellungnahmen.lizenz': ['fehlt', 'Das Parlament nimmt Stellungnahmen von der Weiterverwendung aus.'],
      'vorlage.entwurf': ['fehlt', 'Im RIS gibt es dafür kein Feld. Beim Parlament steht er meist. Er fehlt, wenn ein Entwurf als Antrag weitergeht, und manchmal, wenn Entwürfe zusammengelegt werden.'],
      'vorlage.antwort': antworten('bund', 'In der ganzen Gesetzgebungsperiode taten das bis 28.11.2026 zwölf von 119 Vorlagen, jeweils zu einzelnen Bestimmungen.'),
      'gesetzblatt.vorlage': NUMMER,
      'gesetzblatt.eu': euJa({ ausser: 'BGBl. I Nr. 75/2026' }),
      'antrag.text': ['ja', 'Auf der Website des Parlaments.'],
      'antrag.gesetz': ['ja', 'Ein Antrag auf ein Gesetz trägt ein anderes Kürzel (A) als eine Aufforderung an die Regierung (A(E)).'],
      'antrag.ergebnis': ['ja', 'Beschlossen, abgelehnt, zurückgezogen oder mit einem anderen Antrag erledigt.'],
      'stellungnahmen.verzeichnis': ['fehlt', 'Dort steht nur eine Statistik, wie viele Stellungnahmen es gab.'],
      'verfahren.verzeichnis': ['ja', 'Das Parlament hat dort Einträge für Vorlagen, Anträge, Ausschussberichte, Beschlüsse und Protokolle.'],
      'verfahren.lizenz': PARLAMENT_LIZENZ,
      'aeltere-texte.daten': ['ja', 'Das Parlament gibt beide als Listen aus, die Programme abrufen können, Entwürfe zurück bis 1979.'],
      'aeltere-verfahren.daten': ['ja', 'Das Parlament gibt seine Listen so aus, auch für frühere Gesetzgebungsperioden.'],
    },
  },
  bgld: {
    heute: {
      entwurf: 'Website und PDF', stellungnahmen: 'Website', vorlage: 'Register des Landtags und PDF', gesetzblatt: null, antrag: 'Register des Landtags und PDF', verfahren: 'Eigenes Register des Landtags', beschluss: 'PDF, nicht bei jedem Gesetz',
      'aeltere-texte': 'Entwürfe stehen seit 2007 auf der Website des Landes, Vorlagen seit 2005 im Register des Landtags',
      'aeltere-verfahren': 'Das Register des Landtags reicht bis 2005 zurück',
    },
    kaestchen: {
      'entwurf.ende': ['ja', 'Steht im Archiv des Landes, auch nach dem Ende.'],
      'gesetzblatt.vorlage': NUMMER,
      'gesetzblatt.eu': euJa({ ausser: 'LGBl. Nr. 35/2025' }),
      'stellungnahmen.verzeichnis': ['fehlt', 'Dort stehen nur die Stellungnahmen zu zwei Gesetzesentwürfen.'],
      'antrag.gesetz': ['ja', 'Der Titel sagt es: „betreffend die Erlassung eines Gesetzes“.'],
      'aeltere-texte.daten': NUR_SEITEN,
      'aeltere-verfahren.daten': NUR_SEITEN,
    },
  },
  ktn: {
    heute: {
      entwurf: 'Website und PDF', stellungnahmen: 'Website', vorlage: 'Website und PDF', gesetzblatt: null, antrag: 'PDF je Sitzung', verfahren: 'Website', beschluss: 'PDF',
      'aeltere-texte': 'Entwürfe und Vorlagen stehen auf der Website des Landes. Programme dürfen sie nicht lesen',
      'aeltere-verfahren': 'Der Landtag hat kein eigenes Register. Was online ist, steht auf der Website des Landes',
    },
    kaestchen: {
      'entwurf.ende': ['gesperrt', 'Steht auf der Website des Landes, solange die Frist läuft. Programme dürfen sie nicht lesen.'],
      'stellungnahmen.verzeichnis': ['ja', 'Seit September 2025 stehen dort 38 Gesetze, die meisten mit den Stellungnahmen.'],
      'vorlage.antwort': antworten('ktn', 'Es steht dort bei einzelnen Bestimmungen, nicht je Stellungnahme.'),
      'gesetzblatt.vorlage': ['fehlt', 'Das Gesetzblatt nennt die Vorlage nicht.'],
      'gesetzblatt.eu': EU_LEER,
      'antrag.text': ['gesperrt', 'Je Sitzung gibt es ein PDF mit den Titeln. Ob der Text anderswo steht, dürfen Programme nicht nachsehen.'],
      'antrag.gesetz': ['gesperrt', 'Das PDF mit den Titeln steht auf Seiten, die Programme nicht lesen dürfen.'],
      'antrag.klub': ['gesperrt', 'Steht im PDF mit den Titeln, auf Seiten, die Programme nicht lesen dürfen.'],
      'antrag.ergebnis': ['gesperrt', 'Ob es in den Protokollen steht, dürfen Programme nicht nachsehen.'],
      'verfahren.eingang': ['fehlt', 'Da steht der Tag der Regierungssitzung, nicht der des Eingangs im Landtag.'],
      'aeltere-texte.daten': KTN_AELTERE,
      'aeltere-verfahren.daten': KTN_AELTERE,
    },
  },
  noe: {
    heute: {
      entwurf: 'Website und PDF', stellungnahmen: 'Register des Landtags und PDF', vorlage: 'Register des Landtags und PDF', gesetzblatt: null, antrag: 'Register des Landtags und PDF', verfahren: 'Eigenes Register des Landtags', beschluss: 'PDF',
      'aeltere-texte': 'Vorlagen stehen mindestens seit 1954 im Register des Landtags. Entwürfe gehen mit dem Ende der Frist vom Netz und stehen später oft in einer „Synopse“ bei der Vorlage',
      'aeltere-verfahren': 'Das Register des Landtags reicht mindestens bis 1954 zurück',
    },
    kaestchen: {
      'gesetzblatt.vorlage': MATERIALIEN,
      'gesetzblatt.eu': euJa({ seit: 'Seit März 2026' }),
      'vorlage.antwort': antworten('noe', 'Es steht in der „Synopse“, einem eigenen Dokument neben der Vorlage. In zweien fehlt jede Antwort.'),
      'antrag.gesetz': ['ja', 'Die Liste vermerkt „Gesetzesentwurf“.'],
      'antrag.klub': ['fehlt', 'Da stehen die Abgeordneten, nicht ihr Klub.'],
      'antrag.ergebnis': ['ja', 'Ein Beschluss steht beim Antrag, eine Ablehnung nur im PDF des Ausschusses.'],
      'aeltere-texte.daten': NUR_SEITEN,
      'aeltere-verfahren.daten': NUR_SEITEN,
    },
  },
  ooe: {
    heute: {
      entwurf: 'Register des Landtags und PDF', stellungnahmen: 'Register des Landtags', vorlage: 'Register des Landtags und PDF', gesetzblatt: null, antrag: 'Register des Landtags und PDF', verfahren: 'Eigenes Register des Landtags', beschluss: 'PDF, nicht bei jedem Gesetz',
      'aeltere-texte': 'Entwürfe listet das Land seit 2020 auf. Vorlagen stehen nach Angabe des Landtags seit Oktober 1997 in seinem Register',
      'aeltere-verfahren': 'Das Register des Landtags reicht nach dessen Angabe bis Oktober 1997 zurück',
    },
    kaestchen: {
      'entwurf.ende': ['ja', 'Steht beim Entwurf, auch nach dem Ende.'],
      'gesetzblatt.vorlage': ['fehlt', 'Die Nummer steht nur im Text des Gesetzblatts, das Feld dafür ist leer.'],
      'gesetzblatt.eu': euJa({ seit: 'Seit 2025' }),
      'vorlage.antwort': antworten('ooe', 'Unter allen 25 seit 2025 ist es die einzige.'),
      'antrag.klub': ['fehlt', 'Im Register stehen höchstens die Abgeordneten, nicht ihr Klub.'],
      'verfahren.abstimmung': ['fehlt', 'Bei 17 von 81 Beschlüssen steht nur „mehrstimmig“, nicht, wer wie gestimmt hat.'],
      'verfahren.verzeichnis': ['fehlt', 'Dort stehen nur ältere Wortprotokolle des Landtags.'],
      'verfahren.lizenz': ['ja', 'Das Register verlinkt die Bedingungen des Landes. Sie erlauben die Weiterverwendung, wenn man die Quelle nennt.'],
      'aeltere-texte.daten': NUR_SEITEN,
      'aeltere-verfahren.daten': NUR_SEITEN,
    },
  },
  sbg: {
    heute: {
      entwurf: 'Website und PDF', stellungnahmen: 'Website', vorlage: 'Register des Landtags und PDF', gesetzblatt: null, antrag: 'Register des Landtags und PDF', verfahren: 'Eigenes Register des Landtags', beschluss: 'Fehlt',
      'aeltere-texte': 'Entwürfe stehen seit 2004 auf der Website des Landes, Vorlagen nach Angabe des Landtags seit Mai 1994 in seinem Register',
      'aeltere-verfahren': 'Das Register des Landtags reicht nach dessen Angabe bis Mai 1994 zurück',
    },
    kaestchen: {
      // Without the Landesgesetz the other lines name: it leaves out the rights of others, so the Stellungnahmen too (§ 9 DDSG-Gesetz).
      'stellungnahmen.lizenz': ['fehlt', 'Nicht angegeben, auch nicht bei den Einträgen des Landes auf data.gv.at.'],
      'vorlage.antwort': antworten('sbg', 'Das steht meist mit Begründung in einem eigenen Abschnitt der Vorlage. Der Abschnitt geht nicht immer auf alle Stellungnahmen ein.'),
      'gesetzblatt.vorlage': ['ja', 'Im RIS, mit Nummer und Link in eigenen Feldern.'],
      'gesetzblatt.eu': EU_LEER,
      'antrag.klub': ['fehlt', 'Bringen mehrere Klubs ihn ein, steht dort nur „Mehrere Abgeordnete“.'],
      'antrag.ergebnis': ['ja', 'Im Ausschussbericht, der beim Antrag steht.'],
      'aeltere-texte.daten': ['fehlt', 'Die Entwürfe stehen alle auf einer Webseite des Landes, aber nicht in einer Datei zum Herunterladen. Vorlagen haben wir nur auf einzelnen Webseiten gefunden.'],
      'aeltere-verfahren.daten': NUR_SEITEN,
    },
  },
  stmk: {
    heute: {
      entwurf: 'Register des Landtags und PDF', stellungnahmen: 'Register des Landtags', vorlage: 'Register des Landtags und Word', gesetzblatt: null, antrag: 'Register des Landtags und Word', verfahren: 'Eigenes Register des Landtags', beschluss: 'Word oder PDF',
      'aeltere-texte': 'Entwürfe gibt es nach Angabe des Landes seit November 2000, die älteren auf seiner Website, die neueren im Register des Landtags. Vorlagen stehen dort mindestens seit Juni 2015',
      'aeltere-verfahren': 'Das Register des Landtags reicht mindestens bis Juni 2015 zurück',
    },
    kaestchen: {
      'entwurf.ende': ['ja', 'Steht beim Entwurf, auch nach dem Ende.'],
      'gesetzblatt.vorlage': MATERIALIEN,
      'gesetzblatt.eu': euJa(),
      'stellungnahmen.verzeichnis': ['ja', 'Der Eintrag des Landtags umfasst auch die Stellungnahmen.'],
      'vorlage.antwort': antworten('stmk', 'Die Vorlage davor tut es (EZ 1036/1).'),
      'antrag.text': ['ja', 'Als Word-Datei im Register des Landtags.'],
      'antrag.gesetz': ['fehlt', 'Nur im Text des Antrags. Das Feld dafür ist nicht immer ausgefüllt.'],
      'antrag.ergebnis': ['ja', 'Im Beschluss unter derselben Nummer. Beim Antrag selbst steht nur „Abgeschlossen“.'],
      ...LANDTAG_LIZENZ,
      'aeltere-texte.daten': ['fehlt', 'Eine Schnittstelle des Landtags gibt sie je Gesetzgebungsperiode auf einmal aus. Gelesen haben wir sie zurück bis Juni 2015. Ältere Entwürfe haben wir nur auf der Website des Landes gefunden.'],
      'aeltere-verfahren.daten': ['ja', 'Eine Schnittstelle des Landtags gibt sie je Gesetzgebungsperiode auf einmal aus. Gelesen haben wir sie zurück bis Juni 2015.'],
    },
  },
  t: {
    heute: {
      entwurf: 'Website und Register des Landtags', stellungnahmen: 'Register des Landtags', vorlage: 'Register des Landtags', gesetzblatt: null, antrag: 'Register des Landtags', verfahren: 'Eigenes Register des Landtags', beschluss: 'Register des Landtags',
      'aeltere-texte': `Entwürfe und Vorlagen stehen in der Landtagsevidenz, dem Register des Landtags. ${EVIDENZ_WEIT}`,
      'aeltere-verfahren': `Anträge und Verfahren stehen in der Landtagsevidenz, dem Register des Landtags. ${EVIDENZ_WEIT}`,
    },
    kaestchen: {
      'entwurf.an': ['ja', 'Die Adresse steht auf der Website des Landes.'],
      'gesetzblatt.vorlage': MATERIALIEN,
      'gesetzblatt.eu': ['fehlt', 'Im RIS meist ausgefüllt. Bei drei Gesetzen, die eine Richtlinie umsetzen, blieb das Feld leer, zuletzt im August 2026 (LGBl. Nr. 70 und 71/2026).'],
      'stellungnahmen.verzeichnis': ['ja', 'Der Eintrag des Landtags verweist auf die Landtagsevidenz, in der auch die Stellungnahmen stehen.'],
      'vorlage.antwort': EVIDENZ_OFFEN,
      'antrag.text': EVIDENZ_OFFEN,
      'antrag.gesetz': EVIDENZ_OFFEN,
      'antrag.klub': EVIDENZ_OFFEN,
      'antrag.ergebnis': EVIDENZ_OFFEN,
      ...LANDTAG_LIZENZ,
      'aeltere-texte.daten': T_AELTERE,
      'aeltere-verfahren.daten': T_AELTERE,
    },
  },
  vbg: {
    heute: {
      entwurf: 'Website und PDF', stellungnahmen: 'Website', vorlage: 'Website und PDF', gesetzblatt: null, antrag: 'Register des Landtags und PDF', verfahren: 'Eigenes Register des Landtags', beschluss: 'PDF',
      'aeltere-texte': 'Vorlagen stehen im Informationssystem des Landtags, das nach dessen Angabe bis 1861 zurückreicht. Entwürfe zeigt das Land nur, solange das Vorhaben läuft oder erst kürzlich abgeschlossen wurde',
      'aeltere-verfahren': 'Das Informationssystem des Landtags reicht nach dessen Angabe bis 1861 zurück',
    },
    kaestchen: {
      'gesetzblatt.vorlage': NUMMER,
      'gesetzblatt.eu': euJa({ ausser: 'LGBl. Nr. 58/2026' }),
      'stellungnahmen.verzeichnis': ['ja', 'Der Eintrag des Landes zu den Gesetzesvorhaben umfasst auch die Stellungnahmen.'],
      'antrag.gesetz': ['ja', 'Der Titel beginnt mit „Gesetz“.'],
      'antrag.klub': ['fehlt', 'Steht nur bei fünf der 13 Gesetzesanträge seit November 2024.'],
      ...LANDTAG_LIZENZ,
      'aeltere-texte.daten': VBG_SEITEN,
      'aeltere-verfahren.daten': VBG_SEITEN,
    },
  },
  w: {
    heute: {
      entwurf: 'Website und PDF', stellungnahmen: 'Website', vorlage: 'Register des Landtags und PDF', gesetzblatt: null, antrag: 'Register des Landtags und PDF', verfahren: 'Eigenes Register des Landtags', beschluss: 'Fehlt',
      'aeltere-texte': 'Vorlagen stehen seit 1973 im Register des Landtags. Entwürfe gehen mit dem Beschluss vom Netz, spätestens nach einem Jahr',
      'aeltere-verfahren': 'Das Register des Landtags reicht bis 1973 zurück',
    },
    kaestchen: {
      'entwurf.ende': ['ja', 'Steht beim Entwurf, bis er vom Netz geht.'],
      'gesetzblatt.vorlage': MATERIALIEN,
      'gesetzblatt.eu': euJa(),
      'vorlage.antwort': ['fehlt', 'Keine der acht Vorlagen, die wir gelesen haben, antwortet auf eine Stellungnahme. Nur bei einer wissen wir, dass es Stellungnahmen gab, denn sie gehen mit dem Entwurf vom Netz.'],
      'antrag.gesetz': ['ja', 'Das Register führt ihn als eigene Art: „Initiativantrag“.'],
      'antrag.ergebnis': ['fehlt', 'Nur, wenn ein Gesetz daraus wurde. Sonst endet der Eintrag beim Ausschuss.'],
      'aeltere-texte.daten': NUR_SEITEN,
      'aeltere-verfahren.daten': NUR_SEITEN,
    },
  },
}

/** A box of the list as the page draws it. */
export interface VisionListenpunkt {
  key: string
  name: string
  stand: VisionHaken
  /** What is there today. */
  worte: string
  /** The month a tick came, once one is added after the end of 2026. */
  seit?: string
  /** What it takes, for a box without a tick; read on after „Es braucht". */
  braucht?: string
  /** What it waits for, for an open box that nobody can fill alone. */
  wartetAuf?: VisionWartetAuf
  /** When it is ticked, for a box that is not and has a rule of its own. It can be there in part. */
  regel?: string
  /** What there is although the box is empty: how often („in 9 von 10 Vorlagen"), or where („steht nur beim Parlament"). */
  zahl?: string
  /** One of the empty boxes to begin with (`ANFANG`). */
  anfang?: boolean
}
export interface VisionListenzeile {
  key: string
  name: string
  /** Null for a line that is about no document (what holds for all ten). `was`: what its name means. */
  struktur: { name: string; was: string; stand: VisionHaken; worte: string; braucht?: string; wartetAuf?: VisionWartetAuf } | null
  angaben: readonly VisionListenpunkt[]
  /** Where it lies today, and the publisher's own pages; said under „Heute" at the structure, `statt` in place of its words. */
  wo?: { worte: string; links: readonly SourceAddress[]; statt: boolean }
  /** What the whole line takes, where that is not said per box. */
  braucht?: string
  wie: string
}

/** A ticked box takes nothing, and one nobody could look at takes the same everywhere. */
const brauchtFuer = (stelle: VisionStelle, stand: VisionHaken, braucht?: Braucht): string | undefined => {
  if (stand === 'gesperrt') return 'die Erlaubnis für Programme, die gesperrten Seiten zu lesen.'
  if (stand === 'ja' || !braucht) return undefined
  return typeof braucht === 'string' ? braucht : stelle === 'bund' ? braucht.bund : braucht.land
}
const angabe = (stelle: VisionStelle, dokument: DokumentDef, a: AngabeDef): VisionListenpunkt => {
  const [stand, worte] = VISION_EIGENES[stelle].kaestchen[`${dokument.key}.${a.key}`] ?? a.von(stelle)
  return { key: a.key, name: a.name, stand, worte, braucht: brauchtFuer(stelle, stand, a.braucht), wartetAuf: stand === 'fehlt' && stelle === 'bund' ? a.bundWartetAuf : undefined, regel: stand === 'ja' ? undefined : a.regel, zahl: a.zahl?.(stelle) }
}
const zeile = (stelle: VisionStelle, d: DokumentDef): VisionListenzeile => {
  const { heute: alle, da } = VISION_EIGENES[stelle]
  const heute = alle[d.key]
  const stand = heute === null ? 'ja' : 'fehlt'
  const worte = heute === null ? da?.[d.key] ?? 'Steht im RIS.' : `${heute}.`
  return {
    key: d.key,
    name: d.name,
    struktur: { name: d.struktur.name, was: d.struktur.was, stand, worte, braucht: brauchtFuer(stelle, stand, d.struktur.braucht), wartetAuf: stand === 'fehlt' && !(stelle === 'bund' && d.struktur.bundAllein) ? d.struktur.wartetAuf : undefined },
    angaben: d.angaben.map((a) => angabe(stelle, d, a)),
    wo: d.wo && { worte: d.wo.worte(stelle), links: d.wo.links(stelle), statt: d.wo.statt?.(stelle) ?? false },
    wie: d.wie,
  }
}

/** Who answers for a document: the Stellungnahmen are the Land's to publish, at the Bund the parliament's. */
const ZUSTAENDIG: Readonly<Record<VisionDokument, VisionZustaendig>> = {
  entwurf: 'regierung', stellungnahmen: 'regierung', vorlage: 'regierung', gesetzblatt: 'regierung', antrag: 'parlament', verfahren: 'parlament', beschluss: 'parlament',
  'aeltere-texte': 'regierung', 'aeltere-verfahren': 'parlament',
}
const zustaendig = (stelle: VisionStelle, d: VisionDokument): VisionZustaendig => (stelle === 'bund' && d === 'stellungnahmen' ? 'parlament' : ZUSTAENDIG[d])

export interface VisionListengruppe {
  /** Who answers for its lines; `name` is what the page calls them. */
  key: VisionZustaendig | 'gemeinsam' | 'bundeskanzleramt'
  name: string
  /** How a sentence goes on speaking of it (`werKann`); none for what is done once for all ten. */
  pronomen?: 'sie' | 'er' | 'es'
  dazu?: string
  zeilen: readonly VisionListenzeile[]
  /** Who opens the boxes closed to programs, and how; `selbst` where that is the one whose boxes they are. */
  sperre?: { worte: string; selbst: boolean }
}

/**
 * What is easiest to do (maintainer): what a filled field, a link, a sentence
 * or one entry settles, and nothing else. First what is entered at its final
 * place, the Gesetzblatt, the register and data.gv.at. Then keeping what is
 * online, since what is deleted never comes back. Then what moves into the
 * RIS with its document. By our own reading of `braucht`; no body has told us
 * its hours. A line here is one thing to do, so an entry and the licence in
 * it are marked together. Not here: the answers to the Stellungnahmen, since
 * a blue ground would call answering each one easy, and the Stellungnahmen's
 * licence, for which each person who wrote one has to be asked. On the page
 * it is „am einfachsten umzusetzen", never „am wichtigsten".
 */
const ANFANG: readonly (readonly string[])[] = [
  ['gesetzblatt.eu'],
  ['gesetzblatt.vorlage'],
  ['verfahren.mitreden'],
  ['verfahren.verzeichnis', 'verfahren.lizenz'],
  ['verfahren.eingang'],
  ['entwurf.bleibt'],
  ['vorlage.entwurf'],
  ['entwurf.beginn'],
  ['stellungnahmen.verzeichnis'],
]
/** Three things at most: a mark at every box that can be filled alone would be no place to begin. */
const ANFANG_HOECHSTENS = 3
const mitAnfang = (zeilen: readonly VisionListenzeile[]): VisionListenzeile[] => {
  const offen = new Set(zeilen.flatMap((z) => z.angaben.filter((a) => a.stand === 'fehlt' && !a.wartetAuf).map((a) => `${z.key}.${a.key}`)))
  const dran = new Set(ANFANG.map((ding) => ding.filter((k) => offen.has(k))).filter((ding) => ding.length).slice(0, ANFANG_HOECHSTENS).flat())
  return zeilen.map((z) => ({ ...z, angaben: z.angaben.map((a) => (dran.has(`${z.key}.${a.key}`) ? { ...a, anfang: true } : a)) }))
}

/** Whose the boxes closed to programs are to open, read on after their number: no solution for all ten is needed, the publisher's leave is enough. `wer`: whose leave it is. */
const SPERRE: Partial<Record<VisionStelle, { wer: VisionZustaendig } & Record<VisionZustaendig, string>>> = {
  ktn: {
    wer: 'regierung',
    regierung: 'öffnet das Land, sobald es Programmen erlaubt, seine Website zu lesen.',
    parlament: 'öffnet das Land, sobald es Programmen erlaubt, seine Website zu lesen.',
  },
  t: {
    wer: 'parlament',
    regierung: 'öffnet der Landtag, sobald er Programmen erlaubt, seine Landtagsevidenz zu lesen.',
    parlament: 'öffnet er selbst, sobald er Programmen erlaubt, seine Landtagsevidenz zu lesen.',
  },
}

/** One publisher's own lines, by who is responsible. */
export function visionListe(stelle: VisionStelle): (VisionListengruppe & { key: VisionZustaendig })[] {
  const gruppe = (name: string, wer: VisionZustaendig, pronomen: VisionListengruppe['pronomen']) => {
    const zeilen = mitAnfang(VISION_DOKUMENTE.filter((d) => zustaendig(stelle, d.key) === wer).map((d) => zeile(stelle, d)))
    const { gesperrt } = visionGezaehlt(...zeilen)
    const sperre = SPERRE[stelle]
    return { key: wer, name, pronomen, zeilen, sperre: gesperrt && sperre ? { worte: `${gesperrt} gesperrte Kästchen ${sperre[wer]}`, selbst: sperre.wer === wer } : undefined }
  }
  return [
    gruppe(stelle === 'bund' ? 'Bundesregierung' : 'Landesregierung', 'regierung', 'sie'),
    stelle === 'bund' ? gruppe('Parlament', 'parlament', 'es') : gruppe('Landtag', 'parlament', 'er'),
  ]
}

const fehlt = (key: string, name: string, worte: string): VisionListenpunkt => ({ key, name, stand: 'fehlt', worte })
/** What is done once for all ten: no publisher can tick it alone. A list of its own under the publisher's (`VISION_LISTE_DE.fuerAlle`), the rule first, since the fields and the structure of Stellungnahmen and Verfahren rest on it. */
export const VISION_GEMEINSAM: readonly VisionListengruppe[] = [
  {
    key: 'gemeinsam',
    name: 'Bund und Länder gemeinsam',
    dazu: 'Regierungen und Parlamente',
    zeilen: [
      {
        key: 'regel',
        name: 'Eine gemeinsame Regel',
        struktur: null,
        angaben: [
          fehlt('pflicht', 'Welche Angaben Pflicht sind', 'Das ist nur für das Gesetzblatt festgelegt. Auch dort gibt es bei den Ländern drei Arten, auf die Vorlage zu verweisen, und zwei Länder füllen kein Feld dafür aus.'),
          fehlt('nummer', 'Wie Adresse und Verfahrensnummer lauten', 'Eine gemeinsame Regel gibt es nur für die Adressen fertiger Gesetze.'),
          fehlt('betreuung', 'Wer die Regel betreut', 'Die festen Adressen für fertige Gesetze vergibt das Bundeskanzleramt im RIS. Für den Weg davor haben wir keine zuständige Stelle gefunden.'),
        ],
        braucht: 'eine Einigung von Bund und Ländern, ihre Parlamente eingeschlossen. Sie könnten darüber in Runden reden, die es schon gibt: in der Kooperation von Bund, Ländern, Städten und Gemeinden, die Standards für die digitale Verwaltung festlegt (BLSG), und in der Konferenz der Landtagspräsidentinnen und Landtagspräsidenten.',
        wie: 'Für jede Angabe steht fest, wer sie wo einträgt. Eine Grundlage dafür ist unser Vorschlag unten. Die Adressen für Stellungnahmen und Verfahren vergibt danach jede Stelle selbst.',
      },
    ],
  },
  {
    key: 'bundeskanzleramt',
    name: 'Bundeskanzleramt',
    dazu: 'betreibt das RIS und die Datenbank für Meldungen an die EU',
    zeilen: [
      {
        key: 'ris',
        name: 'RIS für weitere Dokumente öffnen',
        struktur: null,
        angaben: [
          fehlt('entwuerfe', 'Für Entwürfe der Länder', 'Im RIS gibt es für Entwürfe eine eigene Anwendung, bisher nur für die des Bundes.'),
          fehlt('vorlagen', 'Für Vorlagen der Länder', 'Auch Regierungsvorlagen gibt es dort nur vom Bund.'),
          fehlt('antraege', 'Für Anträge von Abgeordneten', 'Die gibt es dort nicht, auch nicht vom Bund.'),
          fehlt('beschluesse', 'Für beschlossene Texte', 'Im RIS steht erst das Gesetzblatt, auch beim Bund.'),
        ],
        braucht: 'eine Vereinbarung mit jedem Land und mit dem Parlament, auch über die Kosten und die Lizenz, und den Umbau des RIS. Das Regierungsprogramm von 2025 sieht schon vor, das RIS auszubauen, „als zentrale Plattform für Veröffentlichungen von Bund, Ländern und Gemeinden“. Entwürfe nennt es dabei nicht.',
        wie: 'Das Land liefert, das RIS veröffentlicht, wie heute beim Landesgesetzblatt. Ältere Dokumente nimmt es so, wie sie sind, auch als PDF.',
      },
      {
        key: 'felder',
        name: 'Felder im RIS anlegen',
        struktur: null,
        angaben: [
          fehlt('an', 'Wohin man schreibt', 'Beim Entwurf gibt es Felder für Beginn und Ende der Frist, keines dafür, wohin man schreibt.'),
          fehlt('eu', 'EU‑Richtlinie beim Entwurf', 'Ein Feld dafür gibt es nur beim Gesetzblatt.'),
          fehlt('davor', 'Station davor', 'Beim Gesetzblatt steht der Verweis auf die Vorlage je nach Land in einem anderen Feld, beim Bund ohne Link. Bei der Vorlage gibt es kein Feld für den Entwurf.'),
          fehlt('nummer', 'Verfahrensnummer', 'Eine Nummer, die vom Entwurf bis zum Gesetzblatt gleich bleibt, gibt es nicht.'),
          fehlt('antworten', VISION_ANTWORTEN_NAME, 'Bei der Vorlage gibt es kein Feld dafür.'),
        ],
        braucht: 'eine Entscheidung im Bundeskanzleramt und den Umbau des RIS. Die Felder füllt danach jede Stelle selbst aus, beim Bund die Ministerien.',
        wie: 'Wer etwas ins RIS einträgt, findet für jede Angabe aus unserem Vorschlag ein Feld.',
      },
      {
        key: 'adressen',
        name: 'Feste Adressen vergeben',
        struktur: null,
        angaben: [fehlt('eli', 'Für Entwürfe, Vorlagen, Anträge und beschlossene Texte', 'Eine feste Adresse (ELI) bekommt im RIS erst, was im Gesetzblatt steht.')],
        braucht: 'eine Entscheidung im Bundeskanzleramt und den Umbau des RIS.',
        wie: 'Auch Entwürfe, Vorlagen, Anträge und der beschlossene Text haben eine Adresse, wie sie heute das Gesetzblatt hat, zum Beispiel ris.bka.gv.at/eli/lgbl/SA/2025/53/20250616.',
      },
      {
        key: 'daten',
        name: 'Daten des RIS',
        struktur: null,
        angaben: [
          { key: 'verzeichnis', name: 'Eintrag auf data.gv.at', stand: 'ja', worte: 'Der Eintrag „RIS Daten“ umfasst alle Anwendungen des RIS, mit CC BY 4.0. Was im RIS steht, braucht darum keinen eigenen.' },
          fehlt('akoma-ntoso', 'Auch als Akoma Ntoso', 'Das RIS gibt seine Texte nur im eigenen RIS‑Format aus, nicht im internationalen Standard für Gesetzestexte.'),
        ],
        braucht: 'im RIS eine Umwandlung in Akoma Ntoso, einmal für den Bund und alle Länder.',
        wie: 'Wer Gesetze aus mehreren Staaten vergleicht, bekommt die österreichischen im selben Standard, ohne dass eine Stelle etwas anders abliefert.',
      },
      {
        key: 'eu-meldung',
        name: 'Meldungen an die EU',
        struktur: null,
        angaben: [fehlt('adresse', 'Mit fester Adresse des Gesetzes', 'Von 140 Meldungen Österreichs zur Richtlinie (EU) 2023/2413 verlinken 87 ins RIS, keine mit der festen Adresse.')],
        braucht: 'eine Vorgabe des Bundeskanzleramts für seine Datenbank EUREP. Die Adresse trägt ein, wer sein Gesetz dort meldet.',
        wie: 'Wer bei der EU nachsieht, wie Österreich eine Richtlinie umgesetzt hat, findet einen Link zum Gesetz, der auf Dauer gilt.',
      },
    ],
  },
]

/** Whether the one responsible can fill it without the other nine: with its own house alone, or with a field the Bund adds to its own RIS. */
export const visionAllein = ({ wartetAuf }: Pick<VisionListenpunkt, 'wartetAuf'>): boolean => !wartetAuf || wartetAuf === 'felder'

/** The sign of a box: whether one can begin at once or waits for others is seen without opening the line (maintainer, 24.12.2026). */
export const visionZeichen = (p: Pick<VisionListenpunkt, 'stand' | 'wartetAuf'>): VisionZeichen => (visionAllein(p) ? p.stand : 'wartet')

/** The sign in the list itself. The second part shows the same box as empty: nobody can act there. */
export const visionListenzeichen = (p: Pick<VisionListenpunkt, 'stand' | 'wartetAuf' | 'anfang'>): VisionListenzeichen => (p.anfang ? 'anfang' : visionZeichen(p))

/** The line a box waits for, by its name: „RIS für weitere Dokumente öffnen". */
export const visionWartetAuf = (key: VisionWartetAuf): string => VISION_GEMEINSAM.flatMap((g) => g.zeilen).find((z) => z.key === key)!.name

/**
 * Who else has a box ticked, by name and in the page's order; „struktur"
 * asks for the line's first box. Null where nobody can be compared: a line
 * that is no publisher's, and an entry of a document that is in the
 * structure here and nowhere else. The Bund's „Wohin man schreibt" is open
 * because the RIS has no field; a Land that names the address on its
 * website has not done that.
 */
export function visionSchonBei(dokument: string, punkt: string, ausser: VisionStelle): { key: VisionStelle; name: string }[] | null {
  const d = VISION_DOKUMENTE.find((x) => x.key === dokument)
  if (!d) return null
  const strenger = punkt !== 'struktur' && zeile(ausser, d).struktur!.stand === 'ja'
  const andere = VISION_STELLEN.filter(({ key }) => key !== ausser && (!strenger || zeile(key, d).struktur!.stand === 'ja'))
  if (!andere.length) return null
  return andere.filter(({ key }) => {
    const z = zeile(key, d)
    return (punkt === 'struktur' ? z.struktur!.stand : z.angaben.find((a) => a.key === punkt)?.stand) === 'ja'
  })
}

export interface VisionZaehlung { da: number; von: number; gesperrt: number }
/** How many boxes of a line, or of several, are ticked, the structure's among them, and how many nobody could look at. */
export function visionGezaehlt(...zeilen: readonly VisionListenzeile[]): VisionZaehlung {
  const alle = zeilen.flatMap(({ struktur, angaben }) => [...(struktur ? [struktur] : []), ...angaben])
  const mit = (stand: VisionHaken) => alle.filter((p) => p.stand === stand).length
  return { da: mit('ja'), von: alle.length, gesperrt: mit('gesperrt') }
}

/** Of one group's empty boxes, how many it can fill alone, and how many of those with a new field in the RIS: the page's question, answered for the one who reads its own lines. The rest waits for what is done once for all ten. */
export function visionWerKann({ zeilen }: VisionListengruppe): { leer: number; allein: number; felder: number } {
  const leer = zeilen.flatMap((z) => [...(z.struktur ? [z.struktur] : []), ...z.angaben]).filter((p) => p.stand === 'fehlt')
  return { leer: leer.length, allein: leer.filter(visionAllein).length, felder: leer.filter((p) => p.wartetAuf === 'felder').length }
}

/** Every line that can be opened, for the address (`?dokument=vorlage`). */
export const VISION_LISTENZEILEN: readonly string[] = [...VISION_DOKUMENTE.map((d) => d.key), ...VISION_GEMEINSAM.flatMap((g) => g.zeilen.map((z) => z.key))]

/** The ten to choose from, each by the word its address has. */
export const VISION_WAHL = VISION_STELLEN.map((s) => ({ ...s, id: sourceSlug(s.key) }))
/** Whose list an address asks for (`?quelle=tirol`); null without a choice, or with one nobody knows: then the page asks. */
export const visionGewaehlt = (value: unknown): (typeof VISION_WAHL)[number] | null => {
  const id = visionOpenAt(value, VISION_WAHL.map((s) => s.id))
  return VISION_WAHL.find((s) => s.id === id) ?? null
}

/** The address of one publisher's list: `/vision/aenderungen?quelle=tirol#liste`. */
export const visionListHref = (stelle: VisionStelle): string => `${VISION_CHANGES_PATH}?${VISION_SOURCE_PARAM}=${sourceSlug(stelle)}#liste`

/** A sentence with a link to what is done once for all ten: the whole list, or one line of it, opened. */
export interface VisionWerKannSatz { before: string; link?: { label: string; zeile?: VisionWartetAuf }; after?: string }
/** The words around the list (`VisionListe`). */
export const VISION_LISTE_DE = {
  /** The words the row of parts uses for it; „Was noch fehlt" is the second part's name. */
  heading: 'Der Stand bei Bund und Ländern',
  /** What it shows, the word of the section before in the list's own signs, then the yardstick, linked: it is ours, and nobody is bound by it. It is named before the first box, or an empty one reads like a duty somebody neglected. */
  lead: { before: 'Die Liste zeigt, was beim Bund und in jedem Land schon vorhanden ist und was noch fehlt. Der Maßstab ist ', link: 'unser Vorschlag', after: ' weiter unten, keine Vorschrift. Was man heute ergänzt, ist keine doppelte Arbeit: Jede Angabe gehört auch in die gemeinsame Datenstruktur.' },
  /** Once over both lists and not in every opened line, where it came after the buttons it explains (25.12.2026). */
  promptLead: 'Zu allem, was fehlt oder gesperrt ist, gibt es in der aufgeklappten Zeile einen Prompt zum Ansehen und Kopieren. Das ist ein fertiger Auftrag an einen KI-Assistenten, der dann beim Umsetzen hilft.',
  wahl: 'Bund oder Land',
  /** Over the ten links, as long as nobody has chosen. */
  welche: 'Welche Liste?',
  /** „teils" because an empty box is no claim that there is nothing: a field left blank three times empties it too. Never „offen", which reads as accessible beside „gesperrt". */
  legende: { ja: 'vorhanden', fehlt: 'fehlt ganz oder teils', anfang: 'fehlt, am einfachsten umzusetzen', wartet: 'wartet auf eine Lösung für alle zehn', gesperrt: 'für Programme gesperrt' } satisfies Record<VisionListenzeichen, string>,
  struktur: 'Gemeinsame Datenstruktur',
  /** The columns' names: over the first list, and over the second, whose lines have no structure. „Was" at both: a Stellungnahme's or the Verfahren's line is no document (25.12.2026). */
  kopf: { zeile: 'Was', angaben: 'Angaben' },
  kopfFuerAlle: { zeile: 'Was', angaben: 'Im Einzelnen' },
  /** Over the first of an opened line's two columns: what is there; over the second stands what it takes (`braucht`). */
  heute: 'Heute',
  seit: 'seit',
  /** Over the two lists: one of each publisher's own, and one that is nobody's alone. */
  einzeln: 'Bund und Länder einzeln',
  /** Under a group's name: „6 von 9 leeren Kästchen kann sie allein füllen. Der Rest braucht eine Lösung für alle zehn, die sie anstoßen kann.", with a link to the second list. The Bund waits for nobody: the fields it lacks it adds itself. */
  werKann: (gruppe: VisionListengruppe): VisionWerKannSatz | null => {
    const { leer, allein, felder } = visionWerKann(gruppe)
    const wer = gruppe.pronomen
    if (!leer) return null
    if (allein === leer) return felder ? { before: `Alle ${leer} leeren Kästchen kann der Bund selbst füllen, ${felder} davon mit `, link: { label: 'neuen Feldern im RIS', zeile: 'felder' } } : { before: `Alle leeren Kästchen kann ${wer} allein füllen` }
    return { before: allein ? `${allein} von ${leer} leeren Kästchen kann ${wer} allein füllen. Der Rest braucht eine ` : `Die ${leer} leeren Kästchen brauchen eine `, link: { label: 'Lösung für alle zehn' }, after: `, die ${wer} anstoßen kann` }
  },
  /** At a box nobody can fill alone, before the name of the line it waits for: the legend's words, so that the sign, the legend and this say one thing. */
  wartetAuf: 'Wartet auf eine Lösung für alle zehn:',
  /** At the Bund's boxes without a field in the RIS: that line says which fields are missing. */
  mehrDazu: 'Mehr dazu:',
  fuerAlle: 'Einmal für alle zehn',
  fuerAlleLead: 'Diese Liste ist für alle zehn dieselbe. Auf sie warten die Kästchen mit gestricheltem Rand. Anstoßen kann sie jede Stelle.',
  /** Under a line's name. A box struck through is named, or „3 von 8" would read as five that are missing. */
  gezaehlt: ({ da, von, gesperrt }: VisionZaehlung) => `${da} von ${von}${gesperrt ? `, ${gesperrt} gesperrt` : ''}`,
  schonBei: 'Schon vorhanden bei:',
  /** Only where one can begin alone: a box that waits for a solution for all ten nobody can have. */
  nochNiemand: 'Noch bei keinem der zehn vorhanden.',
  /** Read on after a box's own rule. „Gefunden", since Tirol's Vorlagen are closed to programs. */
  nochNiemandRegel: 'Gefunden haben wir das noch nirgends.',
  braucht: 'Es braucht',
  wie: 'So sieht es dann aus',
  /** The last day something in the list was read, as the credit line prints it. */
  asOf: '26.12.2026',
  /** Beside the choice: the address of the chosen list, for who passes it on. */
  link: { was: 'Link', kopieren: 'Link kopieren' },
  /** In the credit line: the row of the memo behind each box, and the rule by which one is ticked. A journalist will not take a tick, or its absence, on our word. */
  belege: { label: 'Belege zu jedem Kästchen', href: 'https://github.com/viewyourstate-org/begutachtungs-monitor/blob/main/docs/research/vision-bestandsaufnahme.md' },
} as const
