/**
 * The example of `/vision`: one law from Salzburg, station by station, held
 * against the page's seven questions, today and in the goal (23.12.2026).
 *
 * EVERYTHING THAT BELONGS TO ONE LAND stands here and in
 * `visionAenderungen.ts`; the rest of the page speaks of all ten. A second
 * Land gets a pair of modules of this shape, and the page a choice between
 * them.
 *
 * THREE STATES OF AN ANSWER (`stand`): `ja`, prepared data, one structure
 * and an interface; `teils`, there, but not or only partly prepared for
 * programs (a PDF, a web page); `fehlt`. A field without `stand` does not
 * concern the station; in the goal the data say so themselves (`ziel`).
 *
 * The evidence, each field read on 23.12.2026:
 * `docs/research/vision-bestandsaufnahme.md`, „Das Beispiel".
 * `tests/vision.test.ts` holds every gap against the changes that close it.
 *
 * German copy lives here, beside the keys. Pure module.
 */
import type { VisionFrage } from './visionBestand'

/** The example's stations: the table's columns, with what each says of this law. */
export const VISION_BEISPIEL_STATIONEN = [
  { key: 'eu', name: 'EU-Richtlinie', kurz: 'EU', dazu: '2023/2413', manchmal: true },
  { key: 'entwurf', name: 'Entwurf', dazu: 'ab 25.03.2025' },
  { key: 'begutachtung', name: 'Begut\u00ADachtung', dazu: '6 veröffentlichte Stellungnahmen' },
  { key: 'vorlage', name: 'Regierungs\u00ADvorlage', kurz: 'Vorlage', dazu: 'Nr. 444' },
  { key: 'landtag', name: 'Landtag', dazu: '04.06.2025, einstimmig' },
  { key: 'gesetzblatt', name: 'Landes\u00ADgesetzblatt', kurz: 'Gesetz\u00ADblatt', dazu: 'LGBl. Nr. 53/2025' },
] as const
export type VisionBeispielStation = (typeof VISION_BEISPIEL_STATIONEN)[number]['key']

export interface VisionBeispielFeld {
  /** Absent where the question does not concern the station. */
  stand?: 'ja' | 'teils' | 'fehlt'
  heute?: string
  ziel: string
  /** The state in words where the table's own would not fit. */
  form?: string
}

