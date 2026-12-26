/**
 * What the vision's second part shows of the ten who make laws, station by
 * station (`/vision/luecken`, 24.12.2026): how many have a station in the
 * common data structure, and how many answer each question a reader has
 * there. It asks for the reader; the third part answers for the publisher
 * (maintainer). Rejected: a table of publishers by stations, with or without
 * links in the cells: each summed four to six answers up to one mark, and
 * nearly all were grey.
 *
 * EVERY ANSWER IS A BOX OF THE CHECKLIST (`visionHaekchen.ts`), state and
 * words, so the two parts cannot contradict each other, and a name leads to
 * the very line the answer stands in. The licence alone is asked once for
 * everything before the Gesetzblatt, where the checklist asks for it only at
 * what the RIS will not hold.
 *
 * WHAT IS LISTED: a question at least one of the ten leaves open. What all
 * ten publish stands under its station in a sentence (`ueberall`), held
 * against the inventory by `tests/vision.test.ts`.
 *
 * A QUESTION ASKS WHETHER THE ANSWER IS GIVEN where the thing itself could
 * be meant: „Kann man noch mitreden? 1 von 10" was read as nine that shut
 * people out. „Gesperrt" was taken for secrecy, so the lead says that people
 * can read those pages and programs cannot.
 *
 * NO RANKING. The ten stand in the page's order, the questions in the order
 * of a law's way, and none by how many answer it.
 *
 * German copy lives here, so a second language can replace it without
 * touching the page. Pure module (vitest imports it relatively).
 */
import { sourceSlug } from '#shared/utils/laender'
import { VISION_CHANGES_PATH, VISION_DOC_PARAM, VISION_SOURCE_PARAM, visionZeileId, type VisionStelle } from '#shared/utils/visionAddress'
import { VISION_BESTAND, VISION_STELLEN, type VisionAntwort } from './visionBestand'
import { VISION_LISTE_DE, visionListe, visionZeichen, type VisionDokument, type VisionZeichen } from './visionHaekchen'

/** `box`: the document and the entry of the checklist that answer it; none for the licence. */
export interface VisionStationsfrage { key: string; frage: string; box?: readonly [VisionDokument, string] }
export interface VisionStationsgruppe {
  key: string
  name: string
  /** Who is responsible, or what counts here. */
  wer: string
  fragen: readonly VisionStationsfrage[]
  /** What all ten publish, read on after `VISION_STATIONEN_DE.ueberall`. */
  ueberall?: string
}

