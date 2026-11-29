/**
 * „Daten" (29.11.2026): the pages that explain the monitor's data, behind
 * one label of the header. Until then they were reached from the footer and
 * from running text only, and `/zahlen` and `/statistik` from neither.
 *
 * A page, not a menu that opens (maintainer, 29.11.2026): the pages' names
 * do not explain themselves („Datenlage", „Genauigkeit", „Rechtslage"), so
 * each needs the question it answers, which a menu has no room for; and the
 * label stays a link like its neighbours, with a page to land on and to
 * send. `/wege` is not one of them: it shows where one can take part, not
 * what the data are, and keeps its own label. `/statistik` is, last: the
 * site's own account of what it counts about its readers.
 *
 * Copy here, not in the page, so a second language can replace it.
 * Pure module.
 */
import { GENAUIGKEIT_PATH } from './genauigkeit'
import { RECHTSLAGE_PATH } from './rechtslage'

export const DATEN_PATH = '/daten'

export interface DatenPage {
  path: string
  /** The page's own title, so the link names where it lands. */
  title: string
  /** The question the page answers, in one sentence. */
  answers: string
}

const ZAHLEN: DatenPage = {
  path: '/zahlen',
  title: 'Begutachtung in Zahlen',
  answers: 'Gab es eine Begutachtung, wie lang war die Frist, kam die Regierungsvorlage vor ihrem Ende, und sagt sie, was sie übernommen hat: gezählt für die laufende Gesetzgebungsperiode, auch je Ministerium.',
}
const STATISTIK: DatenPage = {
  path: '/statistik',
  title: 'Statistik',
  answers: 'Wie oft die Seiten des Monitors aufgerufen werden, gezählt ohne IP-Adressen, Cookies oder Kennungen.',
}
const QUELLEN: DatenPage = {
  path: '/quellen',
  title: 'Quellen & Lizenzen',
  answers: 'Aus welchen amtlichen Quellen der Monitor liest und unter welcher Lizenz jede steht.',
}
const DATENLAGE: DatenPage = {
  path: '/datenlage',
  title: 'Datenlage',
  answers: 'Was die EU, der Bund und die neun Länder zu jedem Schritt eines Entwurfs veröffentlichen, und warum etwas fehlt.',
}
const GENAUIGKEIT: DatenPage = {
  path: GENAUIGKEIT_PATH,
  title: 'Wie genau der Monitor vergleicht',
  answers: 'Wogegen der Monitor seine Textvergleiche prüft, wie oft sie stimmen und welche Fehler die Prüfungen nicht finden.',
}
const RECHTSLAGE: DatenPage = {
  path: RECHTSLAGE_PATH,
  title: 'Rechtslage',
  answers: 'Was Verfassung und Gesetz über die Begutachtung sagen, für den Bund und die neun Länder: ob es sie geben muss, wer Stellung nehmen kann und wie lang die Frist ist, soweit die Texte es regeln.',
}

/**
 * The pages under four headings (maintainer, 29.11.2026): the headings say
 * what kind of question each group answers, which a flat list of six left
 * to the titles, and those titles („Datenlage", „Rechtslage") do not explain
 * themselves. In the order a reader comes for: the figures first, the law
 * last. `/statistik` stands with `/zahlen` because both count; what they
 * count is in their lines.
 */
export const DATEN_GROUPS: readonly { id: string; heading: string; pages: readonly DatenPage[] }[] = [
  { id: 'zaehlung', heading: 'Was der Monitor zählt', pages: [ZAHLEN, STATISTIK] },
  { id: 'herkunft', heading: 'Woher die Angaben kommen', pages: [QUELLEN, DATENLAGE] },
  { id: 'genauigkeit', heading: 'Wie verlässlich sie sind', pages: [GENAUIGKEIT] },
  { id: 'recht', heading: 'Was das Recht vorschreibt', pages: [RECHTSLAGE] },
]

/** Every page the header's „Daten" leads to, flat. */
export const DATEN_PAGES: readonly DatenPage[] = DATEN_GROUPS.flatMap((g) => g.pages)

export const DATEN_DE = {
  title: 'Daten',
  lede: 'Was der Monitor zählt, woher seine Angaben kommen, wie verlässlich sie sind und was das Recht über die Begutachtung vorschreibt.',
  about: { lead: 'Wer den Monitor macht und warum:', label: 'Über das Projekt', path: '/ueber' },
} as const
