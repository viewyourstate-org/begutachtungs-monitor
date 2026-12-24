/**
 * Our proposal for the common data structure (`/vision/aenderungen#vorschlag`,
 * 24.12.2026): which entries every document of a law's way holds, and which
 * each kind adds. The checklist (`visionHaekchen.ts`) is held against it.
 *
 * NO NEW STANDARD. It takes the fields the RIS has and adds what is
 * missing; how each maps to ELI and ELI‑DL, the example filled in and what
 * is still open stand in `docs/research/vision-datenstruktur.md`. It is a
 * proposal of the monitor's, and the page says that nobody decided it.
 *
 * AN ENTRY STANDS ONCE. The EU's directive is named at the draft and in the
 * Gesetzblatt, not at the Vorlage between them, which refers to the draft:
 * the page promises that everything is entered only once.
 *
 * German copy lives here, so a second language can replace it without
 * touching the page. Pure module.
 */

/** What an answer to a suggestion can say, in a sentence. As in Croatia and Estonia (`docs/research/mitreden-formate-europa.md`). */
export const VISION_ANTWORT_STUFEN = ['gefolgt', 'teilweise gefolgt', 'nicht gefolgt', 'zur Kenntnis genommen'] as const
const STUFEN_DE = `${VISION_ANTWORT_STUFEN.slice(0, -1).join(', ')} oder ${VISION_ANTWORT_STUFEN.at(-1)}`

/** `imRis`: where the RIS has no such field today: for no document, or for the Gesetzblatt alone. Said only of what belongs into the RIS. */
export interface VisionFeldVorschlag { name: string; text: string; imRis?: 'neu' | 'gesetzblatt' }
export interface VisionDokumentVorschlag {
  key: string
  name: string
  /** By the name the checklist's first box has. */
  struktur?: string
  felder: readonly VisionFeldVorschlag[]
  /** What the head's entries mean here, and entries only where there is something to enter. */
  dazu?: string
}

export const VISION_VORSCHLAG: readonly VisionDokumentVorschlag[] = [
  {
    key: 'kopf',
    name: 'Jedes Dokument',
    felder: [
      { name: 'Adresse', text: 'die feste Adresse (ELI), sie gilt auch in zehn Jahren noch', imRis: 'gesetzblatt' },
      { name: 'Verfahrensnummer', text: 'dieselbe auf allen Stationen, vergeben von der ersten, zum Beispiel entwurf/SA/2025/12. Werden zwei Entwürfe zusammengelegt, stehen beide Nummern da', imRis: 'neu' },
      { name: 'Station davor', text: 'die Adresse des Dokuments, auf das dieses folgt, bei der Vorlage also des Entwurfs. Es können mehrere sein', imRis: 'gesetzblatt' },
      { name: 'Titel', text: 'der volle Titel' },
      { name: 'Stelle', text: 'wer es veröffentlicht, mit Land oder Bund' },
      { name: 'Tag', text: 'wann die Station beginnt: Versand, Beschluss der Regierung, Eingang, Beschluss oder Kundmachung' },
      { name: 'Lizenz', text: 'ob man es weiterverwenden darf, am einfachsten CC BY 4.0, einmal für alle Dokumente oder bei jedem eigens' },
    ],
  },
  {
    key: 'entwurf',
    name: 'Entwurf mit Frist',
    struktur: 'RIS‑Format',
    felder: [
      { name: 'Text', text: 'in Paragraphen gegliedert' },
      { name: 'Beginn der Frist', text: 'ein Tag' },
      { name: 'Ende der Frist', text: 'ein Tag, der auch danach stehen bleibt' },
      { name: 'Stellungnahme an', text: 'das Formular oder die Adresse, an die man schreibt', imRis: 'neu' },
      { name: 'EU‑Richtlinie', text: 'die Nummer der Richtlinie, die der Entwurf umsetzt, zum Beispiel 32023L2413', imRis: 'gesetzblatt' },
    ],
    dazu: 'Die Erläuterungen sind ein eigenes Dokument daneben, wie heute beim Bund.',
  },
  {
    key: 'stellungnahmen',
    name: 'Stellungnahme',
    struktur: 'gemeinsame Felder',
    felder: [
      { name: 'Von', text: 'Organisation oder Privatperson' },
      { name: 'Veröffentlichung', text: 'mit Namen, ohne Namen oder nicht öffentlich' },
    ],
    dazu: '„Station davor“ ist hier der Entwurf. Wenn es sie gibt, kommen Name, Text und der Paragraph dazu, um den es geht. Privatpersonen werden gezählt und nicht genannt, außer sie willigen ein. Wer die Einwilligung zurücknimmt, wird nicht mehr genannt, nur noch gezählt.',
  },
  {
    key: 'vorlage',
    name: 'Regierungsvorlage',
    struktur: 'RIS‑Format',
    felder: [
      { name: 'Text', text: 'in Paragraphen gegliedert' },
      { name: 'Ergebnis der Begutachtung', text: 'in ein paar Sätzen, was sich danach geändert hat und was nicht' },
      { name: 'Antworten', text: `je Anregung: der Wunsch in einem Satz, aus welchen Stellungnahmen er kommt, ob ihm gefolgt wurde (${STUFEN_DE}) und warum`, imRis: 'neu' },
    ],
    dazu: 'Die Antworten stehen in einer eigenen Datei neben der Vorlage. Gab es keinen Entwurf, steht die EU‑Richtlinie hier.',
  },
  {
    key: 'antrag',
    name: 'Antrag von Abgeordneten',
    struktur: 'RIS‑Format',
    felder: [
      { name: 'Text', text: 'in Paragraphen gegliedert' },
      { name: 'Klubs', text: 'welche Klubs ihn einbringen', imRis: 'neu' },
      { name: 'Stand', text: 'offen, beschlossen, abgelehnt, zurückgezogen oder mit der Gesetzgebungsperiode verfallen', imRis: 'neu' },
    ],
    dazu: 'Gemeint sind nur Anträge mit einem Gesetzestext, keine Aufforderungen an die Regierung. Gab es keinen Entwurf, steht die EU‑Richtlinie hier. Gab es eine Begutachtung, kommen die Antworten dazu.',
  },
  {
    key: 'verfahren',
    name: 'Verfahren',
    struktur: 'ELI‑DL',
    felder: [
      { name: 'Abstimmungen', text: 'je Abstimmung der Tag, wo sie war (Ausschuss, Nationalrat, Bundesrat oder Landtag), das Ergebnis und wie jeder Klub gestimmt hat' },
      { name: 'Mitreden', text: 'ob man sich noch äußern kann, bis wann und wo' },
    ],
    dazu: '„Tag“ ist hier der Eingang, „Station davor“ die Vorlage oder der Antrag. Ausschussbericht und Protokoll kommen mit ihrer Adresse dazu, sobald es sie gibt.',
  },
  {
    key: 'beschluss',
    name: 'Beschlossener Text',
    struktur: 'RIS‑Format',
    felder: [{ name: 'Text', text: 'in Paragraphen gegliedert, mit allen Änderungen, die beschlossen wurden' }],
  },
  {
    key: 'gesetzblatt',
    name: 'Gesetzblatt',
    struktur: 'RIS‑Format',
    felder: [
      { name: 'Text', text: 'in Paragraphen gegliedert' },
      { name: 'EU‑Richtlinie', text: 'die Nummer der Richtlinie, die das Gesetz umsetzt' },
    ],
    dazu: '„Station davor“ ist hier die Vorlage oder der Antrag, und zwar bei allen im selben Feld.',
  },
]

