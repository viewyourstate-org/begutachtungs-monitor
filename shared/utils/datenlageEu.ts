/**
 * The table „Gesetzgebung der EU" of `/datenlage` (04.12.2026): what the
 * Commission's portal and EUR-Lex publish for each step of the EU's
 * lawmaking, and what the monitor reads of it, in the grammar of the
 * drafts' matrix (`datenlageSheet.ts`). It replaces the block of the same
 * name (`DATENLAGE_EU`, 16.11.2026 to 04.12.2026), which listed what is
 * covered, the sources and what is not; every line of it stands in a cell,
 * the row's summary or the section's intro now. The European Citizens'
 * Initiative went to the table „Anliegen" (`datenlageAnliegen.ts`): it is
 * an Anliegen, not a step of a legal act.
 *
 * ONE ROW, „Kommission und EUR-Lex", named by the two publishers it reads,
 * as the Bund's row of the drafts is „Parlament und RIS". Three rows (a
 * Richtlinie, a Verordnung, a Rechtsakt der Kommission) would repeat four
 * columns and add steps that do not apply; the cells say which acts a step
 * covers.
 *
 * The last step is „Gemeldet", the column word of `/eu-recht`, never
 * „Umsetzung": a notified measure is the member state's claim, and nothing
 * on the site says „umgesetzt" (`docs/decisions/eu.md`).
 *
 * Every cell names its evidence in the comment above it, the pointers of
 * the survey that settled the cells (03.12.2026). The member state is
 * `EU_MEMBER_STATE_NAME_DE`, never typed.
 *
 * German copy lives here, beside the keys. Pure module (auto-imported;
 * vitest imports it relatively).
 */
import type { DatenlageCell } from './datenlage'
import { datenlageEuLinks } from './datenlageLinks'
import type { DatenlageSheet, DatenlageSheetFigure, DatenlageSheetPhase, DatenlageSheetStep } from './datenlageSheet'
import { EU_MEMBER_STATE_NAME_DE, EU_UMSETZUNG_YEARS } from './eu'
import { EU_FEEDBACK_AUTO_PAGES, EU_FEEDBACK_MAX_PAGES, EU_FEEDBACK_PAGE_SIZE } from './euPortal'
import { formatNumberDe } from './format'
import { EU_BAR_LABEL_DE } from './levels'

/** A soft hyphen: where a narrow head may break. */
const SHY = '\u00AD'

/** The section's anchor, its old one, its heading, its one sentence above the table. */
export const DATENLAGE_EU_DE = {
  id: 'eu-gesetzgebung',
  // The EU's block „Nach Quelle" stood at `#eu` until 03.12.2026.
  formerId: 'eu',
  // `EU_OBJECT_NAME_DE` in `datenlage.ts`, which the sentence under the drafts' matrix links.
  heading: 'Gesetzgebung der EU',
  // The old block's first sentence; the Bürgerinitiative left it for „Anliegen".
  intro: 'Ein Vorhaben der Kommission und ein Rechtsakt der EU sind keine Entwürfe und gehen keinen der Schritte oben.',
  caption: 'Was die Kommission und EUR-Lex zu jedem Schritt der Gesetzgebung der EU veröffentlichen und was der Monitor davon liest',
  row: 'Kommission und EUR-Lex',
} as const

export type DatenlageEuStep = 'vorhaben' | 'rueckmeldungen' | 'vorschlag' | 'verfahren' | 'texte' | 'amtsblatt' | 'umsetzungsfrist' | 'gemeldet'

const step = (key: DatenlageEuStep, label: string, question: string, head = label): DatenlageSheetStep => ({ key, id: `eu-${key}`, label, head, question })

