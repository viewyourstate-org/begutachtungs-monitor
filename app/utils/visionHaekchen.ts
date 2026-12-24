/**
 * The checklist of `/vision/aenderungen` (24.12.2026): what each of the ten
 * who make laws has done for one common data structure, and what is open, a
 * line per document, by who is responsible for it.
 *
 * STRUCTURE FIRST, THEN WHAT STANDS IN IT (maintainer, 24.12.2026). A line
 * begins with what the document should be in, with a box: „RIS‑Format". It
 * has a tick or it has none, so no word „Ziel" is needed, and what it is in
 * today stands behind it in brackets. Then the entries, each with a box.
 *
 * WHEN A BOX IS TICKED (`docs/research/vision-datenstruktur.md`, section 6):
 *  1. the structure, when the document can be fetched in the named format;
 *  2. an entry, while the structure is open, when it is published at all;
 *     once the structure is there, only the right field counts.
 * So a Land that moves to the RIS and leaves a field empty loses a tick.
 *
 * MOST TICKS ARE THE OVERVIEW'S (`visionBestand.ts`, `aus`), state and
 * words: the two pages cannot contradict each other. What the overview does
 * not ask, or asks less strictly, stands in `EIGENES` with its evidence in
 * `docs/research/vision-bestandsaufnahme.md`, section 5; `tests/vision.test.ts`
 * holds both.
 *
 * NO SUM, NO ORDER (`docs/decisions/vision.md`): one publisher at a time,
 * always in the order of `LAND_CODES`; who wants to compare changes the
 * publisher, and the opened line stays open.
 *
 * German copy lives here, beside the keys. Pure module.
 */
import { VISION_CHANGES_PATH, VISION_SOURCE_PARAM, visionSourceId, type VisionStelle } from '#shared/utils/visionAddress'
import { VISION_ANTWORT_STUFEN } from './visionDatenstruktur'
import { VISION_BESTAND, VISION_STELLEN, type VisionAntwort, type VisionFrage, type VisionStation } from './visionBestand'

/** A box: ticked, open, or only where programs are turned away. */
export type VisionHaken = VisionAntwort
/** What a box says, and the words behind it: what is there today. */
export type VisionKaestchen = readonly [VisionHaken, string]

export type VisionDokument = 'entwurf' | 'stellungnahmen' | 'vorlage' | 'gesetzblatt' | 'verfahren' | 'beschluss'
/** Who is responsible: the government, or the parliament. */
export type VisionZustaendig = 'regierung' | 'parlament'

/** An answer of the overview, taken over with its words. */
const aus = (station: VisionStation, frage: VisionFrage) => (stelle: VisionStelle): VisionKaestchen =>
  (VISION_BESTAND[stelle].stationen[station] as Partial<Record<VisionFrage, VisionKaestchen>>)[frage]!
/** The draft, its Frist and the Stellungnahmen stay online: the gap of either station, the draft's first. */
const bleibt = (stelle: VisionStelle): VisionKaestchen => {
  const beide = [aus('entwurf', 'auffindbar')(stelle), aus('begutachtung', 'auffindbar')(stelle)]
  return beide.find(([stand]) => stand !== 'ja') ?? beide[1]!
}
/** Before the Gesetzblatt no Land names a licence at the document itself; what it says instead is the overview's. */
const lizenz = (stelle: VisionStelle): VisionKaestchen => ['fehlt', VISION_BESTAND[stelle].lizenz.worte]
const fuerAlle = (kaestchen: VisionKaestchen) => () => kaestchen

interface AngabeDef { key: string; name: string; von: (stelle: VisionStelle) => VisionKaestchen }
interface DokumentDef {
  key: VisionDokument
  name: string
  /** What it should be in, by the name the proposal uses. */
  struktur: string
  angaben: readonly AngabeDef[]
  /** What it takes, for a Land and for the Bund; and how it is done. */
  braucht: { land: string; bund: string }
  wie: string
}