export const VISION_STATIONSFRAGEN: readonly VisionStationsgruppe[] = [
  {
    key: 'entwurf',
    name: 'Entwurf und Begutachtung',
    wer: 'Zuständig ist die Landesregierung, beim Bund das Ministerium und für die Stellungnahmen das Parlament.',
    fragen: [
      { key: 'beginn', frage: 'Wann beginnt die Frist?', box: ['entwurf', 'beginn'] },
      { key: 'bleibt', frage: 'Bleiben Entwurf und Frist auffindbar?', box: ['entwurf', 'bleibt'] },
      { key: 'stellungnahmen', frage: 'Führt der Entwurf zu den Stellungnahmen?', box: ['stellungnahmen', 'beim-entwurf'] },
    ],
    ueberall: 'der Text, das Ende der Frist, solange sie läuft, und wohin man schreibt.',
  },
  {
    key: 'vorlage',
    name: 'Regierungsvorlage',
    wer: 'Der Entwurf, wie ihn die Regierung nach der Begutachtung an Landtag oder Parlament schickt. Zuständig ist die Landesregierung, beim Bund die Bundesregierung.',
    fragen: [
      { key: 'entwurf', frage: 'Aus welchem Entwurf ist sie entstanden?', box: ['vorlage', 'entwurf'] },
      { key: 'ergebnis', frage: 'Was kam bei der Begutachtung heraus?', box: ['vorlage', 'ergebnis'] },
      { key: 'antwort', frage: 'Antwortet sie auf jede Stellungnahme?', box: ['vorlage', 'antwort'] },
    ],
    ueberall: 'der Text.',
  },
  {
    key: 'parlament',
    name: 'Landtag und Parlament',
    wer: 'Zuständig ist der Landtag, beim Bund das Parlament. Ob man noch mitreden kann, ist auch mit einem Nein beantwortet. Es muss nur dabeistehen.',
    fragen: [
      { key: 'eingang', frage: 'Wann ist die Vorlage eingelangt?', box: ['verfahren', 'eingang'] },
      { key: 'mitreden', frage: 'Steht dabei, ob man noch mitreden kann?', box: ['verfahren', 'mitreden'] },
      { key: 'bericht', frage: 'Gibt es Ausschussbericht und Protokoll?', box: ['verfahren', 'bericht'] },
      { key: 'abstimmung', frage: 'Wer hat wie gestimmt?', box: ['verfahren', 'abstimmung'] },
      { key: 'beschluss', frage: 'Welcher Text wurde beschlossen?', box: ['beschluss', 'text'] },
    ],
    ueberall: 'mit welcher Vorlage oder welchem Gesetz der Beschluss zusammenhängt.',
  },
  {
    key: 'gesetzblatt',
    name: 'Gesetzblatt',
    wer: 'Zuständig ist im Land die Landeshauptfrau oder der Landeshauptmann, beim Bund der Bundeskanzler. Das Gesetzblatt steht bei allen zehn im RIS. Darum zählt hier, ob die Antwort dort in einem eigenen Feld steht und nicht nur im Text.',
    fragen: [
      { key: 'vorlage', frage: 'Führt das Gesetz zu seiner Vorlage?', box: ['gesetzblatt', 'vorlage'] },
      { key: 'eu', frage: 'Welche EU‑Richtlinie setzt es um?', box: ['gesetzblatt', 'eu'] },
    ],
  },
  {
    key: 'lizenz',
    name: 'Alle Stationen vor dem Gesetzblatt',
    wer: 'Zuständig sind Regierung und Parlament, jeweils für die eigenen Dokumente.',
    fragen: [{ key: 'lizenz', frage: 'Darf man alles davon weiterverwenden?' }],
  },
]

/** One of the ten on a question: its name leads to the line of its checklist that says the same. */
export interface VisionStellenantwort { key: VisionStelle; name: string; stand: VisionAntwort; worte: string; href: string }

const zeile = (stelle: VisionStelle, dokument: VisionDokument) => visionListe(stelle).flatMap((g) => g.zeilen).find((z) => z.key === dokument)!
/** The address of one line of a publisher's checklist, opened and in view. */
const zeileHref = (stelle: VisionStelle, dokument: VisionDokument) =>
  `${VISION_CHANGES_PATH}?${VISION_SOURCE_PARAM}=${sourceSlug(stelle)}&${VISION_DOC_PARAM}=${dokument}#${visionZeileId(dokument)}`

/** What each of the ten says to a question, in the page's order. */
export function visionZuFrage({ box }: VisionStationsfrage): VisionStellenantwort[] {
  return VISION_STELLEN.map(({ key, name }) => {
    if (!box) {
      const [stand, worte] = VISION_BESTAND[key].lizenz
      // Without a box of its own: the Stellungnahmen, whose licence is missing at all ten.
      return { key, name, stand, worte, href: zeileHref(key, 'stellungnahmen') }
    }
    const [dokument, punkt] = box
    const angabe = zeile(key, dokument).angaben.find((a) => a.key === punkt)!
    return { key, name, stand: angabe.stand, worte: angabe.worte, href: zeileHref(key, dokument) }
  })
}

/** The same with those together who say it in the same words, and the words once; each group where its first stands. */
export function visionGleicheAntworten(antworten: readonly VisionStellenantwort[]): { stand: VisionAntwort; worte: string; stellen: VisionStellenantwort[] }[] {
  const gruppen: { stand: VisionAntwort; worte: string; stellen: VisionStellenantwort[] }[] = []
  for (const a of antworten) {
    const gleiche = gruppen.find((g) => g.stand === a.stand && g.worte === a.worte)
    if (gleiche) gleiche.stellen.push(a)
    else gruppen.push({ stand: a.stand, worte: a.worte, stellen: [a] })
  }
  return gruppen
}

