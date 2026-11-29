/**
 * The official yardsticks the monitor holds a figure or a mark against
 * (`docs/decisions/framing.md`, „A figure or a mark may be set against a
 * yardstick only if an official body set it").
 *
 * Pure module.
 */

/**
 * The two official yardsticks `/zahlen` counts against, each read at
 * its source (`docs/decisions/framing.md`, „The conditions for taking part,
 * GP XXVIII"). Their wording, date and address are constants of the
 * yardstick, not figures of the count, so they stand here once and every
 * page quotes them from here: `/zahlen`, and a federal draft's Frist level
 * („Methode" under its bar, `MethodFrist`; the terms in `app/utils/terms.ts`).
 * A module of their own since 29.11.2026, so the draft pages can quote them
 * without the count's record (`shared/utils/bedingungen.ts`).
 */
export const BEDINGUNGEN_MASSSTAB = {
  frist: {
    text: 'Im Regelfall soll den zur Begutachtung eingeladenen Stellen eine Begutachtungsfrist von mindestens sechs Wochen zur Verfügung stehen.',
    source: '§ 9 Abs. 3 WFA-Grundsatz-Verordnung',
    href: 'https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=20008150&Paragraf=9',
  },
  uebernommen: {
    /** The day the Nationalrat adopted the Entschließung. */
    adoptedOn: '2017-05-16',
    text: 'in der Regierungsvorlage kurz begründet darzustellen, welchen Anregungen, die im Begutachtungsverfahren ergingen, bei der Formulierung der Regierungsvorlage gefolgt wurde',
    source: 'Entschließung 200/E XXV. GP, Punkt 2e',
    href: 'https://www.parlament.gv.at/dokument/XXV/E/200/fnameorig_637132.html',
  },
} as const