export const DATENLAGE_EU_STEPS: readonly DatenlageSheetStep[] = [
  step('vorhaben', 'Vorhaben', 'Welche Vorhaben die Kommission plant, mit Beginn und Ende jeder Frist für Rückmeldungen.'),
  step('rueckmeldungen', 'Rückmeldungen', 'Wer in einer Frist Rückmeldung gegeben hat.', `Rück${SHY}meldungen`),
  step('vorschlag', 'Vorschlag', 'Welchen Vorschlag die Kommission vorgelegt hat, und zu welchem Vorhaben er gehört.'),
  step('verfahren', 'Verfahren', 'Welche Schritte der Vorschlag zwischen Parlament und Rat geht.'),
  step('texte', 'Texte', 'Ob sich der Vorschlag mit dem beschlossenen Rechtsakt vergleichen lässt.'),
  step('amtsblatt', 'Amtsblatt', 'Wann der Rechtsakt im Amtsblatt veröffentlicht wurde.', `Amts${SHY}blatt`),
  step('umsetzungsfrist', 'Umsetzungsfrist', 'Bis wann eine Richtlinie umzusetzen ist.', `Umset${SHY}zungs${SHY}frist`),
  step('gemeldet', 'Gemeldet', `Welche Maßnahmen ${EU_MEMBER_STATE_NAME_DE} der Kommission zur Umsetzung gemeldet hat.`),
]

export const DATENLAGE_EU_PHASES: readonly DatenlageSheetPhase[] = [
  { id: 'eu-phase-kommission', label: 'Bei der Kommission', steps: ['vorhaben', 'rueckmeldungen', 'vorschlag'] },
  { id: 'eu-phase-beschluss', label: 'Der Beschluss', steps: ['verfahren', 'texte', 'amtsblatt'] },
  { id: 'eu-phase-umsetzung', label: 'Die Umsetzung', steps: ['umsetzungsfrist', 'gemeldet'] },
]

const n = formatNumberDe

export const DATENLAGE_EU_CELLS: Readonly<Record<DatenlageEuStep, DatenlageCell>> = {
  // eu-zyklus.md, „Auf einen Blick" 2 and „Was nicht gezeigt werden kann" 1 (0 of 15);
  // `haveYourSay.ts` `PORTAL_FIRST_YEAR`. The old block: „Im Portal war in der Stichprobe
  // keine zu finden". That the monitor lists only the open windows is the summary's.
  vorhaben: { source: 'partial', monitor: 'all', text: 'zu Vorschlägen von vor 2017 fand die Stichprobe im Portal keines' },
  // `portalFeedback.ts`; `euPortal.ts` (`EU_FEEDBACK_MAX_PAGES` × `EU_FEEDBACK_PAGE_SIZE`,
  // `EU_FEEDBACK_AUTO_PAGES` unasked). The text of a feedback: `portalFeedback.ts`, linked,
  // never read (the old block's line „Der Text einer Rückmeldung").
  rueckmeldungen: {
    source: 'published', monitor: 'part',
    text: `die neuesten ${n(EU_FEEDBACK_MAX_PAGES * EU_FEEDBACK_PAGE_SIZE)} je Frist, zunächst ${n(EU_FEEDBACK_AUTO_PAGES * EU_FEEDBACK_PAGE_SIZE)} und weitere auf Anforderung; den Text einer Rückmeldung nicht, er verlinkt sie im Portal`,
  },
  // `euInitiative.ts` (`notFollowedRail`); `haveYourSay.ts`, „THE JOIN IS PROVEN, NOT TRUSTED".
  vorschlag: { source: 'published', monitor: 'part', text: 'mit einem Vorhaben verknüpft nur, wo das Portal die Nummer des Vorschlags nennt' },
  // docs/decisions/eu.md, „Only steps on the allowlist are shown"; eu-zyklus.md,
  // „Was nicht gezeigt werden kann" 6 and 7.
  verfahren: { source: 'published', monitor: 'part', text: 'nur Schritte einer festen Liste; die übrigen zählt die Seite' },
  // umsetzungsplan-eu-zyklus.md, „Not in this plan"; the old block: „Eine amtliche
  // Textgegenüberstellung gibt es nicht; von EUR-Lex liest der Monitor Angaben zum Verfahren".
  texte: { source: 'published', monitor: 'none', text: 'Vorschlag und Rechtsakt stehen in EUR-Lex; eine amtliche Textgegenüberstellung gibt es nicht' },
  // docs/decisions/eu.md (the rail's station „Amtsblatt"); `cellarDossier.ts`.
  amtsblatt: { source: 'published', monitor: 'all' },
  // api-exploration.md §2d, „Several dates, unlabelled"; docs/decisions/eu.md (D3).
  umsetzungsfrist: { source: 'partial', monitor: 'all', text: 'bei mehreren Daten sagt EUR-Lex nicht, welches die allgemeine Frist ist' },
  // `cellarUmsetzung.ts`, „A notified measure is the member state's claim"; docs/decisions/eu.md.
  // „teilweise veröffentlicht“ as the old block listed it under „Nicht erfasst" (brief, 03.12.2026).
  gemeldet: { source: 'partial', monitor: 'all', text: 'die Maßnahmen sind Angaben des Mitgliedstaats; dass sie vollständig sind, bestätigt die Kommission in diesen Daten nicht' },
}