/** A Stellungnahme and the answer to it, as files. Everything in them is invented, and the page says so. */
const BEISPIEL = [
  {
    name: 'Eine Stellungnahme',
    datei: {
      Adresse: 'https://…/eli/stellungnahme/SA/2025/12/3',
      Verfahrensnummer: 'entwurf/SA/2025/12',
      StationDavor: 'https://…/eli/entwurf/SA/2025/12',
      Titel: 'Stellungnahme zum Entwurf eines Beispielgesetzes',
      Stelle: 'Land Salzburg',
      Tag: '2025-04-10',
      Lizenz: 'https://creativecommons.org/licenses/by/4.0/',
      Von: 'Organisation',
      Veroeffentlichung: 'mit Namen',
      Name: 'Beispielverein',
      Text: 'https://…/stellungnahme-3.pdf',
      Paragraph: '§ 15 Abs. 2',
    },
  },
  {
    name: 'Die Antwort in der Regierungsvorlage',
    datei: {
      Anregung: 'Die Frist in § 15 Abs. 2 soll sechs statt drei Monate dauern.',
      Stellungnahmen: ['https://…/eli/stellungnahme/SA/2025/12/3'],
      Ergebnis: 'teilweise gefolgt',
      Begruendung: 'Vier Monate reichen für die Prüfung.',
      Paragraph: '§ 15 Abs. 2',
    },
  },
] as const

export const VISION_VORSCHLAG_DE = {
  heading: 'Unser Vorschlag für die gemeinsame Datenstruktur',
  lead: 'Beim Gesetzblatt gibt es sie schon, für die Stationen davor noch nicht. Der Vorschlag nimmt die Felder, die das RIS schon hat, und ergänzt, was fehlt. Beschlossen hat ihn niemand, und Rückmeldungen sind willkommen.',
  pflicht: 'Jede dieser Angaben steht immer da. Gibt es etwas nicht, steht dort „keine“. Ein leeres Feld könnte sonst auch heißen, dass es jemand vergessen hat.',
  /** Under an entry's name, where the RIS lacks the field. */
  imRis: { neu: 'im RIS neu', gesetzblatt: 'im RIS nur beim Gesetzblatt' } satisfies Record<NonNullable<VisionFeldVorschlag['imRis']>, string>,
  beispiel: {
    summary: 'So sähe das als Datei aus',
    text: 'Alles darin ist erfunden.',
    dateien: BEISPIEL.map((b) => ({ name: b.name, text: JSON.stringify(b.datei, null, 2) })),
  },
} as const
