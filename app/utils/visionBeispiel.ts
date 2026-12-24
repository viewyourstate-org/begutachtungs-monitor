/**
 * The example of `/vision`: what Salzburg publishes at each station of a law,
 * held against the page's seven questions, today and in the goal
 * (23.12.2026).
 *
 * OF THE LAND'S LAWS, NOT OF ONE (maintainer, 24.12.2026): until then the
 * table followed a single law, and what one lacks by chance would have read
 * as a gap, with a change on the third part to close it. What is a gap is
 * the overview's rule (`visionBestand.ts`).
 *
 * EVERYTHING THAT BELONGS TO ONE LAND stands here and in
 * `visionAenderungen.ts`; the rest of the page speaks of all ten. A second
 * Land gets a pair of modules of this shape, and the page a choice between
 * them.
 *
 * THREE STATES OF AN ANSWER (`stand`): `ja`, in a common data
 * structure, the EU's for its acts or the RIS's for the laws of all ten;
 * `teils`, there, but outside of one (a PDF, a web page) or only partly in
 * it; `fehlt`. A field without `stand` does not
 * concern the station; in the goal the data say so themselves (`ziel`).
 *
 * The evidence: `docs/research/vision-bestandsaufnahme.md`, „Das Beispiel".
 * `tests/vision.test.ts` holds every gap against the changes that close it.
 *
 * German copy lives here, beside the keys. Pure module.
 */
import type { VisionFrage } from './visionBestand'

