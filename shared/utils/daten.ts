/**
 * „Daten" (29.11.2026): the pages that explain the monitor's data, behind
 * one label of the header. Until then they were reached from the footer and
 * from running text only, and `/zahlen` and `/zugriffe` from neither.
 *
 * A page, not a menu that opens (maintainer, 29.11.2026): the pages' names
 * do not explain themselves („Genauigkeit", „Rechtslage"; each
 * carries its subject since 30.11.2026, `DATEN_TITLE_DE`), so each needs the
 * question it answers, which a menu has no room for; and the
 * label stays a link like its neighbours, with a page to land on and to
 * send. `/wege` is not one of them: it shows where one can take part, not
 * what the data are, and keeps its own label. `/zugriffe` is, last: the
 * site's own account of what it counts about its readers.
 *
 * Copy here, not in the page, so a second language can replace it.
 * Pure module.
 */
import { BEDINGUNGEN_QUESTIONS_DE, alsoByKlubDe, alsoByMinistryDe } from './bedingungenSections'
import { GENAUIGKEIT_PATH } from './genauigkeit'
import { RECHTSLAGE_PATH } from './rechtslage'
import { VISION_PATH } from './visionAddress'

export const DATEN_PATH = '/daten'

/**
 * The pages' titles, each a topic with its subject (30.11.2026): „Rechtslage"
 * alone reads on this site as the law a draft would change, „Statistik"
 * under „Begutachtung im Bund in Zahlen" as figures about laws, „Vision" does
 * not say of what. A link in running text may keep the short „Rechtslage",
 * „Vision" or „Genauigkeit" where the sentence names the subject; the
 * addresses keep the short word too.
 */
export const DATEN_TITLE_DE = {
  zahlen: 'Begutachtung im Bund in Zahlen',
  quellen: 'Quellen und Lizenzen',
  // In the place of „Datenlage der Quellen“ since 23.12.2026.
  // „… für die österreichische Gesetzgebung“ since 24.12.2026 (maintainer): it says whose.
  vision: 'Vision für die österreichische Gesetzgebung',
  genauigkeit: 'Genauigkeit der Textvergleiche',
  // „Rechtslage zur Begutachtung“ until 04.12.2026, when the page took up the Volksrechte.
  rechtslage: 'Rechtslage zu Begutachtung und Volksrechten',
  zugriffe: 'Zugriffe auf den Monitor',
} as const

/**
 * The vision's three parts by name (24.12.2026): the links between them,
 * the large line of the second and the third, and, behind „Vision:", their
 * name everywhere else (`PAGE_NAME_DE`).
 */
export const VISION_PART_NAME_DE = {
  worum: 'Worum es geht',
  luecken: 'Was noch fehlt',
  aendern: 'Wer was ändern kann',
} as const

export interface DatenPage {
  path: string
  /** The page's own title, so the link names where it lands. */
  title: string
  /** The question the page answers, in one sentence. */
  answers: string
}

const ZAHLEN: DatenPage = {
  path: '/zahlen',
  title: DATEN_TITLE_DE.zahlen,
  // „auch je Ministerium" and „auch nach Klubs" only while the page shows those sections (`bedingungenSections.ts`).
  answers: `${BEDINGUNGEN_QUESTIONS_DE}: gezählt für die laufende Gesetzgebungsperiode${alsoByMinistryDe()}${alsoByKlubDe()}.`,
}
const ZUGRIFFE: DatenPage = {
  path: '/zugriffe',
  title: DATEN_TITLE_DE.zugriffe,
  answers: 'Wie oft die Seiten des Monitors aufgerufen werden, gezählt ohne IP-Adressen, Cookies oder Kennungen.',
}
const QUELLEN: DatenPage = {
  path: '/quellen',
  title: DATEN_TITLE_DE.quellen,
  answers: 'Aus welchen amtlichen Quellen der Monitor liest und unter welcher Lizenz jede steht.',
}
const VISION: DatenPage = {
  path: VISION_PATH,
  title: DATEN_TITLE_DE.vision,
  answers: 'Was der Bund und die neun Länder zu einem Gesetzesentwurf veröffentlichen, was fehlt und was es bräuchte, damit man den Weg jedes Gesetzes verfolgen kann.',
}
const GENAUIGKEIT: DatenPage = {
  path: GENAUIGKEIT_PATH,
  title: DATEN_TITLE_DE.genauigkeit,
  answers: 'Wogegen der Monitor seine Textvergleiche prüft, wie oft sie stimmen und welche Fehler die Prüfungen nicht finden.',
}
const RECHTSLAGE: DatenPage = {
  path: RECHTSLAGE_PATH,
  title: DATEN_TITLE_DE.rechtslage,
  // Until 06.12.2026 the Begutachtung alone, two days after the page took up the Volksrechte.
  answers: 'Was Verfassung und Gesetz im Bund und in den neun Ländern regeln: ob es eine Begutachtung geben muss, wer Stellung nehmen kann und wie lang die Frist ist; wie ein Volksbegehren zustande kommt und wer eine Volksabstimmung oder Volksbefragung verlangen kann.',
}

/**
 * Every page the header's „Daten" leads to, in one list (maintainer,
 * 30.11.2026). Four groups under headings stood here for a day, because the
 * titles did not explain themselves; they do since (`DATEN_TITLE_DE`), and
 * most headings had one page under them. First the Begutachtung, the count
 * and the law it is read against; then what the monitor's statements rest
 * on, as a chain (maintainer, 06.12.2026): where the data come from
 * (Quellen), what those sources publish, what is missing and what the
 * monitor aims at (Vision, in the place of „Datenlage der Quellen" since
 * 23.12.2026), how well it reads what it gets (Genauigkeit); last the
 * site's own use. Quellen stood after Genauigkeit until then.
 */
export const DATEN_PAGES: readonly DatenPage[] = [ZAHLEN, RECHTSLAGE, QUELLEN, VISION, GENAUIGKEIT, ZUGRIFFE]

export const DATEN_DE = {
  title: 'Daten',
  lede: 'Zahlen und Rechtslage zu Begutachtung und Volksrechten, und worauf die Angaben des Monitors beruhen.',
} as const

/**
 * The back link on top of each of `DATEN_PAGES` (30.11.2026): a reader who
 * landed on one from a shared link has the others one click away. „Daten",
 * the header's word and the title it opens; „Alle Daten" would promise a
 * data set.
 */
export const DATEN_BACK_DE = { to: DATEN_PATH, label: DATEN_DE.title } as const