/** The row's summary: what the monitor reads from which publisher, and for which acts. */
export const DATENLAGE_EU_SUMMARY = `Der Monitor liest aus dem Portal „Ihre Meinung zählt“ der Europäischen Kommission die Vorhaben mit ihren Fristen und wer Rückmeldung gegeben hat, als Liste die Vorhaben, deren Frist gerade läuft. Aus EUR-Lex liest er Vorschläge und Rechtsakte mit ihrem Verfahren bis zum Amtsblatt, und für Richtlinien, deren Umsetzungsfrist in den ${EU_UMSETZUNG_YEARS} Jahren vor oder nach heute liegt, wie viele Maßnahmen ${EU_MEMBER_STATE_NAME_DE} der Kommission gemeldet hat.`

export const DATENLAGE_EU_FIGURES: readonly DatenlageSheetFigure[] = [
  {
    // docs/research/eu-zyklus.md, the portal sample: 36 asked from 2017 on, 29 proven; 15 before, none.
    // Two counts of two samples since 04.12.2026; one sentence mixed them until then.
    step: 'vorhaben',
    rows: ['eu'],
    joint: null,
    text: 'Zu 29 fand der Monitor im Portal das Vorhaben.',
    population: '36 Vorschläge der Kommission ab 2017, eine Stichprobe',
    date: '14.11.2026',
  },
  {
    // The same sample's 15 before 2017 (`PORTAL_FIRST_YEAR`): none.
    step: 'vorhaben',
    rows: ['eu'],
    joint: null,
    text: 'Zu keinem fand der Monitor im Portal das Vorhaben.',
    population: '15 Vorschläge der Kommission aus der Zeit vor 2017, eine Stichprobe',
    date: '14.11.2026',
  },
  {
    // api-exploration §2d, „Several dates, unlabelled"; word for word as in the old block.
    step: 'umsetzungsfrist',
    rows: ['eu'],
    joint: null,
    text: 'Bei 50 nennt EUR-Lex mehrere Daten, ohne zu sagen, welches die allgemeine Frist ist.',
    population: '168 Richtlinien mit Umsetzungsdatum',
    date: '04.11.2026',
  },
]

export const DATENLAGE_EU_SHEET: DatenlageSheet = {
  id: DATENLAGE_EU_DE.id,
  caption: DATENLAGE_EU_DE.caption,
  folds: { meanings: `${DATENLAGE_EU_DE.id}-angaben`, steps: `${DATENLAGE_EU_DE.id}-schritte` },
  groups: [{
    key: 'eu',
    label: EU_BAR_LABEL_DE,
    rows: [{
      key: 'eu',
      id: 'eu-kommission-eur-lex',
      name: DATENLAGE_EU_DE.row,
      rowName: DATENLAGE_EU_DE.row,
      summary: DATENLAGE_EU_SUMMARY,
      cells: DATENLAGE_EU_CELLS,
      links: datenlageEuLinks(),
    }],
  }],
  steps: DATENLAGE_EU_STEPS,
  phases: DATENLAGE_EU_PHASES,
  figures: DATENLAGE_EU_FIGURES,
}
