/**
 * The official yardsticks the monitor holds a figure or a mark against
 * (`docs/decisions/framing.md`, „A figure or a mark may be set against a
 * yardstick only if an official body set it").
 *
 * Pure module.
 */

/**
 * The official yardsticks `/zahlen` counts against, each read at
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
  /**
   * The yardstick of the two figures on the laws one by one (05.12.2026):
   * the time in Parliament of the laws without a Begutachtung, and the
   * Anträge by the Klubs that moved them. A recommendation addressed to
   * Austria by a body it belongs to (`docs/decisions/framing.md`, „A figure
   * or a mark may be set against a yardstick only if an official body set
   * it"), and the one that names drafts of members as well as the
   * government's.
   *
   * Read at the source on 05.12.2026: GRECO's second compliance report of
   * the fourth evaluation round, GrecoRC4(2020)7, in the German translation
   * the Bundesministerium für Justiz publishes, § 8. The English original is
   * the evaluation report Greco Eval IV Rep (2016) 1E, § 19: „to ensure
   * through appropriate, predictable and reliable rules that legislative
   * drafts emanating both from government and from parliament are processed
   * with an adequate level of transparency and consultation including
   * appropriate timelines allowing for the latter to be effective". Its
   * state in 2020: „erst teilweise umgesetzt" (§ 12). That state is GRECO's
   * of 2020 and is not said as today's.
   */
  greco: {
    /** The year of the evaluation report that made the recommendation. */
    recommendedIn: '2016',
    text: 'durch angemessene, vorhersehbare und zuverlässige Vorschriften sicherzustellen, dass sowohl Regierungsvorlagen als auch Gesetzesentwürfe von Abgeordneten mit einem ausreichenden Maß an Transparenz und Begutachtung unter Vorgabe angemessener Fristen behandelt werden, damit letztere wirksam sein können',
    source: 'GRECO, Vierte Evaluierungsrunde, Empfehlung i',
    href: 'https://www.bmj.gv.at/dam/jcr:a55252db-edef-47cc-a07f-d2d7a78ec972/GrecoRC4(2020)7_DE.pdf',
  },
} as const