export const VISION_BEISPIEL: Readonly<Record<VisionFrage, Readonly<Record<VisionBeispielStation, VisionBeispielFeld>>>> = {
  dokumente: {
    eu: { stand: 'ja', heute: 'feste Adresse bei EUR-Lex', ziel: 'feste Adresse' },
    entwurf: { stand: 'teils', heute: 'Datei auf der Website des Landes', ziel: 'eigene feste Adresse im RIS' },
    begutachtung: { ziel: '„hier kein eigenes Dokument“' },
    vorlage: { stand: 'teils', heute: 'Seite im Register des Landtags, mit Text und PDF', ziel: 'eigene feste Adresse im RIS' },
    landtag: { stand: 'teils', heute: 'Ausschussbericht im Register des Landtags; der Beschluss hat kein eigenes Dokument', ziel: 'eigene feste Adresse für Ausschussbericht, Beschluss und Protokoll' },
    gesetzblatt: { stand: 'ja', heute: 'feste Adresse im RIS', ziel: 'feste Adresse' },
  },
  auffindbar: {
    eu: { stand: 'ja', heute: 'im Amtsblatt bei EUR-Lex', ziel: 'dauerhaft, unter derselben Adresse' },
    entwurf: { stand: 'teils', heute: 'alle Entwürfe seit 2004 auf der Website des Landes', ziel: 'dauerhaft, unter derselben Adresse' },
    begutachtung: { stand: 'teils', heute: 'die Stellungnahmen bleiben beim Entwurf; von der Frist zeigt das Land später nur noch den Beginn', ziel: 'Frist und Stellungnahmen bleiben dauerhaft' },
    vorlage: { stand: 'teils', heute: 'alle Vorlagen seit Mai 1994 im Register des Landtags', ziel: 'dauerhaft, unter derselben Adresse' },
    landtag: { stand: 'teils', heute: 'Ausschussberichte und Protokolle seit Mai 1994 im Register des Landtags', ziel: 'dauerhaft, unter derselben Adresse' },
    gesetzblatt: { stand: 'ja', heute: 'amtliche Fassung im RIS', ziel: 'dauerhaft, unter derselben Adresse' },
  },
  ereignis: {
    eu: { stand: 'ja', heute: 'das Verfahren bei EUR-Lex', ziel: 'Verfahren als Daten' },
    entwurf: { stand: 'teils', heute: 'Titel und Beginn in der Liste des Landes', ziel: 'Ereignis, Institution und Tag als Daten' },
    begutachtung: { stand: 'teils', heute: 'Beginn und Ende der Frist, das Ende nur, solange sie läuft', ziel: 'Beginn und Ende der Frist als Daten, dauerhaft' },
    vorlage: { stand: 'teils', heute: 'Eintrag im Register des Landtags mit dem Tag des Beschlusses; der Tag des Einlangens fehlt', ziel: 'Ereignis, Institution und Tag als Daten' },
    landtag: { stand: 'teils', heute: 'Abstimmung im Text des Ausschussberichts', ziel: 'Abstimmung als Daten' },
    gesetzblatt: { stand: 'ja', heute: 'Nummer und Tag im RIS', ziel: 'Nummer und Tag als Daten' },
  },
  text: {
    eu: { stand: 'ja', heute: 'gegliederter Text bei EUR-Lex', ziel: 'jeder Artikel als Daten' },
    entwurf: { stand: 'teils', heute: 'PDF, dazu eine Textgegenüberstellung als PDF', ziel: 'jeder Paragraph als Daten im RIS' },
    begutachtung: { ziel: '„hier kein eigener Gesetzestext“' },
    vorlage: { stand: 'teils', heute: 'Text im Register des Landtags und als PDF, nicht nach Paragraphen gegliedert', ziel: 'jeder Paragraph als Daten im RIS' },
    landtag: { stand: 'fehlt', heute: 'der Ausschussbericht nennt nur seine Änderung, einen neuen § 48b; den ganzen beschlossenen Text zeigt erst das Landesgesetzblatt', ziel: 'der beschlossene Text als Daten im Register des Landtags' },
    gesetzblatt: { stand: 'ja', heute: 'Text im RIS, jeder Paragraph einzeln', ziel: 'jeder Paragraph als Daten' },
  },
  zusammenhang: {
    eu: { stand: 'ja', heute: 'EUR-Lex verweist auf die Richtlinie, die sie ändert', ziel: 'Verweis auf die Richtlinie, die sie ändert' },
    entwurf: { stand: 'teils', heute: 'nennt die Richtlinie im Text, ohne Verweis auf ihre Adresse', ziel: 'Verweis auf die feste Adresse der Richtlinie' },
    begutachtung: { stand: 'teils', heute: 'die Stellungnahmen stehen beim Entwurf', ziel: 'Verweis auf den Entwurf' },
    vorlage: { stand: 'fehlt', heute: 'kein Verweis auf den Entwurf; einzelne andere Vorlagen haben ihn', ziel: 'Verweis auf den Entwurf und seine Stellungnahmen' },
    landtag: { stand: 'teils', heute: 'Vorlage und Ausschussbericht verweisen im Register des Landtags aufeinander', ziel: 'Verweis auf die Vorlage' },
    gesetzblatt: { stand: 'teils', heute: 'das RIS verweist auf Vorlage und Ausschussbericht, nicht auf den Entwurf und nicht auf die Richtlinie; das Feld dafür gibt es', ziel: 'Verweis auf jede Station davor und auf die Richtlinie', form: 'nur zum Teil aufbereitet' },
  },
  mitreden: {
    eu: { stand: 'teils', heute: 'Rückmeldungen auf dem Portal der Kommission', ziel: 'Frist, Adresse und Rückmeldungen als Daten' },
    entwurf: { ziel: '„hier nicht, erst in der Begutachtung“' },
    begutachtung: { stand: 'teils', heute: 'Frist und E-Mail-Adresse auf der Website des Landes, die Stellungnahmen als Dateien', ziel: 'Frist, Adresse und Liste der Stellungnahmen als Daten' },
    vorlage: { stand: 'teils', heute: '„Ergebnis des Begutachtungsverfahrens“ als Fließtext', ziel: 'was aus jeder Anregung wurde und warum, als Daten' },
    landtag: { stand: 'fehlt', heute: 'keine Stellungnahme zur Vorlage vorgesehen, nur eine Eingabe an den Landtag, die ein Mitglied des Landtags oder der Landesregierung unterstützen muss; beim Eintrag steht dazu nichts', ziel: 'ob und bis wann, als Daten' },
    gesetzblatt: { ziel: '„hier nicht mehr“' },
  },
  lizenz: {
    eu: { stand: 'ja', heute: 'frei wiederverwendbar, so der Eintrag auf data.europa.eu', ziel: 'Lizenz bei den Daten' },
    entwurf: { stand: 'fehlt', heute: 'nicht angegeben; ein Landesgesetz erlaubt die Weiterverwendung grundsätzlich, auf der Seite steht nur ein allgemeiner Hinweis auf das Urheberrecht', ziel: 'Lizenz bei den Daten' },
    begutachtung: { stand: 'fehlt', heute: 'nicht angegeben; Stellungnahmen gehören denen, die sie schreiben', ziel: 'Lizenz bei den Daten, bei Stellungnahmen, soweit zugestimmt wurde' },
    vorlage: { stand: 'fehlt', heute: 'nicht angegeben; ein Landesgesetz erlaubt die Weiterverwendung grundsätzlich', ziel: 'Lizenz bei den Daten' },
    landtag: { stand: 'fehlt', heute: 'nicht angegeben', ziel: 'Lizenz bei den Daten' },
    gesetzblatt: { stand: 'ja', heute: 'CC BY 4.0, so der Eintrag auf data.gv.at', ziel: 'Lizenz bei den Daten' },
  },
}