export const VISION_DOKUMENTE: readonly DokumentDef[] = [
  {
    key: 'entwurf',
    name: 'Entwurf und Frist',
    struktur: 'RIS‑Format',
    angaben: [
      { key: 'text', name: 'Text', von: aus('entwurf', 'text') },
      { key: 'beginn', name: 'Beginn der Frist', von: aus('begutachtung', 'ereignis') },
      { key: 'ende', name: 'Ende der Frist', von: fuerAlle(['ja', 'Steht da, solange die Frist läuft.']) },
      { key: 'an', name: 'Stellungnahme an', von: aus('begutachtung', 'mitreden') },
      { key: 'eu', name: 'EU‑Richtlinie', von: aus('entwurf', 'zusammenhang') },
      { key: 'bleibt', name: 'Bleibt auffindbar', von: bleibt },
      { key: 'lizenz', name: 'Lizenz', von: lizenz },
    ],
    braucht: {
      land: 'eine Abmachung mit dem Bundeskanzleramt, denn das RIS nimmt von den Ländern noch keine Entwürfe an. Einzelne Angaben kann das Land schon vorher auf seiner Website ergänzen.',
      bund: 'zwei neue Felder im RIS. Die legt das Bundeskanzleramt an.',
    },
    wie: 'Der Text kommt in dem Format (XML), in dem im RIS schon die Gesetzblätter stehen, die Frist in die Felder BeginnBegutachtungsfrist und EndeBegutachtungsfrist.',
  },
  {
    key: 'stellungnahmen',
    name: 'Stellungnahmen',
    struktur: 'gemeinsame Felder',
    angaben: [
      { key: 'beim-entwurf', name: 'Beim Entwurf zu finden', von: aus('begutachtung', 'zusammenhang') },
      { key: 'lizenz', name: 'Lizenz', von: lizenz },
    ],
    braucht: {
      land: 'eine gemeinsame Regel von Bund und Ländern, welche Angaben dazugehören. Beim Einreichen wird gefragt, ob man sie weiterverwenden darf.',
      bund: 'eine gemeinsame Regel von Bund und Ländern, welche Angaben dazugehören. Beim Einreichen wird gefragt, ob man sie weiterverwenden darf.',
    },
    wie: 'Zu jeder Stellungnahme gehört eine Datei mit denselben Feldnamen. Welche das sind, steht unten im Vorschlag.',
  },
  {
    key: 'vorlage',
    name: 'Regierungsvorlage',
    struktur: 'RIS‑Format',
    angaben: [
      { key: 'text', name: 'Text', von: aus('vorlage', 'text') },
      { key: 'entwurf', name: 'Verweis auf den Entwurf', von: aus('vorlage', 'zusammenhang') },
      { key: 'antwort', name: 'Antwort auf die Anregungen', von: aus('vorlage', 'mitreden') },
      { key: 'lizenz', name: 'Lizenz', von: lizenz },
    ],
    braucht: {
      land: 'für das RIS‑Format dieselbe Abmachung wie beim Entwurf. Verweis und Antworten kann die Landesregierung schon vorher in die Vorlage schreiben.',
      bund: 'eine Anweisung im eigenen Haus. Die Felder für Verweis und Antworten legt das Bundeskanzleramt im RIS an.',
    },
    wie: `Zu jeder Anregung steht, was daraus wurde (${VISION_ANTWORT_STUFEN.join(', ')}), und ein Satz, warum. Gleiche Anregungen bekommen eine gemeinsame Antwort.`,
  },
  {
    key: 'gesetzblatt',
    name: 'Gesetzblatt',
    struktur: 'RIS‑Format',
    angaben: [
      { key: 'text', name: 'Text', von: fuerAlle(['ja', 'Im RIS, in Paragraphen gegliedert.']) },
      { key: 'vorlage', name: 'Link zur Vorlage', von: fuerAlle(['fehlt', '']) },
      { key: 'eu', name: 'EU‑Richtlinie', von: fuerAlle(['fehlt', '']) },
      { key: 'lizenz', name: 'Lizenz', von: fuerAlle(['ja', 'CC BY 4.0, wie alle Daten des RIS.']) },
    ],
    braucht: {
      land: 'eine Anweisung im eigenen Haus, denn die Felder gibt es im RIS schon.',
      bund: 'ein Feld für den Link neben dem für die Nummer. Das legt das Bundeskanzleramt im RIS an.',
    },
    wie: 'Die Richtlinie kommt mit ihrer Nummer bei der EU ins Feld CelexNummer, zum Beispiel 32023L2413, die Vorlage als Link.',
  },
  {
    key: 'verfahren',
    name: 'Verfahren',
    struktur: 'ELI‑DL',
    angaben: [
      { key: 'eingang', name: 'Eingang der Vorlage', von: aus('vorlage', 'ereignis') },
      { key: 'abstimmung', name: 'Abstimmung nach Klubs', von: aus('parlament', 'ereignis') },
      { key: 'bericht', name: 'Ausschussbericht und Protokoll', von: aus('parlament', 'dokumente') },
      { key: 'mitreden', name: 'Ob man noch mitreden kann', von: aus('parlament', 'mitreden') },
      { key: 'lizenz', name: 'Lizenz', von: lizenz },
    ],
    braucht: {
      land: 'eine Entscheidung des Landtags, wie er seine Verfahren veröffentlicht.',
      bund: 'eine Entscheidung des Parlaments. Die Angaben gibt es alle schon, nur in eigener Datenstruktur.',
    },
    wie: 'Tag, Ausschuss oder Plenum, Ergebnis und Klubs stehen als eigene Angaben da. Beim Mitreden steht ja oder nein, bis wann und an wen, auch wenn die Antwort Nein ist.',
  },
  {
    key: 'beschluss',
    name: 'Beschlossener Text',
    struktur: 'RIS‑Format',
    angaben: [
      { key: 'text', name: 'Text', von: aus('parlament', 'text') },
      { key: 'lizenz', name: 'Lizenz', von: lizenz },
    ],
    braucht: {
      land: 'eine Abmachung des Landtags mit dem Amt, das den Text zusammenstellt und kundmacht.',
      bund: 'eine Entscheidung des Parlaments.',
    },
    wie: 'Der ganze Text mit allen Änderungen, die beschlossen wurden, erscheint, bevor er im Gesetzblatt steht.',
  },
]