/** The stations of the figure, each with the documents that all have to be in the common data structure. */
const STRUKTUR: readonly { name: string; dokumente: readonly VisionDokument[] }[] = [
  { name: 'Entwurf', dokumente: ['entwurf'] },
  { name: 'Stellungnahmen', dokumente: ['stellungnahmen'] },
  { name: 'Regierungsvorlage', dokumente: ['vorlage'] },
  { name: 'Landtag und Parlament', dokumente: ['antrag', 'verfahren', 'beschluss'] },
  { name: 'Gesetzblatt', dokumente: ['gesetzblatt'] },
]
/** One mark for a station's documents: there when all are, waiting when nothing that is missing can be begun alone. */
function strukturzeichen(stelle: VisionStelle, dokumente: readonly VisionDokument[]): VisionZeichen {
  const offen = dokumente.map((d) => visionZeichen(zeile(stelle, d).struktur!)).filter((z) => z !== 'ja')
  if (!offen.length) return 'ja'
  return offen.every((z) => z === 'wartet') ? 'wartet' : 'fehlt'
}
/** Per station the ten marks, and whose the full ones are in words. */
export const visionStrukturzeilen = (): { name: string; wer: string; marks: VisionZeichen[] }[] => STRUKTUR.map(({ name, dokumente }) => {
  const marks = VISION_STELLEN.map(({ key }) => strukturzeichen(key, dokumente))
  const drin = VISION_STELLEN.filter((_, i) => marks[i] === 'ja')
  const wer = drin.length === VISION_STELLEN.length ? 'alle zehn' : drin.length ? `nur ${drin.map((s) => (s.key === 'bund' ? 'der Bund' : s.name)).join(', ')}` : 'noch niemand'
  return { name, wer, marks }
})
/** The marks of that figure in words. */
export const VISION_STRUKTUR_LEGENDE: readonly { mark: VisionZeichen; label: string }[] = [
  { mark: 'ja', label: 'im RIS, im selben Format' },
  { mark: 'wartet', label: VISION_LISTE_DE.legende.wartet },
]

export const VISION_STATIONEN_DE = {
  heading: 'Welche Antworten heute fehlen',
  lead: [
    'Hier sind die sieben Fragen je Station genauer gestellt, beim Entwurf etwa: Wann beginnt die Frist? Es zählt, ob die Antwort irgendwo steht, auf einer Website, in einem PDF oder anders. Fehlt sie nur in einem einzelnen Fall, gilt sie als gegeben, und der Fall steht dabei. Unter jeder Frage führen die Namen zu dem, was die Stelle noch braucht.',
    'Das Register des Tiroler Landtags und die Website des Landes Kärnten sind für Programme gesperrt: Menschen können sie lesen, Programme nicht. Der Monitor ist ein Programm, darum kennen wir dort nicht jede Antwort.',
  ],
  /** „beantwortet“ is this part's own; the others are the checklist's words. No „wartet": that is about a structure, and here only entries are asked. */
  legende: { ja: 'beantwortet', fehlt: VISION_LISTE_DE.legende.fehlt, gesperrt: VISION_LISTE_DE.legende.gesperrt } satisfies Record<VisionAntwort, string>,
  kopf: { frage: 'Frage', zahl: 'Beantwortet' },
  ueberall: 'Überall schon veröffentlicht:',
  /** „4 von 10, 1 gesperrt", in its two parts: a screen reader hears „beantwortet" after the first. */
  zahl: (antworten: readonly { stand: VisionAntwort }[]): { ja: string; gesperrt: string } => {
    const mit = (stand: VisionAntwort) => antworten.filter((a) => a.stand === stand).length
    return { ja: `${mit('ja')} von ${antworten.length}`, gesperrt: mit('gesperrt') ? `, ${mit('gesperrt')}\u00a0gesperrt` : '' }
  },
  /** The day the inventory was read, as the credit line prints it. */
  asOf: '26.12.2026',
} as const