/** The example's stations: the table's columns. */
export const VISION_BEISPIEL_STATIONEN = [
  { key: 'eu', name: 'EU-Richtlinie', kurz: 'EU', manchmal: true },
  { key: 'entwurf', name: 'Entwurf' },
  { key: 'begutachtung', name: 'Begut\u00ADachtung' },
  { key: 'vorlage', name: 'Regierungs\u00ADvorlage', kurz: 'Vorlage' },
  { key: 'landtag', name: 'Landtag' },
  { key: 'gesetzblatt', name: 'Landes\u00ADgesetzblatt', kurz: 'Gesetz\u00ADblatt' },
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
    vorlage: { stand: 'teils', heute: 'im Register des Landtags, nach dessen Angabe alle Vorlagen seit Mai 1994', ziel: 'dauerhaft, unter derselben Adresse' },
    landtag: { stand: 'teils', heute: 'im Register des Landtags, nach dessen Angabe Ausschussberichte und Protokolle seit Mai 1994', ziel: 'dauerhaft, unter derselben Adresse' },
    gesetzblatt: { stand: 'ja', heute: 'amtliche Fassung im RIS', ziel: 'dauerhaft, unter derselben Adresse' },
  },
  ereignis: {
    eu: { stand: 'ja', heute: 'das Verfahren bei EUR-Lex', ziel: 'das Verfahren' },
    entwurf: { stand: 'teils', heute: 'Titel und Beginn in der Liste des Landes', ziel: 'Ereignis, Institution und Tag' },
    begutachtung: { stand: 'teils', heute: 'Beginn und Ende der Frist, das Ende nur, solange sie läuft', ziel: 'Beginn und Ende der Frist, dauerhaft' },
    vorlage: { stand: 'teils', heute: 'Eintrag im Register des Landtags; es nennt einen Tag, aber nicht, wofür er steht', ziel: 'Ereignis, Institution und Tag' },
    landtag: { stand: 'teils', heute: 'Abstimmung im Text des Ausschussberichts', ziel: 'das Ergebnis der Abstimmung' },
    gesetzblatt: { stand: 'ja', heute: 'Nummer und Tag im RIS', ziel: 'Nummer und Tag' },
  },
  text: {
    eu: { stand: 'ja', heute: 'gegliederter Text bei EUR-Lex', ziel: 'jeder Artikel einzeln' },
    entwurf: { stand: 'teils', heute: 'PDF, teils mit Textgegenüberstellung', ziel: 'jeder Paragraph einzeln, im RIS' },
    begutachtung: { ziel: '„hier kein eigener Gesetzestext“' },
    vorlage: { stand: 'teils', heute: 'Text im Register des Landtags und als PDF, nicht nach Paragraphen gegliedert', ziel: 'jeder Paragraph einzeln, im RIS' },
    landtag: { stand: 'fehlt', heute: 'der Ausschussbericht verweist auf den Text der Vorlage und nennt nur, was sich daran ändert; den ganzen beschlossenen Text zeigt erst das Landesgesetzblatt', ziel: 'der beschlossene Text, im Register des Landtags' },
    gesetzblatt: { stand: 'ja', heute: 'Text im RIS, jeder Paragraph einzeln', ziel: 'jeder Paragraph einzeln' },
  },
  zusammenhang: {
    eu: { stand: 'ja', heute: 'EUR-Lex verweist auf verwandte Rechtsakte, etwa auf eine Richtlinie, die sie ändert', ziel: 'Verweis auf verwandte Rechtsakte' },
    entwurf: { stand: 'teils', heute: 'ein eigener Abschnitt nennt das EU-Recht, das umgesetzt wird, ohne Verweis auf seine Adresse', ziel: 'Verweis auf die feste Adresse der Richtlinie' },
    begutachtung: { stand: 'teils', heute: 'die Stellungnahmen stehen beim Entwurf', ziel: 'Verweis auf den Entwurf' },
    vorlage: { stand: 'fehlt', heute: 'nur einzelne Vorlagen nennen die Adresse der Stellungnahmen zum Entwurf; sonst findet man die Vorlage nur über den Titel', ziel: 'Verweis auf den Entwurf und seine Stellungnahmen' },
    landtag: { stand: 'teils', heute: 'der Ausschussbericht nennt im Register des Landtags die Nummer der Vorlage', ziel: 'Verweis auf die Vorlage' },
    gesetzblatt: { stand: 'teils', heute: 'das RIS verweist auf Vorlage oder Antrag und auf den Ausschussbericht, nicht auf den Entwurf und auch nicht auf die Richtlinie, für die es ein Feld gibt', ziel: 'Verweis auf jede Station davor und auf die Richtlinie', form: 'gemeinsame Datenstruktur nur zum Teil' },
  },
  mitreden: {
    eu: { stand: 'teils', heute: 'Rückmeldungen auf dem Portal der Kommission', ziel: 'Frist, Adresse und Rückmeldungen' },
    entwurf: { ziel: '„hier nicht, erst in der Begutachtung“' },
    begutachtung: { stand: 'teils', heute: 'Frist und E-Mail-Adresse auf der Website des Landes, die Stellungnahmen als Dateien', ziel: 'Frist, Adresse und Liste der Stellungnahmen' },
    vorlage: { stand: 'teils', heute: '„Ergebnis des Begutachtungsverfahrens“ als Fließtext', ziel: 'was aus jeder Anregung wurde und warum' },
    landtag: { stand: 'fehlt', heute: 'keine Stellungnahme zur Vorlage vorgesehen, nur eine Eingabe an den Landtag, die ein Mitglied des Landtags oder der Landesregierung unterstützen muss; beim Eintrag steht dazu nichts', ziel: 'ob man hier Stellung nehmen kann und bis wann' },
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

/** Around the example's table. */
export const VISION_BEISPIEL_DE = {
  land: 'Salzburg',
  heading: 'Salzburg: Wo es schon eine gemeinsame Datenstruktur gibt',
  /** What this table asks, and why Salzburg: not because it lacks most. */
  einstieg: 'Oben zählte, ob es eine Antwort gibt. Hier zählt, ob sie einer gemeinsamen Datenstruktur folgt. Salzburg ist das Beispiel, weil dort jede Station offen zugänglich ist, nicht weil besonders viel fehlt.',
  tabelle: 'Gibt es eine gemeinsame Datenstruktur?',
  erklaerung: 'Das heißt: überall dieselben Angaben in derselben Ordnung, direkt abrufbar. Websites und PDFs baut dagegen jede Stelle anders. Auch ein Programm muss dort jede Angabe erst suchen, und dabei passieren Fehler. Ein Klick auf ein Zeichen zeigt, was es heute gibt, was das Ziel ist und wer es ändern kann.',
  notiz: {
    heute: 'An beiden Enden des Weges gibt es schon eine gemeinsame Datenstruktur: bei der EU für ihre Richtlinien und im RIS für die fertigen Gesetze. Dazwischen steht fast alles in PDFs oder auf den Websites von Land und Landtag.',
    ziel: 'Im Ziel beantworten Bund und Länder an jeder ihrer Stationen alle sieben Fragen, und alle halten sich an die gemeinsame Datenstruktur. Gibt es etwas nicht, steht auch das ausdrücklich da. Vom Entwurf bis zum Gesetz nennen alle Stationen dieselbe Nummer des Verfahrens. Für ihre Daten bleibt jede Stelle selbst zuständig.',
  },
} as const