/** What each has the documents in today, where it is not the named structure: the words in the brackets after „heute". */
type Heute = string | null
interface Eigenes {
  /** Per document: null where the structure is there. */
  heute: Readonly<Record<VisionDokument, Heute>>
  /** What there is to say where the structure is there: the slip that takes no tick away. */
  da?: Partial<Record<VisionDokument, string>>
  /** Boxes the overview does not decide, as `entwurf.an`. */
  kaestchen: Readonly<Record<string, VisionKaestchen>>
}

const NUMMER: VisionKaestchen = ['fehlt', 'Im RIS steht nur die Nummer, ohne Link.']
const MATERIALIEN = 'Im RIS, im Feld „Materialien“.'
const EU_LEER: VisionKaestchen = ['fehlt', 'Das Feld im RIS bleibt leer, auch wenn ein Gesetz eine Richtlinie umsetzt.']
const EU_JA = 'Das Feld im RIS ist ausgefüllt'
const OFFENE_LIZENZ: VisionKaestchen = ['ja', 'Der Eintrag des Landtags auf data.gv.at trägt CC BY 4.0.']
const LANDTAG_LIZENZ = { 'verfahren.lizenz': OFFENE_LIZENZ, 'beschluss.lizenz': OFFENE_LIZENZ } as const
const PARLAMENT_LIZENZ: VisionKaestchen = ['ja', 'Die Listen tragen CC BY 4.0, die Dokumente sind freie Werke.']
const RIS_LIZENZ: VisionKaestchen = ['ja', 'CC BY 4.0, wie alle Daten des RIS.']