/** A field of the example's table, as the changes name it: „zusammenhang:vorlage". */
export type VisionFeld = `${VisionFrage}:${VisionBeispielStation}`

/** The fields with a gap today, in the table's order: what a change has to close. */
export const VISION_BEISPIEL_LUECKEN: readonly VisionFeld[] = (Object.keys(VISION_BEISPIEL) as VisionFrage[]).flatMap((frage) =>
  VISION_BEISPIEL_STATIONEN.flatMap(({ key }): VisionFeld[] => {
    const { stand } = VISION_BEISPIEL[frage][key]
    return stand === 'teils' || stand === 'fehlt' ? [`${frage}:${key}`] : []
  }))

/** Around the example's table: the law, the facts, and what became of the Stellungnahmen. */
export const VISION_BEISPIEL_DE = {
  land: 'Salzburg',
  heading: 'Ein Gesetz aus Salzburg, Station für Station',
  einstieg: [
    'Im März 2025 veröffentlicht das Land Salzburg einen Entwurf für ein Gesetz. Es geht darum, wie schnell Anlagen für erneuerbare Energie genehmigt werden. Wer will, kann schriftlich dazu Stellung nehmen. Sechs dieser Stellungnahmen sind veröffentlicht, im Juni steht das Gesetz im Landesgesetzblatt.',
    'Was wurde aus den Stellungnahmen? Das Land hat es aufgeschrieben. Nur findet man vom Entwurf aus nicht dorthin.',
    'Das Gesetz heißt „1. Salzburger Erneuerbaren Ausbaugesetz“. Es setzt EU-Richtlinien zu erneuerbarer Energie und Energieeffizienz um, darunter die Richtlinie (EU) 2023/2413.',
  ],
  tabelle: 'In welcher Form?',
  erklaerung: 'Aufbereitet heißt: Die Angaben sind immer gleich aufgebaut, und Programme rufen sie über eine Schnittstelle direkt ab. Aus einem PDF oder einer Website muss man sie erst herauslesen. Jedes Zeichen lässt sich öffnen und zeigt heute, das Ziel und wer es ändern kann.',
  fakten: 'Begutachtung ab 25.03.2025, das Ende zeigt das Land nicht mehr. Sechs veröffentlichte Stellungnahmen. Regierungsvorlage Nr. 444, vom Landtag am 04.06.2025 einstimmig beschlossen, LGBl. Nr. 53/2025 vom 16.06.2025.',
  notiz: {
    heute: 'Voll ist heute nur, was bei der EU und im RIS liegt, dem Rechtsinformationssystem des Bundes. Dazwischen steht fast alles in PDFs oder auf den Websites von Land und Landtag.',
    ziel: 'Im Ziel beantwortet jede Station alle sieben Fragen als Daten und sagt auch ausdrücklich, wenn es etwas nicht gibt. Vom Entwurf bis zum Gesetz nennen alle dieselbe Nummer des Verfahrens. Für ihre Daten bleibt jede Stelle selbst zuständig.',
  },
  /** What became of the Stellungnahmen: the Vorlage's own words, shortened; organisations only, as the Vorlage names them. */
  antwort: {
    heading: 'Was wurde aus den Stellungnahmen?',
    text: 'Die Antwort steht in der Regierungsvorlage, auf den Seiten 10 und 11. Das Land geht dort auf vier der sechs ein und begründet, warum es bei seinem Text bleibt. Aus jeder ein Beispiel:',
    zeilen: [
      { wer: 'Städtebund Salzburg', was: '„künstliche Wasserflächen“ definieren', dann: ['nicht möglich', ': Der Begriff ist EU-Recht, ihn legt der Gerichtshof der EU aus.'] },
      { wer: 'Landesumweltanwaltschaft', was: 'Auch die Öffentlichkeit soll eine Mediation beantragen können.', dann: ['nicht übernommen', ': Die Richtlinie lässt offen, wer sie beantragt.'] },
      { wer: 'IG Windkraft', was: 'Gebiete ausweisen, in denen schneller genehmigt wird', dann: ['angekündigt', ', für ein zweites Gesetz'] },
      { wer: 'Photovoltaic Austria', was: 'weitergehende Maßnahmen für Photovoltaik', dann: ['nicht übernommen', ': Solaranlagen sind schon in weiten Teilen genehmigungsfrei.'] },
    ],
    danach: {
      before: 'Dass es noch weiter geht, zeigt eine andere Salzburger Vorlage, ',
      link: { label: 'Nr. 467 zum Landesbedienstetengesetz', href: 'https://www.salzburg.gv.at/00201lpi/17Gesetzgebungsperiode/4Session/467.pdf' },
      after: ': Sie listet auf, welche Anregungen aufgenommen wurden und welche nicht, und nennt die Adresse der Stellungnahmen.',
    },
  },
  lueckenHeading: 'Wo der Weg dieses Gesetzes Lücken hat',
  luecken: [
    { lead: 'Vom Entwurf zur Vorlage', text: 'Einen Verweis gibt es bei diesem Gesetz nicht. Finden kann man die Vorlage über den Titel. Sicher bestätigt ist sie erst nach der Kundmachung, über das RIS.' },
    { lead: 'Der beschlossene Text', text: 'Der Bericht des Ausschusses nennt nur seine Änderung, einen neuen Paragraphen. Den ganzen Text zeigt erst das Landesgesetzblatt, zwölf Tage nach dem Beschluss.' },
    { lead: 'Die Lizenz', text: 'In Salzburg nennt eine erst das RIS. Bei Entwurf und Vorlage steht nicht, ob man sie weiterverwenden darf. Ein Landesgesetz erlaubt es grundsätzlich.' },
  ],
  gut: 'Salzburg ist dabei kein schlechtes Beispiel: Es zeigt alle Entwürfe seit 2004, veröffentlicht die Stellungnahmen, soweit es darf, und beschreibt in der Regierungsvorlage, was die Begutachtung ergab.',
} as const
