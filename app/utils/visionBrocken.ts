/**
 * What brings the most (`/vision/aenderungen#prioritaet`, 24.12.2026): the
 * few things most of the empty boxes hang on, counted over the ten lists
 * (`visionHaekchen.ts`). The lists say it per publisher and per document, and
 * nobody could see from them that two decisions and four habits carry most of
 * it (maintainer: show which are the biggest pieces of work).
 *
 * IT ORDERS WORK, NEVER PUBLISHERS (`docs/decisions/framing.md`, „One place
 * states a goal"): no row says who has how many. In two groups, because that is what
 * a reader has to know first: what takes an agreement, and what each can do on
 * its own. Within a group by how many boxes it would fill.
 *
 * THE FIGURES ARE COUNTED, the words are ours; `tests/vision.test.ts` holds
 * the order against the figures, and that no box is counted twice.
 *
 * German copy lives here, so a second language can replace it without
 * touching the page. Pure module.
 */
import { VISION_STELLEN } from './visionBestand'
import { visionAllein, visionListe, type VisionListenpunkt, type VisionWartetAuf } from './visionHaekchen'

/** A box of one of the ten lists, with the document it stands at. */
type Box = Pick<VisionListenpunkt, 'key' | 'stand' | 'wartetAuf'> & { dokument: string }
const leere = (): Box[] => VISION_STELLEN.flatMap((s) => visionListe(s.key)).flatMap((g) => g.zeilen).flatMap((z) =>
  [...(z.struktur ? [{ key: 'struktur', ...z.struktur }] : []), ...z.angaben].filter((p) => p.stand !== 'ja').map(({ key, stand, wartetAuf }) => ({ key, stand, wartetAuf, dokument: z.key })))

interface BrockenDef {
  key: string
  name: string
  text: string
  wer: string
  /** The line of „Einmal für alle zehn" that says more. */
  zeile?: VisionWartetAuf
  gehoert: (box: Box) => boolean
}
const fehlt = (...boxen: readonly string[]) => (b: Box) => b.stand === 'fehlt' && visionAllein(b) && boxen.includes(`${b.dokument}.${b.key}`)

const GRUPPEN: readonly { name: string; brocken: readonly BrockenDef[] }[] = [
  {
    name: 'Das geht nur gemeinsam',
    brocken: [
      {
        key: 'ris',
        name: 'Das RIS für den ganzen Weg öffnen',
        text: 'Dann stehen auch Entwürfe, Regierungsvorlagen, Anträge und beschlossene Texte aller zehn an einem Ort, wie heute die Gesetzblätter.',
        wer: 'Bundeskanzleramt, mit einer Vereinbarung je Land',
        zeile: 'ris',
        gehoert: (b) => b.wartetAuf === 'ris',
      },
      {
        key: 'regel',
        name: 'Eine gemeinsame Regel',
        text: 'Sie legt fest, welche Angaben zu den Stellungnahmen und zum Weg durch Parlament und Landtag gehören und welche Nummer ein Gesetz vom Entwurf bis zum Gesetzblatt trägt.',
        wer: 'Bund und Länder, Regierungen und Parlamente',
        zeile: 'regel',
        gehoert: (b) => b.wartetAuf === 'regel',
      },
    ],
  },
  {
    name: 'Das kann jede Stelle für sich',
    brocken: [
      {
        key: 'lizenz',
        name: 'Eine Lizenz angeben',
        text: 'Für die eigenen Dokumente genügt ein Satz, dass man sie weiterverwenden darf. Bei Stellungnahmen fragt man beim Einreichen danach.',
        wer: 'Regierungen und Parlamente',
        gehoert: (b) => b.stand === 'fehlt' && b.key === 'lizenz',
      },
      {
        key: 'programme',
        name: 'Programme lesen lassen',
        text: 'Was für Programme gesperrt ist, findet nur, wer jede Seite selbst aufruft. Es genügt, das Lesen zu erlauben.',
        wer: 'Landtag in Tirol und Land Kärnten',
        gehoert: (b) => b.stand === 'gesperrt',
      },
      {
        key: 'verweise',
        name: 'Von einer Station zur anderen verweisen',
        text: 'Vom Gesetz zur Vorlage und zur EU‑Richtlinie, von der Vorlage zum Entwurf, vom Entwurf zu den Stellungnahmen.',
        wer: 'Regierungen',
        gehoert: fehlt('gesetzblatt.vorlage', 'gesetzblatt.eu', 'vorlage.entwurf', 'entwurf.eu', 'stellungnahmen.beim-entwurf'),
      },
      {
        key: 'antworten',
        name: 'Sagen, was aus den Stellungnahmen wurde',
        text: 'Ein Abschnitt in jeder Vorlage fasst zusammen, was sich nach der Begutachtung geändert hat. Eine Liste daneben antwortet auf jede Stellungnahme. Diese Arbeit kommt mit jeder Vorlage wieder.',
        wer: 'Regierungen',
        gehoert: fehlt('vorlage.ergebnis', 'vorlage.antwort'),
      },
    ],
  },
]

export interface VisionBrocken { key: string; name: string; text: string; wer: string; zeile?: VisionWartetAuf; zahl: number }
/** The rows with their figures, and how many of all empty boxes they cover. */
export function visionBrocken(): { gruppen: { name: string; brocken: VisionBrocken[] }[]; leer: number; davon: number } {
  const boxen = leere()
  const gruppen = GRUPPEN.map((g) => ({
    name: g.name,
    brocken: g.brocken.map(({ gehoert, ...b }) => ({ ...b, zahl: boxen.filter(gehoert).length })),
  }))
  return { gruppen, leer: boxen.length, davon: boxen.filter((b) => GRUPPEN.some((g) => g.brocken.some((x) => x.gehoert(b)))).length }
}

export const VISION_BROCKEN_DE = {
  heading: 'Was am meisten bringt',
  /**
   * It opens the page, before anybody has seen a box: so what was looked at
   * and what counts as a „Lücke" come first, and no „Kästchen" and no
   * „Häkchen" (maintainer, 24.12.2026). The three kinds are the boxes' three
   * signs without a tick.
   *
   * ONE EXAMPLE EXPLAINS THE FIGURE, no sentence about figures: „Drei von
   * vier Lücken hängen an sechs Dingen. … Die Zahl sagt, um wie viele Lücken
   * es geht." was hard to grasp (maintainer, the same day). Its 46 and „die
   * meisten" are held against the count by `tests/vision.test.ts`.
   */
  lead: [
    'Wir haben beim Bund und in allen neun Ländern nachgesehen, was man zu einem Gesetz findet: den Entwurf, die Frist, die Stellungnahmen, das Ergebnis der Abstimmung, das fertige Gesetz. Vieles gibt es schon. Manches fehlt, manches ist für Programme gesperrt, und manches veröffentlicht jede Stelle anders. Das alles zählen wir als Lücke.',
    'Die meisten Lücken lassen sich mit sechs Änderungen schließen. Ein Beispiel: Bei vielen Dokumenten steht nicht dabei, ob man sie weiterverwenden darf. Das sind 46 Lücken, und für die meisten davon genügt ein Satz.',
    'Zwei der sechs Änderungen brauchen eine Einigung zwischen Bund und Ländern. Die anderen vier kann jede Regierung und jedes Parlament selbst angehen, ohne zu warten.',
  ],
  /** Under a row's figure. */
  luecken: 'Lücken',
  wer: 'Wer',
} as const
