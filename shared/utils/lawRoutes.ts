/**
 * The words for the ways a federal law of the period came about
 * (10.12.2026, moved out of `bedingungen.ts`): `/zahlen` counts by them, and
 * the list's law rows say them as their note (`viewOfLaw`), so a law is
 * called the same in both places. A module of its own, so a row does not
 * load `/zahlen`'s record.
 */
export type LawRoute = 'consulted' | 'none' | 'committee' | 'exempt' | 'unknown'

/**
 * The five ways a law of the period came about, in the site's words for
 * them: „ohne Begutachtung" and „Ausschussbegutachtung" as a law's page
 * says them (`vorlageBegutachtung` in `app/utils/spine.ts`), the budget
 * procedure as the list's „Methode" names it (`MethodEntwurfsliste`), and
 * „nicht feststellbar" as the rail says it. The classes are the production
 * classification's (`server/utils/ris/skippedLaws.ts`).
 */
export const LAW_ROUTE_DE: Record<LawRoute, string> = {
  consulted: 'mit Begutachtung',
  none: 'ohne Begutachtung',
  committee: 'Ausschussbegutachtung',
  exempt: 'Budgetverfahren',
  unknown: 'nicht feststellbar',
}