export const VISION_EIGENES: Readonly<Record<VisionStelle, Eigenes>> = {
  bund: {
    heute: { entwurf: null, stellungnahmen: 'eigene Datenstruktur', vorlage: null, gesetzblatt: null, verfahren: 'eigene Datenstruktur', beschluss: 'Dokument, nicht bei jedem Gesetz' },
    da: { entwurf: 'Steht im RIS, seit 2004. In der laufenden Gesetzgebungsperiode fehlt dort ein Entwurf (60/ME).' },
    kaestchen: {
      'entwurf.ende': ['ja', 'Im Feld EndeBegutachtungsfrist, auch nach dem Ende.'],
      'entwurf.an': ['fehlt', 'Das Formular steht beim Parlament. Im RIS gibt es dafür kein Feld.'],
      'entwurf.eu': ['fehlt', 'Sie steht im Vorblatt oder im Gesetzestext. Im RIS gibt es beim Entwurf kein Feld dafür.'],
      'entwurf.lizenz': RIS_LIZENZ,
      'stellungnahmen.lizenz': ['fehlt', 'Das Parlament nimmt Stellungnahmen von der Weiterverwendung aus.'],
      'vorlage.lizenz': RIS_LIZENZ,
      'gesetzblatt.vorlage': NUMMER,
      'gesetzblatt.eu': ['ja', `${EU_JA}, bis auf ein Gesetz (BGBl. I Nr. 62/2026).`],
      'verfahren.lizenz': PARLAMENT_LIZENZ,
      'beschluss.lizenz': PARLAMENT_LIZENZ,
    },
  },
  bgld: {
    heute: { entwurf: 'Website und PDF', stellungnahmen: 'Website', vorlage: 'Register und PDF', gesetzblatt: null, verfahren: 'eigenes Register', beschluss: 'PDF, nicht bei jedem Gesetz' },
    kaestchen: {
      'entwurf.ende': ['ja', 'Steht im Archiv des Landes, auch nach dem Ende.'],
      'gesetzblatt.vorlage': NUMMER,
      'gesetzblatt.eu': ['ja', `${EU_JA}, bis auf ein Gesetz (LGBl. Nr. 35/2025).`],
    },
  },
  ktn: {
    heute: { entwurf: 'Website und PDF', stellungnahmen: 'Website', vorlage: 'Website und PDF', gesetzblatt: null, verfahren: 'Website', beschluss: 'PDF' },
    kaestchen: {
      'gesetzblatt.vorlage': ['fehlt', 'Das RIS nennt die Vorlage nicht.'],
      'gesetzblatt.eu': EU_LEER,
      'verfahren.eingang': ['fehlt', 'Da steht der Tag der Regierungssitzung, nicht der des Eingangs im Landtag.'],
    },
  },
  noe: {
    heute: { entwurf: 'Website und PDF', stellungnahmen: 'Register und PDF', vorlage: 'Register und PDF', gesetzblatt: null, verfahren: 'eigenes Register', beschluss: 'PDF' },
    kaestchen: {
      'gesetzblatt.vorlage': ['ja', MATERIALIEN],
      'gesetzblatt.eu': ['ja', `${EU_JA}, bis auf ein Gesetz (LGBl. Nr. 33/2025).`],
    },
  },
  ooe: {
    heute: { entwurf: 'Register und PDF', stellungnahmen: 'Register', vorlage: 'Register und PDF', gesetzblatt: null, verfahren: 'eigenes Register', beschluss: 'PDF, nicht bei jedem Gesetz' },
    kaestchen: {
      'entwurf.ende': ['ja', 'Steht beim Entwurf, auch nach dem Ende.'],
      'gesetzblatt.vorlage': ['fehlt', 'Die Nummer steht nur im Text des Gesetzblatts, das Feld dafür ist leer.'],
      'gesetzblatt.eu': ['ja', `${EU_JA}, bis auf ein Gesetz (LGBl. Nr. 99/2024).`],
      'verfahren.abstimmung': ['fehlt', 'Bei 17 von 81 Beschlüssen steht nur „mehrstimmig“, nicht, wer wie gestimmt hat.'],
    },
  },
  sbg: {
    heute: { entwurf: 'Website und PDF', stellungnahmen: 'Website', vorlage: 'Register und PDF', gesetzblatt: null, verfahren: 'eigenes Register', beschluss: 'fehlt' },
    kaestchen: {
      'gesetzblatt.vorlage': ['ja', 'Im RIS, mit Nummer und Link in eigenen Feldern.'],
      'gesetzblatt.eu': EU_LEER,
    },
  },
  stmk: {
    heute: { entwurf: 'Register und PDF', stellungnahmen: 'Register', vorlage: 'Register und Word', gesetzblatt: null, verfahren: 'eigenes Register', beschluss: 'Word oder PDF' },
    kaestchen: {
      'entwurf.ende': ['ja', 'Steht beim Entwurf, auch nach dem Ende.'],
      'gesetzblatt.vorlage': ['ja', `${MATERIALIEN} Bei einem von 67 Gesetzen fehlt er.`],
      'gesetzblatt.eu': ['ja', `${EU_JA}.`],
      ...LANDTAG_LIZENZ,
    },
  },
  t: {
    heute: { entwurf: 'Website und Register', stellungnahmen: 'Register', vorlage: 'Register', gesetzblatt: null, verfahren: 'eigenes Register', beschluss: 'Register' },
    kaestchen: {
      'entwurf.an': ['ja', 'Die Adresse steht auf der Website des Landes.'],
      'gesetzblatt.vorlage': ['ja', `${MATERIALIEN} Bei einem von 89 Gesetzen fehlt er.`],
      'gesetzblatt.eu': ['fehlt', 'Das Feld im RIS ist meist ausgefüllt. 2026 blieb es bei zwei Gesetzen leer, die eine Richtlinie umsetzen (LGBl. Nr. 70 und 71).'],
      ...LANDTAG_LIZENZ,
    },
  },
  vbg: {
    heute: { entwurf: 'Website und PDF', stellungnahmen: 'Website', vorlage: 'Website und PDF', gesetzblatt: null, verfahren: 'eigenes Register', beschluss: 'PDF' },
    kaestchen: {
      'gesetzblatt.vorlage': NUMMER,
      'gesetzblatt.eu': ['ja', `${EU_JA}, bis auf ein Gesetz (LGBl. Nr. 58/2026).`],
      ...LANDTAG_LIZENZ,
    },
  },
  w: {
    heute: { entwurf: 'Website und PDF', stellungnahmen: 'Website', vorlage: 'Register und PDF', gesetzblatt: null, verfahren: 'eigenes Register', beschluss: 'fehlt' },
    kaestchen: {
      'gesetzblatt.vorlage': ['ja', MATERIALIEN],
      'gesetzblatt.eu': ['ja', `${EU_JA}.`],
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
}
export interface VisionListenzeile {
  key: string
  name: string
  /** Null for a line that is about no document (what holds for all ten). */
  struktur: { name: string; stand: VisionHaken; heute: string | null; worte: string } | null
  angaben: readonly VisionListenpunkt[]
  braucht: string
  wie: string
}

const angabe = (stelle: VisionStelle, dokument: DokumentDef, a: AngabeDef): VisionListenpunkt => {
  const [stand, worte] = VISION_EIGENES[stelle].kaestchen[`${dokument.key}.${a.key}`] ?? a.von(stelle)
  return { key: a.key, name: a.name, stand, worte }
}
const zeile = (stelle: VisionStelle, d: DokumentDef): VisionListenzeile => {
  const heute = VISION_EIGENES[stelle].heute[d.key]
  return {
    key: d.key,
    name: d.name,
    struktur: {
      name: d.struktur,
      stand: heute === null ? 'ja' : 'fehlt',
      heute,
      worte: heute === null ? (VISION_EIGENES[stelle].da?.[d.key] ?? 'Steht im RIS.') : heute === 'fehlt' ? 'Fehlt heute.' : `Heute: ${heute}.`,
    },
    angaben: d.angaben.map((a) => angabe(stelle, d, a)),
    braucht: stelle === 'bund' ? d.braucht.bund : d.braucht.land,
    wie: d.wie,
  }
}

/** Who answers for a document: the Stellungnahmen are the Land's to publish, at the Bund the parliament's. */
const ZUSTAENDIG: Readonly<Record<VisionDokument, VisionZustaendig>> = {
  entwurf: 'regierung', stellungnahmen: 'regierung', vorlage: 'regierung', gesetzblatt: 'regierung', verfahren: 'parlament', beschluss: 'parlament',
}
const zustaendig = (stelle: VisionStelle, d: VisionDokument): VisionZustaendig => (stelle === 'bund' && d === 'stellungnahmen' ? 'parlament' : ZUSTAENDIG[d])

export interface VisionListengruppe { name: string; dazu?: string; zeilen: readonly VisionListenzeile[] }

/** One publisher's own lines, by who is responsible. */
export function visionListe(stelle: VisionStelle): VisionListengruppe[] {
  const zeilen = (wer: VisionZustaendig) => VISION_DOKUMENTE.filter((d) => zustaendig(stelle, d.key) === wer).map((d) => zeile(stelle, d))
  return [
    { name: stelle === 'bund' ? 'Bundesregierung' : 'Landesregierung', zeilen: zeilen('regierung') },
    { name: stelle === 'bund' ? 'Parlament' : 'Landtag', zeilen: zeilen('parlament') },
  ]
}

const offen = (key: string, name: string, worte: string): VisionListenpunkt => ({ key, name, stand: 'fehlt', worte })
const FUER_ALLE = 'einmal für alle zehn'
/** What is done once for all ten: no publisher can tick it alone. */
export const VISION_GEMEINSAM: readonly VisionListengruppe[] = [
  {
    name: 'Bundeskanzleramt',
    dazu: `betreibt das RIS, ${FUER_ALLE}`,
    zeilen: [
      {
        key: 'ris',
        name: 'RIS für die Länder öffnen',
        struktur: null,
        angaben: [
          offen('entwuerfe', 'Für ihre Entwürfe', 'Das RIS nimmt von den Ländern Gesetzblätter und geltendes Recht an, keine Entwürfe.'),
          offen('vorlagen', 'Für ihre Vorlagen', 'Auch Regierungsvorlagen gibt es dort nur vom Bund.'),
        ],
        braucht: 'eine Abmachung mit jedem Land, auch über die Kosten, und den Umbau des RIS.',
        wie: 'Das Land liefert, das RIS veröffentlicht, wie heute beim Landesgesetzblatt.',
      },
      {
        key: 'felder',
        name: 'Felder im RIS anlegen',
        struktur: null,
        angaben: [
          offen('an', 'Stellungnahme an', 'Beim Entwurf gibt es Felder für Beginn und Ende der Frist, keines dafür, wohin man schreibt.'),
          offen('eu', 'EU‑Richtlinie beim Entwurf', 'Ein Feld dafür gibt es nur beim Gesetzblatt.'),
          offen('davor', 'Station davor', 'Die Vorlage steht beim Gesetzblatt je nach Land in anderen Feldern, für den Entwurf gibt es keines.'),
          offen('nummer', 'Verfahrensnummer', 'Eine Nummer, die vom Entwurf bis zum Gesetzblatt gleich bleibt, gibt es nicht.'),
          offen('antworten', 'Antworten auf Anregungen', 'Für die Antworten in der Vorlage gibt es kein Feld.'),
        ],
        braucht: 'eine Anweisung im eigenen Haus und den Umbau des RIS. Ausfüllen wird die Felder jede Stelle selbst.',
        wie: 'Welche Felder es sind, steht unten im Vorschlag.',
      },
      {
        key: 'adressen',
        name: 'Feste Adressen vergeben',
        struktur: null,
        angaben: [
          offen('eli', 'Für Entwürfe und Vorlagen', 'Eine feste Adresse (ELI) bekommt im RIS erst, was im Gesetzblatt steht.'),
          offen('eu-meldung', 'In den Meldungen an die EU', 'Von 140 Meldungen Österreichs zur Richtlinie (EU) 2023/2413 nennt keine die feste Adresse des Gesetzes.'),
        ],
        braucht: 'eine Anweisung im eigenen Haus. Bei den Meldungen trägt jede Stelle ihr Gesetz selbst ein.',
        wie: 'Es ist dieselbe Regel wie beim Gesetzblatt, zum Beispiel ris.bka.gv.at/eli/lgbl/SA/2025/53/20250616.',
      },
    ],
  },
  {
    name: 'Bund und Länder gemeinsam',
    dazu: `Regierungen und Parlamente, ${FUER_ALLE}`,
    zeilen: [
      {
        key: 'regel',
        name: 'Eine gemeinsame Regel',
        struktur: null,
        angaben: [
          offen('pflicht', 'Welche Angaben Pflicht sind', 'Festgelegt ist es nur für das Gesetzblatt. Auch dort verweisen die Länder auf fünf verschiedene Arten auf die Vorlage.'),
          offen('nummer', 'Wie Adresse und Verfahrensnummer lauten', 'Eine gemeinsame Regel gibt es nur für die Adressen fertiger Gesetze.'),
          offen('betreuung', 'Wer die Regel betreut', 'Wir haben niemanden gefunden, der in Österreich dafür zuständig ist.'),
        ],
        braucht: 'eine Einigung von Bund und Ländern, auch ihrer Parlamente.',
        wie: 'Eine Grundlage dafür ist unser Vorschlag unten.',
      },
    ],
  },
]

/** Who else has a box ticked, by name and in the page's order; „struktur" asks for the line's first box. */
export function visionSchonBei(dokument: string, punkt: string, ausser: VisionStelle): { key: VisionStelle; name: string }[] {
  const d = VISION_DOKUMENTE.find((x) => x.key === dokument)
  if (!d) return []
  return VISION_STELLEN.filter(({ key }) => {
    if (key === ausser) return false
    const z = zeile(key, d)
    return (punkt === 'struktur' ? z.struktur!.stand : z.angaben.find((a) => a.key === punkt)?.stand) === 'ja'
  })
}

/** Every line that can be opened, for the address (`?dokument=vorlage`). */
export const VISION_LISTENZEILEN: readonly string[] = [...VISION_DOKUMENTE.map((d) => d.key), ...VISION_GEMEINSAM.flatMap((g) => g.zeilen.map((z) => z.key))]

/** The address of one publisher's list: `/vision/aenderungen?quelle=tirol#liste`. */
export const visionListHref = (stelle: VisionStelle): string => `${VISION_CHANGES_PATH}?${VISION_SOURCE_PARAM}=${visionSourceId(stelle)}#liste`

/** The words around the list (`VisionListe`). */
export const VISION_LISTE_DE = {
  heading: 'Was erledigt ist und was noch offen ist',
  lead: 'Zuerst zählt, ob ein Dokument schon in der gemeinsamen Datenstruktur steht, dann, ob alle Angaben da sind. Solange die Datenstruktur fehlt, reicht es, wenn eine Angabe irgendwo veröffentlicht ist. Jede Zeile lässt sich öffnen.',
  wahl: 'Bund oder Land',
  legende: { ja: 'erledigt', fehlt: 'offen', gesperrt: 'nicht einsehbar, weil Programme dort nicht lesen dürfen' } satisfies Record<VisionHaken, string>,
  /** Read out before a box's name. */
  stand: { ja: 'erledigt', fehlt: 'offen', gesperrt: 'nicht einsehbar' } satisfies Record<VisionHaken, string>,
  dokument: 'Dokument',
  struktur: 'Gemeinsame Datenstruktur',
  angaben: 'Angaben darin',
  heute: 'heute',
  /** In the brackets, where there is no such document at all. */
  fehltHeute: 'fehlt heute',
  seit: 'seit',
  schonBei: 'Schon erledigt:',
  nochNiemand: 'Noch nirgends erledigt.',
  braucht: 'Was es braucht',
  wie: 'Wie es aussieht',
  /** The day the list was read, as the credit line prints it. */
  asOf: '24.12.2026',
  stand2026: 'Die Häkchen zeigen den Stand Ende 2026. Kommt eines dazu, steht dabei, seit wann.',
} as const
