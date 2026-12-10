/**
 * The levels of a country's lawmaking the site follows, and their names
 * (03.12.2026): one list for every page that groups by level, so the
 * level headings of `/wege` (through `SITE_LEVEL_LABEL_DE`) and the bars of
 * `/datenlage` say the same words. Until 03.12.2026 `/wege` kept them
 * alone.
 *
 * The EU is no level here: its lawmaking is a jurisdiction of its own
 * (`docs/decisions/routes.md`, „One page of ways per jurisdiction"). A
 * second country's levels join this list when it comes.
 *
 * German copy lives here, beside the keys, so a second language can replace
 * it without touching a page. Pure module (auto-imported; vitest imports
 * it relatively).
 */
export type Level = 'bund' | 'land'

/** The levels top down, the order every grouping keeps. */
export const LEVELS: readonly Level[] = ['bund', 'land']

/** A level's name over its group: the bar of a matrix. */
export const LEVEL_LABEL_DE: Record<Level, string> = {
  bund: 'Bund',
  land: 'Länder',
}

/**
 * The bar over the EU's rows on `/datenlage` (04.12.2026: the tables
 * „Entwürfe der EU" and „Anliegen"). No level of `LEVELS`: the EU is a
 * jurisdiction of its own, and `/wege` draws a group for every level, so
 * the EU stays out of that list and its bar's word stands here beside the
 * levels' words.
 */
export const EU_BAR_LABEL_DE = 'EU'
